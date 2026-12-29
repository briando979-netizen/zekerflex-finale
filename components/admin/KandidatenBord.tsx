"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Avatar, Empty, Pill } from "@/components/admin/kit";
import { medewerkerMelding } from "@/components/admin/MedewerkerUitnodigen";
import { amsterdamLocalInput } from "@/lib/time/amsterdam";
import {
  BEWAAR_MAANDEN,
  FUNCTIES,
  FUNCTIE_LABEL,
  HERINNER_MINUTEN,
  MAPPEN,
  MAP_LABEL,
  MAX_ANTWOORD,
  MAX_BRON,
  MAX_NAAM,
  MAX_NOTITIE,
  STATUSSEN,
  STATUS_LABEL,
  STATUS_TOON,
  afspraakLabel,
  bewaartermijnVoorbij,
  gesprekScript,
  mapVan,
  momentKort,
  sorteerKandidaten,
  uitnodigApi,
  voornaamVan,
  type Kandidaat,
  type KandidaatFunctie,
  type KandidaatMap,
  type ScriptBlok,
  type ScriptGegevens,
} from "@/lib/sollicitaties/gesprek";

/**
 * Beheer → Sollicitaties: kandidaten en medewerkers van ZekerFlex zelf. Links de lijst (met "Nieuwe kandidaat"), rechts
 * één persoon: gegevens, afspraak, status, het gespreksscript met een notitieveld per vraag, rode vlaggen, losse
 * notities en "Account aanmaken" (de bestaande uitnodiging per mail). Alles bewaart zichzelf; na elke wijziging neemt
 * het scherm de versie van de server over.
 */

export type ScriptVast = Omit<ScriptGegevens, "voornaam" | "bron">;

type Antwoord = { kandidaat?: Kandidaat; error?: { message?: string } };

type Uitkomst = { fout: string | null; kandidaat: Kandidaat | null };

async function doeVerzoek(method: "POST" | "PATCH" | "DELETE", url: string, body?: unknown): Promise<Uitkomst> {
  // een verzoek dat blijft hangen mag de rij hieronder niet ophouden
  const rem = new AbortController();
  const klok = setTimeout(() => rem.abort(), 15_000);
  const r = await fetch(url, { method, signal: rem.signal, headers: { "Content-Type": "application/json" }, ...(body === undefined ? {} : { body: JSON.stringify(body) }) }).catch(() => null);
  clearTimeout(klok);
  const d = ((await r?.json().catch(() => null)) ?? {}) as Antwoord;
  if (!r) return { fout: "Geen verbinding. Je tekst staat nog in het veld; we proberen het zo opnieuw.", kandidaat: null };
  return { fout: r.ok ? null : (d.error?.message ?? "Opslaan lukte niet. Probeer het opnieuw."), kandidaat: d.kandidaat ?? null };
}

// Alle wijzigingen gaan één voor één naar de server. De server leest de kandidaat, voegt samen en schrijft hem terug: twee
// verzoeken tegelijk (een antwoord verlaten en meteen een vinkje zetten) zouden elkaars werk anders stil overschrijven.
let rij: Promise<unknown> = Promise.resolve();
function stuur(method: "POST" | "PATCH" | "DELETE", url: string, body?: unknown): Promise<Uitkomst> {
  const beurt = rij.then(() => doeVerzoek(method, url, body));
  rij = beurt.catch(() => null);
  return beurt;
}

const LABEL = "block text-xs font-medium";
const mute = { color: "var(--a-mute)" } as const;
const rand = { borderColor: "var(--a-border)" } as const;

function Fout({ tekst }: { tekst: string | null }) {
  if (!tekst) return null;
  return (
    <p role="alert" className="mt-2 text-xs" style={{ color: "var(--a-crit, #b42318)" }}>
      {tekst}
    </p>
  );
}

// ---------------------------------------------------------------------------
// Nieuwe kandidaat
// ---------------------------------------------------------------------------

