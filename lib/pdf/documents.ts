import { prisma } from "@/lib/prisma";
import { SimplePdf } from "@/lib/pdf/simple";
import { qrEncode } from "@/lib/qr/encode";
import { payUrl } from "@/lib/billing/pay-link";
import { btwOverzicht, btwTarief } from "@/lib/shop/modus";
import { zakelijkeRegels } from "@/lib/shop/zakelijk";
import type { UitzendContract } from "@/lib/agreements/uitzend-contract";
import { uitzendContractBlokken } from "@/lib/agreements/uitzend-tekst";
import { PLATFORM_NAAM } from "@/lib/platform/bedrijf";
import { overschrijvingRegels, overschrijvingVoor } from "@/lib/billing/overschrijving";
import { platformBankgegevens, stripeBetalenDicht } from "@/lib/billing/overschrijving-bron";
import { KOR_VERMELDING } from "@/lib/billing/self-billing";
import { PCT_BEDRIJF_LAATSTE_DAG, PCT_BEDRIJF_NA_TERMIJN, PCT_WERKER_NO_SHOW, PCT_WERKER_TE_LAAT, VOLLEDIG_BINNEN_UREN } from "@/lib/claims/policy";
import { betaaltermijnTekst } from "@/lib/billing/betaaltermijn";
import { btwUitPlaatshouder, kvkOpFactuur, partijRegels, straatMetNummer, werkerPartij, type FactuurPartij } from "@/lib/billing/factuur-partijen";
import { factuurTabel, locatieOpFactuur } from "@/lib/billing/factuur-tabel";
import { getFiscal } from "@/lib/fiscal/store";
import { platformPartij } from "@/lib/efactuur/instellingen";

const euro = (c: number) => `EUR ${(c / 100).toFixed(2).replace(".", ",")}`;
// Every date and time in these documents is Dutch time (the server runs in UTC).
const TZ = "Europe/Amsterdam";
const nlDate = (d: Date | string) => new Date(d).toLocaleDateString("nl-NL", { day: "2-digit", month: "long", year: "numeric", timeZone: TZ });

const VAT_LABEL: Record<string, string> = {
  STANDARD_RATE: "21% btw",
  REVERSE_CHARGE: "Btw verlegd",
  OUT_OF_SCOPE: "Buiten reikwijdte btw",
  ZERO_RATE: "0% btw",
};

const TYPE_LABEL: Record<string, string> = {
  SELF_BILL_FREELANCER: "Factuur gewerkte uren",
  PLATFORM_FEE: "Platformkosten",
  REVERSE_BILL_CLIENT: "Factuur opdrachtgever",
  CANCELLATION_PENALTY: "Annuleringsvergoeding",
  UITZEND_FEE: "Uitzendkracht — loon en opslag",
  DOMEIN: "Domeinnaam",
};

