import { describe, expect, it } from "vitest";
import { MAX_TEGENBOD_CENTS, tegenbodTariefGeldig } from "@/lib/offers/bedrijf-tegenbod";

// 30 nov 2026: het bedrijf kan het tegenbod van een werker aanpassen. Het tarief moet een heel aantal centen zijn,
// niet onder het minimum van een klus en niet boven de vaste rem.

describe("tegenbod van het bedrijf: tarief", () => {
  it("accepteert een heel bedrag binnen de grenzen", () => {
    expect(tegenbodTariefGeldig(1850, 1620)).toBe(true);
    expect(tegenbodTariefGeldig(1620, 1620)).toBe(true);
    expect(tegenbodTariefGeldig(MAX_TEGENBOD_CENTS, 1620)).toBe(true);
  });

  it("weigert onder het minimum, boven de rem en niet-hele centen", () => {
    expect(tegenbodTariefGeldig(1619, 1620)).toBe(false);
    expect(tegenbodTariefGeldig(MAX_TEGENBOD_CENTS + 1, 1620)).toBe(false);
    expect(tegenbodTariefGeldig(18.5, 1620)).toBe(false);
    expect(tegenbodTariefGeldig(Number.NaN, 1620)).toBe(false);
  });
});
