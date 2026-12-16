import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/logger";
import { imapConfig } from "@/lib/mail";
import { fetchInboxList, type ImapEnvelope } from "@/lib/mail/imap";
import { getConversation, listConversations, type WebchatConversation } from "@/lib/chat/webchat";
import { getCall, listCalls, type CallRecord } from "@/lib/telephony/store";
import { userDirectory, platformAdminIds } from "@/lib/messaging/contacts";
import { alleZaken, getZaak } from "@/lib/zaken/store";
import { berichtenVanChatZaak } from "@/lib/zaken/haken";
import type { Zaak } from "@/lib/zaken/model";
import { leesAlleMeta, leesMeta } from "@/lib/klantenservice/gesprekken";
import { leesKlantenservice } from "@/lib/klantenservice/store";
import { gesprekId, leesGesprekId, type GesprekMeta, type Kanaal } from "@/lib/klantenservice/model";

// ---------------------------------------------------------------------------
// De inbox van de klantenservice: alle kanalen in één lijst (12 dec 2026). Elk kanaal houdt zijn eigen opslag; dit bestand
// leest ze samen en hangt er de meta van de medewerkers aan (lib/klantenservice/gesprekken.ts). Een kanaal dat even niet
// antwoordt (de mailserver, bijvoorbeeld) valt weg uit de lijst en de rest blijft staan; de uitkomst zegt welke kanalen
// ontbraken, zodat het scherm dat kan melden.
// ---------------------------------------------------------------------------

export interface KlantRef {
  userId?: string | undefined;
  email?: string | undefined;
  telefoon?: string | undefined;
}

export interface InboxRij {
  id: string;
  kanaal: Kanaal;
  bronId: string;
  naam: string;
  /** e-mailadres, telefoonnummer of de pagina waarop de chat begon */
  sub: string;
  voorbeeld: string;
  /** laatste activiteit (ISO) */
  tijd: string;
  ongelezen: boolean;
  /** de stand in het kanaal zelf: open (de assistent of niemand), medewerker (overgenomen), gesloten */
  kanaalStand: "open" | "medewerker" | "gesloten";
  zaakNummer: string | null;
  klant: KlantRef;
  meta: GesprekMeta;
}

export interface InboxBericht {
  wie: "klant" | "assistent" | "medewerker" | "systeem";
  naam: string;
  tekst: string;
  at: string;
}

export interface InboxGesprek {
  rij: InboxRij;
  berichten: InboxBericht[];
  /** alleen bij mail: de opgemaakte versie en de bijlagen (ophalen via /api/klantenservice/mail/inbox/:uid) */
  mail?: { uid: number; messageId: string | null; onderwerp: string; antwoordAan: string | null } | undefined;
  /** alleen bij de websitechat: het id voor /api/klantenservice/webchat */
  webchatId?: string | undefined;
  /** alleen bij telefoon: de opname, als die er is */
  opnameUrl?: string | undefined;
  zaak?: { id: string; nummer: string; status: string } | undefined;
}

export interface Agent {
  userId: string;
  naam: string;
  initialen: string;
  online: boolean;
  open: number;
  beheer: boolean;
}

const kort = (s: string | null | undefined, n = 140): string => (s ?? "").replace(/\s+/g, " ").trim().slice(0, n);

// ---- per kanaal --------------------------------------------------------------------------------------------------------

function webchatRij(c: WebchatConversation, meta: GesprekMeta, zaak: Zaak | undefined): InboxRij {
  const laatsteKlant = [...c.messages].reverse().find((m) => m.role === "user");
  const pagina = c.page ? c.page.replace(/^https?:\/\/[^/]+/, "") : "";
  return {
    id: gesprekId("webchat", c.id),
    kanaal: "webchat",
    bronId: c.id,
    naam: `Bezoeker ${c.id.slice(-4).toUpperCase()}`,
    sub: pagina ? `Op ${pagina}` : "Websitechat",
    voorbeeld: kort(laatsteKlant?.content ?? c.messages[c.messages.length - 1]?.content),
    tijd: c.lastAt,
    ongelezen: c.unread > 0,
    kanaalStand: c.status === "closed" ? "gesloten" : c.status === "human" ? "medewerker" : "open",
    zaakNummer: zaak?.nummer ?? null,
    klant: {},
    meta,
  };
}