/** Build an A4 PDF for a single invoice. Returns null if not found. */
export async function invoicePdf(invoiceId: string): Promise<{ bytes: Buffer; filename: string } | null> {
  const inv = await prisma.invoice.findUnique({
    where: { id: invoiceId },
    include: {
      lines: true,
      issuerTenant: { select: { name: true } },
      recipientTenant: {
        select: { name: true, kvkNumber: true, vatNumber: true, country: true, companyRegistration: { select: { street: true, houseNumber: true, postalCode: true, city: true, country: true } } },
      },
      recipientFreelancer: { select: { user: { select: { fullName: true } } } },
      timesheet: { select: { scheduledStart: true, branch: { select: { name: true } }, assignment: { select: { shift: { select: { kostenplaats: true } } } } } },
      payment: { select: { status: true, settledAt: true, amountCents: true } },
    },
  });
  if (!inv) return null;

  // een werker met de KOR (lib/billing/self-billing.ts): vrijgesteld, niet "buiten reikwijdte"
  const kor = inv.vatTreatment === "OUT_OF_SCOPE" && inv.lines.some((l) => l.description.includes(KOR_VERMELDING));

  // Afzender en ontvanger met adres, KVK en btw-id (art. 35a Wet OB; dezelfde bron als de e-factuur, lib/efactuur/factuur.ts).
  // Platformfacturen: de gegevens van ZekerFlex uit de omgeving (Beheer → Te doen, "efactuur-platform").
  const rt = inv.recipientTenant;
  const aan: FactuurPartij = rt
    ? {
        naam: rt.name,
        straat: straatMetNummer(rt.companyRegistration?.street, rt.companyRegistration?.houseNumber),
        postcode: rt.companyRegistration?.postalCode ?? undefined,
        plaats: rt.companyRegistration?.city ?? undefined,
        land: rt.companyRegistration?.country ?? rt.country,
        kvk: rt.kvkNumber ?? undefined,
        btw: rt.vatNumber ?? undefined,
      }
    : { naam: inv.recipientFreelancer?.user.fullName ?? "Onbekend" };
  let van: FactuurPartij;
  if (inv.issuerFreelancerId) {
    const fp = await prisma.freelancerProfile.findUnique({
      where: { id: inv.issuerFreelancerId },
      select: {
        userId: true,
        kvkNumber: true,
        vatNumber: true,
        country: true,
        homePostalCode: true,
        user: { select: { fullName: true } },
        companyRegistration: { select: { street: true, houseNumber: true, postalCode: true, city: true, country: true, tradeName: true, legalName: true } },
      },
    });
    // de bedrijfsnaam die de werker zelf invulde (Zakelijke gegevens): de afzender van een zzp'er zonder Handelsregister-inschrijving
    const bedrijfsnaam = fp ? await getFiscal(fp.userId).then((f) => f.bedrijfsnaam ?? null).catch(() => null) : null;
    // werkerPartij: zonder echt KVK-nummer (een EU-btw-nummer) geen "KVK vat-PL…" maar het btw-nummer; met de KOR geen btw-id
    van = fp
      ? werkerPartij({
          kvkNumber: fp.kvkNumber,
          vatNumber: fp.vatNumber,
          country: fp.country,
          homePostalCode: fp.homePostalCode,
          fullName: fp.user.fullName,
          bedrijfsnaam,
          companyRegistration: fp.companyRegistration,
          zonderBtw: kor,
        })
      : { naam: "Onbekend" };
  } else {
    const p = platformPartij();
    van = { naam: inv.issuerTenant?.name ?? p.naam, straat: p.straat, postcode: p.postcode, plaats: p.plaats, kvk: p.kvk, btw: p.btw };
  }

  const pdf = new SimplePdf();
  pdf.heading("ZekerFlex", 20);
  pdf.line(TYPE_LABEL[inv.type] ?? inv.type, 11, { color: [0.05, 0.36, 0.29] });
  pdf.gap(8);
  pdf.rule();

  pdf.row("Factuurnummer", inv.number, { bold: true });
  pdf.row("Datum", nlDate(inv.issuedAt ?? inv.createdAt));
  // werkerfactuur binnen 30 dagen, platformfactuur binnen 14 (lib/billing/betaaltermijn.ts)
  if (inv.totalCents > 0 && (inv.status === "ISSUED" || inv.status === "PAID")) pdf.row("Betaaltermijn", betaaltermijnTekst(inv));
  pdf.row("Van", van.naam);
  for (const r of partijRegels(van)) pdf.row("", r, { size: 9.5 });
  pdf.row("Aan", aan.naam);
  for (const r of partijRegels(aan)) pdf.row("", r, { size: 9.5 });
  if (inv.timesheet) {
    pdf.row("Werkdag", nlDate(inv.timesheet.scheduledStart));
    pdf.row("Locatie", locatieOpFactuur(inv.timesheet.branch.name));
    // het ordernummer of de kostenplaats die het bedrijf bij de klus invulde, voor zijn eigen boekhouding
    const kostenplaats = inv.timesheet.assignment.shift.kostenplaats?.trim();
    if (kostenplaats) pdf.row("Ordernummer / kostenplaats", kostenplaats);
  }
  pdf.gap(6);
  pdf.rule();

  // een tabel zoals op een gewone urenfactuur: per regel week, datum, aantal, eenheid, tarief en totaal (lib/billing/factuur-tabel.ts)
  const kolommen = (r: { omschrijving: string; week: string; datum: string; aantal: string; eenheid: string; tarief: string; totaal: string }) => [
    { text: r.omschrijving, at: 0, width: 175 },
    { text: r.week, at: 205, align: "right" as const },
    { text: r.datum, at: 218 },
    { text: r.aantal, at: 300, align: "right" as const },
    { text: r.eenheid, at: 308 },
    { text: r.tarief, at: 405, align: "right" as const },
    { text: r.totaal, at: 483.28, align: "right" as const },
  ];
  pdf.cols(kolommen({ omschrijving: "Omschrijving", week: "Week", datum: "Datum", aantal: "Aantal", eenheid: "Eenheid", tarief: "Tarief", totaal: "Totaal" }), {
    bold: true,
    color: [0.05, 0.36, 0.29],
  });
  pdf.gap(2);
  for (const r of factuurTabel(inv.lines, inv.timesheet?.scheduledStart ?? null, euro)) pdf.cols(kolommen(r));
  pdf.gap(4);
  pdf.rule();

  pdf.row("Subtotaal", euro(inv.subtotalCents));
  pdf.row(kor ? "Btw (vrijgesteld, KOR)" : (VAT_LABEL[inv.vatTreatment] ?? "Btw"), euro(inv.vatCents));
  pdf.row("Totaal", euro(inv.totalCents), { bold: true, size: 12 });

  pdf.gap(14);
  if (inv.payment) {
    const paid = inv.payment.status === "SETTLED";
    pdf.line(
      paid
        ? `Betaald${inv.payment.settledAt ? ` op ${nlDate(inv.payment.settledAt)}` : ""} via SEPA.`
        : "Betaalstatus: in behandeling.",
      9.5,
      { color: paid ? [0.05, 0.45, 0.2] : [0.45, 0.35, 0.05] },
    );
  }

  // Open invoice someone owes us: a QR to pay it straight from a phone.
  // Betalen per overschrijving (lib/billing/overschrijving.ts): de rekening van ZekerFlex en het factuurnummer als kenmerk. De online
  // betaallink (iDEAL, kaart via Stripe) staat er alleen bij zolang Stripe echt betaalt.
  if (inv.status === "ISSUED" && inv.totalCents > 0 && (inv.recipientTenantId || inv.recipientFreelancerId)) {
    const stripeDicht = await stripeBetalenDicht();
    const bank = platformBankgegevens();
    const overschrijving = overschrijvingVoor({ iban: bank.iban, naam: bank.naam, factuurnummer: inv.number, totaalCents: inv.totalCents, status: inv.status, betaaltAanPlatform: !inv.issuerFreelancerId });
    if (!stripeDicht) {
      const link = payUrl(inv.id);
      pdf.gap(4);
      pdf.line("Direct betalen", 10.5, { bold: true });
      pdf.line("Scan de QR-code met je telefoon en betaal met iDEAL, Apple Pay, Google Pay of kaart.", 9);
      pdf.qr(qrEncode(link), 92);
      pdf.line(link, 7.5, { color: [0.4, 0.45, 0.42] });
    }
    if (overschrijving) {
      pdf.gap(4);
      pdf.line("Betalen via bankoverschrijving", 10.5, { bold: true });
      for (const regel of overschrijvingRegels(overschrijving)) pdf.line(regel, 9);
    } else if (stripeDicht && !inv.issuerFreelancerId) {
      pdf.gap(4);
      pdf.line("Betalen: neem contact op met ZekerFlex; online betalen is op dit moment niet mogelijk.", 9);
    }
  }
  pdf.gap(18);
  pdf.line(
    inv.issuerFreelancerId
      ? `Deze factuur is namens ${van.naam} opgemaakt door ZekerFlex, met volmacht van de opdrachtnemer.`
      : "Deze factuur is automatisch aangemaakt door ZekerFlex.",
    8.5,
    { color: [0.4, 0.45, 0.42] },
  );
  pdf.line("ZekerFlex — zeker van je werk.", 8.5, { color: [0.4, 0.45, 0.42] });

  return { bytes: pdf.toBuffer(), filename: `${inv.number}.pdf` };
}

