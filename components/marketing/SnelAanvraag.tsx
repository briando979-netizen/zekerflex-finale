"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { trackEvent } from "@/components/analytics/AnalyticsBeacon";
import { meldOntbreekt, meldVerstuurd } from "@/components/analytics/formulier";
import { useSiteT } from "@/components/marketing/SiteTaal";
import { vulInMet } from "@/lib/i18n/site";
import { AANVRAAG_MAX, aanvraagOntbreekt } from "@/lib/klusconcept/aanvraag";
import { KLUS_AANVRAAG_TEKSTEN as K } from "@/lib/marketing/klus-concept-teksten";
import { SNEL_AANVRAAG_TEKSTEN as T } from "@/lib/marketing/snel-aanvraag-teksten";

/**
 * "Personeel nodig? Laat je nummer achter": de lichte weg voor een bedrijf dat geen klus wil samenstellen (22 dec 2026). Gemeten over
 * 28 dagen: 242 bezoeken aan /klus-plaatsen, 5 vulden iets in, 0 aanvragen. Alleen naam, bedrijf en telefoon of e-mail, plus een vrij
 * veld; het gaat naar dezelfde route als "Liever zonder account?" (POST /api/klus-plaatsen/aanvraag, lib/klusconcept/aanvraag.ts) met
 * `bron`, het pad van de pagina. Dezelfde regels als KlusAanvraag: de knop staat altijd aan, ontbreekt er iets dan zegt de melding wat
 * (role="alert"), en dat meten we als code (formulier "snelle-aanvraag"). Het telefoonnummer komt van de server (SITE.phone), nooit
 * overgetypt. Gebruik het via SnelAanvraagBlok: dat geeft de vertaalde zinnen en het nummer mee.
 */
const veldStijl = "mt-1 min-h-11 w-full rounded-xl border border-hair bg-paper px-4 text-base text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand-500";

