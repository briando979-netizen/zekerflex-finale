"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { logoutAction } from "@/lib/auth/actions";
import { locateAdminPage, visibleHubs, type AdminHub, type HubIcon } from "@/lib/admin/nav";
import { isVolleBreedte } from "@/lib/admin/volle-breedte";
import { ViewAsSwitcher } from "@/components/admin/ViewAsControls";
import { NotificationsBell } from "@/components/app/NotificationsBell";
import { PushSelfHeal } from "@/components/app/PushToggle";
import { LogoGlyph } from "@/components/brand/Logo";
import { IGrid, IUsers, IWallet, IChat, IPulse, IShield, IBriefcase, IGlobe } from "@/components/app/icons";

const THEME_KEY = "zf-admin-theme";
const COLLAPSE_KEY = "zf-admin-collapsed";

const HUB_ICONS: Record<HubIcon, ReactNode> = {
  overview: <IGrid />,
  people: <IUsers />,
  jobs: <IBriefcase />,
  money: <IWallet />,
  chat: <IChat />,
  ai: <IPulse />,
  shield: <IShield />,
  apps: <IGlobe />,
  more: <MoreIcon />,
};

// ---------------------------------------------------------------------------
// Het kader van Beheer als werkplek (12 dec 2026, eigenaar: "nu ziet het er onoverzichtelijk uit", met een voorbeeld):
// een bovenbalk in de merkkleur met één zoekbalk, links een smalle balk met een pictogram per onderdeel, daarnaast
// één kolom met de pagina's van het gekozen onderdeel, en dan de pagina zelf. Geen uitklapmenu's in menu's en geen
// rij tabbladen meer boven de pagina: je ziet altijd waar je bent en wat er nog meer in dit onderdeel zit.
// ---------------------------------------------------------------------------
export function AdminShell({
  userName,
  userMeta,
  avatarUrl,
  limited = false,
  children,
}: {
  userName: string;
  userMeta: string;
  /** Eigen profielfoto — toont in de gebruikersknop i.p.v. de initialen. */
  avatarUrl?: string | null;
  /** Geen platformbeheerder: alleen wat deze rol hier mag zien. */
  limited?: boolean;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const located = locateAdminPage(pathname);
  const [theme, setTheme] = useState<"dark" | "light">("light");
  // true = de kolom met pagina's is weggeklapt (meer ruimte voor de pagina zelf)
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  // null = volg de actieve pagina; anders heeft de gebruiker zelf een onderdeel opengezet in de kolom.
  const [openHub, setOpenHub] = useState<string | null>(null);
  // Op een pagina die de hele breedte nodig heeft (de klantenservice-inbox, lib/admin/volle-breedte.ts) begint de kolom met
  // pagina's dicht en is er geen kruimelpad; de knop opent hem dan alleen hier, zonder de opgeslagen keuze te veranderen.
  const volleBreedte = isVolleBreedte(pathname);
  const [kolomHier, setKolomHier] = useState(false);
  // Wat per onderdeel om aandacht vraagt: open disputen (Klussen & uren), mislukte betalingen (Geld), open AI-bevindingen.
  const [badges, setBadges] = useState<Record<string, number>>({});

  useEffect(() => {
    if (limited) return;
    let alive = true;
    const load = () =>
      fetch("/api/admin/overview", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((o: { queues?: { openDisputes?: number; failedPayments?: number; openFindings?: number } } | null) => {
          if (!alive || !o?.queues) return;
          setBadges({ klussen: o.queues.openDisputes ?? 0, geld: o.queues.failedPayments ?? 0, ai: o.queues.openFindings ?? 0 });
        })
        .catch(() => undefined);
    void load();
    const t = setInterval(load, 60_000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, [limited]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === "light" || saved === "dark") setTheme(saved);
      setCollapsed(localStorage.getItem(COLLAPSE_KEY) === "1");
    } catch {
      /* geen opgeslagen voorkeur */
    }
  }, []);
  useEffect(() => {
    setMobileOpen(false);
    setOpenHub(null);
    setKolomHier(false);
  }, [pathname]);

  const toggleTheme = () =>
    setTheme((t) => {
      const next = t === "dark" ? "light" : "dark";
      try { localStorage.setItem(THEME_KEY, next); } catch { /* geen opslag */ }
      return next;
    });
  const toggleCollapsed = () =>
    setCollapsed((c) => {
      try { localStorage.setItem(COLLAPSE_KEY, c ? "0" : "1"); } catch { /* geen opslag */ }
      return !c;
    });
  const dicht = volleBreedte ? !kolomHier : collapsed;
  const wisselKolom = () => (volleBreedte ? setKolomHier((v) => !v) : toggleCollapsed());

  const hubs = visibleHubs(limited);
  const activeHub = located?.hub.id ?? hubs[0]?.id ?? "";
  const shownId = openHub ?? activeHub;
  const shown = hubs.find((hub) => hub.id === shownId) ?? hubs[0];
  // De flexwerk-onderdelen bovenaan; "Overig (verborgen)" apart onderaan.
  const gewoon = hubs.filter((hub) => !hub.verborgen);
  const verborgen = hubs.filter((hub) => hub.verborgen);
  const railKnop = (hub: AdminHub) => (
    <RailKnop
      key={hub.id}
      hub={hub}
      badge={badges[hub.id] ?? 0}
      active={hub.id === shownId}
      onOpen={() => {
        // een onderdeel kiezen laat zijn pagina's zien; staat de kolom dicht, dan gaat hij open
        setOpenHub(hub.id);
        if (dicht) wisselKolom();
      }}
    />
  );

  return (
    <div className="admin-scope min-h-screen" data-theme={theme}>
      <a
        href="#main"
        className="sr-only focus-visible:not-sr-only focus-visible:fixed focus-visible:left-4 focus-visible:top-4 focus-visible:z-[100] focus-visible:rounded-lg focus-visible:bg-brand-600 focus-visible:px-4 focus-visible:py-2 focus-visible:font-semibold focus-visible:text-white focus-visible:shadow-lg"
      >
        Naar hoofdinhoud
      </a>

      {/* Bovenbalk in de merkkleur: logo en onderdeel, één zoekbalk, rechts de knoppen */}
      <header className="fixed inset-x-0 top-0 z-50 flex h-14 items-center gap-2 px-2 sm:gap-3 sm:px-3" style={{ background: "rgb(var(--brand-500-rgb))", color: "#ffffff" }}>
        <button
          type="button"
          onClick={() => setMobileOpen((v) => !v)}
          className="grid h-9 w-9 flex-shrink-0 place-items-center rounded-lg lg:hidden"
          aria-label={mobileOpen ? "Menu sluiten" : "Menu openen"}
          aria-expanded={mobileOpen}
        >
          <BarsIcon />
        </button>
        <Link href={hubs[0]?.pages[0]?.href ?? "/admin"} className="flex min-w-0 flex-shrink-0 items-center gap-2.5 lg:w-[16.5rem] lg:pl-1.5" aria-label="Naar de startpagina van beheer">
          <LogoGlyph size={28} tone="light" className="flex-shrink-0" />
          <span className="truncate text-[1.0625rem] font-semibold tracking-tight">{located?.hub.label ?? "Beheer"}</span>
        </Link>

        <button
          type="button"
          onClick={() => window.dispatchEvent(new KeyboardEvent("keydown", { key: "k", metaKey: true }))}
          className="mx-auto hidden h-9 w-full max-w-[34rem] items-center gap-2 rounded-full px-4 text-[0.8125rem] transition-colors hover:bg-white/20 md:flex"
          style={{ background: "rgba(255, 255, 255, 0.13)", border: "1px solid rgba(255, 255, 255, 0.22)", color: "rgba(255, 255, 255, 0.92)" }}
        >
          <SearchIcon />
          <span className="truncate">Zoeken naar pagina&apos;s, mensen of bedrijven, of vraag Jarvis</span>
          <kbd className="ml-auto rounded px-1.5 py-0.5 font-sans text-[10px] font-semibold" style={{ background: "rgba(255, 255, 255, 0.18)" }}>⌘K</kbd>
        </button>

        {/* De knoppen staan op een eigen lichte ondergrond: de bel en de rolwisselaar houden zo hun eigen kleuren. */}
        <div className="ml-auto flex flex-shrink-0 items-center gap-0.5 rounded-full py-0.5 pl-1.5 pr-0.5" style={{ background: "var(--a-panel)", color: "var(--a-text)" }}>
          {!limited && <ViewAsSwitcher />}
          <IconButton onClick={toggleTheme} label={theme === "dark" ? "Licht thema" : "Donker thema"}>
            {theme === "dark" ? <SunIcon /> : <MoonIcon />}
          </IconButton>
          <NotificationsBell />
          <PushSelfHeal />
          <UserMenu userName={userName} userMeta={userMeta} avatarUrl={avatarUrl ?? null} />
        </div>
      </header>

      {mobileOpen && <div className="fixed inset-0 top-14 z-30 bg-black/50 backdrop-blur-sm lg:hidden" onClick={() => setMobileOpen(false)} aria-hidden />}

      {/* Links: de smalle balk met onderdelen en daarnaast de pagina's van het gekozen onderdeel */}
      <div className={`fixed bottom-0 left-0 top-14 z-40 flex transition-transform duration-200 lg:translate-x-0 ${mobileOpen ? "translate-x-0" : "-translate-x-full"}`}>
        <nav aria-label="Onderdelen" className="flex w-14 flex-shrink-0 flex-col items-center gap-1 overflow-y-auto py-2" style={{ background: "var(--a-panel)", borderRight: "1px solid var(--a-border)" }}>
          {gewoon.map(railKnop)}
          <div className="mt-auto flex flex-col items-center gap-1 pt-2">
            {verborgen.map(railKnop)}
            {/* ZekerFlex OS: elk scherm als app op één bureaublad */}
            {/* Een gewone link (geen <Link>): /os moet als eigen document laden, anders houdt de pagina de CSP van dit scherm (geen frame-src 'self') en blijft elk app-venster leeg. target=_top: vanuit een OS-venster zelf geen OS in de OS. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- volledige paginalading nodig voor de CSP van /os */}
            <a href="/os" target="_top" className="grid h-10 w-10 place-items-center rounded-xl transition-colors hover:bg-[var(--a-elev)]" style={{ color: "var(--a-accent-ink)" }} title="ZekerFlex OS" aria-label="ZekerFlex OS">
              <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden>
                <rect x="1" y="1" width="6" height="6" rx="1.5" />
                <rect x="9" y="1" width="6" height="6" rx="1.5" />
                <rect x="1" y="9" width="6" height="6" rx="1.5" />
                <rect x="9" y="9" width="6" height="6" rx="1.5" />
              </svg>
            </a>
            <Link href="/" className="grid h-10 w-10 place-items-center rounded-xl transition-colors hover:bg-[var(--a-elev)]" style={{ color: "var(--a-mute)" }} title="Naar de website" aria-label="Naar de website">
              <GlobeIcon />
            </Link>
            <button
              type="button"
              onClick={wisselKolom}
              className="hidden h-10 w-10 place-items-center rounded-xl transition-colors hover:bg-[var(--a-elev)] lg:grid"
              style={{ color: "var(--a-mute)" }}
              aria-label={dicht ? "Lijst met pagina's tonen" : "Lijst met pagina's verbergen"}
              title={dicht ? "Lijst met pagina's tonen" : "Lijst met pagina's verbergen"}
              aria-expanded={!dicht}
            >
              <CollapseIcon flipped={dicht} />
            </button>
          </div>
        </nav>

        {shown && (
          <nav
            aria-label={`Pagina's in ${shown.label}`}
            className={`a-scroll-x w-[13.5rem] flex-shrink-0 flex-col overflow-y-auto pb-6 ${dicht ? "flex lg:hidden" : "flex"}`}
            style={{ background: "var(--a-panel)", borderRight: "1px solid var(--a-border)" }}
          >
            <div className="px-4 pb-2 pt-4">
              <p className="text-[0.9375rem] font-semibold leading-tight" style={{ color: "var(--a-text)" }}>{shown.label}</p>
              <p className="mt-0.5 text-xs leading-snug" style={{ color: "var(--a-mute)" }}>{shown.blurb}</p>
            </div>
            <p className="px-4 pb-1 pt-2 text-[0.6875rem] font-semibold uppercase tracking-wider" style={{ color: "var(--a-mute)" }}>
              {shown.pages.length} {shown.pages.length === 1 ? "pagina" : "pagina's"}
            </p>
            <ul>
              {shown.pages.map((page) => {
                const here = located?.page.href === page.href;
                return (
                  <li key={page.href}>
                    <Link
                      href={page.href}
                      aria-current={here ? "page" : undefined}
                      className="flex items-center gap-2 py-2 pl-4 pr-3 text-[0.8125rem] transition-colors hover:bg-[var(--a-elev)]"
                      style={{
                        color: here ? "var(--a-text)" : "var(--a-dim)",
                        fontWeight: here ? 600 : 400,
                        background: here ? "var(--a-elev)" : undefined,
                        boxShadow: here ? "inset 3px 0 0 var(--a-text)" : undefined,
                      }}
                    >
                      <span className="min-w-0 flex-1 truncate">{page.label}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        )}
      </div>

      {/* Inhoud */}
      <div className={`flex min-h-screen min-w-0 flex-col pt-14 transition-[padding] duration-200 ${dicht ? "lg:pl-14" : "lg:pl-[17rem]"}`}>
        {!volleBreedte && (
          <nav aria-label="Kruimelpad" className="flex min-w-0 items-center gap-1.5 px-3 pt-4 text-[0.8125rem] sm:px-5 lg:px-7">
            <span className="truncate" style={{ color: "var(--a-mute)" }}>{located?.hub.label ?? "Beheer"}</span>
            <span style={{ color: "var(--a-axis)" }} aria-hidden>/</span>
            <span className="truncate font-medium" style={{ color: "var(--a-text)" }}>{located?.page.label ?? "Beheer"}</span>
          </nav>
        )}
        <main
          id="main"
          tabIndex={-1}
          className={`w-full min-w-0 flex-1 outline-none ${volleBreedte ? "px-2 py-2 lg:px-3" : "mx-auto max-w-[1500px] px-3 pb-14 pt-3 sm:px-5 lg:px-7"}`}
        >
          <div key={pathname} className="animate-slide-up-fade">
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}

/** Eén onderdeel in de smalle balk: een pictogram met de naam als tekstballon; het actieve onderdeel is een donker vlak. */
function RailKnop({ hub, badge, active, onOpen }: { hub: AdminHub; /** Aantal dat om aandacht vraagt; 0 = niets tonen. */ badge: number; active: boolean; onOpen: () => void }) {
  const klasse = `relative grid h-10 w-10 place-items-center rounded-xl transition-colors ${active ? "" : "hover:bg-[var(--a-elev)]"}`;
  const stijl = active ? { background: "var(--a-text)", color: "var(--a-panel)" } : { color: "var(--a-dim)" };
  const naam = badge > 0 ? `${hub.label}, ${badge} vragen aandacht` : hub.label;
  const inhoud = (
    <>
      {HUB_ICONS[hub.icon]}
      {badge > 0 && (
        <span className="num absolute -right-1 -top-1 grid h-4 min-w-4 place-items-center rounded-full px-1 text-[0.625rem] font-semibold leading-none" style={{ background: "var(--a-crit)", color: "#ffffff" }} aria-hidden>
          {badge > 99 ? "99+" : badge}
        </span>
      )}
    </>
  );
  // Het verborgen onderdeel heeft geen eigen startpagina: de knop toont alleen zijn lijst met pagina's.
  if (hub.verborgen) {
    return (
      <button type="button" onClick={onOpen} className={klasse} style={stijl} title={hub.label} aria-label={naam} aria-pressed={active}>
        {inhoud}
      </button>
    );
  }
  return (
    <Link href={hub.pages[0]!.href} onClick={onOpen} className={klasse} style={stijl} title={hub.label} aria-label={naam} aria-current={active ? "true" : undefined}>
      {inhoud}
    </Link>
  );
}

function UserMenu({ userName, userMeta, avatarUrl }: { userName: string; userMeta: string; avatarUrl: string | null }) {
  const ref = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);
  return (
    <div ref={ref} className="relative ml-1">
      <button type="button" onClick={() => setOpen((v) => !v)} className="grid h-9 w-9 place-items-center rounded-full" aria-label="Accountmenu" aria-expanded={open}>
        {avatarUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={avatarUrl} alt="" className="h-8 w-8 rounded-full object-cover" />
        ) : (
          <span className="grid h-8 w-8 place-items-center rounded-full text-[11px] font-semibold" style={{ background: "var(--a-accent)", color: "var(--a-on-accent)" }}>
            {initials(userName)}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 top-full z-50 mt-2 w-60 overflow-hidden rounded-xl p-1" style={{ background: "var(--a-panel)", border: "1px solid var(--a-border-strong)", boxShadow: "var(--a-shadow-lg)" }}>
          <div className="px-3 py-2.5">
            <p className="truncate text-sm font-semibold" style={{ color: "var(--a-text)" }}>{userName}</p>
            <p className="truncate text-xs" style={{ color: "var(--a-mute)" }}>{userMeta}</p>
          </div>
          <div className="my-1 h-px" style={{ background: "var(--a-border)" }} />
          <Link href="/" className="block rounded-lg px-3 py-2 text-sm transition-colors hover:bg-[var(--a-elev)]" style={{ color: "var(--a-dim)" }}>
            Naar de website
          </Link>
          <Link href="/admin/beveiliging" className="block rounded-lg px-3 py-2 text-sm transition-colors hover:bg-[var(--a-elev)]" style={{ color: "var(--a-dim)" }}>
            Beveiliging
          </Link>
          <form action={logoutAction}>
            <button className="w-full rounded-lg px-3 py-2 text-left text-sm transition-colors hover:bg-[var(--a-elev)]" style={{ color: "var(--a-crit)" }}>
              Uitloggen
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

function IconButton({ onClick, label, children }: { onClick: () => void; label: string; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} className="grid h-9 w-9 place-items-center rounded-lg transition-colors hover:bg-[var(--a-elev)]" style={{ color: "var(--a-dim)" }} aria-label={label} title={label}>
      {children}
    </button>
  );
}

function initials(name: string): string {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase() ?? "").join("");
}

/* iconen — currentColor */
const S = { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", "aria-hidden": true } as const;
function BarsIcon() { return <svg {...S}><path d="M4 6h16M4 12h16M4 18h16" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>; }
function SearchIcon() { return <svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden><circle cx="11" cy="11" r="7" stroke="currentColor" strokeWidth="2" /><path d="m20 20-3.5-3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>; }
function SunIcon() { return <svg {...S}><circle cx="12" cy="12" r="4.5" stroke="currentColor" strokeWidth="2" /><path d="M12 2v2M12 20v2M4 12H2M22 12h-2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>; }
function MoonIcon() { return <svg {...S}><path d="M20 13.5A8 8 0 1 1 10.5 4a6.5 6.5 0 0 0 9.5 9.5Z" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" /></svg>; }
function MoreIcon() { return <svg {...S}><circle cx="5" cy="12" r="1.8" fill="currentColor" /><circle cx="12" cy="12" r="1.8" fill="currentColor" /><circle cx="19" cy="12" r="1.8" fill="currentColor" /></svg>; }
function GlobeIcon() { return <svg {...S}><circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="2" /><path d="M3 12h18M12 3c2.5 2.5 2.5 15 0 18M12 3c-2.5 2.5-2.5 15 0 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>; }
function CollapseIcon({ flipped }: { flipped: boolean }) { return <svg {...S} className={flipped ? "rotate-180" : ""}><rect x="3" y="4" width="18" height="16" rx="2.5" stroke="currentColor" strokeWidth="2" /><path d="M9 4v16M16 9.5 13.5 12l2.5 2.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>; }
