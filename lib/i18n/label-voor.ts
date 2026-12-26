// Een vast label uit een servertabel (API-rechten, webhook-gebeurtenissen) in de taal van het woordenboek (27 dec 2026). De
// sleutel van de tabel ("shifts:read", "shift.matched") staat in het woordenboek met een liggend streepje ("shifts_read"),
// want een punt splitst de sleutel in de talenmotor. Zonder vertaling blijft het label uit de tabel staan. Puur bestand.
export function labelVoor(tabel: Readonly<Record<string, string>>, sleutel: string, terug: string): string {
  return tabel[sleutel.replace(/[:.]/g, "_")] ?? terug;
}
