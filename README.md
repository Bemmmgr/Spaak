# Spaak

A Dutch webshop for bike parts and accessories, built end to end as a portfolio project: catalogue, checkout with real payment providers in test mode, the EU withdrawal flow, discount codes, verified reviews and an admin for fulfilment. Dutch and English.

**Live demo:** [spaak.vercel.app](https://spaak.vercel.app)

**Spaak is a demo.** Nothing is sold or shipped and payments run in Stripe and PayPal test mode. The data resets every three days.

| Account | Email | Password |
| --- | --- | --- |
| Customer | `user@example.com` | `123456` |
| Admin | `admin@example.com` | `123456` |

On the public demo these two shared accounts cannot change their profile, products or users, so one visitor cannot spoil the demo for the next. Create your own account to try everything.

Test payment: card `4242 4242 4242 4242`, any future date, any CVC. For iDEAL | Wero or Klarna, approve on Stripe's test page.

## What it does

**Shopping**
- Two-level catalogue with variants (size, colour, valve…), facet filters, sorting and search; prices in integer cents throughout.
- Offers follow the EU Omnibus rule: the crossed-out price is the lowest price of the 30 days before the reduction, kept as price history per variant. Offers run in three-day rounds with a countdown.
- Discount codes (percentage, fixed, free shipping) with minimum spend, dates, total and per-customer limits; items already on offer are excluded, and the discount is spread over the lines to the cent.
- Reviews only from customers who received the product.

**Checkout and orders**
- Address book, idempotent checkout, stock reserved for a 30-minute payment window.
- Stripe Payment Element (iDEAL | Wero, Klarna, cards) with the intent created at the moment of paying, plus PayPal. Webhooks are deduplicated; a payment that arrives after an order was cancelled is recorded and can be refunded from the order page.
- Order lifecycle `PENDING_PAYMENT → PAID → SHIPPED → DELIVERED` (or `CANCELLED`) with an event log.

**Withdrawal (EU Directive 2023/2673)**
- A "Withdraw from contract here" button on every page, usable without an account, in two steps, with a confirmation email.
- Before shipping: cancel, restock and refund at once. After shipping: requested → received → refunded, including partial returns. Refunds are recorded first and use the row id as the provider's idempotency key.

**Admin**
- Work queue first: orders to ship, open returns, low stock. Shipping with carrier and tracking, returns, coupons, products (archive instead of delete once ordered), users and a monthly sales chart.

**Quality**
- Accessibility: axe reports no issues on the shop pages; skip link, visible focus, keyboard-operable menus, reduced-motion support.
- SEO: per-page titles and descriptions, `hreflang` between `/nl` and `/en`, a dynamic sitemap, robots rules, schema.org Product data and generated share images. The demo tells search engines not to index it unless `SEO_INDEXING=true`.
- 446 unit tests (Jest) on pricing, coupons, withdrawals, payments, authorisation, catalogue filters, demo data and SEO; CI runs type check, lint, tests and build on every push.

## Stack

Next.js 16 (App Router, Server Actions) · React 19 · TypeScript · Prisma 7 on Neon Postgres · Auth.js v5 · Zod · Tailwind CSS 4 with shadcn/ui · next-intl · Stripe · PayPal · Resend with React Email · Jest · Vercel

## Run it locally

```bash
npm install
cp .env.example .env          # fill in the values
npx prisma migrate dev        # create the schema
npx prisma db seed            # catalogue and demo data, relative to today
npm run dev
```

Checks: `npx tsc --noEmit`, `npm run lint`, `npm test`, `npm run build`.

For Stripe webhooks locally: `stripe listen --forward-to localhost:3000/api/webhooks/stripe`.

## Deploying (Vercel + Neon)

1. Create a Neon database; set `DATABASE_URL` (pooled) and `DIRECT_URL` (direct). Run `npx prisma migrate deploy` and `npx prisma db seed` against it once.
2. Import the repository in Vercel and add the variables from `.env.example`. Use the deployed address for `NEXT_PUBLIC_SERVER_URL`, and set `DEMO_ACCOUNTS_LOCKED=true`.
3. In Stripe (test mode), add a webhook to `https://<site>/api/webhooks/stripe` for `payment_intent.succeeded`, `payment_intent.processing`, `payment_intent.payment_failed`, `refund.updated` and `charge.refund.updated`. Put its signing secret in `STRIPE_WEBHOOK_SECRET`.
4. `vercel.json` schedules two daily jobs with `CRON_SECRET`: expiring unpaid orders and the demo reset, which only acts when a new offers round has begun.

## Known limitations

- Products still share one photo per category, so tiles show a category icon until real product photos are added.
- Order confirmation, shipping and refund emails are not built yet; the withdrawal confirmation is.
- Vercel's Hobby plan runs cron jobs once a day, so expiring unpaid orders also happens when checkout and order pages load.
- Dark mode is switched off; colours are tokens, so a dark set can be added later.
