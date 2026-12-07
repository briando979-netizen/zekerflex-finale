"use client";

import { useEffect, useState } from "react";

// Het scherm van /ouder (app/ouder/page.tsx): leest de code achter het hekje, toont wat de jongere mag en laat de ouder
// bevestigen met zijn naam, of de toestemming later intrekken. Alleen Nederlands: de mail aan de ouder is dat ook.

interface Stand {
  status: "open" | "bevestigd" | "ingetrokken" | "verlopen";
  voornaam: string;
  ouderNaam: string;
  regels: string[];
}

type Beeld = { soort: "laden" } | { soort: "ongeldig" } | { soort: "stand"; stand: Stand };

function leesHekje(): { id: string; code: string } | null {
  const [id, code] = window.location.hash.replace(/^#/, "").split(".");
  return id && code ? { id, code } : null;
}

async function vraag(actie: "lezen" | "bevestig" | "intrekken", extra: Record<string, string> = {}): Promise<{ ok: boolean; stand?: Stand; fout?: string }> {
  const sleutel = leesHekje();
  if (!sleutel) return { ok: false };
  try {
    const res = await fetch("/api/ouder", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ actie, ...sleutel, ...extra }) });
    const d = (await res.json().catch(() => null)) as (Stand & { error?: { message?: string } }) | null;
    if (!res.ok || !d) return d?.error?.message ? { ok: false, fout: d.error.message } : { ok: false };
    return { ok: true, stand: d };
  } catch {
    return { ok: false, fout: "Er is geen verbinding. Probeer het opnieuw." };
  }
}

