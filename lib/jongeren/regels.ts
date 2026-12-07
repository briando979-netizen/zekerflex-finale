import { amsterdamDayKey, amsterdamParts } from "@/lib/time/amsterdam";
import { isSchooldag, isVakantieweek, maandagVan, plusDagen, weekdagVan } from "@/lib/jongeren/schoolkalender";

// ---------------------------------------------------------------------------
// De wettelijke grenzen voor werk door jongeren van 13 tot en met 17 jaar (7 dec 2026, eigenaar: "bouw 13 plus ook").
//
// Bronnen (gelezen 7 dec 2026): Arbeidstijdenwet, Nadere regeling kinderarbeid (versie 18 nov 2024) en de uitleg op
// rijksoverheid.nl ("Hoeveel uur mag ik werken als ik 13 of 14 jaar ben", "… 15 jaar", "… 16 of 17 jaar", "Hoeveel pauze …").
// Waar twee bronnen een ander getal noemen, staat hier het strengste. De app mag een jongere dus soms minder toestaan dan
// de wet, nooit meer. Nog niet door een jurist nagekeken: dat hoort te gebeuren vóór de vlag aan gaat.
//
//   13 en 14 jaar  schooldag 2 uur, andere dag 7 uur, schoolweek 12 uur, vakantieweek 35 uur; tussen 07:00 en 19:00
//                  (geen schooldag: tot 20:00); niet op zondag; hooguit 5 dagen per week; 14 uur rust; hooguit 4
//                  vakantieweken per jaar, waarvan 3 achter elkaar
//   15 jaar        schooldag 2 uur, andere dag 8 uur, schoolweek 12 uur, vakantieweek 40 uur; tussen 07:00 en 19:00
//                  (geen schooldag: tot 20:00); niet op zondag; hooguit 5 dagen per week; 12 uur rust; hooguit 6
//                  vakantieweken per jaar, waarvan 4 achter elkaar
//   16 en 17 jaar  hooguit 9 uur per dienst en per dag, 45 uur per week, 160 uur in vier weken; niet tussen 23:00 en
//                  06:00; 12 uur rust
//   allemaal       meer dan 4,5 uur werk op een dag: minstens 30 minuten pauze (de pauzes van de diensten en de tijd
//                  ertussen tellen samen); alleen een dienst die het bedrijf geschikt heeft verklaard voor die leeftijd
//                  (licht werk, lib/jongeren/klus.ts). Een pauze telt voor hooguit 2 uur mee als "geen werk": een dienst
//                  van 06:00 tot 23:00 met acht uur pauze is geen dienst van negen uur.
//
// Wat hier NIET in zit (beperkingen):
//  - Schooltijd telt bij 16 en 17 jaar mee als werktijd. Wij kennen het rooster niet; de jongere en het bedrijf blijven
//    daar zelf voor verantwoordelijk. De app bewaakt alleen wat hij weet: de diensten via ZekerFlex.
//  - Werk buiten ZekerFlex om telt wettelijk mee, maar zien wij niet.
//  - Zondag mag voor 13 tot en met 15 jaar onder strenge voorwaarden; wij staan het niet toe.
// Puur: los te testen in tests/jongeren-regels.test.ts.
// ---------------------------------------------------------------------------

export type Jongerenklasse = "te-jong" | "13-14" | "15" | "16-17" | "volwassen";

export function klasseVan(leeftijd: number): Jongerenklasse {
  if (leeftijd >= 18) return "volwassen";
  if (leeftijd >= 16) return "16-17";
  if (leeftijd === 15) return "15";
  if (leeftijd >= 13) return "13-14";
  return "te-jong";
}

/** Vanaf welke leeftijd het bedrijf een dienst geschikt heeft verklaard; null = alleen 18 jaar en ouder. */
export type GeschiktVanaf = 13 | 15 | 16 | null;

interface KindRegels {
  schooldagUur: number;
  vrijeDagUur: number;
  schoolweekUur: number;
  vakantieweekUur: number;
  /** minuten na middernacht */
  begin: number;
  eindSchooldag: number;
  eindVrijeDag: number;
  dagenPerWeek: number;
  rustUur: number;
  vakantieweken: number;
  aaneen: number;
  vanaf: 13 | 15;
}

export const KIND_REGELS: Record<"13-14" | "15", KindRegels> = {
  "13-14": { schooldagUur: 2, vrijeDagUur: 7, schoolweekUur: 12, vakantieweekUur: 35, begin: 7 * 60, eindSchooldag: 19 * 60, eindVrijeDag: 20 * 60, dagenPerWeek: 5, rustUur: 14, vakantieweken: 4, aaneen: 3, vanaf: 13 },
  "15": { schooldagUur: 2, vrijeDagUur: 8, schoolweekUur: 12, vakantieweekUur: 40, begin: 7 * 60, eindSchooldag: 19 * 60, eindVrijeDag: 20 * 60, dagenPerWeek: 5, rustUur: 12, vakantieweken: 6, aaneen: 4, vanaf: 15 },
};

