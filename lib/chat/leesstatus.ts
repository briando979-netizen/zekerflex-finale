// ---------------------------------------------------------------------------
// De vinkjes bij je eigen bericht (9 dec 2026), zoals in WhatsApp: één vinkje = verstuurd (de server heeft het), twee grijze =
// afgeleverd (de app van een ontvanger heeft de chat opgehaald na het versturen), twee blauwe = gelezen. Puur: de routes
// GET /api/inbox (de rij in de lijst) en GET /api/inbox/<id> (het gesprek) geven het mee in hun gewone poll-antwoord, zonder
// extra poll. "Afgeleverd" leunt op het tijdstip van de laatste chatpoll van de ontvanger (laatst gezien,
// lib/messaging/presence.ts), en dus op de stand vóór het privacyfilter: ook wie "laatst gezien" uit heeft, krijgt
// afgeleverde berichten (zoals WhatsApp). Leesbevestigingen (lib/messaging/settings.ts): wie ze uit heeft, ziet geen blauw
// en telt niet mee als lezer; zijn bericht is dan wel afgeleverd. Eén ontvanger is genoeg (ook in een groep), net als het
// bestaande readByOthers.
// ---------------------------------------------------------------------------

export type BerichtStatus = "verzonden" | "afgeleverd" | "gelezen";

export interface StatusInvoer {
  /** de afzender van het bericht (userId) */
  van: string;
  /** wanneer het bericht verstuurd is (ISO, met zone) */
  op: string;
  /** wie het bericht hoort te krijgen: de deelnemers van het gesprek (de afzender telt niet mee) */
  ontvangers: readonly string[];
  /** leesstand per gebruiker (thread.reads, ISO); ook beheerders van de supportchat, die geen deelnemer zijn */
  gelezen: Readonly<Record<string, string>>;
  /** laatst gezien per gebruiker, vóór het privacyfilter (getPresence) */
  laatstGezien: Readonly<Record<string, { lastSeen: string | null } | undefined>>;
  /** wie leesbevestigingen uit heeft */
  zonderLeesbewijs: ReadonlySet<string>;
  /** wie kijkt: heeft die leesbevestigingen uit, dan ziet hij nooit "gelezen" */
  kijker: string;
}

/** Een ISO-tijd als getal; NaN als er niets (bruikbaars) staat. Vergelijken met NaN is altijd onwaar. */
function ms(iso: string | null | undefined): number {
  return iso ? new Date(iso).getTime() : Number.NaN;
}

export function berichtStatus(i: StatusInvoer): BerichtStatus {
  const op = ms(i.op);
  if (!Number.isFinite(op)) return "verzonden";
  const lezers = Object.entries(i.gelezen)
    .filter(([uid, ts]) => uid !== i.van && ms(ts) >= op)
    .map(([uid]) => uid);
  if (!i.zonderLeesbewijs.has(i.kijker) && lezers.some((uid) => !i.zonderLeesbewijs.has(uid))) return "gelezen";
  // gelezen is ook afgeleverd, ook als de lezer leesbevestigingen uit heeft
  if (lezers.length > 0) return "afgeleverd";
  if (i.ontvangers.some((uid) => uid !== i.van && ms(i.laatstGezien[uid]?.lastSeen) >= op)) return "afgeleverd";
  return "verzonden";
}
