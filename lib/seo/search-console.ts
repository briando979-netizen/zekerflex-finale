import { createHash, createPrivateKey, createSign } from "node:crypto";
import { kvDelete, kvGet, kvSet } from "@/lib/storage/kv";
import { openSecret, sealSecret } from "@/lib/security/sealed-secret";
import { leesCache, schrijfCache, wisCache, ZOEK_CACHE_MS } from "@/lib/seo/zoek-cache";
import { bepaalBereik, dagVoor, maakRapport, type GoogleRapport, type Periode, type Rij, type Ruw } from "@/lib/seo/zoekrapport";

// ---------------------------------------------------------------------------
// Google Search Console API (29 dec 2026), de hoofdbron van Beheer → Zoekprestaties. Inloggen als service-account
// zonder extra pakket: een JWT (RS256, node:crypto) wordt omgewisseld voor een toegangstoken. Alleen lezen.
//
// De sleutel (het JSON-bestand) staat verzegeld in KV of in GSC_SERVICE_ACCOUNT_JSON. Sleutel en token worden nooit
// gelogd of teruggegeven; alleen het e-mailadres van het account mag naar het scherm.
// ---------------------------------------------------------------------------

const KV_SLEUTEL = "gsc:service-account";
const KV_EIGENDOM = "gsc:eigendom";
const KV_LAATSTE = "gsc:laatste-aanvraag";
const DOEL = "search-console";
export const STANDAARD_EIGENDOM = "sc-domain:zekerflex.com";
const TOKEN_URL = "https://oauth2.googleapis.com/token";
const SCOPE = "https://www.googleapis.com/auth/webmasters.readonly";
/** Search Console bewaart ongeveer 16 maanden. */
const BEWAART_DAGEN = 486;
const MAX_RIJEN = 25_000;

export interface ServiceAccount {
  client_email: string;
  private_key: string;
}

export class GoogleFout extends Error {}

/** Het JSON-bestand van een service-account, ook als base64. Gooit een Nederlandse melding zonder de inhoud te noemen. */
export function leesServiceAccount(ruw: string): ServiceAccount {
  let tekst = ruw.replace(/^\uFEFF/, "").trim();
  if (tekst && !tekst.startsWith("{")) tekst = Buffer.from(tekst, "base64").toString("utf8").trim();
  let j: unknown;
  try {
    j = JSON.parse(tekst);
  } catch {
    throw new GoogleFout("Dit is geen geldig JSON-bestand. Plak de hele inhoud van het gedownloade bestand, van { tot en met }.");
  }
  const o = j && typeof j === "object" ? (j as Record<string, unknown>) : {};
  const email = typeof o.client_email === "string" ? o.client_email.trim() : "";
  const key = typeof o.private_key === "string" ? o.private_key : "";
  if (!email.includes("@") || !key) {
    throw new GoogleFout("In dit bestand ontbreekt client_email of private_key. Je hebt het JSON-sleutelbestand van een service-account nodig.");
  }
  try {
    createPrivateKey(key);
  } catch {
    throw new GoogleFout("De private_key in dit bestand is niet leesbaar. Maak een nieuwe JSON-sleutel en plak het hele bestand.");
  }
  return { client_email: email, private_key: key };
}

async function sleutelMetBron(): Promise<{ account: ServiceAccount; bron: "beheer" | "omgeving" } | null> {
  try {
    const verzegeld = await kvGet<string>(KV_SLEUTEL);
    if (verzegeld) return { account: leesServiceAccount(openSecret(verzegeld, DOEL)), bron: "beheer" };
  } catch {
    /* onleesbaar of opslag weg: val terug op de omgeving */
  }
  const omgeving = process.env.GSC_SERVICE_ACCOUNT_JSON?.trim();
  if (!omgeving) return null;
  try {
    return { account: leesServiceAccount(omgeving), bron: "omgeving" };
  } catch {
    return null;
  }
}

export async function gscSleutelAanwezig(): Promise<boolean> {
  return (await sleutelMetBron()) !== null;
}

export async function gscEigendom(): Promise<string> {
  const bewaard = await kvGet<string>(KV_EIGENDOM).catch(() => null);
  return bewaard?.trim() || process.env.GSC_EIGENDOM?.trim() || STANDAARD_EIGENDOM;
}

