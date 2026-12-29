"use client";

import Link from "next/link";
import { OpenBuitenBeheer } from "@/components/admin/DashboardKijken";
import { useState, type FormEvent } from "react";
import { Empty, Notice, Panel } from "@/components/admin/kit";
import { medewerkerMelding } from "@/components/admin/MedewerkerUitnodigen";
import { BEHEERDER_LABEL, DASHBOARDS, dashboardVan, type DashboardId, type MedewerkersOverzicht, type UitnodigResultaat } from "@/lib/medewerkers/rechten";

// Beheer → Medewerkers & rechten: de tabel met een aan/uit-vakje per dashboard, de openstaande uitnodigingen en het
// formulier voor een nieuwe medewerker. Na elke wijziging geldt wat de server teruggeeft.

const datum = (iso: string) => (iso ? new Date(iso).toLocaleDateString("nl-NL", { timeZone: "Europe/Amsterdam", day: "numeric", month: "short", year: "numeric" }) : "");

type Antwoord = { overzicht?: MedewerkersOverzicht | null; resultaten?: UitnodigResultaat[]; error?: { message?: string } };

/** Waar de melding verschijnt: bij het formulier of bij de tabel. */
type Plek = "lijst" | "uitnodiging" | "nieuw";
interface Melding {
  plek: Plek;
  goed: string[];
  fout: string[];
}

/** Wat eerst bevestigd moet worden voordat het weggaat. */
type Bevestig = { soort: "recht"; userId: string; dashboard: DashboardId } | { soort: "uitnodiging"; email: string; dashboard: DashboardId };

const mute = { color: "var(--a-mute)" };
const tekst = { color: "var(--a-text)" };
const rand = { borderTop: "1px solid var(--a-border)" };

