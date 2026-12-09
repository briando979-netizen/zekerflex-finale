import Link from "next/link";
import { requirePrincipal } from "@/lib/auth";
import { resolveEmployerScope } from "@/lib/dashboard/employer";
import { getEmployerRelations } from "@/lib/employer/relations";
import { responderCards } from "@/lib/replacements/responder-stats";
import { EmptyState } from "@/components/app/ui";
import { PaginaKop } from "@/components/werkgever/PaginaKop";
import { getDict, getLocale } from "@/lib/i18n/server";
import { fmt } from "@/lib/i18n/dictionaries";
import { SamenTabs } from "@/components/werkgever/SamenTabs";
import { samenTitel } from "@/lib/werkgever/samen-titel";
import { naamVoorMatch } from "@/lib/werkgever/naam";
import { werkerNamenVoor } from "@/lib/employer/match";
import { BewaardLijst, type BewaardeWerker } from "@/components/werkgever/BewaardLijst";

export const dynamic = "force-dynamic";

// "Bewaard voor later" (9 dec 2026): de werkers die het bedrijf bij een reactie op een klus bewaarde, met de eigen notitie,
// in de volgorde waarin ze bewaard zijn (nieuwste bovenaan). Met de vlag publiek-alleen-flexwerk een tabblad onder Mijn werkers
// (lib/werkgever/samen-tabs.ts); zonder de vlag staat er een link op de pagina Favorieten. De naam is voluit pas na een match
// (werkerNamenVoor), anders voornaam en eerste letter, net als bij Favorieten.

export default async function BewaardPage() {
  const t = await getDict();
  const taal = (await getLocale()) === "nl" ? "nl-NL" : "en-GB";
  const dag = (iso: string) => new Date(iso).toLocaleDateString(taal, { day: "numeric", month: "short", year: "numeric", timeZone: "Europe/Amsterdam" });
  const b = t.bewaard;
  const f = t.favorites;
  const titel = await samenTitel("werkers", b.title);
  const principal = await requirePrincipal();
  const scope = await resolveEmployerScope(principal);
  const tenantId = scope.tenantIds[0];
  const rel = tenantId ? await getEmployerRelations(tenantId) : { favorites: [], blocked: [], bewaard: [] };

  const ids = rel.bewaard.map((x) => x.userId);
  const [cards, namenMap] = await Promise.all([
    responderCards(ids),
    tenantId && ids.length > 0 ? werkerNamenVoor([tenantId], ids) : Promise.resolve(new Map<string, string>()),
  ]);
  const kaartVan = new Map(cards.map((c) => [c.userId, c]));

  // alleen werkers die nog bestaan (een verwijderd account valt weg), in de volgorde van de lijst
  const werkers: BewaardeWerker[] = rel.bewaard.flatMap((x) => {
    const c = kaartVan.get(x.userId);
    if (!c) return [];
    return [
      {
        userId: x.userId,
        naam: namenMap.get(x.userId) ?? naamVoorMatch(c.name),
        sinds: fmt(b.sinds, { date: dag(x.at) }),
        beoordeling: c.avgRating > 0 ? fmt(f.ratingLine, { avg: c.avgRating.toFixed(1), n: c.reviewCount }) : f.noReviews,
        shiftsCompleted: c.shiftsCompleted,
        attendancePct: c.attendancePct,
        notitie: x.note ?? "",
      },
    ];
  });

  return (
    <>
      <PaginaKop
        title={titel}
        eyebrow={b.eyebrow}
        subtitle={b.subtitle}
        action={
          <Link href="/werkgever/diensten/nieuw" className="btn-primary">
            {f.placeShift}
          </Link>
        }
      />
      <SamenTabs groep="werkers" actief="bewaard" />

      {werkers.length === 0 ? <EmptyState title={b.emptyTitle} body={b.emptyBody} /> : <BewaardLijst werkers={werkers} />}
    </>
  );
}
