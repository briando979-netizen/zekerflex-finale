"use client";

import dynamic from "next/dynamic";
import { useFT } from "@/components/i18n/useFT";
import { AppleVolgKaart } from "@/components/kaart/AppleVolgKaart";
import { useAppleKaart } from "@/components/kaart/useAppleKaart";

// ---------------------------------------------------------------------------
// De kaart van één plek (de locatie van een klus), op ZekerFlex Kaart: onze eigen kaart van Nederland
// (zelf gehoste OpenStreetMap-gegevens, lib/kaart/stijl.ts) met een speld op het adres. Eerder haalde dit
// losse tegels bij de gratis server van OpenStreetMap; dat is vervangen zodat er niets meer van een
// ander wordt gehaald. De kaart laadt pas als hij in beeld komt en staat vast (scrollen blijft scrollen).
// Met routeLijn tekent hij ook de route van huis naar de klus (components/app/KlusRoute.tsx).
// Staat de sleutel van Apple op de server en de vlag 'apple-kaart' aan, dan is het de Apple-kaart
// (components/kaart/AppleVolgKaart.tsx); lukt die niet, dan alsnog onze eigen kaart.
// ---------------------------------------------------------------------------

const VolgKaart = dynamic(() => import("@/components/kaart/VolgKaart").then((m) => m.VolgKaart), {
  ssr: false,
  loading: () => <div className="h-full w-full animate-pulse bg-paper-soft" aria-hidden />,
});

export function ShiftMap({
  lat,
  lng,
  zoom = 15,
  height = 180,
  label,
  routeLijn,
}: {
  lat: number;
  lng: number;
  zoom?: number;
  height?: number;
  label?: string;
  /** de route van huis naar deze plek ([lon, lat]); null = nog geen, weglaten = geen route op deze kaart */
  routeLijn?: [number, number][] | null | undefined;
}) {
  const ft = useFT();
  const t = ft.los.kaart;
  const { mapkit, mislukt } = useAppleKaart();
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return (
      <div className="grid place-items-center rounded-xl border border-hair bg-paper-soft text-xs text-neutralx-400" style={{ height }}>
        {t.nietBeschikbaar}
      </div>
    );
  }
  return (
    <div className="relative overflow-hidden rounded-xl border border-hair" style={{ height }}>
      {mapkit === undefined ? (
        <div className="h-full w-full animate-pulse bg-paper-soft" aria-hidden />
      ) : mapkit ? (
        <AppleVolgKaart mapkit={mapkit} lat={lat} lng={lng} zoom={zoom} routeLijn={routeLijn} speldLabel={label ?? ""} onderruimte={label ? 26 : 0} onMislukt={mislukt} />
      ) : (
        <VolgKaart bestemming={{ lat, lon: lng }} positie={null} interactief={false} zoom={zoom} routeLijn={routeLijn} teksten={{ webgl: ft.restTaal.kaartWebgl, laden: ft.restTaal.kaartLaden }} className="h-full w-full rounded-none" />
      )}
      {label && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 truncate bg-gradient-to-t from-ink/65 to-transparent px-3 pb-1.5 pt-7 text-xs font-semibold text-white">
          {label}
        </div>
      )}
    </div>
  );
}