function NieuwFormulier({ onKlaar, onTerug }: { onKlaar: (k: Kandidaat) => void; onTerug: () => void }) {
  const [naam, setNaam] = useState("");
  const [email, setEmail] = useState("");
  const [telefoon, setTelefoon] = useState("");
  const [functie, setFunctie] = useState<KandidaatFunctie>("verkoper");
  const [bron, setBron] = useState("Indeed");
  const [afspraak, setAfspraak] = useState("");
  const [bezig, setBezig] = useState(false);
  const [fout, setFout] = useState<string | null>(null);

  async function bewaar() {
    if (bezig) return;
    if (naam.trim().length < 2) {
      setFout("Vul de naam van de kandidaat in.");
      return;
    }
    setBezig(true);
    const { fout: f, kandidaat } = await stuur("POST", "/api/admin/kandidaten", { naam, email: email.trim(), telefoon, functie, bron, afspraak });
    setBezig(false);
    setFout(f);
    if (!f && kandidaat) onKlaar(kandidaat);
  }

  return (
    <div className="grid gap-3 p-4" style={{ borderBottom: "1px solid var(--a-border)", background: "var(--a-panel-2)" }}>
      <p className="text-[0.8125rem] font-semibold" style={{ color: "var(--a-text)" }}>
        Nieuwe kandidaat
      </p>
      <label className={LABEL} style={mute} htmlFor="kd-naam">
        Naam
        <input id="kd-naam" type="text" maxLength={MAX_NAAM} className="a-input mt-1" value={naam} onChange={(e) => setNaam(e.target.value)} autoComplete="off" />
      </label>
      <label className={LABEL} style={mute} htmlFor="kd-email">
        E-mailadres (nodig om later een account aan te maken)
        <input id="kd-email" type="email" className="a-input mt-1" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="off" />
      </label>
      <label className={LABEL} style={mute} htmlFor="kd-telefoon">
        Telefoonnummer
        <input id="kd-telefoon" type="tel" maxLength={40} className="a-input mt-1" value={telefoon} onChange={(e) => setTelefoon(e.target.value)} autoComplete="off" />
      </label>
      <label className={LABEL} style={mute} htmlFor="kd-functie">
        Functie
        <select id="kd-functie" className="a-input mt-1" value={functie} onChange={(e) => setFunctie(FUNCTIES.find((f) => f === e.target.value) ?? "anders")}>
          {FUNCTIES.map((f) => (
            <option key={f} value={f}>
              {FUNCTIE_LABEL[f]}
            </option>
          ))}
        </select>
      </label>
      <label className={LABEL} style={mute} htmlFor="kd-bron">
        Via (bijvoorbeeld Indeed)
        <input id="kd-bron" type="text" maxLength={MAX_BRON} className="a-input mt-1" value={bron} onChange={(e) => setBron(e.target.value)} />
      </label>
      <label className={LABEL} style={mute} htmlFor="kd-afspraak">
        Gesprek op (dag en tijd)
        <input id="kd-afspraak" type="datetime-local" className="a-input mt-1" value={afspraak} onChange={(e) => setAfspraak(e.target.value)} />
      </label>
      <div className="flex justify-end gap-2">
        <button type="button" className="a-btn a-btn-ghost text-xs" onClick={onTerug}>
          Terug
        </button>
        <button type="button" className="a-btn a-btn-primary text-xs" onClick={() => void bewaar()}>
          {bezig ? "Bezig…" : "Toevoegen"}
        </button>
      </div>
      <Fout tekst={fout} />
    </div>
  );
}

// ---------------------------------------------------------------------------
// Eén vraag uit het script, met een eigen notitieveld dat zichzelf bewaart
// ---------------------------------------------------------------------------

function VraagVeld({ kandidaatId, vraagId, vraag, hint, begin, onBewaard }: { kandidaatId: string; vraagId: string; vraag: string; hint?: string; begin: string; onBewaard: (k: Kandidaat) => void }) {
  const [tekst, setTekst] = useState(begin);
  const [fout, setFout] = useState<string | null>(null);
  const bewaard = useRef(begin);
  const laatste = useRef(begin);
  const pogingen = useRef(0);
  const wacht = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Bewaart wat er nu in het veld staat. Mislukt het, dan staat de melding onder dit veld en volgt er vanzelf een nieuwe
  // poging (hoogstens vijf: een reeks weigeringen ziet de server als een aanval).
  async function bewaar() {
    if (wacht.current) clearTimeout(wacht.current);
    wacht.current = null;
    const waarde = laatste.current;
    if (waarde.trim() === bewaard.current.trim()) return;
    const uit = await stuur("PATCH", `/api/admin/kandidaten/${kandidaatId}`, { antwoorden: { [vraagId]: waarde } });
    setFout(uit.fout);
    if (!uit.fout && uit.kandidaat) {
      pogingen.current = 0;
      bewaard.current = waarde;
      onBewaard(uit.kandidaat);
      // is er tijdens het opslaan verder getypt, dan gaat dat er meteen achteraan
      if (laatste.current.trim() !== waarde.trim() && !wacht.current) wacht.current = setTimeout(() => void bewaar(), 1500);
    } else if (pogingen.current++ < 5 && !wacht.current) {
      wacht.current = setTimeout(() => void bewaar(), 5000);
    }
  }

  // tabblad sluiten of verversen terwijl er nog iets niet bewaard is: de browser vraagt het eerst
  useEffect(() => {
    const waarschuw = (e: BeforeUnloadEvent) => {
      if (laatste.current.trim() !== bewaard.current.trim()) e.preventDefault();
    };
    window.addEventListener("beforeunload", waarschuw);
    return () => {
      window.removeEventListener("beforeunload", waarschuw);
      if (wacht.current) clearTimeout(wacht.current);
    };
  }, []);

  const veld = `vraag-${kandidaatId}-${vraagId}`;
  return (
    <li className="py-3" style={{ borderTop: "1px solid var(--a-border)" }}>
      <label htmlFor={veld} className="block text-[0.875rem] font-medium" style={{ color: "var(--a-text)" }}>
        {vraag}
      </label>
      {hint ? (
        <p className="mt-0.5 text-xs" style={mute}>
          {hint}
        </p>
      ) : null}
      <textarea
        id={veld}
        rows={2}
        maxLength={MAX_ANTWOORD}
        className="a-input mt-2 text-[0.8125rem]"
        placeholder="Wat zei de kandidaat?"
        value={tekst}
        onChange={(e) => {
          const waarde = e.target.value;
          setTekst(waarde);
          laatste.current = waarde;
          pogingen.current = 0;
          if (wacht.current) clearTimeout(wacht.current);
          wacht.current = setTimeout(() => void bewaar(), 1500);
        }}
        onBlur={() => void bewaar()}
      />
      <Fout tekst={fout} />
    </li>
  );
}

