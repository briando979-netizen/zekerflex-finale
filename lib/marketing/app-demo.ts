import {
  DEMO_ANTWOORD_NIEUW,
  DEMO_ARCHIEF,
  DEMO_GEKOZEN,
  DEMO_GESPREKKEN,
  DEMO_GPS,
  DEMO_OPEN,
  DEMO_UREN_KLUS,
  type DEMO_TEKSTEN,
  type DemoBericht,
  type DemoKlus,
  type DemoTab,
} from "@/lib/marketing/app-demo-teksten";

// ---------------------------------------------------------------------------
// De spelregels van de voorbeeld-app (components/marketing/AppDemo.tsx): een pure reducer zonder klok of server. Wat "later"
// gebeurt (het bedrijf kiest jou, de uren worden goedgekeurd, de ander antwoordt) start het scherm met een timer, die dan
// gewoon een actie stuurt. Zo is elke stap hier te testen (tests/app-demo.test.ts).
// ---------------------------------------------------------------------------

export type KlusStatus = "open" | "gereageerd" | "gekozen" | "gewerkt" | "ingediend" | "goedgekeurd" | "betaald";
export type MijnTab = "afwachting" | "gekozen" | "archief";

export interface DemoMelding {
  /** een sleutel uit DEMO_TEKSTEN: het scherm vertaalt hem */
  tekst: keyof typeof DEMO_TEKSTEN;
  waarden?: Record<string, string | number>;
}

export interface DemoState {
  tab: DemoTab;
  mijnTab: MijnTab;
  /** de open klus (detail), het reageerblad, het open gesprek, het urenformulier */
  klus: string | null;
  reageer: boolean;
  chat: string | null;
  urenOpen: boolean;
  status: Record<string, KlusStatus>;
  /** het tarief waarop je reageerde (in centen), per klus */
  bod: Record<string, number>;
  uren: { begin: number; eind: number; pauze: number };
  berichten: Record<string, DemoBericht[]>;
  ongelezen: Record<string, number>;
  /** hoeveel antwoorden de ander al gaf, per gesprek (om de beurt) */
  beurt: Record<string, number>;
  typt: string | null;
  melding: DemoMelding | null;
  push: boolean;
  /** een volgnummer dat elke melding uniek maakt (het scherm zet er een timer op) */
  meldingNr: number;
}

export type DemoActie =
  | { type: "tab"; tab: DemoTab }
  | { type: "mijnTab"; tab: MijnTab }
  | { type: "openKlus"; id: string }
  | { type: "sluitKlus" }
  | { type: "openReageer" }
  | { type: "sluitReageer" }
  | { type: "reageer"; id: string; tariefCent: number }
  | { type: "gekozen"; id: string }
  | { type: "openChat"; id: string }
  | { type: "sluitChat" }
  | { type: "stuur"; id: string; tekst: string; tijd: string }
  | { type: "typt"; id: string }
  | { type: "antwoord"; id: string; tijd: string }
  | { type: "openUren" }
  | { type: "sluitUren" }
  | { type: "zetUren"; veld: "begin" | "eind" | "pauze"; stap: number }
  | { type: "dienUrenIn" }
  | { type: "goedgekeurd" }
  | { type: "melding"; melding: DemoMelding }
  | { type: "meldingWeg"; nr: number }
  | { type: "push" }
  | { type: "opnieuw" };

export const ALLE_KLUSSEN: DemoKlus[] = [...DEMO_OPEN, DEMO_GEKOZEN, DEMO_UREN_KLUS, DEMO_ARCHIEF];

export function klusMet(id: string | null): DemoKlus | undefined {
  return id ? ALLE_KLUSSEN.find((k) => k.id === id) : undefined;
}

/** Afronden op een kwartier: de GPS-tijden worden zo de voorgestelde uren (zoals in de echte app). */
const kwartier = (min: number) => Math.round(min / 15) * 15;

