import { requirePrincipal } from "@/lib/auth";
import { PaginaKop } from "@/components/werkgever/PaginaKop";
import { Planner } from "@/components/werkgever/Planner";
import { PlanningTabs } from "@/components/werkgever/PlanningTabs";
import { planWeek, weekSleutelVan } from "@/lib/planner/week";
import { getDict } from "@/lib/i18n/server";

export const dynamic = "force-dynamic";

// Werkgever → Roosterplanner: een week vol open diensten automatisch ingepland
// (lib/planner), met de aanbiedingen als gewone klus-aanbiedingen in de app.
export default async function PlannerPage(props: { searchParams: Promise<{ week?: string }> }) {
  await requirePrincipal();
  const { week } = await props.searchParams;
  const start = week && planWeek(week) ? planWeek(week)!.sleutel : weekSleutelVan(new Date());

  const t = (await getDict()).plannerScherm;

  return (
    <>
      <PaginaKop title={t.titel} eyebrow={t.eyebrow} subtitle={t.uitleg} />
      <PlanningTabs actief="planner" />
      <Planner startWeek={start} />
    </>
  );
}
