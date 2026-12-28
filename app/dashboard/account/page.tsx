import Link from "next/link";
import type { ReactNode } from "react";
import { requirePrincipal } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { UitloggenFormulier } from "@/components/app/UitloggenFormulier";
import { inDemoSessie, VOORBEELD_UITGANG } from "@/lib/auth/demo-sessie";
import { getUserCard, workerMissWhere } from "@/lib/profile/card";
import { getFreelancerOverview } from "@/lib/dashboard/freelancer";
import { getProfileStats } from "@/lib/dashboard/profile-stats";
import { getFiscal, invoiceModeFor } from "@/lib/fiscal/store";
import { listMyReplacementRequests } from "@/lib/replacements/store";
import { PRESTATIE_SELECT, naarPrestatieRij } from "@/lib/employer/prestaties";
import { telPrestaties } from "@/lib/employer/prestaties-kern";
import { werkerPoortStand } from "@/lib/onboarding/werker-poort-server";
import { poortStapVan } from "@/lib/onboarding/werker-poort";
import { volgendeStapHref } from "@/lib/onboarding/volgende-stap";
import { isReservedTestAddress } from "@/lib/mail/test-adres";
import { vorigeOpdrachtgevers } from "@/lib/worker/vorige-opdrachtgevers";
import { PushToggle } from "@/components/app/PushToggle";
import { SpoedKanaalToggle } from "@/components/app/SpoedKanaalToggle";
import { PushVoorkeuren } from "@/components/app/PushVoorkeuren";
import { RONDE2_TEKSTEN } from "@/lib/i18n/ronde2";
import { RONDE3_TEKSTEN } from "@/lib/i18n/ronde3";
import { ZiekMelden } from "@/components/app/ZiekMelden";
import { getFeestthemaAan, getTekstGrootte, getThemaKeuze, getTheme } from "@/lib/theme/server";
import { winterActief } from "@/lib/thema/winter";
import { ZEKERFLEX_UITZENDER } from "@/lib/uitzend/model";
import { FeestThemaRij, TekstGrootteRij, ThemeToggleRow } from "@/components/theme/ThemeToggle";
import { AccountLanguageRow } from "@/components/app/AccountLanguageRow";
import { inAndroidApp } from "@/lib/app-mode-server";
import { getFreelancerDict, getLocale } from "@/lib/i18n/server";
import { kennisbankIngesteld } from "@/lib/kennisbank/outline";
import { outlinePubliekeUrl } from "@/lib/oidc/aanbieder";
import { netteHandleidingenUrl } from "@/lib/kennisbank/nette-url";
import { locatieTeksten } from "@/lib/locatie/teksten-server";
import { hulpTeksten } from "@/lib/hulp/teksten";
import { SUPPORT_CHAT } from "@/lib/hulp/hulpjes";
import { BANK_AAN } from "@/lib/app-mode";
import { alleenFlexwerkAan } from "@/lib/seo/verbergen";
import { ProfielFotoKnop } from "@/components/app/ProfielFotoKnop";
import { PROFIELFOTO_TEKSTEN } from "@/lib/i18n/profielfoto";
import { ACCOUNT_EXTRA_TEKSTEN } from "@/lib/i18n/account-extra";
import { JAAR_TEKSTEN } from "@/lib/i18n/jaar";
import { jaarKaartZichtbaar, jaarVoorKaart } from "@/lib/worker/jaar-kern";
import { JaarKaart } from "@/components/app/JaarKaart";
import { vulIn } from "@/lib/i18n/vul-in";
import { ZELF_VERWIJDEREN_AAN } from "@/lib/privacy/zelf-verwijderen";
import { featureEnabled } from "@/lib/flags";
import { AANBRENGBONUS_TEKSTEN } from "@/lib/i18n/aanbrengbonus";
import { AANBRENG_PAGINA, AANBRENGBONUS_VLAG } from "@/lib/rewards/aanbrengbonus";
import { VACATURES_TEKSTEN } from "@/lib/i18n/vacatures";
import { VACATURES_VLAG } from "@/lib/vacatures/regels";

