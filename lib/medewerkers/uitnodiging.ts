// ---------------------------------------------------------------------------
// Medewerkers uitnodigen per mail (12 dec 2026). Eerst gebouwd voor verkopers (lib/sales-partners/verkoper-uitnodiging.ts),
// daarna gedeeld met de klantenservice (lib/klantenservice). Het beheer vult een e-mailadres in; de medewerker krijgt
// altijd een mail. Heeft hij al een account, dan staat zijn rol meteen aan; anders komt hij op een wachtlijst in KV en
// wordt hij vanzelf aangezet zodra hij met dat adres een account maakt. Dit bestand is puur (geen KV, geen mail).
// ---------------------------------------------------------------------------

/** zo lang is de link in de mail geldig */
export const UITNODIGING_GELDIG_DAGEN = 14;

export interface MedewerkerUitnodiging {
  /** de naam die het beheer invulde (mag leeg zijn) */
  naam: string;
  /** userId van de beheerder die uitnodigde */
  door: string;
  /** eerste uitnodiging */
  op: string;
  /** laatste mail */
  gemaildOp: string;
}

export function normaliseerEmail(raw: unknown): string {
  return typeof raw === "string" ? raw.trim().toLowerCase() : "";
}

export const isEmail = (s: string): boolean => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);

/** Leest een wachtlijst tolerant: een kapotte of lege waarde geeft een lege lijst, rare regels vallen weg. */
export function leesUitnodigingen(raw: unknown): Record<string, MedewerkerUitnodiging> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const uit: Record<string, MedewerkerUitnodiging> = {};
  for (const [email, w] of Object.entries(raw as Record<string, unknown>)) {
    if (!email.includes("@") || !w || typeof w !== "object") continue;
    const o = w as Record<string, unknown>;
    if (typeof o.op !== "string" || typeof o.door !== "string") continue;
    uit[email] = {
      naam: typeof o.naam === "string" ? o.naam : "",
      door: o.door,
      op: o.op,
      gemaildOp: typeof o.gemaildOp === "string" ? o.gemaildOp : o.op,
    };
  }
  return uit;
}

/** de aanhef: de voornaam uit de ingevulde naam, anders neutraal */
export function aanhef(naam: string): string {
  const voornaam = naam.trim().split(/\s+/)[0] ?? "";
  return voornaam ? `Hoi ${voornaam},` : "Hoi,";
}

export interface MedewerkerMail {
  subject: string;
  text: string;
  /** de kern van de html-mail; de verzender zet er de huisstijl (mailShell) en de knop om */
  kop: string;
  alinea1: string;
  alinea2: string;
  knop: string;
}

/** Wat een rol in de mail vertelt; de vaste zinnen (link, geldigheid, groet) staan hier één keer. */
export interface RolTekst {
  /** "verkoper", "klantenservicemedewerker" */
  rol: string;
  /** wat de rol inhoudt, één of twee zinnen */
  wat: string;
  /** wat er in het dashboard staat, één zin */
  dashboard: string;
  /** de knop en de kop met een bestaand account */
  knopMetAccount: string;
}

export function medewerkerMailTekst(rol: RolTekst, invoer: { naam: string; url: string; heeftAccount: boolean }): MedewerkerMail {
  if (invoer.heeftAccount) {
    return {
      subject: `Je bent nu ${rol.rol} voor ZekerFlex`,
      kop: "Je dashboard staat klaar",
      alinea1: `ZekerFlex heeft je aangezet als ${rol.rol}. ${rol.wat}`,
      alinea2: `${rol.dashboard} Log in met je gewone ZekerFlex-account en open het dashboard.`,
      knop: rol.knopMetAccount,
      text:
        `${aanhef(invoer.naam)}\n\nZekerFlex heeft je aangezet als ${rol.rol}. ${rol.wat}\n\n${rol.dashboard}\n\n` +
        `Log in met je gewone ZekerFlex-account en open het dashboard:\n${invoer.url}\n\n` +
        `Vragen? Antwoord op deze mail.\n\nMet vriendelijke groet,\nZekerFlex`,
    };
  }
  return {
    subject: `Uitnodiging: ${rol.rol} voor ZekerFlex`,
    kop: `Word ${rol.rol} voor ZekerFlex`,
    alinea1: `ZekerFlex nodigt je uit als ${rol.rol}. ${rol.wat}`,
    alinea2: `Maak via de knop een gratis account met dit e-mailadres; je dashboard staat dan direct aan. ${rol.dashboard}`,
    knop: "Account maken en starten",
    text:
      `${aanhef(invoer.naam)}\n\nZekerFlex nodigt je uit als ${rol.rol}. ${rol.wat}\n\n` +
      `Maak via deze link een gratis account met dit e-mailadres; je dashboard staat dan direct aan:\n${invoer.url}\n\n` +
      `${rol.dashboard}\n\nDe link is ${UITNODIGING_GELDIG_DAGEN} dagen geldig. Vragen? Antwoord op deze mail.\n\nMet vriendelijke groet,\nZekerFlex`,
  };
}
