import { readFileSync } from "node:fs";
import path from "node:path";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { HERINNER_MAX, herinnerOp, isHerinnerKeuze } from "@/lib/chat/herinner-tijd";
import { videoberichtFormaat, videoberichtNaam, videoberichtType } from "@/lib/chat/videobericht";
import { BUBBLE_NL } from "@/lib/chat/teksten-bubble";
import { BUBBLE_EN, BUBBLE_PL, BUBBLE_RO, BUBBLE_UK } from "@/lib/chat/teksten-bubble-talen";
import { COMPOSER_NL } from "@/lib/chat/teksten-composer";
import { COMPOSER_EN, COMPOSER_PL, COMPOSER_RO, COMPOSER_UK } from "@/lib/chat/teksten-composer-talen";
import { WORKER_PUSH } from "@/lib/i18n/worker-push";
import type { UserPush } from "@/lib/notifications/push";

// Meer zoals WhatsApp, ronde 2 (29 dec 2026): "Herinner me hieraan" op een bericht en ronde videoberichten.

const kv = vi.hoisted(() => ({
  kvDelete: vi.fn(async () => undefined),
  kvFindDue: vi.fn(async () => [] as { key: string; value: unknown }[]),
  kvListKeys: vi.fn(async () => [] as string[]),
  kvSet: vi.fn(async () => undefined),
}));
const store = vi.hoisted(() => ({
  canAccess: vi.fn(() => true),
  getMessageById: vi.fn(async () => null as unknown),
  getThread: vi.fn(async () => ({ id: "t1" }) as unknown),
  previewText: (m: { text: string }) => m.text,
}));
const push = vi.hoisted(() => ({ sendMixedPush: vi.fn(async () => 1) }));
vi.mock("@/lib/prisma", () => ({ prisma: {} }));
vi.mock("@/lib/storage/kv", () => kv);
vi.mock("@/lib/messaging/store", () => store);
vi.mock("@/lib/messaging/contacts", () => ({
  isPlatformAdmin: async () => false,
  userDirectory: async () => new Map([["u_bol", { name: "Bol" }]]),
}));
vi.mock("@/lib/messaging/settings", () => ({ chatPrivacy: async () => ({ noPreview: new Set<string>() }) }));
vi.mock("@/lib/messaging/notify", () => ({ chatUrl: (id: string) => `/berichten?thread=${id}` }));
vi.mock("@/lib/notifications/localized-push", () => push);

const lees = (f: string) => readFileSync(path.join(process.cwd(), f), "utf8").split("\r\n").join("\n");

describe("herinner me hieraan: de tijd", () => {
  const nu = new Date("2026-12-29T23:30:00+01:00");
  it("over 1 uur, over 3 uur, morgen om 09:00 Nederlandse tijd", () => {
    expect(herinnerOp("uur", nu).toISOString()).toBe("2026-12-29T23:30:00.000Z");
    expect(herinnerOp("drie", nu).getTime() - nu.getTime()).toBe(3 * 3_600_000);
    expect(herinnerOp("morgen", nu).toISOString()).toBe("2026-12-30T08:00:00.000Z");
  });
  it("morgen 09:00 klopt ook als de klok de nacht ervoor verzet wordt", () => {
    expect(herinnerOp("morgen", new Date("2027-03-27T12:00:00+01:00")).toISOString()).toBe("2027-03-28T07:00:00.000Z");
  });
  it("alleen de drie keuzes", () => {
    expect(isHerinnerKeuze("uur")).toBe(true);
    expect(isHerinnerKeuze("constructor")).toBe(false);
    expect(isHerinnerKeuze(3)).toBe(false);
  });
});

