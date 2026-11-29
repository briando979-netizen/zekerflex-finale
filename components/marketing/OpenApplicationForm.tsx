"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { JOB_SKILLS } from "@/lib/jobs/skills";
import { useSiteT } from "@/components/marketing/SiteTaal";
import { vulInMet } from "@/lib/i18n/site";
import { SOLLICITATIE_TEKSTEN } from "@/lib/marketing/sollicitatie-teksten";

const ACCEPT = ".pdf,.doc,.docx,.jpg,.jpeg,.png,.txt";

function FileField({
  label,
  hint,
  inputRef,
  onPick,
  picked,
}: {
  label: string;
  hint: string;
  inputRef: React.RefObject<HTMLInputElement>;
  onPick: (name: string | null) => void;
  picked: string | null;
}) {
  const tx = useSiteT();
  return (
    <div>
      <p className="text-sm font-semibold text-ink">{label}</p>
      <div className="mt-1.5 flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="rounded-full border border-hairstrong bg-white px-4 py-2 text-sm font-medium text-ink hover:bg-paper-soft"
        >
          {picked ? tx(SOLLICITATIE_TEKSTEN.anderBestand) : tx(SOLLICITATIE_TEKSTEN.kiesBestand)}
        </button>
        <span className="text-sm text-neutralx-500">{picked ?? tx(SOLLICITATIE_TEKSTEN.geenBestand)}</span>
      </div>
      <p className="mt-1 text-xs text-neutralx-500">{hint}</p>
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPT}
        className="hidden"
        onChange={(e) => onPick(e.target.files?.[0]?.name ?? null)}
      />
    </div>
  );
}

