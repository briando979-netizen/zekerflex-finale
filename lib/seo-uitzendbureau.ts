// ---------------------------------------------------------------------------
// "Uitzendbureau <stad>" en "<branche> uitzendbureau" (28 dec 2026, eigenaar: "maak ZekerFlex nog beter zichtbaar, op elke
// zoekterm, ook zoals uitzendbureaus"). Search Console (28 dagen tot 23 dec): 128 zoekwoorden met "uitzend" samen 4.466
// vertoningen, allemaal rond plek 40 tot 50, zonder eigen pagina: "uitzendbureau winschoten" (204), "uitzendbureau
// stadskanaal" (200), "horeca uitzendbureau amsterdam" (144), "horeca uitzendbureau rotterdam" (132), "botlek uitzendbureau"
// (125), "logistiek uitzendbureau eindhoven" (101), "uitzendbureau productie sector" (88), "uitzendbureau tilburg" (74).
//
// Eerlijk, zoals de rest van de site (tests/uitzend-openbaar-eerlijk.test.ts, tests/seo-tekst.test.ts):
// - ZekerFlex is zelf geen uitzendbureau (lib/uitzend/model.ts). Wie "uitzendbureau <stad>" zoekt, krijgt dat meteen te
//   horen: uitzendklussen komen van aangesloten uitzendbureaus, dat bureau is de werkgever; freelance kan met een KVK;
// - de platformkosten komen uit lib/pricing/tiers.ts (via FEE), de betaaltermijn uit lib/claims/policy.ts; de uitzendopslag is
//   niet openbaar en we noemen geen prijzen van andere partijen;
// - geen belofte over snelheid, aantallen of werk; welke bureaus er in een stad meedoen, wisselt en noemen we niet.
//
// De stadspagina's verschillen echt van elkaar (tests/seo-uitzendbureau.test.ts meet het zoals tests/seo-stad-gelijkenis):
// de CBS-cijfers van die stad, de eigen regel uit lib/seo-cities.ts, de branches die daar gevraagd worden en de buren.
// Puur (geen JSX, geen database): app/(marketing)/uitzendbureau/[slug]/page.tsx tekent het.
// ---------------------------------------------------------------------------

import type { Metadata } from "next";
import { CITIES, type City } from "@/lib/seo-cities";
import { SECTORS, inhurenKop, personeelNaam, rollenKort, werkKop, type Sector } from "@/lib/seo-sectors";
import { klusUrl } from "@/lib/klusconcept/concept";
import { WERKER_FACTUUR_DAGEN } from "@/lib/claims/policy";
import { FEE, VERGELIJK_PAD } from "@/lib/seo-sector-hub";
import { canonical } from "@/lib/seo";
import { seoBeschrijving, seoTitel } from "@/lib/seo-tekst";
import { aantalVraag, burenVraag, buurLabel, cijferBlok, dichtbij, opsomming, wervenVraag, type CijferBlok, type Link, type Vraag } from "@/lib/seo-stad";
import { cijferTekst } from "@/lib/seo-stad-pagina";

export const UITZEND_PAD = "/uitzendbureau";
export const uitzendPad = (slug: string): string => `${UITZEND_PAD}/${slug}`;
/** Het overzicht in de broodkruimel: /uitzendbureau zelf stuurt door naar deze uitleg (next.config.mjs). */
export const UITZEND_UITLEG = { href: "/starten-als-uitzendkracht", label: "Starten als uitzendkracht" } as const;
const PARTNER = "/uitzendpartner";

const geenNull = <T>(x: T | null): x is T => x !== null;

// ---- twee manieren van werken, naast elkaar ---------------------------------

/** Uitzendklus tegenover freelance klus: wat een werker moet weten voordat hij kiest. Geen bedragen van anderen. */
export const TWEE_MANIEREN = {
  kolommen: ["", "Uitzendklus", "Freelance klus"],
  rijen: [
    ["Wie is je werkgever?", "Het uitzendbureau van die klus. Daar teken je je contract.", "Niemand: je werkt als zzp'er voor jezelf."],
    ["Heb je een KVK nodig?", "Nee.", "Ja, een Nederlands KVK-nummer of een EU-btw-nummer."],
    ["Hoe krijg je je geld?", "Loon van het uitzendbureau, met een loonstrook, op de momenten uit je contract.", `ZekerFlex maakt je factuur; de opdrachtgever betaalt binnen ${WERKER_FACTUUR_DAGEN} dagen.`],
    ["Vakantiegeld en pensioen", "Bouw je op volgens de cao van het bureau.", "Regel je zelf."],
    ["Wie kiest je diensten?", "Jij: je reageert alleen op de klussen die je wilt.", "Jij: je reageert alleen op de klussen die je wilt."],
  ] as [string, string, string][],
  noot: "Bij elke klus in de app staat of het een uitzendklus of een freelance klus is, en bij een uitzendklus welk bureau je werkgever wordt.",
};