interface ShopOrderLine {
  name: string;
  priceCents: number;
  qty: number;
}

/** Build an A4 receipt/invoice PDF for a paid /shop order. Returns null if not found or not yet paid. */
export async function shopOrderReceiptPdf(orderId: string): Promise<{ bytes: Buffer; filename: string } | null> {
  const order = await prisma.shopOrder.findUnique({ where: { id: orderId } });
  if (!order) return null;

  const lines = (order.itemsJson as unknown as ShopOrderLine[]) ?? [];

  const pdf = new SimplePdf();
  pdf.heading("ZekerFlex — Werk & PBM shop", 18);
  pdf.line(order.status === "RECEIVED" ? "Betaalde bestelling" : "Bestelling", 11, { color: [0.05, 0.36, 0.29] });
  pdf.gap(8);
  pdf.rule();

  pdf.row("Referentie", order.id, { bold: true });
  pdf.row("Datum", nlDate(order.createdAt));
  pdf.row("Naam", `${order.firstName} ${order.lastName}`);
  pdf.row("Adres", `${order.address}, ${order.postalCode} ${order.city}`);
  for (const r of zakelijkeRegels(order)) pdf.row(r.label, r.waarde);
  pdf.gap(6);
  pdf.rule();

  pdf.line("Artikel", 10, { bold: true });
  pdf.gap(2);
  for (const l of lines) {
    pdf.row(`${l.qty}x ${l.name}`, euro(l.priceCents * l.qty));
  }
  pdf.gap(4);
  pdf.rule();

  pdf.row("Subtotaal", euro(order.subtotalCents));
  pdf.row("Verzending", order.shippingCents === 0 ? "Gratis" : euro(order.shippingCents));
  pdf.row("Totaal", euro(order.totalCents), { bold: true, size: 12 });
  // de btw apart (boeken 9 %, de rest en de verzending 21 %), voor de boekhouding van een zakelijke klant
  const btw = btwOverzicht(lines.map((l) => ({ centenIncl: l.priceCents, tarief: btwTarief({ name: l.name }), aantal: l.qty })), order.shippingCents);
  pdf.row("Waarvan btw", euro(btw.btw));
  pdf.row("Totaal excl. btw", euro(btw.excl));

  pdf.gap(14);
  pdf.line(
    order.status === "RECEIVED" ? "Betaald via Stripe (iDEAL/kaart)." : "Betaalstatus: nog niet bevestigd.",
    9.5,
    { color: order.status === "RECEIVED" ? [0.05, 0.45, 0.2] : [0.45, 0.35, 0.05] },
  );
  pdf.gap(10);
  pdf.line("ZekerFlex — zeker van je werk.", 8.5, { color: [0.4, 0.45, 0.42] });

  return { bytes: pdf.toBuffer(), filename: `bestelling-${order.id}.pdf` };
}

const nlLong = (d: Date | string) =>
  new Date(d).toLocaleDateString("nl-NL", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: TZ });
const nlTime = (d: Date | string) => new Date(d).toLocaleTimeString("nl-NL", { hour: "2-digit", minute: "2-digit", timeZone: TZ });
const nlLongTime = (d: Date | string) => `${nlLong(d)} om ${nlTime(d)}`;
const ddmmyyyy = (d: Date | string) => new Date(d).toLocaleDateString("nl-NL", { timeZone: TZ });

const CANCEL_HOURS = 24;

/** "KVK 12345678, btw-id NL001234567B01" (alleen wat bekend is); leeg = geen van beide. */
function nummersVanPartij(kvk: string | null | undefined, btw: string | null | undefined): string {
  const schoonBtw = btw?.replace(/\s+/g, "").toUpperCase();
  return [kvk?.trim() ? `KVK ${kvk.trim()}` : null, schoonBtw ? `btw-id ${schoonBtw}` : null].filter(Boolean).join(", ");
}

