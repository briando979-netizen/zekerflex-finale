"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Portal } from "@/components/chat/Portal";
import { useDialog } from "@/components/app/useDialog";
import { useFT } from "@/components/i18n/useFT";
import { reageerStapHref, type ReageerStap } from "@/lib/onboarding/laat-weten";

/**
 * Wat een werker onderaan een klus ziet als hij nog niet mag reageren. Alleen weergave: de
 * echte poort blijft de server (payoutEligibility, werkrecht); `reden` is de zin die de server gaf.
 */
export function ReageerBlokSheet({ reden, stap, onClose }: { reden: string; stap: ReageerStap; onClose: () => void }) {
  const t = useFT().reageerBlok;
  const ref = useDialog(true, onClose);
  const stapTekst = stap === "anders" ? null : t[stap];
  // Zonder goedgekeurd ID precies de sheet van YoungOnes (21 nov): kop "REAGEER OP DEZE KLUS", één gele melding
  // "Je moet jouw ID-check nog afronden." en de knop "Check ID" (de ID-controle staat op /dashboard/verificatie).
  const idCheck = stap === "identiteit";
  // Een uitzendkracht op een freelance klus (21 nov): er ontbreekt niets aan de aanmelding, alleen de werkvorm past niet.
  const werkvorm = stap === "werkvorm";
  // De machtiging om te factureren is ingetrokken (16 dec 2026): er ontbreekt niets aan de aanmelding, de werker geeft de machtiging opnieuw.
  const machtiging = stap === "machtiging";

  return (
    <Portal>
      <div className="fixed inset-0 z-[75] flex items-end justify-center bg-ink/50" onClick={onClose}>
        <div
          ref={ref}
          role="dialog"
          aria-modal="true"
          aria-labelledby="reageer-blok-titel"
          className="w-full max-w-md rounded-t-2xl bg-white pb-[env(safe-area-inset-bottom)] shadow-lift"
          onClick={(e) => e.stopPropagation()}
        >
          <h2 className="border-b border-hair px-5 py-4 text-center font-display text-lg font-bold uppercase tracking-tight text-ink">
            {t.eyebrow}
          </h2>
          {werkvorm ? (
            <BtwStap onClose={onClose} />
          ) : (
          <>
          <div className="space-y-4 px-5 pb-2 pt-5">
            <div role="alert" className="rounded-xl border border-warn/40 bg-warn/5 px-4 py-3">
              <p id="reageer-blok-titel" className="font-display text-base font-bold text-ink">{idCheck ? t.idTitel : werkvorm ? t.werkvormTitel : machtiging ? t.machtigingTitel : t.titel}</p>
              {!idCheck && !werkvorm && !machtiging && stapTekst ? <p className="mt-1 text-sm text-neutralx-700">{t.tekst}</p> : null}
              {!idCheck && <p className="mt-1 text-sm text-neutralx-700">{reden}</p>}
            </div>
            {!idCheck && stapTekst && (
              <p className="text-sm text-neutralx-600">
                <span className="font-semibold text-ink">{t.mistLabel}:</span> {stapTekst}
              </p>
            )}
          </div>
          <div className="p-4">
            {stapTekst && (
              <Link href={reageerStapHref(stap)} className="btn-primary block w-full py-3 text-center text-sm">
                {idCheck ? t.idKnop : werkvorm ? t.werkvormKnop : machtiging ? t.machtigingKnop : t.knop}
              </Link>
            )}
            <button
              type="button"
              onClick={onClose}
              className="mt-2 block w-full py-1 text-center text-sm font-medium text-neutralx-500 underline hover:text-ink"
            >
              {t.sluiten}
            </button>
          </div>
          </>
          )}
        </div>
      </div>
    </Portal>
  );
}

const KVK_INSCHRIJVEN = "https://www.kvk.nl/inschrijven/";
const BELASTINGDIENST_BTW = "https://www.belastingdienst.nl/wps/wcm/connect/nl/btw/content/btw-identificatienummer-en-omzetbelastingnummer";

/**
 * Een uitzendkracht op een gewone klus (30 dec 2026, eigenaar): "wil je deze klus doen, dan is er minimaal een btw-nummer
 * nodig". De stappen om er een te krijgen (via de KVK, de Belastingdienst stuurt het nummer), en een veld: een nummer dat
 * VIES goedkeurt maakt het account vanzelf zzp'er (POST /api/me/werkvorm/btw, lib/fiscal/zzp-met-btw.ts). Daarna ververst
 * de pagina; de server zegt dan dat hij mag reageren en de knop opent het gewone reageervenster.
 */
