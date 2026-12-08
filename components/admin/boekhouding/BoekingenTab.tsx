"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Empty, Notice, Panel, Pill } from "@/components/admin/kit";
import { jaarKeuzes } from "@/lib/boekhouding/btw/scherm-kern";
import {
  LOS_BANK_WAARSCHUWING,
  LOS_EIGENAREN,
  LOS_SOORTEN,
  LOS_SOORT_TEKST,
  dagboekTekst,
  koersTekst,
  type JournaalBoeking,
  type LosEigenaar,
  type LosSoort,
} from "@/lib/boekhouding/los/kern";
import { boekApi, jsonInit } from "@/lib/boekhouding/scherm-api";
import { bedragTekst, centenUitInvoer, dagTekst } from "@/lib/boekhouding/scherm-kern";

interface AdminKeuze {
  id: string;
  naam: string;
  soort: "ECHT" | "TEST";
}

interface RekeningKeuze {
  nummer: string;
  naam: string;
  soort: "ACTIVA" | "PASSIVA" | "OMZET" | "KOSTEN";
}

interface Antwoord {
  valuta: string;
  soort: "ECHT" | "TEST";
  periode: { van: string; tot: string };
  boekingen: JournaalBoeking[];
  meer: boolean;
  rekeningen: RekeningKeuze[];
}

const nieuweSleutel = (): string => crypto.randomUUID().replace(/-/g, "");
const vandaag = (): string => new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Amsterdam" });

