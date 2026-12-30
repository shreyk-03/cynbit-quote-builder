# Technical report: Scope & Quote Builder

An improvement to the pricing step on cynbit.in/website-development. Site reviewed on 30 December 2026.

## 1. Problem

The page publishes 5 packages, 8 add-ons and 3 care plans, but never adds them up. To reproduce:

1. Open the inquiry form and keep **Business Website (₹9,999)**.
2. Tick **Landing page (₹2,999)** and **Payment gateway integration (₹2,499 onwards)**.
3. Look at "Selected Summary".

![Live page: two add-ons ticked, price unchanged](live-summary.jpg)

The price stays at ₹9,999. The selected scope starts at **₹15,497**, 55% more. Add-ons are listed without prices, and milestones appear only as 50%, 30% and 20%.

The form has three related gaps:

- "Additional website page" is a checkbox, so a visitor cannot say how many pages they need.
- Visitors must pick a package themselves. The cheapest-looking one is not always the cheapest: a 7-page site on Launch costs ₹7,999–₹10,999, while Business includes 7 pages for ₹9,999.
- The packages do not flag overlaps. E-commerce already includes a payment gateway, yet the add-on can still be ticked.

The likely cost is surprise when the real quote arrives, and extra back-and-forth for the sales team. I have no access to Cynbit's analytics, so that effect is a hypothesis.

## 2. Solution

![Prototype](prototype.png)

- **Needs first.** The visitor sets a page count and picks what the site must do.
- **Recommendation.** All five packages are priced for that scope. Those that cannot meet it say why.
- **Itemised estimate.** Every add-on, GST and each milestone is shown in rupees and updates at once.
- **Clear uncertainty.** Ranges stay ranges, "onwards" prices carry a +, and anything the site does not state is listed under "Ask Cynbit to confirm".
- **Shareable link.** The scope is stored in the URL, so it can be sent to a colleague. It holds no personal data.
- **Inquiry with context.** The scope and quote travel with the contact details.

## 3. Technical choices

| Choice | Reason |
| --- | --- |
| Next.js and React | Cynbit's site shows signs of using Next.js, so the feature should be easy to move across. One project holds the page and the API. |
| TypeScript | If a feature is added to the catalogue, the compiler requires every package to say whether it covers it. |
| Zod | One schema validates both shared links and API requests. |
| Plain CSS | One screen does not need a styling library. |
| Vitest | Runs the pricing tests in under a second. |

## 4. Implementation

**Catalogue.** `catalog.ts` holds all prices. For each feature, a package is marked `included`, `addon`, `no` or `confirm`. The last covers details the site does not publish, such as the E-commerce page count.

**Ranking.** Packages that miss a need go last. Fully published packages come before those with points to confirm. The rest are ordered by the *upper* end of their price, so a wide add-on range cannot make a small package look cheaper than it may turn out to be.

**Milestones.** Amounts are rounded to whole rupees and the last one takes the remainder, so the three always equal the total.

**Offer date.** The server checks the date on each request. From 1 February 2027, India time, regular prices apply without a code change.

**API.** `POST /api/inquiry` validates the input and calculates the price again. The browser never sends a price, so it cannot be tampered with. A package that does not meet the scope is rejected. A hidden field catches simple bots. Valid inquiries go to `INQUIRY_WEBHOOK_URL` if it is set.

**Accessibility.** Native inputs, grouped labels, visible focus, announced price changes, and focus that moves to the first invalid field.

## 5. Results

| Check | Result |
| --- | --- |
| Same selection as section 1 | Live page: ₹9,999. Prototype: ₹15,497+ |
| Automated tests | 20 of 20 pass |
| Feature combinations | All 4,096 lead to a package that meets the need |
| Browser run in Chrome | Estimate, reload from link, form errors and submission work |
| API | Valid 200, bad input 400, unsuitable package 422 |
| 375 px wide screen | No sideways scrolling |

These show that the feature works, not that it raises conversion. To test that, run it against the current form and compare completed inquiries per visitor and how often the final quote differs from the first estimate.

## 6. Assumptions and limits

- Business lists CMS as "Optional" without a price. I used the add-on rate, ₹2,999 onwards.
- GST is set at 18% and can be switched off. Cynbit should confirm the rate that applies.
- The number of offer slots left is not public, so the app only states the 10-project limit.
- Inquiries are not stored in the demo, and forwarding has not been tested against a real CRM.
- Before real use, add rate limiting to the API and move prices to a CMS or database if non-developers will edit them.

## 7. Also noticed

- A newsletter pop-up covered the home page within seconds of loading, before I had interacted with it.
- On first load, the area below the header was briefly blank on the home, contact and services pages while content animated in.