/** "sc-domain:zekerflex.com" of een URL-voorvoegsel "https://…/". */
export const geldigEigendom = (s: string): boolean => /^sc-domain:[a-z0-9.-]+\.[a-z]{2,}$/i.test(s) || /^https?:\/\/[^\s?#]+\/$/i.test(s);

export async function bewaarKoppeling(json: string | null, eigendom: string | null): Promise<{ email: string | null }> {
  const e = eigendom?.trim() ?? "";
  if (e && !geldigEigendom(e)) throw new GoogleFout("Het eigendom moet eruitzien als sc-domain:zekerflex.com of https://zekerflex.com/ (met schuine streep).");
  const account = json?.trim() ? leesServiceAccount(json) : null;
  if (!account && !e) throw new GoogleFout("Plak eerst de inhoud van het JSON-bestand in het tekstvak.");
  if (account) await kvSet(KV_SLEUTEL, sealSecret(JSON.stringify(account), DOEL));
  if (e) await kvSet(KV_EIGENDOM, e);
  // de kolom value is verplicht: `null` schrijven weigert Prisma, dus wissen
  await kvDelete(KV_LAATSTE).catch(() => undefined);
  await wisCache("gsc");
  return { email: account?.client_email ?? null };
}

export async function haalKoppelingWeg(): Promise<void> {
  await kvDelete(KV_SLEUTEL);
  await kvDelete(KV_LAATSTE).catch(() => undefined);
  delete geheugen.zfGscToken;
  await wisCache("gsc");
}

export interface LaatsteAanvraag {
  ok: boolean;
  melding: string;
  at: string;
}

export interface KoppelStand {
  gekoppeld: boolean;
  bron: "beheer" | "omgeving" | null;
  email: string | null;
  eigendom: string;
  laatste: LaatsteAanvraag | null;
}

export async function koppelStand(): Promise<KoppelStand> {
  const [s, eigendom, laatste] = await Promise.all([sleutelMetBron(), gscEigendom(), kvGet<LaatsteAanvraag>(KV_LAATSTE).catch(() => null)]);
  return { gekoppeld: s !== null, bron: s?.bron ?? null, email: s?.account.client_email ?? null, eigendom, laatste: laatste ?? null };
}

const b64 = (v: unknown) => Buffer.from(JSON.stringify(v)).toString("base64url");

export function maakJwt(account: ServiceAccount, nu: number): string {
  const iat = Math.floor(nu / 1000);
  const kop = b64({ alg: "RS256", typ: "JWT" });
  const inhoud = b64({ iss: account.client_email, scope: SCOPE, aud: TOKEN_URL, iat, exp: iat + 3600 });
  const teken = createSign("RSA-SHA256").update(`${kop}.${inhoud}`).sign(account.private_key).toString("base64url");
  return `${kop}.${inhoud}.${teken}`;
}

const geheugen = globalThis as unknown as { zfGscToken?: { van: string; token: string; tot: number } };

interface GoogleAntwoord {
  error?: unknown;
  error_description?: unknown;
  access_token?: unknown;
  expires_in?: unknown;
  rows?: unknown;
}

/** De foutmelding van Google in gewone taal. */
export function googleMelding(status: number, body: GoogleAntwoord | null, eigendom: string): string {
  const fout = body?.error;
  const obj = fout && typeof fout === "object" ? (fout as { message?: unknown; errors?: unknown; status?: unknown }) : null;
  const tekst = `${typeof fout === "string" ? fout : ""} ${String(body?.error_description ?? "")} ${String(obj?.message ?? "")} ${JSON.stringify(obj?.errors ?? "")}`;
  if (/accessNotConfigured|SERVICE_DISABLED|has not been used|is disabled/i.test(tekst)) {
    return "De 'Google Search Console API' staat nog niet aan in je Google Cloud-project. Zet hem daar aan en wacht een paar minuten.";
  }
  // vóór de 403: een vol quotum komt bij Google ook als 403 binnen
  if (status === 429 || /quota|rateLimitExceeded|dailyLimitExceeded/i.test(tekst)) return "Google krijgt nu te veel aanvragen. Probeer het over een paar minuten opnieuw.";
  if (status === 403) return `Dit e-mailadres is nog niet toegevoegd als gebruiker in Search Console (eigendom ${eigendom}). Voeg het toe onder Instellingen, Gebruikers en rechten.`;
  if (status === 404) return `Het eigendom ${eigendom} bestaat niet in Search Console. Controleer de schrijfwijze.`;
  if (status === 401 || /invalid_grant|invalid_client|unauthorized_client/i.test(tekst)) {
    return "Google weigert deze sleutel. Waarschijnlijk is hij verwijderd of verlopen: maak een nieuwe JSON-sleutel en plak die hier.";
  }
  if (status >= 500) return "Google heeft zelf een storing. Probeer het later opnieuw.";
  return `Google gaf een onverwachte fout (code ${status}).`;
}

async function post(url: string, init: { headers: Record<string, string>; body: string }, eigendom: string): Promise<GoogleAntwoord> {
  let res: Response;
  try {
    res = await fetch(url, { method: "POST", ...init, signal: AbortSignal.timeout(20_000) });
  } catch {
    throw new GoogleFout("Google is nu niet bereikbaar (geen antwoord binnen 20 seconden of geen verbinding).");
  }
  const body = (await res.json().catch(() => null)) as GoogleAntwoord | null;
  if (!res.ok) {
    if (res.status === 401) delete geheugen.zfGscToken;
    throw new GoogleFout(googleMelding(res.status, body, eigendom));
  }
  return body ?? {};
}

export async function toegangsToken(account: ServiceAccount, nu = Date.now()): Promise<string> {
  const van = createHash("sha256").update(`${account.client_email}\n${account.private_key}`).digest("hex");
  const bewaard = geheugen.zfGscToken;
  if (bewaard && bewaard.van === van && bewaard.tot > nu) return bewaard.token;
  const body = await post(
    TOKEN_URL,
    {
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: maakJwt(account, nu) }).toString(),
    },
    "",
  );
  if (typeof body.access_token !== "string" || !body.access_token) throw new GoogleFout("Google gaf geen toegangstoken terug.");
  const geldig = Number(body.expires_in) > 0 ? Number(body.expires_in) : 3600;
  geheugen.zfGscToken = { van, token: body.access_token, tot: nu + Math.max(0, geldig - 120) * 1000 };
  return body.access_token;
}

