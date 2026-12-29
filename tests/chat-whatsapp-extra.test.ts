import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it, vi } from "vitest";
import { ALBUM_MIN, zoekAlbums, type AlbumKandidaat } from "@/lib/chat/album";
import { BEL_NL } from "@/lib/chat/teksten-bel";
import { BEL_EN, BEL_PL, BEL_RO, BEL_UK } from "@/lib/chat/teksten-bel-talen";
import { BUBBLE_NL } from "@/lib/chat/teksten-bubble";
import { BUBBLE_EN, BUBBLE_PL, BUBBLE_RO, BUBBLE_UK } from "@/lib/chat/teksten-bubble-talen";
import { ZOEK_NL } from "@/lib/chat/teksten-zoek";
import { ZOEK_EN, ZOEK_PL, ZOEK_RO, ZOEK_UK } from "@/lib/chat/teksten-zoek-talen";
import { WORKER_PUSH } from "@/lib/i18n/worker-push";

vi.mock("@/lib/prisma", () => ({ prisma: {} }));

// Meer zoals WhatsApp (29 dec 2026, eigenaar: "ja doe dat allemaal"): knoppen onder een chatmelding, het getal op het
// app-icoon, delen vanuit een andere app, een klein venster tijdens videobellen en foto's als album.

const lees = (f: string) => readFileSync(path.join(process.cwd(), f), "utf8").split("\r\n").join("\n");

const foto = (id: string, at: string, extra: Partial<AlbumKandidaat> = {}): AlbumKandidaat => ({
  id,
  from: "a",
  at,
  kind: "image",
  text: "",
  attachment: { mediaId: `m-${id}` },
  ...extra,
});

describe("foto's als album", () => {
  const vier = ["1", "2", "3", "4"].map((id, i) => foto(id, `2026-12-29T10:0${i}:00+01:00`));

  it("vier foto's achter elkaar van één afzender zijn één album", () => {
    const albums = zoekAlbums(vier);
    expect(ALBUM_MIN).toBe(4);
    expect([...albums.keys()]).toEqual(["1"]);
    expect(albums.get("1")?.map((f) => f.id)).toEqual(["1", "2", "3", "4"]);
  });

  it("drie foto's blijven los", () => {
    expect(zoekAlbums(vier.slice(0, 3)).size).toBe(0);
  });

  it("een foto met tekst, reacties, een antwoord of eenmalig breekt de reeks; die foto blijft los", () => {
    for (const extra of [{ text: "kijk" }, { reactions: { "👍": ["b"] } }, { replyTo: { id: "x" } }, { eenmalig: true }, { pending: true }]) {
      const reeks = [...vier.slice(0, 2), foto("x", "2026-12-29T10:02:30+01:00", extra), ...vier.slice(2)];
      expect(zoekAlbums(reeks).size, JSON.stringify(extra)).toBe(0);
    }
  });

  it("een andere afzender, meer dan vijf minuten ertussen of een andere dag breekt de reeks", () => {
    expect(zoekAlbums([...vier.slice(0, 2), foto("b", "2026-12-29T10:02:30+01:00", { from: "b" }), ...vier.slice(2)]).size).toBe(0);
    expect(zoekAlbums([...vier.slice(0, 2), foto("3", "2026-12-29T10:20:00+01:00"), foto("4", "2026-12-29T10:21:00+01:00")]).size).toBe(0);
    const middernacht = [
      foto("1", "2026-12-29T23:57:00+01:00"),
      foto("2", "2026-12-29T23:58:00+01:00"),
      foto("3", "2026-12-29T23:59:00+01:00"),
      foto("4", "2026-12-30T00:01:00+01:00"),
    ];
    expect(zoekAlbums(middernacht).size).toBe(0);
  });

  it("de chat toont het album en kan het weer los zetten; de viewer bladert door de reeks", () => {
    const inbox = lees("components/chat/InboxPage.tsx");
    expect(inbox).toContain("zoekAlbums(messages)");
    expect(inbox).toContain("<AlbumBlok");
    expect(inbox).toContain("setLosseAlbums");
    // niet tijdens selecteren: dan moet elke foto apart te kiezen zijn
    expect(inbox).toContain("if (!selectie) {");
    const viewer = lees("components/chat/ImageViewer.tsx");
    expect(viewer).toContain("reeks?: { src: string; filename: string }[] | undefined;");
    expect(viewer).toContain('e.key === "ArrowRight"');
  });
});