function mailRij(m: ImapEnvelope, meta: GesprekMeta, zaak: Zaak | undefined): InboxRij {
  const adres = m.fromAddress ?? "";
  return {
    id: gesprekId("mail", m.uid),
    kanaal: "mail",
    bronId: String(m.uid),
    naam: m.fromName?.trim() || adres || "Onbekende afzender",
    sub: adres,
    voorbeeld: kort(m.subject) || "(geen onderwerp)",
    tijd: m.date ?? new Date(0).toISOString(),
    ongelezen: !m.seen,
    kanaalStand: m.answered ? "medewerker" : "open",
    zaakNummer: zaak?.nummer ?? null,
    klant: { ...(adres ? { email: adres } : {}) },
    meta,
  };
}

function telefoonRij(c: CallRecord, meta: GesprekMeta, zaak: Zaak | undefined): InboxRij {
  const nummer = c.direction === "inbound" ? c.fromNumber : c.toNumber;
  const laatste = c.transcript[c.transcript.length - 1];
  const duur = c.transcript.length > 1 ? Math.round((Date.parse(c.transcript[c.transcript.length - 1]!.at) - Date.parse(c.transcript[0]!.at)) / 1000) : 0;
  const duurTekst = duur > 0 ? ` (${Math.floor(duur / 60)}:${String(duur % 60).padStart(2, "0")})` : "";
  return {
    id: gesprekId("telefoon", c.id),
    kanaal: "telefoon",
    bronId: c.id,
    naam: c.outcome?.contactName || c.outcome?.company || nummer || "Beller",
    sub: `${c.direction === "inbound" ? "Inkomend" : "Uitgaand"} · ${nummer}${duurTekst}`,
    voorbeeld: kort(c.outcome?.summary || c.outcome?.callbackNote || laatste?.text) || `Gesprek ${c.status}`,
    tijd: c.updatedAt || c.at,
    ongelezen: false,
    kanaalStand: c.status === "in-progress" || c.status === "ringing" || c.status === "queued" ? "open" : "gesloten",
    zaakNummer: zaak?.nummer ?? null,
    klant: { ...(nummer ? { telefoon: nummer } : {}) },
    meta,
  };
}

function appRij(z: Zaak, naam: string, meta: GesprekMeta): InboxRij {
  return {
    id: gesprekId("app", z.id),
    kanaal: "app",
    bronId: z.id,
    naam,
    sub: `Zaak ${z.nummer}`,
    voorbeeld: kort(z.analyse?.vraag ?? z.onderwerp),
    tijd: z.bijgewerktOp,
    ongelezen: z.status === "open" && !z.meting,
    kanaalStand: z.status === "opgelost" ? "gesloten" : z.status === "geescaleerd" ? "medewerker" : "open",
    zaakNummer: z.nummer,
    klant: { ...(z.eigenaarId ? { userId: z.eigenaarId } : {}) },
    meta,
  };
}

// ---- de lijst ----------------------------------------------------------------------------------------------------------

export interface InboxLijst {
  rijen: InboxRij[];
  /** kanalen die nu niet antwoordden */
  ontbreekt: Kanaal[];
}

const LIJST_CACHE_MS = 8_000;
const geheugen = globalThis as unknown as { __zfKsInbox?: { at: number; belofte: Promise<InboxLijst> } | undefined };

/**
 * De lijst, hooguit elke 8 s opnieuw opgehaald en gedeeld tussen gelijktijdige verzoeken (de verversing van elke medewerker,
 * het openen van een mail): zo staan er nooit twee IMAP-ladingen tegelijk open en blijft de mailserver rustig.
 */
export function laadInboxLijstGecached(nu: Date = new Date()): Promise<InboxLijst> {
  const c = geheugen.__zfKsInbox;
  if (c && nu.getTime() - c.at < LIJST_CACHE_MS) return c.belofte;
  const belofte = laadInboxLijst(nu).catch((err: unknown) => {
    geheugen.__zfKsInbox = undefined;
    throw err;
  });
  geheugen.__zfKsInbox = { at: nu.getTime(), belofte };
  return belofte;
}

/** na een actie (sluiten, afhandelen, antwoorden) mag de volgende lezer de verse stand zien */
export function vergeetInboxLijst(): void {
  geheugen.__zfKsInbox = undefined;
}

