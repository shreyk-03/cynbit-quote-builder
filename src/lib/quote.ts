import {
  ADDON_RATES, CARE_PLANS, EXTRA_PAGE, FEATURES, GST_RATE, LANDING_PAGE, PACKAGES,
  type CareId, type Feature, type Package, type PackageId, type Rate,
} from "./catalog";

export interface Scope {
  pages: number;
  features: Feature[];
  landingPages: number;
  care: CareId;
  gst: boolean;
}

export const DEFAULT_SCOPE: Scope = { pages: 5, features: [], landingPages: 0, care: "none", gst: true };

/** low and high use published figures only. open means a part is priced "onwards", so high is not a cap. */
export interface Money { low: number; high: number; open: boolean }
export interface Line { label: string; price: Money | null } // null: custom quote

export interface Quote {
  packageId: PackageId;
  packageName: string;
  lines: Line[];
  blockers: string[]; // needs this package cannot meet
  confirm: string[]; // needs the site does not price or mention
  subtotal: Money;
  gst: Money;
  total: Money;
  milestones: Money[];
  careMonthly: number;
}

const times = (r: Rate, n: number): Money => ({ low: r.min * n, high: (r.max ?? r.min) * n, open: r.max === null });

const add = (a: Money, b: Money): Money => ({ low: a.low + b.low, high: a.high + b.high, open: a.open || b.open });

const map = (m: Money, f: (n: number) => number): Money => ({ low: f(m.low), high: f(m.high), open: m.open });

/** 50/30/20 in whole rupees. The last milestone takes the rounding, so the three always sum to the total. */
export function splitMilestones(total: number): [number, number, number] {
  const first = Math.round(total * 0.5);
  const second = Math.round(total * 0.3);
  return [first, second, total - first - second];
}

export function quoteFor(pkg: Package, scope: Scope, offerActive: boolean): Quote {
  const base = offerActive ? pkg.offer : pkg.regular;
  const lines: Line[] = [{ label: pkg.name, price: { low: base, high: base, open: pkg.openEnded } }];
  const blockers: string[] = [];
  const confirm: string[] = [];

  if (pkg.pages === null) {
    confirm.push(`Page count (${scope.pages} needed)`);
  } else if (scope.pages > pkg.pages) {
    const n = scope.pages - pkg.pages;
    lines.push({ label: `${n} extra page${n > 1 ? "s" : ""}`, price: times(EXTRA_PAGE, n) });
  }

  for (const feature of scope.features) {
    const coverage = pkg.coverage[feature];
    if (coverage === "no") blockers.push(FEATURES[feature]);
    if (coverage === "confirm") confirm.push(FEATURES[feature]);
    if (coverage === "addon") {
      const rate = ADDON_RATES[feature] ?? null;
      lines.push({ label: FEATURES[feature], price: rate && times(rate, 1) });
      if (!rate) confirm.push(`${FEATURES[feature]} (custom quote)`);
    }
  }

  if (scope.landingPages > 0) {
    const n = scope.landingPages;
    lines.push({ label: `${n} landing page${n > 1 ? "s" : ""}`, price: times(LANDING_PAGE, n) });
  }

  const subtotal = lines.reduce<Money>(
    (sum, l) => add(sum, l.price ?? { low: 0, high: 0, open: true }),
    { low: 0, high: 0, open: false },
  );
  const gst = map(subtotal, (n) => (scope.gst ? Math.round(n * GST_RATE) : 0));
  const total = add(subtotal, gst);
  const low = splitMilestones(total.low);
  const high = splitMilestones(total.high);

  return {
    packageId: pkg.id, packageName: pkg.name, lines, blockers, confirm, subtotal, gst, total,
    milestones: low.map((n, i) => ({ low: n, high: high[i], open: total.open })),
    careMonthly: CARE_PLANS.find((c) => c.id === scope.care)!.monthly,
  };
}

/**
 * Packages that meet every need, best first, then those that cannot.
 * Fully published packages beat ones with open questions. After that, the lowest
 * high-end figure wins, so an add-on range cannot make a small package look cheaper than it may be.
 */
export function rankQuotes(scope: Scope, offerActive: boolean): Quote[] {
  return PACKAGES.map((p) => quoteFor(p, scope, offerActive)).sort(
    (a, b) =>
      Number(a.blockers.length > 0) - Number(b.blockers.length > 0) ||
      Number(a.confirm.length > 0) - Number(b.confirm.length > 0) ||
      a.subtotal.high - b.subtotal.high ||
      a.subtotal.low - b.subtotal.low,
  );
}

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 });
export const rupees = (n: number) => inr.format(n);
export const formatMoney = (m: Money) =>
  (m.low === m.high ? rupees(m.low) : `${rupees(m.low)} – ${rupees(m.high)}`) + (m.open ? "+" : "");