export const dynamic = "force-dynamic";

// Het Account van de werker in de opzet van de app van YoungOnes (21 nov 2026, eigenaar: "alles weg en in de stijl van
// YoungOnes, alleen de chat bewaren"; lees-uit in memory/youngones-app-20nov.md): de kop "ACCOUNT" staat in de balk
// bovenaan (FreelancerShell), dan één kaart met de ronde foto erbovenop, de naam groot, vijf sterren (grijs bij nul) en
// "0 beoordelingen", een lijn en "Jouw klussen over de laatste 6 maanden" met drie tellers; daaronder losse rijen met
// een chevron. Wat van ons echt bestaat (administratie, certificaten, passkeys, …) staat er als gewone rij tussen; de
// kaarten die geen functie waren (betrouwbaarheidsring, level, uitnodigen, beveiligingskaart) zijn weg. Sterren en
// tellers staan er altijd, ook op nul: zo doet die app het ook.
//
// 9 dec 2026: de rijen staan in groepen met een kopje (Jouw profiel, Financiën, Opdrachtgevers, Support, Voorkeuren, Meer,
// Account), onder de drie tellers staan er nog twee (opkomst en zelf gewerkt), onder de naam staat of bedrijven je profiel
// al zien, en bij de sterren staat het gemiddelde als getal. Alle nieuwe tekst staat in lib/i18n/account-extra.ts.

// vlag `publiek-alleen-flexwerk` (20 nov 2026, eigenaar): de losse diensten die niets met flexwerk te maken hebben
// (zakelijk nummer, wifi op locatie, portofoon, toegangscodes, kenteken) staan dan niet meer in dit menu; de pagina's blijven.
const NIET_FLEXWERK_ACCOUNT = new Set(["/dashboard/telefonie", "/dashboard/wifi", "/dashboard/portofoon", "/dashboard/toegangscodes", "/dashboard/voertuig"]);

type Item = { label: string; href: string; external?: boolean };

const KAART = "overflow-hidden rounded-2xl border border-hair bg-white shadow-card";

/** Een percentage, of een streepje zolang er (nog) geen is. */
const pct = (n: number | null): string => (n === null ? "–" : `${n}%`);

/**
 * Het aandeel klussen dat de werker zelf deed, met dezelfde telling als de profielkaart die een bedrijf ziet
 * (lib/employer/prestaties-kern.ts: pas vanaf drie klussen in de laatste 6 maanden een percentage, anders null).
 */
async function zelfGewerktPct(freelancerId: string, now: Date): Promise<number | null> {
  const rijen = await prisma.shiftAssignment.findMany({
    where: { freelancerId },
    select: PRESTATIE_SELECT,
    orderBy: { acceptedAt: "desc" },
    take: 400,
  });
  return telPrestaties(rijen.map(naarPrestatieRij), now).zelfPct;
}

