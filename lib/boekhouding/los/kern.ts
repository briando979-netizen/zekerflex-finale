// ---------------------------------------------------------------------------
// Beheer → Boekhouding → Boekingen: de losse boeking (memoriaal) en het journaal voor Excel. Puur: geen prisma, ook
// de browser leest dit. Een losse boeking is voor wat niet via een factuur, bon of bankafschrift binnenkomt, zoals
// kosten die een eigenaar zelf heeft betaald. Geld dat over de zakelijke bankrekening loopt hoort in het tabblad Bank.
// ---------------------------------------------------------------------------

/** De rekening waarop staat wat het bedrijf aan een eigenaar schuldig is (rgs-schema: overige schulden). */
export const REKENING_SCHULD_EIGENAAR = "2400";

export const LOS_SOORTEN = ["voorgeschoten", "vrij"] as const;
export type LosSoort = (typeof LOS_SOORTEN)[number];

export const LOS_SOORT_TEKST: Readonly<Record<LosSoort, { titel: string; uitleg: string }>> = {
  voorgeschoten: {
    titel: "Kosten die een eigenaar zelf heeft betaald",
    uitleg: "Bijvoorbeeld de server of een abonnement, betaald van een eigen rekening. De kosten komen in de boeken en het bedrijf is dat bedrag aan de eigenaar schuldig.",
  },
  vrij: {
    titel: "Een andere boeking",
    uitleg: "Je kiest zelf de rekening die omhoog gaat (debet) en de rekening die er tegenover staat (credit). Alleen doen als je weet wat je boekt.",
  },
};

export const LOS_EIGENAREN = ["", "Eigenaar A", "Eigenaar B"] as const;
export type LosEigenaar = (typeof LOS_EIGENAREN)[number];

export const LOS_BANK_WAARSCHUWING =
  "Loopt het geld over de zakelijke bankrekening? Boek het dan in het tabblad Bank. Anders staat het er straks twee keer in.";

export interface LosRekening {
  id: string;
  nummer: string;
  naam: string;
  soort: "ACTIVA" | "PASSIVA" | "OMZET" | "KOSTEN";
}

export interface LosInvoer {
  soort: LosSoort;
  /** de boekdag, "2026-12-08" */
  datum: string;
  bedragCents: number;
  /** wat het is, in gewone woorden; geen namen, e-mailadressen of rekeningnummers */
  toelichting: string;
  eigenaar?: LosEigenaar | undefined;
  /** het nummer van de rekening die omhoog gaat; bij "voorgeschoten" een kostenrekening */
  debetNummer: string;
  /** alleen bij "vrij" */
  creditNummer?: string | undefined;
  /** is er in dollars betaald: het bedrag in dollarcenten; het bedrag hierboven is dan de waarde in de valuta van de boeken */
  dollarCents?: number | undefined;
}

export interface LosUitkomst {
  debetRekeningId: string;
  creditRekeningId: string;
  bedragCents: number;
  reden: string;
  /** alleen bij een betaling in dollars: het dollarbedrag en de koers (waarde van één dollar, maal een miljoen) */
  vreemd?: { valuta: "USD"; cents: number; koersMicro: number };
}

/** Controleert een losse boeking en zoekt de twee rekeningen op; geeft een Nederlandse fouttekst of de uitkomst. */
export function bouwLosseBoeking(invoer: LosInvoer, rekeningen: readonly LosRekening[]): { fout: string } | { uitkomst: LosUitkomst } {
  if (!Number.isSafeInteger(invoer.bedragCents) || invoer.bedragCents <= 0) return { fout: "Vul een bedrag in dat groter is dan nul." };
  const toelichting = invoer.toelichting.trim();
  if (toelichting.length < 3) return { fout: "Schrijf kort op wat het is, bijvoorbeeld: server november." };
  if (toelichting.length > 400) return { fout: "De toelichting is te lang (hooguit 400 tekens)." };

  const perNummer = new Map(rekeningen.map((r) => [r.nummer, r] as const));
  const debet = perNummer.get(invoer.debetNummer);
  if (!debet) return { fout: "Kies een rekening uit de lijst." };
  const creditNummer = invoer.soort === "voorgeschoten" ? REKENING_SCHULD_EIGENAAR : (invoer.creditNummer ?? "");
  const credit = perNummer.get(creditNummer);
  if (!credit) {
    return { fout: invoer.soort === "voorgeschoten" ? `Rekening ${REKENING_SCHULD_EIGENAAR} ontbreekt in deze administratie.` : "Kies ook de rekening die er tegenover staat." };
  }
  if (invoer.soort === "voorgeschoten" && debet.soort !== "KOSTEN") return { fout: "Kies een kostenrekening: het gaat om kosten die iemand heeft voorgeschoten." };
  if (debet.id === credit.id) return { fout: "Kies twee verschillende rekeningen." };

  let vreemd: LosUitkomst["vreemd"];
  if (invoer.dollarCents !== undefined) {
    if (!Number.isSafeInteger(invoer.dollarCents) || invoer.dollarCents <= 0) return { fout: "Het bedrag in dollars klopt niet." };
    const koersMicro = Math.round((invoer.bedragCents * 1_000_000) / invoer.dollarCents);
    if (koersMicro < 100_000 || koersMicro > 10_000_000) return { fout: "Het bedrag in dollars en het bedrag in de boeken liggen te ver uit elkaar. Kijk beide bedragen na." };
    vreemd = { valuta: "USD", cents: invoer.dollarCents, koersMicro };
  }

  const eigenaar = invoer.eigenaar ?? "";
  return {
    uitkomst: {
      debetRekeningId: debet.id,
      creditRekeningId: credit.id,
      bedragCents: invoer.bedragCents,
      reden: eigenaar ? `${eigenaar}: ${toelichting}` : toelichting,
      ...(vreemd ? { vreemd } : {}),
    },
  };
}

// ---------------------------------------------------------------------------
// Het journaal: elke boekregel op één rij, voor het scherm en voor Excel
// ---------------------------------------------------------------------------

export interface JournaalRegel {
  rekeningNummer: string;
  rekeningNaam: string;
  debetCents: number;
  creditCents: number;
  /** het bedrag in een andere valuta, als er zo betaald is */
  origineleValuta?: string;
  origineelCents?: number;
  /** de waarde van één eenheid van die valuta in de valuta van de boeken, maal een miljoen */
  koersMicro?: number;
}

/** "0,9512" uit een koers maal een miljoen. */
export function koersTekst(koersMicro: number): string {
  return (koersMicro / 1_000_000).toFixed(4).replace(".", ",");
}

export interface JournaalBoeking {
  id: string;
  boekstuk: string;
  datum: string;
  dagboek: string;
  bron: string;
  omschrijving: string;
  /** de toelichting bij een losse boeking of tegenboeking */
  reden: string | null;
  /** is deze boeking al teruggedraaid, of is het zelf een tegenboeking? */
  teruggedraaid: boolean;
  isTegenboeking: boolean;
  regels: JournaalRegel[];
}

const DAGBOEK_TEKST: Readonly<Record<string, string>> = { VERKOOP: "Verkoop", INKOOP: "Inkoop", BANK: "Bank", MEMORIAAL: "Losse boeking" };
export const dagboekTekst = (dagboek: string): string => DAGBOEK_TEKST[dagboek] ?? dagboek;
