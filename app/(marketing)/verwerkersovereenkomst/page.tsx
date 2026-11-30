import type { Metadata } from "next";
import { LegalPage, LegalSection } from "@/components/marketing/LegalPage";
import { canonical } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Verwerkersovereenkomst",
  description: "De verwerkersovereenkomst van ZekerFlex: welke gegevens we in jouw opdracht verwerken, hoe we ze beveiligen, onze subverwerkers en datalekken.",
  ...canonical("/verwerkersovereenkomst", { title: "Verwerkersovereenkomst" }),
};

export default function VerwerkersovereenkomstPage() {
  return (
    <LegalPage
      title="Verwerkersovereenkomst"
      updated="30 november 2026"
      note={
        <>
          Wil je deze verwerkersovereenkomst als apart getekend document? Mail{" "}
          <a href="mailto:privacy@zekerflex.com" className="text-brand-600 underline">
            privacy@zekerflex.com
          </a>
          .
        </>
      }
    >
      <LegalSection
        heading="Onderwerp"
        body="Deze verwerkersovereenkomst is van toepassing wanneer een opdrachtgever (verwerkingsverantwoordelijke) persoonsgegevens laat verwerken door ZekerFlex (verwerker) in het kader van het gebruik van het platform."
      />
      <LegalSection
        heading="Instructies"
        body="ZekerFlex verwerkt persoonsgegevens uitsluitend op basis van gedocumenteerde instructies van de verwerkingsverantwoordelijke en voor de doeleinden die in de algemene voorwaarden zijn beschreven."
      />
      <LegalSection
        heading="Beveiliging"
        body="ZekerFlex treft passende technische en organisatorische maatregelen om persoonsgegevens te beveiligen. Toegang is beperkt tot bevoegde personen voor zover dat nodig is voor hun werkzaamheden. Hosting en andere technische diensten kunnen door subverwerkers worden geleverd."
      />
      <LegalSection
        heading="Subverwerkers"
        body="ZekerFlex kan subverwerkers inzetten voor hosting, betalingen, e-mail, identiteitsverificatie, handelsregistervalidatie en andere platformfuncties. Op verzoek verstrekt ZekerFlex een actueel overzicht van de betrokken subverwerkers."
      />
      <LegalSection
        heading="Koppeling met roostersoftware"
        body="Koppelt de verwerkingsverantwoordelijke zijn roostersoftware (zoals Shiftbase) aan ZekerFlex, dan is dat een instructie om de volgende gegevens uit te wisselen. ZekerFlex haalt alleen op wat nodig is om een open dienst als klus te plaatsen: vestigingen, afdelingen, functies en open diensten zonder medewerker (datum, tijden, pauze, aantal plekken en de notitie bij de dienst). Persoonsgegevens van het eigen personeel haalt ZekerFlex niet op. Naar het rooster schrijft ZekerFlex alleen de naam van de aangenomen flexwerker en, na goedkeuring, de gewerkte uren; daarvoor maakt ZekerFlex in het rooster één eigen plaatshoudermedewerker aan ('ZekerFlex flexkracht') met een adres van ZekerFlex. De sleutel van de roostersoftware bewaart ZekerFlex versleuteld; hij komt nooit in een logboek of foutmelding. Elke stap staat in het auditspoor. Bij ontkoppelen wist ZekerFlex de sleutel meteen en stopt de uitwisseling; de opgehaalde diensten worden met de andere gegevens van de organisatie gewist zodra het account wordt opgeheven. De roostersoftware zelf is geen subverwerker van ZekerFlex: de verwerkingsverantwoordelijke heeft daar een eigen overeenkomst mee."
      />
      <LegalSection
        heading="Datalekken"
        body="Bij een inbreuk in verband met persoonsgegevens informeert ZekerFlex de verwerkingsverantwoordelijke zonder onredelijke vertraging, met alle informatie die nodig is om aan de meldplicht te voldoen."
      />
    </LegalPage>
  );
}
