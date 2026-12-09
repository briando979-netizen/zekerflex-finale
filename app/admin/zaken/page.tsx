import Link from "next/link";
import { getPrincipal, hasRole } from "@/lib/auth";
import { Empty, KpiStrip, Notice, PageHead, Panel } from "@/components/admin/kit";
import { ZakenTabel, komma } from "@/components/admin/zaken-deel";
import { userDirectory } from "@/lib/messaging/contacts";
import { BRON_LABEL, STATUS_LABEL, duurTekst, zakenCijfers, type ZaakBron, type ZaakStatus } from "@/lib/zaken/model";
import { alleZaken } from "@/lib/zaken/store";

export const dynamic = "force-dynamic";

const STANDEN: ZaakStatus[] = ["open", "geescaleerd", "opgelost"];
const BRONNEN: ZaakBron[] = ["chat", "mail", "telefoon", "geschil"];

// Beheer → Klantenservice → Zaken (9 dec 2026, eigenaar). Elke vraag in de supportchat, elk geschil over uren en elk
// telefoongesprek is één zaak met een nummer (lib/zaken). Hier: wat open staat, wat bij ZekerFlex ligt en wat is opgelost.
export default async function ZakenPage(props: { searchParams: Promise<{ stand?: string; soort?: string; q?: string }> }) {
  const principal = await getPrincipal();
  if (!principal || !hasRole(principal, "PLATFORM_ADMIN")) return <PageHead title="Geen toegang" subtitle="De zaken van de klantenservice zijn alleen voor platformbeheerders." />;
  const { stand, soort, q } = await props.searchParams;
  const alle = await alleZaken().catch(() => null);
  if (!alle) return <Notice tone="warn">De zaken konden nu niet worden geladen. Probeer het straks opnieuw.</Notice>;

  const zoek = (q ?? "").trim().toUpperCase().slice(0, 40);
  const gekozenStand = STANDEN.find((s) => s === stand) ?? null;
  const gekozenSoort = BRONNEN.find((b) => b === soort) ?? null;
  const lijst = alle
    .filter((z) => (gekozenStand ? z.status === gekozenStand : true))
    .filter((z) => (gekozenSoort ? z.bron === gekozenSoort : true))
    .filter((z) => (zoek ? z.nummer.includes(zoek) || z.onderwerp.toUpperCase().includes(zoek) : true))
    .slice(0, 200);
  const namen = new Map([...(await userDirectory(lijst.map((z) => z.eigenaarId ?? "")).catch(() => new Map<string, { name: string }>()))].map(([id, u]) => [id, u.name]));
  const c = zakenCijfers(alle);
  const link = (p: { stand?: string | null; soort?: string | null }) => {
    const s = new URLSearchParams();
    const st = p.stand === undefined ? gekozenStand : p.stand;
    const so = p.soort === undefined ? gekozenSoort : p.soort;
    if (st) s.set("stand", st);
    if (so) s.set("soort", so);
    const qs = s.toString();
    return qs ? `/admin/zaken?${qs}` : "/admin/zaken";
  };
  const keuze = (actief: boolean) => `a-button text-xs${actief ? " a-button-primary" : ""}`;

  return (
    <div className="space-y-4">
      <PageHead title="Zaken" subtitle="Elke vraag, elk geschil en elk telefoongesprek heeft één zaaknummer. De klant ziet hetzelfde nummer in zijn chat." />
      <KpiStrip
        items={[
          { label: "Open", value: c.open, tone: c.open > 0 ? "plan" : "neutral", href: "/admin/zaken?stand=open" },
          { label: "Bij ZekerFlex (geëscaleerd)", value: c.geescaleerd, tone: c.geescaleerd > 0 ? "crit" : "neutral", href: "/admin/zaken?stand=geescaleerd" },
          { label: "Opgelost", value: c.opgelost, href: "/admin/zaken?stand=opgelost" },
          { label: "Eerste reactie (mediaan)", value: duurTekst(c.eersteReactieSec), hint: `eerste medewerker: ${duurTekst(c.eersteMensSec)}` },
          { label: "Cijfer klanten (NPS)", value: c.nps === null ? "–" : c.nps, hint: `${c.npsAantal} cijfers · oordeel assistent ${komma(c.juist)} / 5` },
        ]}
      />
      <Panel
        title="Alle zaken"
        subtitle="Klik op een nummer voor het gesprek, de meting en het oordeel."
        actions={
          <form action="/admin/zaken" className="flex items-center gap-2">
            <input name="q" defaultValue={q ?? ""} placeholder="Zoek op nummer of onderwerp" className="a-input" aria-label="Zoek een zaak" />
            <button type="submit" className="a-button text-xs">
              Zoek
            </button>
          </form>
        }
        flush
      >
        <div className="flex flex-wrap gap-2 px-4 py-3">
          <Link href={link({ stand: null })} className={keuze(!gekozenStand)}>
            Alle standen
          </Link>
          {STANDEN.map((s) => (
            <Link key={s} href={link({ stand: s })} className={keuze(gekozenStand === s)}>
              {STATUS_LABEL[s]}
            </Link>
          ))}
          <span className="mx-1" />
          <Link href={link({ soort: null })} className={keuze(!gekozenSoort)}>
            Alle soorten
          </Link>
          {BRONNEN.map((b) => (
            <Link key={b} href={link({ soort: b })} className={keuze(gekozenSoort === b)}>
              {BRON_LABEL[b]}
            </Link>
          ))}
        </div>
        {lijst.length === 0 ? <Empty title="Geen zaken" body="Zodra iemand een vraag stelt in de supportchat, een geschil over uren ontstaat of er wordt gebeld, staat de zaak hier." /> : <ZakenTabel zaken={lijst} namen={namen} />}
      </Panel>
    </div>
  );
}
