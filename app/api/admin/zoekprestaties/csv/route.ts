import { withAdminAccess } from "@/lib/auth/handlers";
import { AppError } from "@/lib/errors";
import { bingRapport } from "@/lib/seo/bing-cijfers";
import { googleRapport } from "@/lib/seo/search-console";
import { csvVan, leesPeriode } from "@/lib/seo/zoekrapport";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/admin/zoekprestaties/csv?soort=zoektermen|paginas&periode=28&bron=google|bing. Strikt platformbeheer.
export const GET = withAdminAccess(["PLATFORM_ADMIN"], async (request) => {
  const zoek = new URL(request.url).searchParams;
  const soort = zoek.get("soort") === "paginas" ? "paginas" : "zoektermen";
  const bron = zoek.get("bron") === "bing" ? "bing" : "google";
  const dagen = leesPeriode(zoek.get("periode"));
  const { rapport, melding } = bron === "bing" ? await bingRapport(dagen) : await googleRapport(dagen);
  if (!rapport) throw AppError.validation(melding ?? "Deze bron is nog niet gekoppeld.");
  // bij Bing hebben de lijsten een eigen periode (weekcijfers)
  const bereik = "lijstBereik" in rapport ? rapport.lijstBereik : rapport.bereik;
  const csv = csvVan(rapport[soort], soort === "paginas" ? "Pagina" : "Zoekterm", bereik.vergelijkbaar);
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${bron}-${soort}-${bereik.start}-tot-${bereik.eind}.csv"`,
      "Cache-Control": "no-store",
    },
  });
});
