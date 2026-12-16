import { prisma } from "@/lib/prisma";
import { env } from "@/lib/env";
import { logger } from "@/lib/logger";
import { sendMail } from "@/lib/mail";
import { isReservedTestAddress } from "@/lib/mail/test-adres";
import { mailTaalVoorWerker } from "@/lib/mail/taal";
import { KVK_GOEDGEKEURD_PAD, kvkGoedgekeurdEmail } from "@/lib/mail/werker/kvk-goedgekeurd";
import { sendLocalizedPush } from "@/lib/notifications/localized-push";

// ---------------------------------------------------------------------------
// De melding aan een werker zodra een beheerder zijn KVK-controle met de hand goedkeurde (16 dec 2026): één mail en één push, in
// zijn eigen app-taal, "Je KVK-nummer is gecontroleerd en goedgekeurd. Je kunt nu klussen aannemen." met een link naar de klussen.
// Voor een bedrijf bestond dit al (lib/company/verified.ts); een werker hoorde niets en wist niet dat hij verder kon.
//
// Aangeroepen vanuit lib/kvk/handmatig-server.ts (keurKvkHandmatigGoed, soort "werker") nadat het antwoord weg is, en alleen als
// die goedkeuring er dan nog is: is ze intussen teruggedraaid of vervangen door een nieuwe, dan is er niets te melden (een nieuwe
// goedkeuring meldt zelf weer). Geen eigen markering in de KV nodig: een goedkeuring kan maar één keer, want daarna is de
// controle geldig en weigert de beheerderspoort een tweede (409 AL_GEDAAN).
// Niet naar een uitgeschakeld account, een account zonder werkersrol of een testadres. Een storing hier raakt de goedkeuring nooit:
// de functie gooit niet.
// ---------------------------------------------------------------------------

export type KvkGoedgekeurdUitslag =
  | { verstuurd: true; push: number; mail: boolean }
  | { verstuurd: false; reden: "geen-werker" | "uitgeschakeld" | "testadres" | "fout" };

export async function meldKvkGoedgekeurd(userId: string): Promise<KvkGoedgekeurdUitslag> {
  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { email: true, fullName: true, disabledAt: true, memberships: { select: { role: true } } },
    });
    if (!user || !user.memberships.some((m) => m.role === "FREELANCER")) return { verstuurd: false, reden: "geen-werker" };
    if (user.disabledAt) return { verstuurd: false, reden: "uitgeschakeld" };
    // een testaccount (.test/.example/…) krijgt geen echte mail en geen push
    if (isReservedTestAddress(user.email)) return { verstuurd: false, reden: "testadres" };

    const taal = await mailTaalVoorWerker(userId);
    const r = await sendMail({ ...kvkGoedgekeurdEmail(user.fullName, env.APP_BASE_URL, taal), to: user.email }).catch(() => null);
    const push = await sendLocalizedPush([userId], (t) => ({
      title: t.kvkOkTitle,
      body: t.kvkOkBody,
      data: { type: "PROFILE", url: KVK_GOEDGEKEURD_PAD, tag: "kvk-goedgekeurd" },
      ttlSeconds: 3 * 86_400,
    })).catch((err) => {
      logger.warn("kvk-goedgekeurd: push mislukt", { error: (err as Error).message });
      return 0;
    });
    return { verstuurd: true, push, mail: Boolean(r?.delivered) };
  } catch (err) {
    logger.warn("kvk-goedgekeurd: melding mislukt", { error: (err as Error).message });
    return { verstuurd: false, reden: "fout" };
  }
}
