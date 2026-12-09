import Link from "next/link";
import { getPrincipal, hasRole } from "@/lib/auth";
import { featureEnabled } from "@/lib/flags";
import { amsterdamDayKey } from "@/lib/time/amsterdam";
import { Empty, KpiStrip, Notice, PageHead, Panel, Pill } from "@/components/admin/kit";
import { AanbrengKnop } from "@/components/admin/AanbrengKnop";
import { AANBRENGBONUS_CENTEN, AANBRENGBONUS_VLAG, DREMPEL_MINUTEN, REDEN_NL, UITBETAAL_DAGEN, bedragTekst, uiterlijkUitbetalen, type AanbrengStatus } from "@/lib/rewards/aanbrengbonus";
import { alleAanbrengingen, type BeheerAanbreng } from "@/lib/rewards/aanbrengbonus-server";

export const dynamic = "force-dynamic";

// Beheer → Klantenservice → Aanbrengbonus (10 dec 2026, besluit eigenaar; lib/rewards/aanbrengbonus.ts): welke werker welk
// bedrijf aanbracht, de goedgekeurde uren, wat verdiend en wat uitbetaald is. ZekerFlex maakt niets vanzelf over: de beheerder
// maakt het bedrag zelf over naar het rekeningnummer van de werker (zijn pagina bij Gebruikers) en markeert het daarna hier als
// uitbetaald; datum en wie staan in het record en in het auditspoor.

const VOLGORDE: Record<AanbrengStatus, number> = { verdiend: 0, beoordelen: 1, aangemeld: 2, uitbetaald: 3, afgewezen: 4 };
const STAND: Record<AanbrengStatus, { tekst: string; toon: "ok" | "warn" | "crit" | "plan" | "money" | "neutral" }> = {
  aangemeld: { tekst: "Loopt", toon: "neutral" },
  beoordelen: { tekst: "Beoordelen", toon: "warn" },
  verdiend: { tekst: "Te betalen", toon: "money" },
  uitbetaald: { tekst: "Uitbetaald", toon: "ok" },
  afgewezen: { tekst: "Telt niet", toon: "crit" },
};

const dag = (iso: string | undefined) => (iso ? amsterdamDayKey(iso).split("-").reverse().join("-") : "—");
const uren = (minuten: number) => `${Math.min(DREMPEL_MINUTEN / 60, Math.floor(minuten / 60))} van ${DREMPEL_MINUTEN / 60}`;

function Actie({ r }: { r: BeheerAanbreng }) {
  if (r.status === "verdiend") {
    return <AanbrengKnop tenantId={r.tenantId} actie="uitbetaald" bevestig={`Heb je ${bedragTekst(r.centen ?? AANBRENGBONUS_CENTEN)} overgemaakt aan ${r.werkerNaam}?`} />;
  }
  if (r.status === "beoordelen") {
    return (
      <div className="flex flex-wrap justify-end gap-2">
        <AanbrengKnop tenantId={r.tenantId} actie="goedkeuren" bevestig={`De bonus voor ${r.bedrijf} toch toekennen aan ${r.werkerNaam}?`} />
        <AanbrengKnop tenantId={r.tenantId} actie="afwijzen" bevestig={`De bonus voor ${r.bedrijf} afwijzen?`} />
      </div>
    );
  }
  if (r.status === "aangemeld") return <AanbrengKnop tenantId={r.tenantId} actie="afwijzen" bevestig={`Deze aanbreng (${r.bedrijf}) laten vervallen?`} />;
  if (r.status === "uitbetaald") {
    return (
      <span className="text-xs" style={{ color: "var(--a-mute)" }}>
        {dag(r.uitbetaaldOp)} door {r.uitbetaaldDoorNaam ?? "beheer"}
      </span>
    );
  }
  return null;
}

