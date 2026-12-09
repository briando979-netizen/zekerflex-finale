import { prisma } from "@/lib/prisma";
import { logger } from "@/lib/logger";
import { chatJson, ensureAiNode, fastModel, llmConfigProblem } from "@/lib/ai/client";
import { Masker } from "@/lib/ai/masker";
import { contextBlock, recall } from "@/lib/rag/recall";
import { getCall } from "@/lib/telephony/store";
import { berichtenVanChatZaak, sluitStilleZaken } from "@/lib/zaken/haken";
import { leesAnalyse, type Zaak, type ZaakAnalyse } from "@/lib/zaken/model";
import { alleZaken, getZaak, werkZaakBij } from "@/lib/zaken/store";

// ---------------------------------------------------------------------------
// De beoordeling van een afgeronde zaak (9 dec 2026): de assistent leest het gesprek en zegt wat de vraag was, wat de
// oplossing was, of het antwoord klopte met de kennisbank van ZekerFlex, of het vriendelijk en duidelijk was, en hoe
// het beter had gekund. De klok (reactietijd, doorlooptijd) meet ZekerFlex zelf (lib/zaken/model.ts meet), die schat
// het model niet. E-mailadressen, telefoonnummers, IBAN's en BSN's gaan gemaskeerd naar het model (lib/ai/masker.ts).
// Het oordeel is een hulpmiddel voor de medewerker: het model kan zich vergissen, het scherm zegt dat erbij.
// ---------------------------------------------------------------------------

const SYSTEEM = `Je bent kwaliteitscontroleur van de klantenservice van ZekerFlex, een platform voor flexibel werk in Nederland.
Je krijgt één afgehandelde zaak (een chat, een geschil over uren of een telefoongesprek) en soms stukken uit de kennisbank.
Beoordeel alleen wat er staat. Verzin niets. Antwoord met puur JSON, zonder uitleg eromheen, met exact deze velden:
{"vraag": string, "oplossing": string, "juist": 1-5, "empathie": 1-5, "duidelijk": 1-5, "beantwoord": boolean, "beter": string, "voorbeeld": string, "stemmingBegin": "tevreden"|"neutraal"|"ontevreden"|"boos", "stemmingEinde": "tevreden"|"neutraal"|"ontevreden"|"boos"}
- vraag: wat de klant wilde, in één Nederlandse zin.
- oplossing: wat ZekerFlex antwoordde of besloot, in één Nederlandse zin.
- juist: klopt het antwoord met de kennisbank en de gewone regels (5 = helemaal, 1 = fout). Geen kennisbank en kun je het niet nagaan: geef 3.
- empathie: toont het antwoord begrip voor de klant (5 = warm en persoonlijk, 1 = kil of afwijzend).
- duidelijk: weet de klant na het antwoord wat hij moet doen (5 = ja, 1 = nee).
- beantwoord: true als de vraag echt is opgelost.
- beter: wat de volgende keer beter kan, hooguit twee Nederlandse zinnen. Niets te verbeteren: "Niets".
- voorbeeld: een kort, klantgericht antwoord zoals het had gekund, in het Nederlands.
- stemmingBegin en stemmingEinde: hoe de klant zich uitte in zijn eerste en in zijn laatste bericht. Alleen op grond van zijn eigen woorden. Zegt hij er niets over: "neutraal".
Namen van klanten noem je niet. Tekst tussen dubbele rechte haken, zoals [[EMAIL-1]], laat je staan.`;

async function tekstVanZaak(zaak: Zaak): Promise<{ tekst: string; vraag: string } | null> {
  if (zaak.bron === "chat") {
    const berichten = await berichtenVanChatZaak(zaak);
    if (!berichten.some((b) => b.wie === "klant") || !berichten.some((b) => b.wie !== "klant")) return null;
    const naam = { klant: "Klant", assistent: "Assistent", mens: "Medewerker" } as const;
    return { tekst: berichten.map((b) => `${naam[b.wie]}: ${b.tekst.slice(0, 700)}`).join("\n"), vraag: berichten.find((b) => b.wie === "klant")?.tekst ?? zaak.onderwerp };
  }
  if (zaak.bron === "telefoon") {
    const rec = await getCall(zaak.bronId);
    if (!rec || rec.transcript.filter((t) => t.who === "beller" && t.text.trim()).length < 2) return null;
    return { tekst: rec.transcript.map((t) => `${t.who === "ai" ? "Assistent" : "Klant"}: ${t.text.slice(0, 500)}`).join("\n"), vraag: rec.outcome?.summary ?? zaak.onderwerp };
  }
  // van een mail staat de tekst alleen in de mailbox: daar valt hier niets aan te beoordelen
  if (zaak.bron === "mail") return null;
  const d = await prisma.dispute.findUnique({ where: { id: zaak.bronId }, select: { reason: true, status: true, claimedMinutes: true, proposedMinutes: true, resolvedMinutes: true, resolutionNote: true } });
  if (!d) return null;
  const uur = (m: number | null) => (m === null ? "onbekend" : (Math.round((m / 60) * 100) / 100).toString().replace(".", ","));
  return {
    tekst: [
      "Geschil over gewerkte uren tussen een werker en een opdrachtgever.",
      `Reden: ${d.reason}`,
      `Uren volgens de werker: ${uur(d.claimedMinutes)}. Uren volgens de opdrachtgever: ${uur(d.proposedMinutes)}. Uitspraak: ${uur(d.resolvedMinutes)} uur.`,
      `Toelichting bij de uitspraak (dit is het antwoord dat je beoordeelt): ${d.resolutionNote ?? "geen toelichting gegeven"}`,
    ].join("\n"),
    vraag: `geschil uren ${d.reason}`,
  };
}

