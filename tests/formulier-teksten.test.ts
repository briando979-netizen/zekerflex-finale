import { describe, expect, it } from "vitest";
import { JOB_SKILLS } from "@/lib/jobs/skills";
import { HOW_IT_WORKS, SALES_PARTNER_FAQ } from "@/lib/sales-partner";
import { formatDemoDate } from "@/lib/demo/slots";
import { ontbrekendInDemo, type DemoFormulier } from "@/lib/demo/validatie";
import { NL_SITE_T, maakSiteT } from "@/lib/i18n/site";
import { CHAT_INTENTS, CHAT_SUGGESTIES, CHAT_TEKSTEN, CHAT_ZINNEN } from "@/lib/marketing/chat-teksten";
import { DEMO_TEKSTEN, DEMO_ZINNEN, demoDagKort, demoDatum, ontbrekendInDemoVertaald } from "@/lib/marketing/demo-teksten";
import { SALES_PARTNER_LIJST_ZINNEN } from "@/lib/marketing/sales-partner-teksten";
import { SOLLICITATIE_VAARDIGHEDEN, SOLLICITATIE_ZINNEN } from "@/lib/marketing/sollicitatie-teksten";

// De vaste zinnen van de chat en de formulieren op de openbare site in elke taal (29 nov 2026, lib/i18n/site.ts): de zinnen staan als
// vt() in een puur bestand en worden Nederlands precies gelijk getoond aan wat er stond. Deze test bewaakt de lijsten die een
// kopie zijn van een lijst elders (interessegebieden, stappen en vragen van de sales-partner), en de melding en datum in het demoformulier.

describe("formulieren en chat: vertaalbare zinnen blijven gelijk aan de bron", () => {
  it("elk interessegebied van de open sollicitatie staat ook als vt()-zin (anders blijft die knop Nederlands)", () => {
    for (const s of JOB_SKILLS) expect(SOLLICITATIE_VAARDIGHEDEN, s).toContain(s);
    expect(SOLLICITATIE_ZINNEN.length).toBeGreaterThan(JOB_SKILLS.length);
  });

  it("elke stap en vraag van /sales-partner (met de huidige bedragen) staat als vt()-zin: verandert er een bedrag, werk dan de lijst bij", () => {
    for (const s of HOW_IT_WORKS) {
      expect(SALES_PARTNER_LIJST_ZINNEN, s.title).toContain(s.title);
      expect(SALES_PARTNER_LIJST_ZINNEN, s.body).toContain(s.body);
    }
    for (const f of SALES_PARTNER_FAQ) {
      expect(SALES_PARTNER_LIJST_ZINNEN, f.q).toContain(f.q);
      expect(SALES_PARTNER_LIJST_ZINNEN, f.a).toContain(f.a);
    }
  });

  it("de melding over wat er nog ontbreekt is in het Nederlands precies ontbrekendInDemo, in elke taal vertaalbaar", () => {
    const leeg: DemoFormulier = { firstName: "", lastName: "", email: "", company: "" };
    const vol: DemoFormulier = { firstName: "Sam", lastName: "de Vries", email: "sam@bedrijf.nl", company: "Bedrijf" };
    const velden = ["firstName", "lastName", "email", "company"] as const;
    // alle 16 combinaties van gevulde en lege velden, met en zonder vinkje, ook een ongeldig adres
    for (let mask = 0; mask < 16; mask++) {
      const form = { ...leeg };
      velden.forEach((v, i) => {
        if (mask & (1 << i)) form[v] = vol[v];
      });
      for (const consent of [false, true]) {
        expect(ontbrekendInDemoVertaald(form, consent, NL_SITE_T), `${mask} ${consent}`).toBe(ontbrekendInDemo(form, consent));
      }
    }
    const slecht = { ...vol, email: "sam@bedrijf" };
    expect(ontbrekendInDemoVertaald(slecht, true, NL_SITE_T)).toBe(ontbrekendInDemo(slecht, true));
    expect(ontbrekendInDemoVertaald(vol, false, NL_SITE_T)).toBe(ontbrekendInDemo(vol, false));
    expect(ontbrekendInDemoVertaald(vol, true, NL_SITE_T)).toBeNull();
    // met een vertaling komt de vertaalde zin eruit
    const en = maakSiteT({
      [DEMO_TEKSTEN.vulNogIn]: "Please fill in: {velden}.",
      [DEMO_TEKSTEN.opsomming]: "{rest} and {laatste}",
      [DEMO_TEKSTEN.jeVoornaam]: "your first name",
      [DEMO_TEKSTEN.jeEmail]: "your email address",
    });
    expect(ontbrekendInDemoVertaald({ ...vol, firstName: "", email: "" }, true, en)).toBe("Please fill in: your first name and your email address.");
  });

  it("de datum en de dagafkorting zijn in het Nederlands precies wat het formulier toonde", () => {
    for (const iso of ["2026-12-01", "2026-12-02", "2027-01-04", "2027-02-26", "2027-03-07"]) expect(demoDatum(iso, NL_SITE_T), iso).toBe(formatDemoDate(iso));
    expect([1, 2, 3, 4, 5, 6, 0].map((i) => demoDagKort(i, NL_SITE_T))).toEqual(["ma", "di", "wo", "do", "vr", "za", "zo"]);
    const en = maakSiteT({ dinsdag: "Tuesday", december: "December" });
    expect(demoDatum("2026-12-01", en)).toBe("Tuesday 1 December 2026");
    expect(demoDagKort(2, en)).toBe("Tu");
  });

  it("alle zinnen die de chat en het demoformulier tonen, staan in de lijst die de pagina meegeeft", () => {
    for (const z of [...Object.values(CHAT_TEKSTEN), ...CHAT_SUGGESTIES, ...CHAT_INTENTS.flatMap((i) => [i.label, i.ask])]) expect(CHAT_ZINNEN, z).toContain(z);
    for (const z of Object.values(DEMO_TEKSTEN)) expect(DEMO_ZINNEN, z).toContain(z);
    // de chat laat in het afsprakenpaneel ook dagen en maanden zien
    expect(CHAT_ZINNEN).toContain("maandag");
    expect(CHAT_ZINNEN).toContain("december");
  });
});
