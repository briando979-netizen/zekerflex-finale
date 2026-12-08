// ---------------------------------------------------------------------------
// Het journaal als CSV voor de boekhouder (puur). Eén rij per boekregel; opent in Excel.
// ---------------------------------------------------------------------------

import { centenKomma, csvTekst } from "../export/kern";
import { dagboekTekst, koersTekst, type JournaalBoeking } from "./kern";

/** Alle boekregels als CSV met puntkomma's (opent in Excel): één rij per regel, debet en credit in aparte kolommen. */
export function journaalCsv(boekingen: readonly JournaalBoeking[], valuta: string, van: string, tot: string): string {
  const rijen = [`Datum;Boekstuk;Dagboek;Omschrijving;Toelichting;Rekening;Naam rekening;Debet (${valuta});Credit (${valuta});Betaald in;Bedrag in die valuta;Koers`];
  let debet = 0;
  let credit = 0;
  for (const b of boekingen) {
    for (const r of b.regels) {
      debet += r.debetCents;
      credit += r.creditCents;
      rijen.push(
        [
          b.datum,
          csvTekst(b.boekstuk),
          dagboekTekst(b.dagboek),
          csvTekst(b.omschrijving),
          csvTekst(b.reden ?? ""),
          csvTekst(r.rekeningNummer),
          csvTekst(r.rekeningNaam),
          r.debetCents ? centenKomma(r.debetCents) : "",
          r.creditCents ? centenKomma(r.creditCents) : "",
          r.origineleValuta ?? "",
          r.origineleValuta && r.origineelCents !== undefined ? centenKomma(r.origineelCents) : "",
          r.koersMicro !== undefined ? koersTekst(r.koersMicro) : "",
        ].join(";"),
      );
    }
  }
  rijen.push(["", "", "", "Totaal", "", "", "", centenKomma(debet), centenKomma(credit), "", "", ""].join(";"));
  rijen.push("", `Periode;${van} t/m ${tot}`, `Valuta;${valuta}`);
  return `﻿${rijen.join("\r\n")}\r\n`;
}
