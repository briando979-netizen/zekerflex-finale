import type { Metadata } from "next";
import { XrVision } from "@/components/vision/XrVision";
import { canonical } from "@/lib/seo";
import { seoTitel } from "@/lib/seo-tekst";

// XR Vision (27 dec 2026): spullen scannen met de camera van je telefoon en zien wat ze waard zijn. Bewust zonder het
// sitemenu: één scherm vol camera, zoals een app. De herkenning draait in de browser (WebAssembly), en daarvoor heeft
// dit document 'wasm-unsafe-eval' in de CSP (lib/security/csp.ts). Een CSP hoort bij het document: link er dus met een
// gewone <a> naartoe, niet met <Link> (tests/xr-vision.test.ts).

const TITLE = "XR Vision: scan je spullen en zie wat ze waard zijn";
const DESCRIPTION =
  "Richt de camera van je telefoon op je spullen: XR Vision herkent ze live, toont wat ze tweedehands waard zijn en telt alles op. Gratis, zonder account, het beeld blijft op je telefoon.";

export const metadata: Metadata = {
  title: { absolute: seoTitel(TITLE) },
  description: DESCRIPTION,
  ...canonical("/vision", { title: TITLE, description: DESCRIPTION }),
};

export default function VisionPage() {
  return (
    <main>
      <XrVision />
    </main>
  );
}
