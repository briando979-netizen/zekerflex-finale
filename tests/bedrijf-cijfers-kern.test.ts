import { describe, expect, it } from "vitest";
import {
  DAG_MS,
  GEEN_CIJFERS,
  MIN_METINGEN,
  gemiddeldeBetaalDagen,
  gemiddeldeReactieDagen,
  jaarTerug,
  keuzePercentage,
  naarHeleDagen,
  type CijferFactuur,
  type CijferKlus,
  type CijferReactie,
} from "@/lib/employer/bedrijf-cijfers-kern";

// De gemeten cijfers in "Over {bedrijf}" (9 dec 2026): reactietijd, kans op een keuze en betaaltijd. Eerlijkheidsregel: onder drie
// metingen is er geen cijfer. Elke datum heeft een zone (de controle draait in UTC).

const NU = new Date("2026-12-09T12:00:00+01:00");
const SINDS = jaarTerug(NU);
const voor = (dagen: number) => new Date(NU.getTime() - dagen * DAG_MS);
const iso = (d: Date) => d.toISOString();

const reactie = (shiftId: string, status: string, antwoordNa: number | null, dagenGeleden = 20): CijferReactie => {
  const at = voor(dagenGeleden);
  return { shiftId, at: iso(at), status, respondedAt: antwoordNa === null ? null : iso(new Date(at.getTime() + antwoordNa * DAG_MS)) };
};
const MIJN = new Set(["k1", "k2", "k3", "k4", "k5"]);

describe("jaarTerug en naarHeleDagen", () => {
  it("12 maanden is 365 dagen terug", () => {
    expect(jaarTerug(NU).getTime()).toBe(NU.getTime() - 365 * DAG_MS);
  });

  it("rondt naar boven af, nooit mooier dan het is, en nooit onder 1 dag", () => {
    expect(naarHeleDagen(0)).toBe(1);
    expect(naarHeleDagen(0.4 * DAG_MS)).toBe(1);
    expect(naarHeleDagen(1.01 * DAG_MS)).toBe(1); // eerst op een tiende dag afgerond: 1,0
    expect(naarHeleDagen(2 * DAG_MS)).toBe(2);
    expect(naarHeleDagen(2.0000001 * DAG_MS)).toBe(2);
    expect(naarHeleDagen(1.5 * DAG_MS)).toBe(2);
    expect(naarHeleDagen(2.06 * DAG_MS)).toBe(3);
  });

  it("zonder cijfers is alles null", () => {
    expect(GEEN_CIJFERS).toEqual({ reageertDagen: null, kiestProcent: null, betaaltDagen: null });
    expect(MIN_METINGEN).toBe(3);
  });
});

describe("gemiddeldeReactieDagen", () => {
  it("het gemiddelde van de antwoorden (gekozen of afgewezen) op klussen van dit bedrijf", () => {
    const r = [reactie("k1", "accepted", 1), reactie("k2", "declined", 2), reactie("k3", "accepted", 3)];
    expect(gemiddeldeReactieDagen(r, MIJN, SINDS)).toBe(2);
  });

  it("rondt naar boven af: een antwoord na een paar uur is 'binnen 1 dag'", () => {
    const r = [reactie("k1", "accepted", 1 / 24), reactie("k2", "accepted", 2 / 24), reactie("k3", "declined", 3 / 24)];
    expect(gemiddeldeReactieDagen(r, MIJN, SINDS)).toBe(1);
    // 1, 2 en 2 dagen: gemiddeld 1,67, dus binnen 2
    expect(gemiddeldeReactieDagen([reactie("k1", "accepted", 1), reactie("k2", "accepted", 2), reactie("k3", "accepted", 2)], MIJN, SINDS)).toBe(2);
  });

  it("onder drie metingen geen cijfer", () => {
    expect(gemiddeldeReactieDagen([], MIJN, SINDS)).toBeNull();
    expect(gemiddeldeReactieDagen([reactie("k1", "accepted", 1), reactie("k2", "declined", 2)], MIJN, SINDS)).toBeNull();
  });

  it("telt alleen de klussen van dit bedrijf: reacties op klussen van een ander tellen niet mee", () => {
    const r = [reactie("k1", "accepted", 1), reactie("k2", "accepted", 1), reactie("ander1", "accepted", 9), reactie("ander2", "accepted", 9), reactie("ander3", "accepted", 9)];
    expect(gemiddeldeReactieDagen(r, MIJN, SINDS)).toBeNull();
    expect(gemiddeldeReactieDagen([...r, reactie("k3", "accepted", 1)], MIJN, SINDS)).toBe(1);
  });

  it("een ingetrokken, verlopen of nog open reactie en een stil afgehandelde (zonder antwoordmoment) heeft geen antwoordtijd", () => {
    const r = [
      reactie("k1", "accepted", 2),
      reactie("k2", "accepted", 2),
      reactie("k3", "withdrawn", 5),
      reactie("k4", "expired", 30),
      reactie("k5", "pending", null),
      reactie("k1", "accepted", null),
    ];
    expect(gemiddeldeReactieDagen(r, MIJN, SINDS)).toBeNull();
  });

  it("een reactie van langer dan 12 maanden geleden telt niet meer, en een antwoord vóór de reactie is een fout in de gegevens", () => {
    const oud = [reactie("k1", "accepted", 1, 400), reactie("k2", "accepted", 1, 400), reactie("k3", "accepted", 1, 400)];
    expect(gemiddeldeReactieDagen(oud, MIJN, SINDS)).toBeNull();
    const omgekeerd = [reactie("k1", "accepted", -1), reactie("k2", "accepted", -1), reactie("k3", "accepted", -1)];
    expect(gemiddeldeReactieDagen(omgekeerd, MIJN, SINDS)).toBeNull();
    expect(gemiddeldeReactieDagen([{ shiftId: "k1", at: "geen datum", status: "accepted", respondedAt: "ook niet" }], MIJN, SINDS)).toBeNull();
  });
});

