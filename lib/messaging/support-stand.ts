// ---------------------------------------------------------------------------
// Wie antwoordt in de supportchat (29 nov 2026, eigenaar: "er een AI op die overgenomen kan worden door een admin").
// Eerst de assistent (lib/messaging/support-ai.ts). Hij zwijgt zodra een beheerder het overneemt (knop of zelf een bericht)
// of de gebruiker om een medewerker vraagt; "Terug aan de assistent" zet hem weer aan. Vergeet een beheerder dat, dan
// antwoordt de assistent 24 uur na het laatste bericht van de medewerker vanzelf weer (een gesprek valt nooit stil).
// De stand staat op het gesprek (meta.support). Puur: geen opslag, ook de client importeert dit.
// ---------------------------------------------------------------------------

/** Afzender van de berichten van de assistent (geen account; de chat toont "ZekerFlex Support"). */
export const SUPPORT_AI_ID = "zekerflex-assistent";

/** Zo lang na het laatste bericht van de medewerker (of na de vraag om een medewerker) zwijgt de assistent. */
export const MENS_VERLOOPT_MS = 24 * 3_600_000;

export interface SupportStand {
  /** een beheerder nam het over: wie, sinds wanneer en zijn laatste bericht (ISO) */
  mens?: { door: string; sinds: string; laatste: string };
  /** de gebruiker vroeg om een medewerker, of de assistent wist het niet (ISO) */
  wacht?: string;
}

/** ai = de assistent antwoordt · wacht = een medewerker is gevraagd · mens = een medewerker heeft het overgenomen */
export type SupportModus = "ai" | "wacht" | "mens";

/** Wat de chat ervan te zien krijgt (GET /api/inbox/:id): de stand en de naam van de medewerker die het heeft. */
export interface SupportVoorClient {
  modus: SupportModus;
  door: string | null;
}

const vers = (iso: string | undefined, now: number) => {
  const t = iso ? Date.parse(iso) : NaN;
  return Number.isFinite(t) && now - t < MENS_VERLOOPT_MS;
};

export function supportModus(stand: SupportStand | undefined, now = Date.now()): SupportModus {
  if (stand?.mens && vers(stand.mens.laatste, now)) return "mens";
  if (stand?.wacht && vers(stand.wacht, now)) return "wacht";
  return "ai";
}

/**
 * De stand, ook voor een gesprek van vóór de assistent (zonder meta.support): schreef een medewerker daar in de laatste 24 uur,
 * dan heeft die het nog. Anders zou de assistent na de uitrol midden in een lopend gesprek gaan antwoorden.
 */
export function standMetBerichten(
  stand: SupportStand | undefined,
  berichten: readonly { from: string; at: string; kind: string }[],
  eigenaar: string,
): SupportStand | undefined {
  if (stand) return stand;
  const mens = [...berichten].reverse().find((m) => m.kind !== "system" && m.from !== eigenaar && m.from !== "system" && m.from !== SUPPORT_AI_ID);
  return mens ? { mens: { door: mens.from, sinds: mens.at, laatste: mens.at } } : undefined;
}

/** Een beheerder neemt het over (de knop). */
export function overnemen(adminId: string, now = new Date()): SupportStand {
  const t = now.toISOString();
  return { mens: { door: adminId, sinds: t, laatste: t } };
}

/** Een beheerder schreef in het gesprek: dat is overnemen, of de overname loopt door. */
export function medewerkerSchreef(stand: SupportStand | undefined, adminId: string, now = new Date()): SupportStand {
  const t = now.toISOString();
  const sinds = stand?.mens && supportModus(stand, now.getTime()) === "mens" ? stand.mens.sinds : t;
  return { mens: { door: adminId, sinds, laatste: t } };
}

/** De gebruiker vraagt om een medewerker. Heeft een medewerker het al, of wacht hij al, dan blijft het zo. */
export function vraagMedewerker(stand: SupportStand | undefined, now = new Date()): SupportStand {
  const modus = supportModus(stand, now.getTime());
  if (modus !== "ai") return stand ?? {};
  return { wacht: now.toISOString() };
}

/** Terug aan de assistent. */
export const teruggeven = (): SupportStand => ({});