export default async function AanbrengbonusBeheerPage() {
  const principal = await getPrincipal();
  if (!principal || !hasRole(principal, "PLATFORM_ADMIN")) return <PageHead title="Geen toegang" subtitle="De aanbrengbonus is alleen voor platformbeheerders." />;
  const [aan, lijst] = await Promise.all([featureEnabled(AANBRENGBONUS_VLAG), alleAanbrengingen().catch(() => null)]);
  const rijen = [...(lijst ?? [])].sort((a, b) => VOLGORDE[a.status] - VOLGORDE[b.status]);
  const tel = (s: AanbrengStatus) => rijen.filter((r) => r.status === s);
  const teBetalen = tel("verdiend");
  const nu = Date.now();
  const telaat = teBetalen.filter((r) => r.verdiendOp && new Date(uiterlijkUitbetalen(r.verdiendOp)).getTime() < nu);

  return (
    <div className="space-y-4">
      <PageHead
        title="Aanbrengbonus"
        subtitle={`${bedragTekst(AANBRENGBONUS_CENTEN)} voor een werker die een nieuw bedrijf aanbrengt, zodra dat bedrijf ${DREMPEL_MINUTEN / 60} goedgekeurde uren heeft. Uitbetalen binnen ${UITBETAAL_DAGEN} dagen, met de hand.`}
        meta={<Pill tone={aan ? "ok" : "neutral"}>{aan ? "Regeling staat aan" : "Regeling staat uit"}</Pill>}
        actions={
          <Link href="/admin/systeem#functies" className="a-button text-xs">
            Aan of uit: Functies aan en uit
          </Link>
        }
      />
      <Notice tone="warn">
        Een aanbrengbonus is een betaling aan iemand die niet bij ZekerFlex in dienst is. Vraag je boekhouder hoe je hem boekt en of je hem moet opgeven bij de Belastingdienst (opgaaf uitbetaalde bedragen aan derden). Maak het bedrag over naar het rekeningnummer op de pagina van de werker en markeer het daarna hier als uitbetaald.
      </Notice>
      {telaat.length > 0 && (
        <Notice tone="crit" role="alert">
          {telaat.length === 1 ? "Eén bonus staat" : `${telaat.length} bonussen staan`} langer dan {UITBETAAL_DAGEN} dagen open. De voorwaarden beloven uitbetaling binnen {UITBETAAL_DAGEN} dagen.
        </Notice>
      )}
      <KpiStrip
        items={[
          { label: "Aangebracht", value: rijen.length },
          { label: "Lopen nog", value: tel("aangemeld").length },
          { label: "Te beoordelen", value: tel("beoordelen").length, tone: tel("beoordelen").length ? "warn" : "neutral" },
          { label: "Te betalen", value: teBetalen.length, hint: bedragTekst(teBetalen.reduce((s, r) => s + (r.centen ?? AANBRENGBONUS_CENTEN), 0)), tone: teBetalen.length ? "plan" : "neutral" },
          { label: "Uitbetaald", value: tel("uitbetaald").length },
        ]}
      />

      <Panel title="Aangebrachte bedrijven" subtitle="Te betalen eerst. Alleen de goedgekeurde uren van andere werkers tellen; testklussen en de eigen uren van de aanbrenger niet." flush>
        {lijst === null ? (
          <div className="p-4">
            <Notice tone="warn">De lijst kon nu niet worden geladen. Probeer het straks opnieuw.</Notice>
          </div>
        ) : rijen.length === 0 ? (
          <Empty title="Nog geen aangebrachte bedrijven" body="Zodra een bedrijf zich aanmeldt via de link van een werker, staat het hier." />
        ) : (
          <div className="relative overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-[0.8125rem]">
              <thead style={{ color: "var(--a-mute)" }}>
                <tr>
                  <th className="px-4 py-2 font-medium">Bedrijf</th>
                  <th className="px-4 py-2 font-medium">Werker</th>
                  <th className="px-4 py-2 font-medium">Aangemeld</th>
                  <th className="px-4 py-2 text-right font-medium">Uren</th>
                  <th className="px-4 py-2 font-medium">Stand</th>
                  <th className="px-4 py-2 font-medium">Verdiend</th>
                  <th className="px-4 py-2 text-right font-medium">Handeling</th>
                </tr>
              </thead>
              <tbody>
                {rijen.map((r) => (
                  <tr key={r.tenantId} className="align-top" style={{ borderTop: "1px solid var(--a-border)" }}>
                    <td className="px-4 py-2.5 font-medium" style={{ color: "var(--a-text)" }}>
                      {r.bedrijf || r.tenantId}
                    </td>
                    <td className="px-4 py-2.5">
                      <Link href={`/admin/gebruikers/${r.userId}`} className="underline" style={{ color: "var(--a-text)" }}>
                        {r.werkerNaam}
                      </Link>
                    </td>
                    <td className="num px-4 py-2.5">{dag(r.aangemeldOp)}</td>
                    <td className="num px-4 py-2.5 text-right">{uren(r.minuten)}</td>
                    <td className="px-4 py-2.5">
                      <Pill tone={STAND[r.status].toon}>{STAND[r.status].tekst}</Pill>
                      {r.redenen.length > 0 && (
                        <ul className="mt-1 list-disc pl-4 text-xs" style={{ color: "var(--a-mute)" }}>
                          {r.redenen.map((reden) => (
                            <li key={reden}>{REDEN_NL[reden]}</li>
                          ))}
                        </ul>
                      )}
                    </td>
                    <td className="num px-4 py-2.5">
                      {r.verdiendOp ? (
                        <>
                          {dag(r.verdiendOp)}
                          {r.status === "verdiend" && (
                            <span className="block text-xs" style={{ color: "var(--a-mute)" }}>
                              uiterlijk {dag(uiterlijkUitbetalen(r.verdiendOp))}
                            </span>
                          )}
                        </>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-right">
                      <Actie r={r} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>
    </div>
  );
}