describe("keuzePercentage", () => {
  const klus = (id: string, dagenGeleden: number, status: string, toegewezen: number): CijferKlus => ({ id, startsAt: voor(dagenGeleden), status, toegewezen });

  it("klussen met minstens één inplanning gedeeld door alle geplaatste klussen", () => {
    const k = [klus("a", 10, "COMPLETED", 1), klus("b", 20, "COMPLETED", 2), klus("c", 30, "OPEN", 0), klus("d", 40, "FILLED", 1)];
    expect(keuzePercentage(k, NU, SINDS)).toBe(75);
    expect(keuzePercentage([klus("a", 10, "COMPLETED", 1), klus("b", 20, "COMPLETED", 1), klus("c", 30, "OPEN", 0)], NU, SINDS)).toBe(67);
  });

  it("onder drie klussen geen cijfer", () => {
    expect(keuzePercentage([], NU, SINDS)).toBeNull();
    expect(keuzePercentage([klus("a", 10, "COMPLETED", 1), klus("b", 20, "COMPLETED", 1)], NU, SINDS)).toBeNull();
  });

  it("een klus die nog moet beginnen, een concept en een klus van langer dan 12 maanden geleden tellen niet mee", () => {
    const k = [klus("a", 10, "COMPLETED", 1), klus("b", 20, "COMPLETED", 1)];
    expect(keuzePercentage([...k, klus("komend", -5, "OPEN", 0)], NU, SINDS)).toBeNull();
    expect(keuzePercentage([...k, klus("concept", 5, "DRAFT", 0)], NU, SINDS)).toBeNull();
    expect(keuzePercentage([...k, klus("oud", 400, "OPEN", 0)], NU, SINDS)).toBeNull();
    // met een derde, gewone klus erbij is er wel een cijfer
    expect(keuzePercentage([...k, klus("c", 15, "OPEN", 0)], NU, SINDS)).toBe(67);
  });

  it("een geannuleerde klus zonder inplanning telt niet mee; met een inplanning wel", () => {
    const k = [klus("a", 10, "COMPLETED", 1), klus("b", 20, "COMPLETED", 1), klus("c", 25, "OPEN", 0)];
    expect(keuzePercentage([...k, klus("x", 5, "CANCELLED", 0)], NU, SINDS)).toBe(67);
    expect(keuzePercentage([...k, klus("y", 5, "CANCELLED", 1)], NU, SINDS)).toBe(75);
  });

  it("alles gekozen is 100, niets gekozen is 0", () => {
    expect(keuzePercentage([klus("a", 1, "COMPLETED", 1), klus("b", 2, "COMPLETED", 3), klus("c", 3, "COMPLETED", 1)], NU, SINDS)).toBe(100);
    expect(keuzePercentage([klus("a", 1, "OPEN", 0), klus("b", 2, "OPEN", 0), klus("c", 3, "OPEN", 0)], NU, SINDS)).toBe(0);
  });

  it("afronden maakt nooit 100 terwijl er een klus zonder keuze bij zat, en nooit 0 terwijl er wel een keuze was", () => {
    const veel = (gekozen: number, totaal: number) => Array.from({ length: totaal }, (_, i) => klus(`k${i}`, 1 + (i % 300), "COMPLETED", i < gekozen ? 1 : 0));
    expect(keuzePercentage(veel(199, 200), NU, SINDS)).toBe(99);
    expect(keuzePercentage(veel(1, 300), NU, SINDS)).toBe(1);
  });
});

describe("gemiddeldeBetaalDagen", () => {
  const factuur = (uitgegevenDagenGeleden: number, betaaldNa: number | null): CijferFactuur => {
    const uit = voor(uitgegevenDagenGeleden);
    return { issuedAt: uit, paidAt: betaaldNa === null ? null : new Date(uit.getTime() + betaaldNa * DAG_MS) };
  };

  it("het gemiddelde van uitgeven tot betalen", () => {
    expect(gemiddeldeBetaalDagen([factuur(60, 10), factuur(50, 20), factuur(40, 30)], SINDS)).toBe(20);
  });

  it("onder drie betaalde facturen geen cijfer; een factuur zonder betaaldatum of uitgifte telt niet", () => {
    expect(gemiddeldeBetaalDagen([factuur(60, 10), factuur(50, 20)], SINDS)).toBeNull();
    expect(gemiddeldeBetaalDagen([factuur(60, 10), factuur(50, 20), factuur(40, null)], SINDS)).toBeNull();
    expect(gemiddeldeBetaalDagen([factuur(60, 10), factuur(50, 20), { issuedAt: null, paidAt: voor(5) }], SINDS)).toBeNull();
  });

  it("een betaling van langer dan 12 maanden geleden en een betaling vóór de uitgifte tellen niet", () => {
    const oud = [factuur(500, 10), factuur(480, 10), factuur(470, 10)];
    expect(gemiddeldeBetaalDagen(oud, SINDS)).toBeNull();
    const omgekeerd = [factuur(60, -3), factuur(50, -3), factuur(40, -3)];
    expect(gemiddeldeBetaalDagen(omgekeerd, SINDS)).toBeNull();
  });

  it("betalen op dezelfde dag is binnen 1 dag", () => {
    expect(gemiddeldeBetaalDagen([factuur(10, 0), factuur(9, 0.1), factuur(8, 0.2)], SINDS)).toBe(1);
  });
});