// Vraagt iemand om een mens? Alleen duidelijke zinnen, in de vijf talen van de werker-app (en wat Duits/Frans/Spaans). Niet
// het losse woord "medewerker": een bedrijf vraagt ook "hoe voeg ik een medewerker toe?". De woordgrens is een letter uit elk
// schrift (\p{L}), want \b kent alleen Latijnse letters zonder accent (ą, ă en Cyrillisch vallen er anders buiten).
const woorden = (...zinnen: string[]) => new RegExp(`(^|[^\\p{L}])(${zinnen.join("|")})(?=$|[^\\p{L}])`, "iu");
const MENS_WOORDEN = [
  woorden(
    "(met|naar) een (medewerker|mens|persoon)",
    "(medewerker|mens|persoon|iemand) (spreken|bellen)",
    "wil (graag )?(een |met een )?mens", // niet "wil een medewerker": dat is ook "ik wil een medewerker toevoegen"
    "echte? (mens|persoon)",
    "iemand van zekerflex",
    "klantenservice",
    "geen (bot|robot|computer)",
  ),
  woorden("human", "real person", "live agent", "(talk|speak|chat) (to|with) (a |an )?(person|agent|someone|staff)", "customer service", "not a bot"),
  // Pools en Oekraïens verbuigen: de stam plus een korte uitgang (człowiekiem, оператора)
  woorden("człowiek\\p{L}{0,3}", "konsultant\\p{L}{0,3}", "z pracownikiem", "prawdziw(a|ą) osob(a|ą)"),
  woorden("om real", "operator(ul)?", "persoan(ă|a) real(ă|a)", "cu un angajat"),
  woorden("людин\\p{L}{0,3}", "оператор\\p{L}{0,3}", "співробітник\\p{L}{0,3}", "консультант\\p{L}{0,3}"),
  woorden("mitarbeiter sprechen", "(einen|mit einem) menschen", "un humain", "una persona real", "agente humano"),
];

export function vraagtOmMedewerker(tekst: string): boolean {
  const t = tekst.trim();
  return t.length > 0 && t.length <= 400 && MENS_WOORDEN.some((r) => r.test(t));
}

// Alleen een groet (ook het "Hoi, ik heb een vraag." waarmee de chat het gesprek opent): dan vragen we waarmee we helpen.
const GROET =
  /^(hoi|hallo|hey|hi|hello|goedemorgen|goedemiddag|goedenavond|dag|cześć|dzień dobry|witam|bună( ziua)?|salut|привіт|добрий день|вітаю)[\s,!.]*((ik heb een vraag|i have a question|mam pytanie|am o întrebare|у мене (є )?питання)[\s.!]*)?$/iu;

export function isAlleenGroet(tekst: string): boolean {
  return GROET.test(tekst.trim());
}

/**
 * Het gesprek tot nu toe voor de assistent (de laatste `max` tekstberichten vóór `totId`): de gebruiker is "user", de
 * assistent en de medewerkers zijn "assistant". Geen systeemregels, ingetrokken berichten of bijlagen.
 */
export function gesprekVoorAssistent(
  berichten: readonly { id: string; from: string; kind: string; text: string; deleted?: boolean }[],
  eigenaar: string,
  totId: string,
  max = 10,
): { role: "user" | "assistant"; content: string }[] {
  const tot = berichten.findIndex((m) => m.id === totId);
  return (tot === -1 ? berichten : berichten.slice(0, tot))
    .filter((m) => m.kind === "text" && !m.deleted && m.from !== "system" && m.text.trim())
    .slice(-max)
    .map((m) => ({ role: m.from === eigenaar ? ("user" as const) : ("assistant" as const), content: m.text.slice(0, 600) }));
}

/** Het model zet dit achter een antwoord als een medewerker het moet overnemen (lib/brain/index.ts, support). */
export const MEDEWERKER_MERK = "[MEDEWERKER]";

/** Haalt het merk uit het antwoord en zegt of het erin stond. */
export function leesMerk(antwoord: string): { tekst: string; naarMens: boolean } {
  const naarMens = antwoord.toUpperCase().includes(MEDEWERKER_MERK);
  return { tekst: antwoord.replace(/\[\s*MEDEWERKER\s*\]/gi, "").trim(), naarMens };
}
