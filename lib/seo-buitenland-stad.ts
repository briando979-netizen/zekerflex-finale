// ---------------------------------------------------------------------------
// Werken in een Nederlandse stad, in het Duits en het Engels (29 dec 2026, eigenaar: "ik wil ook in België en Duitsland
// gevonden worden"). De pagina's "Werken in Nederland" in andere talen staan goed in Google (Engels plek 14, Duits 8,8,
// Italiaans 4,8; Search Console 23 dec), maar er was niets per stad. Duitsers aan de grens zoeken "Arbeiten in Venlo" of
// "Jobs Enschede"; internationals in Nederland zoeken "jobs in Amsterdam for English speakers".
//
//   - /de/arbeiten-in/<stad>: twaalf steden aan de Duitse grens, voor Grenzgänger;
//   - /en/jobs-in/<stad>: twaalf steden met veel internationals.
//
// Alleen wat echt zo werkt, met dezelfde regels als lib/marketing/werken-in-nederland.ts: ZekerFlex is geen uitzendbureau,
// freelance met een KVK- of EU-btw-nummer, uitzendklus met een BSN (RNI voor wie over de grens woont), vanaf 18, geen
// woonruimte of reis. Belasting en verzekering: geen eigen advies, alleen de EU-regel dat je in het land van het werk
// verzekerd bent en een verwijzing naar het officiële GrenzInfoPunkt. De lokale tekst per stad is met de hand geschreven.
// Puur bestand: de pagina's, de root-layout (<html lang>), de sitemap, de rondgang en tests/seo-buitenland.test.ts.
// ---------------------------------------------------------------------------

import type { Metadata } from "next";
import { SITE, canonical } from "@/lib/seo";
import { seoBeschrijving, seoTitel } from "@/lib/seo-tekst";
import { WIN_PADEN } from "@/lib/marketing/werken-in-nederland";
import type { Link, Vraag } from "@/lib/seo-stad";

export type BuitenlandTaal = "de" | "en";

export const BUITENLAND_BASIS: Record<BuitenlandTaal, string> = { de: "/de/arbeiten-in", en: "/en/jobs-in" };
export const buitenlandPad = (taal: BuitenlandTaal, slug: string) => `${BUITENLAND_BASIS[taal]}/${slug}`;
export const BUITENLAND_RADIUS_KM = 25;

/** De taal van een adres onder /de/arbeiten-in of /en/jobs-in (voor <html lang>), anders null. */
export function buitenlandTaalVanPad(pad: string | null | undefined): BuitenlandTaal | null {
  if (!pad) return null;
  for (const t of ["de", "en"] as const) if (pad === BUITENLAND_BASIS[t] || pad.startsWith(`${BUITENLAND_BASIS[t]}/`)) return t;
  return null;
}

export const GRENZINFO = "https://grenzinfo.eu/";
export const IND = "https://ind.nl/en";

export interface BuitenlandStad {
  slug: string;
  naam: string;
  lat: number;
  lng: number;
  /** met de hand geschreven: wat voor werk er is en waarom */
  lokaal: string;
  /** de piek van het jaar */
  piek: string;
  /** waar in de stad het werk zit (straten, terreinen), met de hand geschreven */
  waar: string;
  /** alleen Duits: hoe je er vanuit Duitsland komt (snelweg, trein), met de hand geschreven */
  anreise?: string;
  /** alleen Engels: hoe ver je er met Engels komt, met de hand geschreven */
  engels?: string;
  /** Duits: de dichtstbijzijnde Duitse plaatsen; Engels: de universiteit of hogeschool met veel internationals */
  extra: string;
}

// ---- Duits: steden aan de grens ------------------------------------------------------------------------------------------

