import { prisma } from "@/lib/prisma";
import { telWerkers } from "@/lib/werkgever/bereik";

/**
 * Alle echte werkers op ZekerFlex: het getal dat bedrijven zien bij "Deze klus bereikt N werkers" (app/api/werkgever/bereik)
 * en uitzendbureaus op /partners/uitzend (29 nov 2026, eigenaar: "maak zelfde"). Eén telling voor beide, zodat een bedrijf en
 * een bureau nooit twee getallen zien. Elk werkersaccount telt, ook zonder ingevuld profiel; test, eigen adressen, beheer en
 * uitgeschakelde accounts niet (telWerkers in lib/werkgever/bereik.ts). Geen cache: elke nieuwe werker telt meteen mee.
 */
export async function platformWerkers(): Promise<number> {
  const accounts = await prisma.user.findMany({
    where: { disabledAt: null, OR: [{ freelancerProfile: { isNot: null } }, { memberships: { some: { role: "FREELANCER" } } }] },
    select: { email: true, memberships: { select: { role: true } } },
  });
  return telWerkers(accounts.map((a) => ({ email: a.email, rollen: a.memberships.map((m) => m.role), uit: false })));
}
