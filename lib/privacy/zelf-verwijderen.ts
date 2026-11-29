// Zelf je account verwijderen staat uit (29 nov 2026, eigenaar: "haal de knop van account verwijderen weg, archiveer het,
// dat het niet zichtbaar is voor werknemers en bedrijven"). Gearchiveerd, niet weggegooid: de schermen
// (/dashboard/account/verwijderen, /werkgever/account/verwijderen, /account-verwijderen/bevestigen), de acties en de
// bevestigingsmail blijven in de code; deze schakelaar weer op true zet de knoppen en schermen terug. De teksten in het
// hulpcentrum en de chatinstellingen noemen het verwijderen dan niet meer (de oude staan in git).
//
// Het recht op wissen (AVG art. 17) blijft: wie zijn account kwijt wil, mailt VERWIJDER_MAIL en Beheer verwijdert het
// (Beheer → Gebruikers, components/admin/UserActions.tsx), binnen een maand (AVG art. 12 lid 3). De privacyverklaring en de
// openbare pagina /account-verwijderen (het adres dat de Play Store vraagt) zeggen dat.
//
// Puur bestand, zonder imports: ook client-onderdelen (chatinstellingen) lezen dit.
export const ZELF_VERWIJDEREN_AAN = false;

/** Het adres waar een verzoek om je account te laten verwijderen heen gaat. */
export const VERWIJDER_MAIL = "privacy@zekerflex.com";