// ---- de branches met een eigen pagina ---------------------------------------

export interface UitzendBranche {
  /** /uitzendbureau/<slug>; botst niet met een stad (test) */
  slug: string;
  /** sleutel uit lib/seo-sectors.ts */
  sector: string;
  /** "horeca", "logistiek": midden in een zin */
  kort: string;
  /** de kop op de pagina (h1) */
  kop: string;
  /** de zoektitel zonder merk */
  titel: string;
  beschrijving: string;
  zoekwoorden: string[];
  intro: string;
  /** wat uitzendwerk in deze branche inhoudt, voor werkers */
  werk: string;
  /** wat een bedrijf in deze branche kan doen in plaats van (of naast) een uitzendbureau */
  bedrijf: string;
  vragen: Vraag[];
}

export const UITZEND_BRANCHES: readonly UitzendBranche[] = [
  {
    slug: "horeca",
    sector: "horeca",
    kort: "horeca",
    kop: "Horeca uitzendbureau? Kies zelf je diensten",
    titel: "Horeca uitzendbureau? Zo vind je horecawerk",
    beschrijving:
      "Zoek je een horeca uitzendbureau? Op ZekerFlex vind je horecadiensten van aangesloten uitzendbureaus en freelance klussen. Horecapersoneel nodig? Plaats zelf een klus.",
    zoekwoorden: ["horeca uitzendbureau", "uitzendbureau horeca", "horeca uitzendwerk", "uitzendbureau horeca personeel", "horeca uitzendkracht"],
    intro:
      "Bediening, bar, keuken of afwas: in de horeca is het werk vaak 's avonds en in het weekend, en de drukte wisselt per week. ZekerFlex is zelf geen uitzendbureau. Je vindt hier horecadiensten van aangesloten uitzendbureaus (zonder KVK) en freelance klussen (met KVK), en je kiest zelf welke je doet.",
    werk:
      "Een horecadienst is meestal een avond of een weekenddag: bedienen op een terras, tappen achter de bar, meehelpen in de keuken of de afwas bijhouden. Bij een uitzendklus is het uitzendbureau je werkgever en krijg je loon met een loonstrook. Bij een freelance klus werk je voor jezelf en stuur je via de app je factuur.",
    bedrijf:
      "Een drukke avond, een zieke kok of een feest met honderd gasten: je plaatst zelf een klus met de datum, de tijden en het uurtarief, en kiest uit wie er reageert. Wil je liever uitzendkrachten, dan regelt een aangesloten uitzendbureau het contract en de verloning.",
    vragen: [
      {
        q: "Wat doe je als uitzendkracht in de horeca?",
        a: "Dat staat bij elke klus: bedienen, tappen, koken, afwassen, runnen tussen keuken en zaal, of helpen bij een evenement. Veel diensten zijn 's avonds en in het weekend. Je reageert alleen op de klussen die bij je passen.",
      },
      {
        q: "Heb ik ervaring nodig voor horecawerk?",
        a: "Niet voor elke klus. Afwassen of runnen kan vaak zonder ervaring; voor koken of de bar vraagt de opdrachtgever meestal ervaring. Wat er gevraagd wordt, lees je in de beschrijving van de klus voordat je reageert.",
      },
      {
        q: "Mag ik achter de bar als ik geen 18 ben?",
        a: "Alcohol schenken en verkopen mag pas vanaf 18 jaar. Ben je jonger, dan zie je alleen klussen die bij je leeftijd passen. Lees op de pagina Nog geen 18 wat je wel mag.",
      },
    ],
  },
  {
    slug: "logistiek",
    sector: "logistiek",
    kort: "logistiek",
    kop: "Logistiek uitzendbureau? Kies zelf je diensten",
    titel: "Logistiek uitzendbureau? Zo vind je magazijnwerk",
    beschrijving:
      "Zoek je een logistiek uitzendbureau? Op ZekerFlex vind je magazijnwerk van aangesloten uitzendbureaus en freelance klussen: orderpicken, inpakken, laden en lossen.",
    zoekwoorden: ["logistiek uitzendbureau", "uitzendbureau logistiek", "uitzendbureau magazijn", "magazijn uitzendwerk", "orderpicker uitzendbureau"],
    intro:
      "Orderpicken, inpakken, laden en lossen of de heftruck: in een magazijn of distributiecentrum wisselt het werk met de orders. ZekerFlex is zelf geen uitzendbureau. Je vindt hier magazijnklussen van aangesloten uitzendbureaus (zonder KVK) en freelance klussen (met KVK), en je kiest zelf welke je doet.",
    werk:
      "Magazijnwerk gaat vaak in ploegen: vroeg, laat of in de nacht. Je pakt orders met een handscanner, laadt vrachtwagens, pakt pakketten in of rijdt met een heftruck als je een certificaat hebt. Werkschoenen met een stalen neus zijn bijna altijd verplicht; dat staat bij de klus.",
    bedrijf:
      "Een grote order, een piek voor de feestdagen of uitval in een ploeg: je plaatst zelf een klus met de ploegtijden en het uurtarief, en kiest uit wie er reageert. Wil je liever uitzendkrachten, dan regelt een aangesloten uitzendbureau het contract en de verloning.",
    vragen: [
      {
        q: "Wat doet een orderpicker?",
        a: "Een orderpicker haalt de producten van een bestelling uit de stellingen en zet ze klaar voor verzending, meestal met een handscanner die zegt wat waar ligt. Het is lichamelijk werk: veel lopen, tillen en bukken.",
      },
      {
        q: "Heb ik een heftruckcertificaat nodig?",
        a: "Alleen voor klussen waarin je met een heftruck of reachtruck rijdt; dat staat dan bij de klus. Voor orderpicken, inpakken en laden en lossen heb je het meestal niet nodig.",
      },
      {
        q: "Werk ik in ploegen?",
        a: "Vaak wel: veel distributiecentra werken met een vroege, een late en soms een nachtploeg. Je ziet de tijden bij elke klus en reageert alleen op de ploegen die je uitkomen.",
      },
    ],
  },
  {
    slug: "productie",
    sector: "productie",
    kort: "productie",
    kop: "Uitzendbureau voor productiewerk? Kies zelf je diensten",
    titel: "Uitzendbureau productie? Zo vind je productiewerk",
    beschrijving:
      "Zoek je een uitzendbureau in de productie? Op ZekerFlex vind je productiewerk van aangesloten uitzendbureaus en freelance klussen: inpakken, de productielijn en machinebediening.",
    zoekwoorden: ["uitzendbureau productie", "productie uitzendbureau", "uitzendbureau productie sector", "productiewerk uitzendbureau", "productiemedewerker uitzendwerk"],
    intro:
      "Aan de lopende band, bij het inpakken of naast een machine: in de productie gaat het werk vaak door in ploegen, en een fabriek heeft extra mensen nodig als de orders pieken. ZekerFlex is zelf geen uitzendbureau. Je vindt hier productieklussen van aangesloten uitzendbureaus (zonder KVK) en freelance klussen (met KVK).",
    werk:
      "Als productiemedewerker sta je aan een productielijn, pak je producten in, controleer je de kwaliteit of bedien je een machine. In de voedingsindustrie gelden strenge regels voor hygiëne: werkkleding, haarnet en soms geen sieraden. Wat er nodig is, staat bij de klus.",
    bedrijf:
      "Een piek in de orders of een ploeg die niet vol is: je plaatst zelf een klus met de ploegtijden, de werkkleding en het uurtarief, en kiest uit wie er reageert. Wil je liever uitzendkrachten, dan regelt een aangesloten uitzendbureau het contract en de verloning.",
    vragen: [
      {
        q: "Wat doet een productiemedewerker?",
        a: "Werken aan een productielijn: producten maken, inpakken, sorteren of controleren, en soms een machine bedienen of bijvullen. Het werk is vaak in ploegen en gaat in een vast tempo.",
      },
      {
        q: "Heb ik een diploma nodig voor productiewerk?",
        a: "Voor de meeste klussen niet: je krijgt uitleg op de werkvloer. Voor het bedienen van bepaalde machines of voor werk met voedsel kan de opdrachtgever een certificaat of ervaring vragen; dat staat bij de klus.",
      },
      {
        q: "Werk ik in een fabriek met voedsel?",
        a: "Dat kan. In de voedingsindustrie draag je werkkleding en een haarnet en volg je de regels voor hygiëne van dat bedrijf. Bij elke klus zie je wat voor bedrijf het is.",
      },
    ],
  },
  {
    slug: "schoonmaak",
    sector: "schoonmaak",
    kort: "schoonmaak",
    kop: "Schoonmaak uitzendbureau? Kies zelf je diensten",
    titel: "Schoonmaak uitzendbureau? Zo vind je schoonmaakwerk",
    beschrijving:
      "Zoek je een uitzendbureau voor schoonmaakwerk? Op ZekerFlex vind je schoonmaakklussen van aangesloten uitzendbureaus en freelance klussen bij bedrijven, kantoren en hotels.",
    zoekwoorden: ["schoonmaak uitzendbureau", "uitzendbureau schoonmaak", "schoonmaakwerk uitzendbureau", "schoonmaken bij bedrijven", "schoonmaakwerk"],
    intro:
      "Kantoren voor of na werktijd, hotelkamers tussen twee gasten, een zaal na een evenement: schoonmaakwerk is er op vaste tijden en bij pieken. ZekerFlex is zelf geen uitzendbureau. Je vindt hier schoonmaakklussen van aangesloten uitzendbureaus (zonder KVK) en freelance klussen (met KVK).",
    werk:
      "Schoonmaken bij bedrijven gebeurt vaak vroeg in de ochtend of in de avond, als er niemand werkt: bureaus, toiletten, keukens en vloeren. In een hotel maak je kamers op tussen het uitchecken en inchecken. Bij een evenement ruim je op na afloop. De tijden en het adres staan bij de klus.",
    bedrijf:
      "Een vaste schoonmaker ziek, een verbouwing of een evenement: je plaatst zelf een klus met de tijden, het adres en het uurtarief, en kiest uit wie er reageert. Wil je liever uitzendkrachten, dan regelt een aangesloten uitzendbureau het contract en de verloning.",
    vragen: [
      {
        q: "Hoe laat is schoonmaakwerk bij bedrijven?",
        a: "Meestal buiten kantoortijd: vroeg in de ochtend of in de avond. In een hotel en bij evenementen is het overdag of na afloop. De tijden staan bij elke klus.",
      },
      {
        q: "Neem ik zelf schoonmaakmiddelen mee?",
        a: "Meestal niet: de opdrachtgever zorgt voor de middelen en de machines. Moet je iets meenemen, dan staat dat in de beschrijving van de klus.",
      },
      {
        q: "Kan ik schoonmaakwerk naast school of studie doen?",
        a: "Ja, omdat veel schoonmaakwerk vroeg of 's avonds is. Je kiest zelf op welke klussen je reageert, dus je plant het rond je lessen.",
      },
    ],
  },
];

