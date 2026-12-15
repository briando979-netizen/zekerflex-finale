import { NextResponse } from "next/server";
import { requirePrincipal } from "@/lib/auth";
import { AppError, toErrorBody } from "@/lib/errors";
import { docStatus, listDocs, storeDoc, type DocKind } from "@/lib/compliance/documents";
import { currentPayoutIban } from "@/lib/kyc/bank-login";
import { ibanLaatste4 } from "@/lib/onboarding/velden";
import { enforceRateLimit } from "@/lib/rate-limit";
import { logger } from "@/lib/logger";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/me/documents — my verification documents + completeness, plus the last
// four digits of my payout IBAN (the "Bankrekening bevestigen" panel shows those;
// the full number never leaves the server).
export async function GET(): Promise<NextResponse> {
  try {
    const p = await requirePrincipal();
    const [docs, status, iban] = await Promise.all([
      listDocs(p.userId),
      docStatus(p.userId),
      currentPayoutIban(p.userId).catch(() => null),
    ]);
    return NextResponse.json({ docs, status, ibanLast4: ibanLaatste4(iban) });
  } catch (err) {
    const { status, body } = toErrorBody(err);
    return NextResponse.json(body, { status });
  }
}

// POST /api/me/documents  (multipart: file, kind=id|bank|other)
export async function POST(request: Request): Promise<NextResponse> {
  try {
    const p = await requirePrincipal();
    await enforceRateLimit({
      name: "me-documents",
      identifier: p.userId,
      limit: 20,
      windowSeconds: 600,
      message: "Te veel uploads — probeer het over enkele minuten opnieuw.",
    });
    const form = await request.formData().catch(() => {
      throw AppError.validation("Verwacht multipart/form-data");
    });
    const file = form.get("file");
    const kind = String(form.get("kind") ?? "other") as DocKind;
    if (!(file instanceof File)) throw AppError.validation("Veld 'file' ontbreekt");
    if (!["id", "bank", "other"].includes(kind)) throw AppError.validation("Ongeldig documenttype");
    // je ID gaat alleen via de ID-scan met de camera; zelf een bestand uploaden kan niet (15 dec 2026, eigenaar)
    if (kind === "id") throw AppError.validation("Je ID controleren we alleen met de ID-scan in de app. Een bestand uploaden kan niet.");
    const bytes = Buffer.from(await file.arrayBuffer());
    try {
      const doc = await storeDoc(p.userId, kind, {
        filename: file.name || "document",
        mimeType: file.type || "application/octet-stream",
        bytes,
      });
      const status = await docStatus(p.userId);
      return NextResponse.json({ doc, status }, { status: 201 });
    } catch (e) {
      // storeDoc's own checks (empty file, too large, wrong type) already
      // throw AppError — forward those verbatim. Anything else is an
      // unexpected failure (e.g. the storage backend itself, disk/S3) and
      // must never leak its raw message (can contain internal paths) to
      // the client; log it server-side and return one safe message.
      if (e instanceof AppError) throw e;
      logger.error("document upload failed", { error: (e as Error).message });
      throw AppError.upstream("Uploaden is mislukt. Probeer het later opnieuw.");
    }
  } catch (err) {
    const { status, body } = toErrorBody(err);
    return NextResponse.json(body, { status });
  }
}
