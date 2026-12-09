import { describe, expect, it } from "vitest";
import { antwoordOnderwerp, citaat, doorgestuurd, doorstuurOnderwerp, filterPostvak, geldigeVlag, telPostvak, vlagOpdracht } from "@/lib/mail/postvak-kern";

const lijst = [
  { subject: "Offerte", fromName: "Bakker Jan", fromAddress: "jan@bakker.example", seen: false },
  { subject: "Vraag over uren", fromName: null, fromAddress: "piet@voorbeeld.example", seen: true, answered: true },
  { subject: null, fromName: "Klaas", fromAddress: null, seen: true, flagged: true },
];

describe("postvak: regels van de mailbox in Beheer", () => {
  it("geeft per actie de juiste vlag, en geen vlag voor afhandelen", () => {
    expect(vlagOpdracht("gelezen")).toBe("+FLAGS (\\Seen)");
    expect(vlagOpdracht("ongelezen")).toBe("-FLAGS (\\Seen)");
    expect(vlagOpdracht("ster")).toBe("+FLAGS (\\Flagged)");
    expect(vlagOpdracht("geen-ster")).toBe("-FLAGS (\\Flagged)");
    expect(vlagOpdracht("afhandelen")).toBeNull();
    for (const actie of ["gelezen", "ongelezen", "ster", "geen-ster"] as const) expect(geldigeVlag(vlagOpdracht(actie) ?? "")).toBe(true);
    expect(geldigeVlag("+FLAGS (\\Seen \\Answered)")).toBe(true);
    expect(geldigeVlag("+FLAGS (\\Deleted)")).toBe(false);
    expect(geldigeVlag("+FLAGS (\\Seen) UID EXPUNGE")).toBe(false);
  });

  it("filtert op ongelezen, ster en nog te beantwoorden, en zoekt in onderwerp, naam en adres", () => {
    expect(filterPostvak(lijst, "ongelezen", "")).toHaveLength(1);
    expect(filterPostvak(lijst, "ster", "")).toHaveLength(1);
    expect(filterPostvak(lijst, "onbeantwoord", "")).toHaveLength(2);
    expect(filterPostvak(lijst, "alles", "PIET")).toHaveLength(1);
    expect(filterPostvak(lijst, "alles", "bakker")).toHaveLength(1);
    expect(filterPostvak(lijst, "ongelezen", "klaas")).toHaveLength(0);
    expect(telPostvak(lijst)).toEqual({ alles: 3, ongelezen: 1, ster: 1, onbeantwoord: 2 });
  });

  it("zet Re: en Fwd: één keer voor het onderwerp", () => {
    expect(antwoordOnderwerp("Offerte")).toBe("Re: Offerte");
    expect(antwoordOnderwerp("RE: Offerte")).toBe("RE: Offerte");
    expect(antwoordOnderwerp(null)).toBe("Re:");
    expect(doorstuurOnderwerp("Offerte")).toBe("Fwd: Offerte");
    expect(doorstuurOnderwerp("Fwd: Offerte")).toBe("Fwd: Offerte");
  });

  it("citeert het oorspronkelijke bericht regel voor regel en kort een lang bericht in", () => {
    expect(citaat("Hallo\n\nGroet", "Jan <jan@bakker.example>", "9 december 2026 10:00")).toBe(
      "\n\nOp 9 december 2026 10:00 schreef Jan <jan@bakker.example>:\n> Hallo\n>\n> Groet",
    );
    const lang = citaat("x".repeat(9000), "Jan", "");
    expect(lang.startsWith("\n\nJan schreef:\n> ")).toBe(true);
    expect(lang.length).toBeLessThan(4200);
    expect(lang.endsWith("[…]")).toBe(true);
  });

  it("zet bij doorsturen de afzender, datum en het onderwerp boven het bericht", () => {
    const d = doorgestuurd("Tekst", "Jan <jan@bakker.example>", "9 december 2026 10:00", null);
    expect(d).toContain("---------- Doorgestuurd bericht ----------");
    expect(d).toContain("Van: Jan <jan@bakker.example>");
    expect(d).toContain("Onderwerp: (geen onderwerp)");
    expect(d.endsWith("Tekst")).toBe(true);
  });
});
