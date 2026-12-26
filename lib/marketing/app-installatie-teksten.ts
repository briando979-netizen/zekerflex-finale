import { vt } from "@/lib/i18n/site";

// ---------------------------------------------------------------------------
// De zinnen van het aanmeldformulier voor de Android-groep bij "De app" (29 nov 2026). Het formulier is een clientonderdeel
// (TesterWordenForm.tsx): het krijgt geen vertaalfunctie van de server, dus staan de zinnen hier met vt("…") voor het
// zoekscript en geeft AppDownload ze via <SiteZinnen> vertaald mee. Puur bestand. De knop "Installeer de app" (de webapp
// op het beginscherm) is 27 dec 2026 weg: werkers installeren de echte apps.
// ---------------------------------------------------------------------------

export const TESTER_TEKSTEN = {
  mislukt: vt("Dat lukte even niet. Probeer het zo opnieuw."),
  gelukt: vt("Gelukt. We zetten je op de lijst. Open daarna de link hieronder."),
  label: vt("Je Gmail-adres"),
  bezig: vt("Bezig…"),
  aanmelden: vt("Aanmelden"),
} as const;
