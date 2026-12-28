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
 *
 * Wat iemand typt blijft op dit apparaat bewaard (24 dec 2026): wie wegklikt of naar een andere pagina met dit formulier gaat, vindt
 * zijn naam, bedrijf, nummer en vraag terug. Na versturen is het weg; ouder dan een week telt niet meer. Het botveld bewaren we nooit.
 */
const BEWAAR_SLEUTEL = "zf:snelle-aanvraag";
const BEWAAR_MS = 7 * 24 * 60 * 60 * 1000;
const tekstVan = (v: unknown, max: number): string => (typeof v === "string" ? v.slice(0, max) : "");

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

  // terugzetten wat hier eerder is getypt (na het eerste tekenen: de server kent de opslag van de browser niet)
  const [geladen, setGeladen] = useState(false);
  useEffect(() => {
    try {
      const d = JSON.parse(localStorage.getItem(BEWAAR_SLEUTEL) ?? "null") as Record<string, unknown> | null;
      if (d && typeof d.op === "number" && Date.now() - d.op < BEWAAR_MS) {
        setNaam(tekstVan(d.naam, AANVRAAG_MAX.naam));
        setBedrijf(tekstVan(d.bedrijf, AANVRAAG_MAX.bedrijf));
        setTelefoon(tekstVan(d.telefoon, AANVRAAG_MAX.telefoon));
        setEmail(tekstVan(d.email, AANVRAAG_MAX.email));
        setWat(tekstVan(d.wat, AANVRAAG_MAX.omschrijving));
      } else if (d) {
        localStorage.removeItem(BEWAAR_SLEUTEL);
      }
    } catch {
      /* opslag geblokkeerd of onleesbaar: het formulier begint gewoon leeg */
    }
    setGeladen(true);
  }, []);

  // bewaren bij elke wijziging, pas nadat het terugzetten klaar is (anders schrijft het lege begin de bewaarde tekst weg)
  useEffect(() => {
    if (!geladen || klaar !== null) return;
    try {
      if (naam || bedrijf || telefoon || email || wat) {
        localStorage.setItem(BEWAAR_SLEUTEL, JSON.stringify({ naam, bedrijf, telefoon, email, wat, op: Date.now() }));
      } else {
        localStorage.removeItem(BEWAAR_SLEUTEL);
      }
    } catch {
      /* opslag vol of geblokkeerd: versturen werkt gewoon */
    }
  }, [geladen, klaar, naam, bedrijf, telefoon, email, wat]);

  // de vaste knop op de telefoon (24 dec 2026): de inhuurpagina's zijn 14 tot 17 schermen lang en het formulier staat op één plek.
  // Zodra iemand voorbij het eerste scherm is en het formulier niet in beeld staat, blijft de aanvraag één tik weg.
  const [inBeeld, setInBeeld] = useState(true);
  const [gescrold, setGescrold] = useState(false);
  useEffect(() => {
    const el = kaart.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const kijker = new IntersectionObserver((items) => setInBeeld(items.some((i) => i.isIntersecting)), { threshold: 0 });
    kijker.observe(el);
    const meet = () => setGescrold(window.scrollY > 400);
    meet();
    window.addEventListener("scroll", meet, { passive: true });
    return () => {
      kijker.disconnect();
      window.removeEventListener("scroll", meet);
    };
  }, []);

  function naarFormulier() {
    kaart.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    // pas na het schuiven het veld kiezen: anders springt de pagina in één keer en komt het toetsenbord over de kop
    window.setTimeout(() => naamVeld.current?.focus({ preventScroll: true }), 600);
  }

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
      try {
        localStorage.removeItem(BEWAAR_SLEUTEL);
      } catch {
        /* niets te wissen */
      }
      setKlaar(naam.trim());
    } catch {
      setFout(tx(K.geenVerbinding));
    } finally {
      setBezig(false);
    }
  }

  return (
    <div ref={kaart} className="w-full max-w-2xl scroll-mt-24 rounded-3xl border border-hair bg-white p-5 shadow-sm md:p-6">
      {!inBeeld && gescrold && klaar === null ? (
        // links van de chatknop (rechtsonder, 56 px): de knop valt er nooit overheen
        <button
          type="button"
          onClick={naarFormulier}
          data-track="snelle-aanvraag-vaste-knop"
          className="btn-primary fixed bottom-5 left-4 right-[92px] z-30 min-h-12 text-base shadow-lg sm:hidden"
          style={{ marginBottom: "env(safe-area-inset-bottom)" }}
        >
          {tx(T.vasteKnop)}
        </button>
      ) : null}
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
