import Link from "next/link";
import { redirect } from "next/navigation";
import { hasRole, requirePrincipal } from "@/lib/auth";
import { getFreelancerDict, getLocale } from "@/lib/i18n/server";
import { inAndroidApp } from "@/lib/app-mode-server";
import { featureEnabled } from "@/lib/flags";
import { vulIn } from "@/lib/i18n/vul-in";
import { AANBRENGBONUS_TEKSTEN, type AanbrengbonusTeksten } from "@/lib/i18n/aanbrengbonus";
import { AANBRENGBONUS_CENTEN, AANBRENGBONUS_VLAG, DREMPEL_MINUTEN, UITBETAAL_DAGEN, bedragTekst, type WerkerWeergave } from "@/lib/rewards/aanbrengbonus";
import { aanbrengLink, heeftRekening, mijnAanbrengingen } from "@/lib/rewards/aanbrengbonus-server";
import { AanbrengLinkKaart } from "@/components/app/AanbrengLinkKaart";
import { PageHeader, StatusPill } from "@/components/app/ui";

export const dynamic = "force-dynamic";

// De aanbrengbonus in de werkersapp (10 dec 2026, besluit eigenaar; lib/rewards/aanbrengbonus.ts), onder Account. Uitleg, de
// persoonlijke link met kopiëren en delen, de aangebrachte bedrijven met hun stand (alleen de naam, geen omzet of andere
// bedrijfsgegevens) en de voorwaarden in gewone taal. Alleen op de website: in de apps uit de winkels stuurt de middleware
// /dashboard/aanbrengbonus door (lib/app-mode.ts, APP_BLOCKED_PATHS) en staat de rij in Account er niet; een geldbeloning voor
// aanbrengen geeft de app een 18+-keuring. Met de vlag uit terug naar Account.

const TOON: Record<WerkerWeergave, "ok" | "warn" | "crit" | "neutral"> = {
  aangemeld: "neutral",
  bezig: "neutral",
  beoordelen: "warn",
  verdiend: "ok",
  uitbetaald: "ok",
  "telt-niet": "crit",
};

function statusTekst(t: AanbrengbonusTeksten, w: WerkerWeergave, uren: number): string {
  if (w === "bezig") return vulIn(t.status.bezig, { uren });
  if (w === "telt-niet") return t.status.teltNiet;
  return t.status[w];
}

export default async function AanbrengbonusPage() {
  const principal = await requirePrincipal();
  if (!hasRole(principal, "FREELANCER") || (await inAndroidApp()) || !(await featureEnabled(AANBRENGBONUS_VLAG, { userId: principal.userId }))) {
    redirect("/dashboard/account");
  }
  const [ft, locale] = await Promise.all([getFreelancerDict(), getLocale()]);
  const t = AANBRENGBONUS_TEKSTEN[locale];
  const [link, lijst, rekening] = await Promise.all([
    aanbrengLink(principal.userId),
    mijnAanbrengingen(principal.userId).catch(() => []),
    heeftRekening(principal.userId).catch(() => true),
  ]);
  const waarden = { bedrag: bedragTekst(AANBRENGBONUS_CENTEN), dagen: UITBETAAL_DAGEN, uren: DREMPEL_MINUTEN / 60 };

  return (
    <>
      <div className="mb-5">
        <Link href="/dashboard/account" className="text-sm font-medium text-neutralx-500 hover:text-brand-600">
          ← {ft.nav.account}
        </Link>
      </div>
      <PageHeader title={vulIn(t.titel, waarden)} subtitle={vulIn(t.uitleg, waarden)} />

      <section aria-labelledby="aanbreng-stappen-kop" className="card mb-5 p-5">
        <h2 id="aanbreng-stappen-kop" className="font-display text-base font-bold text-ink">
          {t.stappenKop}
        </h2>
        <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-neutralx-700">
          {t.stappen.map((s) => (
            <li key={s}>{vulIn(s, waarden)}</li>
          ))}
        </ol>
      </section>

      {link ? (
        <AanbrengLinkKaart
          link={link}
          texts={{
            linkKop: t.linkKop,
            kopieer: t.kopieer,
            deel: t.deel,
            gekopieerd: t.gekopieerd,
            mislukt: t.mislukt,
            deelHint: t.deelHint,
            deelTitel: t.deelTitel,
            deelTekst: t.deelTekst,
          }}
        />
      ) : (
        <p role="alert" className="card mb-5 p-5 text-sm text-crit">
          {t.geenLink}
        </p>
      )}

      {!rekening && (
        <p role="status" className="mb-5 rounded-lg bg-warn/10 px-4 py-3 text-sm text-neutralx-700">
          {t.ibanOntbreekt}{" "}
          <Link href="/dashboard/fiscaal#rekeningnummer" className="font-semibold text-brand-600 hover:underline">
            {t.ibanLink}
          </Link>
        </p>
      )}

      <section aria-labelledby="aanbreng-lijst-kop" className="card mb-5 p-5">
        <h2 id="aanbreng-lijst-kop" className="font-display text-base font-bold text-ink">
          {t.lijstKop}
        </h2>
        {lijst.length === 0 ? (
          <p className="mt-2 text-sm text-neutralx-600">{t.leeg}</p>
        ) : (
          <ul className="mt-2 divide-y divide-hair">
            {lijst.map((b) => (
              <li key={b.tenantId} className="flex items-center justify-between gap-3 py-2.5">
                <span className="min-w-0 truncate text-sm font-medium text-ink">{b.bedrijf}</span>
                <StatusPill tone={TOON[b.weergave]}>{statusTekst(t, b.weergave, b.uren)}</StatusPill>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="aanbreng-voorwaarden-kop" className="card mb-5 p-5">
        <h2 id="aanbreng-voorwaarden-kop" className="font-display text-base font-bold text-ink">
          {t.voorwaardenKop}
        </h2>
        <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm text-neutralx-700">
          {t.voorwaarden.map((v) => (
            <li key={v}>{vulIn(v, waarden)}</li>
          ))}
        </ul>
      </section>
    </>
  );
}
