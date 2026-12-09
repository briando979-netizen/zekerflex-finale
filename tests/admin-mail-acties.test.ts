import { afterEach, describe, expect, it, vi } from "vitest";

// Beheer → Mailbox: de acties op een bericht (gelezen/ongelezen, ster, afhandelen) en "Meer laden".

const requirePrincipal = vi.fn();
const requireRole = vi.fn();
vi.mock("@/lib/auth", () => ({
  requirePrincipal: (...a: unknown[]) => requirePrincipal(...a),
  requireRole: (...a: unknown[]) => requireRole(...a),
}));
const imapConfig = vi.fn();
vi.mock("@/lib/mail", () => ({ imapConfig: (...a: unknown[]) => imapConfig(...a) }));
const recordAudit = vi.fn();
vi.mock("@/lib/audit", () => ({ recordAudit: (...a: unknown[]) => recordAudit(...a) }));

const fetchInboxList = vi.fn();
const zetVlag = vi.fn();
const verplaats = vi.fn();
const terugNaarPostvak = vi.fn();
const sluit = vi.fn();
vi.mock("@/lib/mail/imap", () => ({
  fetchInboxList: (...a: unknown[]) => fetchInboxList(...a),
  fetchMessageContent: vi.fn(),
  zetVlag: (...a: unknown[]) => zetVlag(...a),
  terugNaarPostvak: (...a: unknown[]) => terugNaarPostvak(...a),
  openWerkSessie: async () => ({ verplaats: (...a: unknown[]) => verplaats(...a), sluit: () => sluit() }),
}));

import { GET as getInbox } from "@/app/api/admin/mail/inbox/route";
import { POST as actie } from "@/app/api/admin/mail/inbox/[uid]/route";

const CFG = { host: "imap.transip.email", port: 993, secure: true, user: "info@zekerflex.com", pass: "x" };
const doe = (uid: string, body: unknown) =>
  actie(new Request(`http://localhost/api/admin/mail/inbox/${uid}`, { method: "POST", body: JSON.stringify(body) }), { params: Promise.resolve({ uid }) });

function klaar() {
  requirePrincipal.mockResolvedValue({ userId: "admin1", email: "admin@zekerflex.com" });
  requireRole.mockImplementation(() => undefined);
  imapConfig.mockReturnValue(CFG);
}

afterEach(() => vi.clearAllMocks());

describe("POST /api/admin/mail/inbox/:uid", () => {
  it("zet een ster en haalt gelezen weg met de juiste vlag", async () => {
    klaar();
    expect((await doe("7", { actie: "ster" })).status).toBe(200);
    expect(zetVlag).toHaveBeenLastCalledWith(CFG, 7, "+FLAGS (\\Flagged)");
    expect((await doe("7", { actie: "ongelezen" })).status).toBe(200);
    expect(zetVlag).toHaveBeenLastCalledWith(CFG, 7, "-FLAGS (\\Seen)");
    expect(verplaats).not.toHaveBeenCalled();
  });

  it("afhandelen verplaatst naar de map Afgehandeld, sluit de sessie en legt het vast", async () => {
    klaar();
    verplaats.mockResolvedValue(true);
    const res = await doe("12", { actie: "afhandelen" });
    expect(res.status).toBe(200);
    expect(verplaats).toHaveBeenCalledWith(12, "Afgehandeld");
    expect(sluit).toHaveBeenCalledTimes(1);
    expect(recordAudit).toHaveBeenCalledTimes(1);
    expect(zetVlag).not.toHaveBeenCalled();
  });

  it("meldt het als de mailserver niet kan verplaatsen, en sluit de sessie toch", async () => {
    klaar();
    verplaats.mockResolvedValue(false);
    const res = await doe("12", { actie: "afhandelen" });
    expect(res.status).toBeGreaterThanOrEqual(500);
    expect(sluit).toHaveBeenCalledTimes(1);
    expect(recordAudit).not.toHaveBeenCalled();
  });

  it("weigert een onbekende actie en een ongeldig bericht", async () => {
    klaar();
    expect((await doe("7", { actie: "verwijderen" })).status).toBe(422);
    expect((await doe("abc", { actie: "ster" })).status).toBe(422);
    expect(zetVlag).not.toHaveBeenCalled();
  });
});

describe("GET /api/admin/mail/inbox?limit=", () => {
  it("laadt meer berichten, maar nooit meer dan 200", async () => {
    klaar();
    fetchInboxList.mockResolvedValue(Array.from({ length: 100 }, (_, i) => ({ uid: i + 1, seen: true })));
    const res = await getInbox(new Request("http://localhost/api/admin/mail/inbox?limit=100"), { params: Promise.resolve({}) });
    expect(fetchInboxList).toHaveBeenCalledWith(CFG, 100);
    expect((await res.json()).meer).toBe(true);
    await getInbox(new Request("http://localhost/api/admin/mail/inbox?limit=9999"), { params: Promise.resolve({}) });
    expect(fetchInboxList).toHaveBeenLastCalledWith(CFG, 200);
  });
});

describe("de map Afgehandeld", () => {
  it("leest de lijst van de eigen map met ?map=afgehandeld en negeert een onbekende map", async () => {
    klaar();
    fetchInboxList.mockResolvedValue([]);
    await getInbox(new Request("http://localhost/api/admin/mail/inbox?map=afgehandeld"), { params: Promise.resolve({}) });
    expect(fetchInboxList).toHaveBeenLastCalledWith(CFG, 50, "Afgehandeld");
    await getInbox(new Request("http://localhost/api/admin/mail/inbox?map=Trash"), { params: Promise.resolve({}) });
    expect(fetchInboxList).toHaveBeenLastCalledWith(CFG, 50);
  });

  it("zet een bericht terug in het postvak, alleen vanuit de eigen map", async () => {
    klaar();
    terugNaarPostvak.mockResolvedValue(true);
    expect((await doe("9", { actie: "terugzetten", map: "afgehandeld" })).status).toBe(200);
    expect(terugNaarPostvak).toHaveBeenCalledWith(CFG, 9, "Afgehandeld");
    expect((await doe("9", { actie: "terugzetten" })).status).toBe(422);
    expect((await doe("9", { actie: "afhandelen", map: "afgehandeld" })).status).toBe(422);
    expect(verplaats).not.toHaveBeenCalled();
  });

  it("zet een vlag in de eigen map als het bericht daar staat", async () => {
    klaar();
    expect((await doe("9", { actie: "ster", map: "afgehandeld" })).status).toBe(200);
    expect(zetVlag).toHaveBeenLastCalledWith(CFG, 9, "+FLAGS (" + String.fromCharCode(92) + "Flagged)", "Afgehandeld");
  });
});
