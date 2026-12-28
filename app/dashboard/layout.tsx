import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getPrincipal, hasRole } from "@/lib/auth";
import { headers } from "next/headers";
import { getFeestthemaAan, getTekstGrootte, getThemaKeuze, getTheme } from "@/lib/theme/server";
import { AUTO_THEMA_SCRIPT } from "@/lib/theme/config";
import { AutoThema } from "@/components/theme/ThemeToggle";
import { FreelancerShell } from "@/components/app/FreelancerShell";
import { isSalesPartner } from "@/lib/sales-partners/store";
import { ChatDock } from "@/components/chat/ChatDock";
import { FoutVertaler } from "@/components/app/FoutVertaler";
import { foutenVoor } from "@/lib/i18n/fouten";
import { CHAT_TEKSTEN } from "@/lib/chat/teksten-talen";
import { SeasonalLoader } from "@/components/seasons/SeasonalLoader";
import { birthdayToday } from "@/lib/seasons/settings";
import { I18nProvider } from "@/components/i18n/I18nProvider";
import { clientDict, getLocale } from "@/lib/i18n/server";
import { inAndroidApp, inEigenApp, inIosApp } from "@/lib/app-mode-server";
import { ALLEEN_APP_VLAG, werkerOmgevingToegestaan } from "@/lib/app-vereist";
import { featureEnabled } from "@/lib/flags";
import { AppVereist } from "@/components/app/AppVereist";
import { IosAppProvider } from "@/components/app/useInIosApp";
import { IbanHoldBanner } from "@/components/app/IbanHoldBanner";
import { werkerPoortStand } from "@/lib/onboarding/werker-poort-server";
import { isReservedTestAddress } from "@/lib/mail";
import { meldAanmeldingCompleet, noteerAanmeldingOpen } from "@/lib/onboarding/aanmelding-compleet";
import { runAfter } from "@/lib/run-after";
import { AppOpenPing } from "@/components/app/AppOpenPing";
import { BewaardeTikken } from "@/components/app/BewaardeTikken";
import { ViewAsBanner } from "@/components/admin/ViewAsBanner";
import { DemoBanner } from "@/components/app/DemoBanner";
import { DEMO_BANNER_WERKER } from "@/components/app/demo-banner-texts";
import { getUserAvatars } from "@/lib/profile/store";
import { avatarUrlFor } from "@/lib/profile/card";
import { hulpTeksten } from "@/lib/hulp/teksten";
import { kennisbankIngesteld } from "@/lib/kennisbank/outline";
import { outlinePubliekeUrl } from "@/lib/oidc/aanbieder";
import { netteHandleidingenUrl } from "@/lib/kennisbank/nette-url";
import { getTabVolgorde } from "@/lib/werker/tab-volgorde-store";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: ReactNode }) {
  const principal = await getPrincipal();
  if (!principal) redirect("/login?callbackUrl=/dashboard");
  if (!hasRole(principal, "FREELANCER")) redirect("/start");
  if (!principal.emailVerifiedAt) redirect("/verifieer-email");

  // zonder eigen keuze donker, zoals de app van YoungOnes (20 nov, eigenaar); de themaknop in de kopbalk blijft
  const theme = await getTheme("dark");
  // "automatisch" (volgt het systeem): de server rendert de standaard, het scriptje hieronder zet vóór de eerste weergave het systeemthema
  const themaAuto = (await getThemaKeuze("dark")) === "auto";
  const nonce = themaAuto ? ((await headers()).get("x-nonce") ?? undefined) : undefined;
  // het feestdagenthema (sneeuw in de kopbalk, winterperiode) per werker aan of uit: cookie zf_feestthema, standaard aan
  const feestthema = await getFeestthemaAan();
  // de tekstgrootte van de hele app (normaal, groot, extra groot): cookie zf_tekst, de werker kiest hem op Account
  const tekst = await getTekstGrootte();
  const locale = await getLocale();
  // 21 nov (eigenaar, zoals YoungOnes): de werker-omgeving alleen in de app; 22 nov (eigenaar: "eerst browser, dan app") staat
  // dat achter de vlag ALLEEN_APP_VLAG, standaard uit. Met de vlag aan ziet een gewone browser het scherm "Installeer de app";
  // beheerders mogen altijd kijken (lib/app-vereist.ts). Een storing van de vlaggen: de standaard (browser mag).
  const alleenApp = await featureEnabled(ALLEEN_APP_VLAG, { userId: principal.userId });
  const toegestaan = werkerOmgevingToegestaan({ alleenApp, inApp: await inEigenApp(), pwaCookie: false, beheerder: hasRole(principal, "PLATFORM_ADMIN") });
  if (!toegestaan) {
    return (
      <I18nProvider locale={locale} t={await clientDict(locale)}>
        <AppVereist werkgever={hasRole(principal, "LOCAL_MANAGER", "HQ_ADMIN", "DISPUTE_MANAGER")} />
      </I18nProvider>
    );
  }
  const [avatars, birthday] = await Promise.all([getUserAvatars([principal.userId]), birthdayToday(principal.userId).catch(() => false)]);
  const avatarUrl = avatarUrlFor(principal.userId, Boolean(avatars[principal.userId]));
  // de stand van de onboarding (lib/onboarding/werker-poort.ts), alleen voor de mail "aanmelding compleet": sinds 12 nov
  // ziet de werker de hele app (eigenaar) en wacht alleen reageren op de onboarding (eisOnboardingVoorReageren)
  // Testaccounts (.test/.example, alleen door ons aangemaakt; zelf aanmelden kan niet, de mail komt nooit aan)
  // vallen erbuiten: de beoordelaar van Apple en Google kan geen echte ID-controle doen. Aannemen
  // blijft voor hen dicht (lib/fiscal/eligibility.ts).
  const poort = isReservedTestAddress(principal.email) ? null : await werkerPoortStand(principal.userId).catch(() => null);
  // de mail "aanmelding compleet" zodra de start af is (eenmalig, alleen na een open start); na de pagina
  if (poort) {
    const userId = principal.userId;
    runAfter(() => (poort.klaar ? meldAanmeldingCompleet(userId) : noteerAanmeldingOpen(userId)));
  }

  return (
    <IosAppProvider ios={await inIosApp()}>
    <I18nProvider locale={locale} t={await clientDict(locale)}>
      <ViewAsBanner role="freelancer" />
      <DemoBanner href={DEMO_BANNER_WERKER.href} knop={DEMO_BANNER_WERKER.knop} />
      {/* foutmeldingen van de server in de taal van de werker (lib/i18n/fouten.ts); Nederlands geeft niets mee */}
      <FoutVertaler texts={foutenVoor(locale)} />
      <FreelancerShell
        userName={principal.fullName}
        avatarUrl={avatarUrl}
        theme={theme}
        feestthema={feestthema}
        tekst={tekst}
        inApp={await inAndroidApp()}
        canSwitchToEmployer={hasRole(principal, "LOCAL_MANAGER", "HQ_ADMIN", "DISPUTE_MANAGER", "PLATFORM_ADMIN")}
        // sales partners (lib/sales-partners) krijgen een knop naar hun partnerdashboard; een storing laat hem weg
        isSalesPartner={await isSalesPartner(principal.userId)}
        // het vraagteken: alleen de teksten in de taal van de werker gaan mee (lib/hulp/teksten.ts)
        hulp={hulpTeksten(locale)}
        // alleen met een nette naam, niet op het kale serveradres (lib/kennisbank/nette-url.ts, 22 nov 2026)
        handleidingen={kennisbankIngesteld() ? netteHandleidingenUrl(`${outlinePubliekeUrl()}/`) : null}
        // de volgorde van de balk uit de Site-ontwerper (Menu); een storing geeft de standaard
        tabVolgorde={await getTabVolgorde().catch(() => null)}
      >
        {themaAuto && (
          <>
            <script
              nonce={nonce}
              // browsers maken de nonce na het laden leeg, dus de client ziet altijd ""
              suppressHydrationWarning
              // eslint-disable-next-line react/no-danger
              dangerouslySetInnerHTML={{ __html: AUTO_THEMA_SCRIPT }}
            />
            <AutoThema />
          </>
        )}
        <IbanHoldBanner userId={principal.userId} />
        {/* in- en uitchecks die zonder bereik zijn bewaard: versturen zodra het kan (lib/checkin/wachtrij.ts) */}
        <BewaardeTikken userId={principal.userId} />
        {/* de opbouwfase-balk staat niet meer bij werkers (10 nov, eigenaar); de welkomstmail vertelt het al */}
        {children}
        <ChatDock texts={CHAT_TEKSTEN[locale]} />
        <AppOpenPing />
        {birthday && <SeasonalLoader theme="verjaardag" naam={principal.fullName.split(" ")[0] ?? null} />}
      </FreelancerShell>
    </I18nProvider>
    </IosAppProvider>
  );
}