export async function laadInboxLijst(nu: Date = new Date()): Promise<InboxLijst> {
  const ontbreekt: Kanaal[] = [];
  const faal = (kanaal: Kanaal) => (err: unknown) => {
    ontbreekt.push(kanaal);
    logger.warn("klantenservice inbox: kanaal antwoordt niet", { kanaal, error: (err as Error).message });
    return null;
  };
  const cfg = imapConfig();
  const [metas, zaken, chats, mails, calls] = await Promise.all([
    leesAlleMeta(nu),
    alleZaken(600).catch(() => [] as Zaak[]),
    listConversations("all", 200).catch(faal("webchat")),
    cfg ? fetchInboxList(cfg, 100).catch(faal("mail")) : Promise.resolve([] as ImapEnvelope[]),
    listCalls(100).catch(faal("telefoon")),
  ]);
  const metaVan = (id: string): GesprekMeta => metas.get(id) ?? { toegewezenAan: null, team: null, labels: [], volgers: [], uitgesteldTot: null, geslotenOp: null, notities: [], bijgewerktOp: nu.toISOString() };
  const zaakPer = new Map<string, Zaak>();
  for (const z of zaken) zaakPer.set(`${z.bron}:${z.bronId}`, z);

  const appZaken = zaken.filter((z) => z.bron === "chat");
  const namen = await userDirectory(appZaken.map((z) => z.eigenaarId ?? "")).catch(() => new Map<string, { name: string }>());

  const rijen: InboxRij[] = [
    ...(chats ?? []).map((c) => webchatRij(c, metaVan(gesprekId("webchat", c.id)), zaakPer.get(`chat:${c.id}`))),
    ...(mails ?? []).map((m) => mailRij(m, metaVan(gesprekId("mail", m.uid)), m.messageId ? zaakPer.get(`mail:${m.messageId}`) : undefined)),
    ...(calls ?? []).map((c) => telefoonRij(c, metaVan(gesprekId("telefoon", c.id)), zaakPer.get(`telefoon:${c.id}`))),
    ...appZaken.map((z) => appRij(z, z.eigenaarId ? (namen.get(z.eigenaarId)?.name ?? "Gebruiker") : "Gebruiker", metaVan(gesprekId("app", z.id)))),
  ];
  // Elke tijd als nette ISO-tijd: een onleesbare datum (sommige mails) werd NaN en gooide de hele volgorde door elkaar, en
  // een mail met een datum in de toekomst bleef altijd bovenaan staan (16 dec 2026, melding van de eigenaar).
  const tot = nu.getTime();
  const ms = (iso: string): number => {
    const t = Date.parse(iso);
    return Number.isFinite(t) ? Math.min(t, tot) : 0;
  };
  const netjes = rijen.map((r) => ({ ...r, tijd: new Date(ms(r.tijd)).toISOString() }));
  netjes.sort((a, b) => Date.parse(b.tijd) - Date.parse(a.tijd) || a.id.localeCompare(b.id));
  return { rijen: netjes, ontbreekt };
}

// ---- één gesprek -------------------------------------------------------------------------------------------------------

