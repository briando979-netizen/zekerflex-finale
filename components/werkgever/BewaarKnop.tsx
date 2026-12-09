"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/ui/Toast";
import { useT } from "@/components/i18n/I18nProvider";
import { fmt } from "@/lib/i18n/dictionaries";
import { Dialoog } from "@/components/werkgever/Dialoog";
import { BEWAARD_NOTITIE_MAX } from "@/lib/werkgever/bewaard";

// "Bewaren voor later" bij een werker (9 dec 2026): bij een reactie op een klus (ook een verlopen, ingetrokken of afgewezen
// reactie), op de profielkaart en op /werkgever/bewaard. Eén knop die een kleine dialoog opent met een notitie van hooguit
// 140 tekens (met teller); is de werker al bewaard, dan kun je de notitie aanpassen of hem uit de lijst halen.
// De opslag en de regels staan in lib/employer/relations.ts (actie save/unsave via /api/werkgever/relations).

export function BewaarKnop({
  userId,
  naam,
  bewaard,
  notitie = "",
  idVoorvoegsel = "bewaar",
  inline = false,
}: {
  userId: string;
  /** de naam zoals het bedrijf hem nu mag zien (voornaam en voorletter zolang er geen match is) */
  naam: string;
  bewaard: boolean;
  notitie?: string;
  /** maakt de id's van de dialoog uniek als dezelfde werker twee keer op een pagina staat */
  idVoorvoegsel?: string;
  /** een paneel onder de knop in plaats van een dialoog (binnen een venster dat zelf een dialoog is) */
  inline?: boolean;
}) {
  const b = useT().bewaard;
  const toast = useToast();
  const router = useRouter();
  const [aan, setAan] = useState(bewaard);
  const [opgeslagen, setOpgeslagen] = useState(notitie);
  const [open, setOpen] = useState(false);
  const [tekst, setTekst] = useState(notitie);
  const [bezig, setBezig] = useState(false);
  const [fout, setFout] = useState<string | null>(null);
  const dialoogId = `${idVoorvoegsel}-${userId}`;
  const teLang = tekst.trim().length > BEWAARD_NOTITIE_MAX;

  function openen() {
    setTekst(opgeslagen);
    setFout(null);
    setOpen(true);
  }

  async function stuur(action: "save" | "unsave", note?: string): Promise<boolean> {
    setBezig(true);
    setFout(null);
    try {
      const res = await fetch("/api/werkgever/relations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, userId, name: naam, ...(note ? { note } : {}) }),
      });
      if (!res.ok) throw new Error(String(res.status));
      return true;
    } catch {
      setFout(b.fout);
      return false;
    } finally {
      setBezig(false);
    }
  }

  async function opslaan(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (bezig) return;
    if (teLang) {
      setFout(fmt(b.teLang, { max: BEWAARD_NOTITIE_MAX }));
      return;
    }
    const note = tekst.trim();
    if (!(await stuur("save", note))) return;
    setAan(true);
    setOpgeslagen(note);
    setOpen(false);
    toast.success(fmt(b.klaar, { naam }));
    router.refresh();
  }

  async function weghalen() {
    if (bezig) return;
    if (!(await stuur("unsave"))) return;
    setAan(false);
    setOpgeslagen("");
    setOpen(false);
    toast.success(fmt(b.weg, { naam }));
    router.refresh();
  }

  const titel = fmt(b.dialoogTitel, { naam });
  const uitleg = fmt(b.dialoogUitleg, { naam });
  const knop = (
    <button
      type="button"
      onClick={inline && open ? () => setOpen(false) : openen}
      {...(inline ? { "aria-expanded": open, "aria-controls": `${dialoogId}-paneel` } : { "aria-haspopup": "dialog" as const })}
      aria-pressed={aan}
      aria-label={aan ? fmt(b.isBewaardLabel, { naam }) : fmt(b.bewaarLabel, { naam })}
      className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition ${
        aan
          ? "border-brand-500 bg-brand-50 text-brand-700"
          : "border-hairstrong text-neutralx-500 hover:border-brand-400 hover:text-brand-600"
      }`}
    >
      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill={aan ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" aria-hidden>
        <path d="M6 3h12v18l-6-4-6 4z" strokeLinejoin="round" />
      </svg>
      {aan ? b.isBewaard : b.bewaren}
    </button>
  );
  const velden = (
    <>
      <label htmlFor={`${dialoogId}-notitie`} className="mt-4 block text-sm font-semibold text-ink">
        {b.notitie}
      </label>
      <textarea
        id={`${dialoogId}-notitie`}
        value={tekst}
        onChange={(e) => setTekst(e.target.value)}
        rows={3}
        maxLength={BEWAARD_NOTITIE_MAX}
        placeholder={b.notitiePh}
        aria-describedby={`${dialoogId}-teller`}
        aria-invalid={teLang}
        className="mt-1.5 w-full rounded-lg border border-hairstrong bg-paper-soft px-3 py-2 text-sm outline-none focus:border-brand-500"
      />
      <p id={`${dialoogId}-teller`} className={`mt-1 text-right text-xs ${teLang ? "font-semibold text-crit" : "text-neutralx-500"}`}>
        {fmt(b.teller, { n: tekst.trim().length, max: BEWAARD_NOTITIE_MAX })}
      </p>
      {fout ? (
        <p role="alert" className="mt-2 text-sm font-semibold text-crit">
          {fout}
        </p>
      ) : null}
    </>
  );
  const knoppen = (
    <>
      <button type="button" onClick={() => setOpen(false)} className="btn-ghost">
        {b.annuleren}
      </button>
      {aan ? (
        <button type="button" onClick={() => void weghalen()} disabled={bezig} aria-label={fmt(b.weghalenLabel, { naam })} className="btn-ghost text-crit">
          {b.weghalen}
        </button>
      ) : null}
      <button type="submit" disabled={bezig} aria-busy={bezig} className="btn-primary">
        {bezig ? b.bezig : b.opslaan}
      </button>
    </>
  );

  // in een venster dat zelf al een dialoog is (de profielkaart): geen dialoog erin, maar een paneel eronder
  if (inline) {
    return (
      <>
        {knop}
        {open ? (
          <form
            id={`${dialoogId}-paneel`}
            onSubmit={(e) => void opslaan(e)}
            noValidate
            aria-labelledby={`${dialoogId}-titel`}
            className="basis-full rounded-xl border border-hair bg-paper-soft/60 p-4"
          >
            <p id={`${dialoogId}-titel`} className="text-sm font-semibold text-ink">
              {titel}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-neutralx-600">{uitleg}</p>
            {velden}
            <div className="mt-3 flex flex-wrap justify-end gap-2">{knoppen}</div>
          </form>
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
        onSluit={() => setOpen(false)}
        onVerstuur={(e) => void opslaan(e)}
        sluitLabel={b.annuleren}
        acties={knoppen}
      >
        {velden}
      </Dialoog>
    </>
  );
}
