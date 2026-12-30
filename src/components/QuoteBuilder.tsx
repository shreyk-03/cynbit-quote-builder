"use client";

import { useEffect, useState } from "react";
import { CARE_PLANS, FEATURES, MILESTONES, type CareId, type Feature, type PackageId } from "@/lib/catalog";
import { formatMoney, rankQuotes, rupees, type Quote, type Scope } from "@/lib/quote";
import { MAX_LANDING, MAX_PAGES, scopeToParams } from "@/lib/schema";
import InquiryForm from "./InquiryForm";

const GROUPS: { title: string; items: Feature[] }[] = [
  { title: "What should the site do?", items: ["onlineStore", "onlinePayments", "userAccounts", "cms"] },
  { title: "How should it help you grow?", items: ["analytics", "advancedSeo", "animations", "integrations", "whatsappAutomation", "advancedApi"] },
  { title: "Do you already have a site?", items: ["redesign", "migration"] },
];

interface Props { initial: { scope: Scope; chosen: PackageId | null }; offerActive: boolean }

export default function QuoteBuilder({ initial, offerActive }: Props) {
  const [scope, setScope] = useState(initial.scope);
  const [chosen, setChosen] = useState(initial.chosen);
  const [copied, setCopied] = useState<"yes" | "failed" | null>(null);

  const quotes = rankQuotes(scope, offerActive);
  const best = quotes[0];
  // A manual choice only holds while that package still meets every need.
  const quote = quotes.find((q) => q.packageId === chosen && !q.blockers.length) ?? best;

  const update = (patch: Partial<Scope>) => setScope((s) => ({ ...s, ...patch }));
  const toggle = (f: Feature) =>
    update({ features: scope.features.includes(f) ? scope.features.filter((x) => x !== f) : [...scope.features, f] });

  // Keep the address bar in step, so a refresh or a shared link restores the scope.
  const query = scopeToParams(scope, quote === best ? null : quote.packageId);
  useEffect(() => {
    window.history.replaceState(null, "", `?${query}`);
    setCopied(null);
  }, [query]);

  const copyLink = () =>
    navigator.clipboard.writeText(window.location.href).then(() => setCopied("yes"), () => setCopied("failed"));

  return (
    <main className="layout">
      <div className="needs">
        <section>
          <h2>How big is the site?</h2>
          <Stepper label="Pages" hint="Home, About, Contact and so on" value={scope.pages} min={1} max={MAX_PAGES}
            onChange={(pages) => update({ pages })} />
          <Stepper label="Campaign landing pages" hint="Standalone pages for ads or launches" value={scope.landingPages}
            min={0} max={MAX_LANDING} onChange={(landingPages) => update({ landingPages })} />
        </section>

        {GROUPS.map((group) => (
          <fieldset key={group.title}>
            <legend>{group.title}</legend>
            <div className="options">
              {group.items.map((f) => (
                <label key={f} className="option">
                  <input type="checkbox" checked={scope.features.includes(f)} onChange={() => toggle(f)} />
                  {FEATURES[f]}
                </label>
              ))}
            </div>
          </fieldset>
        ))}

        <fieldset>
          <legend>Care after launch</legend>
          <div className="options">
            {CARE_PLANS.map((c) => (
              <label key={c.id} className="option">
                <input type="radio" name="care" checked={scope.care === c.id} onChange={() => update({ care: c.id as CareId })} />
                <span>{c.name}</span>
                {c.monthly > 0 && <span className="rate">{rupees(c.monthly)}/month</span>}
              </label>
            ))}
          </div>
        </fieldset>

        <section aria-labelledby="compare">
          <h2 id="compare">How every package compares</h2>
          <p className="muted">
            Best fit is the package that meets every need with the lowest upper price, because add-on ranges can grow.
            Packages with points to confirm rank lower.
          </p>
          <ul className="compare">
            {quotes.map((q) => (
              <PackageRow key={q.packageId} quote={q} best={q === best} selected={q === quote}
                onSelect={() => setChosen(q.packageId)} />
            ))}
          </ul>
        </section>

        <InquiryForm packageId={quote.packageId} packageName={quote.packageName} scope={scope} />
      </div>

      <aside id="estimate" className="estimate" aria-label="Your estimate">
        <p className="fit">{quote === best ? "Best fit for your needs" : "Your choice"}</p>
        <h2>{quote.packageName}</h2>
        <p className="total" aria-live="polite">{formatMoney(quote.total)}</p>
        <p className="muted">
          {scope.gst ? "Including 18% GST. " : "Before tax. "}
          {quote.total.open && "The + marks a part Cynbit prices “onwards” or by custom quote."}
        </p>

        <dl className="lines">
          {quote.lines.map((l) => (
            <Row key={l.label} label={l.label} value={l.price ? formatMoney(l.price) : "Custom quote"} />
          ))}
          {scope.gst && <Row label="GST (18%)" value={formatMoney(quote.gst)} />}
        </dl>
        <label className="gst">
          <input type="checkbox" checked={scope.gst} onChange={(e) => update({ gst: e.target.checked })} />
          Add GST
        </label>

        {quote.confirm.length > 0 && (
          <div className="confirm">
            <h3>Ask Cynbit to confirm</h3>
            <ul>{quote.confirm.map((c) => <li key={c}>{c}</li>)}</ul>
          </div>
        )}

        <h3>When you pay</h3>
        <dl className="lines">
          {quote.milestones.map((m, i) => <Row key={MILESTONES[i]} label={MILESTONES[i]} value={formatMoney(m)} />)}
          {quote.careMonthly > 0 && <Row label="Care plan, monthly before tax" value={rupees(quote.careMonthly)} />}
        </dl>

        <a className="button" href="#inquiry">Request this proposal</a>
        <button type="button" className="button quiet" onClick={copyLink}>
          {copied === "yes" ? "Link copied" : "Copy link to this estimate"}
        </button>
        {copied === "failed" && <p className="error" role="alert">Copying was blocked. Copy the page address instead.</p>}
        <p className="muted">
          {offerActive
            ? "Launch prices, for the first 10 confirmed projects until 31 January 2027. "
            : "The launch offer has ended, so these are regular prices. "}
          Domain and hosting are extra. Cynbit confirms the final quote.
        </p>
      </aside>

      <a className="mobile-total" href="#estimate">
        <span>{quote.packageName}</span>
        <strong>{formatMoney(quote.total)}</strong>
      </a>
    </main>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return <div><dt>{label}</dt><dd>{value}</dd></div>;
}

function Stepper({ label, hint, value, min, max, onChange }: {
  label: string; hint: string; value: number; min: number; max: number; onChange: (n: number) => void;
}) {
  return (
    <div className="stepper" role="group" aria-label={label}>
      <div><strong>{label}</strong><span className="muted">{hint}</span></div>
      <button type="button" aria-label={`Fewer: ${label}`} disabled={value <= min} onClick={() => onChange(value - 1)}>−</button>
      <output>{value}</output>
      <button type="button" aria-label={`More: ${label}`} disabled={value >= max} onClick={() => onChange(value + 1)}>+</button>
    </div>
  );
}

function PackageRow({ quote, best, selected, onSelect }: {
  quote: Quote; best: boolean; selected: boolean; onSelect: () => void;
}) {
  const blocked = quote.blockers.length > 0;
  const note = blocked
    ? `Does not offer: ${quote.blockers.join(", ")}`
    : quote.confirm.length
      ? `${quote.confirm.length} ${quote.confirm.length > 1 ? "points" : "point"} to confirm with Cynbit`
      : "Covers everything you picked";
  return (
    <li className={selected ? "selected" : undefined}>
      <div>
        <strong>{quote.packageName}</strong>{best && <span className="tag">Best fit</span>}
        <span className="muted">{note}</span>
      </div>
      {!blocked && <span className="price">{formatMoney(quote.subtotal)}<span className="muted">before GST</span></span>}
      {!blocked && (
        <button type="button" aria-pressed={selected} onClick={onSelect} aria-label={`Choose ${quote.packageName}`}>
          {selected ? "Selected" : "Choose"}
        </button>
      )}
    </li>
  );
}
