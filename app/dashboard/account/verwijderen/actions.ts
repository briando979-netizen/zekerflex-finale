"use server";

import { z } from "zod";
import { requirePrincipal } from "@/lib/auth";
import { signOut } from "@/lib/auth/nextauth";
import { anonymizeUser } from "@/lib/privacy/anonymize";
import { bedrijfBlokkeertVertrek, type VertrekBlok } from "@/lib/privacy/bedrijf-vertrek";
import { ZELF_VERWIJDEREN_AAN } from "@/lib/privacy/zelf-verwijderen";

export interface DeleteOwnAccountState {
  error: string | null;
  /** de enige beheerder van een bedrijf dat nog collega's of geplande diensten heeft: eerst dat regelen (het formulier vertaalt) */
  blok?: VertrekBlok;
}

export async function deleteOwnAccountAction(
  _prev: DeleteOwnAccountState,
  formData: FormData,
): Promise<DeleteOwnAccountState> {
  const principal = await requirePrincipal();
  // gearchiveerd (29 nov 2026, lib/privacy/zelf-verwijderen.ts): de knop is weg, en een rechtstreekse aanroep wist niets
  if (!ZELF_VERWIJDEREN_AAN) return { error: null };

  const parsed = z.object({ confirmText: z.string() }).safeParse({
    confirmText: formData.get("confirmText"),
  });
  if (!parsed.success || parsed.data.confirmText.trim().toUpperCase() !== "VERWIJDEREN") {
    return { error: 'Typ precies "VERWIJDEREN" om te bevestigen.' };
  }

  // geen bedrijf zonder beheerder achterlaten (lib/privacy/bedrijf-vertrek.ts)
  const blok = await bedrijfBlokkeertVertrek(principal.userId);
  if (blok) return { error: null, blok };

  await anonymizeUser(principal.userId, {
    actorUserId: principal.userId,
    reason: "zelf verwijderd via app",
  });

  await signOut({ redirectTo: "/account-verwijderen/voltooid" });
  return { error: null };
}
