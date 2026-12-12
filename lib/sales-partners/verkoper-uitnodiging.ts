import { MODEL_C } from "@/lib/sales-partners/model";
import { medewerkerMailTekst, type MedewerkerMail, type MedewerkerUitnodiging, type RolTekst } from "@/lib/medewerkers/uitnodiging";

// ---------------------------------------------------------------------------
// Een verkoper (sales partner) uitnodigen vanuit Beheer → Sales partners (12 dec 2026, eigenaar: "salespartner toevoegen
// stuurt geen uitnodigingslink"). De gedeelde motor staat in lib/medewerkers/uitnodiging*.ts; hier alleen wat van de
// verkoper is: de KV-sleutel van de wachtlijst en de tekst van de mail. Puur bestand.
// ---------------------------------------------------------------------------

export { UITNODIGING_GELDIG_DAGEN, aanhef, leesUitnodigingen, normaliseerEmail } from "@/lib/medewerkers/uitnodiging";
export type VerkoperUitnodiging = MedewerkerUitnodiging;
export type VerkoperMail = MedewerkerMail;

/** KV-sleutel: { [e-mailadres in kleine letters]: VerkoperUitnodiging } (wie nog geen account heeft) */
export const UITNODIGINGEN_SLEUTEL = "systeem:salespartner-uitnodigingen";

const bonus = `€ ${Math.round(MODEL_C.bonusCents / 100)}`;
const uren = MODEL_C.naGewerkteUren;

/** Belooft precies wat het verkopersprogramma is: € 30 per aangebracht bedrijf na 8 goedgekeurde uren (MODEL_C), geen uurtarief. */
export const VERKOPER_ROL: RolTekst = {
  rol: "verkoper",
  wat:
    `Je verdient ${bonus} per bedrijf dat jij aanbrengt, zodra dat bedrijf ${uren} goedgekeurde uren via ZekerFlex heeft laten werken. ` +
    `Geen uurloon en geen vaste uren: je werkt wanneer je wilt en wordt per lead betaald.`,
  dashboard: `In je verkoopdashboard staan je pitch, de vier stappen van eerste gesprek tot de eerste ${uren} uur, de uitnodiging die je een bedrijf per mail stuurt en de status van elke lead.`,
  knopMetAccount: "Naar mijn verkoopdashboard",
};

/** De tekst van de uitnodigingsmail, zonder html (dat doet de verzender). */
export function verkoperMailTekst(invoer: { naam: string; url: string; heeftAccount: boolean }): VerkoperMail {
  return medewerkerMailTekst(VERKOPER_ROL, invoer);
}
