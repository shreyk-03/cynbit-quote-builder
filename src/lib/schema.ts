import { z } from "zod";
import { CARE_PLANS, FEATURE_IDS, PACKAGES, type CareId, type Feature, type PackageId } from "./catalog";
import { DEFAULT_SCOPE, type Scope } from "./quote";

export const MAX_PAGES = 20;
export const MAX_LANDING = 5;

const packageId = z.enum(PACKAGES.map((p) => p.id) as [PackageId, ...PackageId[]]);

export const scopeSchema = z.object({
  pages: z.number().int().min(1).max(MAX_PAGES),
  features: z.array(z.enum(FEATURE_IDS as [Feature, ...Feature[]])).max(FEATURE_IDS.length)
    .transform((f) => [...new Set(f)]),
  landingPages: z.number().int().min(0).max(MAX_LANDING),
  care: z.enum(CARE_PLANS.map((c) => c.id) as [CareId, ...CareId[]]),
  gst: z.boolean(),
});

// There is no price field: the server works the price out again from the scope.
export const inquirySchema = z.object({
  name: z.string().trim().min(2, "Enter your full name").max(100),
  email: z.email("Enter a valid email address").max(200),
  phone: z.string().trim().regex(/^\+?[\d\s-]{10,16}$/, "Enter a phone number with at least 10 digits"),
  notes: z.string().trim().max(2000).default(""),
  website: z.string().max(200).default(""), // honeypot, hidden from people
  packageId,
  scope: scopeSchema,
});

export function scopeToParams(scope: Scope, chosen: PackageId | null): string {
  const p = new URLSearchParams({ pages: String(scope.pages) });
  if (scope.features.length) p.set("needs", scope.features.join(","));
  if (scope.landingPages) p.set("landing", String(scope.landingPages));
  if (scope.care !== "none") p.set("care", scope.care);
  if (!scope.gst) p.set("gst", "0");
  if (chosen) p.set("package", chosen);
  return p.toString();
}

/** Reads a shared link. Anything invalid falls back to the default scope. */
export function paramsToScope(p: URLSearchParams): { scope: Scope; chosen: PackageId | null } {
  const parsed = scopeSchema.safeParse({
    pages: Number(p.get("pages") ?? DEFAULT_SCOPE.pages),
    features: p.get("needs")?.split(",") ?? [],
    landingPages: Number(p.get("landing") ?? 0),
    care: p.get("care") ?? "none",
    gst: p.get("gst") !== "0",
  });
  const chosen = packageId.safeParse(p.get("package"));
  return { scope: parsed.success ? parsed.data : DEFAULT_SCOPE, chosen: chosen.success ? chosen.data : null };
}
