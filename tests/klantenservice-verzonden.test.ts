import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { GEHEIME_SOORT, MAX_TEKST, schermAf, veiligeVerzonden, zoekAdres } from "@/lib/klantenservice/verzonden";

// 27 dec 2026 (eigenaar: "ik wil uitgaande mails zien"): de map Verzonden in de klantenservice. Het verzendlog bevat de
// volledige inhoud van elke mail, ook inlog- en wachtwoordlinks; een medewerker mag daar nooit mee kunnen inloggen.

const lees = (p: string) => readFileSync(join(process.cwd(), p), "utf8").replace(/\r\n/g, "\n");

const basis = { id: "m1", at: "2026-12-27T10:00:00.000Z", to: ["klant@voorbeeld.test"], subject: "Je dienst morgen", delivered: true, transport: "smtp" };

describe("de veilige rij uit het verzendlog", () => {
  it("links worden alleen de host, lange sleutels en codes van zes cijfers verdwijnen", () => {
    const t = schermAf("Open https://zekerflex.com/wachtwoord/nieuw?token=abcdefghijklmnopqrstuvwxyz123456 of gebruik code 482913. Bedrag € 3,50 op 27-12-2026, KvK 12345678.");
    expect(t).toContain("[link: zekerflex.com]");
    expect(t).not.toContain("token=");
    expect(t).not.toContain("abcdefghijklmnopqrstuvwxyz123456");
    expect(t).not.toContain("482913");
    expect(t).toContain("€ 3,50 op 27-12-2026, KvK 12345678");
  });

  it("een mail met een persoonlijke link of code toont geen tekst, ook niet in een andere vorm", () => {
    for (const kind of ["verification", "wachtwoord-reset", "passkey-code", "iban-wijziging-code", "team-uitnodiging", "sales-invite", "welcome"]) {
      expect(GEHEIME_SOORT.test(kind), kind).toBe(true);
      const r = veiligeVerzonden({ ...basis, kind, text: "Klik https://zekerflex.com/x?token=geheim" });
      expect(r?.tekst, kind).toBeNull();
    }
  });

  it("een gewone mail toont de afgeschermde tekst, nooit html of de inhoud van een bijlage", () => {
    const r = veiligeVerzonden({
      ...basis,
      kind: "shift",
      text: "Morgen om 9:00. Bekijk https://zekerflex.com/dashboard/klussen/abc",
      html: "<a href=\"https://zekerflex.com/x?token=geheim\">x</a>",
      attachments: [{ naam: "rooster.pdf", soort: "application/pdf", bytes: 10 }],
    } as Parameters<typeof veiligeVerzonden>[0]);
    expect(r).toMatchObject({ id: "m1", aan: ["klant@voorbeeld.test"], onderwerp: "Je dienst morgen", stand: "verstuurd", bijlagen: ["rooster.pdf"] });
    expect(r?.tekst).toBe("Morgen om 9:00. Bekijk [link: zekerflex.com]");
    expect(JSON.stringify(r)).not.toContain("token=geheim");
    expect(Object.keys(r ?? {})).not.toContain("html");
  });

  it("het onderwerp wordt ook afgeschermd en een te lange tekst wordt ingekort", () => {
    const r = veiligeVerzonden({ ...basis, kind: "info", subject: "Je code is 123456", text: "a".repeat(MAX_TEKST + 50) });
    expect(r?.onderwerp).toBe("Je code is ••••••");
    expect(r?.tekst?.length).toBeLessThanOrEqual(MAX_TEKST + 1);
  });

  it("de stand volgt het log: afgemeld, teruggekaatst, mislukt, eigen postbus", () => {
    expect(veiligeVerzonden({ ...basis, suppressed: "nieuwsbrief" })?.stand).toBe("afgemeld");
    expect(veiligeVerzonden({ ...basis, bounce: { soort: "hard", code: "550", at: basis.at } })?.stand).toBe("teruggekaatst");
    expect(veiligeVerzonden({ ...basis, delivered: false, error: "timeout" })?.stand).toBe("mislukt");
    expect(veiligeVerzonden({ ...basis, transport: "mailbox" })?.stand).toBe("eigen-postbus");
    expect(veiligeVerzonden({ at: basis.at })).toBeNull();
  });

  it("zoeken alleen op iets dat op een e-mailadres lijkt", () => {
    expect(zoekAdres(" Klant@Voorbeeld.test ")).toBe("klant@voorbeeld.test");
    expect(zoekAdres("geen adres")).toBeNull();
    expect(zoekAdres(null)).toBeNull();
  });
});

describe("de route en het scherm", () => {
  it("de route voor medewerkers geeft alleen de veilige rij, nooit het volledige log", () => {
    const route = lees("app/api/klantenservice/mail/route.ts");
    expect(route).toContain("eisKlantenservice(principal)");
    expect(route).toContain("veiligeVerzonden");
    expect(route).not.toContain("verzondenLijst");
  });

  it("de inbox heeft de map Verzonden", () => {
    const inbox = lees("components/klantenservice/Inbox.tsx");
    expect(inbox).toContain("<Verzonden ingebed={ingebed} />");
    expect(inbox).toContain(">Verzonden</span>");
  });
});
