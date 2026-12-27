// ---------------------------------------------------------------------------
// De tekst van het overzicht voor bedrijven per branche (/horeca-personeel-inhuren, /schoonmaak-personeel-inhuren, …),
// als gewone gegevens (30 nov 2026). components/marketing/SectorLanding.tsx (SectorHub) tekent ze; tests/seo-sector-hub.test.ts
// leest dezelfde gegevens (vitest leest geen JSX).
//
// Aanleiding: het overzicht was ±1000 woorden, vooral een lijst steden; wie zoekt op "horeca personeel inhuren" of "zzp'er
// inhuren horeca" vond geen uitleg per functie, geen rekenvoorbeeld en geen vergelijking met een uitzendbureau.
//
// Eerlijk, zoals de rest van de site:
// - de platformkosten komen uit lib/pricing/tiers.ts en het richttarief uit de catalogus (lib/shifts/catalogus.ts): typ hier
//   nooit een bedrag over (tests/seo-sector-hub.test.ts bewaakt dat);
// - de uitzendopslag is niet openbaar: hier staat geen percentage of bedrag voor uitzenden, alleen de verwijzing naar een
//   offerte van het bureau, en niets over de prijzen van andere partijen;
// - ZekerFlex is zelf geen uitzendbureau en geen werkgever (lib/uitzend/model.ts): uitzendkrachten komen via een aangesloten
//   uitzendbureau, dat dan de werkgever is (tests/uitzend-openbaar-eerlijk.test.ts);
// - geen belofte over snelheid, aantallen, klanten of resultaat (tests/seo-tekst.test.ts), en alleen wat de app nu doet.
// Puur: geen JSX, geen database.
// ---------------------------------------------------------------------------

import { BASE_FEE_PER_HOUR_CENTS, VOLUME_TIERS, monthlyPlatformFeeCents, tierRateCents } from "@/lib/pricing/tiers";
import { euro } from "@/lib/kennis/tarieven-overzicht";
import { SHIFT_TEMPLATES } from "@/lib/shifts/catalogus";
import { ANNULEER_TERMIJNEN, STANDAARD_ANNULEER_UREN, annuleerTermijnLabel } from "@/lib/shifts/annuleertermijn";
import { INVOICE_DUE_DAYS, WERKER_FACTUUR_DAGEN } from "@/lib/claims/policy";
import { personeelNaam, type Sector } from "@/lib/seo-sectors";
import { STUDENT_BEDRIJF, type Vraag } from "@/lib/seo-stad-pagina";

/** De platformkosten per gewerkt uur, zoals ze op de site staan (lib/pricing/tiers.ts is de enige bron). */
export const FEE = euro(BASE_FEE_PER_HOUR_CENTS);

/** Wat een bedrijf betaalt, in één zin: de intro bovenaan de pagina. */
export const HUB_PRIJS = `Je betaalt het uurtarief van de kracht plus ${FEE} per gewerkt uur, zonder uitzendmarge en zonder abonnement.`;

/**
 * Dezelfde zin als op /klus-plaatsen (de vlag eerste-maand-gratis, standaard aan; ook de video's op de site zeggen het).
 * Staat de vlag uit, pas dan deze ene zin aan.
 */
export const GRATIS_MAAND_ZIN = "Je eerste maand betaal je geen platformkosten, vanaf je eerste dienst.";

/** Het uitgebreide antwoord op "platform, uitzendbureau of zelf werven" (lib/seo-vragen.ts). */
export const VERGELIJK_PAD = "/vragen/platform-uitzendbureau-of-zelf-werven";

const duizend = (n: number): string => String(n).replace(/\B(?=(\d{3})+$)/g, ".");

// ---- de koppen en inleidingen ---------------------------------------------------

export interface HubKop {
  eyebrow: string;
  titel: string;
  intro: string;
}

