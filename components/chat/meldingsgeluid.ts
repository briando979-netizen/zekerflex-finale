"use client";

// ---------------------------------------------------------------------------
// Een kort geluid bij een nieuw bericht terwijl de chat open is (9 dec 2026), zoals in WhatsApp. Aan of uit per apparaat
// (localStorage, geen gegevens op de server), in Tools → Snelle antwoorden & afwezig-bericht (ChatSettingsModal). Wanneer het
// klinkt bepaalt lib/chat/gesprekkenlijst.ts (ongelezenVoorGeluid, moetGeluid). Alleen Web Audio, geen geluidsbestand
// (zoals ringtone.ts): niets te hosten, te licenseren of op te halen. Mag de browser nog geen geluid maken (er is nog niet
// op de pagina geklikt), dan blijft het stil.
// ---------------------------------------------------------------------------

const SLEUTEL = "zf-chat-geluid";

export function geluidAan(): boolean {
  try {
    return localStorage.getItem(SLEUTEL) !== "uit";
  } catch {
    return true;
  }
}

export function zetGeluid(aan: boolean): void {
  try {
    if (aan) localStorage.removeItem(SLEUTEL);
    else localStorage.setItem(SLEUTEL, "uit");
  } catch {
    /* privévenster: dan blijft de standaard (aan) */
  }
}

let ctx: AudioContext | null = null;

/** Twee korte, zachte tonen (omhoog). Faalt stil. */
export function speelBerichtGeluid(): void {
  try {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    ctx ??= new Ctor();
    const c = ctx;
    if (c.state !== "running") void c.resume().catch(() => undefined);
    const nu = c.currentTime;
    const tonen: ReadonlyArray<readonly [number, number]> = [
      [880, 0],
      [1320, 0.1],
    ];
    for (const [freq, na] of tonen) {
      const gain = c.createGain();
      gain.gain.setValueAtTime(0, nu + na);
      gain.gain.linearRampToValueAtTime(0.12, nu + na + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, nu + na + 0.18);
      gain.connect(c.destination);
      const osc = c.createOscillator();
      osc.type = "sine";
      osc.frequency.value = freq;
      osc.connect(gain);
      osc.start(nu + na);
      osc.stop(nu + na + 0.2);
    }
  } catch {
    /* geen geluid mogelijk */
  }
}
