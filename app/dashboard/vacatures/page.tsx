import Link from "next/link";
import { redirect } from "next/navigation";
import { hasRole, requirePrincipal } from "@/lib/auth";
import { getFreelancerDict, getLocale } from "@/lib/i18n/server";
import { featureEnabled } from "@/lib/flags";
import { VACATURES_TEKSTEN } from "@/lib/i18n/vacatures";
import { VACATURES_VLAG } from "@/lib/vacatures/regels";
import { werkerOverzicht } from "@/lib/vacatures/overzicht";
import { VacaturesWerker } from "@/components/app/VacaturesWerker";
import { PageHeader } from "@/components/app/ui";

export const dynamic = "force-dynamic";

// Vacatures in de werkersapp (21 dec 2026, lib/vacatures), onder Account: bedrijven die een vaste of parttime kracht zoeken. De
// werker leest de omschrijving en reageert met een korte motivatie; reageren is gratis voor hem (het bedrijf betaalt per reactie,
// facturen gaan nog met de hand). Of hij mag reageren beslist de server (profiel af, ID goedgekeurd). Met de vlag uit terug naar
// het overzicht.
export default async function VacaturesPage() {
  const principal = await requirePrincipal();
  if (!hasRole(principal, "FREELANCER") || !(await featureEnabled(VACATURES_VLAG, { userId: principal.userId }).catch(() => false))) {
    redirect("/dashboard");
  }
  const [ft, locale] = await Promise.all([getFreelancerDict(), getLocale()]);
  const t = VACATURES_TEKSTEN[locale];
  const overzicht = await werkerOverzicht(principal);

  return (
    <>
      <div className="mb-5">
        <Link href="/dashboard/account" className="text-sm font-medium text-neutralx-500 hover:text-brand-600">
          ← {ft.nav.account}
        </Link>
      </div>
      <PageHeader title={t.titel} subtitle={t.uitleg} />
      <VacaturesWerker initieel={overzicht} texts={t} datumTaal={locale === "nl" ? "nl-NL" : locale} />
    </>
  );
}