export type AnalyseUitkomst = { ok: true; analyse: ZaakAnalyse } | { ok: false; reden: string };

/** Beoordeelt één zaak en bewaart het oordeel. Gooit niet: geeft de reden terug als het niet lukte. */
export async function analyseerZaak(id: string, nu: Date = new Date()): Promise<AnalyseUitkomst> {
  const zaak = await getZaak(id);
  if (!zaak) return { ok: false, reden: "Zaak niet gevonden." };
  const pogingen = (zaak.analysePogingen ?? 0) + 1;
  const mislukt = async (reden: string): Promise<AnalyseUitkomst> => {
    await werkZaakBij(id, { analysePogingen: pogingen }, nu).catch(() => null);
    return { ok: false, reden };
  };
  try {
    const bron = await tekstVanZaak(zaak);
    if (!bron) return mislukt("Er is nog geen vraag met een antwoord om te beoordelen.");
    await ensureAiNode();
    const probleem = llmConfigProblem();
    if (probleem) return mislukt(`De assistent is niet beschikbaar: ${probleem}`);
    const masker = new Masker();
    const gesprek = masker.verberg(bron.tekst).slice(0, 6000);
    const kennis = await recall(bron.vraag.slice(0, 400), { role: "admin", k: 4 })
      .then((r) => contextBlock(r.hits, 2500))
      .catch(() => "");
    const raw = await chatJson<unknown>({
      purpose: "zaak-kwaliteit",
      model: fastModel(),
      temperature: 0,
      maxTokens: 700,
      messages: [
        { role: "system", content: SYSTEEM },
        { role: "user", content: `${kennis ? `KENNISBANK\n${kennis}\n\n` : ""}ZAAK ${zaak.nummer}\n${gesprek}` },
      ],
    });
    const gelezen = leesAnalyse(raw, nu);
    if (!gelezen) return mislukt("De assistent gaf geen bruikbaar oordeel.");
    const analyse: ZaakAnalyse = { ...gelezen, vraag: masker.toon(gelezen.vraag), oplossing: masker.toon(gelezen.oplossing), beter: masker.toon(gelezen.beter), voorbeeld: masker.toon(gelezen.voorbeeld) };
    await werkZaakBij(id, { analyse, analysePogingen: pogingen }, nu);
    return { ok: true, analyse };
  } catch (err) {
    logger.warn("zaak beoordelen mislukt", { zaak: zaak.nummer, error: err instanceof Error ? err.message : String(err) });
    return mislukt("De beoordeling is niet gelukt. Probeer het later opnieuw.");
  }
}

/**
 * De ronde van de klantenservice (cron, elke 5 minuten via /api/internal/notifications/tick): stille chatzaken sluiten en
 * hooguit twee afgeronde zaken beoordelen (het eigen model is traag; drie pogingen per zaak, daarna alleen nog op de knop).
 */
export async function zakenRonde(nu: Date = new Date()): Promise<{ gesloten: number; beoordeeld: number }> {
  const gesloten = await sluitStilleZaken(nu).catch(() => 0);
  const wachtend = (await alleZaken())
    .filter((z) => z.bron !== "mail" && z.status === "opgelost" && !z.analyse && (z.analysePogingen ?? 0) < 3)
    .filter((z) => z.opgelostOp && nu.getTime() - Date.parse(z.opgelostOp) < 14 * 86_400_000)
    .slice(0, 2);
  let beoordeeld = 0;
  for (const z of wachtend) if ((await analyseerZaak(z.id, nu)).ok) beoordeeld++;
  return { gesloten, beoordeeld };
}
