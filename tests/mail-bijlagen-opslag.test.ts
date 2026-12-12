import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

// De bijlagen van verzonden mail staan op het opslagvolume, zijn in het logboek te openen en gaan weg met het account.

const map = mkdtempSync(path.join(tmpdir(), "zf-mailbijlagen-"));
process.env.MAIL_BIJLAGEN_DIR = map;

const h = vi.hoisted(() => ({ berichten: new Map<string, unknown>(), aanAdres: [] as string[] }));
vi.mock("@/lib/mail/store", () => ({
  readSentMessage: vi.fn(async (id: string) => h.berichten.get(id) ?? null),
  saveSentMessage: vi.fn(async (rec: { id: string }) => void h.berichten.set(rec.id, rec)),
  sentIdsMetBijlagenAan: vi.fn(async () => h.aanAdres),
}));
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

import { bewaarBijlagen, leesBewaardeBijlage, wisBewaardeBijlagen } from "@/lib/mail/bijlagen-opslag";
import { wisMailbijlagenVan } from "@/lib/mail/bijlagen-wissen";
import { GET } from "@/app/api/admin/mail/sent/[id]/attachment/[index]/route";

const haal = (id: string, index: string) => GET(new Request(`http://localhost/api/admin/mail/sent/${id}/attachment/${index}`), { params: Promise.resolve({ id, index }) } as never);

beforeEach(() => {
  h.berichten.clear();
  h.aanAdres = [];
});
afterAll(() => rmSync(map, { recursive: true, force: true }));

describe("wissen met het account van de ontvanger", () => {
  it("gooit de bestanden weg en laat alleen naam en grootte in het logboek staan", async () => {
    await bewaarBijlagen("wis01", [{ content: Buffer.from("factuur") }]);
    await bewaarBijlagen("blijf01", [{ content: Buffer.from("van een ander") }]);
    h.berichten.set("wis01", { id: "wis01", to: ["weg@voorbeeld.nl"], attachments: [{ naam: "factuur.xml", soort: "application/xml", bytes: 7, bewaard: true }] });
    h.berichten.set("zonder01", { id: "zonder01", to: ["weg@voorbeeld.nl"], attachments: [{ naam: "oud.pdf", soort: "application/pdf", bytes: 3 }] });
    h.aanAdres = ["wis01", "zonder01", "bestaat-niet"];

    expect(await wisMailbijlagenVan("weg@voorbeeld.nl")).toBe(1);
    expect(await leesBewaardeBijlage("wis01", 0)).toBeNull();
    expect((h.berichten.get("wis01") as { attachments: unknown[] }).attachments).toEqual([{ naam: "factuur.xml", soort: "application/xml", bytes: 7 }]);
    expect((await leesBewaardeBijlage("blijf01", 0))?.toString()).toBe("van een ander");
    expect((await haal("wis01", "0")).status).toBe(404);
  });

  it("een leeg adres of een raar id wist niets", async () => {
    expect(await wisMailbijlagenVan("  ")).toBe(0);
    expect(await wisBewaardeBijlagen("../weg")).toBe(false);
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
