// Prices and inclusions as published on cynbit.in/website-development (read 30 Dec 2026).
// This is the only file to edit when a price changes.

export const FEATURES = {
  onlineStore: "Online store with cart and checkout",
  userAccounts: "User logins or a custom workflow",
  onlinePayments: "Take payments online",
  cms: "Edit content or a blog yourself",
  analytics: "Visitor analytics",
  integrations: "Connect other tools",
  advancedSeo: "Advanced SEO",
  animations: "Advanced animations",
  whatsappAutomation: "WhatsApp automation",
  advancedApi: "Advanced API integration",
  redesign: "Redesign an existing site",
  migration: "Migrate an existing site",
} as const;

export type Feature = keyof typeof FEATURES;
export const FEATURE_IDS = Object.keys(FEATURES) as Feature[];

// included: in the package. addon: sold separately. no: published as not offered.
// confirm: the site does not say, so we tell the visitor instead of guessing.
export type Coverage = "included" | "addon" | "no" | "confirm";

export type PackageId = "launch" | "business" | "pro" | "ecommerce" | "custom";

export interface Package {
  id: PackageId;
  name: string;
  offer: number;
  regular: number;
  openEnded: boolean; // published as "₹35,000+"
  pages: number | null; // null: page count is not published
  coverage: Record<Feature, Coverage>;
}

const extras = {
  whatsappAutomation: "addon",
  redesign: "addon",
  migration: "addon",
} as const;

export const PACKAGES: Package[] = [
  {
    id: "launch", name: "Launch Website", offer: 4999, regular: 9999, openEnded: false, pages: 3,
    coverage: {
      onlineStore: "no", userAccounts: "no", onlinePayments: "addon", cms: "addon", analytics: "no",
      integrations: "no", advancedSeo: "no", animations: "no", advancedApi: "addon", ...extras,
    },
  },
  {
    id: "business", name: "Business Website", offer: 9999, regular: 17999, openEnded: false, pages: 7,
    coverage: {
      onlineStore: "no", userAccounts: "no", onlinePayments: "addon",
      cms: "addon", // published as "Optional"; priced here at the CMS add-on rate
      analytics: "included", integrations: "included", advancedSeo: "no", animations: "no",
      advancedApi: "addon", ...extras,
    },
  },
  {
    id: "pro", name: "Business Pro", offer: 19999, regular: 29999, openEnded: false, pages: 12,
    coverage: {
      onlineStore: "no", userAccounts: "no", onlinePayments: "addon", cms: "included", analytics: "included",
      integrations: "included", advancedSeo: "included", animations: "included", advancedApi: "addon", ...extras,
    },
  },
  {
    id: "ecommerce", name: "E-commerce Website", offer: 24999, regular: 39999, openEnded: false, pages: null,
    coverage: {
      onlineStore: "included", userAccounts: "no", onlinePayments: "included", cms: "addon", analytics: "confirm",
      integrations: "confirm", advancedSeo: "confirm", animations: "confirm", advancedApi: "addon", ...extras,
    },
  },
  {
    id: "custom", name: "Custom Web Application", offer: 35000, regular: 59999, openEnded: true, pages: null,
    coverage: {
      onlineStore: "confirm", userAccounts: "included", onlinePayments: "confirm", cms: "confirm", analytics: "confirm",
      integrations: "included", advancedSeo: "confirm", animations: "confirm", advancedApi: "included", ...extras,
    },
  },
];

// max: null means the site says "onwards". price: null means "custom quote".
export interface Rate { min: number; max: number | null }
export const EXTRA_PAGE: Rate = { min: 750, max: 1500 };
export const LANDING_PAGE: Rate = { min: 2999, max: 2999 };
export const ADDON_RATES: Partial<Record<Feature, Rate | null>> = {
  onlinePayments: { min: 2499, max: null },
  cms: { min: 2999, max: null },
  whatsappAutomation: { min: 2999, max: null },
  redesign: { min: 4999, max: null },
  migration: { min: 1999, max: null },
  advancedApi: null,
};

export const CARE_PLANS = [
  { id: "none", name: "No care plan", monthly: 0 },
  { id: "basic", name: "Basic Care", monthly: 499 },
  { id: "growth", name: "Growth Care", monthly: 999 },
  { id: "priority", name: "Priority Care", monthly: 1999 },
] as const;
export type CareId = (typeof CARE_PLANS)[number]["id"];

export const GST_RATE = 0.18;
export const MILESTONES = ["Project confirmation (50%)", "Design approval (30%)", "Before deployment (20%)"];

// The offer runs to the end of 31 January 2027, India time.
const OFFER_ENDS = Date.parse("2027-02-01T00:00:00+05:30");
export const isOfferActive = (now: number) => now < OFFER_ENDS;
