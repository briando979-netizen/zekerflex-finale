// ---------------------------------------------------------------------------
// De gezichtscontrole van de ID-verificatie: de pasfoto op de voorkant van het document tegen de
// selfie. Alles gebeurt op de eigen server (lib/kyc/gezicht/motor.ts); de foto's gaan nergens heen
// en alleen de uitslag (oordeel en score) wordt bewaard, geen gezichtskenmerken.
//
// Wat een storing doet: nooit iemand afwijzen. `technisch: true` betekent "de controle kon niet
// draaien"; de verificatie gaat dan naar een medewerker, zoals zonder gezichtscontrole. Nooit meldt een storing, een
// ontbrekend gezicht of een onduidelijke foto "lijkt niet op de pasfoto": dat oordeel ("anders") komt alleen uit een gemeten
// score. Een foto zonder bruikbaar gezicht heet "onbruikbaar" (met `probleem`: pasfoto of selfie), een storing `technisch`.
//
// 17 dec 2026 (eigenaar: "maak de gezichtsvergelijking zelf beter, niet alleen de drempels"): met `verbeterd` wordt het
// gezicht op het document ook uit een ruime uitsnede opnieuw gevonden en uitgelijnd (motor.ts, verfijnGezicht) en worden
// belichting en contrast gelijk getrokken; de score is dan het gemiddelde over die vier bewerkingen (sjabloon.ts). De
// tweede selfie (gedraaid hoofd) telt NIET mee in de score (gemeten: dat verhoogt de kans op een vreemd gezicht net zo hard
// als de kans op een echt gezicht, zie sjabloon.ts), maar zijn score staat wel bij de controle. `scoreBasis` is de score zoals
// die tot 17 dec werd bepaald, om de verbetering te kunnen meten.
// ---------------------------------------------------------------------------

import { logger } from "@/lib/logger";
import { draaiBeeld, gezichtsKenmerk, leesBeeld, verfijnGezicht, vindGezichten, type Beeld } from "@/lib/kyc/gezicht/motor";
import { grootste, type Gezicht } from "@/lib/kyc/gezicht/detector";
import { cosinus, kwaliteitsProbleem, oordeelOverScore, type GemetenGezicht, type GezichtUitslag } from "@/lib/kyc/gezicht/vergelijk";
import { basisScore, sjabloonScore, type Kenmerk } from "@/lib/kyc/gezicht/sjabloon";
import { BEWEGING_NIET_AANGELEVERD, BEWEGING_NIET_BEOORDEELD, BEWEGING_ZELFDE_FOTO, beoordeelBeweging, type BewegingUitslag } from "@/lib/kyc/gezicht/beweging";

export interface GezichtControle extends GezichtUitslag {
  /** de bewegingscontrole met de tweede selfie (hoofd gedraaid), apart van de pasfoto-vergelijking */
  beweging: BewegingUitslag;
  /** de controle kon niet draaien (model, geheugen, onleesbaar bestand); geen oordeel over de persoon */
  technisch: boolean;
  /** hoeveel milliseconden de controle duurde, voor het beheer */
  ms: number;
  /** de score zoals die vóór 17 dec 2026 werd bepaald (eerste pasfoto, eerste selfie, gewone uitlijning); alleen om te meten */
  scoreBasis?: number | null;
  /** de score van de tweede selfie (gedraaid hoofd) tegen de pasfoto, als de bewegingscontrole die goed vond; telt niet mee, alleen om te tonen */
  scoreTweedeSelfie?: number | null;
  /** is de verbeterde vergelijking gebruikt (zie GezichtOpties)? Zo blijven oude en nieuwe scores uit elkaar te houden */
  verbeterd?: boolean;
}

export interface GezichtOpties {
  /** de verbeterde vergelijking (uitsnede, gelijk trekken, meer beelden); uit = precies zoals tot 17 dec 2026 */
  verbeterd?: boolean;
  /** de pasfoto van de chip, als die er ooit is (nu leest de app DG2 niet, zie lib/kyc/chip/sessie.ts) */
  chipFoto?: Uint8Array | undefined;
}

