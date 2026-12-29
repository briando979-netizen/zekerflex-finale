import { hasRole, type Principal } from "@/lib/auth";
import { AppError } from "@/lib/errors";
import { isKlantenservice } from "@/lib/klantenservice/store";

// Wie mag de klantenservice-werkplek in: een klantenservicemedewerker (lib/klantenservice/store.ts) of een platformbeheerder.
// De API-routes onder app/api/klantenservice gebruiken withAuth en roepen daarna eisKlantenservice aan; de pagina's tonen
// bij "nee" een uitleg (geen 403, zoals /partner).

export async function magKlantenservice(principal: Principal | null | undefined): Promise<boolean> {
  if (!principal) return false;
  if (hasRole(principal, "PLATFORM_ADMIN")) return true;
  // wie zijn adres niet bevestigde, kan een ander zijn dan de uitgenodigde medewerker
  if (!principal.emailVerifiedAt) return false;
  return isKlantenservice(principal.userId);
}

/** Voor API-routes: wie geen medewerker is, krijgt 404 (de werkplek bestaat voor hem niet). */
export async function eisKlantenservice(principal: Principal): Promise<void> {
  if (!(await magKlantenservice(principal))) throw AppError.notFound();
}