export const DE_STEDEN: BuitenlandStad[] = [
  {
    slug: "venlo",
    naam: "Venlo",
    lat: 51.3704,
    lng: 6.1724,
    lokaal:
      "Venlo ist einer der größten Logistikstandorte der Niederlande: Entlang der A67 und A73 stehen große Verteilzentren, dazu kommt der Gartenbau mit vielen Gewächshäusern rund um die Stadt. In der Innenstadt an der Maas gibt es Gastronomie und Einzelhandel.",
    piek: "Am meisten los ist in den Lagern im Herbst bis Weihnachten; im Gartenbau richtet sich die Arbeit nach der Saison.",
    waar: "Die meisten Schichten gibt es in den Verteilzentren auf den Gewerbegebieten Trade Port an der A67, in den Gewächshäusern im Umland und in der Gastronomie der Altstadt zwischen Markt und Maasufer.",
    anreise: "Mit dem Auto kommst du über die A40 und A61 aus dem Ruhrgebiet und vom Niederrhein; der RE13 fährt von Düsseldorf über Mönchengladbach bis Venlo.",
    extra: "Mönchengladbach, Krefeld, Viersen und Nettetal",
  },
  {
    slug: "roermond",
    naam: "Roermond",
    lat: 51.1942,
    lng: 5.987,
    lokaal:
      "Das Designer Outlet in Roermond zieht sehr viele Besucher an, viele davon aus Deutschland. Einzelhandel, Gastronomie und Reinigung suchen hier zusätzliche Kräfte, und rund um die Stadt liegen Logistik- und Produktionsbetriebe.",
    piek: "Wochenenden, Feiertage in Deutschland und die Zeit vor Weihnachten sind die stärksten Tage im Outlet und in der Innenstadt.",
    waar: "Arbeit gibt es im Designer Outlet und in der Altstadt rund um den Markt, in Hotels und Restaurants an der Maas und in Betrieben auf den Gewerbegebieten an der A73. Von Mönchengladbach fährt man über die A52 direkt nach Roermond.",
    anreise: "Mit dem Auto kommst du von Mönchengladbach über die A52 und vom Kreis Heinsberg über die Landstraßen in wenigen Minuten über die Grenze.",
    extra: "Heinsberg, Wassenberg, Brüggen und Mönchengladbach",
  },
  {
    slug: "heerlen",
    naam: "Heerlen",
    lat: 50.8882,
    lng: 5.9795,
    lokaal:
      "Heerlen liegt in der Parkstad Limburg, nur wenige Kilometer von Aachen entfernt. Arbeit gibt es im Einzelhandel, in der Reinigung, in der Logistik und rund um das große Krankenhaus der Region.",
    piek: "Vor Weihnachten und in den Sommerferien suchen Handel und Gastronomie am häufigsten Aushilfen.",
    waar: "Schichten gibt es in den Geschäften im Zentrum, in der Logistik auf den Gewerbegebieten von Parkstad und rund um das Krankenhaus Zuyderland. Von Aachen fährt ein Zug in rund einer halben Stunde nach Heerlen.",
    anreise: "Mit dem Zug fährst du von Aachen mit dem RE18 nach Heerlen; mit dem Auto geht es über die A4 und die A76.",
    extra: "Aachen, Herzogenrath, Übach-Palenberg und Alsdorf",
  },
  {
    slug: "kerkrade",
    naam: "Kerkrade",
    lat: 50.8656,
    lng: 6.0627,
    lokaal:
      "In Kerkrade bildet eine Straße die Grenze zu Herzogenrath: näher an Deutschland geht es kaum. Der GaiaZOO und die Freizeitangebote der Region sorgen für Arbeit in Gastronomie und Freizeit, dazu kommen Handel und Reinigung.",
    piek: "In den Sommerferien und an langen Wochenenden ist im Zoo und in der Gastronomie am meisten zu tun.",
    waar: "In Kerkrade gibt es Arbeit im GaiaZOO, in Gastronomie und Handel im Zentrum und in kleineren Betrieben der Region. Von Herzogenrath ist man über die Neustraße zu Fuß oder mit dem Fahrrad in wenigen Minuten auf der niederländischen Seite.",
    anreise: "Vom Bahnhof Herzogenrath sind es nur wenige Minuten, und viele Leute aus Herzogenrath und Aachen kommen mit dem Fahrrad oder dem Bus.",
    extra: "Herzogenrath, Aachen, Würselen und Alsdorf",
  },
  {
    slug: "maastricht",
    naam: "Maastricht",
    lat: 50.8514,
    lng: 5.691,
    lokaal:
      "Maastricht ist die südlichste Großstadt der Niederlande, mit vielen Hotels, Restaurants und Messen im MECC. Die Universität bringt viele internationale Studierende in die Stadt, und die Gastronomie ist das ganze Jahr über gefragt.",
    piek: "Die Kunstmesse TEFAF im März, der Karneval und die Wochen vor Weihnachten sind die stärksten Zeiten in Hotels und Gastronomie.",
    waar: "Schichten gibt es in Hotels und Restaurants rund um den Vrijthof und den Markt, bei Messen und Kongressen im MECC, in den Geschäften der Innenstadt und in der Logistik am Stadtrand.",
    anreise: "Der Zug aus Aachen fährt über Herzogenrath und Heerlen bis Maastricht, und auch aus Lüttich gibt es einen direkten Zug; mit dem Auto bist du aus Aachen in etwa einer Dreiviertelstunde da.",
    extra: "Aachen (rund 35 Kilometer), Eschweiler und Stolberg; Lüttich in Belgien ist noch näher",
  },
  {
    slug: "sittard-geleen",
    naam: "Sittard-Geleen",
    lat: 50.9983,
    lng: 5.8692,
    lokaal:
      "Am Chemiepark Chemelot in Geleen arbeiten viele Menschen in Produktion, Technik und Logistik. Sittard hat eine kleine Altstadt mit Gastronomie und Einzelhandel, und die Grenze zum Selfkant liegt direkt vor der Tür.",
    piek: "In der Industrie wird rund ums Jahr in Schichten gearbeitet; Gastronomie und Handel suchen vor allem im Sommer und vor Weihnachten.",
    waar: "Arbeit gibt es in Produktion und Logistik auf dem Chemelot-Gelände und den Gewerbegebieten an der A2 sowie in den Geschäften und Cafés rund um den Markt in Sittard.",
    anreise: "Aus dem Selfkant und aus Gangelt bist du mit dem Auto in einer Viertelstunde da; aus Aachen geht es über die A76 und die A2.",
    extra: "Gangelt, Selfkant, Heinsberg und Geilenkirchen",
  },
  {
    slug: "nijmegen",
    naam: "Nimwegen",
    lat: 51.8126,
    lng: 5.8372,
    lokaal:
      "Nimwegen (Nijmegen) ist die älteste Stadt der Niederlande und liegt nur wenige Kilometer von Kranenburg und Kleve entfernt. Die Radboud-Universität, das große Klinikum und eine lebendige Innenstadt sorgen für Arbeit in Gastronomie, Reinigung und Events.",
    piek: "Die Vierdaagse im Juli ist die größte Woche des Jahres, mit Tausenden Besuchern und viel Arbeit bei Events und in der Gastronomie.",
    waar: "Schichten gibt es in Gastronomie und Handel rund um den Grote Markt und an der Waalkade, bei Events wie der Vierdaagse, in der Reinigung von Universität und Klinikum und in der Logistik an der A73 und A15.",
    anreise: "Aus Kleve und Goch kommst du über die A57 und die A77 oder über Kranenburg auf der Landstraße nach Nimwegen.",
    extra: "Kranenburg, Kleve, Goch und Emmerich",
  },
  {
    slug: "arnhem",
    naam: "Arnheim",
    lat: 51.9851,
    lng: 5.8987,
    lokaal:
      "Arnheim (Arnhem) ist die Hauptstadt der Provinz Gelderland, mit dem GelreDome, Burgers' Zoo und dem Freilichtmuseum als großen Besuchermagneten. Über die A12 und die A3 sind Emmerich und Kleve schnell erreichbar.",
    piek: "Konzerte und Spiele im GelreDome sowie die Sommerferien im Zoo und im Freilichtmuseum bringen die meisten kurzfristigen Schichten.",
    waar: "Arbeit gibt es bei Konzerten und Spielen im GelreDome, im Burgers' Zoo und im Freilichtmuseum, in Geschäften und Restaurants rund um den Korenmarkt und in der Logistik an der A12. Von Emmerich fährt ein Zug in rund einer halben Stunde nach Arnheim.",
    anreise: "Der RE19 fährt von Düsseldorf über Oberhausen und Emmerich nach Arnheim; mit dem Auto geht es über die A3 und die A12.",
    extra: "Emmerich, Kleve, Rees und Bocholt",
  },
  {
    slug: "enschede",
    naam: "Enschede",
    lat: 52.2215,
    lng: 6.8937,
    lokaal:
      "Enschede ist die größte Stadt Twentes, direkt an der Grenze zu Gronau. Die Universität Twente, ein großes Krankenhaus und Logistik in Richtung Deutschland sorgen für Arbeit; mit der Bahn ist Münster in gut einer Stunde erreichbar.",
    piek: "Zu Semesterbeginn und vor Weihnachten suchen Gastronomie und Handel am meisten; in der Logistik ist der Herbst die stärkste Zeit.",
    waar: "Schichten gibt es in der Gastronomie rund um die Oude Markt, in den Geschäften der Innenstadt, auf dem Campus der Universität und in der Logistik an der A35. Von Gronau fährt ein Zug in wenigen Minuten nach Enschede.",
    anreise: "Die RB51 fährt von Dortmund über Gronau nach Enschede und die RB64 von Münster; mit dem Auto kommst du über die A31 und die A35.",
    extra: "Gronau, Ahaus, Bad Bentheim und Münster",
  },
  {
    slug: "hengelo",
    naam: "Hengelo",
    lat: 52.2658,
    lng: 6.7931,
    lokaal:
      "Hengelo ist eine Industriestadt in Twente, mit Maschinenbau, Produktion und Logistik an der A1, die als A30 weiter nach Bad Bentheim und Osnabrück führt. In der Innenstadt gibt es Einzelhandel und Gastronomie.",
    piek: "Die Betriebe arbeiten das ganze Jahr in Schichten; im Herbst wird in Logistik und Produktion am meisten zusätzlich gesucht.",
    waar: "Arbeit gibt es in Maschinenbau und Produktion auf den Industriegebieten an der A1 und A35, in der Logistik am Twentekanal und in Geschäften und Gastronomie rund um den Markt.",
    anreise: "Der Intercity von Berlin über Osnabrück und Bad Bentheim hält in Hengelo; mit dem Auto geht es über die A30 und die A1.",
    extra: "Bad Bentheim, Nordhorn, Gronau und Osnabrück",
  },
  {
    slug: "emmen",
    naam: "Emmen",
    lat: 52.7792,
    lng: 6.9061,
    lokaal:
      "Emmen in Drenthe liegt nah am Emsland. Der Zoo Wildlands, Freizeitparks in der Umgebung und Gewerbegebiete mit Produktion bieten Arbeit in Gastronomie, Freizeit und Industrie. Emmen ist die größte Stadt im Südosten von Drenthe und für viele Menschen aus dem Emsland die nächste niederländische Stadt.",
    piek: "In den Sommerferien sind Zoo und Freizeitparks am stärksten besucht; dann werden die meisten Aushilfen gesucht.",
    waar: "Schichten gibt es im Zoo Wildlands und im Zentrum von Emmen, in Freizeitparks der Umgebung und in Betrieben auf dem Gewerbegebiet Bargermeer.",
    anreise: "Aus dem Emsland kommst du mit dem Auto über die Landstraßen von Meppen und Haren in rund einer halben Stunde nach Emmen.",
    extra: "Meppen, Haren (Ems), Twist und Lingen",
  },
  {
    slug: "groningen",
    naam: "Groningen",
    lat: 53.2194,
    lng: 6.5665,
    lokaal:
      "Groningen ist eine junge Studentenstadt im Norden, mit lebendiger Gastronomie und vielen Abend- und Wochenendschichten. Über die A7 sind Leer und Ostfriesland in rund einer Stunde erreichbar.",
    piek: "Zu Beginn des Studienjahres im September und vor Weihnachten ist in Gastronomie und Handel am meisten los.",
    waar: "Schichten gibt es in Gastronomie und Handel rund um den Grote Markt, den Vismarkt und die Poelestraat, bei Events in der Stadt und in der Logistik auf den Gewerbegebieten an der A7 und A28.",
    anreise: "Mit dem Auto kommst du von Leer über die A280 und die A7 in rund einer Stunde nach Groningen.",
    extra: "Leer, Weener, Bunde und Emden",
  },
];