export function OpenApplicationForm() {
  const tx = useSiteT();
  const formRef = useRef<HTMLFormElement>(null);
  const motRef = useRef<HTMLInputElement>(null);
  const cvRef = useRef<HTMLInputElement>(null);
  const [skills, setSkills] = useState<string[]>([]);
  const [motName, setMotName] = useState<string | null>(null);
  const [cvName, setCvName] = useState<string | null>(null);
  const [motText, setMotText] = useState("");
  const [consent, setConsent] = useState(false);
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [msg, setMsg] = useState("");

  function toggleSkill(s: string) {
    setSkills((cur) => (cur.includes(s) ? cur.filter((x) => x !== s) : [...cur, s]));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (state === "sending") return;
    if (!consent) {
      setState("error");
      setMsg(tx(SOLLICITATIE_TEKSTEN.vinkjeNodig));
      return;
    }
    if (!motText.trim() && !motName) {
      setState("error");
      setMsg(tx(SOLLICITATIE_TEKSTEN.motivatieNodig));
      return;
    }
    setState("sending");
    setMsg("");

    const fd = new FormData(formRef.current!);
    fd.delete("skills");
    skills.forEach((s) => fd.append("skills", s));
    if (motRef.current?.files?.[0]) fd.set("motivatiebrief", motRef.current.files[0]);
    if (cvRef.current?.files?.[0]) fd.set("cv", cvRef.current.files[0]);
    fd.set("consent", consent ? "true" : "false");

    try {
      const res = await fetch("/api/werken-bij", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setState("error");
        setMsg(data?.error?.message ?? tx(SOLLICITATIE_TEKSTEN.mislukt));
        return;
      }
      setState("done");
    } catch {
      setState("error");
      setMsg(tx(SOLLICITATIE_TEKSTEN.geenVerbinding));
    }
  }

  if (state === "done") {
    return (
      <div className="rounded-2xl border border-brand-mint/40 bg-mintwash p-6">
        <h3 className="font-display text-lg font-bold text-ink">{tx(SOLLICITATIE_TEKSTEN.bedankt)}</h3>
        <p className="mt-2 text-sm text-neutralx-700">
          {tx(SOLLICITATIE_TEKSTEN.bedanktTekst)}
        </p>
      </div>
    );
  }

  return (
    <form ref={formRef} onSubmit={submit} className="rounded-2xl border border-hair bg-paper p-6 shadow-e1 md:p-8">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block">
          <span className="text-sm font-semibold text-ink">{tx(SOLLICITATIE_TEKSTEN.naam)} *</span>
          <input
            name="name"
            required
            maxLength={120}
            className="mt-1.5 w-full rounded-lg border border-hairstrong bg-white px-3 py-2 text-sm"
          />
        </label>
        <label className="block">
          <span className="text-sm font-semibold text-ink">{tx(SOLLICITATIE_TEKSTEN.email)} *</span>
          <input
            name="email"
            type="email"
            required
            maxLength={200}
            className="mt-1.5 w-full rounded-lg border border-hairstrong bg-white px-3 py-2 text-sm"
          />
        </label>
      </div>
      <label className="mt-4 block">
        <span className="text-sm font-semibold text-ink">{tx(SOLLICITATIE_TEKSTEN.telefoon)}</span>
        <input
          name="phone"
          maxLength={40}
          className="mt-1.5 w-full rounded-lg border border-hairstrong bg-white px-3 py-2 text-sm sm:w-1/2"
        />
      </label>

      <fieldset className="mt-6">
        <legend className="text-sm font-semibold text-ink">{tx(SOLLICITATIE_TEKSTEN.interesse)}</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {JOB_SKILLS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => toggleSkill(s)}
              aria-pressed={skills.includes(s)}
              className={`rounded-full border px-3 py-1.5 text-sm transition-colors ${
                skills.includes(s)
                  ? "border-brand-500 bg-brand-500 text-white"
                  : "border-hairstrong bg-white text-neutralx-600 hover:border-brand-300"
              }`}
            >
              {tx(s)}
            </button>
          ))}
        </div>
      </fieldset>

      <div className="mt-6">
        <label className="block">
          <span className="text-sm font-semibold text-ink">{tx(SOLLICITATIE_TEKSTEN.motivatie)}</span>
          <textarea
            name="motivationText"
            rows={6}
            maxLength={8000}
            value={motText}
            onChange={(e) => setMotText(e.target.value)}
            placeholder={tx(SOLLICITATIE_TEKSTEN.motivatiePlaceholder)}
            className="mt-1.5 w-full rounded-lg border border-hairstrong bg-white px-3 py-2 text-sm leading-relaxed"
          />
        </label>
      </div>

      <div className="mt-5 grid gap-5 sm:grid-cols-2">
        <FileField
          label={tx(SOLLICITATIE_TEKSTEN.motivatiebrief)}
          hint={tx(SOLLICITATIE_TEKSTEN.bestandstypen)}
          inputRef={motRef}
          onPick={setMotName}
          picked={motName}
        />
        <FileField
          label={tx(SOLLICITATIE_TEKSTEN.cv)}
          hint={tx(SOLLICITATIE_TEKSTEN.bestandstypen)}
          inputRef={cvRef}
          onPick={setCvName}
          picked={cvName}
        />
      </div>

      <label className="mt-6 flex items-start gap-3">
        <input
          type="checkbox"
          checked={consent}
          onChange={(e) => setConsent(e.target.checked)}
          className="mt-0.5 h-4 w-4 flex-shrink-0 accent-brand-500"
        />
        <span className="text-xs leading-relaxed text-neutralx-600">
          {vulInMet(tx(SOLLICITATIE_TEKSTEN.akkoord), {
            mail: "werkenbij@zekerflex.com",
            privacy: (
              <Link href="/privacy" className="underline hover:text-ink">
                {tx(SOLLICITATIE_TEKSTEN.privacyverklaring)}
              </Link>
            ),
          })}
        </span>
      </label>

      {msg && state === "error" && <p role="alert" className="mt-3 text-sm text-red-600">{msg}</p>}

      <button
        type="submit"
        disabled={state === "sending"}
        className="btn-primary mt-6 disabled:opacity-60"
      >
        {state === "sending" ? tx(SOLLICITATIE_TEKSTEN.versturen) : tx(SOLLICITATIE_TEKSTEN.verstuurKnop)}
      </button>
    </form>
  );
}