export const JEUGD_REGELS = { dienstUur: 9, weekUur: 45, vierWekenUur: 160, nachtVan: 23 * 60, nachtTot: 6 * 60, rustUur: 12 } as const;

export const PAUZE = { naUur: 4.5, minuten: 30, teltHooguit: 120 } as const;

export interface Dienst {
  start: Date;
  eind: Date;
  pauzeMinuten: number;
}

export interface Weigering {
  /** sleutel voor de vertaling (apply.jong.*) */
  sleutel: string;
  tekst: string;
  params?: Record<string, number>;
}

const UUR = 3_600_000;
const nee = (sleutel: string, tekst: string, params?: Record<string, number>): Weigering => (params ? { sleutel: `apply.jong.${sleutel}`, tekst, params } : { sleutel: `apply.jong.${sleutel}`, tekst });

/** Gewerkte uren: de duur zonder de pauze. */
export function werkUren(d: Dienst): number {
  return Math.max(0, (d.eind.getTime() - d.start.getTime()) / UUR - Math.min(PAUZE.teltHooguit, Math.max(0, d.pauzeMinuten)) / 60);
}

const dagVan = (d: Dienst) => amsterdamDayKey(d.start);
const minuut = (t: Date) => {
  const p = amsterdamParts(t);
  return p.hour * 60 + p.minute;
};
const klok = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
const som = (ds: Dienst[]) => ds.reduce((s, d) => s + werkUren(d), 0);
// afronden op een honderdste: 2 uur blijft 2 uur, ook na een optelling met breuken
const meer = (a: number, grens: number) => Math.round(a * 100) > Math.round(grens * 100);

/**
 * Mag een jongere van deze klasse deze dienst doen? `andere` = zijn andere ingeplande of gewerkte diensten (niet
 * geannuleerd), minstens het hele kalenderjaar van de dienst en vier weken ervoor. Geeft de eerste reden waarom het niet
 * mag, of null als het mag. Een volwassene mag altijd; wie jonger is dan 13 nooit.
 */
