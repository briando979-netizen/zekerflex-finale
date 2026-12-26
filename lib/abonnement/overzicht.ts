import { SAAS_PLANS, SAAS_PLAN_KEYS, isSaasPlanKey, type SaasPlanKey } from "@/lib/billing/saas-plans";
import { AANBOD, PIJLERS, aanbodHref, type PijlerSleutel } from "@/lib/marketing/aanbod";
import { zichtbarePijlers } from "@/lib/marketing/flexwerk-only";
import { NL_SITE_T, type SiteT } from "@/lib/i18n/site";
import { vulIn } from "@/lib/i18n/vul-in";

// ---------------------------------------------------------------------------
// Scherm "Abonnement en uitbreidingen" (werkgever): wat heb je, wat kun je erbij nemen. Zuiver en
// zonder eigen bedragen: prijzen komen uitsluitend uit lib/billing/saas-plans.ts en
// lib/marketing/aanbod.ts. Staat daar geen prijs, dan staat er "Prijs volgt". De uitzendopslag
// komt hier nooit voor. Het bankonderdeel staat uit (BANK_AAN) en wordt dus niet getoond.
// In de Android- en iPhone-app (lib/app-mode.ts) is er geen koopknop: Google en Apple hebben eigen
// betaalregels voor digitale abonnementen; daar staat alleen de uitleg "regel dit op zekerflex.com".
// Talen (27 dec 2026): de pagina geeft de woorden van de pakketten mee uit het werkgeverswoordenboek (`abonnement`, zelfde
// vorm als PLAN_TEKSTEN_NL) en vertaalt de uitbreidingen met de sitevertaling (namen en prijzen in aanbod.ts staan in vt()).
// ---------------------------------------------------------------------------

export interface PlanTeksten {
  prijsOpAanvraag: string;
  prijsGratis: string;
  /** met {euro} */
  prijsPerMaand: string;
  prijsVolgt: string;
  plannen: Record<SaasPlanKey, { tagline: string; punten: readonly string[] }>;
}

export const PLAN_TEKSTEN_NL: PlanTeksten = {
  prijsOpAanvraag: "Op aanvraag",
  prijsGratis: "Gratis",
  prijsPerMaand: "€ {euro} per maand",
  prijsVolgt: "Prijs volgt",
  plannen: {
    starter: { tagline: SAAS_PLANS.starter.tagline, punten: SAAS_PLANS.starter.features },
    pro: { tagline: SAAS_PLANS.pro.tagline, punten: SAAS_PLANS.pro.features },
    business: { tagline: SAAS_PLANS.business.tagline, punten: SAAS_PLANS.business.features },
    enterprise: { tagline: SAAS_PLANS.enterprise.tagline, punten: SAAS_PLANS.enterprise.features },
  },
};

/** In de Android- en iPhone-app verbergen we wat over uitbetalen of de bank gaat (lib/app-mode.ts); getoetst op het Nederlands. */
export const APP_VERBORGEN = /uitbetaling|factoring|voorschot|bank/i;

export type AbonnementStatus = "actief" | "betaling-mislukt" | "opgezegd";

export interface HuidigAbonnement {
  plan: SaasPlanKey;
  status: AbonnementStatus;
  /** Einde van de lopende periode (ISO), indien bekend. */
  tot: string | null;
}

interface OpgeslagenAbonnement {
  planKey: string;
  status: string;
  currentPeriodEnd: Date | null;
}

/** Het abonnement uit de tabel ApiSubscription (planKey "saas:pro" of "pro"); zonder rij of bij opzegging is dat Starter. */
export function huidigAbonnement(rij: OpgeslagenAbonnement | null | undefined): HuidigAbonnement {
  const sleutel = rij?.planKey.replace(/^saas:/, "") ?? "";
  if (!rij || !isSaasPlanKey(sleutel)) return { plan: "starter", status: "actief", tot: null };
  if (rij.status === "canceled") return { plan: "starter", status: "opgezegd", tot: rij.currentPeriodEnd?.toISOString() ?? null };
  return { plan: sleutel, status: rij.status === "past_due" ? "betaling-mislukt" : "actief", tot: rij.currentPeriodEnd?.toISOString() ?? null };
}