export function beginState(): DemoState {
  const status: Record<string, KlusStatus> = {};
  for (const k of DEMO_OPEN) status[k.id] = "open";
  status[DEMO_GEKOZEN.id] = "gekozen";
  status[DEMO_UREN_KLUS.id] = "gewerkt";
  status[DEMO_ARCHIEF.id] = "betaald";
  const berichten: Record<string, DemoBericht[]> = {};
  const ongelezen: Record<string, number> = {};
  for (const g of DEMO_GESPREKKEN) {
    berichten[g.id] = g.berichten;
    ongelezen[g.id] = g.ongelezen;
  }
  return {
    tab: "ontdekken",
    mijnTab: "gekozen",
    klus: null,
    reageer: false,
    chat: null,
    urenOpen: false,
    status,
    bod: {},
    uren: { begin: kwartier(DEMO_GPS.in), eind: kwartier(DEMO_GPS.uit), pauze: DEMO_UREN_KLUS.pauze },
    berichten,
    ongelezen,
    beurt: {},
    typt: null,
    melding: null,
    push: true,
    meldingNr: 0,
  };
}

/** Gewerkte minuten volgens het urenformulier (nooit minder dan 0). */
export function urenMinuten(u: DemoState["uren"]): number {
  return Math.max(0, u.eind - u.begin - u.pauze);
}

/** Bedrag in centen voor gewerkte minuten tegen een uurtarief, afgerond op hele centen. */
export function bedragCent(minuten: number, tariefCent: number): number {
  return Math.round((minuten * tariefCent) / 60);
}

/** "€ 17,50" (de site schrijft bedragen overal zo, in elke taal: zie ook "Zo werkt het"). */
export function euro(cent: number): string {
  const c = Math.round(cent);
  return `€ ${Math.floor(c / 100)},${String(c % 100).padStart(2, "0")}`;
}

/** "€ 140" voor een schatting ("Verdien ~ € 140"). */
export function euroRond(cent: number): string {
  return `€ ${Math.round(cent / 100)}`;
}

