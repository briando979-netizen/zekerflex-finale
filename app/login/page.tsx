import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { env } from "@/lib/env";
import { getPrincipal } from "@/lib/auth";
import { doorsturenAlsIngelogd } from "@/lib/auth/al-ingelogd";
import { recordServerEvent } from "@/lib/analytics/track";
import { appleConfig } from "@/lib/auth/apple";
import { leesOauthUitdaging } from "@/lib/auth/oauth-tweestap";
import { opPasskeyHost, passkeyBron } from "@/lib/auth/passkey/omgeving";
import { LoginForm } from "@/components/auth/LoginForm";
import { AuthShell } from "@/components/auth/AuthShell";
import { getLocale } from "@/lib/i18n/server";
import { AUTH } from "@/lib/i18n/auth";
import { inIosApp } from "@/lib/app-mode-server";
import { WELKOM } from "@/lib/i18n/welkom";
import { welkomTerug } from "@/lib/welkom/terug";
import { canonical } from "@/lib/seo";
import { isMachineLocale } from "@/lib/i18n/config";

export const dynamic = "force-dynamic";
// E?n canonieke /login: Google zag 45 varianten met ?callbackUrl=? als dubbele pagina's (Search Console, 22 nov 2026).
export const metadata: Metadata = {
  title: "Inloggen",
  description: "Log in bij ZekerFlex en zie je klussen, diensten, uren en berichten.",
  ...canonical("/login"),
};

function safePath(raw: string | undefined): string {
  if (!raw) return "/start";
  if (raw.startsWith("/") && !raw.startsWith("//") && !raw.startsWith("/\\") && !raw.includes("\\")) return raw;
  return "/start";
}

export default async function LoginPage(
  props: {
    searchParams: Promise<{ callbackUrl?: string; error?: string; reset?: string; stap?: string }>;
  }
) {
  const searchParams = await props.searchParams;
  // Al ingelogd (terugknop, "Inloggen" in de kop, de knop in een mail): door naar het doel in plaats van het
  // formulier, dat iemand laat denken dat hij uitgelogd is (lib/auth/al-ingelogd.ts). Alleen een telling, zonder gebruiker.
  const doel = doorsturenAlsIngelogd((await getPrincipal()) !== null, searchParams);
  if (doel) {
    if (!(await headers()).has("next-router-prefetch")) void recordServerEvent({ path: "/login", label: "al-ingelogd" });
    redirect(doel);
  }
  const appleEnabled = appleConfig() !== null;
  // Niet in de iPhone-app: Google weigert inloggen in een ingebouwde webview (WKWebView,
  // "disallowed_useragent"). Apple werkt daar wel en is dan de enige aanbieder (App Store 4.8).
  const googleEnabled = Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET) && !(await inIosApp());
  // passkeys alleen op de vaste host uit APP_BASE_URL (niet op sslip-/voorbeeldadressen)
  const bron = passkeyBron(env.APP_BASE_URL);
  const passkeyEnabled = bron !== null && opPasskeyHost(await headers(), bron);
  const locale = await getLocale();
  const t = (await AUTH.laad(locale)).login;
  const welkom = await WELKOM.laad(locale);
  // terug van Google of Apple met tweestapsverificatie aan: meteen de codestap (lib/auth/oauth-tweestap.ts)
  const codeStap = searchParams.stap === "code" ? await leesOauthUitdaging() : null;
  const fout = searchParams.error ?? (searchParams.stap === "code" && !codeStap ? "TweeStap" : undefined);

  return (
    <AuthShell
      image="/marketing/auth-login-2.jpg"
      locale={locale}
      mobile={{ ...welkom.loginHero, back: welkom.back, backHref: await welkomTerug() }}
      title={t.title}
      subtitle={t.subtitle}
      footer={
        <>
          {t.noAccount}{" "}
          <Link href="/register" className="font-semibold text-brand-600 hover:underline">
            {t.create}
          </Link>
        </>
      }
    >
      <LoginForm
        locale={locale}
        {...(isMachineLocale(locale) ? { authVooraf: await AUTH.laad(locale) } : {})}
        callbackUrl={safePath(searchParams.callbackUrl)}
        googleEnabled={googleEnabled}
        appleEnabled={appleEnabled}
        passkeyEnabled={passkeyEnabled}
        {...(fout ? { errorCode: fout } : {})}
        {...(codeStap ? { codeStap } : {})}
        {...(searchParams.reset ? { justReset: true } : {})}
      />
    </AuthShell>
  );
}
