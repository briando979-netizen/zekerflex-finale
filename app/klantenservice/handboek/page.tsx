import Link from "next/link";
import { getPrincipal } from "@/lib/auth";
import { Icoon } from "@/components/klantenservice/Icoon";
import { HANDBOEK } from "@/lib/klantenservice/model";
import { magKlantenservice } from "@/lib/klantenservice/toegang";

export const dynamic = "force-dynamic";

// /klantenservice/handboek: wat ZekerFlex is, hoe je antwoordt, de vaste antwoorden en wanneer je doorgeeft (lib/klantenservice/model.ts).
export default async function HandboekPage() {
  const principal = await getPrincipal();
  if (!principal || !(await magKlantenservice(principal))) {
    return (
      <main id="main" className="min-h-screen bg-paper-soft px-4 py-16">
        <div className="mx-auto max-w-md rounded-2xl border border-hair bg-white p-8 text-center shadow-card">
          <h1 className="font-display text-xl font-bold text-ink">Alleen voor medewerkers</h1>
          <Link href="/klantenservice" className="btn-primary mt-5 inline-block">Terug</Link>
        </div>
      </main>
    );
  }
  return (
    <div className="min-h-screen bg-paper-soft text-[13px] text-ink">
      <header className="flex h-14 items-center gap-3 bg-brand-600 px-4 text-white">
        <Link href="/klantenservice" className="flex h-9 w-9 items-center justify-center rounded-lg hover:bg-white/15" aria-label="Terug naar de inbox">
          <Icoon naam="terug" className="h-5 w-5" />
        </Link>
        <h1 className="font-display text-base font-bold">Handboek klantenservice</h1>
      </header>
      <main id="main" className="mx-auto max-w-3xl space-y-4 px-4 py-6">
        <p className="text-neutralx-600">Alles wat hier staat, mag je letterlijk tegen een klant zeggen. Staat iets er niet in? Beloof het dan niet, en geef het door aan ZekerFlex.</p>
        {HANDBOEK.map((deel) => (
          <section key={deel.titel} className="rounded-2xl border border-hair bg-white p-5 shadow-card">
            <h2 className="font-display text-base font-bold">{deel.titel}</h2>
            {deel.intro && <p className="mt-1 text-neutralx-600">{deel.intro}</p>}
            {deel.punten && (
              <ul className="mt-3 space-y-2">
                {deel.punten.map((p) => (
                  <li key={p} className="flex gap-2"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-brand-600" />{p}</li>
                ))}
              </ul>
            )}
            {deel.antwoorden && (
              <dl className="mt-3 divide-y divide-hair">
                {deel.antwoorden.map((a) => (
                  <div key={a.vraag} className="py-3">
                    <dt className="font-semibold">{a.vraag}</dt>
                    <dd className="mt-1 text-neutralx-700">{a.antwoord}</dd>
                  </div>
                ))}
              </dl>
            )}
          </section>
        ))}
      </main>
    </div>
  );
}