export default async function AccountPage() {
  const principal = await requirePrincipal();
  const profile = await prisma.freelancerProfile.findUnique({
    where: { userId: principal.userId },
    select: { id: true },
  });
  // in een voorbeeld (demo) wordt de uitlogknop een gewone uitgang-link (lib/auth/demo-sessie.ts)
  const demo = await inDemoSessie();

  const since = new Date();
  since.setMonth(since.getMonth() - 6);

  // Android app: no ZekerFlex Bank (lib/app-mode.ts)
  const inApp = await inAndroidApp();
  const ft = await getFreelancerDict();
  const t = ft.acct;
  // Op locatie (portofoon, toegangscodes, kenteken): eigen vijftalige teksten (lib/locatie/teksten.ts)
  const locale = await getLocale();
  const lt = locatieTeksten(locale).account;
  // de teksten van de groepen, de twee extra cijfers, de pil en de nieuwe rijen (lib/i18n/account-extra.ts)
  const ex = ACCOUNT_EXTRA_TEKSTEN[locale];
  // weergave: licht, donker of automatisch (volgt het systeem; lib/theme/config.ts)
  const themaKeuze = await getThemaKeuze("dark");
  const tekstGrootte = await getTekstGrootte();
  const nu = new Date();
  const [card, overview, fiscal, myReplacements, matched, notCompleted, theme, stats, zelfPct, poort, vorige, feestAan] = await Promise.all([
    getUserCard(principal.userId),
    getFreelancerOverview(principal.userId),
    getFiscal(principal.userId),
    listMyReplacementRequests(principal.userId),
    profile
      ? prisma.shiftAssignment.count({
          where: { freelancerId: profile.id, acceptedAt: { gte: since } },
        })
      : Promise.resolve(0),
    // Alleen wat de werker zelf niet afmaakte: zelf afgezegd of niet opgekomen.
    // Een annulering door de opdrachtgever of een overdracht via "vervanging
    // regelen" telt niet (zie de cancelReason-teksten in de afzegroute en
    // lib/claims/no-show-sweep.ts).
    profile
      ? prisma.shiftAssignment.count({
          where: { freelancerId: profile.id, acceptedAt: { gte: since }, ...workerMissWhere },
        })
      : Promise.resolve(0),
    // dezelfde standaard als de werker-app zelf (app/dashboard/layout.tsx): zonder keuze is de app donker
    getTheme("dark"),
    // hierna de nieuwe: de volgorde van deze lijst en van de destructuring hierboven moeten gelijk blijven.
    // opkomstpercentage: dezelfde functie als het profiel (lib/dashboard/profile-stats.ts); een storing laat het streepje zien
    getProfileStats(principal.userId).catch(() => null),
    // "zelf gewerkt": het aandeel klussen dat de werker zelf deed (zelfGewerktPct hierboven)
    profile ? zelfGewerktPct(profile.id, nu).catch(() => null) : Promise.resolve(null),
    // zichtbaar voor bedrijven = de onboarding is klaar, dezelfde stand als de poort voor reageren (eisOnboardingVoorReageren:
    // testaccounts en een storing tellen als klaar)
    isReservedTestAddress(principal.email) ? Promise.resolve(null) : werkerPoortStand(principal.userId).catch(() => null),
    vorigeOpdrachtgevers(principal.userId, nu).catch(() => []),
    getFeestthemaAan(),
  ]);

  const isUitzend = invoiceModeFor(fiscal) === "payroll";
  const alleenFlexwerk = await alleenFlexwerkAan().catch(() => false);
  // Only a request that actually found a substitute counts as "arranged" — an
  // "open" (still pending) or "cancelled" (withdrawn, worked it yourself)
  // request never resulted in a real replacement.
  const replacementsArranged = myReplacements.filter(
    (r) => r.status === "resolved" && new Date(r.at) >= since,
  ).length;
  const reviews = card?.freelancer?.reviews ?? { average: 0, count: 0, distribution: {} as never };
  const stars = Math.round(reviews.average);
  // het gemiddelde als getal met één decimaal, in de taal van de werker ("4,5")
  const gemiddelde = reviews.average.toLocaleString(ft.intl, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  // Een geplande (toekomstige) klus: het overzicht haalt die al op (lib/dashboard/freelancer.ts, kpis.upcoming).
  const heeftGeplandeKlus = overview.kpis.upcoming > 0;
  // de pil onder de naam: klaar (of onbekend) = zichtbaar; anders een link naar de eerste stap die nog mist
  const zichtbaar = poort === null || poort.klaar;
  const volgende = poort !== null && !poort.klaar ? poortStapVan(poort) : null;
  const volgendeHref = volgende ? volgendeStapHref(volgende.sleutel) : "/dashboard/klussen";

  const handleidingen = kennisbankIngesteld() ? netteHandleidingenUrl(`${outlinePubliekeUrl()}/`) : null;
  // met de vlag aan vallen de niet-flexwerk-diensten uit het menu (de pagina's zelf blijven bereikbaar)
  const zonderNietFlexwerk = (items: Item[]) => (alleenFlexwerk ? items.filter((i) => !NIET_FLEXWERK_ACCOUNT.has(i.href)) : items);

  // De groepen, in de volgorde van het scherm; elke groep krijgt een kopje boven zijn kaart(en).
  // Jouw profiel
  const PROFIEL: Item[] = [
    // één rij naar Mijn gegevens (22 nov 2026, gebruikersonderzoek: Persoonlijke gegevens, Adresgegevens, Werkervaring en
    // E-mailadres wijzigen gingen alle vier naar dezelfde pagina)
    { label: t.personal, href: "/dashboard/profiel" },
    ...(isUitzend
      ? [
          { label: t.kindBsn, href: "/dashboard/fiscaal" },
          // de uitzendovereenkomst van ZekerFlex alleen als ZekerFlex zelf uitzender is (lib/uitzend/model.ts);
          // anders regelt het uitzendbureau dat
          ...(ZEKERFLEX_UITZENDER ? [{ label: t.uitzendContract, href: "/dashboard/verificatie" }] : []),
        ]
      : [{ label: t.business, href: "/dashboard/fiscaal" }]),
    { label: t.certs, href: "/dashboard/certificaten" },
    { label: t.passport, href: "/dashboard/paspoort" },
    { label: t.availability, href: "/dashboard/beschikbaarheid" },
    // de bedrijven waar je via ZekerFlex werkte (lib/worker/vorige-opdrachtgevers.ts)
    { label: vulIn(ex.vorigeRij, { n: vorige.length }), href: "/dashboard/account/opdrachtgevers" },
  ];
  // Financiën. Een uitzendkracht heeft geen eigen verzekering, facturen en machtiging; zijn loonstroken staan er alleen als
  // ZekerFlex zelf uitzender is (anders regelt het uitzendbureau dat).
  const FINANCIEN_WERKVORM: Item[] = isUitzend
    ? ZEKERFLEX_UITZENDER
      ? [{ label: t.payroll, href: "/dashboard/verloning" }]
      : []
    : [
        { label: t.insurance, href: "/dashboard/verzekering" },
        { label: t.invoices, href: "/dashboard/uitbetalingen" },
        // de machtiging om te factureren (16 dec 2026, lib/machtiging): zien, intrekken en opnieuw geven
        { label: t.mandate, href: "/dashboard/machtiging" },
      ];
  const FINANCIEN: Item[] = [
    // het rekeningnummer pas je aan bij Zakelijke gegevens (FiscalForm, het blok met het IBAN)
    { label: ex.rekeningnummer, href: "/dashboard/fiscaal#rekeningnummer" },
    ...FINANCIEN_WERKVORM,
    { label: t.admin, href: "/dashboard/administratie" },
    { label: t.forecast, href: "/dashboard/vooruitblik" },
    { label: t.trips, href: "/dashboard/ritten" },
    // ZekerFlex OS staat hier bewust niet: dat is geen flexwerk (de pagina /os zelf bestaat nog).
    ...(inApp || !BANK_AAN ? [] : [{ label: t.bank, href: "/dashboard/bank" }]),
  ];
  // Opdrachtgevers
  const OPDRACHTGEVERS: Item[] = [
    { label: t.favorites, href: "/dashboard/favorieten" },
    { label: t.hidden, href: "/dashboard/account/verborgen" },
    // "Introduceer een bedrijf" (17 nov 2026, lib/introducties); in de app zonder de beloning
    { label: ft.introductie.menu, href: "/dashboard/introduceren" },
    // de aanbrengbonus (10 dec 2026, lib/rewards/aanbrengbonus.ts): alleen op de website (in de apps geblokkeerd,
    // lib/app-mode.ts) en met de vlag aan
    ...(!inApp && (await featureEnabled(AANBRENGBONUS_VLAG, { userId: principal.userId })) ? [{ label: AANBRENGBONUS_TEKSTEN[locale].menu, href: AANBRENG_PAGINA }] : []),
    // vacatures voor een vaste of parttime baan (21 dec 2026, lib/vacatures): alleen met de vlag aan
    ...((await featureEnabled(VACATURES_VLAG, { userId: principal.userId }).catch(() => false)) ? [{ label: VACATURES_TEKSTEN[locale].menu, href: "/dashboard/vacatures" }] : []),
  ];
  // Support
  const SUPPORT: Item[] = [
    // "Ik heb een vraag": de chat met ZekerFlex (bij YoungOnes opent dit de service)
    { label: t.question, href: SUPPORT_CHAT },
    // het hulpcentrum voor werkers (lib/hulp/teksten.ts), in de taal van de werker; dezelfde plek als het vraagteken in de kopbalk
    { label: hulpTeksten(locale).titel, href: "/dashboard/hulp" },
    { label: t.kb, href: "/kennis" },
    // de handleidingen (Outline, lib/kennisbank): inloggen gaat met het ZekerFlex-account. Alleen met een nette naam, niet op
    // het kale serveradres (sslip.io; 22 nov 2026, lib/kennisbank/nette-url.ts)
    ...(handleidingen ? [{ label: t.manuals, href: handleidingen, external: true }] : []),
    // 22 nov 2026: de community op de site zelf (lib/community), niet meer de nieuwsbrief
    { label: t.community, href: "/community" },
    {
      label: t.feedback,
      href: "mailto:info@zekerflex.com?subject=Feedback%20ZekerFlex-app",
      external: true,
    },
  ];
  // Voorkeuren: de pushkaart, het spoedkanaal, het thema, de taal en (alleen in de winter) het feestdagenthema; zie de JSX
  // Meer: wat nergens anders past
  const MEER: Item[] = [
    { label: t.calendar, href: "/dashboard/agenda-koppeling" },
    { label: t.assistant, href: "/dashboard/assistent" },
    { label: t.workNumber, href: "/dashboard/telefonie" },
    { label: t.wifi, href: "/dashboard/wifi" },
    { label: lt.portofoon, href: "/dashboard/portofoon" },
    { label: lt.kluis, href: "/dashboard/toegangscodes" },
    { label: lt.voertuig, href: "/dashboard/voertuig" },
  ];
  // Account
  const ACCOUNT: Item[] = [
    { label: t.password, href: "/wachtwoord-vergeten" },
    // tweestapsverificatie is weg (21 nov 2026, eigenaar; lib/auth/tweestap-aan.ts): een passkey is de extra beveiliging
    { label: t.passkey, href: "/dashboard/account/passkeys" },
    { label: t.privacy, href: "/privacy" },
    // Gegevens opvragen is een recht uit de AVG en hoort in de app te staan. Zelf je account verwijderen staat uit sinds
    // 29 nov 2026 (eigenaar; lib/privacy/zelf-verwijderen.ts): wie zijn account kwijt wil, mailt privacy@.
    { label: t.download, href: "/api/me/gegevens/export", external: true },
    ...(ZELF_VERWIJDEREN_AAN ? [{ label: t.delete, href: "/dashboard/account/verwijderen" }] : []),
  ];

  return (
    <>
      {/* Profile header: de ronde foto steekt boven de kaart uit, zoals in de app van YoungOnes */}
      <section className="relative mt-14 rounded-2xl border border-hair bg-white px-5 pb-6 pt-16 text-center shadow-card">
        <div className="absolute -top-12 left-1/2 grid h-24 w-24 -translate-x-1/2 place-items-center overflow-hidden rounded-full border border-hair bg-paper-soft">
          {/* tik op de foto: Foto maken, Kiezen uit bibliotheek, Verwijderen, Annuleren (zoals YoungOnes, 21 nov) */}
          <ProfielFotoKnop userId={principal.userId} fotoUrl={card?.avatarUrl ?? null} teksten={PROFIELFOTO_TEKSTEN[locale]} />
        </div>
        <p className="font-display text-2xl font-bold text-ink">{card?.name ?? principal.email}</p>

        {/* of bedrijven je profiel zien: ja zodra de aanmelding af is (dezelfde stand als reageren op klussen); anders een
            link naar de eerste stap die nog mist */}
        <div className="mt-2">
          {zichtbaar ? (
            <p className="pill-ok">
              <EyeIcon />
              {ex.zichtbaar}
            </p>
          ) : (
            <Link href={volgendeHref} title={ex.nietZichtbaarHint} className="pill-warn px-3 py-2 underline-offset-2 hover:underline">
              <EyeOffIcon />
              {ex.nietZichtbaar}
              <span aria-hidden>›</span>
            </Link>
          )}
        </div>

        {/* vijf sterren, altijd: grijs zolang er geen beoordeling is (neutralx-400 haalt de 3:1 voor beeldelementen) */}
        <div className="mt-2 flex items-center justify-center gap-1 text-2xl leading-none text-amber-500" aria-hidden>
          {"★★★★★".slice(0, stars)}
          <span className="text-neutralx-400">{"★★★★★".slice(stars)}</span>
        </div>
        <Link
          href="/dashboard/beoordelingen"
          className="mt-2 inline-block text-base font-semibold text-neutralx-500 underline underline-offset-4"
        >
          {reviews.count > 0 ? `${gemiddelde} · ` : ""}
          {t.reviews(reviews.count)}
        </Link>

        <div className="mt-6 border-t border-hair pt-5">
          <p className="text-base text-ink">{t.statsTitle}</p>
          <div className="mt-4 grid grid-cols-3 divide-x divide-hair">
            <Stat value={matched} label={t.matched} />
            <Stat value={notCompleted} label={t.notCompleted} />
            <Stat value={replacementsArranged} label={t.replaced} />
          </div>
          {/* de tweede rij: opkomst en zelf gewerkt (een streepje zolang er geen percentage is) */}
          <div className="mt-5 grid grid-cols-2 divide-x divide-hair border-t border-hair pt-5">
            <Stat value={pct(stats?.attendancePct ?? null)} label={ex.opkomst} />
            <Stat value={pct(zelfPct)} label={ex.zelfGewerkt} />
          </div>
        </div>
      </section>

      {/* JAARKAART */}
      {/* de aankondiging van "Jouw jaar" (1 december t/m 31 januari) */}
      {jaarKaartZichtbaar(nu) && (
        <div className="mt-4">
          <JaarKaart jaar={jaarVoorKaart(nu)} teksten={JAAR_TEKSTEN[locale].kaart} />
        </div>
      )}

      {/* ziek melden blijft alleen weg bij wie nog nooit een klus aannam: "gepland" telt alleen klussen die nog moeten
          beginnen, dus wie tijdens een lopende klus ziek wordt, vindt de kaart via de aangenomen klussen van het laatste
          halfjaar (beide getallen zijn hierboven al opgehaald, geen extra vraag aan de database) */}
      {/* ziek melden bij ZekerFlex als werkgever; bij een uitzendbureau meld je je ziek bij het bureau (lib/uitzend/model.ts) */}
      {isUitzend && ZEKERFLEX_UITZENDER && (heeftGeplandeKlus || matched > 0) && (
        <div className="mt-4">
          <ZiekMelden texts={ft.accountDelen.ziek} />
        </div>
      )}

      <div className="mt-6 space-y-7">
        <Groep kop={ex.kopProfiel}>
          <RijenKaart items={zonderNietFlexwerk(PROFIEL)} />
        </Groep>

        <Groep kop={ex.kopFinancien}>
          <RijenKaart items={zonderNietFlexwerk(FINANCIEN)} />
        </Groep>

        <Groep kop={ex.kopOpdrachtgevers}>
          <RijenKaart items={zonderNietFlexwerk(OPDRACHTGEVERS)} />
        </Groep>

        <Groep kop={ex.kopSupport}>
          <RijenKaart items={zonderNietFlexwerk(SUPPORT)} />
        </Groep>

        <Groep kop={ex.kopVoorkeuren}>
          {/* Pushmeldingen: de kaart zelf (aan/uit, testmelding), met daaronder sms/WhatsApp bij spoedoproepen */}
          <PushToggle cardTexts={ft.accountDelen.push} />
          <div className={KAART}>
            <SpoedKanaalToggle />
          </div>
          {/* per soort pushbericht aan of uit (lib/notifications/push-soort.ts); veiligheid en account komen altijd door */}
          <div className={KAART}>
            <PushVoorkeuren teksten={RONDE2_TEKSTEN[locale].push} />
          </div>

          <div className={KAART}>
            <ThemeToggleRow theme={theme} keuze={themaKeuze} texts={ft.accountDelen.thema} autoTexts={RONDE3_TEKSTEN[locale].thema} />
          </div>

          <div className={KAART}>
            <AccountLanguageRow />
          </div>

          {/* de tekstgrootte van de hele app op dit toestel (24 dec 2026) */}
          <div className={KAART}>
            <TekstGrootteRij
              grootte={tekstGrootte}
              texts={{ titel: ex.tekstTitel, uitleg: ex.tekstUitleg, normaal: ex.tekstNormaal, groot: ex.tekstGroot, extra: ex.tekstExtra }}
            />
          </div>

          {/* het feestdagenthema (sneeuw in de kopbalk) alleen zolang de winterperiode loopt (lib/thema/winter.ts) */}
          {winterActief() && (
            <div className={KAART}>
              <FeestThemaRij aan={feestAan} texts={{ feestTitel: ex.feestTitel, feestUitleg: ex.feestUitleg, feestAan: ex.feestAan, feestUit: ex.feestUit }} />
            </div>
          )}
        </Groep>

        <Groep kop={ex.kopMeer}>
          <RijenKaart items={zonderNietFlexwerk(MEER)} />
        </Groep>

        <Groep kop={ex.kopAccount}>
          <RijenKaart items={zonderNietFlexwerk(ACCOUNT)} />

          <UitloggenFormulier className={KAART} {...(demo ? { demoUitgang: VOORBEELD_UITGANG } : {})}>
            <button
              type="submit"
              className="flex min-h-[56px] w-full items-center justify-between gap-3 px-5 py-4 text-left text-base font-medium text-crit hover:bg-crit/5"
            >
              {t.logout}
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
                <path
                  d="M16 17l5-5-5-5M21 12H9M12 19H6a2 2 0 01-2-2V7a2 2 0 012-2h6"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </UitloggenFormulier>
        </Groep>
      </div>
    </>
  );
}

function Stat({ value, label }: { value: number | string; label: string }) {
  return (
    <div className="px-2">
      <p className="font-display text-3xl font-bold text-ink">{value}</p>
      <p className="mt-1 text-sm leading-snug text-neutralx-500">{label}</p>
    </div>
  );
}

/** Een groep met een kopje boven zijn kaart(en). */
function Groep({ kop, children }: { kop: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="mb-2 px-1 text-xs font-semibold uppercase tracking-wide text-neutralx-500">{kop}</h2>
      <div className="space-y-3">{children}</div>
    </section>
  );
}

/** Eén kaart met rijen; zonder rijen (alles weggefilterd) niets. */
function RijenKaart({ items }: { items: Item[] }) {
  if (items.length === 0) return null;
  return (
    <div className={KAART}>
      {items.map((it) => (
        <Row key={it.label} item={it} />
      ))}
    </div>
  );
}

function EyeIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="12" cy="12" r="3" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}

function EyeOffIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M17.9 17.9A10.4 10.4 0 0112 19c-6.4 0-10-7-10-7a18.5 18.5 0 015.1-5.9M9.9 5.2A9.7 9.7 0 0112 5c6.4 0 10 7 10 7a18.6 18.6 0 01-2.2 3.2M1 1l22 22M14.1 14.1a3 3 0 01-4.2-4.2"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function Row({ item }: { item: Item }) {
  const chevron = (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" className="flex-shrink-0 text-neutralx-400" aria-hidden>
      <path d="M9 6l6 6-6 6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
  const cls =
    "flex min-h-[56px] items-center justify-between gap-3 border-b border-hair px-5 py-4 text-base font-medium text-ink last:border-b-0 hover:bg-paper-soft";

  if (item.external) {
    return (
      <a href={item.href} className={cls}>
        {item.label}
        {chevron}
      </a>
    );
  }
  return (
    <Link href={item.href} className={cls}>
      {item.label}
      {chevron}
    </Link>
  );
}
