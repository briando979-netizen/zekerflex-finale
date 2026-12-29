import Link from "next/link";
import { getPrincipal, hasRole } from "@/lib/auth";
import { count, dateNl, dateTimeNl } from "@/lib/admin/format";
import { BarList, Delta, KpiStrip, Notice, PageHead, Panel, Pill } from "@/components/admin/kit";
import { Chart, DataTable, type TableFilter, type TableRow } from "@/components/admin/kit-client";
import { GoogleKoppeling, VerversKnop } from "@/components/admin/ZoekKoppeling";
import { googleRapport, koppelStand } from "@/lib/seo/search-console";
import { bingRapport } from "@/lib/seo/bing-cijfers";
import { eigenZoekRapport } from "@/lib/seo/zoek-eigen";
import {
  apparaatNaam, DREMPEL, KANS_MAX_CTR, landNaam, leesPeriode, PERIODE_LABEL, PERIODEN, plekVak, plekWinst, procent,
  type Bereik, type DagCijfer, type Totaal, type Vergelijking,
} from "@/lib/seo/zoekrapport";

export const dynamic = "force-dynamic";

// Admin → Overzicht → Zoekprestaties (29 dec 2026, eigenaar: "alle nieuwe berekeningen van de weergave, zoektermen, welke
// range we staan, stijgingen, dalingen ... hele rapportage"). Drie bronnen: Google Search Console (hoofdbron), Bing en
// onze eigen meting; valt er een weg, dan blijven de andere staan. Alleen voor platformbeheerders.

const mute = { color: "var(--a-mute)" };
const dim = { color: "var(--a-dim)" };
const DREMPEL_TEKST = KANS_MAX_CTR * 100;

const plekTekst = (p: number | null): string => (p === null ? "—" : p.toLocaleString("nl-NL", { minimumFractionDigits: 1, maximumFractionDigits: 1 }));
const pctTekst = (ctr: number | null): string => (ctr === null ? "—" : `${(ctr * 100).toLocaleString("nl-NL", { maximumFractionDigits: 1 })}%`);
const dag = (d: string): string => dateNl(d);

/** Verschil in plek, in woorden en met een pijl (niet alleen kleur). */
function PlekVerschil({ waarde }: { waarde: number | null }) {
  if (waarde === null) return <span style={mute}>—</span>;
  if (waarde === 0) return <span style={mute}>→ gelijk</span>;
  const op = waarde > 0;
  return (
    <span className="whitespace-nowrap font-medium" style={{ color: op ? "var(--a-ok)" : "var(--a-crit)" }}>
      <span aria-hidden>{op ? "↗ " : "↘ "}</span>
      {Math.abs(waarde).toLocaleString("nl-NL")} {op ? "gestegen" : "gedaald"}
    </span>
  );
}

function AantalVerschil({ waarde }: { waarde: number }) {
  if (waarde === 0) return <span style={mute}>→ gelijk</span>;
  const op = waarde > 0;
  return (
    <span className="whitespace-nowrap font-medium" style={{ color: op ? "var(--a-ok)" : "var(--a-crit)" }}>
      <span aria-hidden>{op ? "↗ " : "↘ "}</span>
      {count(Math.abs(waarde))} {op ? "meer" : "minder"}
    </span>
  );
}