/**
 * Build the full A4 modelovereenkomst PDF — the same legal structure as a
 * Belastingdienst-beoordeelde modelovereenkomst (opdracht / uitvoering /
 * vervanging / vergoeding / duur / belastingen / annulering / overig /
 * eigendommen / geheimhouding / rechtskeuze) filled with this engagement's data.
 */
export interface AgreementPdfData {
  reference: string;
  freelancerLegalName: string | null;
  freelancerKvkNumber: string | null;
  clientLegalName: string | null;
  clientKvkNumber: string | null;
  /** het btw-nummer van de werker en van het bedrijf, op het moment van afdrukken (staat niet in de opgeslagen overeenkomst) */
  freelancerBtw?: string | null | undefined;
  clientBtw?: string | null | undefined;
  templateKey: string;
  templateVersion: string;
  belastingdienstNr: string | null;
  hourlyRateCents: number | null;
  scopeDescription: string | null;
  freelancerSignedAt: Date | null;
  clientSignedAt: Date | null;
  shift: { title: string; startsAt: Date; breakMinutes: number } | null;
  tenant: { name: string } | null;
  branch: { addressLine: string; postalCode: string; city: string } | null;
}

/** The actual modelovereenkomst rendering — shared by a real (signed or
 * unsigned) agreement and by previewAgreementPdf()'s not-yet-existing one. */