export const uitzendBrancheBySlug = (slug: string): UitzendBranche | undefined => UITZEND_BRANCHES.find((b) => b.slug === slug);
const sectorVan = (key: string): Sector | undefined => SECTORS.find((s) => s.key === key);

// ---- welke branches er in een stad gevraagd worden -------------------------

/** De vrije woorden uit lib/seo-cities.ts ("haven en logistiek", "hotels", "voedselproductie") als sectorsleutels. */
const WOORD_NAAR_SECTOR: [RegExp, string][] = [
  [/horeca|hotel/i, "horeca"],
  [/logistiek|distributie|haven/i, "logistiek"],
  [/schoonmaak/i, "schoonmaak"],
  [/evenement/i, "evenementen"],
  [/retail|winkel/i, "retail"],
  [/productie|techniek/i, "productie"],
  [/zorg/i, "zorg"],
];

/** De branches van een stad, in de volgorde van lib/seo-cities.ts, zonder dubbele; hooguit vier. */
export function brancheVanStad(c: City): Sector[] {
  const sleutels: string[] = [];
  for (const woord of c.sectors) {
    for (const [re, key] of WOORD_NAAR_SECTOR) if (re.test(woord) && !sleutels.includes(key)) sleutels.push(key);
  }
  return sleutels.map(sectorVan).filter((s): s is Sector => s !== undefined).slice(0, 4);
}