/** "07:05" uit minuten na middernacht. */
export function klok(min: number): string {
  const m = ((Math.round(min) % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
}

/** De klussen per tabblad van Mijn klussen, in een vaste volgorde. */
export function mijnKlussen(s: DemoState, tab: MijnTab): DemoKlus[] {
  const past: Record<MijnTab, KlusStatus[]> = {
    afwachting: ["gereageerd"],
    gekozen: ["gekozen"],
    archief: ["gewerkt", "ingediend", "goedgekeurd", "betaald"],
  };
  return ALLE_KLUSSEN.filter((k) => past[tab].includes(s.status[k.id] ?? "open"));
}

/** De gesprekken in de lijst: alleen met berichten, het nieuwste bovenaan (een gesprek met ongelezen berichten eerst). */
export function gesprekken(s: DemoState): { id: string; naam: string; laatste: DemoBericht; ongelezen: number }[] {
  const namen = new Map<string, string>();
  for (const g of DEMO_GESPREKKEN) namen.set(g.id, g.naam);
  for (const k of ALLE_KLUSSEN) if (!namen.has(k.chat)) namen.set(k.chat, k.bedrijf);
  const uit: { id: string; naam: string; laatste: DemoBericht; ongelezen: number }[] = [];
  for (const [id, lijst] of Object.entries(s.berichten)) {
    const laatste = lijst[lijst.length - 1];
    if (laatste) uit.push({ id, naam: namen.get(id) ?? id, laatste, ongelezen: s.ongelezen[id] ?? 0 });
  }
  return uit.sort((a, b) => b.ongelezen - a.ongelezen || b.laatste.tijd.localeCompare(a.laatste.tijd));
}

export function totaalOngelezen(s: DemoState): number {
  return Object.values(s.ongelezen).reduce((a, b) => a + b, 0);
}

function melden(s: DemoState, melding: DemoMelding): DemoState {
  return { ...s, melding, meldingNr: s.meldingNr + 1 };
}

const GRENS = { begin: [4 * 60, 12 * 60], eind: [10 * 60, 22 * 60], pauze: [0, 60] } as const;

export function demoStap(s: DemoState, a: DemoActie): DemoState {
  switch (a.type) {
    case "tab":
      return { ...s, tab: a.tab, klus: null, reageer: false, chat: null, urenOpen: false };
    case "mijnTab":
      return { ...s, mijnTab: a.tab };
    case "openKlus":
      return klusMet(a.id) ? { ...s, klus: a.id, reageer: false } : s;
    case "sluitKlus":
      return { ...s, klus: null, reageer: false };
    case "openReageer":
      return s.klus && s.status[s.klus] === "open" ? { ...s, reageer: true } : s;
    case "sluitReageer":
      return { ...s, reageer: false };
    case "reageer": {
      if (s.status[a.id] !== "open") return s;
      return melden(
        { ...s, status: { ...s.status, [a.id]: "gereageerd" }, bod: { ...s.bod, [a.id]: a.tariefCent }, reageer: false, klus: null, tab: "mijn", mijnTab: "afwachting" },
        { tekst: "verstuurd" },
      );
    }
    case "gekozen": {
      const k = klusMet(a.id);
      if (!k || s.status[a.id] !== "gereageerd") return s;
      const eerder = s.berichten[k.chat] ?? [];
      return melden(
        {
          ...s,
          status: { ...s.status, [a.id]: "gekozen" },
          mijnTab: s.tab === "mijn" ? "gekozen" : s.mijnTab,
          berichten: { ...s.berichten, [k.chat]: [...eerder, { van: "zij", tekst: k.welkom, tijd: "12:30" }] },
          ongelezen: { ...s.ongelezen, [k.chat]: (s.ongelezen[k.chat] ?? 0) + 1 },
        },
        { tekst: "gekozen", waarden: { bedrijf: k.bedrijf } },
      );
    }
    case "openChat":
      return { ...s, chat: a.id, ongelezen: { ...s.ongelezen, [a.id]: 0 } };
    case "sluitChat":
      return { ...s, chat: null, typt: null };
    case "stuur": {
      const tekst = a.tekst.trim().slice(0, 300);
      if (!tekst) return s;
      return { ...s, berichten: { ...s.berichten, [a.id]: [...(s.berichten[a.id] ?? []), { van: "ik", tekst, tijd: a.tijd, eigen: true }] } };
    }
    case "typt":
      return { ...s, typt: a.id };
    case "antwoord": {
      const vast = DEMO_GESPREKKEN.find((g) => g.id === a.id)?.antwoorden ?? DEMO_ANTWOORD_NIEUW;
      const n = s.beurt[a.id] ?? 0;
      const tekst = vast[n % vast.length] ?? "👍";
      const open = s.chat === a.id;
      return {
        ...s,
        typt: null,
        beurt: { ...s.beurt, [a.id]: n + 1 },
        berichten: { ...s.berichten, [a.id]: [...(s.berichten[a.id] ?? []), { van: "zij", tekst, tijd: a.tijd }] },
        ongelezen: open ? s.ongelezen : { ...s.ongelezen, [a.id]: (s.ongelezen[a.id] ?? 0) + 1 },
      };
    }
    case "openUren":
      return s.status[DEMO_UREN_KLUS.id] === "gewerkt" ? { ...s, urenOpen: true } : s;
    case "sluitUren":
      return { ...s, urenOpen: false };
    case "zetUren": {
      const [min, max] = GRENS[a.veld];
      const nieuw = Math.min(max, Math.max(min, s.uren[a.veld] + a.stap));
      const uren = { ...s.uren, [a.veld]: nieuw };
      // eind nooit vóór begin
      if (uren.eind <= uren.begin) return s;
      return { ...s, uren };
    }
    case "dienUrenIn":
      if (s.status[DEMO_UREN_KLUS.id] !== "gewerkt" || urenMinuten(s.uren) === 0) return s;
      return melden({ ...s, status: { ...s.status, [DEMO_UREN_KLUS.id]: "ingediend" }, urenOpen: false }, { tekst: "ingediend" });
    case "goedgekeurd":
      if (s.status[DEMO_UREN_KLUS.id] !== "ingediend") return s;
      return melden({ ...s, status: { ...s.status, [DEMO_UREN_KLUS.id]: "goedgekeurd" } }, { tekst: "goedgekeurd" });
    case "melding":
      return melden(s, a.melding);
    case "meldingWeg":
      return a.nr === s.meldingNr ? { ...s, melding: null } : s;
    case "push":
      return { ...s, push: !s.push };
    case "opnieuw":
      return { ...beginState(), meldingNr: s.meldingNr + 1 };
  }
}