describe("knoppen onder een chatmelding en het getal op het app-icoon", () => {
  it("de server stuurt het gesprek en de knopteksten in de taal van de ontvanger mee", () => {
    const notify = lees("lib/messaging/notify.ts");
    expect(notify).toContain("threadId: thread.id,");
    expect(notify).toContain("actieAntwoord: t.actieBeantwoorden,");
    expect(notify).toContain("actieGelezen: t.actieGelezen,");
    for (const [taal, t] of Object.entries(WORKER_PUSH)) {
      expect(t.actieBeantwoorden.length, taal).toBeGreaterThan(0);
      expect(t.actieGelezen.length, taal).toBeGreaterThan(0);
    }
  });

  it("de service worker toont Beantwoorden en Gelezen en zet het getal", () => {
    const sw = lees("public/sw.js");
    expect(sw).toContain('{ action: "antwoord", title: d.actieAntwoord || "Beantwoorden" }');
    expect(sw).toContain('{ action: "gelezen", title: d.actieGelezen || "Gelezen" }');
    expect(sw).toContain('event.action === "gelezen" && nd.threadId');
    expect(sw).toContain("?melding=1");
    expect(sw).toContain("antwoord=1");
    expect(sw).toContain("nav.setAppBadge(open)");
  });

  it("Gelezen vanuit een melding toont je niet online; Beantwoorden zet het typveld klaar", () => {
    expect(lees("app/api/inbox/[threadId]/route.ts")).toContain("if (!kijkt && !uitMelding) await touchPresence(p.userId);");
    const router = lees("app/berichten/page.tsx");
    expect(router).toContain('if (antwoord === "1") q.set("antwoord", "1");');
    expect(router).toContain('if (delen === "1" || delen === "mislukt") q.set("delen", delen);');
    expect(lees("components/chat/Composer.tsx")).toContain('data-chat-invoer=""');
    expect(lees("components/chat/InboxPage.tsx")).toContain('document.querySelector<HTMLTextAreaElement>("[data-chat-invoer]")?.focus()');
  });

  it("met de app open zet de chat het precieze aantal ongelezen berichten", () => {
    expect(lees("components/chat/ChatDock.tsx")).toContain("zetAppBadge(typeof d.totalUnread === \"number\" ? d.totalUnread : 0);");
    expect(lees("components/chat/app-badge.ts")).toContain("nav.clearAppBadge?.()");
  });
});

describe("delen vanuit een andere app", () => {
  it("het manifest biedt ZekerFlex aan als deelplek; de service worker vangt het op", async () => {
    const { default: manifest } = await import("@/app/manifest");
    const st = manifest().share_target;
    expect(st?.action).toBe("/delen");
    expect(st?.method).toBe("POST");
    expect(st?.enctype).toBe("multipart/form-data");
    const sw = lees("public/sw.js");
    expect(sw).toContain('request.method === "POST" && new URL(request.url).pathname === "/delen"');
    expect(sw).toContain('fd.getAll("bestanden")');
    expect(JSON.stringify(st?.params.files)).toContain('"name":"bestanden"');
    // de cache met het gedeelde blijft staan als de service worker ververst
    expect(sw).toContain("k !== CACHE && k !== DELEN");
  });

  it("zonder service worker stuurt de server netjes terug naar de chat, ook in de app", () => {
    const route = lees("app/delen/route.ts");
    expect(route).toContain('Location: "/berichten?delen=mislukt"');
    expect(lees("middleware.ts")).toContain('"/berichten", "/delen",');
  });

  it("de chat laat eerst een gesprek kiezen en zet daarna tekst en bestanden klaar", () => {
    const inbox = lees("components/chat/InboxPage.tsx");
    expect(inbox).toContain("leesDeling()");
    expect(inbox).toContain("title={chat.zoek.delenTitel}");
    expect(inbox).toContain("gedeeldeTekst={deelTekst}");
    expect(inbox).toContain("deelWachtrij.current.shift()");
    expect(lees("components/chat/Composer.tsx")).toContain("onPreviewDone?.();");
  });
});

describe("klein venster tijdens videobellen", () => {
  it("een knop en vanzelf bij wegschakelen (Chrome)", () => {
    const overlay = lees("components/chat/CallOverlay.tsx");
    expect(overlay).toContain("el.requestPictureInPicture()");
    expect(overlay).toContain('setActionHandler("enterpictureinpicture"');
    expect(overlay).toContain("aria-label={chat.bel.kleinVenster}");
  });
});

describe("teksten in vijf talen", () => {
  const sets = [
    ["bel", { BEL_NL, BEL_EN, BEL_PL, BEL_RO, BEL_UK }, ["kleinVenster"]],
    ["bubble", { BUBBLE_NL, BUBBLE_EN, BUBBLE_PL, BUBBLE_RO, BUBBLE_UK }, ["albumLabel", "albumLos", "viewerVorige", "viewerVolgende"]],
    ["zoek", { ZOEK_NL, ZOEK_EN, ZOEK_PL, ZOEK_RO, ZOEK_UK }, ["delenTitel", "delenMislukt", "delenLeeg"]],
  ] as const;
  for (const [naam, talen, sleutels] of sets) {
    it(naam, () => {
      for (const [taal, t] of Object.entries(talen)) {
        for (const k of sleutels) {
          const v = (t as Record<string, unknown>)[k];
          expect(typeof v === "string" && v.length > 0, `${taal}.${k}`).toBe(true);
        }
      }
      for (const [taal, t] of Object.entries(talen)) {
        if (naam === "bubble") expect(String((t as Record<string, unknown>).albumLabel), taal).toContain("{aantal}");
      }
    });
  }
});
