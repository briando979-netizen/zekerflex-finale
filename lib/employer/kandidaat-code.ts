// Waarom /api/werkgever/kandidaat een profielkaart niet geeft (30 dec 2026). Een bedrijf met een pagina van even daarvoor
// raakt dit gewoon: de werker trok zijn reactie intussen in. De kaart zegt dat dan met zoveel woorden, in plaats van
// "Kon dit profiel niet laden". Geen 403 (CrowdSec telt een reeks 403's als inbraakpoging, AGENTS.md).
// Puur bestand: de route (server) en de kaart (client) lezen dezelfde codes.

/** 409: de werker heeft gereageerd en die reactie weer ingetrokken. */
export const REACTIE_INGETROKKEN = "REACTIE_INGETROKKEN";
/** 423: de werker heeft (nog) niet op deze klus gereageerd en is er niet op ingepland. */
export const NOG_NIET_GEREAGEERD = "NOG_NIET_GEREAGEERD";