describe("herinner me hieraan: opslaan en versturen", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    store.getThread.mockResolvedValue({ id: "t1" });
    store.canAccess.mockReturnValue(true);
  });

  it("één sleutel per persoon en bericht, met een grens", async () => {
    const { zetHerinnering } = await import("@/lib/messaging/herinnering");
    const nu = new Date("2026-12-29T10:00:00+01:00");
    const h = await zetHerinnering("u_jan", "t1", "m1", "uur", nu);
    expect(h).toMatchObject({ userId: "u_jan", threadId: "t1", messageId: "m1", op: "2026-12-29T10:00:00.000Z" });
    expect(kv.kvSet).toHaveBeenCalledWith("chat-herinnering:u_jan:m1", expect.objectContaining({ messageId: "m1" }));
    kv.kvListKeys.mockResolvedValueOnce(Array.from({ length: HERINNER_MAX }, (_, i) => `chat-herinnering:u_jan:x${i}`));
    expect(await zetHerinnering("u_jan", "t1", "m2", "uur", nu)).toBe("te-veel");
  });

  it("aan de beurt: eerst weg uit de opslag, dan een push in de eigen taal met het bericht", async () => {
    const { verstuurHerinneringen } = await import("@/lib/messaging/herinnering");
    kv.kvFindDue.mockResolvedValueOnce([
      { key: "chat-herinnering:u_jan:m1", value: { userId: "u_jan", threadId: "t1", messageId: "m1", op: "2026-12-29T09:00:00.000Z", gemaakt: "" } },
    ]);
    store.getMessageById.mockResolvedValueOnce({ id: "m1", from: "u_bol", text: "Bel me morgen", kind: "text" });
    const uit = await verstuurHerinneringen(new Date("2026-12-29T10:00:00+01:00"));
    expect(uit).toEqual({ verstuurd: 1, vervallen: 0 });
    expect(kv.kvDelete).toHaveBeenCalledWith("chat-herinnering:u_jan:m1");
    const [ids, bouw] = push.sendMixedPush.mock.calls[0] as unknown as [string[], (t: typeof WORKER_PUSH.nl) => UserPush];
    expect(ids).toEqual(["u_jan"]);
    const p = bouw(WORKER_PUSH.nl);
    expect(p.title).toBe("⏰ Herinnering: bericht van Bol");
    expect(p.body).toBe("Bel me morgen");
    expect(p.data).toMatchObject({ type: "CHAT", tag: "herinnering-m1", threadId: "t1", url: "/berichten?thread=t1" });
  });

  it("een verwijderd bericht of een gesprek dat je niet meer mag zien: niets", async () => {
    const { verstuurHerinneringen } = await import("@/lib/messaging/herinnering");
    const rij = { key: "chat-herinnering:u_jan:m1", value: { userId: "u_jan", threadId: "t1", messageId: "m1", op: "", gemaakt: "" } };
    kv.kvFindDue.mockResolvedValueOnce([rij]);
    store.getMessageById.mockResolvedValueOnce({ id: "m1", from: "u_bol", text: "x", kind: "text", deleted: true });
    expect(await verstuurHerinneringen()).toEqual({ verstuurd: 0, vervallen: 1 });
    kv.kvFindDue.mockResolvedValueOnce([rij]);
    store.canAccess.mockReturnValueOnce(false);
    expect(await verstuurHerinneringen()).toEqual({ verstuurd: 0, vervallen: 1 });
    expect(push.sendMixedPush).not.toHaveBeenCalled();
  });

  it("de route, de cron, AVG en het soort melding", () => {
    expect(lees("app/api/inbox/[threadId]/herinner/route.ts")).toContain("keuze: z.enum(HERINNER_KEUZES)");
    expect(lees("app/api/internal/chat/gepland/route.ts")).toContain("await verstuurHerinneringen()");
    expect(lees("lib/privacy/user-kv.ts")).toContain('"chat-herinnering:",');
    expect(lees("lib/notifications/push-soort.ts")).toContain('herinnering: "altijd"');
    expect(lees("components/chat/MessageBubble.tsx")).toContain('key: "herinner", label: t.herinner');
    expect(lees("components/chat/InboxPage.tsx")).toContain("<HerinnerKiezer");
    for (const [taal, t] of Object.entries(WORKER_PUSH)) {
      expect(t.herinneringVan("Sam"), taal).toContain("Sam");
      expect(t.herinneringTitel.length, taal).toBeGreaterThan(0);
    }
  });
});

describe("rond videobericht", () => {
  it("mp4 eerst (speelt ook op een iPhone), anders webm; het type zonder codecs", () => {
    expect(videoberichtFormaat(() => true)).toBe("video/mp4;codecs=avc1,mp4a");
    expect(videoberichtFormaat((t) => t.startsWith("video/webm"))).toBe("video/webm;codecs=vp8,opus");
    expect(videoberichtFormaat(() => false)).toBeNull();
    expect(videoberichtType("video/webm;codecs=vp8,opus")).toBe("video/webm");
    expect(videoberichtType("")).toBe("video/webm");
    expect(videoberichtNaam("video/mp4", new Date(0))).toBe("videobericht-0.mp4");
  });

  it("opnemen in de chat, bewaren als bijlage met rond, tonen als rondje", () => {
    const composer = lees("components/chat/Composer.tsx");
    expect(composer).toContain("label={chat.composer.menuVideobericht}");
    expect(composer).toContain('attachment: { ...att, rond: true }');
    const route = lees("app/api/inbox/[threadId]/route.ts");
    expect(route).toContain("rond: z.literal(true).optional(),");
    expect(route).toContain('input.kind === "file" && input.attachment.rond && isVideoType(own.mimeType)');
    const bubble = lees("components/chat/MessageBubble.tsx");
    expect(bubble).toContain("<RondeVideo");
    expect(lees("lib/messaging/store.ts")).toContain('if (m.kind === "file" && m.attachment?.rond) return "🎥 Videobericht";');
    // camera en microfoon gaan uit als het venster dicht gaat
    expect(lees("components/chat/VideoBerichtOpnemer.tsx")).toContain("stroom.current?.getTracks().forEach((tr) => tr.stop());");
  });
});

describe("teksten in vijf talen", () => {
  const sets = [
    [{ BUBBLE_NL, BUBBLE_EN, BUBBLE_PL, BUBBLE_RO, BUBBLE_UK }, ["herinner", "herinnerTitel", "herinnerUur", "herinnerDrie", "herinnerMorgen", "herinnerGezet", "herinnerGezetMorgen", "herinnerMislukt", "videobericht", "videoberichtAfspelen", "videoberichtPauze"]],
    [{ COMPOSER_NL, COMPOSER_EN, COMPOSER_PL, COMPOSER_RO, COMPOSER_UK }, ["menuVideobericht", "videoberichtUitleg", "videoberichtOpnemen", "videoberichtVersturen", "videoberichtAnnuleren", "videoberichtGeenCamera", "videoberichtNietVerstuurd"]],
  ] as const;
  it("elke sleutel in elke taal", () => {
    for (const [talen, sleutels] of sets) {
      for (const [taal, t] of Object.entries(talen)) {
        for (const k of sleutels) {
          const v = (t as Record<string, unknown>)[k];
          expect(typeof v === "string" && v.length > 0, `${taal}.${k}`).toBe(true);
        }
      }
    }
  });
});
