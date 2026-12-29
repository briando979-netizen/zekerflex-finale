import { requirePrincipal } from "@/lib/auth";
import { PageHeader } from "@/components/app/ui";
import { InboxPage } from "@/components/chat/InboxPage";
import { CHAT_TEKSTEN } from "@/lib/chat/teksten-talen";
import { getFreelancerDict, getLocale } from "@/lib/i18n/server";
import { inDemoSessie, DEMO_CHAT_NOTITIE } from "@/lib/auth/demo-sessie";

export const dynamic = "force-dynamic";

export default async function BerichtenPage() {
  await requirePrincipal();
  const ft = await getFreelancerDict();
  const rt = ft.restTaal;
  // voorbeeld (read-only demo): de chat is kijken, niet versturen (lib/auth/demo-sessie.ts)
  const demo = await inDemoSessie();
  return (
    <>
      {/* on a phone the bottom tab already says "Chat" — the chat gets the screen */}
      <div className="hidden md:block">
        <PageHeader
          title={rt.berichtenTitel}
          eyebrow="Chat"
          subtitle={rt.berichtenSub}
        />
      </div>
      {/* de kop is op de telefoon verborgen; de pagina houdt een h1 voor schermlezers */}
      <h1 className="sr-only md:hidden">{rt.berichtenTitel}</h1>
      {/* de chat in de taal van de werker; opdrachtgever en beheer geven niets mee en blijven Nederlands */}
      {/* appTerug: op de telefoon staat hier alleen de balk van de chat onderin (zoals WhatsApp), met Ontdekken als weg terug */}
      {/* leesTaal: berichten van anderen verschijnen vanzelf in de taal van de werker (lib/chat/vertalen.ts) */}
      <InboxPage texts={CHAT_TEKSTEN[await getLocale()]} leesTaal={await getLocale()} mobileHeight="h-[calc(100dvh-4.25rem-env(safe-area-inset-bottom))]" appTerug={{ href: "/dashboard/klussen", label: ft.nav.discover }} {...(demo ? { demoNotice: DEMO_CHAT_NOTITIE } : {})} />
    </>
  );
}
