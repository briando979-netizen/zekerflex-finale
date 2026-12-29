"use client";

import { useCallback, useEffect, useState } from "react";
import { Icoon } from "@/components/klantenservice/Icoon";
import { STAND_LABEL, type VerzondenRij, type VerzondenStand } from "@/lib/klantenservice/verzonden";

// De map "Verzonden" van de klantenservice (27 dec 2026, eigenaar: "ik wil uitgaande mails zien"): de mails die ZekerFlex de
// laatste tijd verstuurde, of alleen die aan één adres. De server geeft alleen de veilige rij (lib/klantenservice/verzonden.ts):
// geen links, geen codes, en geen tekst bij een mail met een persoonlijke link of code.

const STAND_TOON: Record<VerzondenStand, string> = {
  verstuurd: "bg-ok/10 text-ok",
  mislukt: "bg-crit/10 text-crit",
  teruggekaatst: "bg-crit/10 text-crit",
  afgemeld: "bg-neutralx-100 text-neutralx-700",
  "eigen-postbus": "bg-neutralx-100 text-neutralx-700",
};

const tijd = (iso: string): string =>
  new Date(iso).toLocaleString("nl-NL", { timeZone: "Europe/Amsterdam", day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

export function Verzonden({ ingebed = false }: { ingebed?: boolean }) {
  // in het beheer staat er al een <main> (zie Inbox)
  const Midden = ingebed ? "div" : "main";
  const [rijen, setRijen] = useState<VerzondenRij[] | null>(null);
  const [fout, setFout] = useState(false);
  const [zoek, setZoek] = useState("");
  const [gezocht, setGezocht] = useState<string | null>(null);
  const [actief, setActief] = useState<string | null>(null);

  const laad = useCallback(async (aan: string | null) => {
    setFout(false);
    const r = await fetch(`/api/klantenservice/mail${aan ? `?aan=${encodeURIComponent(aan)}` : ""}`, { cache: "no-store" }).catch(() => null);
    const d = (await r?.json().catch(() => null)) as { messages?: VerzondenRij[]; aan?: string | null } | null;
    if (!r?.ok || !d || !Array.isArray(d.messages)) {
      setFout(true);
      return;
    }
    setRijen(d.messages);
    setGezocht(d.aan ?? null);
    setActief(d.messages[0]?.id ?? null);
  }, []);

  useEffect(() => {
    void laad(null);
  }, [laad]);

  const gekozen = rijen?.find((r) => r.id === actief) ?? null;

  return (
    <>
      <section className="flex w-72 shrink-0 flex-col border-r border-hair bg-white md:w-80" aria-label="Verzonden mails">
        <form
          className="relative flex gap-1.5 border-b border-hair px-3 py-2.5"
          onSubmit={(e) => {
            e.preventDefault();
            void laad(zoek.trim() || null);
          }}
        >
          <label htmlFor="verzonden-zoek" className="sr-only">
            Zoek op e-mailadres
          </label>
          <input
            id="verzonden-zoek"
            type="search"
            value={zoek}
            onChange={(e) => setZoek(e.target.value)}
            placeholder="Zoek op e-mailadres"
            className="h-8 min-w-0 flex-1 rounded-lg border border-hair px-2 text-xs"
          />
          <button type="submit" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-neutralx-500 hover:bg-neutralx-100" aria-label="Zoeken">
            <Icoon naam="zoek" />
          </button>
        </form>
        <p className="px-3 pt-2 text-xs font-semibold text-neutralx-600">
          {rijen ? `${rijen.length} mails` : ""}
          {gezocht ? ` aan ${gezocht}` : rijen ? ", de nieuwste eerst" : ""}
          {gezocht && (
            <button
              type="button"
              onClick={() => {
                setZoek("");
                void laad(null);
              }}
              className="ml-2 rounded-full border border-hair px-2 py-0.5 text-[11px] font-normal text-neutralx-600 hover:bg-neutralx-100"
            >
              Alles ×
            </button>
          )}
        </p>
        {fout && (
          <p role="alert" className="m-3 rounded-lg bg-crit/10 px-3 py-2 text-xs text-crit">
            De verzonden mails konden niet worden geladen. Probeer het zo opnieuw.
          </p>
        )}
        <ul className="mt-1 min-h-0 flex-1 overflow-y-auto">
          {!rijen && !fout && <li className="px-4 py-6 text-center text-xs text-neutralx-500">Laden…</li>}
          {rijen && rijen.length === 0 && <li className="px-4 py-6 text-center text-xs text-neutralx-500">Geen verzonden mails gevonden.</li>}
          {(rijen ?? []).map((r) => (
            <li key={r.id}>
              <button
                type="button"
                onClick={() => setActief(r.id)}
                className={`flex w-full flex-col gap-0.5 border-b border-hair border-l-2 px-3 py-2.5 text-left hover:bg-neutralx-50 ${actief === r.id ? "border-l-ink bg-neutralx-50" : "border-l-transparent"}`}
                aria-current={actief === r.id ? "true" : undefined}
              >
                <span className="flex items-baseline justify-between gap-2">
                  <span className="truncate text-sm font-semibold">{r.aan.join(", ") || "–"}</span>
                  <span className="shrink-0 text-[11px] text-neutralx-500">{tijd(r.at)}</span>
                </span>
                <span className="truncate text-xs text-neutralx-600">{r.onderwerp || "(geen onderwerp)"}</span>
                {r.stand !== "verstuurd" && <span className={`mt-1 w-fit rounded-full px-2 py-0.5 text-[11px] ${STAND_TOON[r.stand]}`}>{STAND_LABEL[r.stand]}</span>}
              </button>
            </li>
          ))}
        </ul>
      </section>

      <Midden {...(ingebed ? {} : { id: "main" })} className="flex min-w-0 flex-1 flex-col overflow-y-auto bg-white">
        {gekozen ? (
          <article className="p-6">
            <h2 className="font-display text-lg font-bold text-ink">{gekozen.onderwerp || "(geen onderwerp)"}</h2>
            <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
              <dt className="text-neutralx-500">Aan</dt>
              <dd className="break-all">{gekozen.aan.join(", ") || "–"}</dd>
              <dt className="text-neutralx-500">Verstuurd</dt>
              <dd>{tijd(gekozen.at)}</dd>
              <dt className="text-neutralx-500">Stand</dt>
              <dd>
                <span className={`rounded-full px-2 py-0.5 text-xs ${STAND_TOON[gekozen.stand]}`}>{STAND_LABEL[gekozen.stand]}</span>
              </dd>
              {gekozen.soort && (
                <>
                  <dt className="text-neutralx-500">Soort</dt>
                  <dd className="text-neutralx-600">{gekozen.soort}</dd>
                </>
              )}
              {gekozen.bijlagen.length > 0 && (
                <>
                  <dt className="text-neutralx-500">Bijlagen</dt>
                  <dd>{gekozen.bijlagen.join(", ")}</dd>
                </>
              )}
            </dl>
            {gekozen.tekst === null ? (
              <p className="mt-5 rounded-xl border border-hair bg-neutralx-50 px-4 py-3 text-sm text-neutralx-600">
                Deze mail bevat een persoonlijke link of code (bijvoorbeeld om in te loggen of een wachtwoord te kiezen). Daarom staat de
                tekst hier niet. Vraagt de klant erom, laat hem dan een nieuwe aanvragen.
              </p>
            ) : (
              <>
                <p className="mt-5 whitespace-pre-wrap break-words rounded-xl border border-hair px-4 py-3 text-sm text-ink">{gekozen.tekst || "(lege mail)"}</p>
                <p className="mt-2 text-[11px] text-neutralx-500">Links en codes zijn weggelaten: een medewerker kan er niet mee inloggen namens de klant.</p>
              </>
            )}
          </article>
        ) : (
          <p className="p-6 text-sm text-neutralx-500">{rijen && rijen.length > 0 ? "Kies een mail in de lijst." : ""}</p>
        )}
      </Midden>
    </>
  );
}
