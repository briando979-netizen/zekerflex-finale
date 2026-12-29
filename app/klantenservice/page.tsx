import Link from "next/link";
import { redirect } from "next/navigation";
import { getPrincipal, hasRole } from "@/lib/auth";
import { Inbox } from "@/components/klantenservice/Inbox";
import { isKlantenservice } from "@/lib/klantenservice/store";
import { magKlantenservice } from "@/lib/klantenservice/toegang";

export const dynamic = "force-dynamic";

// /klantenservice: de inbox met alle kanalen (components/klantenservice/Inbox.tsx). Geen medewerker: een uitleg, geen 403.
export default async function KlantenservicePage() {
  const principal = await getPrincipal();
  if (!principal) return null; // de layout stuurt al naar het inlogscherm
  if (!(await magKlantenservice(principal))) {
    // wel medewerker, adres nog niet bevestigd: eerst bevestigen, dan gaat de werkplek vanzelf open
    if (!principal.emailVerifiedAt && (await isKlantenservice(principal.userId))) redirect("/verifieer-email");
    return (
      <main id="main" className="min-h-screen bg-paper-soft px-4 py-16">
        <div className="mx-auto max-w-md rounded-2xl border border-hair bg-white p-8 text-center shadow-card">
          <h1 className="font-display text-xl font-bold text-ink">Klantenservice van ZekerFlex</h1>
          <p className="mt-2 text-sm text-neutralx-600">
            Deze werkplek is voor medewerkers van de klantenservice. Je account ({principal.email}) staat daar niet bij. Ben je uitgenodigd? Gebruik dan de link uit de mail, of vraag het beheer om de uitnodiging naar dit e-mailadres te sturen.
          </p>
          <Link href="/start" className="btn-primary mt-5 inline-block">
            Naar mijn eigen omgeving
          </Link>
        </div>
      </main>
    );
  }
  return <Inbox ik={{ userId: principal.userId, naam: principal.fullName, beheer: hasRole(principal, "PLATFORM_ADMIN") }} />;
}
