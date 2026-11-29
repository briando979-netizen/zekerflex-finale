import Link from "next/link";
import { getSiteT } from "@/lib/i18n/server";
import { AANBOD, aanbodHref, PIJLERS, WERK_ZOEKEN } from "@/lib/marketing/aanbod";
import { isNietFlexwerkPad, zichtbarePijlers } from "@/lib/marketing/flexwerk-only";

// "Waar ben je naar op zoek?" — vier pijlers plus een eigen ingang voor wie
// werk zoekt. Leest uit lib/marketing/aanbod.ts, dus een nieuw product staat
// hier vanzelf bij. Servercomponent: geen JavaScript in de browser.
// alleenFlexwerk: vlag `publiek-alleen-flexwerk` (de pagina leest hem) — aan = alleen de flexwerk-pijlers.
export async function AanbodKiezer({ id = "aanbod", titel, alleenFlexwerk = false }: { id?: string; titel?: string; alleenFlexwerk?: boolean }) {
  const tx = await getSiteT();
  const pijlers = zichtbarePijlers(PIJLERS, alleenFlexwerk);
  // vlag publiek-alleen-flexwerk: in "Ik zoek werk" vallen de verborgen klussen-links (Open klussen) weg; aanmelden blijft
  const werkZoeken = alleenFlexwerk ? WERK_ZOEKEN.filter((w) => !isNietFlexwerkPad(w.href)) : WERK_ZOEKEN;
  return (
    <section id={id} aria-labelledby={`${id}-titel`} className="relative scroll-mt-24 bg-paper">
      <div className="shell-4k py-8 md:py-10">
        <div className="max-w-2xl">
          <p className="eyebrow">{tx("Alles onder één dak")}</p>
          <h2 id={`${id}-titel`} className="mt-2 text-balance font-display text-2xl font-bold leading-tight tracking-tight text-ink md:text-[1.75rem]">
            {titel ?? tx("Waar ben je naar op zoek?")}
          </h2>
          <p className="mt-3 text-base leading-relaxed text-neutralx-600">
            {tx("ZekerFlex begon met flexwerk en is uitgegroeid tot één plek voor je hele bedrijf: personeel, je website en klanten, software voor jouw branche en je geldzaken. Met één account voor alles.")}
          </p>
        </div>

        <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {pijlers.map((p) => {
            const items = AANBOD.filter((a) => a.pijler === p.sleutel);
            return (
              <div key={p.sleutel} className="flex min-w-0 flex-col rounded-2xl border border-hair bg-white p-5 shadow-[0_1px_2px_rgba(10,18,14,0.04)]">
                <h3 className="font-display text-lg font-bold text-ink">
                  <Link href={`/aanbod#${p.sleutel}`} className="hover:underline">
                    {tx(p.naam)}
                  </Link>
                </h3>
                <p className="mt-1 text-sm leading-snug text-neutralx-600">{tx(p.kort)}</p>
                <ul className="mt-4 space-y-1.5 border-t border-hair pt-4 text-sm">
                  {items.map((a) => (
                    <li key={a.slug} className="flex min-w-0 items-baseline gap-2">
                      <span aria-hidden className="text-brand-500">→</span>
                      <Link href={aanbodHref(a)} className="min-w-0 font-medium text-ink hover:underline">
                        {tx(a.naam)}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}

          <div className="flex min-w-0 flex-col rounded-2xl bg-[#0C0E12] p-5 text-white sm:col-span-2 xl:col-span-1">
            <h3 className="font-display text-lg font-bold">
              <Link href="/voor-freelancers" className="hover:underline">
                {tx("Ik zoek werk")}
              </Link>
            </h3>
            <p className="mt-1 text-sm leading-snug text-white/70">{tx("Als flexwerker, uitzendkracht of zzp'er. Meedoen is gratis.")}</p>
            <ul className="mt-4 space-y-1.5 border-t border-white/10 pt-4 text-sm">
              {werkZoeken.map((w) => (
                <li key={w.href} className="flex items-baseline gap-2">
                  <span aria-hidden className="text-brand-mint">→</span>
                  <Link href={w.href} className="font-medium text-white hover:underline">
                    {tx(w.naam)}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <p className="mt-8">
          <Link href="/aanbod" className="text-sm font-semibold text-brand-600 hover:underline">
            {tx("Bekijk het hele aanbod →")}
          </Link>
        </p>
      </div>
    </section>
  );
}