export function MedewerkersRechten({ begin }: { begin: MedewerkersOverzicht }) {
  const [data, setData] = useState(begin);
  const [bezig, setBezig] = useState(false);
  const [melding, setMelding] = useState<Melding | null>(null);
  const [bevestig, setBevestig] = useState<Bevestig | null>(null);
  const [naam, setNaam] = useState("");
  const [email, setEmail] = useState("");
  const [gekozen, setGekozen] = useState<DashboardId[]>([]);

  async function stuur(plek: Plek, body: unknown): Promise<Antwoord | null> {
    setBezig(true);
    setMelding(null);
    const r = await fetch("/api/admin/medewerkers", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }).catch(() => null);
    const d = ((await r?.json().catch(() => null)) ?? {}) as Antwoord;
    setBezig(false);
    if (!r?.ok) {
      setMelding({ plek, goed: [], fout: [d.error?.message ?? "Dat lukte niet. Probeer het opnieuw."] });
      return null;
    }
    if (d.overzicht) setData(d.overzicht);
    return d;
  }

  const meld = (plek: Plek, goed: string[], fout: string[], d: Antwoord) =>
    setMelding({ plek, goed, fout: d.overzicht ? fout : [...fout, "Het is gedaan, maar de lijst kon niet ververst worden. Herlaad de pagina."] });

  async function zetRecht(userId: string, wie: string, dashboard: DashboardId, aan: boolean) {
    setBevestig(null);
    const d = await stuur("lijst", { actie: "recht", userId, dashboard, aan });
    if (!d) return;
    const bord = dashboardVan(dashboard).naam;
    meld("lijst", [aan ? `${bord} staat nu aan voor ${wie}. Er is geen mail gestuurd.` : `${bord} staat nu uit voor ${wie}. Staat alles uit, dan verdwijnt de naam uit de lijst.`], [], d);
  }

  function toonResultaten(plek: Plek, adres: string, resultaten: UitnodigResultaat[], d: Antwoord) {
    const goed: string[] = [];
    const fout: string[] = [];
    for (const r of resultaten) {
      const bord = dashboardVan(r.dashboard);
      if (r.status === "mislukt") {
        fout.push(`${bord.naam}: ${r.fout ?? "Dat lukte niet."}`);
        continue;
      }
      const regel = medewerkerMelding(adres, { api: "", rol: bord.rol, dashboard: `zekerflex.com${bord.adres}` }, { status: r.status, gemaild: r.gemaild ?? false });
      (r.status === "partner" && !r.gemaild ? fout : goed).push(`${bord.naam}: ${regel}`);
    }
    meld(plek, goed, fout, d);
  }

  async function nodigUit(e: FormEvent) {
    e.preventDefault();
    if (bezig) return;
    const adres = email.trim().toLowerCase();
    if (!adres) return setMelding({ plek: "nieuw", goed: [], fout: ["Vul het e-mailadres van de medewerker in."] });
    if (gekozen.length === 0) return setMelding({ plek: "nieuw", goed: [], fout: ["Vink minstens één dashboard aan."] });
    const d = await stuur("nieuw", { actie: "uitnodigen", naam: naam.trim(), email: adres, dashboards: gekozen });
    if (!d) return;
    const resultaten = d.resultaten ?? [];
    toonResultaten("nieuw", adres, resultaten, d);
    if (resultaten.every((r) => r.status !== "mislukt")) {
      setNaam("");
      setEmail("");
      setGekozen([]);
    }
  }

  async function opnieuw(adres: string, wie: string, dashboard: DashboardId) {
    const d = await stuur("uitnodiging", { actie: "uitnodigen", naam: wie, email: adres, dashboards: [dashboard] });
    if (d) toonResultaten("uitnodiging", adres, d.resultaten ?? [], d);
  }

  async function trekIn(adres: string, dashboard: DashboardId) {
    setBevestig(null);
    const d = await stuur("uitnodiging", { actie: "intrekken", email: adres, dashboard });
    if (d) meld("uitnodiging", [`De uitnodiging voor ${adres} is ingetrokken. De link in de mail werkt niet meer.`], [], d);
  }

  const meldingen = (plek: Plek) =>
    melding?.plek === plek ? (
      <div className="space-y-2">
        {melding.fout.length > 0 && (
          <Notice tone="crit" role="alert">
            {melding.fout.join(" ")}
          </Notice>
        )}
        {melding.goed.length > 0 && <Notice tone="ok">{melding.goed.join(" ")}</Notice>}
      </div>
    ) : null;

  const vraag = (zin: string, ja: string, doe: () => void) => (
    <div className="mt-1.5 max-w-[16rem] rounded-md p-2" style={{ background: "var(--a-warn-soft)", color: "var(--a-warn-ink)" }} role="group" aria-label="Bevestigen">
      <p className="text-xs">{zin}</p>
      <div className="mt-1.5 flex flex-wrap gap-2">
        <button type="button" className="a-btn text-xs" disabled={bezig} onClick={doe}>
          {ja}
        </button>
        <button type="button" className="a-btn a-btn-ghost text-xs" onClick={() => setBevestig(null)}>
          Nee, laat staan
        </button>
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      {meldingen("lijst")}
      <Panel title="Medewerkers" subtitle="Vink een dashboard aan of uit. De link 'open dashboard' opent het met je eigen account." flush>
        {data.medewerkers.length === 0 ? (
          <Empty title="Nog geen medewerkers" body="Nodig hieronder iemand uit op e-mailadres." />
        ) : (
          <div className="relative overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-[0.8125rem]">
              <thead style={mute}>
                <tr>
                  <th className="px-4 py-2 font-medium">Medewerker</th>
                  <th className="px-4 py-2 font-medium">Laatst ingelogd</th>
                  {DASHBOARDS.map((b) => (
                    <th key={b.id} className="px-4 py-2 font-medium">
                      {b.naam}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.medewerkers.map((m) => (
                  <tr key={m.userId} className="align-top" style={rand}>
                    <td className="px-4 py-2.5">
                      <p className="font-medium" style={tekst}>
                        {m.naam}
                      </p>
                      <p className="text-xs" style={mute}>
                        {m.email}
                      </p>
                    </td>
                    <td className="px-4 py-2.5">{m.laatsteInlog ? datum(m.laatsteInlog) : "Nog nooit"}</td>
                    {m.beheerder ? (
                      <td className="px-4 py-2.5 font-medium" style={tekst} colSpan={DASHBOARDS.length}>
                        {BEHEERDER_LABEL}
                      </td>
                    ) : (
                      DASHBOARDS.map((b) => {
                        const sinds = m.rechten[b.id];
                        const aan = sinds !== undefined;
                        const vragen = bevestig?.soort === "recht" && bevestig.userId === m.userId && bevestig.dashboard === b.id;
                        return (
                          <td key={b.id} className="px-4 py-2.5">
                            <label className="flex items-center gap-2" style={tekst}>
                              <input
                                type="checkbox"
                                className="h-4 w-4"
                                checked={aan}
                                disabled={bezig}
                                aria-label={`${b.naam} voor ${m.naam}`}
                                onChange={() => (aan ? setBevestig({ soort: "recht", userId: m.userId, dashboard: b.id }) : void zetRecht(m.userId, m.naam, b.id, true))}
                              />
                              <span>{aan ? "Aan" : "Uit"}</span>
                            </label>
                            {aan && (
                              <p className="text-xs" style={mute}>
                                {sinds ? `sinds ${datum(sinds)} · ` : ""}
                                {b.id === "klantenservice" ? (
                                  <Link href="/admin/klantenservice-inbox" className="underline">
                                    open dashboard
                                  </Link>
                                ) : (
                                  // de kijkstand van /partner: het dashboard van deze verkoper, alleen-lezen
                                  <OpenBuitenBeheer href={`${b.adres}?verkoper=${encodeURIComponent(m.userId)}`} className="underline">
                                    open dashboard
                                  </OpenBuitenBeheer>
                                )}
                              </p>
                            )}
                            {vragen && vraag(`${m.naam} kan dan niet meer in ${b.naam}.`, "Ja, zet uit", () => void zetRecht(m.userId, m.naam, b.id, false))}
                          </td>
                        );
                      })
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      {meldingen("uitnodiging")}
      {data.uitnodigingen.length > 0 && (
        <Panel title="Uitgenodigd, nog geen account" subtitle="Maakt iemand met dit e-mailadres een account, dan staat zijn dashboard vanzelf aan." flush>
          <div className="relative overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-[0.8125rem]">
              <thead style={mute}>
                <tr>
                  <th className="px-4 py-2 font-medium">Persoon</th>
                  <th className="px-4 py-2 font-medium">Dashboard</th>
                  <th className="px-4 py-2 font-medium">Laatste mail</th>
                  <th className="px-4 py-2 font-medium">Actie</th>
                </tr>
              </thead>
              <tbody>
                {data.uitnodigingen.map((u) => (
                  <tr key={`${u.dashboard}:${u.email}`} className="align-top" style={rand}>
                    <td className="px-4 py-2.5">
                      <p className="font-medium" style={tekst}>
                        {u.naam || "(geen naam)"}
                      </p>
                      <p className="text-xs" style={mute}>
                        {u.email}
                      </p>
                    </td>
                    <td className="px-4 py-2.5">{dashboardVan(u.dashboard).naam}</td>
                    <td className="px-4 py-2.5">{datum(u.gemaildOp)}</td>
                    <td className="px-4 py-2.5">
                      <div className="flex flex-wrap gap-2">
                        <button type="button" className="a-btn a-btn-ghost text-xs" disabled={bezig} onClick={() => void opnieuw(u.email, u.naam, u.dashboard)}>
                          Opnieuw sturen
                        </button>
                        <button type="button" className="a-btn a-btn-ghost text-xs" disabled={bezig} onClick={() => setBevestig({ soort: "uitnodiging", email: u.email, dashboard: u.dashboard })}>
                          Intrekken
                        </button>
                      </div>
                      {bevestig?.soort === "uitnodiging" &&
                        bevestig.email === u.email &&
                        bevestig.dashboard === u.dashboard &&
                        vraag("De link in de mail werkt dan niet meer.", "Ja, trek in", () => void trekIn(u.email, u.dashboard))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      <Panel
        title="Nieuwe medewerker"
        subtitle="Heeft hij al een ZekerFlex-account, dan staat het dashboard meteen aan. Anders krijgt hij een link om zelf een account en wachtwoord te maken. Kies je twee dashboards, dan krijgt hij twee mails; één account maken is genoeg."
      >
        <form noValidate onSubmit={(e) => void nodigUit(e)} className="space-y-3">
          <div className="flex flex-wrap gap-3">
            <div>
              <label htmlFor="mr-naam" className="block text-xs font-medium" style={mute}>
                Naam (voor de aanhef in de mail)
              </label>
              <input id="mr-naam" type="text" className="a-input mt-1 w-auto min-w-[14rem]" maxLength={120} value={naam} onChange={(e) => setNaam(e.target.value)} />
            </div>
            <div>
              <label htmlFor="mr-email" className="block text-xs font-medium" style={mute}>
                E-mailadres
              </label>
              <input id="mr-email" type="email" className="a-input mt-1 w-auto min-w-[16rem]" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
          </div>
          <fieldset className="space-y-2">
            <legend className="text-xs font-medium" style={mute}>
              Welke dashboards mag hij openen?
            </legend>
            {DASHBOARDS.map((b) => (
              <label key={b.id} className="flex items-start gap-2 text-[0.8125rem]" style={tekst}>
                <input
                  type="checkbox"
                  className="mt-0.5 h-4 w-4"
                  checked={gekozen.includes(b.id)}
                  onChange={(e) => {
                    const aan = e.target.checked;
                    setGekozen((g) => (aan ? [...g, b.id] : g.filter((x) => x !== b.id)));
                  }}
                />
                <span>
                  <span className="font-medium">{b.naam}</span>
                  <span className="block text-xs" style={mute}>
                    {b.uitleg} {b.voorWie}
                  </span>
                </span>
              </label>
            ))}
          </fieldset>
          <button type="submit" className="a-btn a-btn-primary">
            {bezig ? "Bezig…" : "Uitnodigen per mail"}
          </button>
        </form>
        <div className="mt-3">{meldingen("nieuw")}</div>
      </Panel>
    </div>
  );
}
