import { MODEL_C } from "@/lib/sales-partners/model";

// ---------------------------------------------------------------------------
// Een verkoper (sales partner) uitnodigen vanuit Beheer → Sales partners (12 dec 2026, eigenaar: "salespartner toevoegen
// stuurt geen uitnodigingslink"). Het beheer vult een e-mailadres in en de verkoper krijgt altijd een mail:
//   - heeft hij al een ZekerFlex-account, dan staat hij meteen aan en wijst de mail naar /partner;
//   - heeft hij nog geen account, dan komt hij op de wachtlijst hieronder en wijst de mail naar /uitnodiging/verkoper.
//     Maakt hij een account met dit e-mailadres (via die link of gewoon via /register), dan wordt hij vanzelf partner.
// Dit bestand is puur (geen KV, geen mail), zodat tests het kunnen laden; het KV- en mailwerk staat in
// verkoper-uitnodiging-server.ts.
// ---------------------------------------------------------------------------

/** KV-sleutel: { [e-mailadres in kleine letters]: VerkoperUitnodiging } (wie nog geen account heeft) */
export const UITNODIGINGEN_SLEUTEL = "systeem:salespartner-uitnodigingen";

/** zo lang is de link in de mail geldig */
export const UITNODIGING_GELDIG_DAGEN = 14;

export interface VerkoperUitnodiging {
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

/** Leest de wachtlijst tolerant: een kapotte of lege waarde geeft een lege lijst, rare regels vallen weg. */
export function leesUitnodigingen(raw: unknown): Record<string, VerkoperUitnodiging> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const uit: Record<string, VerkoperUitnodiging> = {};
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

export interface VerkoperMail {
  subject: string;
  text: string;
  /** de kern van de html-mail; de verzender zet er de huisstijl (mailShell) en de knop om */
  kop: string;
  alinea1: string;
  alinea2: string;
  knop: string;
}

/**
 * De tekst van de uitnodigingsmail, zonder html (dat doet de verzender). Belooft precies wat het verkopersprogramma is:
 * € 30 per aangebracht bedrijf na 8 goedgekeurde uren (MODEL_C), geen uurtarief.
 */
export function verkoperMailTekst(invoer: { naam: string; url: string; heeftAccount: boolean }): VerkoperMail {
  const bonus = `€ ${Math.round(MODEL_C.bonusCents / 100)}`;
  const uren = MODEL_C.naGewerkteUren;
  const wat =
    `Je verdient ${bonus} per bedrijf dat jij aanbrengt, zodra dat bedrijf ${uren} goedgekeurde uren via ZekerFlex heeft laten werken. ` +
    `Geen uurloon en geen vaste uren: je werkt wanneer je wilt en wordt per lead betaald.`;
  const dashboard =
    `In je verkoopdashboard staan je pitch, de vier stappen van eerste gesprek tot de eerste ${uren} uur, de uitnodiging die je een bedrijf per mail stuurt en de status van elke lead.`;
  if (invoer.heeftAccount) {
    return {
      subject: "Je bent nu verkoper voor ZekerFlex",
      kop: "Je verkoopdashboard staat klaar",
      alinea1: `ZekerFlex heeft je aangezet als verkoper. ${wat}`,
      alinea2: `${dashboard} Log in met je gewone ZekerFlex-account en open het dashboard.`,
      knop: "Naar mijn verkoopdashboard",
      text:
        `${aanhef(invoer.naam)}\n\nZekerFlex heeft je aangezet als verkoper. ${wat}\n\n${dashboard}\n\n` +
        `Log in met je gewone ZekerFlex-account en open het dashboard:\n${invoer.url}\n\n` +
        `Vragen? Antwoord op deze mail.\n\nMet vriendelijke groet,\nZekerFlex`,
    };
  }
  return {
    subject: "Uitnodiging: verkoper voor ZekerFlex",
    kop: "Word verkoper voor ZekerFlex",
    alinea1: `ZekerFlex nodigt je uit als verkoper. ${wat}`,
    alinea2: `Maak via de knop een gratis account met dit e-mailadres; je verkoopdashboard staat dan direct aan. ${dashboard}`,
    knop: "Account maken en starten",
    text:
      `${aanhef(invoer.naam)}\n\nZekerFlex nodigt je uit als verkoper. ${wat}\n\n` +
      `Maak via deze link een gratis account met dit e-mailadres; je verkoopdashboard staat dan direct aan:\n${invoer.url}\n\n` +
      `${dashboard}\n\nDe link is ${UITNODIGING_GELDIG_DAGEN} dagen geldig. Vragen? Antwoord op deze mail.\n\nMet vriendelijke groet,\nZekerFlex`,
  };
}