// ---- Engels: steden met veel internationals -------------------------------------------------------------------------------

export const EN_STEDEN: BuitenlandStad[] = [
  {
    slug: "amsterdam",
    naam: "Amsterdam",
    lat: 52.3676,
    lng: 4.9041,
    lokaal:
      "Amsterdam has the most international workforce in the country. Hotels along the canals, restaurants, events and the logistics around Schiphol all hire people who don't speak Dutch yet, though some shifts do ask for Dutch.",
    piek: "Spring and summer are the busiest seasons for hotels and terraces, with King's Day and ADE in October as the peaks for events.",
    waar: "Most short shifts are in hotels and restaurants in the centre and De Pijp, at venues like the RAI and the Johan Cruijff ArenA, and in the warehouses around Schiphol and Westpoort.",
    engels: "English is spoken in many workplaces, from hotel receptions to the warehouses around Schiphol, which makes Amsterdam one of the easier Dutch cities to start in without Dutch.",
    extra: "the University of Amsterdam and the Vrije Universiteit",
  },
  {
    slug: "rotterdam",
    naam: "Rotterdam",
    lat: 51.9244,
    lng: 4.4777,
    lokaal:
      "Rotterdam is a port city: warehouses and distribution centres around the port and along the A15 need extra hands, and the city centre around the Markthal has a growing food and drinks scene. In summer, the terraces along the Maas and on the Kop van Zuid are busy every evening.",
    piek: "Warehouses are busiest from autumn to Christmas; festivals and terraces peak in summer.",
    waar: "Shifts are found in warehouses in the port and around the Waalhaven, in restaurants around the Witte de Withstraat and the Markthal, at events in Ahoy and in the shops of the Lijnbaan.",
    engels: "The port is international, and in logistics and many newer restaurants English is often enough to start; shops more often ask for Dutch.",
    extra: "Erasmus University Rotterdam",
  },
  {
    slug: "den-haag",
    naam: "The Hague",
    lat: 52.0705,
    lng: 4.3007,
    lokaal:
      "The Hague is home to many international organisations, embassies and congresses, and to the beach at Scheveningen. Hotels, catering and events often work with people who speak English, and the shopping streets around the Grote Marktstraat need extra staff at weekends.",
    piek: "The beach season from April to September is the busiest time, plus large congresses throughout the year.",
    waar: "Shifts are found in hotels and beach clubs in Scheveningen, at congresses in the World Forum, in restaurants around the Plein and in the shops of the city centre.",
    engels: "With international organisations, embassies and international schools, the city has a large English-speaking community, and hotels and catering are used to staff who speak English.",
    extra: "Leiden University's campus in The Hague and The Hague University of Applied Sciences",
  },
  {
    slug: "utrecht",
    naam: "Utrecht",
    lat: 52.0907,
    lng: 5.1214,
    lokaal:
      "Utrecht sits in the middle of the country: trade fairs at the Jaarbeurs, the shops around the central station and distribution along the A2 and A12 all hire short-term staff. As the main rail hub of the country, it is easy to reach from elsewhere.",
    piek: "Trade fairs bring peaks throughout the year; shops and warehouses are busiest before Christmas.",
    waar: "Shifts are found at trade fairs and concerts in the Jaarbeurs and TivoliVredenburg, in Hoog Catharijne and the shops around the station, in cafés along the Oudegracht, and in distribution centres near the A12.",
    engels: "Utrecht has a growing international student population; at trade fairs and in hospitality English often works, while shops in the centre more often ask for Dutch.",
    extra: "Utrecht University and HU University of Applied Sciences",
  },
  {
    slug: "eindhoven",
    naam: "Eindhoven",
    lat: 51.4416,
    lng: 5.4697,
    lokaal:
      "Eindhoven is the centre of the Brainport region, with many international engineers and their families. Production, logistics and hospitality need extra people, and football matches at the Philips Stadion bring extra event shifts.",
    piek: "Dutch Design Week in October and GLOW in November are the biggest event weeks of the year.",
    waar: "Shifts are found in production and logistics on the business parks around the city, in bars and restaurants around Stratumseind and the Markt, and at events in the Klokgebouw at Strijp-S.",
    engels: "Because of the many international tech companies, English is common in Eindhoven, also in production and logistics teams.",
    extra: "Eindhoven University of Technology and Fontys",
  },
  {
    slug: "groningen",
    naam: "Groningen",
    lat: 53.2194,
    lng: 6.5665,
    lokaal:
      "Groningen is a young student city with a lively bar and restaurant scene and many evening and weekend shifts. The Martini Tower and the Grote Markt are the heart of a compact centre you can cross by bike in minutes.",
    piek: "September, when the academic year starts, and the weeks before Christmas are the busiest in hospitality and retail.",
    waar: "Shifts are found in bars and restaurants around the Grote Markt, the Vismarkt and the Poelestraat, at events like the Noorderzon festival in August, and in warehouses along the A7 and A28.",
    engels: "The city has thousands of international students, and many bars and restaurants are used to staff who speak English.",
    extra: "the University of Groningen and Hanze University of Applied Sciences",
  },
  {
    slug: "leiden",
    naam: "Leiden",
    lat: 52.1601,
    lng: 4.497,
    lokaal:
      "Leiden combines a historic centre full of cafés with a large university hospital and the Bio Science Park. Hospitality, events and cleaning are where most short shifts are, and students and day visitors keep the shops in the Haarlemmerstraat busy all week.",
    piek: "The 3 October festival is the biggest day of the year; summer brings terraces and boat tours.",
    waar: "Shifts are found in cafés along the canals and around the market on the Nieuwe Rijn, in cleaning and catering at the university and the hospital, and at events in the city centre.",
    engels: "The university and the Bio Science Park bring many internationals to Leiden; in catering and cleaning English is often enough.",
    extra: "Leiden University",
  },
  {
    slug: "maastricht",
    naam: "Maastricht",
    lat: 50.8514,
    lng: 5.691,
    lokaal:
      "Maastricht has many international students, hotels and restaurants, and trade fairs at the MECC. It lies close to Belgium and Germany, so many people commute across the border, and the old centre around the Grote Staat is full of day visitors.",
    piek: "The TEFAF art fair in March, carnival and the weeks before Christmas are the peaks for hotels and restaurants.",
    waar: "Shifts are found in hotels and restaurants around the Vrijthof and the Markt, at fairs and congresses in the MECC, in the shops of the city centre and in logistics on the edge of town.",
    engels: "Maastricht is one of the most international student cities in the country, with many programmes taught in English, so bars and restaurants often have English-speaking staff.",
    extra: "Maastricht University",
  },
  {
    slug: "nijmegen",
    naam: "Nijmegen",
    lat: 51.8126,
    lng: 5.8372,
    lokaal:
      "Nijmegen is the oldest city in the Netherlands, with a big university, a large hospital and a busy centre. Hospitality, events and cleaning offer the most short shifts, and concerts in the Goffertpark bring extra work in summer.",
    piek: "The Four Days Marches in July are the biggest week of the year, with many event and hospitality shifts.",
    waar: "Shifts are found in restaurants and bars around the Grote Markt and along the Waalkade, at events like the Four Days Marches and the summer festivals, and in cleaning on the university campus and at the hospital.",
    engels: "Radboud University has a growing number of international students; at events and in cleaning English is often enough, while shops ask for Dutch more often.",
    extra: "Radboud University",
  },
  {
    slug: "enschede",
    naam: "Enschede",
    lat: 52.2215,
    lng: 6.8937,
    lokaal:
      "Enschede is the largest city in Twente, right on the German border. The university, a large hospital and logistics towards Germany provide work, with many shifts in hospitality and warehouses. FC Twente home matches bring extra event shifts.",
    piek: "The start of the academic year and the weeks before Christmas are the busiest; logistics peaks in autumn.",
    waar: "Shifts are found in bars around the Oude Markt, in the shops of the city centre, on the university campus and in warehouses on the business parks along the A35.",
    engels: "Most master's programmes at the University of Twente are taught in English and many students come from abroad; on campus and in hospitality English is common.",
    extra: "the University of Twente and Saxion",
  },
  {
    slug: "tilburg",
    naam: "Tilburg",
    lat: 51.5555,
    lng: 5.0913,
    lokaal:
      "Around Tilburg are some of the largest distribution centres in the country, so order picking and loading are common shifts. The city centre has a lively student bar scene, and venues like 013 host concerts most weeks of the year.",
    piek: "The Tilburg funfair in July is one of the biggest in the Benelux; warehouses peak before Christmas.",
    waar: "Shifts are found in the distribution centres around the city and along the A58, in the bars around the Heuvel and the Korte Heuvel, and at the funfair in July.",
    engels: "Tilburg University has many international students, and in the distribution centres English or another language is often enough, as long as you can follow the safety instructions.",
    extra: "Tilburg University and Fontys",
  },
  {
    slug: "breda",
    naam: "Breda",
    lat: 51.5719,
    lng: 4.7683,
    lokaal:
      "Breda lies between Rotterdam and Antwerp, which makes it a logistics hub, and it has a busy centre full of restaurants and bars. The old centre around the Grote Kerk and Breda Castle draws visitors all year.",
    piek: "Summer terraces, carnival and the weeks before Christmas bring the most extra shifts.",
    waar: "Shifts are found in restaurants and bars around the Grote Markt and the Havermarkt, in the shops of the city centre, and in distribution centres on the business parks along the A16 and A58.",
    engels: "Breda University of Applied Sciences attracts students from many countries, and in hospitality and logistics English is often enough to get started.",
    extra: "Breda University of Applied Sciences and Avans",
  },
];