function renderAgreementPdf(a: AgreementPdfData): Buffer {
  const contractor = a.freelancerLegalName || "Opdrachtnemer";
  const clientName = a.clientLegalName || a.tenant?.name || "Opdrachtgever";
  const clientCity = a.branch?.city || "Nederland";
  const opdrachtTitel = a.scopeDescription || a.shift?.title || "de klus";
  const uitvoerDatum = a.shift ? ddmmyyyy(a.shift.startsAt) + " " + nlTime(a.shift.startsAt) : "de overeengekomen datum";
  const rate = a.hourlyRateCents ? euro(a.hourlyRateCents) : "het overeengekomen tarief";
  const modelAssessmentNote = a.belastingdienstNr
    ? `Deze Overeenkomst is gebaseerd op de door de Belastingdienst beoordeelde modelovereenkomst met kenmerk ${a.belastingdienstNr};`
    : "Deze ZekerFlex-template is niet als door de Belastingdienst beoordeelde modelovereenkomst geregistreerd; de feitelijke werkwijze blijft bepalend voor de arbeidsrelatie.";
  const cancelDeadline = a.shift ? new Date(a.shift.startsAt.getTime() - CANCEL_HOURS * 3_600_000) : null;

  const pdf = new SimplePdf();
  pdf.heading("Overeenkomst tussen Opdrachtnemer en Opdrachtgever", 16);
  pdf.line(`Referentie ${a.reference}`, 9.5, { color: [0.05, 0.36, 0.29] });
  pdf.gap(6);

  // KVK en btw-nummer van beide partijen (30 dec 2026, eigenaar: "ik zie het btw-nummer niet terug op de modelovereenkomst")
  const nemerNummers = nummersVanPartij(kvkOpFactuur(a.freelancerKvkNumber), a.freelancerBtw ?? btwUitPlaatshouder(a.freelancerKvkNumber));
  const geverNummers = nummersVanPartij(a.clientKvkNumber ?? undefined, a.clientBtw);
  pdf.section("ONDERGETEKENDEN:");
  pdf.paragraph(
    `${contractor}, in dezen rechtsgeldig vertegenwoordigd${nemerNummers ? ` (${nemerNummers})` : ""}, hierna te noemen "Opdrachtnemer";`,
  );
  pdf.paragraph("En");
  pdf.paragraph(
    `${clientName} gevestigd en kantoorhoudende te ${clientCity}${geverNummers ? `, ${geverNummers}` : ""}, te dezen rechtsgeldig vertegenwoordigd, hierna te noemen "Opdrachtgever",`,
  );
  pdf.paragraph('Hierna gezamenlijk ook aangeduid als "Partijen".');

  pdf.section("IN AANMERKING NEMENDE DAT:");
  [
    `Opdrachtgever Opdrachtnemer in wil zetten voor de Opdracht getiteld ${opdrachtTitel};`,
    "Opdrachtnemer beschikt over de voor het verrichten van de Opdracht benodigde kennis en ervaring;",
    'Opdrachtgever wenst de opdracht aan Opdrachtnemer te verstrekken om buiten dienstverband voor hem werkzaamheden te verrichten onder de voorwaarden zoals overeengekomen in deze overeenkomst (hierna: "de Overeenkomst");',
    "Opdrachtnemer vrij is in het al dan niet sluiten van overeenkomsten van opdracht met andere opdrachtgevers;",
    "De Overeenkomst door Opdrachtgever en Opdrachtnemer wordt gekwalificeerd als een overeenkomst van opdracht in de zin van artikel 7:400 BW, waarbij Opdrachtnemer de werkzaamheden uitvoert in de zelfstandige uitoefening van zijn beroep/bedrijf en de bepalingen van Titel 7 van Boek 7 BW op de Overeenkomst van toepassing zijn behoudens indien en voor zover daarvan door Partijen in de Overeenkomst is afgeweken;",
    "Partijen ervoor kiezen om in voorkomende gevallen de fictieve dienstbetrekking van thuiswerkers of gelijkgestelden zoals bedoeld in de artikelen 2b en 2c Uitvoeringsbesluit Loonbelasting 1965 buiten toepassing te laten en daartoe deze Overeenkomst opstellen en ondertekenen voordat uitbetaling plaatsvindt;",
    modelAssessmentNote,
    "Opdrachtnemer zich ervan bewust is dat hij op grond van de Overeenkomst geen aanspraken kan maken op pensioen en/of andere oudedagsvoorzieningen en/of uitkeringen ter zake van arbeidsongeschiktheid jegens Opdrachtgever en daarvan, voor zover nodig, hierbij uitdrukkelijk afstand doet;",
    "Opdrachtgever en Opdrachtnemer verklaren hierbij dat de Gebruiksvoorwaarden van ZekerFlex en de daarin opgenomen definities van toepassing zijn op de Overeenkomst.",
  ].forEach((t, i) => pdf.item(`${i + 1}.`, t));

  pdf.section("Artikel 1 - Opdracht");
  pdf.item("1.", "De Opdracht is de klus zoals omschreven in de door Opdrachtgever geplaatste omschrijving op de Website van ZekerFlex. De Opdracht wordt aangegaan voor de duur van een klus die maximaal 24 uur duurt.");
  pdf.item("2.", "Opdrachtgever verklaart zich er uitdrukkelijk mee akkoord dat Opdrachtnemer ook ten behoeve van andere opdrachtgevers werkzaamheden verricht.");
  pdf.item("3.", "Opdrachtgever wenst gebruik te maken van de kennis en ervaring van Opdrachtnemer. Daartoe verleent Opdrachtgever aan Opdrachtnemer de Opdracht om in het kader van de uitoefening van zijn beroep en/of bedrijf de werkzaamheden door Opdrachtnemer te laten verrichten.");

  pdf.section("Artikel 2 - Uitvoering van de Opdracht");
  pdf.item("1.", `Opdrachtnemer accepteert de Opdracht "${opdrachtTitel}", uit te voeren op ${uitvoerDatum}, en aanvaardt daarmee de volle verantwoordelijkheid voor het op juiste wijze uitvoeren van de overeengekomen werkzaamheden.`);
  pdf.item("2.", "Opdrachtnemer deelt zijn werkzaamheden zelfstandig in. Wel vindt, voor zover dat voor de uitvoering van de Opdracht nodig is, afstemming met Opdrachtgever plaats in geval van samenwerking met anderen. Indien noodzakelijk voor de werkzaamheden richt Opdrachtnemer zich naar de arbeidstijden bij Opdrachtgever.");
  pdf.item("3.", "Opdrachtgever verstrekt Opdrachtnemer alle bevoegdheid en informatie benodigd voor een goede uitvoering van de opdracht.");
  pdf.item("4.", "Opdrachtnemer is bij het uitvoeren van de overeengekomen werkzaamheden geheel zelfstandig. Hij/zij verricht de overeengekomen werkzaamheden naar eigen inzicht en zonder toezicht of leiding van Opdrachtgever. Opdrachtgever kan wel aanwijzingen en instructies geven omtrent het beoogde resultaat van de Opdracht.");
  pdf.item("5.", "Opdrachtnemer zal voor een ieder geldende veiligheidsregels, veiligheidsvoorschriften en andere (huis-)regels respecteren, zowel op de locatie van Opdrachtgever zelf als op de locatie van derde(n) waar de Opdracht wordt uitgevoerd.");

  pdf.section("Artikel 3 - Vervanging");
  pdf.item("1.", "Indien Opdrachtnemer voorziet dat hij vanwege onvoorziene omstandigheden de verplichtingen in verband met de Opdracht niet, niet tijdig, niet naar behoren of niet geheel kan nakomen, dan dient Opdrachtnemer Opdrachtgever hiervan onmiddellijk op de hoogte te stellen.");
  pdf.item("2.", "Het staat Opdrachtnemer vrij zich bij de werkzaamheden te laten vervangen door een opdrachtnemer die actief is op het platform van ZekerFlex en hierop een profiel heeft, dit in overleg met en na goedkeuring van Opdrachtgever. De aangedragen vervanging dient minstens over dezelfde ervaring en vaardigheden te beschikken als de Opdrachtnemer zelf. Indien Partijen niet tot een akkoord komen over de vervanging of de vervanging wordt te laat aangedragen, dan staat het Opdrachtgever vrij de Opdracht kosteloos in te trekken en opnieuw op het platform te plaatsen.");
  pdf.item("3.", "Opdrachtnemer blijft verantwoordelijk voor de uitvoering van de Opdracht en de naleving van al hetgeen in de Overeenkomst wordt bepaald, en garandeert dat de ingeschakelde derde bekend is met de bepalingen in deze Overeenkomst.");

  pdf.section("Artikel 4 - Vergoeding");
  pdf.item("1.", "Opdrachtgever en Opdrachtnemer spreken na overleg een vergoeding af die verschuldigd is voor de uitvoering van de Opdracht. Opdrachtgever blijft onder alle omstandigheden verantwoordelijk voor nakoming van deze betalingsverplichting aan Opdrachtnemer.");
  pdf.item("2.", `Voor het verrichten van de werkzaamheden ontvangt Opdrachtnemer een vergoeding van ${rate} per uur, exclusief btw en andere heffingen die van overheidswege worden opgelegd.`);
  pdf.item("3.", "Opdrachtnemer ontvangt uitdrukkelijk geen vergoeding ter zake van uren waarin geen werkzaamheden ten behoeve van Opdrachtgever worden verricht, zoals tijdens ziekte en verlof. Bij arbeidsongeschiktheid bestaat geen aanspraak op enige betaling door Opdrachtgever.");

  pdf.section("Artikel 5 - Duur en beeindiging");
  pdf.item("1.", "De Overeenkomst wordt aangegaan voor de duur van de Opdracht en eindigt van rechtswege wanneer de Opdracht is uitgevoerd.");
  pdf.item("2.", "Partijen hebben het recht de Overeenkomst met onmiddellijke ingang te beeindigen zonder ingebrekestelling indien een Partij surseance van betaling aanvraagt of failliet wordt verklaard, in een blijvende toestand van betalingsonmacht verkeert of wordt ontbonden, dan wel bij onvoorziene omstandigheden of een onrechtmatige daad waardoor instandhouding van de Overeenkomst niet langer verlangd kan worden.");
  pdf.item("3.", "De Overeenkomst eindigt met onmiddellijke ingang bij overlijden van Opdrachtnemer.");
  pdf.item("4.", "ZekerFlex faciliteert een marktplaats waar Opdrachtgevers Opdrachten plaatsen en Opdrachtnemers hierop reageren en over de voorwaarden onderhandelen. ZekerFlex is geen partij bij de Overeenkomst en niet betrokken bij de keuze van Opdrachtgever voor Opdrachtnemer of de uitvoering van de Opdracht.");

  pdf.section("Artikel 6 - Belastingen en sociale premies");
  pdf.item("1.", "Opdrachtnemer vrijwaart Opdrachtgever van eventuele naheffingen voor loonbelasting en premie volksverzekeringen. Deze vrijwaring vervalt indien naheffingen (mede) door een handelen of nalaten van Opdrachtgever aan Opdrachtgever zelf te wijten zijn.");
  pdf.item("2.", "Opdrachtnemer draagt zelf zorg voor de afdracht van de over het honorarium verschuldigde belastingen en premies van welke aard dan ook in verband met deze Overeenkomst.");

  pdf.section("Artikel 7 - Annulering");
  pdf.item("1.", "Opdrachtgever bepaalt bij het plaatsen van de Opdracht tot welk moment de Opdracht kosteloos mag worden geannuleerd door Opdrachtnemer. Opdrachtnemer gaat hiermee akkoord bij het accepteren van de Opdracht.");
  pdf.item("2.", cancelDeadline
    ? `Voor deze Opdracht geldt een annuleringstermijn van ${CANCEL_HOURS} uur: Partijen kunnen de Opdracht uiterlijk tot ${nlLongTime(cancelDeadline)} kosteloos annuleren.`
    : `Voor deze Opdracht geldt een annuleringstermijn van ${CANCEL_HOURS} uur voor aanvang van de Opdracht.`);
  // De vergoedingen bij afzeggen en no-shows (eigenaar 27 dec 2026): de percentages staan op één plek, lib/claims/policy.ts.
  pdf.item("3.", `Indien Opdrachtgever de Opdracht annuleert nadat Opdrachtnemer is uitgekozen en na verloop van de geldende annuleringstermijn, heeft Opdrachtnemer recht op ${PCT_BEDRIJF_NA_TERMIJN}% van de totale uren minus pauze, zoals vastgesteld op het platform van ZekerFlex. Annuleert Opdrachtgever binnen ${VOLLEDIG_BINNEN_UREN} uur voor aanvang, dan heeft Opdrachtnemer recht op ${PCT_BEDRIJF_LAATSTE_DAG}% van die uren. Deze vergoeding wordt via het platform van ZekerFlex aan Opdrachtgever in rekening gebracht.`);
  pdf.item("4.", `Indien Opdrachtnemer de Overeenkomst na het verloop van de annuleringstermijn wenst te annuleren, is deze gehouden vervanging te regelen volgens artikel 3. Wordt geen vervanging verzorgd, dan meldt Opdrachtgever dit officieel en wordt dit op het profiel van Opdrachtnemer weergegeven als een no-show. Opdrachtgever kan in dat geval een vergoeding van ${PCT_WERKER_TE_LAAT}% van de totale uren minus pauze claimen.`);
  pdf.item("5.", "Indien Opdrachtgever de klus beeindigt voordat het overeengekomen aantal uren is gewerkt, heeft Opdrachtnemer recht op 100% betaling van de overeengekomen uren.");
  pdf.item("6.", `Indien Opdrachtnemer niet is komen opdagen, zich niet kan of wil identificeren, of niet blijkt te beschikken over de op de Website aangegeven vereisten, staat het Opdrachtgever vrij om overeengekomen klussen te annuleren en/of te beeindigen zonder dat recht op een annuleringsvergoeding ontstaat. Komt Opdrachtnemer niet opdagen zonder zich vooraf af te melden, dan kan Opdrachtgever bovendien een vergoeding van ${PCT_WERKER_NO_SHOW}% van de totale uren minus pauze claimen.`);

  pdf.section("Artikel 8 - Overige bepalingen");
  pdf.item("1.", "Eventuele algemene voorwaarden van Opdrachtgever en Opdrachtnemer zijn niet van toepassing en worden uitdrukkelijk van de hand gewezen, tenzij expliciet als aanvullende voorwaarden overeengekomen.");
  pdf.item("2.", "Opdrachtnemer (of diens vervanger) dient zich te allen tijde te kunnen legitimeren tegenover Opdrachtgever met een geldig legitimatiebewijs en beschikt indien nodig over een vergunning om arbeid te verrichten in Nederland.");
  pdf.item("3.", "Wijzigingen van en/of aanvullingen op de Overeenkomst kunnen uitsluitend schriftelijk door Partijen worden overeengekomen.");
  pdf.item("4.", "Indien enige bepaling nietig is of vernietigd wordt, blijven de overige bepalingen van kracht en treden Partijen in overleg over een vervangende bepaling die zoveel mogelijk het doel en de strekking van de nietige bepaling benadert.");

  pdf.section("Artikel 9 - Eigendommen");
  pdf.item("1.", "Alle bedrijfseigendommen die Opdrachtnemer gedurende deze Overeenkomst onder zich krijgt, blijven eigendom van Opdrachtgever. Opdrachtnemer retourneert alle eigendommen uiterlijk 2 dagen na de dag waarop de Overeenkomst van rechtswege eindigt.");

  pdf.section("Artikel 10 - Geheimhouding");
  pdf.item("1.", "Behoudens schriftelijke toestemming van Opdrachtgever zal Opdrachtnemer geen informatie over (a) de (onderneming van de) Opdrachtgever en (b) deze Overeenkomst aan derden openbaren, tenzij een wettelijke of gerechtelijke verplichting daartoe bestaat.");

  pdf.section("Artikel 11 - Rechtskeuze en bevoegde rechter");
  pdf.item("1.", "Op de Overeenkomst is Nederlands recht van toepassing.");
  pdf.item("2.", "Alle geschillen die tussen Partijen uit de Overeenkomst voortvloeien, worden voorgelegd aan de bevoegde rechter.");

  pdf.section("Ondertekening");
  pdf.paragraph(
    a.freelancerSignedAt
      ? `Opdrachtnemer, ${contractor}, heeft deze Overeenkomst elektronisch aanvaard door op ${nlLongTime(a.freelancerSignedAt)} via het platform van ZekerFlex op de Opdracht te reageren en akkoord te gaan met deze modelovereenkomst.`
      : `Opdrachtnemer, ${contractor}, heeft deze Overeenkomst nog niet aanvaard.`,
  );
  pdf.paragraph(
    a.clientSignedAt
      ? `Opdrachtgever, ${clientName}, heeft deze Overeenkomst elektronisch aanvaard door op ${nlLongTime(a.clientSignedAt)} via het platform van ZekerFlex Opdrachtnemer voor deze Opdracht te selecteren.`
      : `Opdrachtgever, ${clientName}, heeft deze Overeenkomst nog niet aanvaard.`,
  );
  pdf.gap(4);
  pdf.paragraph(
    "Partijen hebben deze Overeenkomst langs elektronische weg gesloten. De hierboven vermelde tijdstippen gelden als moment van ondertekening; een handgeschreven handtekening is niet vereist.",
    9,
    { color: [0.4, 0.45, 0.42] },
  );
  pdf.gap(10);
  pdf.line("ZekerFlex bewaakt doorlopend de Wet DBA-signalen voor deze samenwerking.", 8.5, {
    color: [0.4, 0.45, 0.42],
  });

  return pdf.toBuffer();
}