function BtwStap({ onClose }: { onClose: () => void }) {
  const t = useFT().reageerBlok;
  const router = useRouter();
  const [nummer, setNummer] = useState("");
  const [bezig, setBezig] = useState(false);
  const [fout, setFout] = useState<string | null>(null);
  const [klaar, setKlaar] = useState(false);

  async function opslaan(e: React.FormEvent) {
    e.preventDefault();
    if (bezig) return;
    if (!nummer.trim()) {
      setFout(t.btwFouten.leeg);
      return;
    }
    setBezig(true);
    setFout(null);
    try {
      const res = await fetch("/api/me/werkvorm/btw", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ btwNummer: nummer }),
      });
      if (res.ok) {
        setKlaar(true);
        return;
      }
      const d = (await res.json().catch(() => ({}))) as { error?: { code?: string } };
      const code = d.error?.code;
      setFout(
        code === "btw-vorm"
          ? t.btwFouten.vorm
          : code === "btw-ongeldig"
            ? t.btwFouten.ongeldig
            : code === "btw-onbereikbaar"
              ? t.btwFouten.onbereikbaar
              : code === "btw-dubbel"
                ? t.btwFouten.dubbel
                : t.btwFouten.anders,
      );
    } catch {
      setFout(t.btwFouten.anders);
    } finally {
      setBezig(false);
    }
  }

  if (klaar) {
    return (
      <div className="space-y-4 p-5">
        <p role="status" className="rounded-xl border border-brand-100 bg-brand-50 px-4 py-3 text-sm font-semibold text-ink">
          {t.btwKlaar}
        </p>
        <button type="button" onClick={() => router.refresh()} className="btn-primary block w-full py-3 text-center text-sm">
          {t.btwVerder}
        </button>
      </div>
    );
  }

  return (
    <form onSubmit={opslaan} className="max-h-[75vh] overflow-y-auto">
      <div className="space-y-4 px-5 pb-2 pt-5">
        <div className="rounded-xl border border-warn/40 bg-warn/5 px-4 py-3">
          <p id="reageer-blok-titel" className="font-display text-base font-bold text-ink">{t.btwTitel}</p>
          <p className="mt-1 text-sm text-neutralx-700">{t.btwTekst}</p>
        </div>
        <ol className="list-decimal space-y-1.5 pl-5 text-sm text-neutralx-700">
          {t.btwStappen.map((stap) => (
            <li key={stap}>{stap}</li>
          ))}
        </ol>
        <div className="flex flex-col gap-1.5 text-sm">
          <a href={KVK_INSCHRIJVEN} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand-700 underline">
            {t.btwKvkLink} ↗
          </a>
          <a href={BELASTINGDIENST_BTW} target="_blank" rel="noopener noreferrer" className="font-semibold text-brand-700 underline">
            {t.btwBdLink} ↗
          </a>
        </div>
        <p className="text-xs text-neutralx-500">{t.btwGeenKvk}</p>
        <div>
          <label htmlFor="btw-nummer" className="text-sm font-semibold text-ink">
            {t.btwLabel}
          </label>
          <input
            id="btw-nummer"
            value={nummer}
            onChange={(e) => setNummer(e.target.value)}
            placeholder="NL123456789B01"
            autoComplete="off"
            autoCapitalize="characters"
            spellCheck={false}
            maxLength={40}
            className="mt-1 w-full"
            aria-invalid={fout ? true : undefined}
            aria-describedby={fout ? "btw-nummer-fout" : undefined}
          />
          {fout && (
            <p id="btw-nummer-fout" role="alert" className="mt-1.5 text-sm text-crit">
              {fout}
            </p>
          )}
        </div>
        <p className="text-xs text-neutralx-500">
          {t.btwKvkAl}{" "}
          <Link href="/dashboard/fiscaal" className="font-semibold text-brand-700 underline">
            {t.btwKvkAlLink}
          </Link>
        </p>
      </div>
      <div className="p-4">
        <button type="submit" className="btn-primary block w-full py-3 text-center text-sm">
          {bezig ? t.btwBezig : t.btwKnop}
        </button>
        <button
          type="button"
          onClick={onClose}
          className="mt-2 block w-full py-1 text-center text-sm font-medium text-neutralx-500 underline hover:text-ink"
        >
          {t.sluiten}
        </button>
      </div>
    </form>
  );
}
