import { prisma } from "@/lib/prisma";
import { AANVRAAG_BRONNEN } from "@/lib/admin/verkoop-wacht";

// ---------------------------------------------------------------------------
// De aanvragen van bedrijven zelf, voor het blok bovenaan Beheer → Sales (30 dec 2026).
//
// Eigenaar: "waar is het bericht voor bedrijven aanvraag met zijn nummer". De push zegt "het nummer staat in Beheer → Sales",
// maar die lijst toont 200 leads, gesorteerd op status: de honderden NEW-leads van de zoekmotor (OpenStreetMap) kwamen eerst,
// en de enige echte aanvraag (Gymmeester, status SENT) stond er nooit tussen. Daarom een eigen, korte lijst die los van die
// grens altijd bovenaan staat, met naam, nummer en wat ze vroegen.
// ---------------------------------------------------------------------------

const DAG = 86_400_000;

/** Zo ver terug tonen we aanvragen bovenaan; oudere blijven gewoon in de lijst met alle leads staan. */
export const AANVRAGEN_TONEN_DAGEN = 90;

export interface Bedrijfsaanvraag {
  id: string;
  bedrijf: string;
  naam: string | null;
  telefoon: string | null;
  email: string | null;
  plaats: string | null;
  status: string;
  notities: string | null;
  binnen: Date;
}

/** Wat de eigenaar bij elke status ziet; NEW = nog niemand heeft gereageerd. */
const STATUS_TEKST: Record<string, string> = {
  NEW: "Nog niet beantwoord",
  ENRICHED: "Nog niet beantwoord",
  DRAFTED: "Concept klaar, nog niet verstuurd",
  APPROVED: "Concept klaar, nog niet verstuurd",
  SENT: "Gemaild, nog geen antwoord",
  REPLIED: "Heeft geantwoord",
  WON: "Klant geworden",
  LOST: "Afgehaakt",
  DISQUALIFIED: "Geen klant voor ons",
  QUEUED: "In de wachtrij",
  BOUNCED: "Mail kwam niet aan",
  UNSUBSCRIBED: "Wil geen mail",
};

export function statusTekst(status: string): string {
  return Object.hasOwn(STATUS_TEKST, status) ? (STATUS_TEKST[status] ?? status) : status;
}

/** Nog niets gedaan: dan kleurt het blok amber (wacht op jou). */
export function wachtOpAntwoord(status: string): boolean {
  return status === "NEW" || status === "ENRICHED";
}

/** Een nummer om op te tikken: alleen cijfers en een plus vooraan. Leeg = geen bruikbaar nummer. */
export function belLink(telefoon: string | null | undefined): string | null {
  const ruw = (telefoon ?? "").trim();
  const cijfers = ruw.replace(/\D/g, "");
  return cijfers.length >= 6 ? `tel:${ruw.startsWith("+") ? "+" : ""}${cijfers}` : null;
}

/** De aanvragen van de laatste dagen, nieuwste eerst. null = kon niet kijken (dan toont de pagina een melding, geen lege lijst). */
export async function bedrijfsaanvragenLijst(now = Date.now(), dagen = AANVRAGEN_TONEN_DAGEN): Promise<Bedrijfsaanvraag[] | null> {
  try {
    const rows = await prisma.salesLead.findMany({
      where: { source: { in: [...AANVRAAG_BRONNEN] }, createdAt: { gte: new Date(now - dagen * DAG) } },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: {
        id: true,
        companyName: true,
        contactName: true,
        contactPhone: true,
        contactEmail: true,
        city: true,
        status: true,
        notes: true,
        createdAt: true,
      },
    });
    return rows.map((r) => ({
      id: r.id,
      bedrijf: r.companyName,
      naam: r.contactName,
      telefoon: r.contactPhone,
      email: r.contactEmail,
      plaats: r.city,
      status: r.status,
      notities: r.notes,
      binnen: r.createdAt,
    }));
  } catch {
    return null;
  }
}
