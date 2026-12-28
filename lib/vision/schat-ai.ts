import { chatJson } from "@/lib/ai/client";
import { logger } from "@/lib/logger";
import { leesAiSchatting, type AiSchatting } from "@/lib/vision/waarde";

// XR Vision: het precieze bedrag. Eén uitsnede van één voorwerp (dat de bezoeker zelf op zijn lijst zet) gaat naar onze
// AI, met de vraag wat het is en wat het in Nederland tweedehands opbrengt. De foto wordt nergens bewaard en niet
// gelogd. Lukt het niet (geen model met beeld, een onleesbaar antwoord, een storing), dan null: de pagina houdt dan
// gewoon het bedrag uit de tabel (lib/vision/waarde.ts). Tekst in het antwoord gaat door leesAiSchatting (soepel).

// Sinds 28 dec één bedrag ("prijs"), geen van–tot: de eigenaar wil het bedrag precies horen. leesAiSchatting neemt een
// oud antwoord met laag en hoog nog steeds aan (het midden).
const SYSTEEM = [
  "Je bent een taxateur van tweedehands spullen in Nederland.",
  "Je krijgt één foto. Zeg wat het belangrijkste voorwerp op de foto is en wat het nu tweedehands in Nederland opbrengt (zoals op Marktplaats).",
  "Antwoord alleen met JSON: {\"naam\": string, \"merkModel\": string, \"prijs\": number, \"nieuwprijs\": number, \"uitleg\": string}.",
  "prijs: één bedrag in hele euro's, geen bereik: je beste schatting van wat precies dit voorwerp, in de staat die je op de foto ziet, nu opbrengt.",
  "Herken je merk en model, gebruik dan de marktprijs van dat model. nieuwprijs: wat het nu nieuw kost.",
  "merkModel leeg als je het niet zeker ziet. uitleg: één korte Nederlandse zin waarop je het bedrag baseert (model, staat).",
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
