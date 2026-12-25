import { createHash } from "node:crypto";
import { chat, ensureAiNode, llmConfigProblem } from "@/lib/ai/client";
import { TAAL_META, type Locale } from "@/lib/i18n/config";
import { userLocales } from "@/lib/i18n/worker-locale";
import { leesVertaling, moetVertalen, vertaalOpdracht, VERTAAL_MAX_PER_KEER, type VertaalbaarBericht } from "@/lib/chat/vertalen-regels";

// ---------------------------------------------------------------------------
// Chatberichten vanzelf in de taal van de lezer (25 dec 2026, regels in lib/chat/vertalen-regels.ts).
//  - Alleen berichten van een ander, en niet als de afzender dezelfde app-taal heeft als de lezer (dan is er niets te
//    vertalen en vragen we het model ook niets). Wie nooit een taal koos, telt als Nederlands (lib/i18n/worker-locale.ts).
//  - Via de gewone taaltaak "translate" van lib/ai/client.ts, dus met het privacymasker vóór een AI van buiten.
//  - Onthouden in het geheugen van de server (per taal + inhoud van het bericht), niet in de database: er komt geen
//    nieuwe kopie van een gesprek bij, en een bewerkt bericht heeft vanzelf een andere inhoud. Na een herstart vertaalt de
//    server opnieuw wat iemand opent.
// Gedeelde staat via globalThis: Next bundelt routes apart (AGENTS.md).
// ---------------------------------------------------------------------------

const MAX_ONTHOUDEN = 5000;
const TEGELIJK = 4;

type Geheugen = { klaar: Map<string, string | null>; bezig: Map<string, Promise<string | null>> };
const g = globalThis as typeof globalThis & { __zfChatVertaling?: Geheugen };
const geheugen: Geheugen = (g.__zfChatVertaling ??= { klaar: new Map(), bezig: new Map() });

const sleutel = (taal: Locale, tekst: string) => `${taal}:${createHash("sha256").update(tekst).digest("hex").slice(0, 32)}`;

function onthoud(k: string, v: string | null): void {
  geheugen.klaar.delete(k);
  geheugen.klaar.set(k, v);
  // de oudste eruit (een Map houdt de volgorde van invoegen aan)
  while (geheugen.klaar.size > MAX_ONTHOUDEN) {
    const oudste = geheugen.klaar.keys().next().value;
    if (oudste === undefined) break;
    geheugen.klaar.delete(oudste);
  }
}

/** Eén tekst vertalen; null = niets te tonen (zelfde taal of onbruikbaar antwoord). Gooit bij een storing (niet onthouden). */
async function vertaalTekst(tekst: string, taal: Locale): Promise<string | null> {
  const k = sleutel(taal, tekst);
  if (geheugen.klaar.has(k)) return geheugen.klaar.get(k) ?? null;
  const loopt = geheugen.bezig.get(k);
  if (loopt) return loopt;
  const werk = (async () => {
    const res = await chat({
      purpose: "translate",
      temperature: 0.2,
      maxTokens: 700,
      retry: false,
      timeoutMs: 15_000,
      interactief: true,
      messages: [
        { role: "system", content: vertaalOpdracht(TAAL_META[taal].engels) },
        { role: "user", content: tekst },
      ],
    });
    const uit = leesVertaling(res.text, tekst);
    onthoud(k, uit);
    return uit;
  })();
  geheugen.bezig.set(k, werk);
  try {
    return await werk;
  } finally {
    geheugen.bezig.delete(k);
  }
}

export interface VertaalUitslag {
  /** bericht-id → vertaling (alleen berichten die echt in een andere taal stonden) */
  vertalingen: Record<string, string>;
  /** berichten waarbij het vertalen nu mislukte: het scherm mag het later nog eens vragen */
  later: string[];
}

/** De berichten (van één gesprek) die de lezer in zijn eigen taal moet zien, vertaald. Gooit nooit. */
export async function vertaalVoorLezer(input: { lezerId: string; taal: Locale; berichten: VertaalbaarBericht[] }): Promise<VertaalUitslag> {
  const uit: VertaalUitslag = { vertalingen: {}, later: [] };
  const kandidaten = input.berichten.filter((m) => moetVertalen(m, input.lezerId)).slice(-VERTAAL_MAX_PER_KEER);
  if (kandidaten.length === 0) return uit;

  // zelfde app-taal als de lezer: niets te doen (geen vraag aan het model)
  const afzenders = await userLocales([...new Set(kandidaten.map((m) => m.from))]);
  const teDoen = kandidaten.filter((m) => afzenders.get(m.from) !== input.taal);
  if (teDoen.length === 0) return uit;

  await ensureAiNode().catch(() => undefined);
  if (llmConfigProblem()) return uit;

  for (let i = 0; i < teDoen.length; i += TEGELIJK) {
    const ronde = teDoen.slice(i, i + TEGELIJK);
    const uitslagen = await Promise.allSettled(ronde.map((m) => vertaalTekst(m.text.trim(), input.taal)));
    uitslagen.forEach((r, j) => {
      const m = ronde[j];
      if (!m) return;
      if (r.status === "rejected") uit.later.push(m.id);
      else if (r.value) uit.vertalingen[m.id] = r.value;
    });
  }
  return uit;
}

/** Alleen voor tests: het geheugen leeg. */
export function vergeetChatVertalingen(): void {
  geheugen.klaar.clear();
  geheugen.bezig.clear();
}
