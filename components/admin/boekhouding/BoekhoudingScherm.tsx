"use client";

import { useState } from "react";
import { PageHead } from "@/components/admin/kit";
import { AfzendersTab } from "./AfzendersTab";
import { BankTab } from "./BankTab";
import { BoekingenTab } from "./BoekingenTab";
import { BonnenTab } from "./BonnenTab";
import { BtwTab } from "./BtwTab";
import { ExportTab } from "./ExportTab";
import { OverzichtTab } from "./OverzichtTab";

// ---------------------------------------------------------------------------
// Beheer → Boekhouding. Tabbladen: Overzicht (administraties en wat je nog moet doen), Boekingen, Bonnen "even kijken" en
// Afzenders. De data komt uit /api/admin/boekhouding; hier alleen de indeling.
// ---------------------------------------------------------------------------

type Tab = "overzicht" | "boekingen" | "bonnen" | "bank" | "afzenders" | "btw" | "export";
const TABS: { id: Tab; label: string }[] = [
  { id: "overzicht", label: "Overzicht" },
  { id: "boekingen", label: "Boekingen" },
  { id: "bonnen", label: "Bonnen: even kijken" },
  { id: "bank", label: "Bank" },
  { id: "btw", label: "Btw" },
  { id: "export", label: "Voor de accountant" },
  { id: "afzenders", label: "Afzenders" },
];

export function BoekhoudingScherm() {
  const [tab, setTab] = useState<Tab>("overzicht");
  return (
    <div className="space-y-5">
      <PageHead title="Boekhouding" subtitle="De administraties van zekerflex, wat je nog moet doen en de bonnen die jij even moet nakijken." />
      <div role="tablist" aria-label="Onderdelen van de boekhouding" className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`a-btn ${tab === t.id ? "a-btn-primary" : ""}`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tab === "overzicht" && <OverzichtTab />}
      {tab === "boekingen" && <BoekingenTab />}
      {tab === "bonnen" && <BonnenTab />}
      {tab === "bank" && <BankTab />}
      {tab === "btw" && <BtwTab />}
      {tab === "export" && <ExportTab />}
      {tab === "afzenders" && <AfzendersTab />}
    </div>
  );
}
