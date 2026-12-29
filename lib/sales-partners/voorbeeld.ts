import { berekenBedrijf, partnerKpi, type Dienst, type PartnerBedrijf } from "@/lib/sales-partners/model";
import type { ZaakVoorPartner } from "@/lib/zaken/model";

// ---------------------------------------------------------------------------
// Verzonnen gegevens voor de kijkstand van /partner (29 dec 2026): zo ziet de beheerder het dashboard als er leads zijn.
// Niets hiervan staat in de database. De bedragen komen uit dezelfde rekenregels als bij echte verkopers (model C).
// Puur bestand.
// ---------------------------------------------------------------------------

const DAG = 24 * 60 * 60 * 1000;

export function voorbeeldOverzicht(nu: Date) {
  const dagenGeleden = (n: number) => new Date(nu.getTime() - n * DAG).toISOString();

  const bedrijf = (nr: number, naam: string, sinds: number, extra: Partial<PartnerBedrijf> = {}): PartnerBedrijf => ({
    id: `voorbeeld-${nr}`,
    bedrijfsnaam: `Voorbeeld ${naam}`,
    kvk: "00000000",
    contactnaam: `Contactpersoon ${nr}`,
    email: `bedrijf${nr}@voorbeeld.test`,
    telefoon: "+31 6 00000000",
    model: "C",
    aangemaaktOp: dagenGeleden(sinds),
    uitgenodigdOp: null,
    tenantId: null,
    tenantNaam: null,
    gekoppeldOp: null,
    afgewezenOp: null,
    afwijsReden: null,
    ...extra,
  });
  const account = (nr: number, sinds: number): Partial<PartnerBedrijf> => ({
    uitgenodigdOp: dagenGeleden(sinds),
    tenantId: `voorbeeld-bedrijf-${nr}`,
    gekoppeldOp: dagenGeleden(sinds - 1),
  });

  const bedrijven: PartnerBedrijf[] = [
    bedrijf(1, "Bakkerij De Proefkorst", 45, account(1, 44)),
    bedrijf(2, "Magazijn Testhoek", 20, account(2, 19)),
    bedrijf(3, "Café Het Verzinsel", 9, account(3, 8)),
    bedrijf(4, "Hoveniers Nergenshuizen", 5, { uitgenodigdOp: dagenGeleden(4) }),
    bedrijf(5, "Catering Fantasia", 2, { kvk: null }),
    bedrijf(6, "Winkel Zomaar", 30, { afgewezenOp: dagenGeleden(28), afwijsReden: "Dit bedrijf was al klant (voorbeeld)." }),
  ];
  const dienst = (nr: number, geleden: number, uren: number): Dienst => ({
    tenantId: `voorbeeld-bedrijf-${nr}`,
    start: dagenGeleden(geleden),
    minuten: uren * 60,
    betaald: false,
    gratis: false,
  });
  const diensten: Dienst[] = [dienst(1, 30, 6), dienst(1, 23, 6), dienst(2, 6, 5)];

  const rijen = bedrijven.map((b) => ({ partnerId: "voorbeeld", bedrijf: b, uitkomst: berekenBedrijf(b, diensten) }));
  const zaken: ZaakVoorPartner[] = [
    { nummer: "VOORBEELD-1", bron: "chat", status: "opgelost", aangemaaktOp: dagenGeleden(21), opgelostOp: dagenGeleden(20), tenantId: "voorbeeld-bedrijf-1" },
    { nummer: "VOORBEELD-2", bron: "telefoon", status: "open", aangemaaktOp: dagenGeleden(3), opgelostOp: null, tenantId: "voorbeeld-bedrijf-2" },
  ];
  return { rijen, kpi: partnerKpi(rijen.map((r) => r.uitkomst)), zaken };
}
