// Kleine lijnpictogrammen voor de klantenservice-inbox (24×24, stroke). Eén bestand, zodat de inbox geen pictogrammenbibliotheek
// nodig heeft; `aria-hidden` want de knoppen hebben zelf een tekstlabel (title/aria-label).

const PADEN: Record<string, string> = {
  inbox: "M3 13h5l2 3h4l2-3h5M5 5h14l2 8v6H3v-6l2-8z",
  contacten: "M16 11a4 4 0 1 0-8 0 4 4 0 0 0 8 0zM4 21a8 8 0 0 1 16 0",
  team: "M9 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm8 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM2 20a7 7 0 0 1 14 0M14 20a5 5 0 0 1 8 0",
  telefoon: "M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z",
  kanalen: "M4 6h16M4 12h10M4 18h16M18 10l2 2-2 2",
  rapport: "M4 20V10m6 10V4m6 16v-7m4 7H2",
  instellingen: "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm7.4-3a7.4 7.4 0 0 0-.1-1l2-1.5-2-3.5-2.3 1a7.4 7.4 0 0 0-1.7-1L15 3H9l-.3 2.5a7.4 7.4 0 0 0-1.7 1l-2.3-1-2 3.5 2 1.5a7.4 7.4 0 0 0 0 2l-2 1.5 2 3.5 2.3-1a7.4 7.4 0 0 0 1.7 1L9 21h6l.3-2.5a7.4 7.4 0 0 0 1.7-1l2.3 1 2-3.5-2-1.5c.1-.3.1-.7.1-1z",
  taken: "M9 11l3 3L22 4M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11",
  chat: "M21 12a8 8 0 0 1-8 8H6l-3 3V12a8 8 0 0 1 8-8h2a8 8 0 0 1 8 8z",
  plus: "M12 5v14M5 12h14",
  bel: "M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10 21a2 2 0 0 0 4 0",
  zoek: "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zm10 2-4.3-4.3",
  label: "M3 3h8l10 10-8 8L3 11V3zm4 4h.01",
  oog: "M1 12s4-7 11-7 11 7 11 7-4 7-11 7S1 12 1 12zm11 3a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  oogDicht: "M3 3l18 18M10.6 10.6A3 3 0 0 0 13.4 13.4M9.9 5.2A11 11 0 0 1 12 5c7 0 11 7 11 7a18 18 0 0 1-3 3.6M6.6 6.6A18 18 0 0 0 1 12s4 7 11 7a11 11 0 0 0 4.1-.8",
  klok: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zm0-14v5l3 2",
  vink: "M20 6 9 17l-5-5",
  archief: "M3 4h18v4H3zM5 8v12h14V8M10 12h4",
  meer: "M5 12h.01M12 12h.01M19 12h.01",
  paperclip: "M21 12.5 12.7 20.8a5.5 5.5 0 0 1-7.8-7.8l8.5-8.5a3.5 3.5 0 0 1 5 5l-8.5 8.5a1.5 1.5 0 0 1-2.1-2.1L15.5 8",
  emoji: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8 14s1.5 2 4 2 4-2 4-2M9 9h.01M15 9h.01",
  groter: "M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7",
  mail: "M4 5h16v14H4zM4 6l8 7 8-7",
  web: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18",
  app: "M7 2h10a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zm5 16h.01",
  notitie: "M4 4h12l4 4v12H4zM8 12h8M8 16h5",
  gesprekken: "M4 5h12v9H8l-4 3V5zm16 4v9l-3-2h-7",
  link: "M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1",
  uit: "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9",
  terug: "M19 12H5m7 7-7-7 7-7",
  kruis: "M18 6 6 18M6 6l12 12",
  boek: "M4 4h7a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4zM20 4h-7a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h7z",
  filter: "M3 5h18l-7 8v6l-4 2v-8z",
  doorsturen: "M15 6l6 6-6 6M21 12H9a6 6 0 0 0-6 6",
};

export function Icoon({ naam, className = "h-4 w-4" }: { naam: keyof typeof PADEN | string; className?: string }) {
  const d = PADEN[naam] ?? PADEN.meer!;
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d={d} />
    </svg>
  );
}
