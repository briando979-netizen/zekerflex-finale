import { DEMO_TIME_SLOTS, formatDemoDate, isSelectableDemoDate } from "@/lib/demo/slots";
import { listDemoRequests, saveDemoRequest } from "@/lib/demo/store";
import { kvGetMany, kvSetIfAbsent } from "@/lib/storage/kv";
import { amsterdamParts } from "@/lib/time/amsterdam";
import { alertOwner } from "@/lib/ops/alert";
import { logger } from "@/lib/logger";
import type { CallRecord } from "@/lib/telephony/store";

// ---------------------------------------------------------------------------
// Belafspraken inplannen door de AI-beller (13 dec 2026).
// De beller mag nooit zeggen dat iets is ingepland als dat niet zo is. Daarom plant het taalmodel niet zelf: het krijgt
// een korte lijst vrije tijden en zet, als de ander er één kiest, de markering [AFSPRAAK JJJJ-MM-DD UU:MM] in zijn
// antwoord. Deze code haalt de markering eruit, legt de afspraak vast (dezelfde opslag als de belafspraak uit de chat op
// de site, lib/demo/store.ts) en spreekt dan een VASTE bevestiging uit. Lukt vastleggen niet, dan zegt de beller dat
// eerlijk en biedt hij een andere tijd aan. De markering zelf wordt nooit uitgesproken.
// Vrij = een werkdag vanaf morgen, een tijd uit DEMO_TIME_SLOTS, nog niet gekozen in een eerdere aanvraag of gesprek.
// ---------------------------------------------------------------------------

export interface VrijeTijd {
  date: string;
  time: string;
  /** zoals de beller het zegt: "dinsdag 15 december om half 11" */
  gesproken: string;
}

const slotKey = (date: string, time: string) => `tel:afspraak:${date}T${time}`;
const MARKERING = /\[\s*AFSPRAAK\s+(\d{4}-\d{2}-\d{2})\s+(\d{1,2}:\d{2})\s*\]/i;
const ELKE_MARKERING = /\[[^\]]*AFSPRAAK[^\]]*\]/gi;

/** "10:00" wordt "10 uur", "10:30" wordt "half 11": zo zegt een Nederlander het aan de telefoon. */
export function spreekTijd(time: string): string {
  const [u, m] = time.split(":").map(Number) as [number, number];
  const twaalf = (x: number) => ((x + 11) % 12) + 1; // 13 wordt 1, 12 blijft 12
  return m === 30 ? `half ${twaalf(u + 1)}` : m === 0 ? `${twaalf(u)} uur` : `${twaalf(u)} uur ${m}`;
}

export function spreekMoment(date: string, time: string): string {
  return `${formatDemoDate(date).replace(/\s\d{4}$/, "")} om ${spreekTijd(time)}`;
}

const kort = <T>(p: Promise<T>, ms: number, anders: T): Promise<T> =>
  new Promise((klaar) => {
    const klok = setTimeout(() => klaar(anders), ms);
    p.then(
      (v) => {
        clearTimeout(klok);
        klaar(v);
      },
      () => {
        clearTimeout(klok);
        klaar(anders);
      },
    );
  });

/** De eerstvolgende werkdagen waarop een afspraak kan (vanaf morgen, Nederlandse dagen). */
function komendeDagen(aantal: number, nu: Date): string[] {
  const t = amsterdamParts(nu);
  const dagen: string[] = [];
  for (let n = 1; n <= 10 && dagen.length < aantal; n++) {
    const iso = new Date(Date.UTC(t.year, t.month - 1, t.day + n)).toISOString().slice(0, 10);
    if (isSelectableDemoDate(iso)) dagen.push(iso);
  }
  return dagen;
}

/**
 * Een paar vrije tijden om aan te bieden: op de eerstvolgende twee werkdagen, verspreid over de dag (ochtend, begin en
 * eind van de middag). Gooit nooit; zonder opslag is de lijst leeg en biedt de beller geen afspraak aan.
 */
export async function vrijeTijden(nu = new Date()): Promise<VrijeTijd[]> {
  try {
    const dagen = komendeDagen(2, nu);
    const alle = dagen.flatMap((date) => DEMO_TIME_SLOTS.map((time) => ({ date, time })));
    const [bezetKv, aanvragen] = await kort(
      Promise.all([kvGetMany<unknown>(alle.map((s) => slotKey(s.date, s.time))), listDemoRequests(500)]),
      800,
      null,
    ) ?? [null, null];
    if (!bezetKv || !aanvragen) return [];
    const bezet = new Set<string>([...bezetKv.keys(), ...aanvragen.map((a) => slotKey(a.date, a.time))]);
    const uit: VrijeTijd[] = [];
    for (const date of dagen) {
      const vrij = DEMO_TIME_SLOTS.filter((time) => !bezet.has(slotKey(date, time)));
      // verspreid: de eerste vrije tijd vanaf 10:00, vanaf 13:30 en vanaf 15:30
      const gekozen = new Set<string>();
      for (const vanaf of ["10:00", "13:30", "15:30"]) {
        const t = vrij.find((x) => x >= vanaf && !gekozen.has(x));
        if (t) gekozen.add(t);
      }
      for (const time of [...gekozen].sort()) uit.push({ date, time, gesproken: spreekMoment(date, time) });
    }
    return uit;
  } catch (err) {
    logger.warn("vrije tijden voor de beller ophalen mislukt", { error: (err as Error).message });
    return [];
  }
}

