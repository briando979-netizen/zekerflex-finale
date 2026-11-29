"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { meldOntbreekt, meldVerstuurd } from "@/components/analytics/formulier";
import { useSiteT } from "@/components/marketing/SiteTaal";
import { vulInMet } from "@/lib/i18n/site";
import { aanvraagOntbreekt, type AanvraagKlus } from "@/lib/klusconcept/aanvraag";
import { KLUS_AANVRAAG_TEKSTEN as T } from "@/lib/marketing/klus-concept-teksten";

/**
 * /klus-plaatsen, onder de plaatsknop: "Liever zonder account? Wij zetten je klus voor je online" (lib/klusconcept/aanvraag.ts,
 * POST /api/klus-plaatsen/aanvraag). Alleen naam, bedrijf en een telefoonnummer of e-mailadres; de klus van het formulier gaat
 * mee. De knop staat altijd aan: ontbreekt er iets, dan zegt de melding wat (role="alert"), en dat meten we als code
 * (formulier "klus-aanvraag"). Een eigen <form>, buiten het websiteformulier van KlusConcept.
 */
const veldStijl = "mt-1 min-h-11 w-full rounded-xl border border-hair bg-paper px-4 text-base text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500";

export function KlusAanvraag({ klus, bedrijfVoorstel = "" }: { klus: AanvraagKlus; bedrijfVoorstel?: string }) {
  const tx = useSiteT();
  const [open, setOpen] = useState(false);
  const [naam, setNaam] = useState("");
  const [bedrijf, setBedrijf] = useState(bedrijfVoorstel);
  const [telefoon, setTelefoon] = useState("");
  const [email, setEmail] = useState("");
  const [extra, setExtra] = useState("");
  const [bezig, setBezig] = useState(false);
  const [fout, setFout] = useState<string | null>(null);
  const [klaar, setKlaar] = useState<string | null>(null);

  async function verstuur(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (bezig) return;
    const mist = aanvraagOntbreekt({ naam, bedrijf, telefoon, email });
    if (mist) {
      // de zinnen van aanvraagOntbreekt staan als vt() in lib/marketing/klus-concept-teksten.ts (tests/klusconcept.test.ts bewaakt dat)
      setFout(tx(mist.tekst));
      meldOntbreekt("klus-aanvraag", mist.veld);
      return;
    }
    setBezig(true);
    setFout(null);
    try {
      const r = await fetch("/api/klus-plaatsen/aanvraag", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ naam, bedrijf, telefoon, email, extra, klus }),
      });
      const d = (await r.json().catch(() => null)) as { error?: { message?: string } } | null;
      if (!r.ok) {
        setFout(d?.error?.message ?? tx(T.versturenMislukt));
        return;
      }
      meldVerstuurd("klus-aanvraag");
      setKlaar(tx(T.dank, { naam: naam.trim() }));
    } catch {
      setFout(tx(T.geenVerbinding));
    } finally {
      setBezig(false);
    }
  }

  if (klaar) {
    return (
      <p role="status" className="mt-5 rounded-2xl bg-mintwash p-4 text-sm font-medium text-brand-700">
        {klaar}
      </p>
    );
  }

  if (!open) {
    return (
      <div className="mt-5 border-t border-hair pt-5">
        <p className="text-sm font-semibold text-ink">{tx(T.liever)}</p>
        <p className="mt-1 text-sm text-neutralx-600">{tx(T.laatAchter)}</p>
        <button type="button" data-track="klus-aanvraag-open" onClick={() => setOpen(true)} className="btn-ghost mt-3 w-full">
          {tx(T.zetOnline)}
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={(e) => void verstuur(e)} noValidate className="mt-5 space-y-3 border-t border-hair pt-5" data-track-ctx="stap=klus-aanvraag">
      <p className="text-sm font-semibold text-ink">{tx(T.kop)}</p>
      <p className="text-sm text-neutralx-600">{tx(T.klusGaatMee)}</p>
      <div>
        <label htmlFor="aanvraag-naam" className="block text-sm font-medium text-ink">
          {tx(T.naam)}
        </label>
        <input id="aanvraag-naam" name="naam" autoComplete="name" value={naam} onChange={(e) => setNaam(e.target.value)} className={veldStijl} />
      </div>
      <div>
        <label htmlFor="aanvraag-bedrijf" className="block text-sm font-medium text-ink">
          {tx(T.bedrijf)}
        </label>
        <input id="aanvraag-bedrijf" name="bedrijf" autoComplete="organization" value={bedrijf} onChange={(e) => setBedrijf(e.target.value)} className={veldStijl} />
      </div>
      <div>
        <label htmlFor="aanvraag-telefoon" className="block text-sm font-medium text-ink">
          {tx(T.telefoon)}
        </label>
        <input id="aanvraag-telefoon" name="telefoon" type="tel" autoComplete="tel" inputMode="tel" value={telefoon} onChange={(e) => setTelefoon(e.target.value)} className={veldStijl} />
      </div>
      <div>
        <label htmlFor="aanvraag-email" className="block text-sm font-medium text-ink">
          {tx(T.email)}
        </label>
        <input id="aanvraag-email" name="email" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={veldStijl} />
      </div>
      {/* botveld: onzichtbaar voor mensen en schermlezers; een bot vult het in */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor="aanvraag-extra">Laat dit veld leeg</label>
        <input id="aanvraag-extra" name="extra" tabIndex={-1} autoComplete="off" value={extra} onChange={(e) => setExtra(e.target.value)} />
      </div>
      {fout ? (
        <p role="alert" className="text-sm font-medium text-crit">
          {fout}
        </p>
      ) : null}
      <button type="submit" data-track="klus-aanvraag-stuur" disabled={bezig} className="btn-primary w-full disabled:opacity-50">
        {bezig ? tx(T.geduld) : tx(T.stuur)}
      </button>
      <p className="text-xs leading-relaxed text-neutralx-500">
        {vulInMet(tx(T.privacy), {
          privacy: (
            <Link href="/privacy" className="underline">
              {tx(T.privacyverklaring)}
            </Link>
          ),
        })}
      </p>
    </form>
  );
}
