"use client";

import { useActionState } from "react";
import { aanbrengActie, type AanbrengActieState } from "@/app/admin/aanbrengbonus/actions";

const START: AanbrengActieState = { ok: false, message: "" };

const LABEL = {
  uitbetaald: "Markeer als uitbetaald",
  goedkeuren: "Toekennen",
  afwijzen: "Afwijzen",
} as const;

/** Eén knop in Beheer → Aanbrengbonus: uitbetaald markeren, een twijfelgeval toekennen of afwijzen. */
export function AanbrengKnop({ tenantId, actie, bevestig }: { tenantId: string; actie: keyof typeof LABEL; bevestig: string }) {
  const [state, doe, bezig] = useActionState(aanbrengActie, START);
  if (state.ok) return <span className="text-xs">{state.message}</span>;
  return (
    <form
      action={doe}
      onSubmit={(e) => {
        if (!window.confirm(bevestig)) e.preventDefault();
      }}
      className="inline-flex flex-col items-end gap-1"
    >
      <input type="hidden" name="tenantId" value={tenantId} />
      <input type="hidden" name="actie" value={actie} />
      <button type="submit" disabled={bezig} className={`a-button text-xs${actie === "afwijzen" ? "" : " a-button-primary"}`}>
        {bezig ? "Bezig…" : LABEL[actie]}
      </button>
      {state.message && (
        <span role="alert" className="text-right text-xs" style={{ color: "var(--a-crit)" }}>
          {state.message}
        </span>
      )}
    </form>
  );
}