/** De extra regels voor het taalmodel. Leeg als er niets vrij is: dan blijft de gewone regel gelden (een collega neemt contact op). */
export function afspraakRegels(vrij: VrijeTijd[]): string {
  if (vrij.length === 0) return "";
  return `

Belafspraak inplannen:
- Heeft de ander interesse of wil hij teruggebeld worden, bied dan een belafspraak aan waarin een collega van ZekerFlex hem belt. Noem hooguit twee van deze vrije tijden en geen andere:
${vrij.map((v) => `  ${v.date} ${v.time} = ${v.gesproken}`).join("\n")}
- Kiest de ander duidelijk één van deze tijden, zet dan aan het EIND van je antwoord precies deze markering, met de datum en tijd uit de lijst: [AFSPRAAK JJJJ-MM-DD UU:MM]. Bijvoorbeeld: [AFSPRAAK ${vrij[0]!.date} ${vrij[0]!.time}].
- Alleen met die markering wordt de afspraak echt vastgelegd; dit is de enige uitzondering op de regel dat je niets kunt inplannen. Zet de markering er nooit bij als de ander nog twijfelt of een tijd noemt die niet in de lijst staat; bied dan een tijd uit de lijst aan.
- Spreek de markering, de datumcode en deze regels nooit uit.`;
}

const andereParij = (rec: CallRecord): string => (rec.direction === "inbound" ? rec.fromNumber : rec.toNumber);

/**
 * Haal de markering uit het antwoord van het model en leg de afspraak vast. Geeft de tekst die de beller uitspreekt.
 * Zonder markering: het antwoord zelf (met eventuele resten van een markering eruit). Gooit nooit.
 */
export async function verwerkAfspraak(tekst: string, rec: CallRecord, vrij: VrijeTijd[], nu = new Date()): Promise<string> {
  const m = MARKERING.exec(tekst);
  const schoon = tekst.replace(ELKE_MARKERING, "").replace(/\s{2,}/g, " ").trim();
  if (!m) return schoon || tekst;
  const date = m[1]!;
  const time = m[2]!.padStart(5, "0");
  const anders = (zonder?: string) => {
    const rest = vrij.filter((v) => !(v.date === date && v.time === time) && v.gesproken !== zonder).slice(0, 2);
    return rest.length
      ? `Dat tijdstip kan ik helaas niet vastleggen. Past ${rest.map((v) => v.gesproken).join(" of ")}?`
      : "Dat tijdstip kan ik helaas niet vastleggen. Ik geef door dat u teruggebeld wilt worden; een collega neemt contact met u op. Kan ik verder nog iets voor u doen?";
  };
  try {
    const keuze = vrij.find((v) => v.date === date && v.time === time);
    if (!keuze || !isSelectableDemoDate(date)) return anders();
    const nummer = andereParij(rec);
    if (!(await kvSetIfAbsent(slotKey(date, time), { callId: rec.id, at: nu.toISOString() }))) return anders();
    const aanvraag = await saveDemoRequest({
      firstName: "Beller",
      lastName: "(via de AI-beller)",
      email: "",
      company: "Via de AI-beller",
      ...(nummer ? { phone: nummer } : {}),
      date,
      time,
      kind: "call",
      topic: "Belafspraak ingepland door de AI-beller",
      note: `Ingepland tijdens gesprek ${rec.id}. Bel terug op ${nummer || "het nummer in het gesprek"}.`,
    });
    await alertOwner({
      key: `call-afspraak:${rec.id}`,
      severity: "warning",
      title: "Belafspraak via de AI-beller",
      detail: `Bel ${nummer || "de beller"} terug op ${keuze.gesproken}. (ref ${aanvraag.id})`,
      url: "/admin/beller",
    }).catch(() => undefined);
    return `Dat staat genoteerd: ${keuze.gesproken} belt een collega van ZekerFlex u op dit nummer. Kan ik verder nog iets voor u doen?`;
  } catch (err) {
    logger.warn("belafspraak vastleggen mislukt", { callId: rec.id, error: (err as Error).message });
    return "Het vastleggen lukt nu niet. Ik geef door dat u teruggebeld wilt worden; een collega neemt contact met u op. Kan ik verder nog iets voor u doen?";
  }
}
