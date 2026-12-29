import { NextResponse } from "next/server";

// Delen vanuit een andere app (share_target in app/manifest.ts). De service worker (public/sw.js) vangt deze POST op en bewaart
// de bestanden in de browser; komt hij toch hier aan (de service worker draaide nog niet), dan terug naar de chat met een
// melding. De body wordt niet gelezen. Een relatief adres: achter Caddy is request.url app:3000 (AGENTS.md).
const terug = () => new NextResponse(null, { status: 303, headers: { Location: "/berichten?delen=mislukt" } });

export function POST(): NextResponse {
  return terug();
}

export function GET(): NextResponse {
  return new NextResponse(null, { status: 303, headers: { Location: "/berichten" } });
}
