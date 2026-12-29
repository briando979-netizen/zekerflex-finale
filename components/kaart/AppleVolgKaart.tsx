"use client";

import { useEffect, useRef } from "react";
import { speldElement, uitsnedeBijZoom, type AppleKaart, type MapKit, type Uitsnede } from "@/components/kaart/apple-motor";

// ---------------------------------------------------------------------------
// De Apple-variant van het kluskaartje (components/kaart/VolgKaart.tsx zonder bus): een vaste kaart met een
// speld op het adres en, als die er is, de route van huis naar de klus. Niet te verslepen of te zoomen;
// scrollen over het kaartje blijft de pagina scrollen. Licht, net als onze eigen kaart.
// ---------------------------------------------------------------------------

/** Zoveel onderaan blijft aanraakbaar: daar staan het logo van Apple en de link met de voorwaarden. */
const VOET_PX = 24;

export function AppleVolgKaart({
  mapkit,
  lat,
  lng,
  zoom,
  routeLijn,
  speldLabel,
  onderruimte = 0,
  onMislukt,
}: {
  mapkit: MapKit;
  lat: number;
  lng: number;
  zoom: number;
  /** ([lon, lat]); null = nog geen, undefined = geen route op deze kaart */
  routeLijn?: [number, number][] | null | undefined;
  speldLabel: string;
  /** ruimte onderaan voor de adresregel, zodat die het logo van Apple niet bedekt */
  onderruimte?: number;
  onMislukt: () => void;
}) {
  const houder = useRef<HTMLDivElement>(null);
  const kaart = useRef<{ map: AppleKaart; speld: object; begin: Uitsnede } | null>(null);
  const routeGetoond = useRef(false);

  useEffect(() => {
    const el = houder.current;
    if (!el) return;
    let map: AppleKaart | null = null;
    try {
      const begin = uitsnedeBijZoom(lat, lng, zoom, el.clientWidth || 360, el.clientHeight || 180);
      map = new mapkit.Map(el, {
        region: begin,
        colorScheme: "light",
        isScrollEnabled: false,
        isZoomEnabled: false,
        isRotationEnabled: false,
        showsZoomControl: false,
        showsMapTypeControl: false,
        showsCompass: "hidden",
        padding: { top: 0, right: 0, bottom: onderruimte, left: 0 },
      });
      const speld = new mapkit.Annotation({ latitude: lat, longitude: lng }, () => speldElement("#1D4E89"), {
        accessibilityLabel: speldLabel,
        calloutEnabled: false,
        enabled: false,
        displayPriority: 1000,
      });
      map.addAnnotations([speld]);
      kaart.current = { map, speld, begin };
    } catch {
      onMislukt();
    }
    return () => {
      kaart.current = null;
      map?.destroy();
    };
  }, [mapkit, lat, lng, zoom, speldLabel, onderruimte, onMislukt]);

  useEffect(() => {
    const k = kaart.current;
    if (!k || routeLijn === undefined) return;
    const punten = routeLijn && routeLijn.length > 1 ? routeLijn : null;
    if (!punten) {
      if (routeGetoond.current) k.map.region = k.begin;
      routeGetoond.current = false;
      return;
    }
    const coords = punten.map(([lon, breedte]) => ({ latitude: breedte, longitude: lon }));
    const lijn = (strokeColor: string, lineWidth: number) =>
      new mapkit.PolylineOverlay(coords, { style: new mapkit.Style({ strokeColor, lineWidth, strokeOpacity: 1, lineCap: "round", lineJoin: "round" }) });
    const lijnen = [lijn("#ffffff", 7), lijn("#0E5C4A", 4.5)];
    k.map.addOverlays(lijnen);
    routeGetoond.current = true;
    k.map.showItems([...lijnen, k.speld], { animate: true, padding: { top: 30, right: 30, bottom: 36, left: 30 } });
    return () => {
      // is de kaart zelf al weg, dan valt er niets meer op te ruimen
      if (kaart.current === k) k.map.removeOverlays(lijnen);
    };
  }, [mapkit, routeLijn, lat, lng, zoom, speldLabel, onderruimte, onMislukt]);

  return (
    <div className="relative isolate h-full w-full bg-paper-soft">
      <div ref={houder} className="h-full w-full" />
      <div aria-hidden className="absolute inset-x-0 top-0 z-10" style={{ bottom: onderruimte + VOET_PX }} />
    </div>
  );
}
