// Jongeren onder de 18 (bijgewerkt 27 dec 2026). Werken via ZekerFlex kan sinds 7 dec 2026 vanaf 13 jaar (vlag jongeren-werk):
// een jongere meldt zich gewoon aan, onder de 16 met toestemming van een ouder of voogd, en ziet alleen diensten die bij zijn
// leeftijd passen. lib/jongeren/regels.ts bewaakt de uren en tijden per leeftijd; het bedrijf verklaart per klus vanaf welke
// leeftijd het werk mag (lib/jongeren/klus.ts). De openbare assistent legt dat uit en verwijst naar /nog-geen-18 (uitleg
// "werken vanaf 13 jaar"). Puur bestand.
// 29 nov 2026: de zinnen staan in vt() (lib/i18n/site.ts, geeft ze ongewijzigd terug), zodat het zoekscript ze vindt en ze in
// elke taal vertaald kunnen worden.
import { vt } from "@/lib/i18n/site";

export const JONGEREN_PAD = "/nog-geen-18";

/** Het vaste antwoord van de assistent op een vraag over leeftijd. */
export const JONGEREN_ANTWOORD = vt(
  "Werken via ZekerFlex kan vanaf 13 jaar. Ben je nog geen 16, dan geeft een ouder of voogd eerst toestemming bij je aanmelding. Je ziet alleen diensten die bij je leeftijd passen — het bedrijf geeft per klus aan vanaf welke leeftijd het werk mag, en voor bijvoorbeeld werk met alcohol, machines of 's avonds laat geldt 16 of 18 jaar. Meld je gratis aan, of lees eerst meer op zekerflex.com/nog-geen-18.",
);

/** Vragen over leeftijd of jonger dan 18 (de assistent antwoordt dan met JONGEREN_ANTWOORD). */
// "ik ben 16" of "16 jaar oud", maar niet "15 jaar ervaring"
export const JONGEREN_VRAAG = /\bik ben (nog maar )?(1[2-7])\b|\b(1[2-7]) ?(jaar|jr) oud\b|minderjarig|jonger dan (18|achttien)|onder de (18|achttien)|nog geen (18|achttien)|hoe oud moet|minimum ?leeftijd|minimale leeftijd|vanaf welke leeftijd|welke leeftijd/i;
