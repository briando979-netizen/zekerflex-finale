import { WERKGEVER_HELP_GROUPS } from "@/lib/kennis/werkgevers-help";
import { DBA_GROUPS, type DbaGroup } from "@/lib/kennis/dba";
import { guideBySlug, postBySlug } from "@/lib/kennis/content";
import { KENNIS_WERKGEVERS, type HulpKennis } from "@/lib/hulp/hulpjes";

// ---------------------------------------------------------------------------
// De kennisbank op de website, compact voor het hulpcentrum van bedrijven (het vraagteken in de kopbalk van de werkgeversapp,
// components/app/HulpCentrum.tsx met soort="bedrijf"; 9 dec 2026). Zoeken daar vindt naast de eigen vragen (lib/hulp/werkgever-teksten.ts)
// ook de vragen van het Helpcentrum voor opdrachtgevers (/kennis/werkgevers), het Wet DBA-kenniscentrum (/kennis/wet-dba) en de
// artikelen over werken mét krachten. Geen widget van buiten.
// Alleen voor de server (app/werkgever/layout.tsx): de kennisbank blijft hier, de browser krijgt per vraag alleen de titel, de rubriek,
// het adres en een korte zoektekst (de kopjes van de punten en het begin van het antwoord).
// De pagina's hebben geen anker per vraag (components/marketing/DbaAccordion.tsx): de link gaat naar de pagina zelf.
// De kennisbank is alleen Nederlands; de Engelse app toont de uitkomsten met het label "In Dutch" (kennis.taal in werkgever-teksten).
// ---------------------------------------------------------------------------

/** Het Wet DBA-kenniscentrum voor opdrachtgevers (app/(marketing)/kennis/wet-dba, inhoud in lib/kennis/dba.ts). */
export const KENNIS_WET_DBA = "/kennis/wet-dba";

/** Zo lang is de zoektekst per vraag hoogstens (tekens): genoeg voor de kernwoorden, klein genoeg om mee te sturen. */
export const ZOEK_MAX = 140;

/**
 * Artikelen uit de kennisbank (/kennis/<slug>, GUIDES) en de blog (/kennis/blog/<slug>, POSTS) die over werken mét krachten gaan.
 * De andere gaan over werken als kracht (pensioen, fasen, uitbetaling, kilometers) en horen niet in het hulpcentrum van een bedrijf.
 */
export const ARTIKELEN_VOOR_BEDRIJVEN = {
  gidsen: ["wet-dba-uitgelegd"],
  blogs: ["handhaving-wet-dba-2026", "sovereign-box"],
} as const;

/** Het begin van een tekst, op een heel woord afgekapt, met de witruimte samengevoegd. */
export function kortOp(tekst: string, max = ZOEK_MAX): string {
  const t = tekst.replace(/\s+/g, " ").trim();
  if (t.length <= max) return t;
  const knip = t.slice(0, max);
  const spatie = knip.lastIndexOf(" ");
  return (spatie > max / 2 ? knip.slice(0, spatie) : knip).trim();
}

/** De kopjes van punten in de vorm "Kopje: uitleg" (zoals DbaAccordion ze vet toont): de beste zoekwoorden. */
function kopjes(points: readonly string[] | undefined): string[] {
  return (points ?? []).flatMap((p) => {
    const i = p.indexOf(": ");
    return i > 0 && i <= 40 ? [p.slice(0, i)] : [];
  });
}

function uitGroepen(groepen: readonly DbaGroup[], soort: string, href: string, voorRubriek: string): HulpKennis[] {
  return groepen.flatMap((g, gi) =>
    g.items.map((it, ii) => ({
      id: `${soort}-${gi}-${ii}`,
      titel: it.q,
      bron: `${voorRubriek}${g.category}`,
      href,
      zoek: kortOp([...kopjes(it.points), it.a].join(" ")),
    })),
  );
}

function artikelen(): HulpKennis[] {
  const gidsen = ARTIKELEN_VOOR_BEDRIJVEN.gidsen.flatMap((slug): HulpKennis[] => {
    const g = guideBySlug(slug);
    return g ? [{ id: `gids-${slug}`, titel: g.title, bron: `Kennisbank · ${g.category}`, href: `/kennis/${slug}`, zoek: kortOp(g.excerpt) }] : [];
  });
  const blogs = ARTIKELEN_VOOR_BEDRIJVEN.blogs.flatMap((slug): HulpKennis[] => {
    const p = postBySlug(slug);
    return p ? [{ id: `blog-${slug}`, titel: p.title, bron: "Blog", href: `/kennis/blog/${slug}`, zoek: kortOp(p.excerpt) }] : [];
  });
  return [...gidsen, ...blogs];
}

let klaar: readonly HulpKennis[] | null = null;

/**
 * De lijst voor het hulpcentrum: eerst het Helpcentrum voor opdrachtgevers (het meest praktisch), dan de artikelen, dan de Wet DBA.
 * Vaste gegevens, dus één keer gemaakt.
 */
export function kennisVoorBedrijven(): readonly HulpKennis[] {
  klaar ??= [
    ...uitGroepen(WERKGEVER_HELP_GROUPS, "wg", KENNIS_WERKGEVERS, ""),
    ...artikelen(),
    ...uitGroepen(DBA_GROUPS, "dba", KENNIS_WET_DBA, "Wet DBA · "),
  ];
  return klaar;
}
