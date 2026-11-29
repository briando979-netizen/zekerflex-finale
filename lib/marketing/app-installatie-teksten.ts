import { vt } from "@/lib/i18n/site";

// ---------------------------------------------------------------------------
// De zinnen van de installatieknop en het aanmeldformulier voor de Android-groep bij "De app" (29 nov 2026). Beide zijn
// clientonderdelen (InstallAppButton.tsx, TesterWordenForm.tsx): zij krijgen geen vertaalfunctie van de server, dus staan de
// zinnen hier met vt("…") voor het zoekscript en geeft AppDownload ze via <SiteZinnen> vertaald mee. Puur bestand.
// ---------------------------------------------------------------------------

export const INSTALL_TEKSTEN = {
  geinstalleerd: vt("App is geïnstalleerd"),
  zonderStore: vt("Werkt direct, geen store nodig"),
  installeer: vt("Installeer de app"),
  /** de uitleg voor Safari op iPhone: de woorden tussen {…} zijn vet gedrukt */
  iosUitleg: vt("Tik in Safari op {deel} (het vierkantje met pijl) en kies {beginscherm}."),
  deel: vt("Deel"),
  beginscherm: vt("Zet op beginscherm"),
} as const;

export const TESTER_TEKSTEN = {
  mislukt: vt("Dat lukte even niet. Probeer het zo opnieuw."),
  gelukt: vt("Gelukt. We zetten je op de lijst. Open daarna de link hieronder."),
  label: vt("Je Gmail-adres"),
  bezig: vt("Bezig…"),
  aanmelden: vt("Aanmelden"),
} as const;