// ---------------------------------------------------------------------------
// Het script
// ---------------------------------------------------------------------------

function Script({ k, blokken, onBewaard, onFout }: { k: Kandidaat; blokken: ScriptBlok[]; onBewaard: (k: Kandidaat) => void; onFout: (f: string | null) => void }) {
  // de vinkjes staan meteen goed en gaan als hele lijst naar de server: twee snelle klikken overschrijven elkaar niet
  const [aangevinkt, setAangevinkt] = useState(k.vlaggen);
  const stand = useRef(k.vlaggen);

  async function vlag(id: string, aan: boolean) {
    const vlaggen = aan ? [...stand.current.filter((v) => v !== id), id] : stand.current.filter((v) => v !== id);
    stand.current = vlaggen;
    setAangevinkt(vlaggen);
    const { fout, kandidaat } = await stuur("PATCH", `/api/admin/kandidaten/${k.id}`, { vlaggen });
    onFout(fout);
    if (fout) {
      const terug = aan ? stand.current.filter((v) => v !== id) : [...stand.current, id];
      stand.current = terug;
      setAangevinkt(terug);
    } else if (kandidaat) onBewaard(kandidaat);
  }

  return (
    <div className="grid gap-4">
      {blokken.map((blok) => (
        <section key={blok.id} className="rounded-lg p-4" style={{ background: blok.alleenVoorJou ? "var(--a-warn-soft, var(--a-panel-2))" : "var(--a-panel-2)", boxShadow: blok.alleenVoorJou ? "inset 3px 0 0 var(--a-warn, #b45309)" : undefined }}>
          <h3 className="text-[0.875rem] font-semibold" style={{ color: "var(--a-text)" }}>
            {blok.titel}
            {blok.alleenVoorJou ? (
              <span className="ml-2 text-xs font-normal" style={mute}>
                niet hardop zeggen
              </span>
            ) : null}
          </h3>
          {blok.zeg?.map((zin, i) => (
            <p key={i} className="mt-2 pl-3 text-[0.875rem] leading-relaxed" style={{ color: "var(--a-text)", borderLeft: "2px solid var(--a-accent)" }}>
              {zin}
            </p>
          ))}
          {blok.punten ? (
            <ul className="mt-2 list-disc space-y-1 pl-5 text-[0.8125rem] leading-relaxed" style={{ color: "var(--a-dim)" }}>
              {blok.punten.map((punt, i) => (
                <li key={i}>{punt}</li>
              ))}
            </ul>
          ) : null}
          {blok.vragen ? (
            <ul className="mt-2">
              {blok.vragen.map((v) => (
                <VraagVeld key={`${k.id}-${v.id}`} kandidaatId={k.id} vraagId={v.id} vraag={v.vraag} {...(v.hint ? { hint: v.hint } : {})} begin={k.antwoorden[v.id] ?? ""} onBewaard={onBewaard} />
              ))}
            </ul>
          ) : null}
          {blok.vlaggen ? (
            <ul className="mt-2 grid gap-1.5">
              {blok.vlaggen.map((v) => (
                <li key={v.id}>
                  <label className="flex items-center gap-2 text-[0.8125rem]" style={{ color: "var(--a-text)" }}>
                    <input type="checkbox" checked={aangevinkt.includes(v.id)} onChange={(e) => void vlag(v.id, e.target.checked)} />
                    {v.tekst}
                  </label>
                </li>
              ))}
            </ul>
          ) : null}
        </section>
      ))}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Gegevens wijzigen
// ---------------------------------------------------------------------------

function GegevensFormulier({ k, onBewaard, onTerug }: { k: Kandidaat; onBewaard: (k: Kandidaat) => void; onTerug: () => void }) {
  const [naam, setNaam] = useState(k.naam);
  const [email, setEmail] = useState(k.email ?? "");
  const [telefoon, setTelefoon] = useState(k.telefoon ?? "");
  const [functie, setFunctie] = useState<KandidaatFunctie>(k.functie);
  const [bron, setBron] = useState(k.bron);
  const [bezig, setBezig] = useState(false);
  const [fout, setFout] = useState<string | null>(null);

  async function bewaar() {
    if (bezig) return;
    setBezig(true);
    const { fout: f, kandidaat } = await stuur("PATCH", `/api/admin/kandidaten/${k.id}`, { naam, email: email.trim(), telefoon, functie, bron });
    setBezig(false);
    setFout(f);
    if (!f && kandidaat) {
      onBewaard(kandidaat);
      onTerug();
    }
  }

  return (
    <div className="mt-3 grid gap-3 rounded-lg p-4 sm:grid-cols-2" style={{ background: "var(--a-panel-2)" }}>
      <label className={LABEL} style={mute} htmlFor="kg-naam">
        Naam
        <input id="kg-naam" type="text" maxLength={MAX_NAAM} className="a-input mt-1" value={naam} onChange={(e) => setNaam(e.target.value)} />
      </label>
      <label className={LABEL} style={mute} htmlFor="kg-email">
        E-mailadres
        <input id="kg-email" type="email" className="a-input mt-1" value={email} onChange={(e) => setEmail(e.target.value)} />
      </label>
      <label className={LABEL} style={mute} htmlFor="kg-telefoon">
        Telefoonnummer
        <input id="kg-telefoon" type="tel" maxLength={40} className="a-input mt-1" value={telefoon} onChange={(e) => setTelefoon(e.target.value)} />
      </label>
      <label className={LABEL} style={mute} htmlFor="kg-functie">
        Functie
        <select id="kg-functie" className="a-input mt-1" value={functie} onChange={(e) => setFunctie(FUNCTIES.find((f) => f === e.target.value) ?? "anders")}>
          {FUNCTIES.map((f) => (
            <option key={f} value={f}>
              {FUNCTIE_LABEL[f]}
            </option>
          ))}
        </select>
      </label>
      <label className={LABEL} style={mute} htmlFor="kg-bron">
        Via
        <input id="kg-bron" type="text" maxLength={MAX_BRON} className="a-input mt-1" value={bron} onChange={(e) => setBron(e.target.value)} />
      </label>
      <div className="flex items-end justify-end gap-2">
        <button type="button" className="a-btn a-btn-ghost text-xs" onClick={onTerug}>
          Terug
        </button>
        <button type="button" className="a-btn a-btn-primary text-xs" onClick={() => void bewaar()}>
          {bezig ? "Bezig…" : "Opslaan"}
        </button>
      </div>
      <div className="sm:col-span-2">
        <Fout tekst={fout} />
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Account aanmaken: de bestaande uitnodiging per mail van Beheer
// ---------------------------------------------------------------------------

function AccountKnop({ k, onBewaard }: { k: Kandidaat; onBewaard: (k: Kandidaat) => void }) {
  const [stap, setStap] = useState<"rust" | "vraag" | "bezig">("rust");
  const [fout, setFout] = useState<string | null>(null);
  const [gelukt, setGelukt] = useState<string | null>(null);
  const doel = uitnodigApi(k.functie);

  if (!doel) {
    return (
      <p className="text-xs" style={mute}>
        Voor deze functie is er geen eigen werkplek. Kies de functie Verkoper of Klantenservice om een account te kunnen aanmaken.
      </p>
    );
  }
  if (!k.email) {
    return (
      <p className="text-xs" style={mute}>
        Vul eerst een e-mailadres in (Gegevens wijzigen). Daar gaat de uitnodiging voor het account naartoe.
      </p>
    );
  }
  const email = k.email;

  async function nodigUit() {
    setStap("bezig");
    setGelukt(null);
    const r = await fetch(doel?.api ?? "", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, naam: k.naam, aan: true }) }).catch(() => null);
    const d = ((await r?.json().catch(() => null)) ?? {}) as { status?: "partner" | "uitgenodigd"; gemaild?: boolean; error?: { message?: string } };
    if (!r?.ok) {
      setFout(d.error?.message ?? "De uitnodiging versturen lukte niet. Probeer het opnieuw.");
      setStap("rust");
      return;
    }
    setFout(null);
    setGelukt(medewerkerMelding(email, { api: doel?.api ?? "", rol: k.functie === "verkoper" ? "verkoper" : "klantenservicemedewerker", dashboard: doel?.werkplek ?? "" }, d));
    // alleen vastleggen als de mail echt weg is (bij een bestaand account kan de rol aan staan terwijl de mail mislukte)
    if (d.status !== "partner" || d.gemaild) {
      const { kandidaat } = await stuur("PATCH", `/api/admin/kandidaten/${k.id}`, { uitgenodigd: true });
      if (kandidaat) onBewaard(kandidaat);
    }
    setStap("rust");
  }

  return (
    <div>
      {k.uitgenodigdOp ? (
        <p className="mb-2 text-xs" style={{ color: "var(--a-ok, #15803d)" }}>
          Uitnodiging gemaild op {momentKort(k.uitgenodigdOp)}.
        </p>
      ) : null}
      {stap === "rust" ? (
        <button type="button" className="a-btn a-btn-primary text-xs" onClick={() => setStap("vraag")}>
          {k.uitgenodigdOp ? "Uitnodiging opnieuw mailen" : "Account aanmaken"}
        </button>
      ) : (
        <div className="rounded-lg p-3" style={{ background: "var(--a-panel-2)" }}>
          <p className="text-[0.8125rem]" style={{ color: "var(--a-text)" }}>
            {k.naam} krijgt op {email} een mail. Heeft die persoon al een account, dan staat de werkplek op {doel.werkplek} meteen aan; anders na het aanmaken van een account. {k.functie === "verkoper" ? "Doe dit pas als het formulier en het getekende contract terug zijn en het KvK-nummer klopt." : "Doe dit pas als jullie het eens zijn."}
          </p>
          <div className="mt-2 flex gap-2">
            <button type="button" className="a-btn a-btn-ghost text-xs" disabled={stap === "bezig"} onClick={() => setStap("rust")}>
              Terug
            </button>
            <button type="button" className="a-btn a-btn-primary text-xs" disabled={stap === "bezig"} onClick={() => void nodigUit()}>
              {stap === "bezig" ? "Bezig…" : "Ja, mail de uitnodiging"}
            </button>
          </div>
        </div>
      )}
      <Fout tekst={fout} />
      {gelukt ? (
        <p role="status" className="mt-2 text-xs" style={{ color: "var(--a-ok, #15803d)" }}>
          {gelukt}
        </p>
      ) : null}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Losse notities
// ---------------------------------------------------------------------------

function Notities({ k, onBewaard }: { k: Kandidaat; onBewaard: (k: Kandidaat) => void }) {
  const [tekst, setTekst] = useState("");

  // een getypte notitie die nog niet bewaard is: de browser vraagt het eerst bij sluiten of verversen
  useEffect(() => {
    if (!tekst.trim()) return;
    const waarschuw = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", waarschuw);
    return () => window.removeEventListener("beforeunload", waarschuw);
  }, [tekst]);
  const [bezig, setBezig] = useState(false);
  const [fout, setFout] = useState<string | null>(null);

  async function voegToe() {
    if (bezig) return;
    if (!tekst.trim()) {
      setFout("Schrijf eerst iets in de notitie.");
      return;
    }
    setBezig(true);
    const { fout: f, kandidaat } = await stuur("PATCH", `/api/admin/kandidaten/${k.id}`, { notitie: tekst });
    setBezig(false);
    setFout(f);
    if (!f && kandidaat) {
      setTekst("");
      onBewaard(kandidaat);
    }
  }

  async function weg(id: string) {
    const { fout: f, kandidaat } = await stuur("PATCH", `/api/admin/kandidaten/${k.id}`, { notitieWeg: id });
    setFout(f);
    if (!f && kandidaat) onBewaard(kandidaat);
  }

  const veld = `notitie-${k.id}`;
  return (
    <div>
      <label htmlFor={veld} className={LABEL} style={mute}>
        Nieuwe notitie (alleen wat met het werk te maken heeft)
      </label>
      <textarea id={veld} rows={3} maxLength={MAX_NOTITIE} className="a-input mt-1 text-[0.8125rem]" value={tekst} onChange={(e) => setTekst(e.target.value)} placeholder="Bijvoorbeeld: belt donderdag terug, wil eerst het contract lezen." />
      <div className="mt-2 flex justify-end">
        <button type="button" className="a-btn a-btn-primary text-xs" onClick={() => void voegToe()}>
          {bezig ? "Bezig…" : "Notitie bewaren"}
        </button>
      </div>
      <Fout tekst={fout} />
      {k.notities.length > 0 ? (
        <ul className="mt-3 grid gap-2">
          {k.notities.map((n) => (
            <li key={n.id} className="rounded-lg p-3" style={{ background: "var(--a-panel-2)" }}>
              <div className="flex items-start justify-between gap-3">
                <span className="text-[0.6875rem]" style={mute}>
                  {momentKort(n.at)}
                </span>
                <button type="button" className="text-[0.6875rem] hover:underline" style={mute} onClick={() => void weg(n.id)} aria-label={`Notitie van ${momentKort(n.at)} weghalen`}>
                  Weghalen
                </button>
              </div>
              <p className="mt-1 whitespace-pre-wrap text-[0.8125rem] leading-relaxed [overflow-wrap:anywhere]" style={{ color: "var(--a-text)" }}>
                {n.tekst}
              </p>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Eén kandidaat
// ---------------------------------------------------------------------------

function KandidaatKaart({ k, vast, nu, onBewaard, onWeg }: { k: Kandidaat; vast: ScriptVast; nu: string; onBewaard: (k: Kandidaat) => void; onWeg: (id: string) => void }) {
  const [wijzig, setWijzig] = useState(false);
  const [wisVraag, setWisVraag] = useState(false);
  const [fout, setFout] = useState<string | null>(null);
  const [bewaardOp, setBewaardOp] = useState<string | null>(null);

  const blokken = useMemo(() => gesprekScript(k.functie, { ...vast, voornaam: voornaamVan(k.naam), bron: k.bron }), [k.functie, k.naam, k.bron, vast]);

  function klaar(nieuw: Kandidaat) {
    setBewaardOp(nieuw.bijgewerkt);
    onBewaard(nieuw);
  }

  async function zet(body: unknown) {
    const { fout: f, kandidaat } = await stuur("PATCH", `/api/admin/kandidaten/${k.id}`, body);
    setFout(f);
    if (!f && kandidaat) klaar(kandidaat);
  }

  async function wis() {
    const { fout: f } = await stuur("DELETE", `/api/admin/kandidaten/${k.id}`);
    setFout(f);
    if (!f) onWeg(k.id);
  }

  const oud = bewaartermijnVoorbij(k, new Date(nu));
  const medewerker = k.status === "aangenomen";

  return (
    <article>
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg font-semibold tracking-tight [overflow-wrap:anywhere]" style={{ color: "var(--a-text)" }}>
            {k.naam}
          </h2>
          <p className="mt-0.5 text-[0.8125rem]" style={{ color: "var(--a-dim)" }}>
            {FUNCTIE_LABEL[k.functie]}
            {k.bron ? ` · via ${k.bron}` : ""}
          </p>
          <p className="mt-0.5 text-[0.8125rem] [overflow-wrap:anywhere]" style={{ color: "var(--a-dim)" }}>
            {k.email ? (
              <a href={`mailto:${k.email}`} className="hover:underline" style={{ color: "var(--a-accent-ink)" }}>
                {k.email}
              </a>
            ) : (
              "Nog geen e-mailadres"
            )}
            {k.telefoon ? (
              <>
                {" · "}
                <a href={`tel:${k.telefoon}`} className="hover:underline" style={{ color: "var(--a-accent-ink)" }}>
                  {k.telefoon}
                </a>
              </>
            ) : null}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Pill tone={STATUS_TOON[k.status]}>{STATUS_LABEL[k.status]}</Pill>
          <button type="button" className="a-btn a-btn-ghost text-xs" onClick={() => setWijzig((v) => !v)}>
            Gegevens wijzigen
          </button>
        </div>
      </header>

      {wijzig ? <GegevensFormulier k={k} onBewaard={klaar} onTerug={() => setWijzig(false)} /> : null}

      {oud ? (
        <p role="status" className="mt-3 rounded-lg px-4 py-2.5 text-[0.8125rem]" style={{ background: "var(--a-warn-soft, var(--a-panel-2))", color: "var(--a-text)" }}>
          Deze gegevens zijn ouder dan {BEWAAR_MAANDEN} maanden en de kandidaat is niet aangenomen. Verwijder ze, tenzij de kandidaat heeft gezegd dat je ze langer mag bewaren.
        </p>
      ) : null}

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className={LABEL} style={mute} htmlFor={`afspraak-${k.id}`}>
          Gesprek op
          <input
            id={`afspraak-${k.id}`}
            key={k.afspraak ?? "geen"}
            type="datetime-local"
            className="a-input mt-1"
            defaultValue={k.afspraak ? amsterdamLocalInput(k.afspraak) : ""}
            onBlur={(e) => {
              const waarde = e.target.value;
              if (waarde !== (k.afspraak ? amsterdamLocalInput(k.afspraak) : "")) void zet({ afspraak: waarde });
            }}
          />
          {k.afspraak ? (
            <span className="mt-1 block font-normal">
              {afspraakLabel(k.afspraak)}. Je krijgt {HERINNER_MINUTEN} minuten vooraf een melding.
            </span>
          ) : null}
        </label>
        <label className={LABEL} style={mute} htmlFor={`status-${k.id}`}>
          Status
          <select id={`status-${k.id}`} className="a-input mt-1" value={k.status} onChange={(e) => void zet({ status: e.target.value })}>
            {STATUSSEN.map((s) => (
              <option key={s} value={s}>
                {STATUS_LABEL[s]}
              </option>
            ))}
          </select>
          <span className="mt-1 block font-normal">{medewerker ? "Staat bij Medewerkers." : "Kies Aangenomen zodra jullie het eens zijn; dan staat hij of zij bij Medewerkers."}</span>
        </label>
      </div>

      <Fout tekst={fout} />
      <p role="status" className="mt-2 min-h-[1rem] text-[0.6875rem]" style={mute}>
        {bewaardOp ? `Opgeslagen om ${momentKort(bewaardOp).split(", ")[1] ?? ""}` : "Je antwoorden bij de vragen worden vanzelf bewaard. Een losse notitie bewaar je met de knop Notitie bewaren."}
      </p>

      <div className="mt-2 grid items-start gap-6 xl:grid-cols-[1.5fr_1fr]">
        <div className="min-w-0">
          <h3 className="mb-2 text-xs font-medium" style={mute}>
            {medewerker ? "Het gesprek" : "Script voor het gesprek"}
          </h3>
          <Script k={k} blokken={blokken} onBewaard={klaar} onFout={setFout} />
        </div>
        <div className="grid min-w-0 gap-6">
          <section>
            <h3 className="mb-2 text-xs font-medium" style={mute}>
              Notities
            </h3>
            <Notities k={k} onBewaard={klaar} />
          </section>
          <section>
            <h3 className="mb-2 text-xs font-medium" style={mute}>
              Account
            </h3>
            <AccountKnop k={k} onBewaard={klaar} />
            <p className="mt-2 text-xs">
              <Link href="/admin/medewerkers" className="underline">
                Medewerkers & rechten
              </Link>{" "}
              <span style={mute}>(wie welk dashboard mag openen)</span>
            </p>
          </section>
          <section>
            <h3 className="mb-2 text-xs font-medium" style={mute}>
              Verwijderen
            </h3>
            {wisVraag ? (
              <div className="rounded-lg p-3" style={{ background: "var(--a-panel-2)" }}>
                <p className="text-[0.8125rem]" style={{ color: "var(--a-text)" }}>
                  {k.naam} en alle notities gaan weg. Dat is niet terug te draaien. Een account dat al is aangemaakt, blijft bestaan.
                </p>
                <div className="mt-2 flex gap-2">
                  <button type="button" className="a-btn a-btn-ghost text-xs" onClick={() => setWisVraag(false)}>
                    Terug
                  </button>
                  <button type="button" className="a-btn a-btn-ghost text-xs" style={{ color: "var(--a-crit, #b42318)" }} onClick={() => void wis()}>
                    Ja, verwijderen
                  </button>
                </div>
              </div>
            ) : (
              <button type="button" className="a-btn a-btn-ghost text-xs" onClick={() => setWisVraag(true)}>
                Kandidaat verwijderen
              </button>
            )}
          </section>
        </div>
      </div>
    </article>
  );
}

// ---------------------------------------------------------------------------
// Het bord
// ---------------------------------------------------------------------------

export function KandidatenBord({ kandidaten, vast, nu }: { kandidaten: Kandidaat[]; vast: ScriptVast; nu: string }) {
  const [lijst, setLijst] = useState(kandidaten);
  const [map, setMap] = useState<KandidaatMap>("kandidaten");
  const [gekozen, setGekozen] = useState<string | null>(kandidaten.find((k) => mapVan(k.status) === "kandidaten")?.id ?? null);
  const [nieuw, setNieuw] = useState(false);

  // De pagina kan uit het geheugen van de browser komen (terug/vooruit) met een oude lijst: haal bij het openen de stand
  // van nu op, en toon de invoervelden pas daarmee. Anders overschrijft een oud, leeg veld een bewaard antwoord.
  const [vers, setVers] = useState(false);
  useEffect(() => {
    void (async () => {
      const r = await fetch("/api/admin/kandidaten", { cache: "no-store" }).catch(() => null);
      const d = (await r?.json().catch(() => null)) as { kandidaten?: Kandidaat[] } | null | undefined;
      if (r?.ok && d?.kandidaten) setLijst(d.kandidaten);
      setVers(true);
    })();
  }, []);

  // een kandidaat die de pagina er later bij zet (Gesprek voorbereiden bij een open sollicitatie) komt in de lijst,
  // zonder dat het bord opnieuw begint
  const [vorige, setVorige] = useState(kandidaten);
  if (kandidaten !== vorige) {
    setVorige(kandidaten);
    setLijst((oud) => {
      const bekend = new Set(oud.map((o) => o.id));
      const erbij = kandidaten.filter((k) => !bekend.has(k.id));
      return erbij.length > 0 ? [...erbij, ...oud] : oud;
    });
  }

  const lijstRef = useRef(lijst);
  useEffect(() => {
    lijstRef.current = lijst;
  }, [lijst]);

  const perMap = useMemo(() => {
    const tel: Record<KandidaatMap, number> = { kandidaten: 0, medewerkers: 0, afgerond: 0 };
    for (const k of lijst) tel[mapVan(k.status)] += 1;
    return tel;
  }, [lijst]);
  const zichtbaar = useMemo(() => sorteerKandidaten(lijst.filter((k) => mapVan(k.status) === map)), [lijst, map]);
  const huidig = lijst.find((k) => k.id === gekozen) ?? null;

  function bewaard(k: Kandidaat) {
    const voor = lijstRef.current.find((o) => o.id === k.id);
    setLijst((oud) => (oud.some((o) => o.id === k.id) ? oud.map((o) => (o.id === k.id ? k : o)) : [k, ...oud]));
    // verhuist iemand naar een andere map (aangenomen, past niet), dan gaat de lijst mee; anders blijft de gekozen map staan
    if (!voor || mapVan(voor.status) !== mapVan(k.status)) setMap(mapVan(k.status));
  }

  return (
    <section className="a-panel grid overflow-hidden lg:grid-cols-[20rem_1fr]" aria-label="Gesprekken en medewerkers">
      <div className="min-w-0 lg:border-r" style={rand}>
        <div className="flex items-center justify-between gap-2 p-3" style={{ borderBottom: "1px solid var(--a-border)" }}>
          <div className="flex flex-wrap gap-1" role="group" aria-label="Kies een lijst">
            {MAPPEN.map((m) => (
              <button key={m} type="button" aria-pressed={m === map} onClick={() => setMap(m)} className="rounded-full px-2.5 py-1 text-xs font-medium" style={m === map ? { background: "var(--a-accent-soft)", color: "var(--a-accent-ink)" } : { color: "var(--a-dim)" }}>
                {MAP_LABEL[m]} ({perMap[m]})
              </button>
            ))}
          </div>
        </div>
        {nieuw ? (
          <NieuwFormulier
            onTerug={() => setNieuw(false)}
            onKlaar={(k) => {
              bewaard(k);
              setGekozen(k.id);
              setNieuw(false);
            }}
          />
        ) : (
          <div className="p-3" style={{ borderBottom: "1px solid var(--a-border)" }}>
            <button type="button" className="a-btn a-btn-primary w-full text-xs" onClick={() => setNieuw(true)}>
              Nieuwe kandidaat
            </button>
          </div>
        )}
        <ul className="max-h-[36rem] overflow-y-auto">
          {zichtbaar.length === 0 ? (
            <li className="px-4 py-8 text-center text-xs" style={mute}>
              {map === "kandidaten" ? "Nog geen kandidaten. Voeg er een toe met de knop hierboven." : map === "medewerkers" ? "Nog niemand aangenomen." : "Nog niemand afgerond."}
            </li>
          ) : null}
          {zichtbaar.map((k) => {
            const aan = k.id === gekozen;
            return (
              <li key={k.id} style={{ borderBottom: "1px solid var(--a-border)" }}>
                <button type="button" onClick={() => setGekozen(k.id)} aria-current={aan ? "true" : undefined} className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-[var(--a-panel-2)]" style={aan ? { background: "var(--a-panel-2)", boxShadow: "inset 2px 0 0 var(--a-accent)" } : undefined}>
                  <Avatar name={k.naam} />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[0.8125rem] font-medium" style={{ color: "var(--a-text)" }}>
                      {k.naam}
                    </span>
                    <span className="block truncate text-xs" style={mute}>
                      {k.afspraak && mapVan(k.status) === "kandidaten" ? afspraakLabel(k.afspraak) : STATUS_LABEL[k.status]}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="min-w-0 p-4 sm:p-6">
        {huidig && !vers ? (
          <p className="text-xs" style={mute}>
            Laden…
          </p>
        ) : huidig ? (
          <KandidaatKaart
            key={huidig.id}
            k={huidig}
            vast={vast}
            nu={nu}
            onBewaard={bewaard}
            onWeg={(id) => {
              setLijst((oud) => oud.filter((o) => o.id !== id));
              setGekozen(null);
            }}
          />
        ) : (
          <Empty title="Kies iemand uit de lijst" body="Of voeg een nieuwe kandidaat toe. Tijdens het gesprek zie je hier het script en kun je bij elke vraag meteen opschrijven wat de kandidaat zegt." />
        )}
      </div>
    </section>
  );
}
