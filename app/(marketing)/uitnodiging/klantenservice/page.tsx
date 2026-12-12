import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getPrincipal } from "@/lib/auth";
import { isKlantenservice } from "@/lib/klantenservice/store";
import { klantenserviceUitnodiger } from "@/lib/klantenservice/uitnodiging-server";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Klantenservice voor ZekerFlex", robots: { index: false } };

// De link uit de uitnodigingsmail van Beheer → Klantenservice → Medewerkers (lib/klantenservice/uitnodiging-server.ts).
// Zonder account: uitleg plus "account maken" met het e-mailadres ingevuld, of inloggen en hier terugkomen.
// Met account op hetzelfde e-mailadres: meteen medewerker en door naar /klantenservice.
export default async function KlantenserviceUitnodigingPage(props: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await props.searchParams;
  const invite = await klantenserviceUitnodiger.leesToken(token);

  if (!invite) {
    return (
      <div className="shell py-24">
        <div className="mx-auto max-w-md rounded-2xl border border-hair bg-white p-8 text-center shadow-card">
          <h1 className="font-display text-xl font-bold text-ink">Link niet meer geldig</h1>
          <p className="mt-2 text-sm text-neutralx-600">Deze uitnodiging is verlopen of ingetrokken. Mail naar uitzendbureau@zekerflex.com voor een nieuwe.</p>
        </div>
      </div>
    );
  }

  const principal = await getPrincipal();
  const zelfde = !!principal && principal.email.toLowerCase() === invite.email;
  if (principal && zelfde) {
    if ((await isKlantenservice(principal.userId)) || (await klantenserviceUitnodiger.activeerNaAanmelden(principal.userId, principal.email))) redirect("/klantenservice");
    return (
      <div className="shell py-24">
        <div className="mx-auto max-w-md rounded-2xl border border-hair bg-white p-8 text-center shadow-card">
          <h1 className="font-display text-xl font-bold text-ink">Uitnodiging ingetrokken</h1>
          <p className="mt-2 text-sm text-neutralx-600">Deze uitnodiging is niet meer geldig. Mail naar uitzendbureau@zekerflex.com voor een nieuwe.</p>
        </div>
      </div>
    );
  }

  const terug = `/uitnodiging/klantenservice?token=${encodeURIComponent(token ?? "")}`;
  const registreer = new URLSearchParams({ email: invite.email, ...(invite.naam ? { name: invite.naam } : {}) });

  return (
    <div className="shell py-20 md:py-28">
      <div className="mx-auto max-w-lg">
        <p className="eyebrow text-brand-600">Persoonlijke uitnodiging</p>
        <h1 className="mt-3 font-display text-3xl font-bold text-ink md:text-4xl">Welkom bij de klantenservice van ZekerFlex</h1>
        <p className="mt-4 text-neutralx-600">
          Je helpt werkers en bedrijven die een vraag stellen via de chat op de website, de mail aan info@zekerflex.com of de app. Elke vraag is een zaak met een nummer; jij beantwoordt, lost op of geeft door aan ZekerFlex.
        </p>
        <div className="mt-6 rounded-2xl border border-hair bg-white p-5 shadow-card">
          <dl className="divide-y divide-hair text-sm">
            <div className="flex justify-between py-2">
              <dt className="text-neutralx-500">E-mail</dt>
              <dd className="font-medium text-ink">{invite.email}</dd>
            </div>
            <div className="flex justify-between py-2">
              <dt className="text-neutralx-500">Je werkplek</dt>
              <dd className="font-medium text-ink">zekerflex.com/klantenservice</dd>
            </div>
          </dl>
        </div>
        {principal ? (
          <p className="mt-6 rounded-xl border border-hair bg-neutralx-50 p-4 text-sm text-neutralx-600">
            Je bent ingelogd als {principal.email}, maar deze uitnodiging is voor {invite.email}. Log uit en maak een account met dat e-mailadres, of vraag het beheer om de uitnodiging naar {principal.email} te sturen.
          </p>
        ) : (
          <>
            <Link href={`/register?${registreer.toString()}`} className="btn-primary mt-6 inline-block">
              Account maken en starten
            </Link>
            <p className="mt-3 text-sm text-neutralx-600">
              Al een ZekerFlex-account met dit e-mailadres?{" "}
              <Link href={`/login?callbackUrl=${encodeURIComponent(terug)}`} className="underline">
                Log in
              </Link>
              , dan staat je werkplek direct aan.
            </p>
          </>
        )}
        <p className="mt-6 text-xs text-neutralx-400">In je werkplek staan de open zaken, de websitechat, de mailbox, het opzoeken van een account en het handboek met de antwoorden. Vragen? Mail uitzendbureau@zekerflex.com.</p>
      </div>
    </div>
  );
}