export const BUITENLAND_STEDEN: Record<BuitenlandTaal, BuitenlandStad[]> = { de: DE_STEDEN, en: EN_STEDEN };

export function buitenlandStad(taal: BuitenlandTaal, slug: string): BuitenlandStad | undefined {
  return BUITENLAND_STEDEN[taal].find((s) => s.slug === slug);
}

/** Hemelsbreed in hele kilometers (haversine), voor de zin over steden in de buurt. */
function km(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const r = (x: number) => (x * Math.PI) / 180;
  const h = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lng - a.lng) / 2) ** 2;
  return Math.round(2 * 6371 * Math.asin(Math.sqrt(h)));
}

/** De drie dichtstbijzijnde steden uit dezelfde lijst, met de afstand hemelsbreed. */
export function dichtbijSteden(taal: BuitenlandTaal, s: BuitenlandStad): { naam: string; km: number }[] {
  return BUITENLAND_STEDEN[taal]
    .filter((x) => x.slug !== s.slug)
    .map((x) => ({ naam: x.naam, km: km(s, x) }))
    .sort((a, b) => a.km - b.km)
    .slice(0, 3);
}

function buurZin(taal: BuitenlandTaal, s: BuitenlandStad): string {
  const d = dichtbijSteden(taal, s).map((x) => `${x.naam} (${x.km} km)`);
  const lijst = d.length > 1 ? `${d.slice(0, -1).join(", ")} ${taal === "de" ? "und" : "and"} ${d[d.length - 1]}` : (d[0] ?? "");
  return taal === "de" ? `Auch nicht weit, Luftlinie: ${lijst}.` : `Also nearby, as the crow flies: ${lijst}.`;
}

