// ---------------------------------------------------------------------------
// /freelancer-inhuren: een freelancer of zzp'er inhuren, voor bedrijven (10 dec 2026). Search Console (90 dagen t/m 27 nov):
// "freelancer(s) inhuren" stond rond plek 80, "zzp inhuren" op 23,9 en "zzp inhuren wet dba" op 28,4, zonder pagina die
// erover gaat; /personeel-inhuren gaat over personeel in het algemeen en blijft dat. Hier: hoe het werkt, wat het kost
// (lib/pricing/tiers.ts, het minimum per sector uit lib/zzp/tariefgrens.ts), de Wet DBA kort en voorzichtig (de lange
// uitleg staat op /vragen/zzp-er-inhuren-via-platform-wet-dba), en het verschil met een uitzendkracht en een oproepkracht.
// Bedrijfstekst: de werkerkant staat in lib/seo-freelance.ts. Geen juridisch advies, geen beloftes over snelheid of aantallen.
// Puur: app/(marketing)/freelancer-inhuren/page.tsx tekent het, tests/seo-freelance.test.ts leest het.
// ---------------------------------------------------------------------------

import type { Metadata } from "next";
import { BASE_FEE_PER_HOUR_CENTS, VOLUME_TIERS, tierRateCents } from "@/lib/pricing/tiers";
import { INVOICE_DUE_DAYS, WERKER_FACTUUR_DAGEN } from "@/lib/claims/policy";
import { SECTORS, inhurenKop } from "@/lib/seo-sectors";
import { topSteden, CITIES } from "@/lib/seo-cities";
import { canonical } from "@/lib/seo";
import { seoBeschrijving, seoTitel } from "@/lib/seo-tekst";
import { GRATIS_MAAND_ZIN } from "@/lib/seo-sector-hub";
import { UITZEND_BEDRIJF } from "@/lib/seo-stad-pagina";
import type { Link, Vraag } from "@/lib/seo-stad";
import { BRONNEN, FREELANCE_BRANCHES, bedrag, minimumVoor, type BuitenLink, type MinimumStand } from "@/lib/seo-freelance";

export const INHUREN_PAD = "/freelancer-inhuren";
export const DBA_VRAAG_PAD = "/vragen/zzp-er-inhuren-via-platform-wet-dba";

const duizend = (n: number): string => String(n).replace(/\B(?=(\d{3})+$)/g, ".");

export interface InhurenPagina {
  eyebrow: string;
  titel: string;
  intro: string;
  stappenKop: string;
  stappen: [string, string][];
  kostenKop: string;
  kosten: string[];
  staffelKop: string;
  staffel: { vanaf: string; prijs: string }[];
  minimumKop: string | null;
  minimumUitleg: string;
  minima: { branche: string; prijs: string }[];
  dbaKop: string;
  dba: string[];
  dbaPunten: string[];
  dbaLinks: (Link | BuitenLink)[];
  verschilKop: string;
  verschilIntro: string;
  tabel: { kolommen: string[]; rijen: string[][] };
  branchesKop: string;
  branches: Link[];
  stedenKop: string;
  steden: Link[];
  faqKop: string;
  faq: Vraag[];
  ctaTitel: string;
  ctaTekst: string;
}