export function toetsDienst(klasse: Jongerenklasse, dienst: Dienst, andere: Dienst[], geschiktVanaf: GeschiktVanaf): Weigering | null {
  if (klasse === "volwassen") return null;
  if (klasse === "te-jong") return nee("teJong", "Werken via ZekerFlex kan vanaf 13 jaar.");
  if (!(dienst.eind.getTime() > dienst.start.getTime())) return nee("tijd", "De tijden van deze dienst kloppen niet.");

  const minimaal = klasse === "16-17" ? 16 : KIND_REGELS[klasse].vanaf;
  if (geschiktVanaf === null || geschiktVanaf > minimaal) {
    return nee("nietGeschikt", "Deze dienst is niet voor jouw leeftijd. Het bedrijf heeft hem niet geschikt verklaard voor jongeren van jouw leeftijd.");
  }

  const dag = dagVan(dienst);
  const eindDag = amsterdamDayKey(dienst.eind);
  const week = maandagVan(dag);
  const dezelfdeDag = andere.filter((o) => dagVan(o) === dag);
  const dezelfdeWeek = andere.filter((o) => maandagVan(dagVan(o)) === week);
  const uren = werkUren(dienst);
  // Meer dan 4,5 uur werk op een dag vraagt 30 minuten pauze. Twee diensten achter elkaar tellen samen: de pauzes in de
  // diensten en de tijd ertussen zijn de pauze van die dag.
  const opDag = [...dezelfdeDag, dienst].sort((a, b) => a.start.getTime() - b.start.getTime());
  let pauzeMin = 0;
  opDag.forEach((o, i) => {
    pauzeMin += Math.max(0, o.pauzeMinuten);
    const volgende = opDag[i + 1];
    if (volgende) pauzeMin += Math.max(0, (volgende.start.getTime() - o.eind.getTime()) / 60_000);
  });
  if (meer(som(opDag), PAUZE.naUur) && pauzeMin < PAUZE.minuten) {
    return nee("pauze", "Bij meer dan 4,5 uur werk op een dag hoort een pauze van minstens 30 minuten. Die is er op deze dag niet.");
  }
  const beginMin = minuut(dienst.start);
  const eindMin = minuut(dienst.eind);

  const rustUur = klasse === "16-17" ? JEUGD_REGELS.rustUur : KIND_REGELS[klasse].rustUur;
  for (const o of andere) {
    const gat = Math.max(dienst.start.getTime() - o.eind.getTime(), o.start.getTime() - dienst.eind.getTime());
    // dezelfde dag telt als één werkdag (de daggrens bewaakt die); rust geldt tussen twee werkdagen
    if (dagVan(o) !== dag && gat < rustUur * UUR) {
      return nee("rust", `Tussen twee werkdagen hoor je minstens ${rustUur} uur rust te hebben. Deze dienst ligt te dicht op een andere dienst.`, { uur: rustUur });
    }
  }

  if (klasse === "16-17") {
    const r = JEUGD_REGELS;
    if (eindDag !== dag || beginMin < r.nachtTot || eindMin > r.nachtVan) {
      return nee("nacht", "Onder de 18 mag je niet werken tussen 23:00 en 06:00.");
    }
    if (meer(uren + som(dezelfdeDag), r.dienstUur)) return nee("jeugdDag", `Onder de 18 mag je hooguit ${r.dienstUur} uur per dag werken.`, { uur: r.dienstUur });
    if (meer(uren + som(dezelfdeWeek), r.weekUur)) return nee("jeugdWeek", `Onder de 18 mag je hooguit ${r.weekUur} uur per week werken.`, { uur: r.weekUur });
    const vanaf = plusDagen(week, -21);
    const vierWeken = andere.filter((o) => {
      const m = maandagVan(dagVan(o));
      return m >= vanaf && m <= week;
    });
    if (meer(uren + som(vierWeken), r.vierWekenUur)) return nee("vierWeken", `Onder de 18 mag je in vier weken hooguit ${r.vierWekenUur} uur werken.`, { uur: r.vierWekenUur });
    return null;
  }

  const r = KIND_REGELS[klasse];
  if (weekdagVan(dag) === 0) return nee("zondag", "Onder de 16 kun je via ZekerFlex niet op zondag werken.");
  const schooldag = isSchooldag(dag);
  const eindGrens = schooldag ? r.eindSchooldag : r.eindVrijeDag;
  if (eindDag !== dag || beginMin < r.begin || eindMin > eindGrens) {
    return nee("tijden", `Op deze dag mag je alleen werken tussen ${klok(r.begin)} en ${klok(eindGrens)}.`, { van: r.begin / 60, tot: eindGrens / 60 });
  }
  const dagGrens = schooldag ? r.schooldagUur : r.vrijeDagUur;
  if (meer(uren + som(dezelfdeDag), dagGrens)) {
    return schooldag
      ? nee("schooldag", `Op een schooldag mag je hooguit ${dagGrens} uur werken.`, { uur: dagGrens })
      : nee("dagUren", `Op deze dag mag je hooguit ${dagGrens} uur werken.`, { uur: dagGrens });
  }
  const vakantieweek = isVakantieweek(week);
  const weekGrens = vakantieweek ? r.vakantieweekUur : r.schoolweekUur;
  if (meer(uren + som(dezelfdeWeek), weekGrens)) {
    return vakantieweek
      ? nee("weekUren", `In een vakantieweek mag je hooguit ${weekGrens} uur werken.`, { uur: weekGrens })
      : nee("schoolweek", `In een schoolweek mag je hooguit ${weekGrens} uur werken.`, { uur: weekGrens });
  }
  const dagen = new Set(dezelfdeWeek.map(dagVan)).add(dag);
  if (dagen.size > r.dagenPerWeek) return nee("dagen", `Je mag hooguit ${r.dagenPerWeek} dagen per week werken.`, { dagen: r.dagenPerWeek });

  if (vakantieweek) {
    // het jaar van de maandag van de week: zo telt de kerstweek over de jaargrens voor één jaar, niet voor twee
    const jaar = week.slice(0, 4);
    const weken = new Set(andere.map((o) => maandagVan(dagVan(o))).filter((m) => m.slice(0, 4) === jaar && isVakantieweek(m)));
    weken.add(week);
    if (weken.size > r.vakantieweken) {
      return nee("vakantieweken", `Je mag hooguit ${r.vakantieweken} vakantieweken per jaar werken.`, { weken: r.vakantieweken });
    }
    // hoe lang is de rij vakantieweken met werk waar deze week in valt (ook over de jaargrens heen)
    const alle = new Set(andere.map((o) => maandagVan(dagVan(o))).filter(isVakantieweek)).add(week);
    let rij = 1;
    for (let m = plusDagen(week, -7); alle.has(m); m = plusDagen(m, -7)) rij++;
    for (let m = plusDagen(week, 7); alle.has(m); m = plusDagen(m, 7)) rij++;
    if (rij > r.aaneen) return nee("aaneen", `Je mag hooguit ${r.aaneen} vakantieweken achter elkaar werken.`, { weken: r.aaneen });
  }
  return null;
}
