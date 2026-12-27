import { chatJson } from "@/lib/ai/client";
import { logger } from "@/lib/logger";
import { leesAiSchatting, type AiSchatting } from "@/lib/vision/waarde";

// XR Vision: de "precieze" schatting. Eén foto van één voorwerp (die de bezoeker zelf aantikt en verstuurt) gaat naar
// onze AI, met de vraag wat het is en wat het in Nederland tweedehands opbrengt. De foto wordt nergens bewaard en niet
// gelogd. Lukt het niet (geen model met beeld, een onleesbaar antwoord, een storing), dan null: de pagina houdt dan
// gewoon de indicatie uit de tabel (lib/vision/waarde.ts). Tekst in het antwoord gaat door leesAiSchatting (soepel).

const SYSTEEM = [
  "Je bent een taxateur van tweedehands spullen in Nederland.",
  "Je krijgt één foto. Zeg wat het belangrijkste voorwerp op de foto is en wat het nu tweedehands in Nederland ongeveer opbrengt (zoals op Marktplaats).",
  "Antwoord alleen met JSON: {\"naam\": string, \"merkModel\": string, \"tweedehandsLaag\": number, \"tweedehandsHoog\": number, \"nieuwprijs\": number, \"uitleg\": string}.",
  "Bedragen in hele euro's. merkModel leeg als je het niet zeker ziet. uitleg: één korte Nederlandse zin waarop je de schatting baseert.",
  "Staat er geen voorwerp met waarde op, of staat er een persoon centraal: naam \"onbekend\" en alle bedragen 0. Beschrijf nooit een persoon.",
].join(" ");

export async function schatMetAi(foto: string, hint: string | null): Promise<AiSchatting | null> {
  try {
    const raw = await chatJson<unknown>({
      purpose: "vision-waarde",
      temperature: 0.2,
      maxTokens: 300,
      timeoutMs: 45_000,
      retry: false,
      interactief: true,
      stilBijFout: true,
      messages: [
        { role: "system", content: SYSTEEM },
        {
          role: "user",
          content: [
            { type: "text", text: hint ? `Het herkenningsmodel denkt: ${hint.slice(0, 60)}. Controleer dat zelf op de foto.` : "Wat is dit en wat is het waard?" },
            { type: "image_url", image_url: { url: foto } },
          ],
        },
      ],
    });
    return leesAiSchatting(raw);
  } catch (err) {
    // nooit de foto of het antwoord loggen, alleen dat het niet lukte
    logger.info("xr-vision ai-schatting niet gelukt", { soort: (err as Error).name });
    return null;
  }
}