/** € 149 per maand, € 9,95 en dergelijke; alleen uit een bedrag in centen dat in saas-plans.ts staat. */
export function maandPrijs(cent: number | null, t: PlanTeksten = PLAN_TEKSTEN_NL): string {
  if (cent === null) return t.prijsOpAanvraag;
  if (cent === 0) return t.prijsGratis;
  const euro = cent % 100 === 0 ? String(cent / 100) : (cent / 100).toFixed(2).replace(".", ",");
  return vulIn(t.prijsPerMaand, { euro });
}

export type PlanActie = "huidig" | "kopen" | "contact" | "lager";

export interface PlanRegel {
  sleutel: SaasPlanKey;
  naam: string;
  tagline: string;
  prijs: string;
  punten: string[];
  actie: PlanActie;
}

// alleenFlexwerk: vlag `publiek-alleen-flexwerk` — de SaaS-pakketten (Starter/Pro/Business/Enterprise) horen bij de brede
// versie van ZekerFlex; bij alleen flexwerk is de prijs per gewerkt uur (lib/pricing/tiers.ts) en tonen we ze niet (20 nov, eigenaar).
// inApp: in de app vallen de punten over uitbetalen en de bank weg (getoetst op het Nederlands, vóór het vertalen).
export function planRegels(
  huidig: HuidigAbonnement,
  alleenFlexwerk = false,
  { teksten = PLAN_TEKSTEN_NL, inApp = false }: { teksten?: PlanTeksten; inApp?: boolean } = {},
): PlanRegel[] {
  if (alleenFlexwerk) return [];
  const nu = SAAS_PLAN_KEYS.indexOf(huidig.plan);
  return SAAS_PLAN_KEYS.map((sleutel, i) => {
    const p = SAAS_PLANS[sleutel];
    const t = teksten.plannen[sleutel];
    const actie: PlanActie = sleutel === huidig.plan ? "huidig" : i < nu ? "lager" : p.selfService && p.priceCentsPerMonth ? "kopen" : "contact";
    const punten = p.features.flatMap((punt, j) => (inApp && APP_VERBORGEN.test(punt) ? [] : [t.punten[j] ?? punt]));
    return { sleutel, naam: p.label, tagline: t.tagline || p.tagline, prijs: maandPrijs(p.priceCentsPerMonth, teksten), punten, actie };
  });
}

export interface UitbreidingRegel {
  slug: string;
  naam: string;
  kort: string;
  prijs: string;
  href: string;
}

export interface UitbreidingGroep {
  pijler: PijlerSleutel;
  naam: string;
  items: UitbreidingRegel[];
}

/** Items die we niet tonen: alles wat via de bank loopt (staat uit). */
const verborgen = (naam: string, slug: string) => /bank|betaalverzoek/i.test(`${naam} ${slug}`);

// alleenFlexwerk: vlag `publiek-alleen-flexwerk` — dan alleen de flexwerk-pijlers (personeel, geld); online/branche vallen weg.
// De SaaS-plannen (planRegels) blijven; dit filtert alleen de losse uitbreidingen uit het aanbod.
// tx: de sitevertaling (getSiteT) voor namen, korte uitleg en prijzen; verborgen() toetst vóór het vertalen.
export function uitbreidingen(alleenFlexwerk = false, tx: SiteT = NL_SITE_T, prijsVolgt = PLAN_TEKSTEN_NL.prijsVolgt): UitbreidingGroep[] {
  return zichtbarePijlers(PIJLERS, alleenFlexwerk).map((pl) => ({
    pijler: pl.sleutel,
    naam: tx(pl.naam),
    items: AANBOD.filter((a) => a.pijler === pl.sleutel && !verborgen(a.naam, a.slug)).map((a) => ({
      slug: a.slug,
      naam: tx(a.naam),
      kort: tx(a.kort),
      prijs: a.prijs ? tx(a.prijs) : prijsVolgt,
      href: aanbodHref(a),
    })),
  })).filter((g) => g.items.length > 0);
}

export const REGEL_OP_WEBSITE = "Een abonnement wijzig je op zekerflex.com, niet in de app. Open zekerflex.com in je browser en ga naar Abonnement en uitbreidingen.";
