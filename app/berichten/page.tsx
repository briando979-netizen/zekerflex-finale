import { redirect } from "next/navigation";
import { getPrincipal, hasRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

/** Role-neutral link target for chat/call notifications: forwards to this account's own inbox. */
export default async function BerichtenRouter({
  searchParams,
}: {
  searchParams: Promise<{ thread?: string; antwoord?: string; delen?: string }>;
}) {
  const { thread, antwoord, delen } = await searchParams;
  // antwoord=1: de knop "Beantwoorden" onder een melding; delen=1|mislukt: delen vanuit een andere app (public/sw.js)
  const q = new URLSearchParams();
  if (thread && /^[\w-]{1,80}$/.test(thread)) q.set("thread", thread);
  if (antwoord === "1") q.set("antwoord", "1");
  if (delen === "1" || delen === "mislukt") q.set("delen", delen);
  const query = q.toString() ? `?${q.toString()}` : "";

  const principal = await getPrincipal();
  if (!principal) redirect(`/login?callbackUrl=${encodeURIComponent(`/berichten${query}`)}`);

  if (hasRole(principal, "PLATFORM_ADMIN")) redirect(`/admin/berichten${query}`);
  if (hasRole(principal, "HQ_ADMIN", "LOCAL_MANAGER", "DISPUTE_MANAGER")) redirect(`/werkgever/berichten${query}`);
  redirect(`/dashboard/berichten${query}`);
}
