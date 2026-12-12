import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getPrincipal } from "@/lib/auth";
import { MODEL_C } from "@/lib/sales-partners/model";
import { isSalesPartner } from "@/lib/sales-partners/store";
import { activeerVerkoperNaAanmelden, leesVerkoperToken } from "@/lib/sales-partners/verkoper-uitnodiging-server";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Verkoper voor ZekerFlex", robots: { index: false } };

// De link uit de uitnodigingsmail van Beheer → Sales partners (lib/sales-partners/verkoper-uitnodiging-server.ts).
// Zonder account: uitleg plus "account maken" met het e-mailadres ingevuld, of inloggen en hier terugkomen.
// Met account op hetzelfde e-mailadres: meteen partner en door naar /partner.
export default async function VerkoperUitnodigingPage(props: { searchParams: Promise<{ token?: string }> }) {
  const { token } = await props.searchParams;
  const invite = await leesVerkoperToken(token);

  if (!invite) {
    return (
      <div className="shell py-24">
        <div className="mx-auto max-w-md rounded-2xl border border-hair bg-white p-8 text-center shadow-card">
          <h1 className="font-display text-xl font-bold text-ink">Link niet meer geldig</h1>
          <p className="mt-2 text-sm text-neutralx-600">Deze uitnodiging is verlopen of ingetrokken. Mail naar uitzendbureau@zekerflex.com voor een nieuwe.</p>
          <Link href="/sales-partner" className="btn-primary mt-5 inline-block">
            Lees over verkopen voor ZekerFlex
          </Link>
        </div>
      </div>
    );
  }

  const principal = await getPrincipal();
  const zelfde = !!principal && principal.email.toLowerCase() === invite.email;
  if (principal && zelfde) {
    if ((await isSalesPartner(principal.userId)) || (await activeerVerkoperNaAanmelden(principal.userId, principal.email))) redirect("/partner");
    // wel ingelogd met dit adres, maar niet (meer) op de wachtlijst: het beheer trok de uitnodiging in
    return (
      <div className="shell py-24">
        <div className="mx-auto max-w-md rounded-2xl border border-hair bg-white p-8 text-center shadow-card">
          <h1 className="font-display text-xl font-bold text-ink">Uitnodiging ingetrokken</h1>
          <p className="mt-2 text-sm text-neutralx-600">Deze uitnodiging is niet meer geldig. Mail naar uitzendbureau@zekerflex.com voor een nieuwe.</p>
        </div>
      </div>
    );
  }

  const terug = `/uitnodiging/verkoper?token=${encodeURIComponent(token ?? "")}`;
  const registreer = new URLSearchParams({ email: invite.email, ...(invite.naam ? { name: invite.naam } : {}) });
  const bonus = Math.round(MODEL_C.bonusCents / 100);

  return (
    <div className="shell py-20 md:py-28">
      <div className="mx-auto max-w-lg">
        <p className="eyebrow text-brand-600">Persoonlijke uitnodiging</p>
        <h1 className="mt-3 font-display text-3xl font-bold text-ink md:text-4xl">Word verkoper voor ZekerFlex</h1>
        <p className="mt-4 text-neutralx-600">
          Je verdient € {bonus} per bedrijf dat jij aanbrengt, zodra dat bedrijf {MODEL_C.naGewerkteUren} goedgekeurde uren via ZekerFlex heeft laten werken. Geen
          uurloon en geen vaste uren: je werkt wanneer je wilt en wordt per lead betaald.
        </p>
        <div className="mt-6 rounded-2xl border border-hair bg-white p-5 shadow-card">
          <dl className="divide-y divide-hair text-sm">
            <div className="flex justify-between py-2">
              <dt className="text-neutralx-500">E-mail</dt>
              <dd className="font-medium text-ink">{invite.email}</dd>
            </div>
            <div className="flex justify-between py-2">
              <dt className="text-neutralx-500">Je dashboard</dt>
              <dd className="font-medium text-ink">zekerflex.com/partner</dd>
            </div>
          </dl>
        </div>
        {principal ? (
          <p className="mt-6 rounded-xl border border-hair bg-neutralx-50 p-4 text-sm text-neutralx-600">
            Je bent ingelogd als {principal.email}, maar deze uitnodiging is voor {invite.email}. Log uit en maak een account met dat e-mailadres, of
            vraag het beheer om de uitnodiging naar {principal.email} te sturen.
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
              , dan staat je verkoopdashboard direct aan.
            </p>
          </>
        )}
        <p className="mt-6 text-xs text-neutralx-400">
          In je dashboard staan je pitch, de vier stappen van eerste gesprek tot de eerste {MODEL_C.naGewerkteUren} uur, de uitnodiging die je een bedrijf per mail
          stuurt en de status van elke lead. Vragen? Mail uitzendbureau@zekerflex.com.
        </p>
      </div>
    </div>
  );
}
