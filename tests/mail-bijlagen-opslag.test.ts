import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

// De bijlagen van een mail die een beheerder zelf verstuurde staan op het opslagvolume en zijn in het logboek te openen.

const map = mkdtempSync(path.join(tmpdir(), "zf-mailbijlagen-"));
process.env.MAIL_BIJLAGEN_DIR = map;

const h = vi.hoisted(() => ({ berichten: new Map<string, unknown>() }));
vi.mock("@/lib/mail/store", () => ({ readSentMessage: vi.fn(async (id: string) => h.berichten.get(id) ?? null) }));
vi.mock("@/lib/auth/handlers", () => ({
  withAdminAccess:
    (_rollen: string[], handler: (request: Request, ctx: { params: Record<string, string>; principal: { userId: string } }) => Promise<Response>) =>
    async (request: Request, ctx: { params: Promise<Record<string, string>> }) => {
      try {
        return await handler(request, { params: await ctx.params, principal: { userId: "admin" } });
      } catch (e) {
        return new Response(null, { status: (e as { status?: number }).status ?? 500 });
      }
    },
}));

import { bewaartInhoud } from "@/lib/mail/bijlagen-log";
import { bewaarBijlagen, leesBewaardeBijlage } from "@/lib/mail/bijlagen-opslag";
import { GET } from "@/app/api/admin/mail/sent/[id]/attachment/[index]/route";

const haal = (id: string, index: string) => GET(new Request(`http://localhost/api/admin/mail/sent/${id}/attachment/${index}`), { params: Promise.resolve({ id, index }) } as never);

beforeEach(() => h.berichten.clear());
afterAll(() => rmSync(map, { recursive: true, force: true }));

describe("welke mail zijn bijlagen bewaart", () => {
  it("alleen mail die een beheerder zelf schreef", () => {
    expect(bewaartInhoud("admin-bericht")).toBe(true);
    expect(bewaartInhoud("sales-outreach")).toBe(true);
    expect(bewaartInhoud("loonstrook")).toBe(false);
    expect(bewaartInhoud("generic")).toBe(false);
    expect(bewaartInhoud(undefined)).toBe(false);
  });
});

describe("de opslag", () => {
  it("bewaart en leest een bijlage terug", async () => {
    expect(await bewaarBijlagen("abc123", [{ content: Buffer.from("pdf-inhoud") }, { content: "tekst" }])).toEqual([true, true]);
    expect((await leesBewaardeBijlage("abc123", 0))?.toString()).toBe("pdf-inhoud");
    expect((await leesBewaardeBijlage("abc123", 1))?.toString()).toBe("tekst");
    expect(await leesBewaardeBijlage("abc123", 2)).toBeNull();
  });

  it("een raar id komt nooit op schijf en leest niets", async () => {
    expect(await bewaarBijlagen("../weg", [{ content: "x" }])).toEqual([false]);
    expect(await leesBewaardeBijlage("../abc123", 0)).toBeNull();
    expect(await leesBewaardeBijlage("abc123", -1)).toBeNull();
  });
});

describe("GET /api/admin/mail/sent/:id/attachment/:index", () => {
  it("geeft een bewaarde bijlage als download", async () => {
    await bewaarBijlagen("mail01", [{ content: Buffer.from("%PDF-factuur") }]);
    h.berichten.set("mail01", { id: "mail01", attachments: [{ naam: "factuur.pdf", soort: "application/pdf", bytes: 12, bewaard: true }] });
    const res = await haal("mail01", "0");
    expect(res.status).toBe(200);
    expect(res.headers.get("Content-Type")).toBe("application/pdf");
    expect(res.headers.get("Content-Disposition")).toContain('attachment; filename="factuur.pdf"');
    expect(Buffer.from(await res.arrayBuffer()).toString()).toBe("%PDF-factuur");
  });

  it("geeft niets bij een bijlage zonder bewaarde inhoud, een onbekend bericht of een raar id", async () => {
    h.berichten.set("mail02", { id: "mail02", attachments: [{ naam: "strook.pdf", soort: "application/pdf", bytes: 9 }] });
    expect((await haal("mail02", "0")).status).toBe(404);
    expect((await haal("bestaat-niet", "0")).status).toBe(404);
    expect((await haal("mail02", "5")).status).toBe(404);
    expect((await haal("..%2Fx", "0")).status).toBe(422);
    expect((await haal("mail02", "x")).status).toBe(422);
  });
});
