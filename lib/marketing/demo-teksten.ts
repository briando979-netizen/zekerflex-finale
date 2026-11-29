import { vt, type SiteT } from "@/lib/i18n/site";
import { lijktEmail, type DemoFormulier } from "@/lib/demo/validatie";

// ---------------------------------------------------------------------------
// De vaste zinnen van het demoformulier op /demo (components/marketing/DemoBooking.tsx, 29 nov 2026): het is een clientonderdeel
// (useSiteT()); de pagina (server) vertaalt deze zinnen via <SiteZinnen>. Ook de dagen en maanden van de kalender, en de melding
// over wat er nog ontbreekt (hetzelfde als ontbrekendInDemo in lib/demo/validatie.ts, maar vertaalbaar). Puur bestand.
// ---------------------------------------------------------------------------

export const DEMO_TEKSTEN = {
  kop: vt("Plan een demo met ZekerFlex"),
  sub: vt("30 minuten · online · vrijblijvend"),
  vorigeMaand: vt("Vorige maand"),
  volgendeMaand: vt("Volgende maand"),
  kiesWerkdag: vt("Kies een werkdag. We bevestigen je afspraak per e-mail."),
  kiesTijd: vt("Kies een tijd"),
  tijdzone: vt("Tijden in de Nederlandse tijdzone (CET/CEST)."),
  datumOmTijd: vt("{datum} om {tijd}"),
  voornaam: vt("Voornaam"),
  achternaam: vt("Achternaam"),
  zakelijkEmail: vt("Zakelijk e-mailadres"),
  bedrijfsnaam: vt("Bedrijfsnaam"),
  telefoon: vt("Telefoon"),
  onderwerp: vt("Waar wil je het vooral over hebben? (optioneel)"),
  akkoord: vt("Ik ga akkoord dat ZekerFlex mijn gegevens gebruikt om deze demo in te plannen. Zie de {privacy}."),
  privacyPolicy: vt("privacy policy"),
  mislukt: vt("Verzenden mislukt. Probeer het later opnieuw."),
  geenVerbinding: vt("Geen verbinding. Probeer het later opnieuw."),
  versturen: vt("Versturen…"),
  aanvragen: vt("Demo aanvragen"),
  ontvangen: vt("Aanvraag ontvangen"),
  voorkeur: vt("Je voorkeur staat genoteerd voor"),
  bevestiging: vt("We bevestigen de afspraak binnen één werkdag per e-mail, met een videolink."),
  agenda: vt("Zet in je agenda"),
  // wat er nog ontbreekt (zie ontbrekendInDemoVertaald)
  vulNogIn: vt("Vul nog in: {velden}."),
  opsomming: vt("{rest} en {laatste}"),
  jeVoornaam: vt("je voornaam"),
  jeAchternaam: vt("je achternaam"),
  jeEmail: vt("je e-mailadres"),
  deBedrijfsnaam: vt("de bedrijfsnaam"),
  controleerEmail: vt("Controleer je e-mailadres: daar moet een @ en een punt in staan."),
  vinkjeBevestigen: vt("Zet het vinkje voor akkoord om te bevestigen."),
} as const;

/** De dagen (index = getUTCDay: 0 is zondag) en de maanden: voor de kalender en de datum bij een afspraak. */
export const DEMO_DAGEN = [vt("zondag"), vt("maandag"), vt("dinsdag"), vt("woensdag"), vt("donderdag"), vt("vrijdag"), vt("zaterdag")] as const;
export const DEMO_MAANDEN = [
  vt("januari"),
  vt("februari"),
  vt("maart"),
  vt("april"),
  vt("mei"),
  vt("juni"),
  vt("juli"),
  vt("augustus"),
  vt("september"),
  vt("oktober"),
  vt("november"),
  vt("december"),
] as const;

/** Alleen de dagen en maanden, voor wie alleen een datum toont (de chat). */
export const DEMO_DATUM_ZINNEN: readonly string[] = [...DEMO_DAGEN, ...DEMO_MAANDEN, DEMO_TEKSTEN.datumOmTijd];

/** Alle zinnen van het demoformulier bij elkaar, voor <SiteZinnen>. */
export const DEMO_ZINNEN: readonly string[] = [...Object.values(DEMO_TEKSTEN), ...DEMO_DAGEN, ...DEMO_MAANDEN];

/** De naam van een maand (0 = januari) in de taal van de bezoeker. */
export function demoMaand(index: number, tx: SiteT): string {
  return tx(DEMO_MAANDEN[index] ?? "");
}

/** De afkorting van een dag in de kalenderkop (0 = zondag): de eerste twee letters van de naam ("ma", "di", …, in het Engels "Mo", "Tu"). */
export function demoDagKort(index: number, tx: SiteT): string {
  return Array.from(tx(DEMO_DAGEN[index] ?? "")).slice(0, 2).join("");
}

/** "maandag 2 december 2026": hetzelfde als formatDemoDate (lib/demo/slots.ts) in het Nederlands, in elke taal te vertalen. */
export function demoDatum(iso: string, tx: SiteT): string {
  const d = new Date(`${iso}T12:00:00Z`);
  return `${tx(DEMO_DAGEN[d.getUTCDay()] ?? "")} ${d.getUTCDate()} ${demoMaand(d.getUTCMonth(), tx)} ${d.getUTCFullYear()}`;
}

const VELDEN: readonly { sleutel: keyof DemoFormulier; naam: string }[] = [
  { sleutel: "firstName", naam: DEMO_TEKSTEN.jeVoornaam },
  { sleutel: "lastName", naam: DEMO_TEKSTEN.jeAchternaam },
  { sleutel: "email", naam: DEMO_TEKSTEN.jeEmail },
  { sleutel: "company", naam: DEMO_TEKSTEN.deBedrijfsnaam },
];

/**
 * Eén zin over wat nog ontbreekt, of null als alles klopt: dezelfde volgorde en (in het Nederlands) dezelfde zin als
 * ontbrekendInDemo in lib/demo/validatie.ts (tests/demo-teksten.test.ts bewaakt dat), maar in de taal van de bezoeker.
 */
export function ontbrekendInDemoVertaald(form: DemoFormulier, consent: boolean, tx: SiteT): string | null {
  const leeg = VELDEN.filter((v) => !form[v.sleutel].trim()).map((v) => tx(v.naam));
  if (leeg.length) {
    const velden = leeg.length <= 1 ? (leeg[0] ?? "") : tx(DEMO_TEKSTEN.opsomming, { rest: leeg.slice(0, -1).join(", "), laatste: leeg[leeg.length - 1] ?? "" });
    return tx(DEMO_TEKSTEN.vulNogIn, { velden });
  }
  if (!lijktEmail(form.email)) return tx(DEMO_TEKSTEN.controleerEmail);
  if (!consent) return tx(DEMO_TEKSTEN.vinkjeBevestigen);
  return null;
}