// ---- de pagina --------------------------------------------------------------------------------------------------------

export interface BuitenlandKaart {
  kop: string;
  tekst: string;
}

export interface BuitenlandPagina {
  titel: string;
  eyebrow: string;
  intro: string;
  knopStart: string;
  knopMeer: Link;
  lokaal: { kop: string; tekst: string };
  manierenKop: string;
  manieren: BuitenlandKaart[];
  nodigKop: string;
  nodig: string[];
  tipsKop: string;
  tips: string[];
  tipLink: Link;
  klussenKop: string;
  klussenLeeg: string;
  faqKop: string;
  faq: Vraag[];
  andereKop: string;
  cta: { title: string; body: string; primaryHref: string; primaryLabel: string; secondaryHref: string; secondaryLabel: string };
}

function dePagina(s: BuitenlandStad): BuitenlandPagina {
  return {
    titel: `Arbeiten in ${s.naam}: Jobs und Schichten`,
    eyebrow: "Arbeiten in den Niederlanden",
    intro: `Du wohnst in Deutschland und möchtest in ${s.naam} arbeiten? Bei ZekerFlex stellen niederländische Unternehmen kurze Schichten ein, zum Beispiel in Gastronomie, Logistik, Reinigung und Einzelhandel. Du entscheidest selbst, welche du übernimmst. Für dich ist es kostenlos.`,
    knopStart: "Kostenloses Konto erstellen",
    knopMeer: { href: WIN_PADEN.de, label: "Arbeiten in den Niederlanden" },
    lokaal: {
      kop: `Arbeit in ${s.naam}`,
      tekst: `${s.lokaal} ${s.waar} ${s.piek} Von Deutschland aus ist ${s.naam} gut erreichbar, etwa aus ${s.extra}. ${s.anreise ?? ""} ${buurZin("de", s)}`.replace(/\s+/g, " "),
    },
    manierenKop: `Zwei Wege, in ${s.naam} über ZekerFlex zu arbeiten`,
    manieren: [
      {
        kop: "Zeitarbeitsschicht",
        tekst:
          "Mit Vertrag bei einer niederländischen Zeitarbeitsfirma, die deinen Lohn zahlt. Dafür brauchst du eine BSN; als Nichtansässiger bekommst du sie über die RNI-Registrierung.",
      },
      {
        kop: "Freelance-Auftrag",
        tekst:
          "Auf eigene Rechnung, mit niederländischer KVK-Nummer oder EU-Umsatzsteuer-ID. ZekerFlex erstellt deine Rechnung.",
      },
    ],
    nodigKop: `Was du für eine Schicht in ${s.naam} brauchst`,
    nodig: [
      "Du bist mindestens 18 Jahre alt und darfst in den Niederlanden arbeiten, etwa mit deutscher oder einer anderen EU-Staatsangehörigkeit.",
      "Einen Reisepass oder Personalausweis für die Ausweisprüfung in der App.",
      "Ein Bankkonto mit IBAN für deine Auszahlungen.",
      "Eine eigene Anreise: ZekerFlex organisiert weder Fahrt noch Unterkunft.",
    ],
    tipsKop: `Gut zu wissen als Grenzgänger nach ${s.naam}`,
    tips: [
      "Wer nur in den Niederlanden arbeitet, ist nach den EU-Regeln meist dort sozialversichert; bei Arbeit in beiden Ländern gelten Sonderregeln.",
      "Zu Steuern und Krankenversicherung: ZekerFlex berät dazu nicht. Die GrenzInfoPunkte beraten Grenzgänger kostenlos.",
    ],
    tipLink: { href: GRENZINFO, label: "GrenzInfoPunkte (grenzinfo.eu)" },
    klussenKop: `Offene Schichten in und um ${s.naam}`,
    klussenLeeg: `Gerade gibt es keine offenen Schichten in und um ${s.naam}. Erstelle kostenlos ein Konto, dann sagt dir die App Bescheid, sobald ein Unternehmen hier eine Schicht einstellt.`,
    faqKop: `Fragen zum Arbeiten in ${s.naam}`,
    faq: [
      {
        q: `Ist ZekerFlex eine Zeitarbeitsfirma in ${s.naam}?`,
        a: "Nein. ZekerFlex ist eine Plattform, auf der Unternehmen Schichten einstellen. Bei einer Zeitarbeitsschicht ist die Zeitarbeitsfirma dein Arbeitgeber, bei einem Freelance-Auftrag arbeitest du für dich selbst.",
      },
      {
        q: "Muss ich Niederländisch sprechen?",
        a: "Nicht für die App: Sie gibt es auch auf Deutsch (automatisch übersetzt). Manche Schichten verlangen Niederländisch oder Englisch; das steht in der Beschreibung der Schicht.",
      },
      {
        q: `Kann ich aus ${(s.extra.split(",")[0] ?? "Deutschland").replace(/\s*\(.*?\)/, "")} nach ${s.naam} pendeln?`,
        a: "Ja. Bei der Anmeldung gibst du deinen Wohnort in Deutschland ein. Jede Schicht zeigt, wo die Arbeit ist; du bewirbst dich nur auf das, was du gut erreichen kannst.",
      },
      {
        q: "Wann bekomme ich mein Geld?",
        a: `Bei einem Freelance-Auftrag zahlt das Unternehmen in ${s.naam} innerhalb von 30 Tagen. Bei einer Zeitarbeitsschicht zahlt die Zeitarbeitsfirma deinen Lohn zu festen Terminen.`,
      },
    ],
    andereKop: "Arbeiten in anderen Städten an der Grenze",
    cta: {
      title: `Bereit für deine erste Schicht in ${s.naam}?`,
      body: "Erstelle dein Konto in wenigen Minuten, prüfe deinen Ausweis und sieh, welche Schichten es gibt.",
      primaryHref: "/register?type=freelancer",
      primaryLabel: "Kostenloses Konto erstellen",
      secondaryHref: WIN_PADEN.de,
      secondaryLabel: "Mehr über Arbeiten in den Niederlanden",
    },
  };
}

