import QuoteBuilder from "@/components/QuoteBuilder";
import { isOfferActive } from "@/lib/catalog";
import { paramsToScope } from "@/lib/schema";

export const dynamic = "force-dynamic"; // the offer date is checked on each request

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[]>> }) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(await searchParams)) params.set(key, String(value));
  const initial = paramsToScope(params);

  return (
    <>
      <p className="notice">
        Concept prototype for an internship assessment. This is not Cynbit&rsquo;s official site.{" "}
        <a href="https://cynbit.in/website-development">See the live page</a>
      </p>
      <header className="intro">
        <h1>What will your website cost?</h1>
        <p>Tell us what you need. You&rsquo;ll see the package that fits and what every part adds to the price.</p>
      </header>
      <QuoteBuilder initial={initial} offerActive={isOfferActive(Date.now())} />
    </>
  );
}
