import { nl, type Dict } from "@/lib/i18n/dictionaries";
import { en } from "@/lib/i18n/dictionary-en";

// De bron voor de vertaling van de werkgeversapp (29 nov 2026, eigenaar: "zet bij werkgevers ook alle talen"): het handgemaakte
// Nederlands en Engels (het Engels als hulp bij de betekenis). Alleen scripts/talen-motor.mjs --domein werkgever en de tests
// gebruiken dit bestand; de app laadt een vertaling via lib/i18n/werkgever-lader.ts.
export const WERKGEVER_DICTS: { nl: Dict; en: Dict } = { nl, en };