// ---- de stadspagina ---------------------------------------------------------

export interface UitzendKant {
  kop: string;
  punten: string[];
  links: Link[];
}

export interface UitzendBrancheKaart {
  kop: string;
  tekst: string;
  links: Link[];
}

export interface UitzendStadPagina {
  eyebrow: string;
  titel: string;
  intro: string;
  knoppen: [Link, Link];
  cijfers: CijferBlok | null;
  stad: { kop: string; tekst: string };
  branchesKop: string;
  branches: UitzendBrancheKaart[];
  werker: UitzendKant;
  bedrijf: UitzendKant;
  bureau: { kop: string; tekst: string; link: Link };
  klussenKop: string;
  klussenLeeg: string;
  faqKop: string;
  faq: Vraag[];
  rijen: { kop: string; links: Link[] }[];
  cta: { title: string; body: string; primaryHref: string; primaryLabel: string; secondaryHref: string; secondaryLabel: string };
}

export function uitzendStadPagina(c: City): UitzendStadPagina {
  const branches = brancheVanStad(c);
  const buren = dichtbij(c, 3);
  const burenTekst = opsomming(buren.map(buurLabel));
  const brancheNamen = opsomming(branches.map((s) => s.label.toLowerCase()));
  const faq: Vraag[] = [
    {
      q: `Is ZekerFlex een uitzendbureau in ${c.name}?`,
      a: `Nee. ZekerFlex is zelf geen uitzendbureau, maar een app met klussen in ${c.name} en omgeving. Bij een uitzendklus teken je je contract bij het uitzendbureau van die klus: dat bureau is je werkgever en betaalt je loon. Met een KVK-nummer kun je ook freelance klussen doen.`,
    },
    {
      q: `Kan ik in ${c.name} werken zonder KVK?`,
      a: `Ja, als uitzendkracht via een aangesloten uitzendbureau. Je hebt dan een BSN nodig, en het bureau regelt je contract, je loon en je loonstrook.`,
    },
    aantalVraag(c, "algemeen"),
    burenVraag(c, "werker"),
    {
      q: `Welke uitzendbureaus zitten er in ${c.name}?`,
      a: `Dat wisselt, en een lijst houden we niet bij. In de app zie je bij elke uitzendklus welk bureau de werkgever is, of de klus nu in ${c.name} is of in ${buren[0] ? buren[0].city.name : "de buurt"}. Ben je zelf een uitzendbureau in ${c.name}, dan kun je je uitzendklussen ook op ZekerFlex zetten.`,
    },
    wervenVraag(c),
    {
      q: `Wat kost personeel in ${c.name} via ZekerFlex?`,
      a: `Plaats je zelf een klus voor een freelancer, dan betaal je het uurtarief dat je zelf kiest plus ${FEE} per gewerkt uur aan ZekerFlex, zonder abonnement. Voor uitzendkrachten via een aangesloten uitzendbureau vraag je dat bureau om een offerte.`,
    },
  ].filter(geenNull);

  return {
    eyebrow: `Uitzendwerk ${c.name}`,
    titel: `Uitzendbureau in ${c.name}? Kies zelf waar je werkt`,
    intro: `Zoek je werk via een uitzendbureau in ${c.name}? Op ZekerFlex vind je klussen in ${c.name} en omgeving: zonder KVK als uitzendkracht bij een aangesloten uitzendbureau, of freelance met een KVK. Heb je personeel nodig? Dan plaats je zelf een klus.`,
    knoppen: [
      { href: "/register?type=freelancer", label: "Gratis aanmelden voor werk" },
      { href: klusUrl({ city: c.name }), label: `Personeel nodig in ${c.name}` },
    ],
    cijfers: cijferBlok(c, "algemeen", "werker", `Werk in ${c.name} in cijfers`),
    stad: { kop: `Werken in ${c.name} en omgeving`, tekst: `${c.local} Het dichtst bij liggen ${burenTekst}.` },
    branchesKop: branches.length ? `Uitzendwerk in ${c.name} per branche` : `Uitzendwerk in ${c.name}`,
    branches: branches.map((s) => ({
      kop: `${s.label}: uitzendwerk in ${c.name}`,
      tekst: `${rollenKort(s).charAt(0).toUpperCase()}${rollenKort(s).slice(1)}. Zoek je werk, of heb je ${personeelNaam(s)} nodig in ${c.name}?`,
      links: [
        { href: `/${s.workerSlug}/${c.slug}`, label: `${werkKop(s)} in ${c.name}` },
        { href: `/${s.slug}/${c.slug}`, label: `${inhurenKop(s)} in ${c.name}` },
      ],
    })),
    werker: {
      kop: `Je zoekt werk in ${c.name}`,
      punten: [
        "Aanmelden is gratis. Je maakt je profiel af en checkt je ID in de app.",
        `Je ziet klussen in ${c.name}${branches.length ? `, vooral in ${brancheNamen}` : ""}, met de tijden, het uurtarief en hoe lang je reist.`,
        "Zonder KVK reageer je op uitzendklussen: het uitzendbureau van de klus wordt je werkgever. Met een KVK kan ook freelance.",
      ],
      links: [
        { href: "/register?type=freelancer", label: "Gratis aanmelden" },
        { href: `/freelance-werk/${c.slug}`, label: `Alle klussen in ${c.name}` },
        { href: UITZEND_UITLEG.href, label: "Zo start je als uitzendkracht" },
        { href: "/nog-geen-18", label: "Nog geen 18?" },
      ],
    },
    bedrijf: {
      kop: `Je zoekt personeel in ${c.name}`,
      punten: [
        "Je plaatst zelf een klus met de datum, de tijden, het adres en het uurtarief.",
        `Flexwerkers binnen reisafstand van ${c.name} zien hem en reageren; jij kiest wie er komt.`,
        `Je betaalt het uurtarief plus ${FEE} per gewerkt uur, zonder abonnement. Liever uitzendkrachten? Die krijg je via een aangesloten uitzendbureau.`,
      ],
      links: [
        { href: klusUrl({ city: c.name }), label: "Klus plaatsen" },
        { href: `/personeel-inhuren/${c.slug}`, label: `Personeel inhuren in ${c.name}` },
        { href: VERGELIJK_PAD, label: "Platform, uitzendbureau of zelf werven?" },
      ],
    },
    bureau: {
      kop: `Ben je zelf een uitzendbureau in ${c.name}?`,
      tekst: `Werk samen met ZekerFlex: zet je uitzendklussen in de app, dan zien flexwerkers in ${c.name} en omgeving ze en reageren ze. Jij blijft de werkgever en regelt het contract en de verloning; ZekerFlex rekent alleen een platformvergoeding per gewerkt uur.`,
      link: { href: PARTNER, label: "Uitzendpartner worden" },
    },
    klussenKop: `Open klussen in en rond ${c.name}`,
    klussenLeeg: `Er staan nu geen open klussen in en rond ${c.name}. Meld je gratis aan: de app laat het je weten als er een klus bij jou in de buurt komt.`,
    faqKop: `Vragen over uitzendwerk in ${c.name}`,
    faq,
    rijen: [
      {
        kop: `Uitzendbureau dichtbij ${c.name}`,
        links: [...dichtbij(c, 6).map((b) => ({ href: uitzendPad(b.city.slug), label: buurLabel(b) })), { href: UITZEND_UITLEG.href, label: UITZEND_UITLEG.label }],
      },
      {
        kop: "Uitzendbureau per branche",
        links: UITZEND_BRANCHES.map((b) => ({ href: uitzendPad(b.slug), label: `${b.kort.charAt(0).toUpperCase()}${b.kort.slice(1)} uitzendbureau` })),
      },
    ],
    cta: {
      title: `Aan de slag in ${c.name}?`,
      body: "Maak gratis je account, check je ID en kies je eerste klus. Personeel nodig? Plaats je klus in een paar minuten.",
      primaryHref: "/register?type=freelancer",
      primaryLabel: "Gratis aanmelden",
      secondaryHref: klusUrl({ city: c.name }),
      secondaryLabel: "Klus plaatsen",
    },
  };
}