export async function laadGesprek(id: string, nu: Date = new Date()): Promise<InboxGesprek | null> {
  const ref = leesGesprekId(id);
  if (!ref) return null;
  const meta = await leesMeta(id, nu);

  if (ref.kanaal === "webchat") {
    const c = await getConversation(ref.bronId);
    if (!c) return null;
    const zaak = (await alleZaken(600).catch(() => [])).find((z) => z.bron === "chat" && z.bronId === c.id);
    return {
      rij: webchatRij(c, meta, zaak),
      webchatId: c.id,
      berichten: c.messages.map((m) => ({ wie: m.role === "user" ? "klant" : m.role === "assistant" ? "assistent" : "medewerker", naam: m.role === "user" ? "Bezoeker" : m.role === "assistant" ? "Assistent" : (m.by ?? "Medewerker"), tekst: m.content, at: m.at })),
      ...(zaak ? { zaak: { id: zaak.id, nummer: zaak.nummer, status: zaak.status } } : {}),
    };
  }

  if (ref.kanaal === "mail") {
    const cfg = imapConfig();
    const uid = Number(ref.bronId);
    if (!cfg || !Number.isInteger(uid)) return null;
    // eerst de gedeelde lijst (geen tweede IMAP-lading); staat de mail daar niet (meer) in, dan één gerichte lading
    const uitLijst = (await laadInboxLijstGecached(nu).catch(() => null))?.rijen.find((r) => r.id === id);
    const m = uitLijst ? await zoekEnvelop(cfg, uid, 100) : await zoekEnvelop(cfg, uid, 200);
    if (!m) return null;
    const zaak = m.messageId ? (await alleZaken(600).catch(() => [])).find((z) => z.bron === "mail" && z.bronId === m.messageId) : undefined;
    return {
      rij: mailRij(m, meta, zaak),
      mail: { uid, messageId: m.messageId, onderwerp: m.subject ?? "", antwoordAan: m.replyToAddress ?? m.fromAddress },
      // de tekst van de mail haalt het scherm apart op (/api/klantenservice/mail/inbox/:uid); hier alleen de kop
      berichten: [],
      ...(zaak ? { zaak: { id: zaak.id, nummer: zaak.nummer, status: zaak.status } } : {}),
    };
  }

  if (ref.kanaal === "telefoon") {
    const c = await getCall(ref.bronId);
    if (!c) return null;
    const zaak = (await alleZaken(600).catch(() => [])).find((z) => z.bron === "telefoon" && z.bronId === c.id);
    const berichten: InboxBericht[] = c.transcript.filter((t) => t.text.trim()).map((t) => ({ wie: t.who === "ai" ? "assistent" : "klant", naam: t.who === "ai" ? "Assistent" : "Beller", tekst: t.text, at: t.at }));
    if (c.outcome?.summary) berichten.push({ wie: "systeem", naam: "Samenvatting", tekst: c.outcome.summary + (c.outcome.callbackNote ? `\nTerugbellen: ${c.outcome.callbackNote}` : ""), at: c.updatedAt });
    return { rij: telefoonRij(c, meta, zaak), berichten, ...(c.recordingUrl ? { opnameUrl: c.recordingUrl } : {}), ...(zaak ? { zaak: { id: zaak.id, nummer: zaak.nummer, status: zaak.status } } : {}) };
  }

  const z = await getZaak(ref.bronId);
  if (!z || z.bron !== "chat") return null;
  const namen = await userDirectory([z.eigenaarId ?? ""]).catch(() => new Map<string, { name: string }>());
  const naam = z.eigenaarId ? (namen.get(z.eigenaarId)?.name ?? "Gebruiker") : "Gebruiker";
  const b = await berichtenVanChatZaak(z).catch(() => []);
  return {
    rij: appRij(z, naam, meta),
    berichten: b.map((x) => ({ wie: x.wie === "klant" ? "klant" : x.wie === "assistent" ? "assistent" : "medewerker", naam: x.wie === "klant" ? naam : x.wie === "assistent" ? "Assistent" : "Medewerker", tekst: x.tekst, at: x.at })),
    zaak: { id: z.id, nummer: z.nummer, status: z.status },
  };
}

async function zoekEnvelop(cfg: NonNullable<ReturnType<typeof imapConfig>>, uid: number, limit: number): Promise<ImapEnvelope | null> {
  return (await fetchInboxList(cfg, limit)).find((x) => x.uid === uid) ?? null;
}

// ---- de agents ---------------------------------------------------------------------------------------------------------

const ONLINE_MS = 60 * 60 * 1000;

export async function laadAgents(rijen: InboxRij[], nu: Date = new Date()): Promise<Agent[]> {
  const [medewerkers, beheer] = await Promise.all([leesKlantenservice(nu.getTime()), platformAdminIds().catch(() => [] as string[])]);
  const ids = [...new Set([...Object.keys(medewerkers), ...beheer])];
  if (ids.length === 0) return [];
  const users = await prisma.user.findMany({ where: { id: { in: ids }, disabledAt: null }, select: { id: true, fullName: true, lastLoginAt: true } }).catch(() => []);
  const open = new Map<string, number>();
  for (const r of rijen) if (r.meta.toegewezenAan && !r.meta.geslotenOp) open.set(r.meta.toegewezenAan, (open.get(r.meta.toegewezenAan) ?? 0) + 1);
  return users
    .map((u) => ({
      userId: u.id,
      naam: u.fullName,
      initialen: u.fullName.split(/\s+/).filter(Boolean).map((d) => d[0]!.toUpperCase()).slice(0, 2).join("") || "?",
      online: !!u.lastLoginAt && nu.getTime() - u.lastLoginAt.getTime() < ONLINE_MS,
      open: open.get(u.id) ?? 0,
      beheer: beheer.includes(u.id),
    }))
    .sort((a, b) => Number(b.online) - Number(a.online) || a.naam.localeCompare(b.naam));
}
