// ---------------------------------------------------------------------------
// De officiële bedrijfsgegevens van ZekerFlex, zodat iedereen zelf kan controleren dat het bedrijf echt bestaat
// (12 nov 2026, eigenaar: "zet in de footer de gegevens neer, zodat zij mij kunnen controleren"). Bron: de
// oprichtingsakte van de Delaware Division of Corporations (filed 5 nov 2026, file number 10830906).
// Bewust NIET het adres van de bestuurder (dat is een woonadres): alleen wat in het openbare register van Delaware staat.
// Puur bestand: de footer, de juridische pagina's en de test gebruiken het.
// ---------------------------------------------------------------------------

export const BEDRIJF = {
  /** de juridische naam precies zoals in de oprichtingsakte */
  naam: "zekerflex, Inc.",
  rechtsvorm: "vennootschap naar het recht van Delaware (VS)",
  /** file number bij de Delaware Division of Corporations */
  dossiernummer: "10830906",
  /** ISO-datum van oprichting (filed) */
  opgericht: "2026-11-05",
  /** het officiële adres van het bedrijf in Delaware (registered agent) */
  registeredAgent: "Legalinc Corporate Services Inc.",
  registeredAgentAdres: "131 Continental Dr, Suite 305, Newark, DE 19713, Verenigde Staten",
  /** het openbare bedrijfsregister van Delaware: zoeken op naam of dossiernummer */
  registerUrl: "https://icis.corp.delaware.gov/ecorp/entitysearch/namesearch.aspx",
  // Nederlandse inschrijving (18 dec 2026): als formeel buitenlandse vennootschap met een vestiging in Nederland
  // is zekerflex, Inc. ingeschreven in het KvK Handelsregister. Verplicht om het KvK-nummer te tonen; het adres
  // staat in het openbare register (we zetten het woonadres hier bewust niet neer, net als bij Delaware).
  /** handelsnaam waaronder in Nederland wordt gehandeld */
  handelsnaam: "ZekerFlex",
  /** KvK-nummer in het Nederlandse Handelsregister */
  kvk: "42254528",
  /** vestigingsnummer van de Nederlandse hoofdvestiging */
  vestigingsnummer: "000067620825",
  /** zoeken in het openbare KvK Handelsregister op het KvK-nummer */
  kvkUrl: "https://www.kvk.nl/zoeken/?q=42254528",
} as const;
