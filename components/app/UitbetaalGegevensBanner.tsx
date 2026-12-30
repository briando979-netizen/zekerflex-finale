import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import { getFiscal } from "@/lib/fiscal/store";
import { getFreelancerDict } from "@/lib/i18n/server";
import { bedrijfOk } from "@/lib/fiscal/bedrijf-ok";
import { isValidIban } from "@/lib/billing/sepa";
import { getPayoutDestination } from "@/lib/bank/earnings";
import { WerkerMeldingBalk } from "@/components/app/WerkerMeldingBalk";

/**
 * Opvallende balk op de werker-app zodra er ingediende uren (SUBMITTED) klaarstaan
 * die nog niet uitbetaald kunnen worden omdat de gegevens niet compleet zijn: geen
 * geldig KVK/btw/KOR (lib/fiscal/bedrijf-ok.ts) óf geen geldig rekeningnummer
 * (lib/timesheets/approve.ts, dezelfde poort als goedkeuren). Dit is NIET de
 * algemene "regel je verificatie"-kaart die de eigenaar 21 nov 2026 van het
 * dashboard haalde: die stond er altijd. Deze balk verschijnt alleen als er écht
 * geld klaarstaat én het geblokkeerd is, zodat de werker niet stil blijft wachten
 * (hij krijgt ook push + mail, maar die kan hij missen). Niet op de schermen waar
 * hij het invult. Best effort: een storing toont niets, nooit blokkerend.
 */
export async function UitbetaalGegevensBanner({ userId }: { userId: string }) {
  const path = (await headers()).get("x-pathname") ?? "";
  if (
    path.startsWith("/dashboard/verificatie") ||
    path.startsWith("/dashboard/fiscaal") ||
    path.startsWith("/dashboard/verloning")
  ) {
    return null;
  }

  const profile = await prisma.freelancerProfile
    .findUnique({ where: { userId }, select: { id: true, kvkValid: true, vatValid: true, payoutIban: true } })
    .catch(() => null);
  if (!profile) return null;

  // Alleen als er uren wachten op goedkeuring (daar liep het vast): geen uren = geen balk.
  const wachtend = await prisma.timesheet.count({ where: { freelancerId: profile.id, status: "SUBMITTED" } }).catch(() => 0);
  if (wachtend === 0) return null;

  const [fiscal, destination] = await Promise.all([
    getFiscal(userId).catch(() => null),
    getPayoutDestination(userId).catch((): "iban" => "iban"),
  ]);
  const bedrijfCompleet = bedrijfOk(
    { kvkValid: profile.kvkValid, vatValid: profile.vatValid },
    { workerKind: fiscal?.workerKind ?? null, vatValid: fiscal?.vatValid ?? false, korApplies: fiscal?.korApplies ?? false },
  );
  const ibanCompleet = destination === "bank" || isValidIban(profile.payoutIban ?? "");
  if (bedrijfCompleet && ibanCompleet) return null;

  const D = (await getFreelancerDict()).detail;
  // precies wat er nog mist, niet altijd allebei (30 dec 2026: de oude tekst noemde beide, ook als er maar één ontbrak)
  const nodig = [...(bedrijfCompleet ? [] : [D.uitbetaalBlokBedrijf]), ...(ibanCompleet ? [] : [D.uitbetaalBlokIban])];
  return (
    <WerkerMeldingBalk
      icoon="klok"
      titel={D.uitbetaalBlokTitle}
      tekst={D.uitbetaalBlokBody}
      knop={D.uitbetaalBlokCta}
      href="/dashboard/verificatie#gegevens-later-kop"
      nodig={nodig}
      nodigLabel={D.uitbetaalBlokNodig}
    />
  );
}
