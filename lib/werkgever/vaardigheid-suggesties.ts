import type { ShiftCategoryKey } from "@/lib/shifts/category";

// ---------------------------------------------------------------------------
// Voorgestelde vaardigheden per branche bij het plaatsen van een klus (9 dec 2026, components/werkgever/VaardighedenInput.tsx).
// De branche volgt uit de titel (lib/shifts/category.ts); het bedrijf vinkt er een paar aan of typt zelf iets. Een korte, vaste
// lijst in eigen woorden, in het Nederlands en het Engels (de werkgeversapp is tweetalig). Puur bestand: de test leest hem ook.
// Elke vaardigheid hooguit 60 tekens (de grens van lib/shifts/create.ts).
// ---------------------------------------------------------------------------

type Lijst = { nl: readonly string[]; en: readonly string[] };

export const VAARDIGHEID_SUGGESTIES: Record<ShiftCategoryKey, Lijst> = {
  retail: { nl: ["Kassa", "Vakkenvullen", "Klantvriendelijk", "Voorraad tellen", "Spiegelen"], en: ["Till", "Shelf stacking", "Customer friendly", "Stock counting", "Facing shelves"] },
  horeca: { nl: ["Bedienen", "Tappen", "Barista", "Afwassen", "Koken", "HACCP"], en: ["Serving", "Pulling pints", "Barista", "Dishwashing", "Cooking", "HACCP"] },
  logistiek: { nl: ["Orderpicken", "Heftruckcertificaat", "Reachtruck", "Handscanner", "Inpakken", "Rijbewijs B"], en: ["Order picking", "Forklift certificate", "Reach truck", "Handheld scanner", "Packing", "Driving licence B"] },
  productie: { nl: ["Lopende band", "Machine bedienen", "Kwaliteitscontrole", "Inpakken", "VCA", "Ploegendienst"], en: ["Production line", "Operating machines", "Quality control", "Packing", "VCA safety", "Shift work"] },
  schoonmaak: { nl: ["Kantoorschoonmaak", "Hotelkamers", "Glasbewassing", "Schrobmachine", "Sanitair"], en: ["Office cleaning", "Hotel rooms", "Window cleaning", "Scrubber machine", "Sanitary areas"] },
  evenement: { nl: ["Op- en afbouw", "Gastvrijheid", "Garderobe", "Ticketcontrole", "Bar", "Stewarding"], en: ["Set-up and teardown", "Hospitality", "Cloakroom", "Ticket checks", "Bar", "Stewarding"] },
  promotie: { nl: ["Sampling", "Flyeren", "Verkoop", "Klanten aanspreken", "Presenteren"], en: ["Sampling", "Flyering", "Sales", "Approaching customers", "Presenting"] },
  beveiliging: { nl: ["Diploma Beveiliger 2", "Evenementenbeveiliger", "Toegangscontrole", "BHV", "EHBO"], en: ["Security guard diploma", "Event security", "Access control", "Company emergency response (BHV)", "First aid"] },
  zorg: { nl: ["Persoonlijke verzorging", "Medicatie geven", "BIG-registratie", "VOG", "BHV"], en: ["Personal care", "Giving medication", "BIG registration", "Certificate of conduct (VOG)", "Company emergency response (BHV)"] },
  kinderopvang: { nl: ["Pedagogisch diploma", "VOG", "EHBO bij kinderen", "Overblijf", "Spelbegeleiding"], en: ["Childcare diploma", "Certificate of conduct (VOG)", "Paediatric first aid", "Lunchtime supervision", "Play supervision"] },
  kantoor: { nl: ["Data-invoer", "Klantenservice", "Telefoon aannemen", "Microsoft Office", "Receptie"], en: ["Data entry", "Customer service", "Answering the phone", "Microsoft Office", "Reception"] },
  bouw: { nl: ["VCA", "Schilderen", "Timmeren", "Elektra", "Grondwerk", "Rijbewijs B"], en: ["VCA safety", "Painting", "Carpentry", "Electrical work", "Groundwork", "Driving licence B"] },
  auto: { nl: ["Auto's poetsen", "Banden wisselen", "Fietsreparatie", "Wasstraat", "Rijbewijs B"], en: ["Car cleaning", "Changing tyres", "Bike repair", "Car wash", "Driving licence B"] },
  agrarisch: { nl: ["Oogsten", "Plukken", "Sorteren", "Kaswerk", "Trekker rijden"], en: ["Harvesting", "Picking", "Sorting", "Greenhouse work", "Driving a tractor"] },
  algemeen: { nl: ["Klantvriendelijk", "Fysiek werk", "Teamwerk", "Zelfstandig werken", "Rijbewijs B"], en: ["Customer friendly", "Physical work", "Teamwork", "Working independently", "Driving licence B"] },
};

/** De voorgestelde vaardigheden voor een branche in de taal van de app (Engels voor elke taal behalve Nederlands). */
export function vaardigheidSuggesties(branche: ShiftCategoryKey, locale: string): readonly string[] {
  const lijst = VAARDIGHEID_SUGGESTIES[branche] ?? VAARDIGHEID_SUGGESTIES.algemeen;
  return locale === "nl" ? lijst.nl : lijst.en;
}