export function SnelAanvraag({
  bron,
  plaats = "",
  functie = "",
  nummer,
  nummerHref,
}: {
  /** het pad van de pagina waar het formulier staat, bijv. "/bedrijven" */
  bron: string;
  /** de stad van de pagina; gaat mee in de notitie aan sales */
  plaats?: string | undefined;
  /** de branche of functie van de pagina; gaat mee in de notitie aan sales */
  functie?: string | undefined;
  /** het telefoonnummer zoals de site het toont (SITE.phone) en de tel:-link (SITE.phoneHref) */
  nummer: string;
  nummerHref: string;
}) {
  const tx = useSiteT();
  const kaart = useRef<HTMLDivElement>(null);
  const naamVeld = useRef<HTMLInputElement>(null);
  const bedrijfVeld = useRef<HTMLInputElement>(null);
  const telefoonVeld = useRef<HTMLInputElement>(null);
  const [naam, setNaam] = useState("");
  const [bedrijf, setBedrijf] = useState("");
  const [telefoon, setTelefoon] = useState("");
  const [email, setEmail] = useState("");
  const [wat, setWat] = useState("");
  const [extra, setExtra] = useState("");
  const [bezig, setBezig] = useState(false);
  const [fout, setFout] = useState<string | null>(null);
  const [foutVeld, setFoutVeld] = useState<"naam" | "bedrijf" | "contact" | null>(null);
  const [klaar, setKlaar] = useState<string | null>(null);

  // meten: één keer per paginabezoek, zodra de kaart echt in beeld komt (het label draagt het pad van de pagina mee)
  useEffect(() => {
    const el = kaart.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const kijker = new IntersectionObserver(
      (items) => {
        if (!items.some((i) => i.isIntersecting)) return;
        trackEvent("INTERACTION", "snelle-aanvraag-getoond");
        kijker.disconnect();
      },
      { threshold: 0.25 },
    );
    kijker.observe(el);
    return () => kijker.disconnect();
  }, []);

  async function verstuur(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (bezig) return;
    const mist = aanvraagOntbreekt({ naam, bedrijf, telefoon, email });
    if (mist) {
      // de zinnen van aanvraagOntbreekt staan als vt() in lib/marketing/klus-concept-teksten.ts (tests/klusconcept.test.ts bewaakt dat)
      setFout(tx(mist.tekst));
      setFoutVeld(mist.veld);
      meldOntbreekt("snelle-aanvraag", mist.veld);
      (mist.veld === "naam" ? naamVeld : mist.veld === "bedrijf" ? bedrijfVeld : telefoonVeld).current?.focus();
      return;
    }
    setBezig(true);
    setFout(null);
    setFoutVeld(null);
    try {
      const r = await fetch("/api/klus-plaatsen/aanvraag", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          naam,
          bedrijf,
          telefoon,
          email,
          extra,
          bron,
          klus: { functie: functie.slice(0, AANVRAAG_MAX.functie), plaats: plaats.slice(0, AANVRAAG_MAX.plaats), omschrijving: wat.trim() },
        }),
      });
      const d = (await r.json().catch(() => null)) as { error?: { message?: string } } | null;
      if (!r.ok) {
        setFout(d?.error?.message ?? tx(K.versturenMislukt));
        return;
      }
      meldVerstuurd("snelle-aanvraag");
      setKlaar(naam.trim());
    } catch {
      setFout(tx(K.geenVerbinding));
    } finally {
      setBezig(false);
    }
  }

  return (
    <div ref={kaart} className="w-full max-w-2xl rounded-3xl border border-hair bg-white p-5 shadow-sm md:p-6">
      {klaar !== null ? (
        <div role="status" className="space-y-2 rounded-2xl bg-mintwash p-4 text-brand-700">
          <p className="text-base font-semibold">{tx(T.dank, { naam: klaar })}</p>
          <p className="text-sm">{tx(T.watNu)}</p>
        </div>
      ) : (
        <>
          <h2 className="font-display text-xl font-bold leading-snug text-ink md:text-2xl">
            {plaats ? tx(T.kopPlaats, { plaats }) : tx(T.kop)}
          </h2>
          <p className="mt-1.5 text-sm text-neutralx-600">{tx(T.belofte)}</p>
          <form
            onSubmit={(e) => void verstuur(e)}
            noValidate
            className="mt-4 space-y-3"
            data-track-ctx="stap=snelle-aanvraag"
            // de velden en de knop liggen op de telefoon nooit onder de chatknop rechtsonder (lib/marketing/chatknop-vrij.ts)
            data-chatknop-velden=""
          >
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor="snel-naam" className="block text-sm font-medium text-ink">
                  {tx(K.naam)}
                </label>
                <input
                  ref={naamVeld}
                  id="snel-naam"
                  name="naam"
                  data-track="snelle-aanvraag-naam"
                  autoComplete="name"
                  maxLength={AANVRAAG_MAX.naam}
                  value={naam}
                  onChange={(e) => setNaam(e.target.value)}
                  aria-invalid={foutVeld === "naam" ? true : undefined}
                  aria-describedby={foutVeld === "naam" ? "snel-fout" : undefined}
                  className={veldStijl}
                />
              </div>
              <div>
                <label htmlFor="snel-bedrijf" className="block text-sm font-medium text-ink">
                  {tx(K.bedrijf)}
                </label>
                <input
                  ref={bedrijfVeld}
                  id="snel-bedrijf"
                  name="bedrijf"
                  data-track="snelle-aanvraag-bedrijf"
                  autoComplete="organization"
                  maxLength={AANVRAAG_MAX.bedrijf}
                  value={bedrijf}
                  onChange={(e) => setBedrijf(e.target.value)}
                  aria-invalid={foutVeld === "bedrijf" ? true : undefined}
                  aria-describedby={foutVeld === "bedrijf" ? "snel-fout" : undefined}
                  className={veldStijl}
                />
              </div>
              <div>
                <label htmlFor="snel-telefoon" className="block text-sm font-medium text-ink">
                  {tx(K.telefoon)}
                </label>
                <input
                  ref={telefoonVeld}
                  id="snel-telefoon"
                  name="telefoon"
                  data-track="snelle-aanvraag-telefoon"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  maxLength={AANVRAAG_MAX.telefoon}
                  value={telefoon}
                  onChange={(e) => setTelefoon(e.target.value)}
                  aria-invalid={foutVeld === "contact" ? true : undefined}
                  aria-describedby={foutVeld === "contact" ? "snel-fout" : undefined}
                  className={veldStijl}
                />
              </div>
              <div>
                <label htmlFor="snel-email" className="block text-sm font-medium text-ink">
                  {tx(K.email)}
                </label>
                <input
                  id="snel-email"
                  name="email"
                  data-track="snelle-aanvraag-email"
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  maxLength={AANVRAAG_MAX.email}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  aria-invalid={foutVeld === "contact" ? true : undefined}
                  aria-describedby={foutVeld === "contact" ? "snel-fout" : undefined}
                  className={veldStijl}
                />
              </div>
            </div>
            <div>
              <label htmlFor="snel-wat" className="block text-sm font-medium text-ink">
                {tx(T.watLabel)} <span className="font-normal text-neutralx-500">{tx(T.niet)}</span>
              </label>
              <textarea
                id="snel-wat"
                name="wat"
                data-track="snelle-aanvraag-wat"
                rows={2}
                maxLength={AANVRAAG_MAX.omschrijving}
                value={wat}
                onChange={(e) => setWat(e.target.value)}
                placeholder={tx(T.watVoorbeeld)}
                className={`${veldStijl} py-2.5`}
              />
            </div>
            {/* botveld: onzichtbaar voor mensen en schermlezers; een bot vult het in */}
            <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
              <label htmlFor="snel-extra">Laat dit veld leeg</label>
              <input id="snel-extra" name="extra" tabIndex={-1} autoComplete="off" value={extra} onChange={(e) => setExtra(e.target.value)} />
            </div>
            {fout ? (
              <p id="snel-fout" role="alert" className="text-sm font-medium text-crit">
                {fout}
              </p>
            ) : null}
            <button type="submit" data-track="snelle-aanvraag-stuur" disabled={bezig} className="btn-primary min-h-12 w-full text-base disabled:opacity-50">
              {bezig ? tx(K.geduld) : tx(T.stuur)}
            </button>
            <p className="text-xs leading-relaxed text-neutralx-500">
              {vulInMet(tx(T.privacy), {
                privacy: (
                  <Link href="/privacy" className="underline">
                    {tx(K.privacyverklaring)}
                  </Link>
                ),
              })}
            </p>
          </form>
        </>
      )}
      <div className="mt-5 border-t border-hair pt-4">
        <p className="text-sm font-semibold text-ink">{tx(T.belKop)}</p>
        <a href={nummerHref} data-track="snelle-aanvraag-bel" className="btn-ghost mt-2 min-h-11 w-full sm:w-auto">
          <span aria-hidden>📞</span> {tx(T.bel, { nummer })}
        </a>
        <p className="mt-2 text-xs text-neutralx-500">{tx(T.ai)}</p>
      </div>
    </div>
  );
}
