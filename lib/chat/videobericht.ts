// Een rond videobericht, zoals bij WhatsApp (29 dec 2026): kort filmpje met de voorcamera, tot een minuut. Puur, zodat de
// keuze van het formaat te testen is (tests/chat-whatsapp-extra.test.ts). Opnemen: components/chat/VideoBerichtOpnemer.tsx;
// tonen: components/chat/RondeVideo.tsx; de server bewaart het als bijlage met rond: true (app/api/inbox/[threadId]/route.ts).

export const VIDEOBERICHT_MAX_SEC = 60;
/** ±600 kbit/s: een minuut is zo ±5 MB, ruim onder de grens van 25 MB voor een bijlage (lib/messaging/media.ts). */
export const VIDEOBERICHT_BITS = 600_000;

// mp4 eerst: dat speelt overal af, ook op een iPhone; anders webm (oudere Chrome en Firefox)
const VOORKEUR = ["video/mp4;codecs=avc1,mp4a", "video/mp4", "video/webm;codecs=vp8,opus", "video/webm"] as const;

/** Het eerste formaat dat de browser kan opnemen, of null (dan kiest de browser zelf). */
export function videoberichtFormaat(kan: (type: string) => boolean): string | null {
  return VOORKEUR.find((t) => kan(t)) ?? null;
}

/** Het bestandstype zonder codecs ("video/webm"), zodat de chat het als video herkent (lib/messaging/bijlage.ts). */
export function videoberichtType(opgenomen: string | null | undefined): string {
  const t = (opgenomen ?? "").split(";")[0]?.trim().toLowerCase() ?? "";
  return /^video\/[a-z0-9.+-]+$/.test(t) ? t : "video/webm";
}

export function videoberichtNaam(type: string, nu: Date): string {
  return `videobericht-${nu.getTime()}.${type === "video/mp4" ? "mp4" : "webm"}`;
}