/** Build an A4 PDF for a real, provisioned model agreement. Returns null if not found. */
export async function agreementPdf(agreementId: string): Promise<{ bytes: Buffer; filename: string } | null> {
  const a = await prisma.modelAgreement.findUnique({
    where: { id: agreementId },
    include: {
      shift: { select: { title: true, startsAt: true, breakMinutes: true } },
      tenant: { select: { name: true, vatNumber: true } },
      branch: { select: { addressLine: true, postalCode: true, city: true } },
      freelancer: { select: { vatNumber: true } },
    },
  });
  if (!a) return null;
  return {
    bytes: renderAgreementPdf({ ...a, freelancerBtw: a.freelancer.vatNumber, clientBtw: a.tenant.vatNumber }),
    filename: `${a.reference}.pdf`,
  };
}

// Mirrors the VRIJE_VERVANGING entry in lib/agreements/model-agreement.ts's
// TEMPLATES map — that map isn't exported, and a preview always uses the
// default type since no agreement (with a possibly different type) exists
// yet to read it from.
const PREVIEW_TEMPLATE = { key: "zekerflex/vrije-vervanging", version: "2024.1", belastingdienstNr: null as string | null };

/**
 * Preview of the modelovereenkomst a freelancer would be asked to accept —
 * before one is actually provisioned (that only happens once they're
 * selected for the shift, see ensureModelAgreement()). Neither party has
 * signed anything yet, which the "Ondertekening" section states plainly.
 */