/** De zichtbare tekst van een stadspagina, in de volgorde van de pagina, voor de meting van gelijkenis (test). */
export function uitzendStadTekst(p: UitzendStadPagina): string {
  const delen: string[] = [p.eyebrow, p.titel, p.intro, ...p.knoppen.map((k) => k.label)];
  if (p.cijfers) delen.push(...cijferTekst(p.cijfers));
  delen.push(p.stad.kop, p.stad.tekst, p.branchesKop);
  for (const b of p.branches) delen.push(b.kop, b.tekst, ...b.links.map((l) => l.label));
  for (const k of [p.werker, p.bedrijf]) delen.push(k.kop, ...k.punten, ...k.links.map((l) => l.label));
  delen.push(p.bureau.kop, p.bureau.tekst, p.bureau.link.label, p.klussenKop, p.faqKop);
  for (const f of p.faq) delen.push(f.q, f.a);
  for (const r of p.rijen) delen.push(r.kop, ...r.links.map((l) => l.label));
  delen.push(p.cta.title, p.cta.body);
  return delen.join("\n");
}

// ---- metadata ---------------------------------------------------------------

export function uitzendStadMetadata(c: City): Metadata {
  const title = `Uitzendbureau in ${c.name}? Zo vind je uitzendwerk`;
  const description = `Zoek je een uitzendbureau in ${c.name}? Op ZekerFlex vind je uitzendklussen van aangesloten bureaus en freelance klussen. Personeel nodig? Plaats zelf een klus.`;
  return {
    title: { absolute: seoTitel(title) },
    description: seoBeschrijving(description),
    keywords: [`uitzendbureau ${c.name}`, `uitzendwerk ${c.name}`, `uitzendbureau ${c.name} vacatures`, `werk ${c.name} zonder kvk`, `uitzendkracht ${c.name}`],
    ...canonical(uitzendPad(c.slug), { title, description }),
  };
}

