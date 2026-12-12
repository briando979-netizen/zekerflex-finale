import type { Metadata } from "next";
import Link from "next/link";
import { getPrincipal } from "@/lib/auth";
import { getLocale } from "@/lib/i18n/server";
import { BedrijfRegistreren } from "@/components/partner/BedrijfRegistreren";
import { UitnodigKnop } from "@/components/partner/UitnodigKnop";
import { MODEL_B, MODEL_C, euro, laatsteMaanden, leadControle, maandLabel, uren, type BedrijfStatus } from "@/lib/sales-partners/model";
import { partnerOverzicht } from "@/lib/sales-partners/overzicht";
import { isSalesPartner } from "@/lib/sales-partners/store";
import { PARTNER_TEKSTEN, partnerTaal, vulIn } from "@/lib/sales-partners/teksten";
import { voorPartner } from "@/lib/zaken/model";
import { alleZaken } from "@/lib/zaken/store";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Partnerdashboard", robots: { index: false, follow: false } };

// Kleur per status (één kleur = één betekenis): blauw gepland, groen actief, rood probleem
const STATUS_KLEUR: Record<BedrijfStatus, string> = {
  geregistreerd: "bg-neutralx-100 text-neutralx-600",
  aangemeld: "bg-plan/10 text-plan",
  actief: "bg-brand-500/10 text-brand-700",
  afgewezen: "bg-crit/10 text-crit",
};

