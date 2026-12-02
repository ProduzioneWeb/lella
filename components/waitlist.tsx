"use client";
import { useState, useRef, useEffect } from "react";
import { Check, ArrowUpRight, Sparkles, BriefcaseBusiness } from "lucide-react";
import type { Audience } from "./demo-data";

export function Waitlist({
  open,
  audience,
  onAudience,
  compact = false,
}: {
  compact?: boolean;
  open: boolean;
  audience: Audience;
  onAudience: (value: Audience) => void;
}) {
  const [status, setStatus] = useState<
    "idle" | "loading" | "success" | "error"
  >("idle");
  const [error, setError] = useState("");
  const resultRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (status === "success") resultRef.current?.focus();
  }, [status]);
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!open || status === "loading") return;
    const data = new FormData(event.currentTarget);
    setStatus("loading");
    setError("");
    try {
      const response = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: AbortSignal.timeout(12000),
        body: JSON.stringify({
          email: data.get("email"),
          audience,
          task: data.get("task") || "",
          consent: data.get("consent") === "on",
          website: data.get("website"),
        }),
      });
      const body = await response.json();
      if (!response.ok)
        throw new Error(
          body.error || "Iscrizione non riuscita. Riprova tra poco.",
        );
      setStatus("success");
    } catch (error) {
      setError(
        error instanceof Error &&
          !["TimeoutError", "TypeError", "SyntaxError"].includes(error.name)
          ? error.message
          : "Il server non risponde. Riprova tra poco.",
      );
      setStatus("error");
    }
  }
  if (status === "success")
    return (
      <div
        className="signup-success"
        role="status"
        tabIndex={-1}
        ref={resultRef}
      >
        <Check size={28} />
        <h3>Sei nella lista.</h3>
        <p>Ti scriveremo quando sarà il tuo momento di conoscere Lella.</p>
      </div>
    );
  return (
    <form className={`signup ${compact ? "signup-compact" : ""}`} onSubmit={submit} aria-busy={status === "loading"}>
      <div className="signup-title">
        <span>Il tuo accesso a Lella.</span>
        <span className="tiny-label">
          {open ? "ACCESSO ANTICIPATO" : "APERTURA PROSSIMAMENTE"}
        </span>
      </div>
      <div className="segment" role="group" aria-label="Come useresti Lella?">
        {(["personal", "business"] as const).map((value) => (
          <button
            key={value}
            type="button"
            aria-pressed={audience === value}
            onClick={() => onAudience(value)}
          >
            {value === "personal" ? (
              <Sparkles size={16} />
            ) : (
              <BriefcaseBusiness size={16} />
            )}{" "}
            {value === "personal" ? "Per me" : "Per il lavoro"}
            {audience === value && <Check size={14} />}
          </button>
        ))}
      </div>
      <label htmlFor="waitlist-email">La tua email</label>
      <input
        id="waitlist-email"
        name="email"
        type="email"
        placeholder="nome@esempio.it"
        autoComplete="email"
        maxLength={254}
        required
        disabled={!open || status === "loading"}
      />
      {!compact && <><label htmlFor="waitlist-task">
        Cosa vorresti delegare? <span>Facoltativo</span>
      </label>
      <textarea
        id="waitlist-task"
        name="task"
        placeholder="La prima cosa che toglieresti dalla tua lista…"
        maxLength={500}
        rows={2}
        disabled={!open || status === "loading"}
      />
      </>}
      <div className="honeypot" aria-hidden="true">
        <label htmlFor="website">Sito web</label>
        <input id="website" name="website" tabIndex={-1} autoComplete="off" />
      </div>
      <label className="consent">
        <input
          name="consent"
          type="checkbox"
          required
          disabled={!open || status === "loading"}
        />
        <span>
          Acconsento al trattamento dei dati per la lista d’attesa, come
          descritto nell’<a href="/privacy">informativa privacy</a>.
        </span>
      </label>
      <button
        className="button signup-submit"
        type="submit"
        disabled={!open || status === "loading"}
      >
        {status === "loading"
          ? "Iscrizione in corso…"
          : open
            ? "Entra nella lista d’attesa"
            : "Le iscrizioni apriranno presto"}
        <ArrowUpRight size={18} />
      </button>
      <div aria-live="polite">
        {status === "error" && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
      </div>
      <p className="signup-note">
        {open
          ? "Iscrizione gratuita. Solo aggiornamenti sull’accesso a Lella."
          : "Stiamo preparando tutto. Per ora non raccogliamo dati."}
      </p>
    </form>
  );
}