export function freelancerInhuren(stand: { minimum: MinimumStand; gratisMaand: boolean }): InhurenPagina {
  const fee = bedrag(BASE_FEE_PER_HOUR_CENTS);
  const horeca = FREELANCE_BRANCHES.find((b) => b.categorie === "horeca");
  const m = horeca ? minimumVoor(stand.minimum, horeca.categorie) : null;
  const uren = 12;

  const kosten: string[] = [
    `Je betaalt het uurtarief van de freelancer, dat je zelf kiest, plus ${fee} platformkosten per gewerkt uur, exclusief btw. Geen abonnement en geen inschrijfkosten: je betaalt alleen voor uren die zijn gewerkt en die jij hebt goedgekeurd.`,
  ];
  if (m !== null) {
    kosten.push(
      `Een voorbeeld: twee zzp'ers in de bediening, elk 6 uur, tegen ${bedrag(m)} per uur. Dat is ${uren} × ${bedrag(m)} = ${bedrag(m * uren)} voor de freelancers, plus ${uren} × ${fee} = ${bedrag(BASE_FEE_PER_HOUR_CENTS * uren)} platformkosten. Samen ${bedrag((m + BASE_FEE_PER_HOUR_CENTS) * uren)}, exclusief btw.`,
    );
  } else {
    kosten.push(`Een voorbeeld: twee zzp'ers, elk 6 uur, kosten je ${uren} × ${fee} = ${bedrag(BASE_FEE_PER_HOUR_CENTS * uren)} aan platformkosten, bovenop hun uurtarief.`);
  }
  if (stand.gratisMaand) kosten.push(GRATIS_MAAND_ZIN);

  const minima =
    stand.minimum.soort === "sector"
      ? FREELANCE_BRANCHES.flatMap((b) => {
          const c = minimumVoor(stand.minimum, b.categorie);
          return c === null ? [] : [{ branche: b.kort.charAt(0).toUpperCase() + b.kort.slice(1), prijs: bedrag(c) }];
        })
      : [];

  return {
    eyebrow: "Voor bedrijven",
    titel: "Freelancer of zzp'er inhuren",
    intro:
      "Heb je voor een dienst, een drukke week of een seizoen extra mensen nodig? Op ZekerFlex plaats je een klus en reageren zelfstandigen uit de buurt. Jij kiest wie komt, je keurt de uren goed en ZekerFlex maakt de facturen.",
    stappenKop: "Zo huur je een freelancer in",
    stappen: [
      ["Plaats je klus", "Zet erin wat het werk is, de datum, de tijden, het adres en het uurtarief."],
      ["Kies wie je inroostert", "Zzp'ers binnen reisafstand zien je klus en reageren. Je ziet wie het is en wat die eerder deed, en jij beslist."],
      ["Uren goedkeuren", "De freelancer checkt in en uit in de app. Na afloop keur jij de uren goed."],
      [
        "Facturen",
        `ZekerFlex maakt de factuur van de freelancer en de factuur voor de platformkosten. De factuur van de freelancer betaal je binnen ${WERKER_FACTUUR_DAGEN} dagen, die voor de platformkosten binnen ${INVOICE_DUE_DAYS} dagen.`,
      ],
    ],
    kostenKop: "Wat kost een freelancer inhuren?",
    kosten,
    staffelKop: "Platformkosten per gewerkt uur, naar het aantal uren per maand",
    staffel: VOLUME_TIERS.map((t) => ({ vanaf: t.fromHours === 0 ? "Vanaf het eerste uur" : `Vanaf ${duizend(t.fromHours)} uur per maand`, prijs: bedrag(tierRateCents(t)) })),
    minimumKop: minima.length > 0 ? "Het minimum uurtarief per branche" : null,
    minimumUitleg:
      "Voor een zzp-klus kun je geen lager uurtarief kiezen dan het minimum van de branche. Dat minimum is wat een werknemer in die branche zijn werkgever per uur kost, met vakantiegeld, premies en pensioen erbij. Bedragen per uur, exclusief btw.",
    minima,
    dbaKop: "Zzp'er inhuren en de Wet DBA",
    dba: [
      "Een zzp'er inhuren mag. Of het echt zelfstandig werk is, hangt af van hoe er in de praktijk gewerkt wordt, niet van het contract of het platform. De Belastingdienst weegt alle feiten en kijkt onder meer naar:",
      "Een modelovereenkomst legt afspraken vast, maar maakt een samenwerking op zichzelf niet veilig. Lijkt het werk op loondienst, kies dan een uitzendkracht via een aangesloten uitzendbureau. Dit is geen juridisch advies.",
    ],
    dbaPunten: [
      "Leiding: geef je aanwijzingen over hoe het werk gedaan wordt, of spreek je het resultaat af?",
      "Inbedding: doet de zzp'er hetzelfde werk als je vaste mensen, in hun rooster, als vast deel van het team?",
      "Ondernemerschap: werkt de zzp'er voor meer opdrachtgevers, met een eigen tarief en eigen risico?",
      "Duur: veel uren voor één opdrachtgever laat de samenwerking meer op loondienst lijken.",
    ],
    dbaLinks: [
      { href: DBA_VRAAG_PAD, label: "Mag ik een zzp'er inhuren via een platform?" },
      { href: "/kennis/wet-dba", label: "De Wet DBA uitgelegd" },
      { href: "/rekentools/wet-dba-check", label: "Doe de Wet DBA-check" },
      BRONNEN.arbeidsrelaties,
    ],
    verschilKop: "Freelancer, uitzendkracht of oproepkracht?",
    verschilIntro:
      "Freelancer en zzp'er betekenen in de praktijk hetzelfde: iemand die voor zichzelf werkt, zonder personeel en zonder werkgever. Het verschil met een uitzendkracht of een oproepkracht zit in wie de werkgever is en wie wat regelt.",
    tabel: {
      kolommen: ["", "Freelancer of zzp'er", "Uitzendkracht", "Oproepkracht"],
      rijen: [
        ["Werkgever", "Niemand: de zzp'er is ondernemer", "Het uitzendbureau", "Jij"],
        ["Leiding over het werk", "Jij spreekt het resultaat af; de zzp'er bepaalt hoe", "Jij, als inlener", "Jij"],
        ["Wat je betaalt", `Het uurtarief plus ${fee} per gewerkt uur`, "Het uitzendtarief van het bureau", "Loon plus werkgeverslasten"],
        ["Loonheffing en pensioen", "Regelt de zzp'er zelf", "Regelt het bureau", "Regel jij, via je loonadministratie"],
        ["Via ZekerFlex", "Ja", "Ja, via een aangesloten uitzendbureau", "Nee, dat is een eigen dienstverband"],
      ],
    },
    branchesKop: "Per branche",
    branches: SECTORS.map((s) => ({ href: `/${s.slug}`, label: inhurenKop(s) })),
    stedenKop: "Per stad",
    steden: [...topSteden(12).map((c) => ({ href: `/personeel-inhuren/${c.slug}`, label: c.name })), { href: "/personeel-inhuren", label: `Alle ${CITIES.length} steden` }],
    faqKop: "Vragen over een freelancer inhuren",
    faq: [
      {
        q: "Wat is het verschil tussen een freelancer en een zzp'er?",
        a: "In de praktijk geen: allebei werken ze voor zichzelf, zonder werkgever. 'Freelancer' en 'zzp'er' zijn geen wettelijke termen. Voor jou als opdrachtgever telt dat de zzp'er bij de KVK staat ingeschreven en zelfstandig werkt.",
      },
      {
        q: "Wat kost een zzp'er inhuren via ZekerFlex?",
        a: `Het uurtarief dat je zelf kiest, plus ${fee} platformkosten per gewerkt uur, exclusief btw. Bij meer uren per maand worden de platformkosten per uur lager. Er is geen abonnement.`,
      },
      {
        q: "Mag ik een zzp'er inhuren voor werk dat mijn vaste mensen ook doen?",
        a: "Dat kan, maar hoe meer de zzp'er werkt zoals je vaste mensen, in hun rooster en onder jouw leiding, hoe meer het op loondienst lijkt. Kies dan liever een uitzendkracht via een aangesloten uitzendbureau. Twijfel je, kijk dan bij de Belastingdienst wat telt.",
      },
      {
        q: "Controleert ZekerFlex de KVK-inschrijving?",
        a: "Ja. Bij een zzp'er controleren we de inschrijving bij de KVK. Hoe er in de praktijk gewerkt wordt, blijft jouw verantwoordelijkheid en die van de zzp'er.",
      },
      {
        q: "Moet ik een freelancer verzekeren?",
        a: "Een zzp'er regelt zelf zijn verzekeringen, zoals een aansprakelijkheidsverzekering; ZekerFlex sluit geen verzekeringen af. Wel zorg je voor een veilige werkplek. Vraag je eigen verzekeraar of je aansprakelijkheidsverzekering ook geldt als er een zzp'er bij je werkt.",
      },
      UITZEND_BEDRIJF,
    ],
    ctaTitel: "Een freelancer nodig?",
    ctaTekst: "Plaats je klus in een paar minuten. Je betaalt alleen voor gewerkte uren, zonder abonnement.",
  };
}