/** De vier kerncijfers. Delta zet standaard een %-teken: doorklik en plek hebben een eigen eenheid en staan in de toelichting. */
function KpiBlok({ nu, voor, vergelijk }: { nu: Totaal; voor: Totaal; vergelijk: boolean }) {
  const dW = vergelijk ? procent(nu.weergaven, voor.weergaven) : null;
  const dK = vergelijk ? procent(nu.kliks, voor.kliks) : null;
  const punten = vergelijk && nu.ctr !== null && voor.ctr !== null ? Math.round((nu.ctr - voor.ctr) * 1000) / 10 + 0 : null;
  const plek = vergelijk ? plekWinst(nu.plek, voor.plek) : null;
  const zin = (v: number | null, op: string, neer: string, was: string) =>
    vergelijk ? `${v === null || v === 0 ? "" : v > 0 ? `${op}, ` : `${neer}, `}was ${was}` : "";
  return (
    <KpiStrip
      items={[
        { label: "Weergaven (zo vaak stonden we in de resultaten)", value: count(nu.weergaven), delta: dW, hint: zin(dW, "meer", "minder", count(voor.weergaven)) },
        { label: "Kliks naar de site", value: count(nu.kliks), delta: dK, hint: zin(dK, "meer", "minder", count(voor.kliks)) },
        { label: "Doorklik-percentage", value: pctTekst(nu.ctr), hint: <><Delta value={punten} suffix=" procentpunt" /> {zin(punten, "hoger", "lager", pctTekst(voor.ctr))}</> },
        { label: "Gemiddelde plek (lager is beter)", value: plekTekst(nu.plek), hint: <><Delta value={plek} suffix=" plekken" /> {zin(plek, "beter", "slechter", plekTekst(voor.plek))}</> },
      ]}
    />
  );
}

function Grafieken({ dagen }: { dagen: DagCijfer[] }) {
  const metPlek = dagen.filter((d) => d.plek !== null);
  return (
    <div className="grid gap-4 xl:grid-cols-2">
      <Panel title="Weergaven en kliks per dag" subtitle="Hoe vaak we gezien en aangeklikt zijn, dag voor dag.">
        <Chart title="Weergaven en kliks per dag" labels={dagen.map((d) => d.datum)} series={[{ label: "Weergaven", values: dagen.map((d) => d.weergaven), slot: 1 }, { label: "Kliks", values: dagen.map((d) => d.kliks), slot: 2 }]} />
      </Panel>
      <Panel title="Gemiddelde plek per dag (lager is beter)" subtitle="Gaat de lijn omlaag, dan staan we hoger in de resultaten.">
        <Chart title="Gemiddelde plek per dag, lager is beter" labels={metPlek.map((d) => d.datum)} series={[{ label: "Plek", values: metPlek.map((d) => d.plek ?? 0), slot: 3 }]} />
      </Panel>
    </div>
  );
}

const KOLOMMEN = (eerste: string, vergelijk: boolean) => [
  { key: "naam", label: eerste },
  { key: "weergaven", label: "Weergaven", align: "right" as const },
  { key: "kliks", label: "Kliks", align: "right" as const },
  { key: "ctr", label: "Doorklik", align: "right" as const },
  { key: "plek", label: "Plek", align: "right" as const },
  ...(vergelijk
    ? [
        { key: "dweergaven", label: "Weergaven t.o.v. vorige", align: "right" as const },
        { key: "dplek", label: "Plek t.o.v. vorige", align: "right" as const },
      ]
    : []),
];

const naamCel = (sleutel: string, pagina: boolean) =>
  pagina && /^https?:\/\//i.test(sleutel) ? (
    <a href={sleutel} target="_blank" rel="noreferrer" className="break-all hover:underline" style={{ color: "var(--a-text)" }}>
      {sleutel.replace(/^https?:\/\/(www\.)?/i, "")}
    </a>
  ) : (
    <span className="break-words" style={{ color: "var(--a-text)" }}>{sleutel}</span>
  );

function rijen(lijst: Vergelijking[], pagina: boolean, vergelijk: boolean): TableRow[] {
  return lijst.map((r) => {
    const vak = r.verdwenen ? null : plekVak(r.plek);
    const beweging = !vergelijk ? "" : r.nieuw ? "nieuw" : r.verdwenen ? "verdwenen" : (r.dPlek ?? 0) >= 0.5 ? "stijger" : (r.dPlek ?? 0) <= -0.5 ? "daler" : "";
    return {
      id: r.sleutel,
      search: r.sleutel,
      filters: { beweging, vak: vak === "1-3" || vak === "4-10" ? "eerste" : vak === "11-20" ? "bijna" : "" },
      cells: {
        naam: (
          <>
            {naamCel(r.sleutel, pagina)}
            {vergelijk && r.nieuw ? <span className="ml-2"><Pill tone="plan">Nieuw</Pill></span> : null}
            {vergelijk && r.verdwenen ? <span className="ml-2"><Pill tone="warn">Verdwenen</Pill></span> : null}
          </>
        ),
        weergaven: count(r.weergaven),
        kliks: count(r.kliks),
        ctr: pctTekst(r.ctr),
        plek: plekTekst(r.plek),
        dweergaven: <AantalVerschil waarde={r.dWeergaven} />,
        dplek: <PlekVerschil waarde={r.dPlek} />,
      },
      sort: { naam: r.sleutel, weergaven: r.weergaven, kliks: r.kliks, ctr: r.ctr, plek: r.plek, dweergaven: r.dWeergaven, dplek: r.dPlek },
    };
  });
}