function enPagina(s: BuitenlandStad): BuitenlandPagina {
  return {
    titel: `Jobs in ${s.naam} for English speakers`,
    eyebrow: "Work in the Netherlands",
    intro: `Looking for work in ${s.naam} without speaking Dutch? On ZekerFlex, companies in and around ${s.naam} post short shifts, and you choose which ones you take in an app that works in English. It's free for workers.`,
    knopStart: "Create a free account",
    knopMeer: { href: WIN_PADEN.en, label: "Work in the Netherlands" },
    lokaal: {
      kop: `Work in ${s.naam}`,
      tekst: `${s.lokaal} ${s.waar} ${s.piek} ${s.engels ?? ""} Students at ${s.extra} often combine their studies with shifts like these. ${buurZin("en", s)}`.replace(/\s+/g, " "),
    },
    manierenKop: `Two ways to work in ${s.naam} through ZekerFlex`,
    manieren: [
      {
        kop: "Agency shift",
        tekst:
          "On a contract with a Dutch employment agency, which pays your wages. You need a BSN, which you get when you register with your municipality.",
      },
      {
        kop: "Freelance shift",
        tekst:
          "You work for yourself, with a Dutch KVK number or an EU VAT number. ZekerFlex makes your invoice.",
      },
    ],
    nodigKop: `What you need for a shift in ${s.naam}`,
    nodig: [
      "You are 18 or older and allowed to work in the Netherlands: a citizen of an EU/EEA country or Switzerland, or a residence permit that allows work.",
      "Students from outside the EU/EEA usually need a work permit (TWV) from the employer; check the IND rules first.",
      "A passport or ID card for the ID check in the app.",
      "A bank account with an IBAN for your payments.",
    ],
    tipsKop: `Good to know before your first shift in ${s.naam}`,
    tips: [
      "ZekerFlex is not an employment agency and does not arrange housing.",
      "Shift descriptions are often in Dutch; the chat in the app can translate messages for you.",
    ],
    tipLink: { href: IND, label: "Immigration and Naturalisation Service (IND)" },
    klussenKop: `Open shifts in and around ${s.naam}`,
    klussenLeeg: `There are no open shifts in and around ${s.naam} right now. Create a free account and the app will let you know as soon as a company posts one here.`,
    faqKop: `Questions about working in ${s.naam}`,
    faq: [
      {
        q: `Can I find a job in ${s.naam} without speaking Dutch?`,
        a: `Often, yes. The app works in English, and many companies in ${s.naam} work with people who don't speak Dutch yet. Some shifts ask for Dutch, especially with customers; that's in the shift description.`,
      },
      {
        q: `Is ZekerFlex an employment agency in ${s.naam}?`,
        a: "No. ZekerFlex is a platform where companies post shifts. For an agency shift the agency is your employer; for a freelance shift you work for yourself.",
      },
      {
        q: "When do I get paid?",
        a: `For a freelance shift, the company in ${s.naam} pays within 30 days. For an agency shift, the agency pays your wages on fixed days.`,
      },
    ],
    andereKop: "Jobs for English speakers in other Dutch cities",
    cta: {
      title: `Ready for your first shift in ${s.naam}?`,
      body: "Create your account in a few minutes, check your ID and see which shifts there are.",
      primaryHref: "/register?type=freelancer",
      primaryLabel: "Create a free account",
      secondaryHref: WIN_PADEN.en,
      secondaryLabel: "More about working in the Netherlands",
    },
  };
}

