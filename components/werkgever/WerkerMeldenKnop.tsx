"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useT } from "@/components/i18n/I18nProvider";
import { fmt } from "@/lib/i18n/dictionaries";
import { Dialoog } from "@/components/werkgever/Dialoog";
import { SUPPORT_CHAT_WERKGEVER } from "@/lib/hulp/hulpjes";
import { MELD_REDENEN, MELD_TOELICHTING_MAX, MELD_TOELICHTING_MIN, controleerMelding, type MeldReden } from "@/lib/werkgever/werker-melden";

// "Melden" bij een werker (9 dec 2026): bij een reactie op een klus, op de profielkaart en op /werkgever/bewaard. Een korte
// dialoog met een reden en een toelichting; de melding gaat naar het eigen gesprek van het bedrijf met Support en meteen naar
// een medewerker (app/api/werkgever/werker-melden). De werker krijgt er geen bericht over. Fouten staan in role="alert".

export function WerkerMeldenKnop({
  werkerUserId,
  naam,
  shiftId,
  idVoorvoegsel = "melden",
  klein = false,
  inline = false,
}: {
  werkerUserId: string;
  /** de naam zoals het bedrijf hem nu mag zien */
  naam: string;
  /** de klus waar de melding bij hoort, als die er is */
  shiftId?: string | undefined;
  idVoorvoegsel?: string;
  /** alleen een tekstlink (in een volle rij), in plaats van een knop met rand */
  klein?: boolean;
  /** een paneel onder de knop in plaats van een dialoog (binnen een venster dat zelf een dialoog is) */
  inline?: boolean;
}) {
  const m = useT().melden;
  const [open, setOpen] = useState(false);
  const [reden, setReden] = useState<MeldReden | "">("");
  const [toelichting, setToelichting] = useState("");
  const [bezig, setBezig] = useState(false);
  const [fout, setFout] = useState<string | null>(null);
  const [klaar, setKlaar] = useState(false);
  const dialoogId = `${idVoorvoegsel}-${werkerUserId}`;

  function openen() {
    setReden("");
    setToelichting("");
    setFout(null);
    setKlaar(false);
    setOpen(true);
  }

  async function verstuur(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (bezig || klaar) return;
    const c = controleerMelding({ reden, toelichting });
    if (!c.ok) {
      setFout(c.fout === "reden" ? m.mistReden : fmt(m.mistToelichting, { min: MELD_TOELICHTING_MIN }));
      return;
    }
    setBezig(true);
    setFout(null);
    try {
      const res = await fetch("/api/werkgever/werker-melden", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ werkerUserId, ...(shiftId ? { shiftId } : {}), reden: c.reden, toelichting: c.toelichting }),
      });
      if (res.status === 429) setFout(m.teVeel);
      else if (!res.ok) setFout(m.fout);
      else setKlaar(true);
    } catch {
      setFout(m.fout);
    } finally {
      setBezig(false);
    }
  }

  const titel = fmt(m.titel, { naam });
  const uitleg = fmt(m.uitleg, { naam });
  const knop = (
    <button
      type="button"
      onClick={inline && open ? () => setOpen(false) : openen}
      {...(inline ? { "aria-expanded": open, "aria-controls": `${dialoogId}-paneel` } : { "aria-haspopup": "dialog" as const })}
      aria-label={fmt(m.knopLabel, { naam })}
      className={
        klein
          ? "inline-flex min-h-9 items-center text-xs font-medium text-neutralx-500 underline-offset-2 hover:text-crit hover:underline"
          : "inline-flex min-h-9 items-center gap-1.5 rounded-full border border-hairstrong px-2.5 py-1 text-xs font-medium text-neutralx-500 transition hover:border-crit/40 hover:text-crit"
      }
    >
      {m.knop}
    </button>
  );
  const knoppen = klaar ? (
    <>
      <button type="button" onClick={() => setOpen(false)} className="btn-ghost">
        {m.sluiten}
      </button>
      <Link href={SUPPORT_CHAT_WERKGEVER} className="btn-primary">
        {m.naarChat}
      </Link>
    </>
  ) : (
    <>
      <button type="button" onClick={() => setOpen(false)} disabled={bezig} className="btn-ghost">
        {m.annuleren}
      </button>
      <button type="submit" disabled={bezig} aria-busy={bezig} className="btn-primary">
        {bezig ? m.bezig : m.versturen}
      </button>
    </>
  );
  const velden = klaar ? (
    <p role="status" className="mt-4 text-sm font-semibold leading-relaxed text-ok">
      {m.klaar}
    </p>
  ) : (
    <>
      <fieldset className="mt-4">
        <legend className="text-sm font-semibold text-ink">{m.redenKop}</legend>
        <div className="mt-2 grid gap-1.5">
          {MELD_REDENEN.map((r) => (
            <label key={r} className={`flex min-h-11 items-center gap-2 rounded-lg border px-3 text-sm ${reden === r ? "border-brand-400 bg-brand-50" : "border-hair"}`}>
              <input type="radio" name={`${dialoogId}-reden`} value={r} checked={reden === r} onChange={() => setReden(r)} className="h-4 w-4 accent-brand-600" />
              <span>{m.redenen[r]}</span>
            </label>
          ))}
        </div>
      </fieldset>
      <label htmlFor={`${dialoogId}-toelichting`} className="mt-4 block text-sm font-semibold text-ink">
        {m.toelichting}
      </label>
      <textarea
        id={`${dialoogId}-toelichting`}
        value={toelichting}
        onChange={(e) => setToelichting(e.target.value)}
        rows={4}
        maxLength={MELD_TOELICHTING_MAX}
        placeholder={m.toelichtingPh}
        aria-describedby={`${dialoogId}-teller`}
        className="mt-1.5 w-full rounded-lg border border-hairstrong bg-paper-soft px-3 py-2 text-sm outline-none focus:border-brand-500"
      />
      <p id={`${dialoogId}-teller`} className="mt-1 text-right text-xs text-neutralx-500">
        {fmt(m.teller, { n: toelichting.trim().length, max: MELD_TOELICHTING_MAX })}
      </p>
      {fout ? (
        <p role="alert" className="mt-2 text-sm font-semibold text-crit">
          {fout}
        </p>
      ) : null}
    </>
  );

  // in een venster dat zelf al een dialoog is (de profielkaart): geen dialoog erin, maar een paneel eronder
  if (inline) {
    const binnen = (
      <>
        <p id={`${dialoogId}-titel`} className="text-sm font-semibold text-ink">
          {titel}
        </p>
        <p className="mt-1 text-xs leading-relaxed text-neutralx-600">{uitleg}</p>
        {velden}
        <div className="mt-3 flex flex-wrap justify-end gap-2">{knoppen}</div>
      </>
    );
    return (
      <>
        {knop}
        {open ? (
          klaar ? (
            <div id={`${dialoogId}-paneel`} className="basis-full rounded-xl border border-hair bg-paper-soft/60 p-4">
              {binnen}
            </div>
          ) : (
            <form
              id={`${dialoogId}-paneel`}
              onSubmit={(e) => void verstuur(e)}
              noValidate
              aria-labelledby={`${dialoogId}-titel`}
              className="basis-full rounded-xl border border-hair bg-paper-soft/60 p-4"
            >
              {binnen}
            </form>
          )
        ) : null}
      </>
    );
  }

  return (
    <>
      {knop}
      <Dialoog
        open={open}
        id={dialoogId}
        titel={titel}
        uitleg={uitleg}
        onSluit={() => (bezig ? undefined : setOpen(false))}
        sluitLabel={m.sluiten}
        onVerstuur={klaar ? undefined : (e) => void verstuur(e)}
        acties={knoppen}
      >
        {velden}
      </Dialoog>
    </>
  );
}