function filtersVoor(vergelijk: boolean): TableFilter[] {
  const vak: TableFilter = { key: "vak", label: "Plek", chips: true, options: [{ value: "eerste", label: "Eerste pagina" }, { value: "bijna", label: "Bijna eerste pagina (11–20)" }] };
  if (!vergelijk) return [vak];
  return [
    { key: "beweging", label: "Beweging", chips: true, options: [{ value: "stijger", label: "Stijgers" }, { value: "daler", label: "Dalers" }, { value: "nieuw", label: "Nieuw" }, { value: "verdwenen", label: "Verdwenen" }] },
    vak,
  ];
}

function Lijst({ titel, uitleg, lijst, pagina, vergelijk, csv }: { titel: string; uitleg: string; lijst: Vergelijking[]; pagina: boolean; vergelijk: boolean; csv: string }) {
  return (
    <Panel title={titel} subtitle={vergelijk ? `${uitleg} Stijger of daler: minstens een halve plek hoger of lager dan de vorige periode.` : uitleg} flush actions={<a href={csv} className="a-button text-xs" download>Download als CSV</a>}>
      <div className="relative">
        <DataTable
          columns={KOLOMMEN(pagina ? "Pagina" : "Zoekterm", vergelijk)}
          rows={rijen(lijst, pagina, vergelijk)}
          filters={filtersVoor(vergelijk)}
          searchPlaceholder={pagina ? "Zoek een pagina" : "Zoek een zoekterm"}
          emptyText="Nog geen cijfers in deze periode."
          defaultSort={{ key: "weergaven", dir: "desc" }}
        />
      </div>
    </Panel>
  );
}

function Top({ titel, uitleg, lijst, soort }: { titel: string; uitleg: string; lijst: Vergelijking[]; soort: "plek" | "weergaven" }) {
  return (
    <Panel title={titel} subtitle={uitleg}>
      {lijst.length === 0 ? (
        <p className="text-sm" style={mute}>Niets om te melden in deze periode.</p>
      ) : (
        <ol className="space-y-2">
          {lijst.map((r) => (
            <li key={r.sleutel} className="flex items-baseline justify-between gap-3 text-[0.8125rem]">
              <span className="min-w-0 break-words" style={{ color: "var(--a-text)" }}>
                {r.sleutel}
                <span className="block text-xs" style={mute}>
                  {soort === "plek" ? `plek ${plekTekst(r.vorigePlek)} → ${plekTekst(r.plek)}` : `${count(r.vorigeWeergaven)} → ${count(r.weergaven)} weergaven`}
                </span>
              </span>
              <span className="flex-shrink-0 text-xs">{soort === "plek" ? <PlekVerschil waarde={r.dPlek} /> : <AantalVerschil waarde={r.dWeergaven} />}</span>
            </li>
          ))}
        </ol>
      )}
    </Panel>
  );
}

