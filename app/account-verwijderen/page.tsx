import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth/AuthShell";
import { AccountDeletionRequestForm } from "@/components/auth/AccountDeletionRequestForm";
import { ErasureScopeInfo } from "@/components/privacy/ErasureScopeInfo";
import { VERWIJDER_MAIL, ZELF_VERWIJDEREN_AAN } from "@/lib/privacy/zelf-verwijderen";

export const dynamic = "force-dynamic";
export const metadata: Metadata = {
  title: "Account verwijderen",
  description: "Vraag het verwijderen van je ZekerFlex-account en persoonsgegevens aan.",
};

// Public, no-login page — this is the web resource Google Play requires apps
// that support account creation to publish: a reachable URL, outside the app,
// that explains the deletion process and lets someone start it without being
// able to log in. Confirmed by a mailed one-time link (lib/privacy/deletion-request.ts),
// same proof-of-ownership pattern as /wachtwoord-vergeten.
//
// 29 nov 2026 (eigenaar): zelf verwijderen staat uit (lib/privacy/zelf-verwijderen.ts). De pagina blijft, want de Play
// Store en de AVG vragen dat iemand kan lezen hoe hij zijn account laat verwijderen; dat gaat nu met een mail. Nergens
// meer gelinkt (de voettekst en de chatinstellingen niet), alleen het adres in de Play Console.
export default function AccountVerwijderenPage() {
  if (!ZELF_VERWIJDEREN_AAN) {
    return (
      <AuthShell
        title="Account laten verwijderen"
        subtitle="Je account laten verwijderen gaat met een mail aan ons."
        footer={
          <Link href="/login" className="font-semibold text-brand-600 hover:underline">
            ← Terug naar inloggen
          </Link>
        }
      >
        <p className="text-sm leading-relaxed text-neutralx-700">
          Stuur een mail naar{" "}
          <a href={`mailto:${VERWIJDER_MAIL}?subject=Account%20verwijderen`} className="font-semibold text-brand-600 hover:underline">
            {VERWIJDER_MAIL}
          </a>{" "}
          vanaf het e-mailadres van je ZekerFlex-account. We controleren of het verzoek van jou komt en verwijderen je account
          binnen een maand.
        </p>
        <div className="mt-8 border-t border-hair pt-6">
          <ErasureScopeInfo />
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Account verwijderen"
      subtitle="Vul het e-mailadres van je ZekerFlex-account in. We sturen een bevestigingslink; pas na bevestigen wordt er iets verwijderd."
      footer={
        <Link href="/login" className="font-semibold text-brand-600 hover:underline">
          ← Terug naar inloggen
        </Link>
      }
    >
      <AccountDeletionRequestForm />
      <div className="mt-8 border-t border-hair pt-6">
        <ErasureScopeInfo />
      </div>
    </AuthShell>
  );
}