export function hubKoppen(s: Sector) {
  const personeel = personeelNaam(s);
  return {
    rollen: {
      eyebrow: "Functies",
      titel: s.rollenKop ?? `Welke ${personeel} kun je inhuren?`,
      intro: `Zzp'ers en flexkrachten inhuren voor de ${s.label.toLowerCase()}: per functie lees je wat de kracht doet, wat je in de klus zet en wanneer je hem meestal nodig hebt. Het uurtarief kies je zelf.`,
    },
    stappen: {
      eyebrow: "In vier stappen",
      titel: "Zo werkt het",
      intro: `Van een gat in je planning tot een factuur. Heb je ${s.peak} op komst? Plaats je klus dan zo vroeg als je kunt.`,
    },
    kosten: {
      eyebrow: "Kosten",
      titel: "Wat kost het?",
      intro: `Je betaalt twee dingen: het uurtarief van de kracht, dat jij kiest, en ${FEE} platformkosten per gewerkt uur aan ZekerFlex. Geen abonnement, geen inschrijfgeld en geen plaatsingskosten. Alle bedragen zijn exclusief btw.`,
    },
    vergelijking: {
      eyebrow: "Vergelijken",
      titel: "ZekerFlex, uitzendbureau of zelf werven?",
      intro: "Alle drie kunnen de goede keuze zijn. Dit zijn de verschillen die het meest uitmaken. Prijzen van uitzendbureaus noemen we niet: die verschillen per bureau en staan in hun offerte.",
    },
    waarom: {
      eyebrow: "Waarom ZekerFlex",
      titel: `Waarom ${personeel} inhuren via ZekerFlex?`,
      intro: "Dit werkt vandaag in de app. Meer beloven we niet.",
    },
  } satisfies Record<string, HubKop>;
}

// ---- zo werkt het ---------------------------------------------------------------

export interface HubStap {
  titel: string;
  tekst: string;
}

export function hubStappen(): HubStap[] {
  return [
    {
      titel: "Plaats je klus",
      tekst:
        "Kies de functie, de datum en de tijden, het adres en het uurtarief dat jij wilt betalen. Je bepaalt ook tot hoeveel uur vóór aanvang afzeggen kosteloos is. Een klus plaatsen en een account maken zijn gratis; op de pagina Klus plaatsen kan het zelfs zonder account.",
    },
    {
      titel: "Werkers in de buurt reageren",
      tekst:
        "Werkers binnen reisafstand van je locatie zien je klus in de app en reageren. Een werker kan pas reageren nadat zijn identiteitsbewijs is gecontroleerd. Bij elke reactie zie je wie het is, wat die eerder deed en wat anderen van hem vonden.",
    },
    {
      titel: "Jij kiest wie je inroostert",
      tekst:
        "Je neemt de reactie aan van wie jij wilt. Krachten die bevallen zet je bij je favorieten of in een vaste groep, en een volgende klus kun je alleen voor die groep zetten. Zo bouw je stap voor stap je eigen ploeg.",
    },
    {
      titel: "Inchecken, uren goedkeuren, factuur",
      tekst:
        "Op de dag scant de kracht de QR-code van je vestiging om in te checken. Na afloop keur je de uren goed, en ZekerFlex maakt de facturen. Je betaalt alleen voor gewerkte, goedgekeurde uren.",
    },
  ];
}

// ---- wat kost het ---------------------------------------------------------------

export interface HubKostenRegel {
  label: string;
  bedrag: string;
  /** de eindregel van het voorbeeld */
  totaal?: boolean;
}

export interface HubKosten {
  /** "Stel: je zet 2 krachten in voor een drukke avond in de bediening, en elk van hen werkt 6 uur." */
  voorbeeld: string;
  regels: HubKostenRegel[];
  /** de uitleg onder de tabel, een alinea per regel */
  noten: string[];
}

/** Het rekenvoorbeeld van deze branche, met het richttarief uit de catalogus en de platformkosten uit de staffel. */
export function hubKosten(s: Sector): HubKosten | null {
  const v = s.voorbeeld;
  const sjabloon = v ? SHIFT_TEMPLATES.find((t) => t.key === v.sjabloon) : undefined;
  if (!v || !sjabloon) return null;
  const uurCents = sjabloon.hourlyRateCents;
  const uren = v.krachten * v.uren;
  const loonCents = uren * uurCents;
  const feeCents = monthlyPlatformFeeCents(uren);
  const totaalCents = loonCents + feeCents;
  const [, eerste] = VOLUME_TIERS;
  const laatste = VOLUME_TIERS[VOLUME_TIERS.length - 1];
  const staffel =
    eerste && laatste
      ? `Werk je veel uren, dan wordt het platformtarief lager: vanaf ${duizend(eerste.fromHours)} uur per maand ${euro(tierRateCents(eerste))} per uur, en vanaf ${duizend(laatste.fromHours)} uur ${euro(tierRateCents(laatste))}. Het voorbeeld hierboven is het basistarief.`
      : "";
  return {
    voorbeeld: `Stel: je zet ${v.krachten} krachten in voor ${v.wat}, en elk van hen werkt ${v.uren} uur.`,
    regels: [
      { label: `Uurtarief van de kracht (richttarief ${sjabloon.label.toLowerCase()})`, bedrag: euro(uurCents) },
      { label: "Platformkosten per gewerkt uur", bedrag: FEE },
      { label: "Samen per gewerkt uur", bedrag: euro(uurCents + BASE_FEE_PER_HOUR_CENTS) },
      { label: `Loon aan de krachten (${uren} uur × ${euro(uurCents)})`, bedrag: euro(loonCents) },
      { label: `Platformkosten aan ZekerFlex (${uren} uur × ${FEE})`, bedrag: euro(feeCents) },
      { label: "Totaal, exclusief btw", bedrag: euro(totaalCents), totaal: true },
    ],
    noten: [
      `Het richttarief komt uit ons tarievenoverzicht. Jij bepaalt het uurtarief van je klus zelf. ${GRATIS_MAAND_ZIN} Dan is het totaal in dit voorbeeld ${euro(loonCents)}: alleen het loon van de krachten.`,
      staffel,
      "Wil je liever uitzendkrachten dan zzp'ers? Dan werk je met een aangesloten uitzendbureau, dat je een eigen offerte geeft. Die prijs staat dus niet op deze pagina.",
    ].filter(Boolean),
  };
}

