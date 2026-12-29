// ---------------------------------------------------------------------------
// Overschakelen naar video tijdens een gesprek, zoals bij WhatsApp (29 dec 2026, eigenaar: "er wordt tijdens een oproep
// niet gevraagd als iemand wil videobellen"). Puur: de test leest de regel dan zonder de belcomponent.
//
// In een spraakgesprek waarin de ander geen beeld stuurt, gaat je camera pas aan als de ander ja zegt. De signalen lopen
// via POST /api/inbox/[threadId]/call: "video-verzoek" (vraag), "video-antwoord" ({ ja }), "video-verzoek-stop" (ingetrokken
// of verlopen). Een oudere versie van de app kent ze niet en antwoordt nooit: dan verloopt het verzoek na VIDEO_VERZOEK_MS.
// ---------------------------------------------------------------------------

export const VIDEO_SIGNALEN = ["video-verzoek", "video-antwoord", "video-verzoek-stop"] as const;

/** Zo lang wacht een verzoek op antwoord; daarna blijft het een spraakgesprek. */
export const VIDEO_VERZOEK_MS = 30_000;

/**
 * Moet "video aan" eerst de ander vragen? Alleen in een spraakoproep waarin de ander zelf nog geen beeld stuurt en je
 * niet al je scherm deelt. Een video-oproep, of een gesprek waarin de ander zijn camera al aan heeft: meteen aan.
 */
export function moetVideoVragen(mode: "audio" | "video" | "screen", anderBeeld: boolean, schermDelen: boolean): boolean {
  return mode === "audio" && !anderBeeld && !schermDelen;
}
