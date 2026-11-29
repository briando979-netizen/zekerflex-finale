"use server";

import { z } from "zod";
import { requestAccountDeletion } from "@/lib/privacy/deletion-request";
import { VERWIJDER_MAIL, ZELF_VERWIJDEREN_AAN } from "@/lib/privacy/zelf-verwijderen";

export interface RequestDeletionState {
  done: boolean;
  error: string | null;
}

export async function requestAccountDeletionAction(
  _prev: RequestDeletionState,
  formData: FormData,
): Promise<RequestDeletionState> {
  // gearchiveerd (29 nov 2026, lib/privacy/zelf-verwijderen.ts): geen bevestigingsmail meer, verwijderen gaat met een mail aan ons
  if (!ZELF_VERWIJDEREN_AAN) return { done: false, error: `Account verwijderen gaat nu met een mail aan ${VERWIJDER_MAIL}.` };
  const parsed = z.object({ email: z.string().email() }).safeParse({ email: formData.get("email") });
  if (!parsed.success) {
    return { done: false, error: "Vul een geldig e-mailadres in." };
  }
  await requestAccountDeletion(parsed.data.email).catch(() => undefined);
  // Always report success — no user enumeration.
  return { done: true, error: null };
}
