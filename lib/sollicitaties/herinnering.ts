import { logger } from "@/lib/logger";
import { sendUserPush } from "@/lib/notifications/push";
import { prisma } from "@/lib/prisma";
import { HERINNER_MINUTEN, mapVan, voornaamVan, type Kandidaat, type KandidaatFunctie } from "@/lib/sollicitaties/gesprek";
import { lijstKandidaten } from "@/lib/sollicitaties/kandidaten";
import { kvSetIfAbsent } from "@/lib/storage/kv";
import { amsterdamClock } from "@/lib/time/amsterdam";

// ---------------------------------------------------------------------------
// Een melding vóór een sollicitatiegesprek (29 dec 2026). Het eerste gesprek met een verkoper van Indeed stond in het
// bord, maar niemand kreeg een seintje en het werd vergeten. Nu krijgen de beheerders een half uur vooraf een push
// (telefoon via de iPhone-app, de pc via de browser).
//
// De cron notifications/tick draait elke 5 minuten; het venster is daarom 5 minuten ruimer dan HERINNER_MINUTEN, zodat
// elk gesprek er minstens één keer in valt. Per gesprek één melding: KV "push-sent:gesprek:<kandidaat>:<moment>",
// gezet vóór het sturen. Een verzet gesprek heeft een ander moment en krijgt dus opnieuw een melding. De markeringen
// worden na 30 dagen opgeruimd met de andere push-markeringen (lib/notifications/push-eenmalig.ts).
// ---------------------------------------------------------------------------

const MINUUT = 60_000;
export const VENSTER_MS = (HERINNER_MINUTEN + 5) * MINUUT;

export const gesprekSleutel = (k: Pick<Kandidaat, "id">, afspraak: string) => `push-sent:gesprek:${k.id}:${afspraak}`;

const FUNCTIE_KORT: Record<KandidaatFunctie, string> = {
  verkoper: "verkoper",
  klantenservice: "klantenservice",
  anders: "sollicitatie",
};

/** De kandidaten met een gesprek binnen het venster; wie is afgewezen of gestopt valt af. */
export function teHerinneren(kandidaten: Kandidaat[], nu: Date): { k: Kandidaat; afspraak: string; over: number }[] {
  return kandidaten.flatMap((k) => {
    if (!k.afspraak || mapVan(k.status) === "afgerond") return [];
    const over = new Date(k.afspraak).getTime() - nu.getTime();
    if (Number.isNaN(over) || over <= 0 || over > VENSTER_MS) return [];
    return [{ k, afspraak: k.afspraak, over }];
  });
}

/** Alleen de voornaam in de melding: de rest staat in het bord. */
export function herinnerBericht(k: Kandidaat, afspraak: string, over: number): { title: string; body: string } {
  const minuten = Math.max(1, Math.round(over / MINUUT));
  const wie = voornaamVan(k.naam) || "de kandidaat";
  return {
    title: `Gesprek om ${amsterdamClock(new Date(afspraak))}`,
    body: `Over ${minuten} ${minuten === 1 ? "minuut" : "minuten"}: gesprek met ${wie} (${FUNCTIE_KORT[k.functie]}). Nummer en script staan in Beheer → Sollicitaties.`,
  };
}

async function beheerders(): Promise<string[]> {
  const rijen = await prisma.membership.findMany({ where: { role: "PLATFORM_ADMIN", user: { disabledAt: null } }, select: { userId: true } });
  return [...new Set(rijen.map((r) => r.userId))];
}

/** Stuurt de meldingen voor gesprekken die binnenkort beginnen. Geeft het aantal gesprekken en bereikte apparaten. */
export async function herinnerGesprekken(nu = new Date()): Promise<{ gesprekken: number; apparaten: number }> {
  const lijst = teHerinneren(await lijstKandidaten(), nu);
  if (lijst.length === 0) return { gesprekken: 0, apparaten: 0 };
  const ontvangers = await beheerders();
  let gesprekken = 0;
  let apparaten = 0;
  for (const { k, afspraak, over } of lijst) {
    // een storing in de KV = deze ronde overslaan; anders volgt elke 5 minuten dezelfde melding
    const nieuw = await kvSetIfAbsent(gesprekSleutel(k, afspraak), { at: nu.toISOString() }).catch(() => false);
    if (!nieuw) continue;
    const bericht = herinnerBericht(k, afspraak, over);
    const bereikt = await sendUserPush(ontvangers, {
      ...bericht,
      data: { type: "GESPREK", url: "/admin/sollicitaties", tag: `gesprek-${k.id}` },
      ttlSeconds: Math.max(60, Math.round(over / 1000)),
    });
    gesprekken += 1;
    apparaten += bereikt;
    if (bereikt === 0) logger.warn("gespreksherinnering bereikte geen apparaat", { beheerders: ontvangers.length });
  }
  return { gesprekken, apparaten };
}
