import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { isOfferActive, PACKAGES } from "@/lib/catalog";
import { quoteFor } from "@/lib/quote";
import { inquirySchema } from "@/lib/schema";

export async function POST(request: Request) {
  const parsed = inquirySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const issue of parsed.error.issues) errors[String(issue.path[0] ?? "form")] ??= issue.message;
    return NextResponse.json({ errors }, { status: 400 });
  }

  const { website, packageId, scope, ...contact } = parsed.data;
  const reference = `CQ-${randomUUID().slice(0, 8).toUpperCase()}`;

  // A filled honeypot means a bot. Answer normally so it learns nothing.
  if (website) return NextResponse.json({ reference, delivered: false });

  // Price the scope again here. The browser never sends a price.
  const quote = quoteFor(PACKAGES.find((p) => p.id === packageId)!, scope, isOfferActive(Date.now()));
  if (quote.blockers.length) {
    return NextResponse.json(
      { errors: { form: `${quote.packageName} does not cover: ${quote.blockers.join(", ")}.` } },
      { status: 422 },
    );
  }

  const url = process.env.INQUIRY_WEBHOOK_URL;
  if (!url) return NextResponse.json({ reference, delivered: false });

  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reference, contact, scope, quote }),
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) throw new Error(`Webhook answered ${res.status}`);
  } catch (error) {
    console.error("Inquiry delivery failed", reference, error);
    return NextResponse.json({ errors: { form: "We could not send your inquiry. Please try again." } }, { status: 502 });
  }
  return NextResponse.json({ reference, delivered: true });
}
