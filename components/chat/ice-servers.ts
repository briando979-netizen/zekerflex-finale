// De servers waarmee twee telefoons elkaar vinden (STUN) en, als een netwerk dat tegenhoudt, het beeld doorgeven (TURN, eigen
// coturn via /api/calls/turn). Dezelfde lijst als in het gewone belscherm (components/chat/CallOverlay.tsx); daar staat hij
// nog los, zodat de bewaakte belcode (tests/bellen-logica.test.ts) voor de groepsgesprekken niet hoefde te veranderen.

const STUN: RTCIceServer[] = [
  ...(process.env.NEXT_PUBLIC_STUN_URL ? [{ urls: process.env.NEXT_PUBLIC_STUN_URL }] : []),
  { urls: "stun:stun.cloudflare.com:3478" },
  { urls: "stun:stun.l.google.com:19302" },
];

export async function haalIceServers(): Promise<RTCIceServer[]> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1500);
    const r = await fetch("/api/calls/turn", { cache: "no-store", signal: controller.signal });
    clearTimeout(timer);
    if (!r.ok) return STUN;
    const d = (await r.json()) as { turn: { urls: string[]; username: string; credential: string } | null };
    if (!d.turn) return STUN;
    return [...STUN, { urls: d.turn.urls, username: d.turn.username, credential: d.turn.credential }];
  } catch {
    return STUN;
  }
}
