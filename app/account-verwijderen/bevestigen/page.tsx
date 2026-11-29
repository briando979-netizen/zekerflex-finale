import type { Metadata } from "next";
import Link from "next/link";
import { AuthShell } from "@/components/auth/AuthShell";
import { ConfirmAccountDeletionForm } from "@/components/auth/ConfirmAccountDeletionForm";
import { ErasureScopeInfo } from "@/components/privacy/ErasureScopeInfo";
import { isDeletionTokenValid } from "@/lib/privacy/deletion-request";
import { VERWIJDER_MAIL, ZELF_VERWIJDEREN_AAN } from "@/lib/privacy/zelf-verwijderen";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Account verwijderen bevestigen" };

export default async function BevestigAccountVerwijderenPage(props: {
  searchParams: Promise<{ token?: string }>;
}) {
  const searchParams = await props.searchParams;
  const token = searchParams.token ?? "";
  // gearchiveerd (29 nov 2026, lib/privacy/zelf-verwijderen.ts): een link van vóór die dag werkt niet meer
  const valid = ZELF_VERWIJDEREN_AAN && token ? await isDeletionTokenValid(token) : false;

  return (
    <AuthShell
      title={valid ? "Weet je het zeker?" : "Link werkt niet meer"}
      subtitle={
        valid
          ? "Dit kan niet ongedaan gemaakt worden. Lees hieronder precies wat er gebeurt."
          : ZELF_VERWIJDEREN_AAN
            ? "Deze bevestigingslink is verlopen of al gebruikt."
            : "Deze bevestigingslink werkt niet meer."
      }
      footer={
        valid || !ZELF_VERWIJDEREN_AAN ? (
          <Link href="/" className="font-semibold text-brand-600 hover:underline">
            ← Terug naar zekerflex.com
          </Link>
        ) : (
          <Link href="/account-verwijderen" className="font-semibold text-brand-600 hover:underline">
            Vraag een nieuwe link aan
          </Link>
        )
      }
    >
      {valid ? (
        <div className="space-y-6">
          <ErasureScopeInfo />
          <ConfirmAccountDeletionForm token={token} />
        </div>
      ) : ZELF_VERWIJDEREN_AAN ? (
        <p className="text-sm text-neutralx-600">
          Bevestigingslinks zijn één uur geldig en werken maar één keer. Vraag een nieuwe aan om verder te gaan.
        </p>
      ) : (
        <p className="text-sm text-neutralx-600">
          Je account laten verwijderen gaat nu met een mail aan{" "}
          <a href={`mailto:${VERWIJDER_MAIL}?subject=Account%20verwijderen`} className="font-semibold text-brand-600 hover:underline">
            {VERWIJDER_MAIL}
          </a>
          , vanaf het e-mailadres van je account.
        </p>
      )}
    </AuthShell>
  );
}
