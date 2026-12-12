import { kvGet, kvListEntries, kvSet } from "@/lib/storage/kv";
import { LABEL_NAMEN, LEGE_META, TEAMS, leesGesprekMeta, type GesprekMeta, type Team } from "@/lib/klantenservice/model";

// ---------------------------------------------------------------------------
// Wat de medewerkers bij een gesprek in de inbox zetten, in KV (geen migratie):
//   ks-gesprek:<gesprekId>   → GesprekMeta   (toewijzing, team, labels, volgers, uitgesteld tot, gesloten, notities)
// Het gesprekId is "kanaal:bronId" (lib/klantenservice/model.ts). De inhoud van het gesprek zelf staat in het kanaal
// (websitechat, IMAP, telefoon, zaak); hier staat nooit tekst van de klant, alleen interne notities van medewerkers.
// ---------------------------------------------------------------------------

const PREFIX = "ks-gesprek:";
const sleutel = (gesprekId: string): string => `${PREFIX}${gesprekId}`;

export async function leesMeta(gesprekId: string, nu: Date = new Date()): Promise<GesprekMeta> {
  return leesGesprekMeta(await kvGet<unknown>(sleutel(gesprekId)), nu.toISOString());
}

/** Alle meta's in één keer, voor de lijst. Een storing geeft een lege map: dan toont de lijst alles zonder labels. */
export async function leesAlleMeta(nu: Date = new Date()): Promise<Map<string, GesprekMeta>> {
  try {
    const rijen = await kvListEntries<unknown>(PREFIX, 5000);
    return new Map(rijen.map((r) => [r.key.slice(PREFIX.length), leesGesprekMeta(r.value, nu.toISOString())]));
  } catch {
    return new Map();
  }
}

export type MetaActie =
  | { actie: "toewijzen"; aan: string | null }
  | { actie: "team"; team: Team | null }
  | { actie: "label"; label: string; aan: boolean }
  | { actie: "volgen"; aan: boolean }
  | { actie: "uitstellen"; tot: string | null }
  | { actie: "sluiten" }
  | { actie: "heropenen" }
  | { actie: "notitie"; tekst: string };

/** Eén wijziging op de meta van een gesprek, door een medewerker. Geeft de nieuwe stand terug. */
export async function werkMetaBij(gesprekId: string, actie: MetaActie, door: { userId: string; naam: string }, nu: Date = new Date()): Promise<GesprekMeta> {
  const iso = nu.toISOString();
  const m = (await kvGet<unknown>(sleutel(gesprekId)).catch(() => null)) ? await leesMeta(gesprekId, nu) : LEGE_META(iso);
  switch (actie.actie) {
    case "toewijzen":
      m.toegewezenAan = actie.aan;
      break;
    case "team":
      m.team = actie.team && TEAMS.includes(actie.team) ? actie.team : null;
      break;
    case "label":
      if (!LABEL_NAMEN.includes(actie.label)) break;
      m.labels = actie.aan ? [...new Set([...m.labels, actie.label])] : m.labels.filter((l) => l !== actie.label);
      break;
    case "volgen":
      m.volgers = actie.aan ? [...new Set([...m.volgers, door.userId])] : m.volgers.filter((v) => v !== door.userId);
      break;
    case "uitstellen":
      m.uitgesteldTot = actie.tot && Number.isFinite(Date.parse(actie.tot)) ? actie.tot : null;
      break;
    case "sluiten":
      m.geslotenOp = iso;
      m.uitgesteldTot = null;
      break;
    case "heropenen":
      m.geslotenOp = null;
      break;
    case "notitie": {
      const tekst = actie.tekst.trim().slice(0, 2000);
      if (tekst) m.notities = [...m.notities, { door: door.userId, doorNaam: door.naam, tekst, op: iso }].slice(-50);
      break;
    }
  }
  m.bijgewerktOp = iso;
  await kvSet(sleutel(gesprekId), m);
  return m;
}
