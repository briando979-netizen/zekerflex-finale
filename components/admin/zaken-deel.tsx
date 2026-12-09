import Link from "next/link";
import { Pill, type Tone } from "@/components/admin/kit";
import { BRON_LABEL, STATUS_LABEL, type Zaak, type ZaakStatus } from "@/lib/zaken/model";

// Gedeelde stukjes van de schermen onder Beheer → Klantenservice (zaken, kwaliteit).

export const STATUS_TOON: Record<ZaakStatus, Tone> = { open: "plan", geescaleerd: "crit", opgelost: "ok" };

export const datumTijd = (iso: string | undefined | null): string =>
  iso ? new Date(iso).toLocaleString("nl-NL", { timeZone: "Europe/Amsterdam", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "–";

export function StatusPil({ status }: { status: ZaakStatus }) {
  return <Pill tone={STATUS_TOON[status]}>{STATUS_LABEL[status]}</Pill>;
}

/** Het gemiddelde van de drie cijfers van de assistent (1-5), of null zonder oordeel. */
export function oordeel(z: Zaak): number | null {
  return z.analyse ? Math.round(((z.analyse.juist + z.analyse.empathie + z.analyse.duidelijk) / 3) * 10) / 10 : null;
}

export const cijferToon = (v: number | null): Tone => (v === null ? "neutral" : v >= 4 ? "ok" : v >= 3 ? "warn" : "crit");

export const komma = (v: number | null | undefined): string => (v === null || v === undefined ? "–" : v.toString().replace(".", ","));

export function ZakenTabel({ zaken, namen }: { zaken: Zaak[]; namen: Map<string, string> }) {
  return (
    <div className="relative overflow-x-auto">
      <table className="w-full min-w-[860px] text-left text-[0.8125rem]">
        <thead style={{ color: "var(--a-mute)" }}>
          <tr>
            <th className="px-4 py-2 font-medium">Zaak</th>
            <th className="px-4 py-2 font-medium">Onderwerp</th>
            <th className="px-4 py-2 font-medium">Van</th>
            <th className="px-4 py-2 font-medium">Stand</th>
            <th className="px-4 py-2 font-medium">Geopend</th>
            <th className="px-4 py-2 text-right font-medium">Oordeel</th>
            <th className="px-4 py-2 text-right font-medium">Cijfer klant</th>
          </tr>
        </thead>
        <tbody>
          {zaken.map((z) => {
            const o = oordeel(z);
            return (
              <tr key={z.id} className="align-top" style={{ borderTop: "1px solid var(--a-border)" }}>
                <td className="whitespace-nowrap px-4 py-2.5">
                  <Link href={`/admin/zaken/${z.id}`} className="font-medium underline" style={{ color: "var(--a-text)" }}>
                    {z.nummer}
                  </Link>
                  <p className="text-xs" style={{ color: "var(--a-mute)" }}>
                    {BRON_LABEL[z.bron]}
                  </p>
                </td>
                <td className="max-w-[340px] px-4 py-2.5">{z.analyse?.vraag ?? z.onderwerp}</td>
                <td className="px-4 py-2.5">{z.eigenaarId ? (namen.get(z.eigenaarId) ?? "Onbekend") : z.bron === "mail" ? (z.afzender ?? "Onbekende afzender") : "Beller"}</td>
                <td className="px-4 py-2.5">
                  <StatusPil status={z.status} />
                </td>
                <td className="whitespace-nowrap px-4 py-2.5">{datumTijd(z.aangemaaktOp)}</td>
                <td className="num px-4 py-2.5 text-right">{o === null ? "–" : <Pill tone={cijferToon(o)} dot={false}>{komma(o)}</Pill>}</td>
                <td className="num px-4 py-2.5 text-right">{z.nps ? z.nps.score : "–"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
