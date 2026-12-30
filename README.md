# Scope & Quote Builder

A concept improvement for [cynbit.in/website-development](https://cynbit.in/website-development). Visitors describe the site they need. The app recommends a package and shows an itemised price, GST and milestone amounts.

Independent internship assessment work, not an official Cynbit product.

- Live demo: https://cynbit-quote-builder.vercel.app
- Technical report: [docs/REPORT.md](docs/REPORT.md)

![Prototype](docs/prototype.png)

## Run it

Needs Node 20.9 or later.

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # pricing, ranking and input tests
npm run build
```

## Deploy

Import the repository at vercel.com/new and keep the defaults. No environment variables are needed.

Set `INQUIRY_WEBHOOK_URL` to forward inquiries to a CRM or other service. Without it, the app checks inquiries but stores and sends nothing, and tells the visitor so.

## Where things are

| Path | Purpose |
| --- | --- |
| `src/lib/catalog.ts` | Prices, inclusions and offer end date. Edit this when a price changes. |
| `src/lib/quote.ts` | Totals, milestones and package ranking |
| `src/lib/schema.ts` | Input validation and shareable links |
| `src/app/api/inquiry/route.ts` | Inquiry endpoint |
| `src/components/` | Interface |
| `tests/quote.test.ts` | Tests |
