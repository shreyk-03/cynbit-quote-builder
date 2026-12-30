import { describe, expect, it } from "vitest";
import { isOfferActive, PACKAGES, type PackageId } from "@/lib/catalog";
import { DEFAULT_SCOPE, quoteFor, rankQuotes, splitMilestones, type Scope } from "@/lib/quote";
import { inquirySchema, paramsToScope, scopeToParams } from "@/lib/schema";

const scope = (s: Partial<Scope>): Scope => ({ ...DEFAULT_SCOPE, gst: false, ...s });
const quote = (id: PackageId, s: Partial<Scope>, offer = true) =>
  quoteFor(PACKAGES.find((p) => p.id === id)!, scope(s), offer);
const best = (s: Partial<Scope>) => rankQuotes(scope(s), true)[0].packageId;

describe("totals", () => {
  it("adds the add-ons that the live summary leaves out", () => {
    const q = quote("business", { pages: 7, landingPages: 1, features: ["onlinePayments"] });
    expect(q.subtotal).toEqual({ low: 15497, high: 15497, open: true }); // 9999 + 2999 + 2499
  });
  it("prices extra pages as a range", () => {
    expect(quote("launch", { pages: 7 }).subtotal).toEqual({ low: 7999, high: 10999, open: false });
  });
  it("adds 18% GST only when asked", () => {
    expect(quote("business", { gst: true }).total.low).toBe(11799);
    expect(quote("business", { gst: false }).total.low).toBe(9999);
  });
  it("does not charge for what a package includes", () => {
    expect(quote("ecommerce", { features: ["onlinePayments"] }).subtotal.low).toBe(24999);
    expect(quote("pro", { features: ["cms"] }).subtotal.low).toBe(19999);
  });
  it("leaves custom-quote items unpriced and marks the total as open", () => {
    const q = quote("business", { features: ["advancedApi"] });
    expect(q.lines.at(-1)?.price).toBeNull();
    expect(q.subtotal.open).toBe(true);
  });
  it("milestones always sum to the total", () => {
    for (let t = 0; t < 5000; t++) expect(splitMilestones(t).reduce((a, b) => a + b)).toBe(t);
  });
});

describe("recommendation", () => {
  it.each<[string, Partial<Scope>, PackageId]>([
    ["3 plain pages", { pages: 3 }, "launch"],
    ["6 pages: Launch tops out at 9,499", { pages: 6 }, "launch"],
    ["7 pages: Launch could reach 10,999", { pages: 7 }, "business"],
    ["analytics", { pages: 3, features: ["analytics"] }, "business"],
    ["12 pages alone", { pages: 12 }, "business"],
    ["12 pages and a CMS", { pages: 12, features: ["cms"] }, "pro"],
    ["a store", { features: ["onlineStore"] }, "ecommerce"],
    ["user logins", { features: ["userAccounts"] }, "custom"],
  ])("%s", (_, s, expected) => expect(best(s)).toBe(expected));

  it("always finds a package that meets the needs", () => {
    const all = Object.keys(PACKAGES[0].coverage) as Scope["features"];
    for (let mask = 0; mask < 1 << all.length; mask++) {
      const features = all.filter((_, i) => mask & (1 << i));
      expect(rankQuotes(scope({ features }), true)[0].blockers).toEqual([]);
    }
  });
});

describe("offer window", () => {
  it("ends at midnight India time after 31 January 2027", () => {
    expect(isOfferActive(Date.parse("2027-01-31T23:59:59+05:30"))).toBe(true);
    expect(isOfferActive(Date.parse("2027-02-01T00:00:00+05:30"))).toBe(false);
  });
  it("falls back to regular prices", () => {
    expect(quote("business", {}, false).subtotal.low).toBe(17999);
  });
});

describe("input handling", () => {
  it("round-trips a shared link", () => {
    const s = scope({ pages: 9, features: ["cms", "analytics"], landingPages: 2, care: "growth" });
    expect(paramsToScope(new URLSearchParams(scopeToParams(s, "pro")))).toEqual({ scope: s, chosen: "pro" });
  });
  it("ignores a tampered link", () => {
    expect(paramsToScope(new URLSearchParams("pages=-4&needs=free&package=x")))
      .toEqual({ scope: DEFAULT_SCOPE, chosen: null });
  });
  it("drops a client-supplied price", () => {
    const parsed = inquirySchema.parse({
      name: "Test Person", email: "t@example.com", phone: "+91 9800000000",
      packageId: "launch", scope: DEFAULT_SCOPE, total: 1,
    });
    expect(parsed).not.toHaveProperty("total");
  });
});