// ---- vergelijking ---------------------------------------------------------------

export interface HubVergelijking {
  kolommen: string[];
  rijen: string[][];
  noot: string;
}

/** Eerlijk en neutraal: alleen wat voor iedereen geldt, geen tarieven van anderen. Het uitgebreide verhaal staat in lib/seo-vragen.ts. */
export const VERGELIJKING: HubVergelijking = {
  kolommen: ["Verschil", "ZekerFlex (freelance)", "Uitzendbureau", "Zelf werven"],
  rijen: [
    [
      "Hoe snel?",
      "Je plaatst de klus zelf, ook voor morgen. Wanneer er iemand reageert, hangt af van wie er beschikbaar is.",
      "Het bureau zoekt voor je. Hoe lang dat duurt, verschilt per bureau en per functie.",
      "Een vacature, gesprekken en een contract: dat kost tijd voordat iemand begint.",
    ],
    [
      "Wie kiest de kracht?",
      "Jij, uit de werkers die op je klus reageren.",
      "Meestal het bureau, dat kandidaten voorstelt.",
      "Jij, na een vacature en gesprekken.",
    ],
    [
      "Kosten",
      `Het uurtarief plus ${FEE} per gewerkt uur, exclusief btw. Geen abonnement.`,
      "Het uitzendtarief uit de offerte van het bureau.",
      "Loon plus werkgeverslasten, en de tijd voor werving en inwerken.",
    ],
    [
      "Administratie",
      "Uren, goedkeuring en facturen in één omgeving. ZekerFlex maakt de facturen.",
      "Het bureau regelt het contract, het loon en de facturatie.",
      "Jij: contract, loonadministratie, verlof en ziekte.",
    ],
    [
      "Flexibiliteit",
      "Per dienst. Je betaalt alleen gewerkte uren.",
      "Volgens de afspraken met het bureau.",
      "Een contract loopt door, ook als het rustig is.",
    ],
    [
      "Wie is de werkgever?",
      "Niemand: de zzp'er werkt als ondernemer. Let op de Wet DBA.",
      "Het uitzendbureau.",
      "Jij.",
    ],
  ],
  noot: "ZekerFlex is zelf geen uitzendbureau. Wil je uitzendkrachten, dan krijg je ze via een aangesloten uitzendbureau: dat bureau is dan de werkgever en regelt het contract, het loon en het pensioen volgens zijn cao.",
};

// ---- waarom ZekerFlex -----------------------------------------------------------

/** Alleen wat de app nu doet (gecontroleerd in de code: lib/matching/apply.ts, lib/checkin/baken.ts, lib/timesheets/approve.ts, lib/marketing/werk-home.ts). */
export function hubWaarom(): [string, string][] {
  return [
    ["Werkers met een gecontroleerd ID", "Een werker kan pas op je klus reageren nadat zijn identiteitsbewijs in de app is gecontroleerd."],
    ["Inchecken met een QR-code", "Je print de QR-code van je vestiging en de kracht scant hem aan het begin van de dienst. Het inchecken staat bij de uren die je goedkeurt."],
    ["Uren en facturen in één omgeving", "Je keurt de uren goed in de app en ZekerFlex maakt de facturen. Geen losse urenlijsten en geen facturen overtypen."],
    ["Jij kiest wie je inroostert", "Je ziet bij elke reactie wie het is en wat die eerder deed. Krachten die bevallen zet je bij je favorieten, en die roostert je zo opnieuw in."],
    ["De app in 20 talen", "De werkersapp is er in 20 talen, van Nederlands en Engels tot Pools, Roemeens en Oekraïens. Zo kunnen meer mensen zich bij je klus aanmelden."],
    ["Geen abonnement", `Plaatsen is gratis en je betaalt alleen voor gewerkte uren: het uurtarief plus ${FEE} per uur. Geen werk, geen platformkosten.`],
  ];
}