export async function previewAgreementPdf(
  shiftId: string,
  freelancerUserId: string,
): Promise<{ bytes: Buffer; filename: string } | null> {
  const shift = await prisma.shift.findUnique({
    where: { id: shiftId },
    select: {
      title: true,
      startsAt: true,
      breakMinutes: true,
      hourlyRateCents: true,
      branch: {
        select: {
          addressLine: true,
          postalCode: true,
          city: true,
          tenant: {
            select: { name: true, kvkNumber: true, vatNumber: true, companyRegistration: { select: { legalName: true } } },
          },
        },
      },
    },
  });
  if (!shift) return null;

  const profile = await prisma.freelancerProfile.findFirst({
    where: { userId: freelancerUserId },
    select: { kvkNumber: true, vatNumber: true, user: { select: { fullName: true } }, companyRegistration: { select: { legalName: true } } },
  });
  if (!profile) return null;

  const data: AgreementPdfData = {
    reference: "CONCEPT",
    freelancerLegalName: profile.companyRegistration?.legalName ?? profile.user.fullName,
    freelancerKvkNumber: profile.kvkNumber,
    freelancerBtw: profile.vatNumber,
    clientLegalName: shift.branch.tenant.companyRegistration?.legalName ?? shift.branch.tenant.name,
    clientKvkNumber: shift.branch.tenant.kvkNumber,
    clientBtw: shift.branch.tenant.vatNumber,
    templateKey: PREVIEW_TEMPLATE.key,
    templateVersion: PREVIEW_TEMPLATE.version,
    belastingdienstNr: PREVIEW_TEMPLATE.belastingdienstNr,
    hourlyRateCents: shift.hourlyRateCents,
    scopeDescription: shift.title,
    freelancerSignedAt: null,
    clientSignedAt: null,
    shift: { title: shift.title, startsAt: shift.startsAt, breakMinutes: shift.breakMinutes },
    tenant: { name: shift.branch.tenant.name },
    branch: { addressLine: shift.branch.addressLine, postalCode: shift.branch.postalCode, city: shift.branch.city },
  };
  return { bytes: renderAgreementPdf(data), filename: "modelovereenkomst-concept.pdf" };
}

