"use client";

import type { Ref } from "react";
import type { KvkHandTeksten, KvkMisluktReden } from "@/lib/kvk/verzoek";

/**
 * De automatische KVK-controle lukte niet: de werker laat het met de hand controleren of past het nummer aan (stap 3 van de
 * aanmelding en Belasting & werkvorm). Hoort het nummer al bij een ander account ("dubbel"), dan vraagt het paneel of dat de
 * werker zelf is (inloggen met dat account) en anders contact op te nemen met ZekerFlex (4 dec 2026, eigenaar).
 */
export function KvkHandPaneel({
  reden,
  texts,
  busy,
  onHand,
  onAanpassen,
  paneelRef,
}: {
  reden: KvkMisluktReden;
  texts: KvkHandTeksten;
  busy: boolean;
  /** "met de hand laten controleren", of bij "dubbel" contact opnemen */
  onHand: () => void;
  onAanpassen: () => void;
  paneelRef?: Ref<HTMLDivElement> | undefined;
}) {
  const dubbel = reden === "dubbel";
  return (
    <div ref={paneelRef} role="alert" className="space-y-3 rounded-xl border border-warn/30 bg-warn/5 px-4 py-3.5">
      <p className="text-sm font-semibold text-ink">{dubbel ? texts.titelDubbel : texts.titel}</p>
      <p className="text-sm leading-relaxed text-ink-soft">{texts.reden[reden]}</p>
      {!dubbel && <p className="text-sm leading-relaxed text-ink-soft">{texts.uitleg}</p>}
      <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <button type="button" onClick={onHand} disabled={busy} className="btn-primary min-h-[44px] w-full disabled:opacity-60 sm:w-auto">
          {busy ? texts.bezig : dubbel ? texts.contact : texts.knop}
        </button>
        <button type="button" onClick={onAanpassen} disabled={busy} className="btn-ghost min-h-[44px] w-full sm:w-auto">
          {texts.aanpassen}
        </button>
      </div>
    </div>
  );
}