// ---- veelgestelde vragen --------------------------------------------------------

/** "24 uur, 2 dagen, 3 dagen of 1 week" */
const annuleerKeuzes = (): string => {
  const labels = ANNULEER_TERMIJNEN.map((u) => annuleerTermijnLabel(u));
  return `${labels.slice(0, -1).join(", ")} of ${labels[labels.length - 1] ?? ""}`;
};

export function hubFaq(s: Sector): Vraag[] {
  const personeel = personeelNaam(s);
  const [, eerste] = VOLUME_TIERS;
  const korting = eerste ? ` Werk je veel uren, dan daalt het bedrag per uur: vanaf ${duizend(eerste.fromHours)} uur per maand ${euro(tierRateCents(eerste))}.` : "";
  return [
    {
      q: `Hoe kom ik snel aan ${personeel}?`,
      a: "Plaats een klus met de datum, de tijden, het adres en het uurtarief. Werkers binnen reisafstand van je locatie zien hem in de app en reageren, en jij kiest wie je inroostert. Hoe snel er iemand reageert, hangt af van wie er op dat moment beschikbaar is, dus plaats je klus zo vroeg als je kunt. Een vaste groep favorieten helpt: die kun je als eerste vragen.",
    },
    {
      q: "Wat kost het?",
      a: `Je betaalt het uurtarief van de kracht, dat je zelf kiest, plus ${FEE} platformkosten per gewerkt uur aan ZekerFlex, exclusief btw. Er is geen abonnement, geen inschrijfgeld en geen plaatsingskosten, en je betaalt alleen voor uren die echt zijn gewerkt en goedgekeurd. ${GRATIS_MAAND_ZIN}${korting}`,
    },
    {
      q: `Kan ik ook last minute ${personeel} inhuren?`,
      a: "Ja, je kunt een klus plaatsen voor later vandaag, morgen of volgende week; de starttijd mag alleen niet in het verleden liggen. We beloven niet dat er altijd iemand beschikbaar is: dat hangt af van het uur, de plaats en de functie. Zet in de omschrijving duidelijk wat de kracht moet doen en kies een uurtarief dat bij het werk past, dan weet een werker meteen of de dienst bij hem past.",
    },
    {
      q: "Is ZekerFlex een uitzendbureau, en wie is de werkgever?",
      a: "Nee, ZekerFlex is zelf geen uitzendbureau en geen werkgever. Bij een freelance klus werkt de kracht als zelfstandige ondernemer met een overeenkomst van opdracht: er is dan geen werkgever en je betaalt een factuur. Bij een uitzendklus is het aangesloten uitzendbureau de werkgever: dat bureau tekent het contract, betaalt het loon en regelt het pensioen volgens zijn cao.",
    },
    {
      q: "Mag ik een zzp'er inhuren, en hoe zit het met schijnzelfstandigheid?",
      a: "Ja, een zzp'er inhuren mag: de Wet DBA verbiedt dat niet. Of iemand echt als zelfstandige werkt, beoordeelt de Belastingdienst aan de hand van hoe er in de praktijk gewerkt wordt, niet aan het platform of het contract. Gezag, inbedding in je team en veel uren bij één opdrachtgever wegen mee. ZekerFlex legt de afspraken per opdracht vast en signaleert onder meer als iemand veel uren of weken achter elkaar bij jou werkt, maar dat is geen garantie. Werkt iemand onder jouw leiding in je vaste rooster, dan past een uitzendkracht via een aangesloten uitzendbureau beter. Dit is geen juridisch advies.",
    },
    {
      q: "Wat als ik een klus moet annuleren?",
      a: `Bij het plaatsen kies je tot hoeveel uur vóór aanvang afzeggen kosteloos is: ${annuleerKeuzes()}. Zonder keuze geldt ${annuleerTermijnLabel(STANDAARD_ANNULEER_UREN)}. Zeg je daarna af, nadat je iemand hebt gekozen, dan krijgt de werker 50% van de waarde van de dienst, en bij afzeggen op minder dan een dag vóór aanvang de hele dienst. Zegt de werker te laat af zonder vervanger of komt die niet opdagen, dan kun jij 50% claimen.`,
    },
    {
      // 26 dec 2026: eerder naar huis = de geplande uren (lib/timesheets/naar-huis.ts, overeenkomst artikel 7 lid 5)
      q: "Wat als ik een kracht eerder naar huis stuur?",
      a: "Is er geen werk meer, bijvoorbeeld omdat het rustig is, dan krijgt de kracht de geplande uren betaald: 100%, min de geplande pauze. Zo staat het in de overeenkomst. Je doet het met één knop bij de kracht op de pagina van de klus. Kan iemand zich niet legitimeren of mist hij een vereiste die in de klus stond, dan betaal je alleen de gewerkte uren.",
    },
    {
      q: "Wat als iemand niet bevalt of niet komt opdagen?",
      a: "Je ziet vooraf reviews en ervaring, en je kunt iemand blokkeren zodat je die nooit meer krijgt. Valt er iemand uit, dan staat je klus meteen weer open bij andere beschikbare krachten in de buurt. Zegt een werker te laat af of komt hij niet opdagen, dan staat voor jou een vergoeding van 50% van de waarde van de dienst klaar, die je zelf mag incasseren of laten gaan.",
    },
    {
      q: "Hoe controleert ZekerFlex de werkers?",
      a: "Een werker kan pas op een klus reageren nadat zijn identiteitsbewijs in de app is gecontroleerd. Een ID-controle zegt wie iemand is, niet hoe goed hij werkt: daarvoor zie je bij elke reactie de ervaring en de reviews van eerdere opdrachtgevers.",
    },
    {
      q: "Hoe oud moeten de werkers zijn?",
      a: "Standaard zijn werkers 18 jaar of ouder. Wil je ook jongeren inzetten, dan verklaar je een klus zelf geschikt vanaf 13, 15 of 16 jaar; ZekerFlex bewaakt dan de wettelijke uren en tijden per leeftijd. Werkers werken als zzp'er of als uitzendkracht via een aangesloten uitzendbureau.",
    },
    {
      q: "Kan ik dezelfde werker opnieuw vragen?",
      a: "Ja. Een kracht die goed bevalt, zet je bij je favorieten, en favorieten kun je in een vaste groep zetten. Een klus kun je alleen voor die groep plaatsen. Zet je bij een klus 'favorieten automatisch accepteren' aan, dan staat een favoriet die tegen het geplaatste tarief reageert meteen ingepland. Een kracht die niet bevalt, kun je blokkeren.",
    },
    {
      q: "Hoe betaal ik?",
      a: `Bij een freelance klus betaal je pas na het werk. Zodra je de uren goedkeurt, maakt ZekerFlex twee facturen: de factuur van de zzp'er voor het uurtarief, die ZekerFlex namens hem maakt, met ${WERKER_FACTUUR_DAGEN} dagen om te betalen, en de factuur van ZekerFlex voor de platformkosten, met ${INVOICE_DUE_DAYS} dagen. Op de betaalpagina bij elke factuur zie je hoe je betaalt. Zonder goedgekeurde uren is er geen factuur. Voor een uitzendkracht spreek je de prijs en de betaling af met het uitzendbureau.`,
    },
    STUDENT_BEDRIJF,
    ...(s.vragen ?? []),
  ];
}

// ---- alles bij elkaar, voor de test ----------------------------------------------

/** Alle lopende tekst die SectorHub toont (zonder de lijst steden en de koppen van de menu's), voor de woordentelling in de test. */
export function hubTeksten(s: Sector): string[] {
  const k = hubKoppen(s);
  const kosten = hubKosten(s);
  return [
    `${s.label} personeel inhuren: ${s.roles}. ${HUB_PRIJS}`,
    ...Object.values(k).flatMap((x) => [x.titel, x.intro]),
    ...(s.rollen ?? []).flatMap((r) => [r.titel, r.tekst]),
    ...hubStappen().flatMap((x) => [x.titel, x.tekst]),
    ...(kosten ? [kosten.voorbeeld, ...kosten.regels.flatMap((r) => [r.label, r.bedrag]), ...kosten.noten] : []),
    ...VERGELIJKING.kolommen,
    ...VERGELIJKING.rijen.flat(),
    VERGELIJKING.noot,
    ...hubWaarom().flat(),
    ...hubFaq(s).flatMap((f) => [f.q, f.a]),
  ];
}

/** Het aantal woorden in een stuk tekst. */
export const aantalWoorden = (tekst: string): number => tekst.split(/\s+/).filter(Boolean).length;