/**
 * Uitzendovereenkomst (fase-systeem, ABU-cao) tussen ZekerFlex als formeel
 * werkgever en de uitzendkracht. Elektronisch ondertekend bij het aanmaken.
 */
export function uitzendContractPdf(c: UitzendContract, opties: { voorbeeld?: boolean } = {}): { bytes: Buffer; filename: string } {
  const pdf = new SimplePdf();
  pdf.heading(opties.voorbeeld ? "Uitzendovereenkomst (voorbeeld)" : "Uitzendovereenkomst", 16);
  pdf.line(`Referentie ${c.reference}`, 9.5, { color: [0.05, 0.36, 0.29] });
  pdf.gap(6);

  // De tekst staat op één plek (lib/agreements/uitzend-tekst.ts): dezelfde blokken zijn op het scherm te lezen.
  for (const b of uitzendContractBlokken(c, opties)) {
    if (b.soort === "kop") pdf.section(b.tekst);
    else if (b.soort === "alinea") pdf.paragraph(b.tekst);
    else if (b.soort === "punt") pdf.item(b.nr, b.tekst);
    else if (b.soort === "ruimte") pdf.gap(4);
    else pdf.paragraph(b.tekst, 9, { color: [0.4, 0.45, 0.42] });
  }

  const safe = c.reference.replace(/[^a-z0-9-]+/gi, "-");
  return { bytes: pdf.toBuffer(), filename: opties.voorbeeld ? "uitzendovereenkomst-voorbeeld.pdf" : `${safe}.pdf` };
}

/**
 * A blank ZekerFlex modelovereenkomst addressed to one person — used by
 * admins from the gebruikersdetail ("Maak overeenkomst") when there is no
 * specific dienst/opdracht yet to hang a real ModelAgreement record on.
 * Not signed, not stored — a ready document for the admin to send onward.
 */
export function blankAgreementPdf(personName: string): { bytes: Buffer; filename: string } {
  const pdf = new SimplePdf();
  pdf.heading("Modelovereenkomst", 20);
  pdf.line(`Opgesteld voor ${personName}`, 11, { color: [0.05, 0.36, 0.29] });
  pdf.gap(8);
  pdf.rule();

  pdf.row("Opdrachtnemer", personName);
  pdf.row("Platform", PLATFORM_NAAM);
  pdf.row("Opgesteld op", nlDate(new Date()));
  pdf.row("Status", "concept — nog niet gekoppeld aan een opdracht");
  pdf.gap(10);
  pdf.rule();

  pdf.line(
    "Dit ZekerFlex-sjabloon is niet als modelovereenkomst door de Belastingdienst beoordeeld. De feitelijke werkwijze blijft bepalend voor de arbeidsrelatie.",
    9.5,
  );
  pdf.line(
    "Werken volgens deze overeenkomst betekent: vrije vervanging is toegestaan, geen gezagsverhouding,",
    9.5,
  );
  pdf.line("en de opdrachtnemer werkt voor eigen rekening en risico.", 9.5);
  pdf.gap(10);
  pdf.line(
    "Zodra deze opdrachtnemer een dienst accepteert, genereert ZekerFlex automatisch de definitieve,",
    9.5,
  );
  pdf.line("aan die opdracht gekoppelde overeenkomst — inclusief tarief, opdrachtgever en handtekeningen.", 9.5);
  pdf.gap(14);
  pdf.line("ZekerFlex bewaakt doorlopend de Wet DBA-signalen voor elke samenwerking.", 8.5, {
    color: [0.4, 0.45, 0.42],
  });

  const safeName = personName.replace(/[^a-z0-9]+/gi, "-").replace(/^-+|-+$/g, "").toLowerCase();
  return { bytes: pdf.toBuffer(), filename: `modelovereenkomst-${safeName || "concept"}.pdf` };
}
