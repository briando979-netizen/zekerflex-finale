import { bestaandeOpname } from "@/lib/telephony/stem";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/telephony/stem/<naam>.wav: de opname van één zin van de AI-beller, die Twilio afspeelt met <Play>
// (lib/telephony/stem.ts). De naam is een vingerafdruk van de zin; wie de zin niet kent, kan de naam niet raden.
// Deze route maakt zelf niets: bestaat de opname niet (meer), dan 404.
export async function GET(_request: Request, props: { params: Promise<{ bestand: string }> }): Promise<Response> {
  const { bestand } = await props.params;
  const wav = await bestaandeOpname(bestand.replace(/\.wav$/i, "")).catch(() => null);
  if (!wav) return new Response("Geen opname.", { status: 404, headers: { "Cache-Control": "no-store" } });
  return new Response(new Uint8Array(wav), {
    status: 200,
    headers: { "Content-Type": "audio/wav", "Content-Length": String(wav.length), "Cache-Control": "public, max-age=3600" },
  });
}