/** Alle zichtbare tekst, in de volgorde van de pagina (voor de bewakers). */
export function freelancerInhurenTekst(p: InhurenPagina): string {
  const delen: string[] = [p.eyebrow, p.titel, p.intro, p.stappenKop];
  for (const [t, b] of p.stappen) delen.push(t, b);
  delen.push(p.kostenKop, ...p.kosten, p.staffelKop, ...p.staffel.flatMap((s) => [s.vanaf, s.prijs]));
  if (p.minimumKop) delen.push(p.minimumKop, p.minimumUitleg, ...p.minima.flatMap((x) => [x.branche, x.prijs]));
  delen.push(p.dbaKop, ...p.dba, ...p.dbaPunten, ...p.dbaLinks.map((l) => l.label));
  delen.push(p.verschilKop, p.verschilIntro, ...p.tabel.kolommen, ...p.tabel.rijen.flat());
  delen.push(p.branchesKop, ...p.branches.map((l) => l.label), p.stedenKop, ...p.steden.map((l) => l.label), p.faqKop);
  for (const f of p.faq) delen.push(f.q, f.a);
  delen.push(p.ctaTitel, p.ctaTekst);
  return delen.join("\n");
}

export const INHUREN_TITEL = "Freelancer of zzp'er inhuren per klus";
export const INHUREN_BESCHRIJVING =
  "Een freelancer of zzp'er inhuren voor een dienst of een drukke periode: hoe het werkt, wat het per uur kost en waar je op let bij de Wet DBA.";

export function freelancerInhurenMetadata(): Metadata {
  const description = seoBeschrijving(INHUREN_BESCHRIJVING);
  return {
    title: { absolute: seoTitel(INHUREN_TITEL) },
    description,
    keywords: ["freelancer inhuren", "zzp'er inhuren", "zzp inhuren", "freelancers inhuren", "zzp inhuren wet dba", "zelfstandige inhuren"],
    ...canonical(INHUREN_PAD, { title: INHUREN_TITEL, description }),
  };
}
