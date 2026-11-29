"use client";

import { useState } from "react";
import { vulIn } from "@/lib/i18n/vul-in";
import type { SupportVoorClient } from "@/lib/messaging/support-stand";
import { useChatTeksten } from "./ChatTekstenContext";

export type SupportBalkActie = "overnemen" | "teruggeven" | "medewerker";

/**
 * De balk boven een supportgesprek (lib/messaging/support-ai.ts): wie antwoordt er. De gebruiker kan om een medewerker vragen;
 * een beheerder neemt het over of geeft het terug aan de assistent. Amber alleen voor het beheer als de gebruiker wacht.
 */
export function SupportBalk({
  support,
  beheer,
  onActie,
}: {
  support: SupportVoorClient;
  beheer: boolean;
  onActie: (actie: SupportBalkActie) => Promise<void>;
}) {
  const t = useChatTeksten().inbox;
  const [bezig, setBezig] = useState(false);
  const doe = async (actie: SupportBalkActie) => {
    if (bezig) return;
    setBezig(true);
    try {
      await onActie(actie);
    } finally {
      setBezig(false);
    }
  };
  const { modus, door } = support;
  const tekst = beheer
    ? modus === "ai"
      ? t.beheerAi
      : modus === "wacht"
        ? t.beheerWacht
        : door
          ? vulIn(t.beheerMens, { naam: door })
          : t.beheerMensOnbekend
    : modus === "ai"
      ? t.supportAi
      : modus === "wacht"
        ? t.supportWacht
        : t.supportMens;
  const knop = "flex-shrink-0 rounded-lg border border-hair bg-white px-2.5 py-1 text-xs font-semibold text-brand-700 hover:underline disabled:opacity-60";
  return (
    <div
      role="status"
      className={`flex items-center gap-2 border-b border-hair px-3 py-2 text-sm ${beheer && modus === "wacht" ? "bg-amber-50 text-amber-900" : "bg-brand-50 text-ink"}`}
    >
      <span className="min-w-0 flex-1" {...(beheer ? { title: t.beheerUitleg } : {})}>
        {tekst}
      </span>
      {beheer && modus !== "mens" && (
        <button type="button" disabled={bezig} onClick={() => void doe("overnemen")} className={knop}>
          {t.beheerOvernemen}
        </button>
      )}
      {beheer && modus !== "ai" && (
        <button type="button" disabled={bezig} onClick={() => void doe("teruggeven")} className={knop}>
          {t.beheerTeruggeven}
        </button>
      )}
      {!beheer && modus === "ai" && (
        <button type="button" disabled={bezig} onClick={() => void doe("medewerker")} className={knop}>
          {t.supportAiKnop}
        </button>
      )}
    </div>
  );
}
