"use client";

import { useActionState } from "react";
import { kenBonToeAction, type BonState } from "@/app/admin/beloningen/actions";

const START: BonState = { ok: false, message: "" };

/** Eén regel in Beheer → Beloningen: de code van de gekochte bon invullen en toekennen. */
export function BonToekennen({ userId, kwartaal, naam }: { userId: string; kwartaal: string; naam: string }) {
  const [state, actie, bezig] = useActionState(kenBonToeAction, START);
  if (state.ok) return <span className="text-xs">{state.message}</span>;
  return (
    <form action={actie} className="flex flex-wrap items-center justify-end gap-2">
      <input type="hidden" name="userId" value={userId} />
      <input type="hidden" name="kwartaal" value={kwartaal} />
      <input name="code" required minLength={4} maxLength={80} placeholder="Code van de bon" className="a-input" aria-label={`Code van de cadeaubon voor ${naam}`} />
      <button type="submit" disabled={bezig} className="a-button a-button-primary text-xs">
        {bezig ? "Bezig…" : "Toekennen"}
      </button>
      {state.message && (
        <span role="alert" className="w-full text-right text-xs" style={{ color: "var(--a-crit)" }}>
          {state.message}
        </span>
      )}
    </form>
  );
}
