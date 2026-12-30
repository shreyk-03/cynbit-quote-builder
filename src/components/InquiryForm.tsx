"use client";

import { useState, type FormEvent } from "react";
import type { PackageId } from "@/lib/catalog";
import type { Scope } from "@/lib/quote";

const FIELDS = [
  { name: "name", label: "Full name", type: "text", autoComplete: "name" },
  { name: "email", label: "Email", type: "email", autoComplete: "email" },
  { name: "phone", label: "Phone or WhatsApp", type: "tel", autoComplete: "tel" },
];

export default function InquiryForm({ packageId, packageName, scope }: {
  packageId: PackageId; packageName: string; scope: Scope;
}) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<{ reference: string; delivered: boolean } | null>(null);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget;
    setSending(true);
    setErrors({});
    try {
      const res = await fetch("/api/inquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...Object.fromEntries(new FormData(form)), packageId, scope }),
      });
      const body = await res.json();
      if (res.ok) return setResult(body);
      setErrors(body.errors);
      const first = FIELDS.find((f) => body.errors[f.name]);
      if (first) (form.elements.namedItem(first.name) as HTMLInputElement).focus();
    } catch {
      setErrors({ form: "We could not reach the server. Check your connection and try again." });
    } finally {
      setSending(false);
    }
  }

  if (result) {
    return (
      <section id="inquiry" className="panel" role="status">
        <h2>{result.delivered ? "Your inquiry was sent" : "Your inquiry passed every check"}</h2>
        <p>Reference: <strong>{result.reference}</strong></p>
        {!result.delivered && <p>This prototype runs in demo mode, so nothing was stored or sent to Cynbit.</p>}
        <button type="button" className="button quiet" onClick={() => setResult(null)}>Send another</button>
      </section>
    );
  }

  return (
    <section id="inquiry" className="panel">
      <h2>Request this proposal</h2>
      <p className="muted">Your {packageName} scope goes with the message, so you don&rsquo;t have to type it again.</p>
      <form onSubmit={submit} noValidate>
        {FIELDS.map((f) => (
          <div key={f.name} className="field">
            <label htmlFor={f.name}>{f.label}</label>
            <input id={f.name} name={f.name} type={f.type} autoComplete={f.autoComplete} required
              aria-invalid={!!errors[f.name]} aria-describedby={errors[f.name] ? `${f.name}-error` : undefined} />
            {errors[f.name] && <p id={`${f.name}-error`} className="error">{errors[f.name]}</p>}
          </div>
        ))}
        <div className="field wide">
          <label htmlFor="notes">Anything else? (optional)</label>
          <textarea id="notes" name="notes" rows={4} maxLength={2000} />
        </div>
        <input className="trap" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
        {(errors.form || errors.scope) && <p className="error wide" role="alert">{errors.form ?? errors.scope}</p>}
        <button className="button" disabled={sending}>{sending ? "Sending…" : "Send inquiry"}</button>
      </form>
    </section>
  );
}
