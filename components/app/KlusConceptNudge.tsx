"use client";

import Link from "next/link";
import { useKlusConcept } from "@/components/werkgever/useKlusConcept";
import { useT } from "@/components/i18n/I18nProvider";
import { fmt } from "@/lib/i18n/dictionaries";

// On the werkgever home: a klus drafted on /klus-plaatsen before sign-up is
// waiting (in this browser, or the copy kept at sign-up). Only reads it; the
// form on Nieuwe dienst takes it over (and clears it).
export function KlusConceptNudge() {
  const concept = useKlusConcept();
  const d0 = useT();
  const t = d0.klusKlaar;

  if (!concept) return null;
  const [y, m, d] = concept.date.split("-").map(Number);
  const day = new Date(Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1, 12)).toLocaleDateString(d0.opmaak.datum, {
    weekday: "long",
    day: "numeric",
    month: "long",
    timeZone: "Europe/Amsterdam",
  });

  return (
    <div role="status" className="mb-8 flex flex-col gap-3 rounded-2xl border border-brand-500/30 bg-brand-50 p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="text-sm text-neutralx-700">
        <p className="font-semibold text-ink">{t.titel}</p>
        <p className="mt-0.5">
          {fmt(t.regel, { klus: concept.title, plaats: concept.city, dag: day, start: concept.start, einde: concept.end })}
          {concept.positions > 1 ? fmt(t.mensen, { n: concept.positions }) : ""}.
        </p>
      </div>
      <Link href="/werkgever/diensten/nieuw" className="btn-primary flex-shrink-0 self-start sm:self-auto">
        {t.knop}
      </Link>
    </div>
  );
}
