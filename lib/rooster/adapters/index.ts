import { shiftbaseAdapter } from "@/lib/rooster/adapters/shiftbase";
import type { RoosterAdapter, RoosterProvider } from "@/lib/rooster/types";

// De adapters per roostersysteem (bouwopdracht §5). Een nieuw systeem = een adapter erbij, de kern blijft gelijk.
// Eitje en Dyflexis staan er nog niet in: Eitje vraagt eerst een partnerovereenkomst (info@eitje.app), en bij Dyflexis kan een
// koppeling open diensten alleen lezen, niet invullen (owner-todo rooster-partners-vragen).

const ADAPTERS: Partial<Record<RoosterProvider, RoosterAdapter>> = {
  shiftbase: shiftbaseAdapter,
};

export const adapterVoor = (p: RoosterProvider): RoosterAdapter | null => ADAPTERS[p] ?? null;
