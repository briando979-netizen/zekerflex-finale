"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { vulIn } from "@/lib/sales-partners/teksten";

/**
 * Partnerdashboard → knop "Uitnodiging mailen" bij een geregistreerd bedrijf zonder account
 * (POST /api/partner/bedrijven/<id>/uitnodigen, lib/sales-partners/uitnodiging-server.ts). Na het versturen vernieuwt de
 * pagina, zodat de rij "uitgenodigd {datum}" toont. De teksten (Nederlands of Engels) komen van de pagina.
 */
export function UitnodigKnop({
  bedrijfId,
  email,
  herinnering,
  texts,
}: {
  bedrijfId: string;
  email: string;
  /** al eens uitgenodigd: de knop heet dan "Herinnering mailen" */
  herinnering: boolean;
  texts: { knop: string; herinnering: string; bezig: string; gelukt: string; mislukt: string };
}) {
  const router = useRouter();
  const [bezig, setBezig] = useState(false);
  const [melding, setMelding] = useState<{ soort: "ok" | "fout"; tekst: string } | null>(null);

  async function verstuur() {
    setBezig(true);
    setMelding(null);
    const r = await fetch(`/api/partner/bedrijven/${encodeURIComponent(bedrijfId)}/uitnodigen`, { method: "POST" }).catch(() => null);
    const d = (await r?.json().catch(() => null)) as { error?: { message?: string } } | null;
    if (r?.ok) {
      setMelding({ soort: "ok", tekst: vulIn(texts.gelukt, { email }) });
      router.refresh();
    } else {
      setMelding({ soort: "fout", tekst: d?.error?.message ?? texts.mislukt });
    }
    setBezig(false);
  }

  return (
    <div className="mt-1">
      <button
        type="button"
        onClick={() => void verstuur()}
        disabled={bezig}
        className="inline-flex min-h-9 items-center rounded-lg border border-brand-500 px-3 text-xs font-semibold text-brand-700 hover:bg-brand-500/5 disabled:opacity-60"
      >
        {bezig ? texts.bezig : herinnering ? texts.herinnering : texts.knop}
      </button>
      {melding && (
        <p role={melding.soort === "ok" ? "status" : "alert"} className={`mt-1 text-xs font-medium ${melding.soort === "ok" ? "text-brand-700" : "text-crit"}`}>
          {melding.tekst}
        </p>
      )}
    </div>
  );
}