async function meet(beeld: Beeld): Promise<{ meting: GemetenGezicht | null; beeld: Beeld }> {
  const alle = await vindGezichten(beeld);
  const g = grootste(alle);
  return { meting: g ? { gezicht: g, alle } : null, beeld };
}

/** De pasfoto zoeken in een document dat ook op zijn kant gefotografeerd kan zijn: eerst rechtop, dan gedraaid. */
async function zoekPasfoto(beeld: Beeld): Promise<{ meting: GemetenGezicht | null; beeld: Beeld }> {
  let gevonden = await meet(beeld);
  if (gevonden.meting) return gevonden;
  for (const graden of [90, 270, 180] as const) {
    const gedraaid = await draaiBeeld(beeld, graden);
    gevonden = await meet(gedraaid);
    if (gevonden.meting) return gevonden;
  }
  return { meting: null, beeld };
}

/**
 * Alle varianten van één gezicht: de gewone uitlijning, en met `verbeterd` ook dezelfde met belichting en contrast gelijk
 * getrokken en de uitlijning op een ruime uitsnede (verfijnd), eveneens met en zonder gelijk trekken.
 */
async function varianten(beeld: Beeld, gezicht: Gezicht, verbeterd: boolean): Promise<Kenmerk[]> {
  const uit: Kenmerk[] = [];
  const voeg = (variant: string, vector: Float32Array | null) => {
    if (vector) uit.push({ variant, vector });
  };
  voeg("basis", await gezichtsKenmerk(beeld, gezicht));
  if (!verbeterd) return uit;
  voeg("basis+gelijk", await gezichtsKenmerk(beeld, gezicht, true));
  const fijn = await verfijnGezicht(beeld, gezicht).catch(() => null);
  if (fijn) {
    voeg("verfijnd", await gezichtsKenmerk(fijn.beeld, fijn.gezicht));
    voeg("verfijnd+gelijk", await gezichtsKenmerk(fijn.beeld, fijn.gezicht, true));
  }
  return uit;
}

/**
 * De tweede selfie (hoofd gedraaid) tegen de eerste: draaide het hoofd echt, en is het dezelfde persoon?
 * Een storing hier verandert nooit de uitslag van de pasfoto-vergelijking: dan is alleen de beweging niet beoordeeld.
 * Geeft ook de gemeten tweede selfie terug, zodat die (bij een goede beweging) zelf meetelt.
 */
async function bewegingVan(
  eerste: { meting: GemetenGezicht; kenmerk: ArrayLike<number>; bytes: Uint8Array },
  tweede: Uint8Array | undefined,
): Promise<{ uitslag: BewegingUitslag; tweede: { meting: GemetenGezicht; beeld: Beeld } | null }> {
  if (!tweede) return { uitslag: BEWEGING_NIET_AANGELEVERD, tweede: null };
  // twee keer hetzelfde bestand (bijv. uit de galerij): geen beweging, en dat zeggen we ook zo
  if (Buffer.from(eerste.bytes).equals(Buffer.from(tweede))) return { uitslag: BEWEGING_ZELFDE_FOTO, tweede: null };
  try {
    const t = await leesBeeld(tweede).then(meet);
    const kt = t.meting ? await gezichtsKenmerk(t.beeld, t.meting.gezicht) : null;
    const uitslag = beoordeelBeweging(eerste.meting, t.meting, kt ? cosinus(eerste.kenmerk, kt) : null);
    return { uitslag, tweede: uitslag.oordeel === "ok" && t.meting ? { meting: t.meting, beeld: t.beeld } : null };
  } catch (err) {
    logger.warn("bewegingscontrole kon niet draaien, een medewerker beslist", { error: (err as Error).message });
    return { uitslag: BEWEGING_NIET_BEOORDEELD, tweede: null };
  }
}

