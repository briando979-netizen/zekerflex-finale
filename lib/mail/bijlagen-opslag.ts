import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";

// ---------------------------------------------------------------------------
// De bijlagen van verzonden mail, bewaard op het opslagvolume zodat een beheerder ze later in het logboek (Beheer, Mail) kan
// openen (12 dec 2026, eigenaar). In storage/ (een volume, dus een uitrol overleeft het), nooit in public/. Van elke soort
// mail, ook een e-factuur die het systeem zelf verstuurt. Een bestand is alleen te lezen via de beheerroute, nooit via een
// openbaar adres, en gaat weg als het account van de ontvanger gewist wordt (lib/mail/bijlagen-wissen.ts).
// ---------------------------------------------------------------------------

export const MAIL_BIJLAGEN_DIR = process.env.MAIL_BIJLAGEN_DIR || path.join(process.cwd(), "storage", "mail-bijlagen");

/** Hooguit zoveel per bestand; het opstelscherm laat samen 8 MB toe. */
const MAX_BYTES = 12_000_000;

const veiligId = (id: string) => /^[A-Za-z0-9_-]{1,80}$/.test(id);
const bestand = (mailId: string, index: number) => path.join(MAIL_BIJLAGEN_DIR, mailId, String(index));

/** Bewaart elke bijlage; geeft per bijlage terug of het lukte. Gooit nooit: een volle schijf houdt geen mail tegen. */
export async function bewaarBijlagen(mailId: string, bijlagen: readonly { content: string | Uint8Array }[]): Promise<boolean[]> {
  if (!veiligId(mailId)) return bijlagen.map(() => false);
  try {
    await mkdir(path.join(MAIL_BIJLAGEN_DIR, mailId), { recursive: true });
  } catch {
    return bijlagen.map(() => false);
  }
  const uit: boolean[] = [];
  for (let i = 0; i < bijlagen.length; i++) {
    const inhoud = bijlagen[i]?.content;
    const bytes = typeof inhoud === "string" ? Buffer.from(inhoud, "utf8") : inhoud ? Buffer.from(inhoud) : null;
    if (!bytes || bytes.length > MAX_BYTES) {
      uit.push(false);
      continue;
    }
    uit.push(await writeFile(bestand(mailId, i), bytes).then(() => true, () => false));
  }
  return uit;
}

/** Gooit de bewaarde bijlagen van één mail weg; true als ze er daarna niet meer zijn. */
export async function wisBewaardeBijlagen(mailId: string): Promise<boolean> {
  if (!veiligId(mailId)) return false;
  return rm(path.join(MAIL_BIJLAGEN_DIR, mailId), { recursive: true, force: true }).then(() => true, () => false);
}

/** De bewaarde bijlage, of null als hij er niet is. */
export async function leesBewaardeBijlage(mailId: string, index: number): Promise<Buffer | null> {
  if (!veiligId(mailId) || !Number.isInteger(index) || index < 0 || index > 50) return null;
  return readFile(bestand(mailId, index)).catch(() => null);
}
