import { amsterdamDayKey } from "@/lib/time/amsterdam";
import type { ViaStap } from "@/lib/klusconcept/via";

// ---------------------------------------------------------------------------
// Via welk eigen kanaal kwam een bedrijf op /klus-plaatsen? (10 dec 2026, eigenaar: de site trekt nog geen bedrijven aan, dus
// komen ze via flyers, bellen en de eigen sociale media; zonder meting is niet te zien wat werkt.)
// De link is /klus-plaatsen?via=flyer (of bellen, facebook, instagram, linkedin, google). Alleen een vaste lijst kanalen en een
// totaal per maand: geen persoon, geen adres, geen cookie, geen eigen tekst uit de link. De bron "werker" blijft apart
// (lib/klusconcept/via.ts). Puur (geen prisma, kv of React), zodat de pagina, de route, het beheer en de test hem delen.
// ---------------------------------------------------------------------------

// "vision" (28 dec): de knoppen onder de scanlijst van XR Vision (/vision): verhuizers of opruimhulp inhuren.
export const KANALEN = ["flyer", "bellen", "facebook", "instagram", "linkedin", "google", "vision"] as const;
export type Kanaal = (typeof KANALEN)[number];

/** Hoe het kanaal in het beheer heet. */
export const KANAAL_NAAM: Record<Kanaal, string> = {
  flyer: "Flyer",
  bellen: "Na een telefoongesprek",
  facebook: "Facebook",
  instagram: "Instagram",
  linkedin: "LinkedIn",
  google: "Google-bedrijfsprofiel",
  vision: "XR Vision (scanlijst)",
};

export interface KanaalTelling {
  bezoek: number;
  concept: number;
}
export type KanalenTelling = Record<Kanaal, KanaalTelling>;

/** Het kanaal uit de querystring: alleen een naam uit de vaste lijst (hoofdletters en spaties tellen niet); al het andere is niets. */
export function leesKanaal(waarde: unknown): Kanaal | null {
  const w = Array.isArray(waarde) ? waarde[0] : waarde;
  if (typeof w !== "string") return null;
  const schoon = w.trim().toLowerCase();
  return KANALEN.find((k) => k === schoon) ?? null;
}

/** De link voor op een flyer, in een bericht of in een profiel. */
export function kanaalLink(origin: string, kanaal: Kanaal): string {
  return `${origin.replace(/\/+$/, "")}/klus-plaatsen?via=${kanaal}`;
}

/** De KV-sleutel van de maandtelling (Amsterdamse maand), los van een gebruiker: geen persoonsgegeven. */
export const kanaalSleutel = (nu: Date) => `meting:klus-kanaal:${amsterdamDayKey(nu).slice(0, 7)}`;

const getal = (v: unknown) => Math.max(0, Math.floor(Number(v) || 0));

/** Een (mogelijk leeg of onvolledig) bewaard object als volledige telling: elk kanaal, nooit negatief. */
export function leesKanalenTelling(oud: unknown): KanalenTelling {
  const bron = oud && typeof oud === "object" ? (oud as Record<string, Partial<KanaalTelling> | undefined>) : {};
  const uit = {} as KanalenTelling;
  for (const k of KANALEN) uit[k] = { bezoek: getal(bron[k]?.bezoek), concept: getal(bron[k]?.concept) };
  return uit;
}

/** Een stap erbij tellen voor één kanaal. */
export function telKanaalStap(oud: unknown, kanaal: Kanaal, stap: ViaStap): KanalenTelling {
  const t = leesKanalenTelling(oud);
  t[kanaal][stap] += 1;
  return t;
}