/** Soepel lezen: een ontbrekend veld is 0, een regel zonder sleutel slaan we over. */
export function leesRijen(rows: unknown): Rij[] {
  if (!Array.isArray(rows)) return [];
  const getal = (v: unknown) => (Number.isFinite(Number(v)) ? Number(v) : 0);
  const uit: Rij[] = [];
  for (const r of rows) {
    const o = r && typeof r === "object" ? (r as Record<string, unknown>) : null;
    const sleutel = o && Array.isArray(o.keys) ? o.keys[0] : null;
    if (!o || typeof sleutel !== "string") continue;
    const plek = getal(o.position);
    uit.push({ sleutel, weergaven: getal(o.impressions), kliks: getal(o.clicks), plek: plek > 0 ? plek : null });
  }
  return uit;
}

type Dimensie = "date" | "query" | "page" | "country" | "device";

async function vraag(token: string, eigendom: string, start: string, eind: string, dimensie: Dimensie): Promise<Rij[]> {
  const body = await post(
    `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(eigendom)}/searchAnalytics/query`,
    {
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      body: JSON.stringify({ startDate: start, endDate: eind, dimensions: [dimensie], rowLimit: MAX_RIJEN, dataState: "final" }),
    },
    eigendom,
  );
  return leesRijen(body.rows);
}

async function ruwVan(token: string, eigendom: string, start: string, eind: string): Promise<Ruw> {
  const [datums, zoektermen, paginas, landen, apparaten] = await Promise.all(
    (["date", "query", "page", "country", "device"] as const).map((d) => vraag(token, eigendom, start, eind, d)),
  );
  return { datums: datums ?? [], zoektermen: zoektermen ?? [], paginas: paginas ?? [], landen: landen ?? [], apparaten: apparaten ?? [] };
}

export interface BronUitslag<T> {
  rapport: T | null;
  /** wat er misging; met een rapport erbij zijn dat de laatst bewaarde cijfers */
  melding: string | null;
}

/** Het Google-rapport van een periode, uit de cache (6 uur) of vers. Gooit nooit. Null zonder melding = niet gekoppeld. */
export async function googleRapport(dagen: Periode, now = new Date()): Promise<BronUitslag<GoogleRapport>> {
  const s = await sleutelMetBron();
  if (!s) return { rapport: null, melding: null };
  const eigendom = await gscEigendom();
  const van = `${eigendom}|${s.account.client_email}`;
  const bewaard = await leesCache<GoogleRapport>("gsc", dagen, van);
  if (bewaard && now.getTime() - bewaard.at < ZOEK_CACHE_MS) return { rapport: bewaard.data, melding: null };
  try {
    const token = await toegangsToken(s.account, now.getTime());
    // Google loopt achter: de laatste dag met definitieve cijfers bepaalt waar de periode eindigt
    const recent = await vraag(token, eigendom, dagVoor(now, 14), dagVoor(now, 1), "date");
    const eind = recent.map((r) => r.sleutel).sort().at(-1) ?? dagVoor(now, 3);
    const bereik = bepaalBereik(dagen, eind, BEWAART_DAGEN);
    const [nu, vorige] = await Promise.all([
      ruwVan(token, eigendom, bereik.start, bereik.eind),
      ruwVan(token, eigendom, bereik.vorigeStart, bereik.vorigeEind),
    ]);
    const rapport = maakRapport(bereik, nu, vorige, now);
    await schrijfCache("gsc", dagen, { data: rapport, van, at: now.getTime() });
    await kvSet(KV_LAATSTE, { ok: true, melding: "Gelukt", at: now.toISOString() } satisfies LaatsteAanvraag).catch(() => undefined);
    return { rapport, melding: null };
  } catch (err) {
    const melding = err instanceof GoogleFout ? err.message : "Het ophalen bij Google is mislukt.";
    await kvSet(KV_LAATSTE, { ok: false, melding, at: now.toISOString() } satisfies LaatsteAanvraag).catch(() => undefined);
    return { rapport: bewaard?.data ?? null, melding };
  }
}