// Beheer → Boekhouding → Boekingen: alles wat er in de boeken staat, een losse boeking maken en een boeking terugdraaien.
export function BoekingenTab() {
  const [administraties, setAdministraties] = useState<AdminKeuze[]>([]);
  const [adminId, setAdminId] = useState("");
  const [jaren] = useState(() => jaarKeuzes(new Date()));
  const [jaar, setJaar] = useState(() => jaren[0] ?? new Date().getFullYear());
  const [data, setData] = useState<Antwoord | null>(null);
  const [fout, setFout] = useState<string | null>(null);
  const [melding, setMelding] = useState<string | null>(null);
  const [bezig, setBezig] = useState(false);

  const [sleutel, setSleutel] = useState(nieuweSleutel);
  const [soort, setSoort] = useState<LosSoort>("voorgeschoten");
  const [datum, setDatum] = useState(vandaag);
  const [bedrag, setBedrag] = useState("");
  const [dollar, setDollar] = useState("");
  const [toelichting, setToelichting] = useState("");
  const [eigenaar, setEigenaar] = useState<LosEigenaar>("");
  const [debet, setDebet] = useState("");
  const [credit, setCredit] = useState("");

  const [terugId, setTerugId] = useState<string | null>(null);
  const [terugReden, setTerugReden] = useState("");

  useEffect(() => {
    void (async () => {
      try {
        const a = await boekApi<{ administraties: AdminKeuze[] }>("/administraties");
        setAdministraties(a.administraties);
        setAdminId((huidig) => huidig || (a.administraties[0]?.id ?? ""));
      } catch (e) {
        setFout(e instanceof Error ? e.message : "Laden mislukt.");
      }
    })();
  }, []);

  const laad = useCallback(async () => {
    if (!adminId) return;
    try {
      const q = new URLSearchParams({ administratieId: adminId, jaar: String(jaar) });
      setData(await boekApi<Antwoord>(`/boekingen?${q.toString()}`));
      setFout(null);
    } catch (e) {
      setData(null);
      setFout(e instanceof Error ? e.message : "Laden mislukt.");
    }
  }, [adminId, jaar]);
  useEffect(() => {
    void laad();
  }, [laad]);

  const debetKeuzes = useMemo(() => (data?.rekeningen ?? []).filter((r) => soort === "vrij" || r.soort === "KOSTEN"), [data, soort]);
  const valuta = data?.valuta ?? "EUR";

  const boek = async () => {
    const bedragCents = centenUitInvoer(bedrag);
    if (bedragCents === null || bedragCents <= 0) {
      setFout("Vul een bedrag in, bijvoorbeeld 49,95.");
      return;
    }
    const dollarCents = dollar.trim() ? centenUitInvoer(dollar) : undefined;
    if (dollarCents === null || (dollarCents !== undefined && dollarCents <= 0)) {
      setFout("Het bedrag in dollars klopt niet. Laat het vak leeg als er niet in dollars is betaald.");
      return;
    }
    setBezig(true);
    setMelding(null);
    try {
      const r = await boekApi<{ boekstuk: string }>(
        "/boekingen",
        jsonInit("POST", {
          administratieId: adminId,
          sleutel,
          soort,
          datum,
          bedragCents,
          toelichting,
          ...(eigenaar ? { eigenaar } : {}),
          debetNummer: debet,
          ...(soort === "vrij" ? { creditNummer: credit } : {}),
          ...(dollarCents !== undefined ? { dollarCents } : {}),
        }),
      );
      setFout(null);
      setMelding(`Geboekt onder nummer ${r.boekstuk}.`);
      setSleutel(nieuweSleutel());
      setBedrag("");
      setDollar("");
      setToelichting("");
      await laad();
    } catch (e) {
      setFout(e instanceof Error ? e.message : "Boeken mislukt.");
    } finally {
      setBezig(false);
    }
  };

  const draaiTerug = async (id: string) => {
    setBezig(true);
    setMelding(null);
    try {
      const r = await boekApi<{ boekstuk: string }>(`/boekingen/${id}`, jsonInit("POST", { reden: terugReden }));
      setFout(null);
      setMelding(`Teruggedraaid met tegenboeking ${r.boekstuk}.`);
      setTerugId(null);
      setTerugReden("");
      await laad();
    } catch (e) {
      setFout(e instanceof Error ? e.message : "Terugdraaien mislukt.");
    } finally {
      setBezig(false);
    }
  };

  return (
    <div className="space-y-5">
      {fout && <Notice tone="crit" role="alert">{fout}</Notice>}
      {melding && <Notice tone="ok">{melding}</Notice>}

      <Panel title="Welke boeken" subtitle="Kies de administratie en het boekjaar.">
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="a-label" htmlFor="boekingen-admin">
            Administratie
            <select id="boekingen-admin" className="a-input" value={adminId} onChange={(e) => setAdminId(e.target.value)}>
              {administraties.length === 0 && <option value="">Nog geen administratie</option>}
              {administraties.map((a) => (
                <option key={a.id} value={a.id}>{a.soort === "TEST" ? `${a.naam} (test)` : a.naam}</option>
              ))}
            </select>
          </label>
          <label className="a-label" htmlFor="boekingen-jaar">
            Boekjaar
            <select id="boekingen-jaar" className="a-input" value={jaar} onChange={(e) => setJaar(Number(e.target.value))}>
              {jaren.map((j) => (
                <option key={j} value={j}>{j}</option>
              ))}
            </select>
          </label>
        </div>
        {data?.soort === "TEST" && (
          <div className="mt-3">
            <Notice tone="warn">Dit is een testadministratie: niets hier is echt.</Notice>
          </div>
        )}
      </Panel>

      <Panel title="Losse boeking maken" subtitle="Voor wat niet via een factuur, een bon of de bank binnenkomt.">
        <div className="mb-3">
          <Notice tone="plan">{LOS_BANK_WAARSCHUWING}</Notice>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="a-label sm:col-span-2" htmlFor="los-soort">
            Wat is het
            <select id="los-soort" className="a-input" value={soort} onChange={(e) => { setSoort(e.target.value as LosSoort); setDebet(""); }}>
              {LOS_SOORTEN.map((s) => (
                <option key={s} value={s}>{LOS_SOORT_TEKST[s].titel}</option>
              ))}
            </select>
            <span className="mt-1 block text-xs" style={{ color: "var(--a-mute)" }}>{LOS_SOORT_TEKST[soort].uitleg}</span>
          </label>
          <label className="a-label" htmlFor="los-datum">
            Datum
            <input id="los-datum" type="date" className="a-input" value={datum} onChange={(e) => setDatum(e.target.value)} />
          </label>
          <label className="a-label" htmlFor="los-bedrag">
            Bedrag in {valuta}
            <input id="los-bedrag" className="a-input" inputMode="decimal" autoComplete="off" placeholder="49,95" value={bedrag} onChange={(e) => setBedrag(e.target.value)} />
          </label>
          <label className="a-label sm:col-span-2" htmlFor="los-dollar">
            Betaald in dollars? Vul dan hier het bedrag in dollars in
            <input id="los-dollar" className="a-input" inputMode="decimal" autoComplete="off" placeholder="Leeg laten als het niet in dollars was" value={dollar} onChange={(e) => setDollar(e.target.value)} />
            <span className="mt-1 block text-xs" style={{ color: "var(--a-mute)" }}>
              De boeken staan in {valuta}. Vul hierboven in wat er in {valuta} van je rekening is afgegaan; de koers rekent het programma zelf uit.
            </span>
          </label>
          <label className="a-label" htmlFor="los-debet">
            {soort === "voorgeschoten" ? "Soort kosten" : "Rekening die omhoog gaat (debet)"}
            <select id="los-debet" className="a-input" value={debet} onChange={(e) => setDebet(e.target.value)}>
              <option value="">Kies een rekening</option>
              {debetKeuzes.map((r) => (
                <option key={r.nummer} value={r.nummer}>{r.nummer} {r.naam}</option>
              ))}
            </select>
          </label>
          {soort === "vrij" ? (
            <label className="a-label" htmlFor="los-credit">
              Rekening die er tegenover staat (credit)
              <select id="los-credit" className="a-input" value={credit} onChange={(e) => setCredit(e.target.value)}>
                <option value="">Kies een rekening</option>
                {(data?.rekeningen ?? []).map((r) => (
                  <option key={r.nummer} value={r.nummer}>{r.nummer} {r.naam}</option>
                ))}
              </select>
            </label>
          ) : (
            <label className="a-label" htmlFor="los-eigenaar">
              Wie heeft het betaald
              <select id="los-eigenaar" className="a-input" value={eigenaar} onChange={(e) => setEigenaar(e.target.value as LosEigenaar)}>
                {LOS_EIGENAREN.map((w) => (
                  <option key={w} value={w}>{w || "Niet invullen"}</option>
                ))}
              </select>
              <span className="mt-1 block text-xs" style={{ color: "var(--a-mute)" }}>Spreek één keer af wie A is en wie B. Namen komen niet in de boeken.</span>
            </label>
          )}
          <label className="a-label sm:col-span-2" htmlFor="los-toelichting">
            Wat is het, in een paar woorden
            <input id="los-toelichting" className="a-input" maxLength={400} autoComplete="off" placeholder="Server november" value={toelichting} onChange={(e) => setToelichting(e.target.value)} />
            <span className="mt-1 block text-xs" style={{ color: "var(--a-mute)" }}>Geen namen, e-mailadressen of rekeningnummers.</span>
          </label>
        </div>
        <button type="button" className="a-btn a-btn-primary mt-3" disabled={bezig || !adminId || !debet || !bedrag.trim() || toelichting.trim().length < 3 || (soort === "vrij" && !credit)} onClick={() => void boek()}>
          Boeken
        </button>
        <p className="mt-3 text-xs" style={{ color: "var(--a-mute)" }}>
          Een boeking kun je niet wijzigen of wissen. Klopt hij niet, dan draai je hem hieronder terug en maak je een nieuwe.
        </p>
      </Panel>

      <Panel title="Alle boekingen" subtitle={data ? `${dagTekst(data.periode.van)} t/m ${dagTekst(data.periode.tot)}, nieuwste bovenaan.` : "Alles wat er in de boeken staat."}>
        {data === null ? (
          <p className="text-sm" style={{ color: "var(--a-mute)" }}>{adminId ? "Bezig met laden…" : "Kies eerst een administratie."}</p>
        ) : data.boekingen.length === 0 ? (
          <Empty title="Nog geen boekingen" body="In dit boekjaar staat nog niets in de boeken." />
        ) : (
          <ul className="divide-y" style={{ borderColor: "var(--a-border)" }}>
            {data.boekingen.map((b) => (
              <li key={b.id} className="py-3 text-sm">
                <div className="flex flex-wrap items-center gap-2">
                  <strong>{b.boekstuk}</strong>
                  <span>{dagTekst(b.datum)}</span>
                  <Pill tone="neutral">{dagboekTekst(b.dagboek)}</Pill>
                  {b.isTegenboeking && <Pill tone="warn">Tegenboeking</Pill>}
                  {b.teruggedraaid && <Pill tone="warn">Teruggedraaid</Pill>}
                </div>
                <p className="mt-1 break-words">{b.reden ? `${b.omschrijving}: ${b.reden}` : b.omschrijving}</p>
                <div className="mt-2 overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr style={{ color: "var(--a-mute)" }}>
                        <th scope="col" className="py-1 pr-3 font-medium">Rekening</th>
                        <th scope="col" className="py-1 pr-3 text-right font-medium">Debet</th>
                        <th scope="col" className="py-1 text-right font-medium">Credit</th>
                      </tr>
                    </thead>
                    <tbody>
                      {b.regels.map((r, i) => (
                        <tr key={i}>
                          <td className="py-1 pr-3">
                            {r.rekeningNummer} {r.rekeningNaam}
                            {r.origineleValuta && r.origineelCents !== undefined && (
                              <span style={{ color: "var(--a-mute)" }}>
                                {" "}(betaald: {bedragTekst(r.origineelCents, r.origineleValuta)}{r.koersMicro !== undefined ? `, koers ${koersTekst(r.koersMicro)}` : ""})
                              </span>
                            )}
                          </td>
                          <td className="py-1 pr-3 text-right tabular-nums">{r.debetCents ? bedragTekst(r.debetCents, valuta) : ""}</td>
                          <td className="py-1 text-right tabular-nums">{r.creditCents ? bedragTekst(r.creditCents, valuta) : ""}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {!b.isTegenboeking && !b.teruggedraaid && (
                  terugId === b.id ? (
                    <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-end">
                      <label className="a-label min-w-0 flex-1" htmlFor={`terug-${b.id}`}>
                        Waarom draai je deze boeking terug
                        <input id={`terug-${b.id}`} className="a-input" maxLength={500} autoComplete="off" value={terugReden} onChange={(e) => setTerugReden(e.target.value)} />
                      </label>
                      <button type="button" className="a-btn a-btn-primary" disabled={bezig || terugReden.trim().length < 3} onClick={() => void draaiTerug(b.id)}>
                        Ja, terugdraaien
                      </button>
                      <button type="button" className="a-btn a-btn-ghost" disabled={bezig} onClick={() => setTerugId(null)}>
                        Toch niet
                      </button>
                    </div>
                  ) : (
                    <button type="button" className="a-btn mt-2 text-xs" disabled={bezig} onClick={() => { setTerugId(b.id); setTerugReden(""); }}>
                      Terugdraaien
                    </button>
                  )
                )}
              </li>
            ))}
          </ul>
        )}
        {data?.meer && (
          <p className="mt-3 text-xs" style={{ color: "var(--a-mute)" }}>
            Hier staan de 200 nieuwste boekingen. De hele lijst vind je in het tabblad Voor de accountant, onder Alle boekingen.
          </p>
        )}
      </Panel>
    </div>
  );
}
