import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { AUTH_DICTS } from "@/lib/i18n/auth";
import { FREELANCER_DICTS } from "@/lib/i18n/freelancer";
import { topicAnswer } from "@/lib/chat/public-intents";

// Eén uitleg over wie zzp'er is en wie uitzendkracht (16 dec 2026, een zzp'er uit Polen wees op de tegenstrijdigheid):
// zzp'er = een eigen bedrijf met een Nederlands KVK-nummer óf een geldig EU-btw-nummer (gecontroleerd in VIES); wie geen van
// beide heeft, werkt als uitzendkracht. En: "je werkt voor jezelf" botste met "ZekerFlex maakt de factuur namens jou op", en de
// voorwaarden zeiden dat ZekerFlex niet verantwoordelijk is voor de identiteitscontrole, terwijl de app die zelf doet.

const TALEN = ["nl", "en", "pl", "ro", "uk"] as const;
const ROOT = process.cwd();
const bron = (f: string) => readFileSync(path.join(ROOT, f), "utf8").split("\r\n").join("\n");

// "btw" (nl), "VAT" (en/pl), "TVA" (ro), "ПДВ" (uk)
const BTW = /btw|VAT|TVA|ПДВ/i;
const FACTUREERT_ZELF = /factureert zelf|invoice yourself|sam wystawiasz faktury|emiți singur facturile|сам виставляєш рахунки/i;

describe("zzp'er of uitzendkracht: overal dezelfde uitleg, in alle vijf talen", () => {
  it("de aanmeldkeuze noemt bij Uitzendkracht dat ook een EU-btw-nummer niet nodig is", () => {
    for (const taal of TALEN) {
      expect(AUTH_DICTS[taal].register.kinds.uitzendkracht[1], `auth ${taal}`).toMatch(BTW);
      expect(AUTH_DICTS[taal].register.kinds.zzp[1], `auth zzp ${taal}`).toMatch(BTW);
      expect(AUTH_DICTS[taal].page.subUitzend, `auth subUitzend ${taal}`).toMatch(BTW);
    }
  });

  it("'Geen KVK-nummer?' onder de btw-optie noemt ook het EU-btw-nummer", () => {
    for (const taal of TALEN) expect(AUTH_DICTS[taal].onb.geenKvk, taal).toMatch(BTW);
    expect(AUTH_DICTS.nl.onb.geenKvk).toContain("Geen KVK- of EU-btw-nummer?");
    expect(AUTH_DICTS.nl.onb.geenKvk).not.toContain("Geen KVK-nummer? Kies dan");
  });

  it("de keuze van werkvorm in de werkersapp noemt KVK-nummer of EU-btw-nummer (VIES) en laat ZekerFlex de factuur opmaken", () => {
    for (const taal of TALEN) {
      const f = FREELANCER_DICTS[taal];
      expect(f.fiscaalForm.kinds.zzp.blurb, `zzp ${taal}`).toMatch(BTW);
      expect(f.fiscaalForm.kinds.zzp.blurb, `zzp ${taal}`).toContain("VIES");
      expect(f.fiscaalForm.kinds.zzp.blurb, `zzp ${taal}`).toContain("ZekerFlex");
      expect(f.fiscaalForm.kinds.flexwerker.blurb, `flex ${taal}`).toMatch(BTW);
      expect(f.start.kinds.zzp[1], `start zzp ${taal}`).toContain("ZekerFlex");
      expect(f.start.kinds.zzp[1], `start zzp ${taal}`).toMatch(BTW);
      expect(f.start.kinds.zzp[1], `start zzp ${taal}`).not.toMatch(FACTUREERT_ZELF);
      expect(f.start.kinds.uitzendkracht[1], `start uitzend ${taal}`).toMatch(BTW);
    }
  });

  it("de publieke teksten zeggen: KVK-nummer of EU-btw-nummer, anders uitzendkracht", () => {
    expect(bron("app/(marketing)/voor-freelancers/page.tsx")).toContain("een geldig EU-btw-nummer (we controleren het in VIES)");
    expect(bron("components/marketing/SectorLanding.tsx")).toContain("Nederlands KVK-nummer of een geldig EU-btw-nummer nodig (we controleren het in VIES)");
    expect(bron("lib/kennis/content.ts")).toContain("een geldig EU-btw-nummer");
    expect(bron("lib/seo-vragen.ts")).toContain("controleren we de KVK-inschrijving of het EU-btw-nummer (via VIES)");
    expect(bron("lib/seo-vragen.ts")).not.toContain("Bij een zzp'er controleren we de KVK-inschrijving.");
    expect(topicAnswer("ik heb geen kvk")?.reply).toContain("EU-btw-nummer");
    expect(topicAnswer("moet ik een kvk hebben om te beginnen")?.reply ?? "").not.toMatch(/Als zzp'er heb je een KVK-inschrijving nodig\./);
  });
});

describe("voorwaarden artikel 6: ZekerFlex controleert het identiteitsbewijs, maar staat niet in voor de juistheid", () => {
  const voorwaarden = bron("app/(marketing)/voorwaarden/page.tsx");
  it("zegt niet meer dat ZekerFlex niet verantwoordelijk is voor de identiteitscontrole", () => {
    expect(voorwaarden).not.toContain("voor de identiteitscontrole van Opdrachtnemers");
    expect(voorwaarden).toContain("ZekerFlex controleert het identiteitsbewijs van Opdrachtnemers bij aanmelding, maar staat niet in voor de juistheid daarvan en niet voor de uitvoering van de Opdracht of de nakoming van de Overeenkomst.");
  });
  it("laat de rest van artikel 6 staan", () => {
    expect(voorwaarden).toContain("ZekerFlex is niet verantwoordelijk voor de belastingaangiften van Opdrachtnemers, voor betalingen tussen partijen onderling of voor activiteiten op het account van een gebruiker.");
    expect(voorwaarden).toContain("Elke aansprakelijkheid van ZekerFlex is beperkt tot");
    expect(voorwaarden).toContain("Opdrachtgever en Opdrachtnemer vrijwaren ZekerFlex voor aanspraken van derden.");
  });
});
