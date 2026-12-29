"use client";

import { useCallback, useEffect, useState } from "react";
import { laadAppleKaart, type MapKit } from "@/components/kaart/apple-motor";

/**
 * Welke kaart: undefined = nog aan het kijken, MapKit = de Apple-kaart, null = onze eigen kaart.
 * `mislukt` zet een kaartje alsnog op de eigen kaart (bijvoorbeeld als Apple bij het tekenen een fout geeft).
 */
export function useAppleKaart(): { mapkit: MapKit | null | undefined; mislukt: () => void } {
  const [mapkit, setMapkit] = useState<MapKit | null | undefined>(undefined);
  useEffect(() => {
    let weg = false;
    void laadAppleKaart().then((mk) => {
      if (!weg) setMapkit(mk);
    });
    return () => {
      weg = true;
    };
  }, []);
  const mislukt = useCallback(() => setMapkit(null), []);
  return { mapkit, mislukt };
}
