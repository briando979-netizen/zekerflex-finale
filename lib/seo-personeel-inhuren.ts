// ---------------------------------------------------------------------------
// /personeel-inhuren: de uitleg onder de kop (12 dec 2026). Search Console, 28 dagen t/m 9 dec: "personeel inhuren" had
// 1.023 vertoningen op plek 45, "inhuren personeel" 221 en "personeel inhuren zakelijk" 108, verdeeld over deze pagina en
// /horeca-personeel-inhuren. Deze pagina had 700 woorden (de horecahub 2.700) en legde niet uit wat personeel inhuren is,
// welke vormen er zijn en wat het kost. Dat staat hier: de vormen naast elkaar, de kosten met een rekenvoorbeeld
// (lib/pricing/tiers.ts), wanneer je inhuurt en waar je op let.
// Bedrijfstekst. Geen juridisch advies, geen beloftes over snelheid of aantallen; ZekerFlex is zelf geen uitzendbureau.
// Puur: app/(marketing)/personeel-inhuren/page.tsx tekent het, tests/seo-personeel-inhuren.test.ts leest het.
// ---------------------------------------------------------------------------

import { BASE_FEE_PER_HOUR_CENTS, VOLUME_TIERS, tierRateCents } from "@/lib/pricing/tiers";
import { INVOICE_DUE_DAYS, WERKER_FACTUUR_DAGEN } from "@/lib/claims/policy";
import { GRATIS_MAAND_ZIN } from "@/lib/seo-sector-hub";
import { SECTORS } from "@/lib/seo-sectors";
import type { Link, Vraag } from "@/lib/seo-stad";
import { bedrag } from "@/lib/seo-freelance";

export const PERSONEEL_INHUREN_PAD = "/personeel-inhuren";

const duizend = (n: number): string => String(n).replace(/\B(?=(\d{3})+$)/g, ".");

export interface PersoneelInhurenPagina {
  watKop: string;
  wat: string[];
  vormenKop: string;
  vormenIntro: string;
  tabel: { kolommen: string[]; rijen: string[][] };
  andereKop: string;
  andere: [string, string][];
  stappenKop: string;
  stappen: [string, string][];
  kostenKop: string;
  kosten: string[];
  staffelKop: string;
  staffel: { vanaf: string; prijs: string }[];
  wanneerKop: string;
  wanneer: [string, string][];
  letOpKop: string;
  letOp: [string, string][];
  links: Link[];
  faq: Vraag[];
}

