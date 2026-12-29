// ---------------------------------------------------------------------------
// Een link die een plek opent in Apple Kaarten (of op een ander toestel op
// maps.apple.com in de browser). De oude vorm ?ll=<breedte>,<lengte>&q=<naam>:
// de nieuwe /place-vorm werkt pas vanaf iOS 18.4. Puur.
// ---------------------------------------------------------------------------

export function appleKaartLink(lat: number, lon: number, naam?: string | null): string {
  const label = naam?.trim();
  return `https://maps.apple.com/?ll=${lat},${lon}&q=${label ? encodeURIComponent(label) : `${lat},${lon}`}`;
}
