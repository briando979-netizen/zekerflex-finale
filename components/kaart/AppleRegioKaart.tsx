"use client";

import { useEffect, useRef } from "react";
import { speldElement, type AppleKaart, type MapKit, type Uitsnede } from "@/components/kaart/apple-motor";

// ---------------------------------------------------------------------------
// De Apple-variant van de kaart in "Actieve regio's" (components/werkgever/RegioVenster.tsx): per plaats een
// groene cirkel, een blauwe speld op de klus, alles in beeld. De plaatsen staan er in het venster ook als tekst.
// ---------------------------------------------------------------------------

const NEDERLAND: Uitsnede = { center: { latitude: 52.15, longitude: 5.3 }, span: { latitudeDelta: 3.5, longitudeDelta: 4.5 } };
const CIRKEL_PX = 28;

/** Een half doorzichtige groene stip (groen = gedaan), even groot op elk zoomniveau. */
function cirkel(): HTMLDivElement {
  const el = document.createElement("div");
  el.style.width = `${CIRKEL_PX}px`;
  el.style.height = `${CIRKEL_PX}px`;
  el.style.borderRadius = "50%";
  el.style.boxSizing = "border-box";
  el.style.background = "rgba(14, 92, 74, 0.35)";
  el.style.border = "2px solid #0E5C4A";
  return el;
}

export function AppleRegioKaart({
  mapkit,
  regios,
  klus,
  speldLabel,
  onMislukt,
}: {
  mapkit: MapKit;
  regios: { naam: string; lat: number; lng: number }[];
  klus: { lat: number; lng: number } | null;
  speldLabel: string;
  onMislukt: () => void;
}) {
  const houder = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = houder.current;
    if (!el) return;
    let map: AppleKaart | null = null;
    try {
      map = new mapkit.Map(el, { region: NEDERLAND, colorScheme: "light", isRotationEnabled: false, showsMapTypeControl: false, showsCompass: "hidden" });
      const stil = { calloutEnabled: false, enabled: false, displayPriority: 1000 };
      const stippen = regios.map(
        (r) =>
          // het anker is standaard de onderkant in het midden; een halve hoogte omlaag is het midden van de stip
          new mapkit.Annotation({ latitude: r.lat, longitude: r.lng }, cirkel, { ...stil, accessibilityLabel: r.naam, anchorOffset: new DOMPoint(0, -CIRKEL_PX / 2) }),
      );
      const speld = klus ? [new mapkit.Annotation({ latitude: klus.lat, longitude: klus.lng }, () => speldElement("#2563EB"), { ...stil, accessibilityLabel: speldLabel })] : [];
      const alles = [...stippen, ...speld];
      map.addAnnotations(alles);
      const eerste = regios[0] ?? klus;
      if (alles.length > 1) {
        map.showItems(alles, { animate: false, padding: { top: 60, right: 60, bottom: 60, left: 60 }, minimumSpan: { latitudeDelta: 0.2, longitudeDelta: 0.3 } });
      } else if (eerste) {
        map.region = { center: { latitude: eerste.lat, longitude: eerste.lng }, span: { latitudeDelta: 0.45, longitudeDelta: 0.75 } };
      }
    } catch {
      onMislukt();
    }
    return () => {
      map?.destroy();
    };
    // de punten veranderen niet zolang het venster open staat
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [mapkit]);

  return <div ref={houder} className="h-full w-full" />;
}