export function personeelInhuren(stand: { gratisMaand: boolean }): PersoneelInhurenPagina {
  const fee = bedrag(BASE_FEE_PER_HOUR_CENTS);
  const krachten = 3;
  const urenPer = 8;
  const uren = krachten * urenPer;

  const kosten: string[] = [
    `Wat personeel inhuren kost, hangt af van de vorm. Bij een zzp'er betaal je het uurtarief dat jullie afspreken. Bij een uitzendkracht betaal je het uitzendtarief van het bureau: daarin zitten het loon, de werkgeverslasten en de marge van het bureau.`,
    `Via ZekerFlex betaal je voor een zzp'er of flexwerker het uurtarief, dat je zelf kiest, plus ${fee} platformkosten per gewerkt uur, exclusief btw. Er is geen abonnement en er zijn geen inschrijfkosten. Je betaalt alleen voor uren die zijn gewerkt en die jij hebt goedgekeurd.`,
    `Een voorbeeld: ${krachten} krachten die elk ${urenPer} uur werken, zijn samen ${uren} uur. De platformkosten zijn dan ${uren} × ${fee} = ${bedrag(BASE_FEE_PER_HOUR_CENTS * uren)}, bovenop het uurtarief van de krachten zelf.`,
  ];
  if (stand.gratisMaand) kosten.push(GRATIS_MAAND_ZIN);
  kosten.push("Kies je voor uitzendkrachten, dan krijg je een eigen offerte van het aangesloten uitzendbureau. Die prijs staat dus niet op deze pagina.");

  const sectoren = SECTORS.map((s) => s.label.toLowerCase());
  const sectorZin = `${sectoren.slice(0, -1).join(", ")} en ${sectoren[sectoren.length - 1] ?? ""}`;

  return {
    watKop: "Wat is personeel inhuren?",
    wat: [
      "Personeel inhuren betekent dat je tijdelijk extra mensen laat werken, zonder dat je ze zelf in dienst neemt. Je spreekt af wat het werk is, wanneer het gebeurt en wat het per uur kost. Is de klus klaar, dan stopt de samenwerking vanzelf.",
      "Bedrijven huren personeel in bij drukte, bij ziekte of voor werk dat maar een paar keer per jaar voorkomt. Je houdt je vaste team klein en vult aan wanneer het nodig is.",
    ],
    vormenKop: "Zzp'er, uitzendkracht of zelf in dienst nemen?",
    vormenIntro:
      "Er zijn drie manieren die het vaakst voorkomen. Het verschil zit in wie de werkgever is, wie de leiding heeft over het werk en wie de administratie doet.",
    tabel: {
      kolommen: ["", "Zzp'er inhuren", "Uitzendkracht inhuren", "Zelf in dienst nemen"],
      rijen: [
        ["Past bij", "Een afgebakende klus of dienst", "Werk in jouw rooster, onder jouw leiding", "Werk dat elke week terugkomt"],
        ["Werkgever", "Niemand: de zzp'er is ondernemer", "Het uitzendbureau", "Jij"],
        ["Wat je betaalt", `Het uurtarief plus ${fee} per gewerkt uur`, "Het uitzendtarief van het bureau", "Loon plus werkgeverslasten"],
        ["Administratie", "Een factuur per klus", "Een factuur van het bureau", "Contract, loonstrook en loonaangifte"],
        ["Stoppen", "Na de klus", "Volgens de afspraak met het bureau", "Volgens het arbeidscontract"],
        ["Via ZekerFlex", "Ja", "Ja, via een aangesloten uitzendbureau", "Nee"],
      ],
    },
    andereKop: "Andere vormen: payroll en detachering",
    andere: [
      [
        "Payroll",
        "Je zoekt en kiest zelf je mensen, en een payrollbedrijf zet ze op de loonlijst. Het payrollbedrijf is op papier de werkgever en doet de loonadministratie. Dit loopt niet via ZekerFlex.",
      ],
      [
        "Detachering",
        "Iemand is in dienst bij een detacheringsbureau en werkt een langere periode bij jou, vaak in een vak waarvoor een opleiding nodig is. Dit loopt niet via ZekerFlex.",
      ],
    ],
    stappenKop: "Zo huur je personeel in via ZekerFlex",
    stappen: [
      ["Plaats je klus", "Vul in wat het werk is, op welke dag, van hoe laat tot hoe laat, op welk adres en voor welk uurtarief."],
      ["Bekijk wie reageert", "Zzp'ers en flexwerkers binnen reisafstand zien je klus. Na het plaatsen zie je hoeveel werkers je klus heeft bereikt."],
      ["Kies zelf", "Bij elke reactie zie je wie het is en welke ervaring diegene heeft. Jij beslist wie je inroostert."],
      ["Uren goedkeuren", "De kracht checkt in en uit in de app. Na afloop keur jij de uren goed."],
      [
        "Betalen op factuur",
        `ZekerFlex maakt de facturen. De factuur van de zzp'er betaal je binnen ${WERKER_FACTUUR_DAGEN} dagen, die voor de platformkosten binnen ${INVOICE_DUE_DAYS} dagen.`,
      ],
    ],
    kostenKop: "Wat kost personeel inhuren?",
    kosten,
    staffelKop: "Platformkosten per gewerkt uur, naar het aantal uren per maand",
    staffel: VOLUME_TIERS.map((t) => ({ vanaf: t.fromHours === 0 ? "Vanaf het eerste uur" : `Vanaf ${duizend(t.fromHours)} uur per maand`, prijs: bedrag(tierRateCents(t)) })),
    wanneerKop: "Wanneer huur je personeel in?",
    wanneer: [
      ["Bij drukte", "Een vol terras, een grote order of de weken voor de feestdagen: je vult je team aan voor precies die dagen."],
      ["Bij ziekte of verlof", "Valt er iemand uit, dan zet je de dienst uit als klus, zodat je eigen mensen niet dubbel hoeven te draaien."],
      ["Voor een seizoen", "Zomer in de horeca, het najaar in de logistiek: werk dat een paar maanden duurt en daarna weer stopt."],
      ["Voor een eenmalige klus", "Een verhuizing, een inventarisatie of een evenement. Daarvoor neem je niemand in dienst."],
    ],
    letOpKop: "Waar let je op als je personeel inhuurt?",
    letOp: [
      ["Omschrijf het werk precies", "Zet in je klus wat iemand gaat doen, wat diegene moet meenemen en wie het aanspreekpunt is. Hoe duidelijker de klus, hoe beter de reacties passen."],
      ["Kies de vorm die bij het werk past", "Geef je zelf aanwijzingen over hoe het werk moet en draait iemand mee in je rooster, dan past een uitzendkracht beter dan een zzp'er. Bij een zzp'er spreek je het resultaat af."],
      ["Denk aan de Wet DBA", "Of iemand echt als zelfstandige werkt, hangt af van hoe er in de praktijk gewerkt wordt, niet van het contract of het platform. Dit is geen juridisch advies."],
      ["Zorg voor een veilige werkplek", "Ook voor mensen die je inhuurt geef je uitleg over het werk en de veiligheid, en zorg je voor de juiste middelen."],
      ["Vraag je verzekeraar", "ZekerFlex sluit geen verzekeringen af. Vraag je eigen verzekeraar of je aansprakelijkheidsverzekering ook geldt voor mensen die je inhuurt."],
    ],
    links: [
      { href: "/freelancer-inhuren", label: "Freelancer of zzp'er inhuren" },
      { href: "/uitzendbureau", label: "Uitzendkrachten via een aangesloten uitzendbureau" },
      { href: "/vragen/platform-uitzendbureau-of-zelf-werven", label: "Platform, uitzendbureau of zelf werven?" },
      { href: "/kennis/wet-dba", label: "De Wet DBA uitgelegd" },
      { href: "/rekentools/kosten-uitzendkracht-berekenen", label: "Kosten van een uitzendkracht berekenen" },
      { href: "/prijzen", label: "Prijzen" },
    ],
    faq: [
      {
        q: "Wat is het verschil tussen personeel inhuren en personeel aannemen?",
        a: "Bij inhuren werkt iemand tijdelijk voor je, zonder arbeidscontract met jou: de kracht is zzp'er of is in dienst bij een uitzendbureau. Bij aannemen word je zelf werkgever, met een contract, een loonstrook en loonaangifte.",
      },
      {
        q: "Welk personeel kan ik inhuren via ZekerFlex?",
        a: `Krachten voor uitvoerend werk, in onder meer ${sectorZin}. Per branche staat op een eigen pagina welke functies er zijn.`,
      },
      {
        q: "Hoe snel heb ik iemand?",
        a: "Dat hangt af van je klus, de plek, het tijdstip en het uurtarief. We beloven geen aantal reacties. Na het plaatsen zie je hoeveel werkers je klus heeft bereikt en hoeveel hem hebben bekeken.",
      },
      {
        q: "Zit ik ergens aan vast als ik een klus plaats?",
        a: "Nee. Er is geen abonnement en een klus plaatsen kost niets. Je betaalt pas als er uren zijn gewerkt die jij hebt goedgekeurd.",
      },
      {
        q: "Hoe betaal ik het personeel dat ik inhuur?",
        a: `Op factuur. ZekerFlex maakt de factuur van de zzp'er en de factuur voor de platformkosten. De eerste betaal je binnen ${WERKER_FACTUUR_DAGEN} dagen, de tweede binnen ${INVOICE_DUE_DAYS} dagen.`,
      },
    ],
  };
}

/** Alle zichtbare tekst van de uitleg, in de volgorde van de pagina (voor de bewaker). */
export function personeelInhurenTekst(p: PersoneelInhurenPagina): string {
  const delen: string[] = [p.watKop, ...p.wat, p.vormenKop, p.vormenIntro, ...p.tabel.kolommen, ...p.tabel.rijen.flat(), p.andereKop];
  for (const [t, b] of p.andere) delen.push(t, b);
  delen.push(p.stappenKop);
  for (const [t, b] of p.stappen) delen.push(t, b);
  delen.push(p.kostenKop, ...p.kosten, p.staffelKop, ...p.staffel.flatMap((s) => [s.vanaf, s.prijs]), p.wanneerKop);
  for (const [t, b] of p.wanneer) delen.push(t, b);
  delen.push(p.letOpKop);
  for (const [t, b] of p.letOp) delen.push(t, b);
  delen.push(...p.links.map((l) => l.label));
  for (const f of p.faq) delen.push(f.q, f.a);
  return delen.join("\n");
}