export function buitenlandPagina(taal: BuitenlandTaal, s: BuitenlandStad): BuitenlandPagina {
  return taal === "de" ? dePagina(s) : enPagina(s);
}

/** De andere steden van dezelfde taal, als links. */
export function andereSteden(taal: BuitenlandTaal, s: BuitenlandStad): Link[] {
  return BUITENLAND_STEDEN[taal].filter((x) => x.slug !== s.slug).map((x) => ({ href: buitenlandPad(taal, x.slug), label: x.naam }));
}

/** De tekst bovenaan, in leesvolgorde (voor de gelijkenistest). */
export function buitenlandTekst(taal: BuitenlandTaal, s: BuitenlandStad): string {
  const p = buitenlandPagina(taal, s);
  return [
    p.titel,
    p.intro,
    p.lokaal.kop,
    p.lokaal.tekst,
    p.klussenKop,
    p.klussenLeeg,
    p.manierenKop,
    ...p.manieren.flatMap((m) => [m.kop, m.tekst]),
    p.nodigKop,
    ...p.nodig,
    p.tipsKop,
    ...p.tips,
    ...p.faq.flatMap((f) => [f.q, f.a]),
  ].join(" ");
}

const OG_LOCALE: Record<BuitenlandTaal, string> = { de: "de_DE", en: "en_GB" };

