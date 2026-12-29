import { randomUUID } from "node:crypto";
import { AppError } from "@/lib/errors";
import { kvDelete, kvGet, kvListValues, kvSet } from "@/lib/storage/kv";
import { parseAmsterdamLocal } from "@/lib/time/amsterdam";
import {
  FUNCTIES,
  MAX_ANTWOORD,
  MAX_BRON,
  MAX_KANDIDATEN,
  MAX_NAAM,
  MAX_NOTITIE,
  MAX_NOTITIES,
  STATUSSEN,
  scriptSleutels,
  sorteerKandidaten,
  type Kandidaat,
  type KandidaatFunctie,
  type KandidaatStatus,
  type Notitie,
} from "@/lib/sollicitaties/gesprek";

// ---------------------------------------------------------------------------
// Kandidaten en medewerkers van ZekerFlex zelf (Beheer → Sollicitaties). KV-sleutel "kandidaat:<id>": het id is een
// eigen nummer, geen gebruiker, dus de sleutel hoort niet in ERASABLE_KV_PREFIXES. Wissen gaat met de knop in Beheer
// (verwijderKandidaat); de pagina waarschuwt zodra de bewaartermijn van zes maanden voorbij is.
//
// Wijzigen voegt alleen samen wat is meegestuurd (zelfde les als PUT /api/me/fiscal): een ouder scherm zet zo nooit een
// nieuwere notitie terug.
// ---------------------------------------------------------------------------

const sleutel = (id: string) => `kandidaat:${id}`;
const ID = /^[a-f0-9]{12}$/;

/** Wat er van een onbekend KV-record overblijft; null als het geen kandidaat is. Oude of kapotte velden vallen weg. */
export function leesKandidaat(ruw: unknown): Kandidaat | null {
  if (!ruw || typeof ruw !== "object") return null;
  const r = ruw as Record<string, unknown>;
  const tekst = (v: unknown) => (typeof v === "string" ? v : "");
  const id = tekst(r.id);
  const naam = tekst(r.naam).trim();
  if (!ID.test(id) || !naam) return null;
  const functie = FUNCTIES.find((f) => f === r.functie) ?? "anders";
  const status = STATUSSEN.find((s) => s === r.status) ?? "nieuw";
  const antwoorden: Record<string, string> = {};
  if (r.antwoorden && typeof r.antwoorden === "object") {
    for (const [k, v] of Object.entries(r.antwoorden as Record<string, unknown>)) if (typeof v === "string" && v) antwoorden[k] = v;
  }
  const notities: Notitie[] = Array.isArray(r.notities)
    ? r.notities.flatMap((n): Notitie[] => {
        if (!n || typeof n !== "object") return [];
        const o = n as Record<string, unknown>;
        return tekst(o.id) && tekst(o.at) && tekst(o.tekst) ? [{ id: tekst(o.id), at: tekst(o.at), tekst: tekst(o.tekst) }] : [];
      })
    : [];
  const aangemaakt = tekst(r.aangemaakt) || new Date(0).toISOString();
  return {
    id,
    aangemaakt,
    bijgewerkt: tekst(r.bijgewerkt) || aangemaakt,
    naam,
    functie,
    bron: tekst(r.bron),
    status,
    antwoorden,
    vlaggen: Array.isArray(r.vlaggen) ? r.vlaggen.filter((v): v is string => typeof v === "string") : [],
    notities,
    ...(tekst(r.email) ? { email: tekst(r.email) } : {}),
    ...(tekst(r.telefoon) ? { telefoon: tekst(r.telefoon) } : {}),
    ...(tekst(r.afspraak) ? { afspraak: tekst(r.afspraak) } : {}),
    ...(tekst(r.uitgenodigdOp) ? { uitgenodigdOp: tekst(r.uitgenodigdOp) } : {}),
    ...(tekst(r.sollicitatieId) ? { sollicitatieId: tekst(r.sollicitatieId) } : {}),
  };
}

export async function lijstKandidaten(): Promise<Kandidaat[]> {
  const rijen = await kvListValues<unknown>("kandidaat:", MAX_KANDIDATEN);
  return sorteerKandidaten(rijen.flatMap((r) => leesKandidaat(r) ?? []));
}

export async function haalKandidaat(id: string): Promise<Kandidaat | null> {
  if (!ID.test(id)) return null;
  return leesKandidaat(await kvGet<unknown>(sleutel(id)));
}

/** "2026-12-30T11:30" (Nederlandse tijd, uit een datetime-local veld) → ISO; fout bij een onleesbaar moment. */
function afspraakIso(lokaal: string): string {
  const d = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(lokaal) ? parseAmsterdamLocal(lokaal) : new Date(Number.NaN);
  if (Number.isNaN(d.getTime())) throw AppError.validation("Kies een geldige dag en tijd voor het gesprek.");
  return d.toISOString();
}

export interface NieuweKandidaat {
  naam: string;
  email?: string | undefined;
  telefoon?: string | undefined;
  functie: KandidaatFunctie;
  bron?: string | undefined;
  /** datetime-local in Nederlandse tijd */
  afspraak?: string | undefined;
  sollicitatieId?: string | undefined;
}

