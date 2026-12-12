import { readSentMessage, saveSentMessage, sentIdsMetBijlagenAan } from "@/lib/mail/store";
import { wisBewaardeBijlagen } from "@/lib/mail/bijlagen-opslag";

// ---------------------------------------------------------------------------
// Het wissen van bewaarde mailbijlagen (12 dec 2026). Sinds elke soort mail zijn bijlagen bewaart (een e-factuur, wat een
// beheerder meestuurde) staan er bestanden op schijf die bij een ontvanger horen. Wordt diens account gewist
// (lib/privacy/anonymize.ts), dan gaan de bestanden van alle mail aan dat adres weg. In het logboek blijven alleen de naam
// en de grootte staan, zonder link.
// ---------------------------------------------------------------------------

/** Gooit de bewaarde bijlagen weg van alle mail aan dit adres; geeft het aantal mails terug waar iets weg ging. */
export async function wisMailbijlagenVan(email: string): Promise<number> {
  if (!email.trim()) return 0;
  let n = 0;
  for (const id of await sentIdsMetBijlagenAan(email)) {
    const rec = await readSentMessage(id);
    if (!rec?.attachments?.some((b) => b.bewaard)) continue;
    if (!(await wisBewaardeBijlagen(id))) continue;
    await saveSentMessage({ ...rec, attachments: rec.attachments.map((b) => ({ naam: b.naam, soort: b.soort, bytes: b.bytes })) });
    n += 1;
  }
  return n;
}