export function OuderPagina() {
  const [beeld, setBeeld] = useState<Beeld>({ soort: "laden" });
  const [naam, setNaam] = useState("");
  const [akkoord, setAkkoord] = useState(false);
  const [melding, setMelding] = useState<string | null>(null);
  const [bezig, setBezig] = useState(false);
  const [zekerIntrekken, setZekerIntrekken] = useState(false);

  useEffect(() => {
    void vraag("lezen").then((r) => setBeeld(r.ok && r.stand ? { soort: "stand", stand: r.stand } : { soort: "ongeldig" }));
  }, []);

  async function doe(actie: "bevestig" | "intrekken") {
    if (bezig) return;
    setMelding(null);
    if (actie === "bevestig" && (naam.trim().length < 3 || !/\s/.test(naam.trim()))) return setMelding("Vul uw voornaam en achternaam in.");
    if (actie === "bevestig" && !akkoord) return setMelding("Zet eerst het vinkje bij de verklaring.");
    setBezig(true);
    const r = await vraag(actie, actie === "bevestig" ? { naam } : {});
    setBezig(false);
    if (r.ok && r.stand) {
      setBeeld({ soort: "stand", stand: r.stand });
      setZekerIntrekken(false);
    } else setMelding(r.fout ?? "Dat lukte niet. Probeer het opnieuw.");
  }

  if (beeld.soort === "laden") return <p className="mt-6 text-neutralx-600">Even geduld…</p>;
  if (beeld.soort === "ongeldig") {
    return (
      <p role="alert" className="mt-6 rounded-2xl border border-hairstrong bg-white p-5 text-neutralx-700">
        Deze link is niet (meer) geldig. Open de link uit de laatste mail van ZekerFlex, of vraag uw kind om een nieuwe aan te vragen.
      </p>
    );
  }

  const s = beeld.stand;
  return (
    <div className="mt-6 space-y-5 text-neutralx-700">
      {s.status === "bevestigd" && (
        <p role="status" className="rounded-2xl border border-emerald-300 bg-emerald-50 p-5 font-medium text-emerald-900">
          U heeft toestemming gegeven. {s.voornaam} kan nu reageren op werk dat bij de leeftijd past.
        </p>
      )}
      {s.status === "ingetrokken" && (
        <p role="status" className="rounded-2xl border border-hairstrong bg-white p-5 font-medium text-ink">
          U heeft de toestemming ingetrokken. {s.voornaam} wordt niet meer ingepland. Stonden er al diensten gepland, dan neemt een medewerker contact op.
        </p>
      )}
      {s.status === "verlopen" && (
        <p role="alert" className="rounded-2xl border border-hairstrong bg-white p-5 font-medium text-ink">
          Deze link is verlopen. Vraag {s.voornaam} om in de app een nieuwe mail te laten sturen.
        </p>
      )}

      <p>
        Beste {s.ouderNaam}, {s.voornaam} heeft zich aangemeld bij ZekerFlex om een bijbaan te vinden. Omdat {s.voornaam} jonger is dan 16 jaar, mag dat alleen met toestemming van een ouder of voogd.
      </p>
      <div className="rounded-2xl border border-hairstrong bg-white p-5">
        <h2 className="font-semibold text-ink">Wat mag er op deze leeftijd?</h2>
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm">
          {s.regels.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
        <p className="mt-3 text-sm">De app bewaakt deze grenzen zelf: een dienst die niet mag, kan {s.voornaam} niet aannemen.</p>
      </div>

      {s.status === "open" && (
        <form
          className="space-y-4 rounded-2xl border border-hairstrong bg-white p-5"
          onSubmit={(e) => {
            e.preventDefault();
            void doe("bevestig");
          }}
        >
          <div>
            <label htmlFor="ouder-naam" className="block text-sm font-medium text-ink">
              Uw voornaam en achternaam
            </label>
            <input
              id="ouder-naam"
              value={naam}
              onChange={(e) => setNaam(e.target.value)}
              autoComplete="name"
              maxLength={120}
              className="mt-1 block w-full rounded-xl border border-hairstrong bg-white px-3 py-2.5 text-base text-ink outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
            />
          </div>
          <label className="flex items-start gap-3 text-sm">
            <input type="checkbox" checked={akkoord} onChange={(e) => setAkkoord(e.target.checked)} className="mt-1 h-5 w-5 shrink-0" />
            <span>
              Ik ben de ouder of voogd van {s.voornaam} en geef toestemming dat {s.voornaam} via ZekerFlex werkt binnen de grenzen hierboven, en dat ZekerFlex daarvoor de gegevens van {s.voornaam} bewaart.
            </span>
          </label>
          {melding && (
            <p role="alert" className="text-sm font-medium text-crit">
              {melding}
            </p>
          )}
          <button type="submit" disabled={bezig} className="w-full rounded-xl bg-brand-600 px-4 py-3 font-semibold text-white disabled:opacity-60">
            {bezig ? "Even geduld…" : "Ik geef toestemming"}
          </button>
          <p className="text-sm">Wilt u geen toestemming geven? Dan hoeft u niets te doen. Zonder uw toestemming wordt er niemand ingepland.</p>
        </form>
      )}

      {s.status === "bevestigd" && (
        <div className="rounded-2xl border border-hairstrong bg-white p-5 text-sm">
          <p>U kunt de toestemming op elk moment intrekken. Bewaar de mail van ZekerFlex: met dezelfde link komt u hier terug.</p>
          {melding && (
            <p role="alert" className="mt-2 font-medium text-crit">
              {melding}
            </p>
          )}
          {zekerIntrekken ? (
            <div className="mt-3 flex flex-wrap gap-3">
              <button type="button" disabled={bezig} onClick={() => void doe("intrekken")} className="rounded-xl bg-crit px-4 py-2.5 font-semibold text-white disabled:opacity-60">
                Ja, trek de toestemming in
              </button>
              <button type="button" onClick={() => setZekerIntrekken(false)} className="rounded-xl border border-hairstrong px-4 py-2.5 font-semibold text-ink">
                Nee, laat staan
              </button>
            </div>
          ) : (
            <button type="button" onClick={() => setZekerIntrekken(true)} className="mt-3 rounded-xl border border-hairstrong px-4 py-2.5 font-semibold text-ink">
              Toestemming intrekken
            </button>
          )}
        </div>
      )}

      <p className="text-sm">
        Vragen? Mail{" "}
        <a href="mailto:info@zekerflex.com" className="font-semibold text-brand-600 underline">
          info@zekerflex.com
        </a>
        .
      </p>
    </div>
  );
}