export function buitenlandMetadata(taal: BuitenlandTaal, s: BuitenlandStad): Metadata {
  const basis = SITE.url;
  const title = seoTitel(taal === "de" ? `Arbeiten in ${s.naam}: Jobs und Schichten` : `Jobs in ${s.naam} for English speakers`);
  const description = seoBeschrijving(
    taal === "de"
      ? `Arbeiten in ${s.naam}, auch wenn du in Deutschland wohnst: kurze Schichten in Gastronomie, Logistik und Reinigung. Die App gibt es auf Deutsch, kostenlos.`
      : `Jobs in ${s.naam} for English speakers: short shifts in hospitality, logistics and cleaning. The app works in English and is free for workers.`,
  );
  const pad = buitenlandPad(taal, s.slug);
  const c = canonical(pad, { title, description });
  // dezelfde stad in de andere taal (Maastricht, Nijmegen, Enschede, Groningen staan in beide lijsten)
  const ander: BuitenlandTaal = taal === "de" ? "en" : "de";
  const languages: Record<string, string> = { [taal]: `${basis}${pad}` };
  if (buitenlandStad(ander, s.slug)) languages[ander] = `${basis}${buitenlandPad(ander, s.slug)}`;
  return {
    title: { absolute: title },
    description,
    ...c,
    alternates: { canonical: pad, ...(Object.keys(languages).length > 1 ? { languages } : {}) },
    openGraph: { ...c.openGraph, locale: OG_LOCALE[taal] },
  };
}

/** Alle adressen, voor de sitemap en de rondgang. */
export function buitenlandPaden(): string[] {
  return (["de", "en"] as const).flatMap((t) => BUITENLAND_STEDEN[t].map((s) => buitenlandPad(t, s.slug)));
}
