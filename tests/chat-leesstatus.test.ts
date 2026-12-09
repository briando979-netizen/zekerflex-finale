import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { berichtStatus, type StatusInvoer } from "@/lib/chat/leesstatus";

// WhatsApp-uitbouw (9 dec 2026): de vinkjes bij je eigen bericht. Eén = verstuurd, twee grijze = afgeleverd (de app van een
// ontvanger haalde de chat op na het versturen), twee blauwe = gelezen. Mee in het gewone poll-antwoord, geen extra poll.

const lees = (pad: string) => readFileSync(pad, "utf8");

// a verstuurt om 10:00 Nederlandse tijd (winter: +01:00)
const OP = "2026-12-09T10:00:00+01:00";
const invoer = (over: Partial<StatusInvoer> = {}): StatusInvoer => ({
  van: "a",
  op: OP,
  ontvangers: ["a", "b"],
  gelezen: {},
  laatstGezien: {},
  zonderLeesbewijs: new Set<string>(),
  kijker: "a",
  ...over,
});

describe("berichtStatus", () => {
  it("niemand heeft de chat sinds het versturen opgehaald: één vinkje", () => {
    expect(berichtStatus(invoer())).toBe("verzonden");
    expect(berichtStatus(invoer({ laatstGezien: { b: { lastSeen: "2026-12-09T09:59:00+01:00" } } }))).toBe("verzonden");
    expect(berichtStatus(invoer({ laatstGezien: { b: { lastSeen: null } } }))).toBe("verzonden");
  });

  it("de ontvanger was er na het versturen: afgeleverd (ook met een tijd in UTC)", () => {
    expect(berichtStatus(invoer({ laatstGezien: { b: { lastSeen: "2026-12-09T10:00:05+01:00" } } }))).toBe("afgeleverd");
    // 09:01 UTC = 10:01 in Nederland
    expect(berichtStatus(invoer({ laatstGezien: { b: { lastSeen: "2026-12-09T09:01:00.000Z" } } }))).toBe("afgeleverd");
    // je eigen "laatst gezien" telt niet
    expect(berichtStatus(invoer({ laatstGezien: { a: { lastSeen: "2026-12-09T11:00:00+01:00" } } }))).toBe("verzonden");
  });

  it("de ontvanger las het: gelezen; je eigen leesstand telt niet", () => {
    expect(berichtStatus(invoer({ gelezen: { b: "2026-12-09T10:02:00+01:00" } }))).toBe("gelezen");
    expect(berichtStatus(invoer({ gelezen: { b: "2026-12-09T09:58:00+01:00" } }))).toBe("verzonden");
    expect(berichtStatus(invoer({ gelezen: { a: "2026-12-09T10:05:00+01:00" } }))).toBe("verzonden");
  });

  it("leesbevestigingen uit (bij de lezer of bij jou): nooit blauw, wel afgeleverd", () => {
    const gelezen = { b: "2026-12-09T10:02:00+01:00" };
    expect(berichtStatus(invoer({ gelezen, zonderLeesbewijs: new Set(["b"]) }))).toBe("afgeleverd");
    expect(berichtStatus(invoer({ gelezen, zonderLeesbewijs: new Set(["a"]) }))).toBe("afgeleverd");
  });

  it("in een groep is één ontvanger genoeg (zoals het bestaande readByOthers); een beheerder buiten de deelnemers ook", () => {
    const groep = { ontvangers: ["a", "b", "c"] };
    expect(berichtStatus(invoer({ ...groep, gelezen: { c: "2026-12-09T10:03:00+01:00" } }))).toBe("gelezen");
    expect(berichtStatus(invoer({ ...groep, laatstGezien: { c: { lastSeen: "2026-12-09T10:03:00+01:00" } } }))).toBe("afgeleverd");
    expect(berichtStatus(invoer({ gelezen: { beheer1: "2026-12-09T10:03:00+01:00" } }))).toBe("gelezen");
  });

  it("een onleesbare tijd: één vinkje", () => {
    expect(berichtStatus(invoer({ op: "geen-tijd", gelezen: { b: "2026-12-09T10:02:00+01:00" } }))).toBe("verzonden");
  });
});

describe("routes en schermen", () => {
  it("het gesprek (GET /api/inbox/<id>) geeft afgeleverd mee met het echte laatst gezien, vóór de versie", () => {
    const s = lees("app/api/inbox/[threadId]/route.ts");
    expect(s).toContain("const gezien = { ...presence };");
    expect(s.indexOf("const gezien = { ...presence };")).toBeLessThan(s.indexOf("for (const id of privacy.hideOnline)"));
    expect(s).toContain("laatstGezien: gezien,");
    expect(s.indexOf("afgeleverd:")).toBeLessThan(s.indexOf("const versie = lijstVersie("));
  });

  it("de lijst (GET /api/inbox) zet de vinkjes vóór het privacyfilter en vóór de versie", () => {
    const s = lees("app/api/inbox/route.ts");
    expect(s).toContain("r.lastStatus = berichtStatus({");
    expect(s.indexOf("r.lastStatus = berichtStatus({")).toBeLessThan(s.indexOf("for (const id of privacy.hideOnline)"));
    expect(s.indexOf("r.lastStatus = berichtStatus({")).toBeLessThan(s.indexOf("const versie = lijstVersie("));
  });

  it("bubbel en rij tonen twee vinkjes bij afgeleverd, met een eigen label", () => {
    const bubbel = lees("components/chat/MessageBubble.tsx");
    expect(bubbel).toContain("m.afgeleverd ? t.statusDelivered : t.statusSent");
    expect(bubbel).toContain('{m.readByOthers || m.afgeleverd ? "✓✓" : "✓"}');
    const lijst = lees("components/chat/InboxPage.tsx");
    expect(lijst).toContain("<RijVinkjes status={t.lastStatus} />");
  });

  it("de polls van de chat (lijst, gesprek, typt…) houden op bij 401/403", () => {
    const s = lees("components/chat/InboxPage.tsx");
    expect(s).toContain('import { stopMetPollen } from "@/lib/app/sessie-verlopen";');
    expect(s.match(/if \(stopMetPollen\(r\.status\)\)/g)?.length).toBe(3);
    expect(s.match(/if \(pollStopRef\.current\) return;/g)?.length).toBe(3);
  });
});
