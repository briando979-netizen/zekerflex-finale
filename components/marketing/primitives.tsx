import type { ReactNode } from "react";
import Link from "next/link";
import { getSiteT } from "@/lib/i18n/server";

export function Section({
  children,
  className = "",
  tone = "paper",
  id,
}: {
  children: ReactNode;
  className?: string;
  tone?: "paper" | "soft" | "ink";
  id?: string;
}) {
  const bg =
    tone === "ink" ? "hero-ink text-white" : tone === "soft" ? "bg-paper-soft" : "bg-paper";
  return (
    <section id={id} className={`${bg} ${className} ${id ? "scroll-mt-24" : ""}`}>
      <div className="shell py-10 md:py-12">{children}</div>
    </section>
  );
}

export function SectionHead({
  eyebrow,
  title,
  intro,
  invert = false,
  cms,
  kop: Kop = "h2",
}: {
  eyebrow?: string;
  title: string;
  intro?: string;
  invert?: boolean;
  /** "h1" voor de kop bovenaan een pagina (bijv. de sector- en stadspagina's); verder blijft het een h2 */
  kop?: "h1" | "h2";
  /** tekst-sleutels (lib/content/store.ts): in het voorbeeld van de Site-ontwerper aanklikbaar */
  cms?: { eyebrow?: string; title?: string; intro?: string };
}) {
  return (
    <div className="max-w-2xl">
      {eyebrow ? (
        <p className={`eyebrow ${invert ? "text-brand-mint" : ""}`} data-cms-key={cms?.eyebrow}>{eyebrow}</p>
      ) : null}
      <Kop
        className={`mt-3 text-balance font-display text-3xl font-bold leading-tight tracking-tight md:text-[2.6rem] ${
          invert ? "text-white" : "text-ink"
        }`}
        data-cms-key={cms?.title}
      >
        {title}
      </Kop>
      {intro ? (
        <p
          className={`mt-4 text-lg leading-relaxed ${
            invert ? "text-white/65" : "text-neutralx-600"
          }`}
          data-cms-key={cms?.intro}
        >
          {intro}
        </p>
      ) : null}
    </div>
  );
}

export function Stat({
  value,
  label,
  invert = false,
}: {
  value: string;
  label: string;
  invert?: boolean;
}) {
  return (
    <div>
      <div
        className={`num font-display text-2xl font-bold md:text-3xl ${
          invert ? "text-brand-mint" : "text-brand-500"
        }`}
      >
        {value}
      </div>
      <div className={`mt-1 text-sm ${invert ? "text-white/60" : "text-neutralx-500"}`}>
        {label}
      </div>
    </div>
  );
}

export async function CtaBand({
  title,
  body,
  primaryHref = "/register",
  primaryLabel,
  secondaryHref = "/bedrijven",
  secondaryLabel,
  cms,
}: {
  title: string;
  body: string;
  primaryHref?: string;
  primaryLabel?: string;
  secondaryHref?: string;
  secondaryLabel?: string;
  /** tekst-sleutels (lib/content/store.ts): in het voorbeeld van de Site-ontwerper aanklikbaar */
  cms?: { title?: string; body?: string; primary?: string; secondary?: string };
}) {
  // de standaardknoppen komen hier in de taal van de bezoeker; een pagina die zelf een label meegeeft, vertaalt dat zelf
  const tx = await getSiteT();
  return (
    <section className="hero-ink text-white">
      <div className="shell py-10 md:py-12">
        <div className="flex flex-col items-start justify-between gap-8 md:flex-row md:items-center">
          <div className="max-w-xl">
            <h2 className="text-balance font-display text-2xl font-bold leading-tight md:text-[1.75rem]" data-cms-key={cms?.title}>
              {title}
            </h2>
            <p className="mt-3 text-lg text-white/65" data-cms-key={cms?.body}>{body}</p>
          </div>
          <div className="flex flex-shrink-0 flex-wrap gap-3">
            <Link href={primaryHref} className="btn-mint" data-cms-key={cms?.primary}>
              {primaryLabel ?? tx("Account aanmaken")}
            </Link>
            <Link href={secondaryHref} className="btn-ghost-invert" data-cms-key={cms?.secondary}>
              {secondaryLabel ?? tx("Voor bedrijven")}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

export function FaqList({ items }: { items: { q: string; a: string }[] }) {
  return (
    <div className="divide-y divide-hair border-y border-hair">
      {items.map((it) => (
        <details key={it.q} className="group py-5">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-base font-semibold text-ink">
            {it.q}
            <span className="text-neutralx-400 transition-transform group-open:rotate-45">
              +
            </span>
          </summary>
          <p className="mt-3 max-w-2xl text-[0.975rem] leading-relaxed text-neutralx-600">
            {it.a}
          </p>
        </details>
      ))}
    </div>
  );
}
