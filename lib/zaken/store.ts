import { randomUUID } from "node:crypto";
import { kvGet, kvListValues, kvSet, kvSetIfAbsent } from "@/lib/storage/kv";
import { zaakNummer, type Zaak, type ZaakBron } from "@/lib/zaken/model";

// ---------------------------------------------------------------------------
// Opslag van de zaken (lib/zaken/model.ts) in de KV:
//   "zaak:<id>:<eigenaar>"          → Zaak         de gebruiker achteraan (of "geen" bij een beller): zo vindt de inzage
//                                                  hem en gaat hij mee bij een verwijderverzoek (lib/privacy/user-kv.ts)
//   "zaak-nr:<nummer>"              → { id }       elk nummer wordt precies één keer uitgegeven
//   "zaak-teller"                   → { n }        alleen een hint waar het zoeken begint
//   "zaak-laatst:<bron>:<bronId>"   → { id }       de laatste zaak van een gesprek, geschil of telefoongesprek
// ---------------------------------------------------------------------------

const sleutel = (id: string, eigenaarId: string | null) => `zaak:${id}:${eigenaarId ?? "geen"}`;
const laatstSleutel = (bron: ZaakBron, bronId: string) => `zaak-laatst:${bron}:${bronId}`;
const TELLER = "zaak-teller";

export async function getZaak(id: string): Promise<Zaak | null> {
  if (!id || id.includes(":")) return null;
  return (await kvListValues<Zaak>(`zaak:${id}:`, 1))[0] ?? null;
}

export async function laatsteZaak(bron: ZaakBron, bronId: string): Promise<Zaak | null> {
  const ref = await kvGet<{ id: string }>(laatstSleutel(bron, bronId));
  return ref?.id ? getZaak(ref.id) : null;
}

/** Alle zaken, nieuwste eerst. */
export async function alleZaken(limit = 2000): Promise<Zaak[]> {
  const rijen = await kvListValues<Zaak>("zaak:", limit);
  return rijen.filter((z) => z && typeof z.nummer === "string").sort((a, b) => b.aangemaaktOp.localeCompare(a.aangemaaktOp));
}

/** Het volgende vrije nummer: vastgelegd met "alleen als hij er nog niet is", dus twee tegelijk krijgen nooit hetzelfde. */
async function neemNummer(id: string, nu: Date): Promise<string> {
  let n = ((await kvGet<{ n: number }>(TELLER))?.n ?? 0) + 1;
  for (let poging = 0; poging < 50; poging++, n++) {
    const nummer = zaakNummer(n, nu);
    if (await kvSetIfAbsent(`zaak-nr:${nummer}`, { id })) {
      await kvSet(TELLER, { n });
      return nummer;
    }
  }
  // vijftig bezette nummers op rij komt niet voor; dan een nummer dat zeker vrij is
  const nood = `ZF-${String(nu.getUTCFullYear()).slice(-2)}-${Date.now()}`;
  await kvSetIfAbsent(`zaak-nr:${nood}`, { id });
  return nood;
}

export interface NieuweZaak {
  bron: ZaakBron;
  bronId: string;
  eigenaarId: string | null;
  tenantId: string | null;
  onderwerp: string;
  status?: Zaak["status"];
  afzender?: string;
}

export async function maakZaak(invoer: NieuweZaak, nu: Date = new Date()): Promise<Zaak> {
  const id = randomUUID().slice(0, 16);
  const t = nu.toISOString();
  const zaak: Zaak = {
    id,
    nummer: await neemNummer(id, nu),
    bron: invoer.bron,
    bronId: invoer.bronId,
    status: invoer.status ?? "open",
    eigenaarId: invoer.eigenaarId,
    tenantId: invoer.tenantId,
    onderwerp: invoer.onderwerp,
    aangemaaktOp: t,
    bijgewerktOp: t,
    ...(invoer.afzender ? { afzender: invoer.afzender } : {}),
  };
  await kvSet(sleutel(id, zaak.eigenaarId), zaak);
  await kvSet(laatstSleutel(invoer.bron, invoer.bronId), { id });
  return zaak;
}

/** Werkt een zaak bij; velden met `undefined` in de patch verdwijnen (bijvoorbeeld opgelostOp bij heropenen). */
export async function werkZaakBij(id: string, patch: Partial<Omit<Zaak, "id" | "nummer" | "eigenaarId">>, nu: Date = new Date()): Promise<Zaak | null> {
  const oud = await getZaak(id);
  if (!oud) return null;
  const nieuw = { ...oud, ...patch, bijgewerktOp: nu.toISOString() } as Record<string, unknown>;
  for (const k of Object.keys(nieuw)) if (nieuw[k] === undefined) delete nieuw[k];
  await kvSet(sleutel(id, oud.eigenaarId), nieuw);
  return nieuw as unknown as Zaak;
}
