# Spaak

A Dutch webshop for bike parts, built end to end: catalogue, checkout with Stripe and PayPal, the EU withdrawal flow, discount codes, verified reviews and an admin for fulfilment. Dutch and English.

**Live demo: [spaak.vercel.app](https://spaak.vercel.app)**. Nothing is sold or shipped, payments run in test mode, and the data resets every three days.

| | Email | Password |
| --- | --- | --- |
| Customer | `user@example.com` | `123456` |
| Admin | `admin@example.com` | `123456` |

These shared accounts cannot change their profile, products or users; sign up to try everything. Test card: `4242 4242 4242 4242`, any future date and CVC.

## Highlights

- **Payments**: Stripe Payment Element (iDEAL | Wero, Klarna, cards) with the PaymentIntent created at pay time, and PayPal. Idempotent checkout, stock held for 30 minutes, deduplicated webhooks, and late payments on cancelled orders caught for refund.
- **EU withdrawal (Directive 2023/2673)**: a "Withdraw from contract here" button on every page that works without an account, in two steps, with a confirmation email. Refunds immediately before shipping, after the return arrives otherwise, partial returns included.
- **Pricing rules**: integer-cent maths, VAT after discounts, coupons spread over order lines to the cent and kept off reduced items, and Omnibus "was" prices (the lowest price of the previous 30 days) from per-variant price history.
- **Admin**: work queue first (to ship, open returns, low stock), shipping with carrier and tracking, returns, coupons, products and users.
- **Quality**: 446 unit tests, CI on every push, no axe issues on the shop pages, `hreflang`, sitemap and schema.org product data (the demo asks search engines not to index it).

## Stack

Next.js 16 (App Router, Server Actions) · React 19 · TypeScript · Prisma 7 · Neon Postgres · Auth.js v5 · Zod · Tailwind CSS 4 · shadcn/ui · next-intl · Stripe · PayPal · Resend · Jest · Vercel

## Run locally

```bash
npm install
cp .env.example .env      # fill in the values
npx prisma migrate dev
npx prisma db seed        # catalogue and demo data, dated relative to today
npm run dev
```

Checks: `npx tsc --noEmit`, `npm run lint`, `npm test`, `npm run build`. Local Stripe webhooks: `stripe listen --forward-to localhost:3000/api/webhooks/stripe`.

## Deploy

Vercel with Neon. Set the variables from `.env.example` (with `DEMO_ACCOUNTS_LOCKED=true` for a public demo), run `prisma migrate deploy` and `prisma db seed` against the production database once, and point a Stripe test-mode webhook at `/api/webhooks/stripe` for the `payment_intent.*` and refund events. `vercel.json` schedules two daily jobs protected by `CRON_SECRET`: expiring unpaid orders, and the demo reset, which acts once per three-day offers round.

## Known limitations

- Products share one photo per category, so tiles show a category icon for now.
- Order, shipping and refund emails are not built yet; the withdrawal confirmation is.
- Dark mode is off; colours are tokens, so a dark set can be added.