/**
 * `selfie2`: de tweede selfie met een gedraaid hoofd (bewegingscontrole); zonder die foto keurt de controle nooit zelf goed.
 * Bij een bewegingscontrole die "ok" zegt (een echt gedraaid hoofd van dezelfde persoon) wordt ook de score van de tweede selfie
 * tegen de pasfoto bepaald, maar die telt niet mee in de uitslag (zie sjabloon.ts).
 */
export async function gezichtControle(pasfoto: Uint8Array, selfie: Uint8Array, selfie2?: Uint8Array, opties: GezichtOpties = {}): Promise<GezichtControle> {
  const start = Date.now();
  const verbeterd = opties.verbeterd === true;
  try {
    const [p, s] = await Promise.all([leesBeeld(pasfoto).then(zoekPasfoto), leesBeeld(selfie).then(meet)]);
    const probleem = kwaliteitsProbleem(p.meting, s.meting);
    if (probleem) return { ...probleem, technisch: false, ms: Date.now() - start, beweging: BEWEGING_NIET_BEOORDEELD };
    if (!p.meting || !s.meting) throw new Error("gezicht ontbreekt zonder kwaliteitsmelding");

    const kp = await varianten(p.beeld, p.meting.gezicht, verbeterd);
    const ks = await varianten(s.beeld, s.meting.gezicht, verbeterd);
    // de pasfoto van de chip: een schone, echte foto van dezelfde persoon; een storing daar mag de rest nooit tegenhouden
    let kc: Kenmerk[] = [];
    if (verbeterd && opties.chipFoto) {
      try {
        const c = await leesBeeld(opties.chipFoto).then(meet);
        if (c.meting) kc = await varianten(c.beeld, c.meting.gezicht, true);
      } catch (err) {
        logger.warn("de pasfoto van de chip was niet te vergelijken, de rest gaat door", { error: (err as Error).message });
      }
    }
    const kpBasis = kp.find((k) => k.variant === "basis");
    const ksBasis = ks.find((k) => k.variant === "basis");
    if (!kpBasis || !ksBasis) {
      return { beschikbaar: false, oordeel: "onbruikbaar", score: null, probleem: !kpBasis ? "pasfoto" : "selfie", reden: "Het gezicht was niet goed genoeg te vergelijken. Een medewerker kijkt mee.", technisch: false, ms: Date.now() - start, beweging: BEWEGING_NIET_BEOORDEELD };
    }

    const beweging = await bewegingVan({ meting: s.meting, kenmerk: ksBasis.vector, bytes: selfie }, selfie2);
    let scoreTweedeSelfie: number | null = null;
    if (verbeterd && beweging.tweede) {
      const k2 = await varianten(beweging.tweede.beeld, beweging.tweede.meting.gezicht, true).catch(() => []);
      scoreTweedeSelfie = sjabloonScore([...kp, ...kc], k2);
    }
    const score = sjabloonScore([...kp, ...kc], ks);
    if (score === null) throw new Error("geen enkele vergelijking mogelijk");
    return {
      ...oordeelOverScore(score),
      technisch: false,
      ms: Date.now() - start,
      beweging: beweging.uitslag,
      scoreBasis: basisScore(kp, ks),
      scoreTweedeSelfie,
      verbeterd,
    };
  } catch (err) {
    logger.warn("gezichtscontrole kon niet draaien, een medewerker beslist", { error: (err as Error).message });
    return { beschikbaar: false, oordeel: "onbruikbaar", score: null, reden: "De automatische gezichtscontrole was even niet beschikbaar. We proberen het straks vanzelf opnieuw; lukt dat niet, dan kijkt een medewerker mee. Je hoeft niets te doen.", technisch: true, ms: Date.now() - start, beweging: BEWEGING_NIET_BEOORDEELD };
  }
}