export async function maakKandidaat(invoer: NieuweKandidaat, nu = new Date()): Promise<Kandidaat> {
  const bestaand = await lijstKandidaten();
  if (bestaand.length >= MAX_KANDIDATEN) throw AppError.validation("De lijst is vol. Verwijder eerst oude kandidaten.");
  if (invoer.sollicitatieId) {
    const al = bestaand.find((k) => k.sollicitatieId === invoer.sollicitatieId);
    if (al) return al;
  }
  const afspraak = invoer.afspraak ? afspraakIso(invoer.afspraak) : null;
  const moment = nu.toISOString();
  const kandidaat: Kandidaat = {
    id: randomUUID().replace(/-/g, "").slice(0, 12),
    aangemaakt: moment,
    bijgewerkt: moment,
    naam: invoer.naam.trim().slice(0, MAX_NAAM),
    functie: invoer.functie,
    bron: (invoer.bron ?? "").trim().slice(0, MAX_BRON),
    status: afspraak ? "gepland" : "nieuw",
    antwoorden: {},
    vlaggen: [],
    notities: [],
    ...(invoer.email ? { email: invoer.email } : {}),
    ...(invoer.telefoon ? { telefoon: invoer.telefoon } : {}),
    ...(afspraak ? { afspraak } : {}),
    ...(invoer.sollicitatieId ? { sollicitatieId: invoer.sollicitatieId } : {}),
  };
  await kvSet(sleutel(kandidaat.id), kandidaat);
  return kandidaat;
}

/** Alleen wat hier in staat, verandert. Een lege tekst haalt het veld weg. */
export interface KandidaatWijziging {
  naam?: string | undefined;
  email?: string | undefined;
  telefoon?: string | undefined;
  functie?: KandidaatFunctie | undefined;
  bron?: string | undefined;
  status?: KandidaatStatus | undefined;
  /** datetime-local in Nederlandse tijd; "" = geen afspraak meer */
  afspraak?: string | undefined;
  /** vraag-id → tekst; "" haalt het antwoord weg */
  antwoorden?: Record<string, string> | undefined;
  vlaggen?: string[] | undefined;
  /** een nieuwe losse notitie */
  notitie?: string | undefined;
  /** id van een notitie die weg moet */
  notitieWeg?: string | undefined;
  /** true = de uitnodiging voor een account is zojuist gemaild */
  uitgenodigd?: boolean | undefined;
}

/** Puur: de kandidaat na de wijziging. Los van de KV, zodat de test hem kan nalopen. */
export function pasToe(k: Kandidaat, w: KandidaatWijziging, nu: Date): Kandidaat {
  const moment = nu.toISOString();
  const { vragen, vlaggen } = scriptSleutels();
  const uit: Kandidaat = { ...k, antwoorden: { ...k.antwoorden }, vlaggen: [...k.vlaggen], notities: [...k.notities], bijgewerkt: moment };

  if (w.naam !== undefined) {
    const naam = w.naam.trim().slice(0, MAX_NAAM);
    if (!naam) throw AppError.validation("Vul een naam in.");
    uit.naam = naam;
  }
  if (w.email !== undefined) {
    if (w.email) uit.email = w.email;
    else delete uit.email;
  }
  if (w.telefoon !== undefined) {
    if (w.telefoon.trim()) uit.telefoon = w.telefoon.trim();
    else delete uit.telefoon;
  }
  if (w.functie !== undefined) uit.functie = w.functie;
  if (w.bron !== undefined) uit.bron = w.bron.trim().slice(0, MAX_BRON);
  if (w.afspraak !== undefined) {
    if (w.afspraak) {
      uit.afspraak = afspraakIso(w.afspraak);
      if (uit.status === "nieuw" && w.status === undefined) uit.status = "gepland";
    } else delete uit.afspraak;
  }
  if (w.status !== undefined) uit.status = w.status;
  if (w.antwoorden) {
    for (const [id, tekst] of Object.entries(w.antwoorden)) {
      if (!vragen.has(id)) continue;
      const schoon = tekst.trim().slice(0, MAX_ANTWOORD);
      if (schoon) uit.antwoorden[id] = schoon;
      else delete uit.antwoorden[id];
    }
  }
  if (w.vlaggen) uit.vlaggen = [...new Set(w.vlaggen.filter((v) => vlaggen.has(v)))];
  if (w.notitie !== undefined) {
    const tekst = w.notitie.trim().slice(0, MAX_NOTITIE);
    if (!tekst) throw AppError.validation("Schrijf eerst iets in de notitie.");
    if (uit.notities.length >= MAX_NOTITIES) throw AppError.validation("Er staan al heel veel notities bij deze persoon. Haal er eerst een paar weg.");
    uit.notities = [{ id: randomUUID().slice(0, 8), at: moment, tekst }, ...uit.notities];
  }
  if (w.notitieWeg !== undefined) uit.notities = uit.notities.filter((n) => n.id !== w.notitieWeg);
  if (w.uitgenodigd) uit.uitgenodigdOp = moment;
  return uit;
}

// Lezen, samenvoegen en schrijven is niet één stap. Twee wijzigingen van dezelfde kandidaat tegelijk zouden elkaars werk
// overschrijven, dus per kandidaat gaan ze achter elkaar. Op globalThis: Next bundelt routes apart (er is één app-proces).
const g = globalThis as unknown as { __kandidaatRij?: Map<string, Promise<unknown>> };
const rij = (g.__kandidaatRij ??= new Map<string, Promise<unknown>>());

export async function wijzigKandidaat(id: string, w: KandidaatWijziging, nu = new Date()): Promise<Kandidaat> {
  const vorige = rij.get(id) ?? Promise.resolve();
  const beurt = vorige
    .catch(() => undefined)
    .then(async () => {
      const k = await haalKandidaat(id);
      if (!k) throw AppError.notFound("Deze kandidaat bestaat niet meer. Vernieuw de pagina.");
      const uit = pasToe(k, w, nu);
      await kvSet(sleutel(id), uit);
      return uit;
    });
  rij.set(id, beurt);
  try {
    return await beurt;
  } finally {
    if (rij.get(id) === beurt) rij.delete(id);
  }
}

export async function verwijderKandidaat(id: string): Promise<boolean> {
  const k = await haalKandidaat(id);
  if (!k) return false;
  await kvDelete(sleutel(id));
  return true;
}
