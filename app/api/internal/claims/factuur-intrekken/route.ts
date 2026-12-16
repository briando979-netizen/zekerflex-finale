import { NextResponse } from "next/server";
import { checkInternalToken } from "@/lib/internal-auth";
import { logger } from "@/lib/logger";
import { trekFacturenIn } from "@/lib/claims/factuur-intrekken";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

// Eenmalig (16 dec 2026): annuleringsfacturen intrekken die er ten onrechte kwamen (lib/claims/factuur-intrekken.ts). Eigen
// geheim, zoals elke /api/internal-route.
//   POST /api/internal/claims/factuur-intrekken             → droog: zegt per factuur wat er zou gebeuren, verandert niets
//   POST /api/internal/claims/factuur-intrekken?verstuur=1  → trekt in, zet de betaallink dicht en mailt wie in "mailen" staat
// Body: { "nummers": ["ZF-CP-…"], "mailen": ["ZF-CP-…"], "reden": "…", "opruimen": true }
// Het antwoord bevat alleen factuurnummers en aantallen; geen naam of adres.
const MAX_BODY = 5_000;
const NUMMER = /^ZF-CP-\d{4}-\d{6}$/;

export async function POST(request: Request): Promise<NextResponse> {
  const gate = checkInternalToken(request);
  if (!gate.ok) return NextResponse.json({ error: { code: "UNAUTHENTICATED", message: gate.message } }, { status: gate.status });
  const tekst = await request.text().catch(() => "");
  if (tekst.length > MAX_BODY) return NextResponse.json({ error: { code: "VALIDATION", message: "Te groot." } }, { status: 422 });
  let body: { nummers?: unknown; mailen?: unknown; reden?: unknown; opruimen?: unknown };
  try {
    body = tekst.trim() ? (JSON.parse(tekst) as typeof body) : {};
  } catch {
    return NextResponse.json({ error: { code: "VALIDATION", message: "Geen geldige JSON." } }, { status: 422 });
  }
  const lijst = (v: unknown) => (Array.isArray(v) ? v.filter((x): x is string => typeof x === "string" && NUMMER.test(x)).slice(0, 20) : []);
  const nummers = lijst(body.nummers);
  const reden = typeof body.reden === "string" ? body.reden.trim().slice(0, 300) : "";
  if (nummers.length === 0 || reden.length < 5) {
    return NextResponse.json({ error: { code: "VALIDATION", message: "Geef nummers (ZF-CP-…) en een reden." } }, { status: 422 });
  }
  const verstuur = new URL(request.url).searchParams.get("verstuur") === "1";
  try {
    const uitslag = await trekFacturenIn({ nummers, mailen: lijst(body.mailen), reden, opruimen: body.opruimen === true, verstuur });
    logger.info("factuur-intrekken", { verstuur, facturen: uitslag.facturen.length, opgeruimd: uitslag.opgeruimd });
    return NextResponse.json({ modus: verstuur ? "uitgevoerd" : "droog", ...uitslag });
  } catch (e) {
    logger.error("factuur-intrekken mislukt", { soort: e instanceof Error ? e.name : "onbekend" });
    return NextResponse.json({ error: { code: "INTERNAL", message: "Intrekken mislukt." } }, { status: 500 });
  }
}
