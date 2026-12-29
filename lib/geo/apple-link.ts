// ---------------------------------------------------------------------------
// Een link die een plek opent in Apple Kaarten (of op een ander toestel op
// maps.apple.com in de browser). Vorm volgens Apple, "Adopting unified Maps
// URLs": /place?coordinate=<breedte>,<lengte>&name=<eigen naam>. Puur.
// ---------------------------------------------------------------------------

export function appleKaartLink(lat: number, lon: number, naam?: string | null): string {
  const label = naam?.trim();
  return `https://maps.apple.com/place?coordinate=${lat},${lon}${label ? `&name=${encodeURIComponent(label)}` : ""}`;
}
