import { InhurenHub } from "@/components/marketing/InhurenLanding";
import { inhuurHubMetadata } from "@/lib/seo-inhuren";

// Personeel inhuren per functie (28 dec 2026): het overzicht van /inhuren/<functie> (lib/seo-inhuren.ts).
export const metadata = inhuurHubMetadata();

export default function InhurenPage() {
  return <InhurenHub />;
}
