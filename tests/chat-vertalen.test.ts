import { beforeEach, describe, expect, it, vi } from "vitest";

// 25 dec 2026 (eigenaar): berichten in de chat vanzelf in de taal van de lezer, zonder apart op "vertalen" te tikken.

const chatMock = vi.fn();
vi.mock("@/lib/ai/client", () => ({
  chat: (...a: unknown[]) => chatMock(...a),
  ensureAiNode: async () => undefined,
  llmConfigProblem: () => null,
}));
const talen = new Map<string, string>();
vi.mock("@/lib/i18n/worker-locale", () => ({
  userLocales: async (ids: string[]) => new Map(ids.map((id) => [id, talen.get(id) ?? "nl"])),
}));

import { leesVertaling, moetVertalen, vertaalOpdracht, ZELFDE_TAAL } from "@/lib/chat/vertalen-regels";
import { vergeetChatVertalingen, vertaalVoorLezer } from "@/lib/chat/vertalen";

const bericht = (over: Partial<{ id: string; from: string; kind: string; text: string; deleted: boolean }> = {}) => ({
  id: "m1",
  from: "beheer",
  kind: "text",
  text: "Hallo, je account is goedgekeurd.",
  ...over,
});

describe("moetVertalen", () => {
  it("alleen tekst van een ander", () => {
    expect(moetVertalen(bericht(), "werker")).toBe(true);
    expect(moetVertalen(bericht({ from: "werker" }), "werker")).toBe(false);
    expect(moetVertalen(bericht({ from: "system" }), "werker")).toBe(false);
    expect(moetVertalen(bericht({ kind: "image" }), "werker")).toBe(false);
    expect(moetVertalen(bericht({ deleted: true }), "werker")).toBe(false);
  });

  it("niets zonder letters (alleen emoji of cijfers) en niets wat te lang is", () => {
    expect(moetVertalen(bericht({ text: "👍👍" }), "werker")).toBe(false);
    expect(moetVertalen(bericht({ text: "12:30" }), "werker")).toBe(false);
    expect(moetVertalen(bericht({ text: "a".repeat(2001) }), "werker")).toBe(false);
  });
});

describe("leesVertaling", () => {
  it("zelfde taal of een kopie van het origineel: niets tonen", () => {
    expect(leesVertaling(ZELFDE_TAAL, "Привет")).toBeNull();
    expect(leesVertaling(" привет ", "Привет")).toBeNull();
    expect(leesVertaling("", "Hallo")).toBeNull();
  });

  it("haalt aanhalingstekens om het hele antwoord weg", () => {
    expect(leesVertaling("«Привет, твой аккаунт одобрен.»", "Hallo, je account is goedgekeurd.")).toBe("Привет, твой аккаунт одобрен.");
    expect(leesVertaling("\"Hello\"", "Hallo")).toBe("Hello");
  });

  it("de opdracht noemt de taal en houdt plaatshouders van het privacymasker heel", () => {
    const o = vertaalOpdracht("Russian");
    expect(o).toContain("into Russian");
    expect(o).toContain(ZELFDE_TAAL);
    expect(o).toContain("[[EMAIL-1]]");
  });
});

describe("vertaalVoorLezer", () => {
  beforeEach(() => {
    chatMock.mockReset();
    talen.clear();
    vergeetChatVertalingen();
  });

  it("een Nederlands bericht voor een werker met de app in het Russisch: vertaald, en maar één keer gevraagd", async () => {
    talen.set("werker", "ru");
    chatMock.mockResolvedValue({ text: "Привет, твой аккаунт одобрен." });
    const eerst = await vertaalVoorLezer({ lezerId: "werker", taal: "ru", berichten: [bericht()] });
    expect(eerst.vertalingen).toEqual({ m1: "Привет, твой аккаунт одобрен." });
    const opnieuw = await vertaalVoorLezer({ lezerId: "werker", taal: "ru", berichten: [bericht({ id: "m2" })] });
    expect(opnieuw.vertalingen).toEqual({ m2: "Привет, твой аккаунт одобрен." });
    expect(chatMock).toHaveBeenCalledTimes(1);
    const opts = chatMock.mock.calls[0]?.[0] as { purpose: string; messages: { content: string }[] };
    expect(opts.purpose).toBe("translate");
    expect(opts.messages[0]?.content).toContain("Russian");
  });

  it("afzender met dezelfde app-taal als de lezer: geen vraag aan het model", async () => {
    const uit = await vertaalVoorLezer({ lezerId: "bedrijf", taal: "nl", berichten: [bericht()] });
    expect(uit.vertalingen).toEqual({});
    expect(chatMock).not.toHaveBeenCalled();
  });

  it("een werker met de app in het Pools schrijft het bedrijf: vertaald naar het Nederlands", async () => {
    talen.set("werker", "pl");
    chatMock.mockResolvedValue({ text: "Ik ben er om acht uur." });
    const uit = await vertaalVoorLezer({ lezerId: "bedrijf", taal: "nl", berichten: [bericht({ from: "werker", text: "Będę o ósmej." })] });
    expect(uit.vertalingen).toEqual({ m1: "Ik ben er om acht uur." });
  });

  it("stond het al in de taal van de lezer, dan niets tonen", async () => {
    chatMock.mockResolvedValue({ text: ZELFDE_TAAL });
    const uit = await vertaalVoorLezer({ lezerId: "werker", taal: "ru", berichten: [bericht({ text: "Привет" })] });
    expect(uit).toEqual({ vertalingen: {}, later: [] });
  });

  it("een storing bij het model: niets onthouden, het scherm mag het later nog eens vragen", async () => {
    chatMock.mockRejectedValueOnce(new Error("429"));
    const uit = await vertaalVoorLezer({ lezerId: "werker", taal: "ru", berichten: [bericht()] });
    expect(uit).toEqual({ vertalingen: {}, later: ["m1"] });
    chatMock.mockResolvedValue({ text: "Привет" });
    const daarna = await vertaalVoorLezer({ lezerId: "werker", taal: "ru", berichten: [bericht()] });
    expect(daarna.vertalingen).toEqual({ m1: "Привет" });
  });

  it("eigen berichten worden nooit vertaald", async () => {
    const uit = await vertaalVoorLezer({ lezerId: "beheer", taal: "ru", berichten: [bericht()] });
    expect(uit.vertalingen).toEqual({});
    expect(chatMock).not.toHaveBeenCalled();
  });
});
