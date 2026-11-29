import { describe, expect, it } from "vitest";
import { BASIS_LOCALES } from "@/lib/i18n/config";
import { PUSH_SJABLOON_NL, WORKER_PUSH, machinePush, pushTeksten } from "@/lib/i18n/worker-push";

// De pushteksten in de machinetalen (29 nov 2026): de talen-motor vertaalt het Nederlandse sjabloon (tekst met plaatshouders),
// machinePush maakt er weer de functies van WORKER_PUSH van. Het Nederlandse sjabloon moet dus precies de Nederlandse
// functies geven, anders zegt een Duitse push iets anders dan de Nederlandse.

const GESPLITST = new Set(["followMore", "idOkVolgende", "callTitle", "lijnTitle", "payoutIncompleteBody"]);
const uitSjabloon = machinePush(PUSH_SJABLOON_NL, WORKER_PUSH.en);

describe("pushsjabloon voor de machinetalen", () => {
  it("het Nederlandse sjabloon geeft precies de Nederlandse pushteksten", () => {
    const nl = WORKER_PUSH.nl as unknown as Record<string, unknown>;
    const s = uitSjabloon as unknown as Record<string, unknown>;
    for (const [k, v] of Object.entries(nl)) {
      if (GESPLITST.has(k)) continue;
      if (typeof v === "function") {
        const args = Array.from({ length: v.length }, (_, i) => `‹${i + 1}›`);
        expect((s[k] as (...a: string[]) => string)(...args), k).toBe((v as (...a: string[]) => string)(...args));
      } else expect(s[k], k).toEqual(v);
    }
  });

  it("de teksten met een keuze (enkel-/meervoud, video, soort bericht, reden)", () => {
    const nl = WORKER_PUSH.nl;
    for (const n of [1, 2, 5]) expect(uitSjabloon.followMore(n)).toBe(nl.followMore(n));
    for (const n of [0, 1, 3]) expect(uitSjabloon.idOkVolgende("Je gegevens", n)).toBe(nl.idOkVolgende("Je gegevens", n));
    for (const v of [true, false]) expect(uitSjabloon.callTitle("Sam", v)).toBe(nl.callTitle("Sam", v));
    for (const soort of ["terugbelverzoek", "voicemail", "sms"] as const) expect(uitSjabloon.lijnTitle(soort, "06 123")).toBe(nl.lijnTitle(soort, "06 123"));
    for (const r of ["iban", "dest", "pending"] as const) expect(uitSjabloon.payoutIncompleteBody(r)).toBe(nl.payoutIncompleteBody(r));
  });

  it("elke functie heeft een sjabloon, en de dag- en maandnamen zijn compleet", () => {
    const sjabloon = PUSH_SJABLOON_NL as unknown as Record<string, unknown>;
    for (const [k, v] of Object.entries(WORKER_PUSH.nl)) if (typeof v === "function" && !GESPLITST.has(k)) expect(typeof sjabloon[k], k).toBe("string");
    expect(PUSH_SJABLOON_NL.datum.wd).toHaveLength(7);
    expect(PUSH_SJABLOON_NL.datum.mon).toHaveLength(12);
  });

  it("zonder vertaling het Engels; een half vertaald paar blijft Engels", () => {
    expect(machinePush(undefined, WORKER_PUSH.en)).toBe(WORKER_PUSH.en);
    const half = machinePush({ followMoreEen: "(+{n} Tag)", approvedTitle: "✅ Stunden genehmigt", approvedPaid: "{bedrag} ist unterwegs." }, WORKER_PUSH.en);
    expect(half.followMore(2)).toBe(WORKER_PUSH.en.followMore(2));
    expect(half.approvedTitle).toBe("✅ Stunden genehmigt");
    expect(half.approvedPaid("€ 12,00")).toBe("€ 12,00 ist unterwegs.");
    expect(half.cancelledTitle("Bediening")).toBe(WORKER_PUSH.en.cancelledTitle("Bediening"));
  });

  it("de handgemaakte talen blijven precies zoals ze waren", () => {
    for (const l of BASIS_LOCALES) expect(pushTeksten(l)).toBe(WORKER_PUSH[l]);
  });
});
