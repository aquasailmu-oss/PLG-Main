# PrimaLuxGo website (MVP)

Next.js (App Router, TypeScript), Tailwind CSS, Supabase (Postgres, admin sign-in, image storage,
Row Level Security), PayPal Checkout with a mock provider for testing, and Resend for email.

> **Before launch:** the activities and transport prices still have values marked TBC, and Private
> Guides and Concierge are placeholders. See [Activities and TBC values](#activities-and-tbc-values),
> [Transport and airport transfers](#transport-and-airport-transfers) and the
> [Go-live checklist](#go-live-checklist).

## Run it locally

Needs Node 22 or newer and Docker.

```bash
npm install
npm run db:start          # local Supabase; applies the migrations and seed on first start
npx supabase status       # shows the local URL and keys
cp .env.example .env.local
```

In `.env.local` set `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
`SUPABASE_SERVICE_ROLE_KEY` and `ADMIN_EMAILS`. Keep `PAYMENT_PROVIDER=mock`.

Create the admin user (public sign-up is switched off). Replace both values, and use the keys from
`.env.local`:

```bash
set -a; . ./.env.local; set +a
curl -X POST "$NEXT_PUBLIC_SUPABASE_URL/auth/v1/admin/users" \
  -H "apikey: $SUPABASE_SERVICE_ROLE_KEY" -H "Authorization: Bearer $SUPABASE_SERVICE_ROLE_KEY" \
  -H "Content-Type: application/json" \
  -d '{"email":"you@example.com","password":"choose-a-long-password","email_confirm":true}'
```

Then `npm run dev` and open <http://localhost:3000> (admin at `/admin`).

`npm run db:reset` wipes the local database and applies migrations and seed again. If it ends with
the API answering 503, run `docker ps -a` and start any stopped `supabase_*` container.

## Checks

| Command | Covers | Needs |
|---|---|---|
| `npm run lint`, `npm run typecheck`, `npm run build` | Code quality and production build | `build` needs a reachable Supabase |
| `npm test` | Prices, deposit rules, YouTube links, validation, PayPal adapter against a fake PayPal | Nothing |
| `npm run test:db` | Row Level Security, overselling, payment and refund idempotency | Local Supabase, Docker |
| `npm run test:e2e` | Booking and payment journeys, admin, webhook, accessibility (axe), phone layout | Local Supabase, Docker, `npx playwright install --with-deps chromium` |

The database and browser tests change data and refuse to run against anything but a local Supabase.
The browser tests expect `admin@example.test` to be allowed; they set this themselves.

## Set up Supabase (hosted)

1. Create a project at <https://supabase.com>.
2. Apply the schema and the launch content (run once from this folder):

   ```bash
   npx supabase login
   npx supabase link --project-ref YOUR_PROJECT_REF
   npx supabase db push --remote --include-seed
   ```

   Add `--dry-run` first to see what it will do. Leave out `--include-seed` if you do not want the
   sample content.
3. **Authentication > Sign In / Providers:** turn **off** "Allow new users to sign up".
4. **Authentication > Users > Add user:** create each planner with an email and a strong password,
   and tick "Auto confirm user".
5. **Project Settings > API:** copy the project URL, the anon (publishable) key and the
   service_role (secret) key into your environment variables.
6. Put the same planner emails in `ADMIN_EMAILS`. Both are required: an account that is not on the
   list cannot get in.

The migrations also create the public `item-images` storage bucket (5 MB per picture).

## Set up PayPal (sandbox)

1. At <https://developer.paypal.com> open **Apps & Credentials**, choose **Sandbox**, and create an
   app. Copy the client ID and secret.
2. In that app add a **webhook** with the URL `https://YOUR-SITE/api/webhooks/paypal` and these
   events:
   - Payment capture completed
   - Payment capture denied
   - Payment capture declined
   - Payment capture refunded

   Copy the **Webhook ID**.
3. Set `PAYMENT_PROVIDER=paypal`, `PAYPAL_ENV=sandbox`, `PAYPAL_CLIENT_ID`,
   `PAYPAL_CLIENT_SECRET` and `PAYPAL_WEBHOOK_ID`.
4. Test with a sandbox buyer account (**Testing Tools > Sandbox Accounts**):
   - Book an instant activity more than 7 days ahead and pay the 30% deposit. In
     `/admin/bookings` the booking reads `deposit paid` and the payment shows an order ID and a
     capture ID.
   - Pay by card as a guest through the card button.
   - Cancel in the PayPal window: nothing is charged and you can try again.
   - Refund the capture in the sandbox business account: the booking updates through the webhook.
   - Send a balance link from the booking page and pay it.
   - In the developer dashboard, check that webhook deliveries returned `200`.

Notes:

- PayPal must be able to reach the webhook. For local work, expose port 3000 with a public tunnel
  (in Codespaces, set the forwarded port to Public) and use that address.
- Events from PayPal's webhook **simulator** are expected to be rejected (`401`): they cannot pass
  signature verification. Test with real sandbox payments.
- Prices are charged in **EUR**. There is no currency switch. Transport prices are entered in rupees and
  converted with the rates in the price file.
- Before going live, confirm with PayPal that your Mauritius business account can accept checkout
  and card payments and how you withdraw. PayPal's
  [country list](https://developer.paypal.com/payouts/supported-features) covers payouts, not your
  specific account.

### Going live with PayPal

Create a **Live** app and a live webhook (same events), then set `PAYPAL_ENV=live` with the live
client ID, secret and webhook ID, and redeploy. In live mode the site **will not take online payment
for any item still marked "Placeholder"**: those show an enquiry form instead.

## Set up email (Resend)

1. Create an API key at <https://resend.com> and verify your sending domain.
2. Set `RESEND_API_KEY`, `EMAIL_FROM` (an address on that domain) and `ADMIN_NOTIFY_EMAIL`.

Until the domain is verified Resend only delivers to your own address. If an email cannot be sent,
the booking still goes through, and the admin shows each new payment link so you can send it by
hand.

## Deploy to Vercel

Set up Supabase first: the build reads content from it.

1. Push the repository to GitHub and import it at <https://vercel.com/new> (framework: Next.js,
   default settings).
2. Add the variables from `.env.example`. For **Production** set `PAYMENT_PROVIDER=paypal`
   (the mock is refused there).
3. Deploy. Set `NEXT_PUBLIC_SITE_URL` to the final address and redeploy.
4. Point the PayPal webhook at `https://YOUR-SITE/api/webhooks/paypal`.

- Give **Preview** deployments their own Supabase project. A preview running the mock provider lets
  anyone with the link "pay" without money.
- Vercel's deployment protection on previews blocks PayPal webhooks.
- Check that your Vercel plan permits commercial use.

## Activities and TBC values

The catalogue is Ocean (Cruises & Charters, Thrills on the Water, Beneath the Surface), Island
(Private Journeys, Nature & Adventure, Taste of Mauritius) and Sky, which is **coming soon**.

An empty value means **TBC** and the site says so. Fill them in under **Admin > Items**; the list
shows what each activity still needs.

- An activity can be paid online only when its **booking mode** is "Instant book" and it has both a
  **price** and a **price unit**. Otherwise it is "Request to book".
- Pages with any TBC value are kept out of search engines and the sitemap until complete.
- The **Mauritian Street Food Experience** is an add-on of the Guided City Tour with no page of its
  own. Give it a price and how it is charged under **Admin > Add-ons** to make it selectable. If it is included in the tour
  instead, add it to the tour's "Included" list and unpublish the add-on.

**Package:** a cruise can be booked with one thrill on the water, as a single booking. The discount is
set in one place, **Admin > Add-ons > Package discount** (percentage or fixed amount, taken off the
two together). While it is empty no saving is shown. A package is paid online only when both parts
are instant book.

## Booking details and receipts

Booking and request forms collect the full name, email, contact number with country code, NIC or
passport number, age and gender of the person booking. The ID number, age and gender are stored in
`booking_guests`, shown only on the admin booking page, and left out of emails and receipts.

Each payment received gets its own receipt (`PLG-R-<year>-000001`, no gaps), stating the currency
(EUR). The guest gets it by email and can print it from the confirmation page. It is a payment
receipt, not a VAT invoice.

## Transport and airport transfers

Every activity can add **private transport**: collect from a pickup location, take to the activity
start, bring back to the same or another place. **Airport transfers** (arrival, departure or return)
are booked on their own or added to an activity from its page or the cart. Either way it is one order,
one payment and one bill.

All transport prices live in [data/transport.json](data/transport.json) and nowhere else. It is read at
build time, so **redeploy after editing it** (`npm test` checks the file first).

| Setting | Meaning |
|---|---|
| `activities.<id>.prices.<zone>` | Rupees for the round trip from that zone |
| `activities.<id>.basis`, `airport.basis` | `per_vehicle` or `per_person` |
| `guestsPerVehicle` | Needed for per-vehicle pricing |
| `airport.fromAirport`, `airport.toAirport` | Rupees per transfer leg by zone |
| `exchangeRates` | Rupees per 1 EUR, GBP, USD. EUR is needed to charge online |
| `zones`, `hotels` | Areas the pickup search suggests; add `"Hotel name": "zone"` |

If anything needed is missing, or the drop-off is in another zone, the site shows "Price to be
confirmed by a planner" and the whole order becomes a request. The planner enters each line in the
admin before sending the payment link. An order with an airport transfer is paid online only if the
Airport Transfers item is also set to "Instant book".

## Using the admin

| Page | What you do there |
|---|---|
| Overview | Requests to confirm, balances due within 10 days, payments needing attention |
| Items | Add and edit activities, services, stays and vehicles; pictures, YouTube link, questions, add-ons, Signature Moments, blackout dates and capacity |
| Bookings | Confirm a request with a price and email the payment link; send the balance link; change status; notes |
| Offers, Add-ons, Enquiries | Manage invitations and extras; mark enquiries handled |

- **Availability:** a date is open unless you set it. A capacity is the total number of guests for
  that day; `0` blacks it out.
- **Payment links** work once, replace earlier unpaid links, and last up to 7 days.
- **Balances** are not sent automatically in this version. Use "Email balance link".
- **Refunds** are made in PayPal. Changing a booking to cancelled or refunded does not move money.

## How booking and payment work

| Item | Guest does | Payment |
|---|---|---|
| Instant activity or service | Date and guests, cart, checkout | 30% deposit, balance 7 days before; paid in full within 7 days |
| Request-only activity or service, or any unpriced line | "Request to book" | Planner prices each line, emails a link, chooses deposit, full or another amount |
| Enquiry-only items | Enquiry form | None |
| Stays | Coming soon | None |

- Prices are calculated on the server from the database. The browser sends choices, never amounts.
- The server creates the PayPal order and captures it after approval. The webhook confirms the same
  capture, and settles it if the browser closed mid-payment.
- An unpaid instant booking holds its seats for 30 minutes.
- Booking statuses: `requested`, `awaiting_payment`, `deposit_paid`, `paid`, `completed`,
  `cancelled`, `refunded`. A payment marked `review` did not match the expected amount: check it in
  PayPal.

### Adding another gateway (MIPS, MobiPaid)

Implement `PaymentProvider` from [lib/payments/types.ts](lib/payments/types.ts), return it from
[lib/payments/index.ts](lib/payments/index.ts), and, if it is not a button or redirect the panel
already knows, add a branch in
[components/payment/PaymentPanel.tsx](components/payment/PaymentPanel.tsx). Booking, links,
statuses and emails stay as they are.

## Where things are

```
app/(site)/          public pages          app/admin/        admin
app/api/             payments and webhook  components/       interface
lib/payments/        providers             lib/booking/      pricing a selection, creating bookings
supabase/migrations/ schema, functions, security              supabase/seed.sql  launch content
tests/               unit, database and browser tests
```

## Decisions made for the MVP

Where the build plan and the MVP brief differ, the brief wins.

| Topic | Decision |
|---|---|
| Source content | Activities are the owner's catalogue, with unsupplied values left TBC. Private Guides and Concierge are placeholders from plan section 17 |
| Retired samples | Sample vehicles, stays and the chauffeur transfer service are unpublished (still in the admin) |
| Stays | Coming soon, set by the Stays category status |
| Removed samples | The sample activities, add-ons, offers, FAQs and Signature Moment assignments. Occasions and offers reappear if added in the admin |
| Sky sub-categories | Helicopter, Adrenaline and Also from the air, from plan section 17.1 |
| Brand files | Logo and seal SVG masters were not supplied; the live-text components of plan 5.3 are used. Light theme, as the plan sets |
| Addresses | `/activities` with filters; the plan's `/ocean`, `/sky`, `/moments/...` addresses redirect there |
| Cart | Holds one booking at a time, matching one item per booking in the database |
| Extra tables | `add_ons`, `item_add_ons`, `offers`, `item_moments` (plan classification), `payment_events` and `rate_limits` |
| Payment columns | `payments.provider_order_id` and `provider_capture_id` hold the PayPal order and capture IDs |
| Video thumbnail | YouTube's thumbnail, fetched through our image optimiser, so the browser contacts YouTube only after play |
| Sample content | Labelled, excluded from search engines and the sitemap, no price in structured data |
| Tiers and Plan B | Not shown: nothing confirmed to put in them |

## Not in this version

Multiple languages, currency switch, guest accounts, reviews, journal, Island Atlas, the 14-chapter
immersive page, motion, automatic balance reminders, refunds from the admin, handling of PayPal
chargeback (`PAYMENT.CAPTURE.REVERSED`) events, a full Content-Security-Policy (only frames are
restricted), and analytics.

## Go-live checklist

- [ ] Fill in every TBC value and the package discount.
- [ ] Fill in `data/transport.json`.
- [ ] Replace or unpublish the placeholder services, and upload photographs.
- [ ] Add YouTube links (embedding must be allowed on each video).
- [ ] Replace the terms, privacy and cancellation text in [lib/legal.ts](lib/legal.ts) after legal review.
- [ ] Add the licence number, contact details and About text.
- [ ] Set the WhatsApp number, email sender and notification address.
- [ ] Complete the sandbox tests above, then switch to live keys and make one small real payment and refund.
- [ ] Turn on database backups in Supabase and check that public sign-up is off.
