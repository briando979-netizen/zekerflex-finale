// ---------------------------------------------------------------------------
// Beheer: de video-opnames van de ID-controle bij een persoon (17 dec 2026). Puur: de pagina geeft de opnames (KV, via
// lijstVideos) en de controles (IdentityVerification) en krijgt per controle terug wat er te tonen is: de delen in volgorde
// met hun adres (de eigen route die met Range streamt en elke keer in het logboek schrijft), de vlaggen in gewone taal, en
// hoe lang de video nog bewaard wordt. Geen database en geen DOM; getest in tests/id-video-weergave.test.ts.
// ---------------------------------------------------------------------------

import {
  BEWAAR_DAGEN,
  VIDEO_VLAGGEN,
  bewaarTot,
  controleKortUitRij,
  dagenOver,
  isVideoSessie,
  type ControleKort,
  type VideoKant,
} from "@/lib/kyc/video/regels";
import type { VideoRecord } from "@/lib/kyc/video/opslag";

export interface VideoDeel {
  n: number;
  kant: VideoKant;
  kantTekst: string;
  /** "0:42" */
  duur: string;
  geluid: boolean;
  /** het adres van de beheerroute voor dit deel */
  url: string;
}

export interface VideoWeergave {
  sessie: string;
  /** de controle waar de opname bij hoort; null = er is nooit een controle ingediend */
  controleId: string | null;
  /** wanneer de opname begon (ISO) */
  start: string;
  delen: VideoDeel[];
  /** de vlaggen in gewone taal */
  vlaggen: string[];
  /** tot wanneer de video bewaard wordt (ISO); null als er geen video is (alleen vlaggen) */
  bewaardTot: string | null;
  dagenOver: number | null;
  /** "Goedgekeurd: de video wordt 30 dagen na het besluit verwijderd." */
  bewaarUitleg: string;
  /** totale grootte in MB, op één decimaal */
  megabytes: number;
}

export interface ControleVoorVideo {
  id: string;
  status: string;
  verifiedAt: Date | null;
  updatedAt: Date;
  createdAt: Date;
  rawPayload: unknown;
}

const KANT_TEKST: Record<VideoKant, string> = {
  achter: "Achtercamera (document, voor- en achterkant)",
  voor: "Voorcamera (selfie en hoofddraai)",
};

/** Het opnamenummer dat bij het indienen in de controle is bewaard (rawPayload.video.sessie), of null. */
export function videoSessieVan(rawPayload: unknown): string | null {
  const v = (rawPayload as { video?: { sessie?: unknown } } | null | undefined)?.video?.sessie;
  return isVideoSessie(v) ? v : null;
}

export function duurTekst(ms: number): string {
  const s = Math.max(0, Math.round(ms / 1000));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}

/** Hoe lang de video nog bewaard wordt, in gewone taal. */
export function bewaarUitleg(kort: ControleKort | null): string {
  if (!kort) return `Er is geen controle ingediend: de video wordt ${BEWAAR_DAGEN.zonderControle} dagen na de opname verwijderd.`;
  if (kort.status === "VERIFIED") return `Goedgekeurd: de video wordt ${BEWAAR_DAGEN.goedgekeurd} dagen na het besluit verwijderd.`;
  if (kort.status === "REJECTED") return `Afgewezen: de video wordt ${BEWAAR_DAGEN.afgewezen} dagen na het besluit verwijderd.`;
  return `Nog niet beoordeeld: de video wordt ${BEWAAR_DAGEN.nietBeoordeeld} dagen na de controle verwijderd.`;
}

function vlagTeksten(vlaggen: readonly string[]): string[] {
  const uit: string[] = [];
  for (const v of vlaggen) {
    const tekst = (VIDEO_VLAGGEN as Record<string, { tekst: string } | undefined>)[v]?.tekst;
    if (tekst && !uit.includes(tekst)) uit.push(tekst);
  }
  return uit;
}

function maakWeergave(userId: string, record: VideoRecord, kort: ControleKort | null, nu: Date): VideoWeergave {
  const tot = record.segmenten.length > 0 ? bewaarTot({ stand: kort?.status ?? null, besluitOp: kort?.besluitOp ?? null, controleOp: kort?.controleOp ?? null, opnameOp: new Date(record.start) }) : null;
  const bytes = record.segmenten.reduce((a, s) => a + s.bytes, 0);
  return {
    sessie: record.sessie,
    controleId: record.verificatieId ?? null,
    start: record.start,
    delen: record.segmenten
      .slice()
      .sort((a, b) => a.n - b.n)
      .map((s) => ({
        n: s.n,
        kant: s.kant,
        kantTekst: KANT_TEKST[s.kant],
        duur: duurTekst(s.ms),
        geluid: s.geluid,
        url: `/api/admin/gebruikers/${userId}/video/${record.sessie}/${s.n}`,
      })),
    vlaggen: vlagTeksten(record.vlaggen),
    bewaardTot: tot ? tot.toISOString() : null,
    dagenOver: tot ? dagenOver(tot, nu) : null,
    bewaarUitleg: bewaarUitleg(kort),
    megabytes: Math.round(bytes / 100_000) / 10,
  };
}

/**
 * Per controle de opname(n) die erbij horen, en de opnames zonder controle. Een controle waarbij de browser een opnamenummer
 * meegaf maar geen opname is aangekomen, krijgt de vlag "niet aangekomen" (de server stelt die zelf vast).
 */
export function videoWeergaven(i: {
  userId: string;
  records: readonly VideoRecord[];
  controles: readonly ControleVoorVideo[];
  nu?: Date;
}): { perControle: Record<string, VideoWeergave[]>; zonderControle: VideoWeergave[]; allesBijElkaar: VideoWeergave[] } {
  const nu = i.nu ?? new Date();
  const perControle: Record<string, VideoWeergave[]> = {};
  const gebruikt = new Set<string>();
  for (const c of i.controles) {
    const sessie = videoSessieVan(c.rawPayload);
    const kort = controleKortUitRij(c);
    const horenErbij = i.records.filter((r) => r.verificatieId === c.id || (sessie !== null && r.sessie === sessie));
    const lijst: VideoWeergave[] = horenErbij.map((r) => {
      gebruikt.add(r.sessie);
      return { ...maakWeergave(i.userId, r, kort, nu), controleId: c.id };
    });
    if (sessie !== null && horenErbij.length === 0) {
      lijst.push({
        sessie,
        controleId: c.id,
        start: c.createdAt.toISOString(),
        delen: [],
        vlaggen: [VIDEO_VLAGGEN["niet-aangekomen"].tekst],
        bewaardTot: null,
        dagenOver: null,
        bewaarUitleg: "Er is geen video om te bewaren.",
        megabytes: 0,
      });
    }
    if (lijst.length > 0) perControle[c.id] = lijst;
  }
  const zonderControle = i.records
    .filter((r) => !gebruikt.has(r.sessie))
    .map((r) =>
      r.verificatieId
        ? // hoort bij een controle die hier niet in de lijst staat (ouder dan de laatste tien): de termijn volgt die controle
          { ...maakWeergave(i.userId, r, null, nu), bewaardTot: null, dagenOver: null, bewaarUitleg: "Hoort bij een oudere controle: de bewaartermijn volgt die controle." }
        : maakWeergave(i.userId, r, null, nu),
    );
  const allesBijElkaar = [...Object.values(perControle).flat(), ...zonderControle].sort((a, b) => b.start.localeCompare(a.start));
  return { perControle, zonderControle, allesBijElkaar };
}