export function uitzendBrancheMetadata(b: UitzendBranche): Metadata {
  return {
    title: { absolute: seoTitel(b.titel) },
    description: seoBeschrijving(b.beschrijving),
    keywords: b.zoekwoorden,
    ...canonical(uitzendPad(b.slug), { title: b.titel, description: b.beschrijving }),
  };
}

// ---- de branchepagina -------------------------------------------------------

export interface UitzendBranchePagina {
  b: UitzendBranche;
  sector: Sector | undefined;
  faq: Vraag[];
  /** de steden waar deze branche op de stadspagina staat eerst, dan de rest */
  steden: Link[];
  werkSteden: Link[];
}

export function uitzendBranchePagina(b: UitzendBranche): UitzendBranchePagina {
  const sector = sectorVan(b.sector);
  const eerst = CITIES.filter((c) => brancheVanStad(c).some((s) => s.key === b.sector));
  const rest = CITIES.filter((c) => !eerst.includes(c));
  const faq: Vraag[] = [
    ...b.vragen,
    {
      q: `Is ZekerFlex een ${b.kort} uitzendbureau?`,
      a: "Nee. ZekerFlex is zelf geen uitzendbureau, maar een app met uitzendklussen en freelance klussen. Bij een uitzendklus teken je je contract bij het uitzendbureau van die klus: dat bureau is je werkgever en betaalt je loon, met vakantiegeld en pensioen volgens zijn cao.",
    },
    {
      q: "Wat kost het een bedrijf?",
      a: `Plaats je zelf een klus voor een freelancer, dan betaal je het uurtarief dat je zelf kiest plus ${FEE} per gewerkt uur aan ZekerFlex, zonder abonnement. Voor uitzendkrachten via een aangesloten uitzendbureau vraag je dat bureau om een offerte.`,
    },
  ];
  return {
    b,
    sector,
    faq,
    steden: [...eerst, ...rest].map((c) => ({ href: uitzendPad(c.slug), label: `${b.kort.charAt(0).toUpperCase()}${b.kort.slice(1)} ${c.name}` })),
    werkSteden: sector ? CITIES.map((c) => ({ href: `/${sector.workerSlug}/${c.slug}`, label: `${werkKop(sector)} in ${c.name}` })) : [],
  };
}

/** Alle adressen van deze familie, voor de sitemap. */
export function uitzendPaden(): string[] {
  return [...CITIES.map((c) => uitzendPad(c.slug)), ...UITZEND_BRANCHES.map((b) => uitzendPad(b.slug))];
}