// Het partnerdashboard in het Nederlands of het Engels (lib/sales-partners/teksten.ts, taalknop in de layout).
export default async function PartnerDashboard() {
  const taal = partnerTaal(await getLocale());
  const tx = PARTNER_TEKSTEN[taal];
  const datum = (iso: string) => new Date(iso).toLocaleDateString(tx.dateLocale, { timeZone: "Europe/Amsterdam", day: "numeric", month: "long", year: "numeric" });

  const principal = await getPrincipal();
  if (!principal || !(await isSalesPartner(principal.userId))) {
    return (
      <div className="rounded-2xl border border-hair bg-white p-6">
        <h1 className="font-display text-2xl font-bold text-ink">{tx.titel}</h1>
        <p className="mt-2 text-sm text-neutralx-600">
          {tx.geenPartner}{" "}
          <a href="mailto:uitzendbureau@zekerflex.com" className="font-semibold text-brand-600 underline">
            uitzendbureau@zekerflex.com
          </a>
          .
        </p>
        <Link href="/start" className="mt-4 inline-flex min-h-11 items-center rounded-lg bg-brand-500 px-4 text-sm font-semibold text-white">
          {tx.naarApp}
        </Link>
      </div>
    );
  }

  const { rijen, kpi } = await partnerOverzicht(principal.userId);
  // de zaken van de klantenservice van de eigen, gekoppelde bedrijven: nummer, soort en stand, nooit de inhoud
  const bedrijfNaam = new Map(rijen.filter((r) => r.bedrijf.tenantId && !r.bedrijf.afgewezenOp).map((r) => [r.bedrijf.tenantId as string, r.bedrijf.bedrijfsnaam]));
  const zaken = bedrijfNaam.size === 0 ? [] : voorPartner(await alleZaken().catch(() => []), new Set(bedrijfNaam.keys())).slice(0, 50);
  const kaarten = [
    { label: tx.kpi.bedrijven, waarde: String(kpi.bedrijven) },
    { label: tx.kpi.actief, waarde: String(kpi.actief) },
    { label: tx.kpi.uren, waarde: uren(kpi.minuten) },
    {
      label: tx.kpi.commissie,
      waarde: euro(kpi.verdiendCents),
      sub: vulIn(tx.kpi.commissieSub, { klaar: euro(kpi.uitbetaalbaarCents), wacht: euro(Math.max(0, kpi.verdiendCents - kpi.uitbetaalbaarCents)) }),
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold uppercase tracking-tight text-ink">{tx.titel}</h1>
        <span className="mt-1 block h-1 w-20 rounded-full bg-gradient-to-r from-brand-500 to-brand-mint" />
        <p className="mt-2 max-w-2xl text-sm text-neutralx-500">{tx.intro}</p>
      </div>

      <section aria-label={tx.titel} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {kaarten.map((k) => (
          <div key={k.label} className="rounded-2xl border border-hair bg-white p-5">
            <p className="text-sm text-neutralx-600">{k.label}</p>
            <p className="num mt-1 font-display text-3xl font-bold text-ink">{k.waarde}</p>
            {k.sub && <p className="mt-1 text-xs text-neutralx-500">{k.sub}</p>}
          </div>
        ))}
      </section>

      <section className="grid gap-3 lg:grid-cols-2">
        <div className="rounded-2xl border border-hair bg-white p-5 sm:p-6">
          <h2 className="font-display text-lg font-semibold text-ink">{tx.hoeTitel}</h2>
          <ol className="mt-3 space-y-3">
            {tx.hoeStappen.map((stap, i) => (
              <li key={stap} className="flex gap-3 text-sm text-neutralx-600">
                <span className="num flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-500/10 text-xs font-bold text-brand-700">{i + 1}</span>
                <span>{stap}</span>
              </li>
            ))}
          </ol>
        </div>
        <div className="rounded-2xl border border-hair bg-white p-5 sm:p-6">
          <h2 className="font-display text-lg font-semibold text-ink">{tx.regelsTitel}</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm text-neutralx-600">
            {tx.regels.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </div>
      </section>

      <section className="rounded-2xl border border-hair bg-white p-5 sm:p-6">
        <h2 className="font-display text-lg font-semibold text-ink">{tx.gids.titel}</h2>
        <div className="mt-4 grid gap-6 lg:grid-cols-2">
          <div>
            <h3 className="text-sm font-semibold text-ink">{tx.gids.watTitel}</h3>
            <ul className="mt-2 space-y-2 text-sm text-neutralx-600">
              {tx.gids.wat.map((z) => (
                <li key={z}>{z}</li>
              ))}
            </ul>
            <h3 className="mt-5 text-sm font-semibold text-ink">{tx.gids.pitchTitel}</h3>
            <p className="mt-1 text-xs text-neutralx-500">{tx.gids.pitchUitleg}</p>
            <blockquote className="mt-2 rounded-xl border-l-4 border-brand-500 bg-brand-500/5 p-3 text-sm italic text-ink">
              {vulIn(tx.gids.pitch, { naam: principal.fullName.split(" ")[0] ?? principal.fullName, plaats: "…" })}
            </blockquote>
          </div>
          <div>
            <h3 className="text-sm font-semibold text-ink">{tx.gids.fasesTitel}</h3>
            <ol className="mt-2 space-y-3">
              {tx.gids.fases.map((f, i) => (
                <li key={f.titel} className="flex gap-3 text-sm">
                  <span className="num flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-500 text-xs font-bold text-white">{i + 1}</span>
                  <span>
                    <span className="font-semibold text-ink">{f.titel.replace(/^\d+\.\s*/, "")}</span>
                    <span className="block text-neutralx-600">{f.tekst}</span>
                  </span>
                </li>
              ))}
            </ol>
            <h3 className="mt-5 text-sm font-semibold text-ink">{tx.gids.magTitel}</h3>
            <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-neutralx-600">
              {tx.gids.mag.map((z) => (
                <li key={z}>{z}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-hair bg-white p-5 sm:p-6">
        <h2 className="font-display text-lg font-semibold text-ink">{tx.formTitel}</h2>
        <p className="mt-1 text-sm text-neutralx-600">{tx.formUitleg}</p>
        <BedrijfRegistreren texts={tx.formulier} />
      </section>

      <section className="rounded-2xl border border-hair bg-white p-5 sm:p-6">
        <h2 className="font-display text-lg font-semibold text-ink">{tx.tabelTitel}</h2>
        {rijen.length === 0 ? (
          <p className="mt-2 text-sm text-neutralx-600">{tx.tabelLeeg}</p>
        ) : (
          <div className="relative mt-3 overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-neutralx-500">
                <tr>
                  <th className="py-2 pr-3 font-semibold">{tx.kop.bedrijf}</th>
                  <th className="py-2 pr-3 font-semibold">{tx.kop.status}</th>
                  <th className="py-2 pr-3 font-semibold">{tx.kop.model}</th>
                  <th className="py-2 pr-3 font-semibold">{tx.kopControle}</th>
                  <th className="py-2 pr-3 text-right font-semibold">{tx.kop.uren}</th>
                  <th className="py-2 text-right font-semibold">{tx.kop.verdiend}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hair">
                {rijen.map(({ bedrijf: b, uitkomst: u }) => (
                  <tr key={b.id} className="align-top">
                    <td className="py-3 pr-3">
                      <p className="font-semibold text-ink">{b.bedrijfsnaam}</p>
                      <p className="text-xs text-neutralx-500">
                        {b.contactnaam} · {vulIn(tx.geregistreerdOp, { datum: datum(b.aangemaaktOp) })}
                      </p>
                    </td>
                    <td className="py-3 pr-3">
                      <span className={`inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${STATUS_KLEUR[u.status]}`} title={tx.statusUitleg[u.status]}>
                        {u.status === "geregistreerd" && b.uitgenodigdOp ? tx.statusUitgenodigd : tx.statusLabel[u.status]}
                      </span>
                      {u.status === "afgewezen" && b.afwijsReden && <p className="mt-1 text-xs text-neutralx-500">{b.afwijsReden}</p>}
                      {u.status === "geregistreerd" && b.uitgenodigdOp && <p className="mt-1 text-xs text-neutralx-500">{vulIn(tx.uitnodiging.verstuurdOp, { datum: datum(b.uitgenodigdOp) })}</p>}
                      {u.status === "geregistreerd" && (
                        <UitnodigKnop
                          bedrijfId={b.id}
                          email={b.email}
                          herinnering={Boolean(b.uitgenodigdOp)}
                          texts={{ knop: tx.uitnodiging.knop, herinnering: tx.uitnodiging.herinnering, bezig: tx.uitnodiging.bezig, gelukt: tx.uitnodiging.gelukt, mislukt: tx.formulier.mislukt }}
                        />
                      )}
                    </td>
                    <td className="py-3 pr-3">
                      <p className="text-ink">{tx.modelKort[b.model]}</p>
                      {b.model === "A" && u.modelAEinde && <p className="text-xs text-neutralx-500">{vulIn(tx.tot, { datum: datum(u.modelAEinde) })}</p>}
                      {b.model === "B" && u.status === "actief" && u.verdiendCents === 0 && (
                        <p className="text-xs text-neutralx-500">{vulIn(tx.betaaldeUrenVan, { uren: uren(u.betaaldeMinuten), n: MODEL_B.naBetaaldeUren })}</p>
                      )}
                      {b.model === "C" && u.status === "actief" && u.verdiendCents === 0 && (
                        <p className="text-xs text-neutralx-500">{vulIn(tx.gewerkteUrenVan, { uren: uren(u.minuten), n: MODEL_C.naGewerkteUren })}</p>
                      )}
                      {b.model === "C" && u.verdiendCents > 0 && <p className="text-xs font-semibold text-brand-700">{tx.leadGeldig}</p>}
                    </td>
                    <td className="py-3 pr-3">
                      {(() => {
                        const punten = leadControle(b, u);
                        return punten.length === 0 ? (
                          <span className="inline-flex rounded-full bg-brand-500/10 px-2.5 py-1 text-xs font-semibold text-brand-700">{tx.uitnodiging.kloptAlles}</span>
                        ) : (
                          <ul className="space-y-0.5 text-xs text-neutralx-600">
                            {punten.map((pnt) => (
                              <li key={pnt}>• {tx.uitnodiging.punt[pnt]}</li>
                            ))}
                          </ul>
                        );
                      })()}
                    </td>
                    <td className="num py-3 pr-3 text-right text-ink">
                      {uren(u.minuten)}
                      {u.gratisMinuten > 0 && <p className="text-xs font-normal text-neutralx-500">{vulIn(tx.gratisUren, { uren: uren(u.gratisMinuten) })}</p>}
                    </td>
                    <td className="num py-3 text-right">
                      <p className="font-semibold text-ink">{euro(u.verdiendCents)}</p>
                      {u.verdiendCents > 0 && <p className="text-xs text-neutralx-500">{vulIn(tx.uitbetaalbaar, { bedrag: euro(u.uitbetaalbaarCents) })}</p>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-hair bg-white p-5 sm:p-6">
        <h2 className="font-display text-lg font-semibold text-ink">{tx.zaken.titel}</h2>
        <p className="mt-1 text-sm text-neutralx-600">{tx.zaken.uitleg}</p>
        {zaken.length === 0 ? (
          <p className="mt-3 text-sm text-neutralx-600">{tx.zaken.leeg}</p>
        ) : (
          <div className="relative mt-3 overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="text-xs uppercase tracking-wide text-neutralx-500">
                <tr>
                  <th className="py-2 pr-3 font-semibold">{tx.zaken.nummer}</th>
                  <th className="py-2 pr-3 font-semibold">{tx.zaken.bedrijf}</th>
                  <th className="py-2 pr-3 font-semibold">{tx.zaken.soort}</th>
                  <th className="py-2 pr-3 font-semibold">{tx.zaken.stand}</th>
                  <th className="py-2 font-semibold">{tx.zaken.geopend}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hair">
                {zaken.map((z) => (
                  <tr key={z.nummer}>
                    <td className="num py-3 pr-3 font-semibold text-ink">{z.nummer}</td>
                    <td className="py-3 pr-3 text-ink">{bedrijfNaam.get(z.tenantId) ?? ""}</td>
                    <td className="py-3 pr-3 text-neutralx-600">{tx.zaken.bron[z.bron]}</td>
                    <td className="py-3 pr-3 text-neutralx-600">{tx.zaken.status[z.status]}</td>
                    <td className="py-3 text-neutralx-600">{datum(z.aangemaaktOp)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-hair bg-white p-5 sm:p-6">
        <h2 className="font-display text-lg font-semibold text-ink">{tx.exportTitel}</h2>
        <p className="mt-1 text-sm text-neutralx-600">{tx.exportUitleg}</p>
        <form method="get" action="/api/partner/export" className="mt-3 flex flex-wrap items-end gap-3">
          <div>
            <label htmlFor="export-maand" className="block text-xs font-semibold text-neutralx-600">
              {tx.maand}
            </label>
            <select id="export-maand" name="maand" className="mt-1 min-h-11 rounded-lg border border-hairstrong bg-white px-3 text-sm text-ink">
              {laatsteMaanden(new Date()).map((m) => (
                <option key={m} value={m}>
                  {maandLabel(m, taal)}
                </option>
              ))}
            </select>
          </div>
          <button className="min-h-11 rounded-lg border border-brand-500 px-4 text-sm font-semibold text-brand-700 hover:bg-brand-500/10">{tx.download}</button>
        </form>
      </section>
    </div>
  );
}