function KleineTabel({ titel, uitleg, kop, lijst, naam, vergelijk }: { titel: string; uitleg: string; kop: string; lijst: Vergelijking[]; naam: (code: string) => string; vergelijk: boolean }) {
  return (
    <Panel title={titel} subtitle={uitleg} flush>
      <div className="relative overflow-x-auto">
        <table className="w-full text-[0.8125rem]">
          <thead>
            <tr style={{ borderBottom: "1px solid var(--a-border)" }}>
              <th className="py-2 pl-4 pr-2 text-left">{kop}</th>
              <th className="px-2 py-2 text-right">Weergaven</th>
              <th className="px-2 py-2 text-right">Kliks</th>
              <th className="px-2 py-2 text-right">Plek</th>
              {vergelijk ? <th className="py-2 pl-2 pr-4 text-right">Weergaven t.o.v. vorige</th> : null}
            </tr>
          </thead>
          <tbody>
            {lijst.map((r) => (
              <tr key={r.sleutel} style={{ borderBottom: "1px solid var(--a-border)", ...dim }}>
                <td className="py-2 pl-4 pr-2">{naam(r.sleutel)}</td>
                <td className="num px-2 py-2 text-right">{count(r.weergaven)}</td>
                <td className="num px-2 py-2 text-right">{count(r.kliks)}</td>
                <td className="num px-2 py-2 text-right">{plekTekst(r.plek)}</td>
                {vergelijk ? <td className="py-2 pl-2 pr-4 text-right"><AantalVerschil waarde={r.dWeergaven} /></td> : null}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}

const periodeZin = (b: Bereik): string =>
  `Cijfers van ${dag(b.start)} tot en met ${dag(b.eind)}${b.vergelijkbaar ? `, vergeleken met ${dag(b.vorigeStart)} tot en met ${dag(b.vorigeEind)}` : ""}.`;

export default async function ZoekprestatiesPage(props: { searchParams: Promise<{ periode?: string }> }) {
  const principal = await getPrincipal();
  if (!principal || !hasRole(principal, "PLATFORM_ADMIN")) {
    return <PageHead title="Geen toegang" subtitle="Zoekprestaties is alleen voor platformbeheerders." />;
  }
  const { periode } = await props.searchParams;
  const dagen = leesPeriode(periode);
  const [google, bing, eigen] = await Promise.all([googleRapport(dagen), bingRapport(dagen), eigenZoekRapport(dagen)]);
  const stand = await koppelStand(); // na het ophalen, zodat de laatste uitkomst klopt
  const g = google.rapport;
  const b = bing.rapport;
  const eigenVergelijk = Boolean(eigen?.bereik.vergelijkbaar && !eigen.afgekapt);
  const csv = (bron: "google" | "bing", soort: "zoektermen" | "paginas") => `/api/admin/zoekprestaties/csv?bron=${bron}&soort=${soort}&periode=${dagen}`;

  const koppeling = (
    <Panel
      title="Google koppelen"
      subtitle="Met de sleutel van een service-account mag ZekerFlex de cijfers uit Google Search Console lezen (alleen lezen, gratis)."
    >
      <div className="space-y-3">
        {stand.email ? (
          <p className="text-[0.8125rem]" style={dim}>
            E-mailadres van het service-account: <strong className="break-all" style={{ color: "var(--a-text)" }}>{stand.email}</strong>
            <br />
            Dit adres moet in Search Console staan onder Instellingen, Gebruikers en rechten (als &quot;Beperkt&quot;).
            {stand.bron === "omgeving" ? " De sleutel staat in de instellingen van de server." : ""}
          </p>
        ) : null}
        {stand.laatste ? (
          <p role={stand.laatste.ok ? "status" : "alert"} className="text-[0.8125rem]" style={{ color: stand.laatste.ok ? "var(--a-ok-ink)" : "var(--a-crit)" }}>
            Laatste aanvraag ({dateTimeNl(stand.laatste.at)}): {stand.laatste.ok ? "gelukt" : stand.laatste.melding}
          </p>
        ) : null}
        <GoogleKoppeling gekoppeld={stand.gekoppeld} uitOmgeving={stand.bron === "omgeving"} eigendom={stand.eigendom} />
      </div>
    </Panel>
  );

  return (
    <div className="space-y-4">
      <PageHead
        title="Zoekprestaties"
        subtitle="Hoe zekerflex.com het doet in de zoekmachines: hoe vaak we te zien zijn, op welke plek, en wat stijgt of daalt."
        actions={
          <>
            <nav aria-label="Periode" className="inline-flex flex-wrap rounded-lg p-0.5" style={{ background: "var(--a-elev)" }}>
              {PERIODEN.map((p) => (
                <Link
                  key={p}
                  href={`/admin/zoekprestaties?periode=${p}`}
                  scroll={false}
                  aria-current={p === dagen ? "true" : undefined}
                  className="rounded-md px-2.5 py-1 text-xs font-medium"
                  style={p === dagen ? { background: "var(--a-panel)", color: "var(--a-text)", boxShadow: "var(--a-shadow-sm)" } : mute}
                >
                  {PERIODE_LABEL[p]}
                </Link>
              ))}
            </nav>
            <VerversKnop />
          </>
        }
      />

      {!stand.gekoppeld ? (
        <Notice tone="warn">
          Google is nog niet gekoppeld, dus zoektermen en plekken in Google zie je hier nog niet. Volg de stappen in Te doen (&quot;Google-zoekcijfers
          koppelen&quot;) en plak daarna het JSON-bestand hieronder. Bing en onze eigen meting staan eronder.
        </Notice>
      ) : null}
      {/* bovenaan zolang Google niets geeft (ook direct na Bewaren): daar staat het e-mailadres dat nog toegevoegd moet worden */}
      {!g ? koppeling : null}

      {google.melding ? (
        <Notice tone="crit" role="alert">
          {google.melding}
          {g ? ` Hieronder staan de laatst bewaarde cijfers (${dateTimeNl(g.opgehaaldOp)}).` : ""}
        </Notice>
      ) : null}

      {g ? (
        <>
          <h2 className="pt-2 text-base font-semibold" style={{ color: "var(--a-text)" }}>Google</h2>
          <Notice>
            Google loopt 2 à 3 dagen achter. {periodeZin(g.bereik)} Opgehaald {dateTimeNl(g.opgehaaldOp)}; we bewaren de cijfers 6 uur.
            {g.bereik.vergelijkbaar ? "" : " Google bewaart ongeveer 16 maanden, dus bij 12 maanden is er geen volledig jaar ervoor: daarom staan er geen verschillen."}
          </Notice>
          <KpiBlok nu={g.totaal} voor={g.vorigTotaal} vergelijk={g.bereik.vergelijkbaar} />
          <Grafieken dagen={g.dagen} />

          <Panel title="Op welke plek staan we" subtitle="Het aantal zoektermen per plek in de resultaten; plek 1 tot en met 10 is de eerste pagina." flush>
            <div className="relative overflow-x-auto">
              <table className="w-full text-[0.8125rem]">
                <thead>
                  <tr style={{ borderBottom: "1px solid var(--a-border)" }}>
                    <th className="py-2 pl-4 pr-2 text-left">Plek</th>
                    <th className="px-2 py-2 text-right">Zoektermen nu</th>
                    {g.bereik.vergelijkbaar ? <th className="px-2 py-2 text-right">Vorige periode</th> : null}
                    {g.bereik.vergelijkbaar ? <th className="py-2 pl-2 pr-4 text-right">Verschil</th> : null}
                  </tr>
                </thead>
                <tbody>
                  {g.verdeling.map((v) => (
                    <tr key={v.id} style={{ borderBottom: "1px solid var(--a-border)", ...dim }}>
                      <td className="py-2 pl-4 pr-2">{v.label} <span className="text-xs" style={mute}>({v.uitleg})</span></td>
                      <td className="num px-2 py-2 text-right font-medium" style={{ color: "var(--a-text)" }}>{count(v.nu)}</td>
                      {g.bereik.vergelijkbaar ? <td className="num px-2 py-2 text-right">{count(v.vorige)}</td> : null}
                      {g.bereik.vergelijkbaar ? <td className="num py-2 pl-2 pr-4 text-right">{v.nu - v.vorige > 0 ? "+" : ""}{count(v.nu - v.vorige)}</td> : null}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Panel>

          {g.bereik.vergelijkbaar ? (
            <>
              <p className="text-xs" style={mute}>
                Stijgers en dalers: alleen zoektermen met minstens {DREMPEL[dagen]} weergaven (bij de plek in beide perioden), want bij een paar weergaven is een
                verschil toeval.
              </p>
              <div className="grid gap-4 lg:grid-cols-2">
                <Top titel="Grootste stijgers op plek" uitleg="Deze zoektermen staan nu hoger dan vorige periode." lijst={g.bewegers.plekOmhoog} soort="plek" />
                <Top titel="Grootste dalers op plek" uitleg="Deze zoektermen staan nu lager dan vorige periode." lijst={g.bewegers.plekOmlaag} soort="plek" />
                <Top titel="Meeste weergaven erbij" uitleg="Op deze zoektermen worden we vaker gezien." lijst={g.bewegers.weergavenOmhoog} soort="weergaven" />
                <Top titel="Meeste weergaven eraf" uitleg="Op deze zoektermen worden we minder vaak gezien." lijst={g.bewegers.weergavenOmlaag} soort="weergaven" />
              </div>
            </>
          ) : null}

          <Panel title="Kansen" subtitle={`Zoektermen op plek 4 tot 20 die vaak gezien worden maar weinig kliks krijgen (minder dan ${DREMPEL_TEKST}%): daar is het snelst bezoek te winnen.`}>
            {g.kansen.length === 0 ? (
              <p className="text-sm" style={mute}>Geen kansen gevonden in deze periode.</p>
            ) : (
              <ul className="space-y-3">
                {g.kansen.map((k) => (
                  <li key={k.sleutel} className="text-[0.8125rem]">
                    <span className="font-medium" style={{ color: "var(--a-text)" }}>{k.sleutel}</span>
                    <span style={mute}> · plek {plekTekst(k.plek)} · {count(k.weergaven)} weergaven · {pctTekst(k.ctr)} klikt</span>
                    <span className="block" style={dim}>{k.advies}</span>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Lijst titel="Zoektermen" uitleg="Wat mensen intypten toen wij in de resultaten stonden (hooguit 1000; zeldzame zoekopdrachten houdt Google achter)." lijst={g.zoektermen} pagina={false} vergelijk={g.bereik.vergelijkbaar} csv={csv("google", "zoektermen")} />
          <Lijst titel="Pagina's" uitleg="Welke pagina's van de site in Google te zien waren." lijst={g.paginas} pagina vergelijk={g.bereik.vergelijkbaar} csv={csv("google", "paginas")} />
          <div className="grid gap-4 xl:grid-cols-2">
            <KleineTabel titel="Per land" uitleg="Waar de zoekers zaten (de tien grootste)." kop="Land" lijst={g.landen} naam={landNaam} vergelijk={g.bereik.vergelijkbaar} />
            <KleineTabel titel="Per apparaat" uitleg="Telefoon, computer of tablet." kop="Apparaat" lijst={g.apparaten} naam={apparaatNaam} vergelijk={g.bereik.vergelijkbaar} />
          </div>
        </>
      ) : null}

      <h2 className="pt-2 text-base font-semibold" style={{ color: "var(--a-text)" }}>Bing</h2>
      {bing.melding ? <Notice tone="crit" role="alert">{bing.melding}</Notice> : null}
      {b ? (
        <>
          <Notice>
            Bing werkt de zoektermen en pagina&apos;s per week bij, dus bij 7 dagen is het beeld grof. {periodeZin(b.bereik)}
            {b.bereik.vergelijkbaar ? "" : " Bing bewaart ongeveer een half jaar, dus hier staan geen verschillen."}
          </Notice>
          <KpiStrip
            items={[
              { label: "Weergaven in Bing", value: count(b.totaal.weergaven), delta: b.bereik.vergelijkbaar ? procent(b.totaal.weergaven, b.vorigTotaal.weergaven) : null, hint: b.bereik.vergelijkbaar ? `was ${count(b.vorigTotaal.weergaven)}` : "" },
              { label: "Kliks uit Bing", value: count(b.totaal.kliks), delta: b.bereik.vergelijkbaar ? procent(b.totaal.kliks, b.vorigTotaal.kliks) : null, hint: b.bereik.vergelijkbaar ? `was ${count(b.vorigTotaal.kliks)}` : "" },
              { label: "Doorklik-percentage", value: pctTekst(b.totaal.ctr), hint: b.bereik.vergelijkbaar ? `was ${pctTekst(b.vorigTotaal.ctr)}` : "" },
            ]}
          />
          <Panel title="Weergaven en kliks uit Bing per dag" subtitle="Bing voedt ook de zoekfunctie van ChatGPT en Copilot.">
            <Chart title="Weergaven en kliks uit Bing per dag" labels={b.dagen.map((d) => d.datum)} series={[{ label: "Weergaven", values: b.dagen.map((d) => d.weergaven), slot: 1 }, { label: "Kliks", values: b.dagen.map((d) => d.kliks), slot: 2 }]} />
          </Panel>
          <p className="text-xs" style={mute}>Zoektermen en pagina&apos;s (weekcijfers): {periodeZin(b.lijstBereik)}</p>
          <Lijst titel="Zoektermen in Bing" uitleg="Wat mensen in Bing intypten toen wij te zien waren." lijst={b.zoektermen} pagina={false} vergelijk={b.lijstBereik.vergelijkbaar} csv={csv("bing", "zoektermen")} />
          <Lijst titel="Pagina's in Bing" uitleg="Welke pagina's Bing liet zien." lijst={b.paginas} pagina vergelijk={b.lijstBereik.vergelijkbaar} csv={csv("bing", "paginas")} />
        </>
      ) : bing.melding ? null : (
        <Notice>Er is geen Bing-sleutel ingesteld (Beheer, Alles gratis), dus cijfers van Bing zijn er nog niet.</Notice>
      )}

      <h2 className="pt-2 text-base font-semibold" style={{ color: "var(--a-text)" }}>Onze eigen meting</h2>
      {eigen ? (
        <>
          <Notice>
            Bezoeken die echt op de site aankwamen vanuit een zoekmachine, tot en met gisteren ({dag(eigen.bereik.start)} tot en met {dag(eigen.bereik.eind)}).
            Zonder onze eigen accounts en zonder robots. Het aantal wijkt af van de kliks van Google: wij tellen per browsertabblad.
            {eigen.afgekapt ? " Er waren te veel metingen om ze allemaal te lezen; de oudste ontbreken, dus er staan geen verschillen." : ""}
            {eigen.bereik.vergelijkbaar ? "" : " We bewaren bezoekcijfers 13 maanden, dus bij 12 maanden staan er geen verschillen."}
          </Notice>
          <KpiStrip
            items={[
              { label: "Zoekbezoeken", value: count(eigen.totaal), delta: eigenVergelijk ? procent(eigen.totaal, eigen.vorigTotaal) : null, hint: eigenVergelijk ? `was ${count(eigen.vorigTotaal)}` : "" },
              ...eigen.machines.slice(0, 3).map((m) => ({ label: `Via ${m.naam}`, value: count(m.sessies) })),
            ]}
          />
          <div className="grid gap-4 xl:grid-cols-2">
            <Panel title="Zoekbezoeken per dag" subtitle="Hoeveel bezoeken er per dag via een zoekmachine begonnen.">
              <Chart title="Zoekbezoeken per dag" kind="bars" labels={eigen.dagen.map((d) => d.datum)} series={[{ label: "Zoekbezoeken", values: eigen.dagen.map((d) => d.sessies) }]} />
            </Panel>
            <Panel title="Waar zoekers binnenkomen" subtitle="De eerste pagina die iemand uit een zoekmachine zag.">
              <BarList
                rows={eigen.binnenkomst.map((p) => ({ key: p.path, label: p.path, value: p.sessies, display: eigenVergelijk ? `${count(p.sessies)} (was ${count(p.vorige)})` : count(p.sessies), href: p.path }))}
                emptyText="Nog geen zoekbezoeken in deze periode."
              />
            </Panel>
          </div>
        </>
      ) : (
        <Notice tone="crit" role="alert">Onze eigen cijfers konden nu niet gelezen worden. Probeer het zo opnieuw.</Notice>
      )}

      {g ? koppeling : null}
    </div>
  );
}
