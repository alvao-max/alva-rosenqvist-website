# Stripe integration: what's left to do

This file is the single source of truth for finishing card payments on alvarosenqvist.art.

The site uses **Stripe's hosted payment page**: on the last checkout step the buyer presses **Pay securely**, goes to Stripe's own page to pay, and comes back to the wall. Until `endpoint` in `data.js` is filled in, checkout keeps working as before (a purchase *request*, no payment taken).

You're going **live directly** (real money, no test mode).

## Values to Replace

The following values are placeholders and must be updated before going live.

**Files containing placeholders:**
- [data.js](data.js)

| Field | Current Value | What to Set |
|-------|--------------|-------------|
| `stripe.endpoint` (data.js) | `""` | The address of your Cloudflare worker, e.g. `https://alva-checkout.yourname.workers.dev`. Send it to Claude, or edit data.js on GitHub. |

Already set to real values (no change needed), in [stripe-worker/worker.js](stripe-worker/worker.js):

| Field | Value | Notes |
|-------|-------|-------|
| mode | `payment` | Original works are one-time purchases. |
| success_url | `https://alvarosenqvist.art/?session_id={CHECKOUT_SESSION_ID}` | Buyer returns to the wall and sees "Thank you. The work is yours". |
| cancel_url | `https://alvarosenqvist.art/?checkout=cancel` | Buyer returns to the wall with the cart open. |
| line_items | `price_data` in EUR: Saudade 110000 cents (€1 100), Caught in the moment 83000 cents (€830) | Set in the `WORKS` list. If you'd rather use Products in the Stripe Dashboard (https://dashboard.stripe.com/products), paste each Price ID (`price_...`) into that work's `price: ''`. **When a price changes, update both data.js (what the site shows) and `WORKS` in worker.js (what Stripe charges).** |

Both addresses are built from the site the buyer came from, so the GitHub Pages address (alvao-max.github.io) works too.

Your secret key (`sk_live_...`) is **never** put in any file and never sent to anyone. Don't put any keys in code. See https://docs.stripe.com/keys-best-practices. With the hosted page you don't need the publishable key at all.

## Configured Parameters

These parameters were configured in Checkout Studio and are already set correctly.

**Files containing these parameters:**
- [stripe-worker/worker.js](stripe-worker/worker.js)

| Parameter | Value |
|-----------|-------|
| ui_mode | `hosted_page` |
| billing_address_collection | `auto` |
| phone_number_collection | `{ enabled: true }` |
| automatic_tax | `{ enabled: false }` |
| allow_promotion_codes | `false` |
| submit_type | `auto` |
| integration_identifier | `hosted_web_0001` |
| origin_context | `web` |
| payment_method_collection | `always`, sent only for subscriptions (this site uses `payment`, so it is left out) |

No API version is set in code, so Stripe uses your account's default version. `hosted_page` needs a recent API version (new accounts have one). If Stripe ever answers that `hosted_page` is invalid, change it to `hosted` in worker.js.

Also kept from the site's own setup: `customer_email` (from the Collector step) and `metadata` (the buyer's details, see below).

## Setup steps (about 15 minutes)

GitHub Pages can only serve files and can't keep a secret key. So a tiny free "worker" on Cloudflare does the one thing that needs the secret: it asks Stripe to open a payment page.

1. **Activate Stripe for live payments.** At https://dashboard.stripe.com, complete your business details and bank account (Settings → Business), so Stripe can pay out to you.
2. **Copy your live secret key.** Make sure test mode is OFF, then go to https://dashboard.stripe.com/apikeys and reveal the **Secret key** (`sk_live_...`). Keep it to yourself.
3. **Cloudflare account.** Sign up free at https://dash.cloudflare.com.
4. **Create the worker.** Workers & Pages → Create → Create Worker → name it `alva-checkout` → Deploy. Then **Edit code**, delete what's there, paste the whole of [stripe-worker/worker.js](stripe-worker/worker.js), and click **Deploy**.
5. **Add the secret key.** In the worker: Settings → Variables and Secrets → Add → type **Secret**, name `STRIPE_SECRET_KEY`, value your `sk_live_...` key → Deploy.
6. **Copy the worker's address** from its page, e.g. `https://alva-checkout.yourname.workers.dev`, and send it to Claude (or put it in data.js as `stripe: { endpoint: "..." }`).
7. **Check it with one real purchase.** Temporarily lower a price to e.g. €1 (in data.js *and* the worker's `WORKS`), buy it with your own card, check the payment shows in Stripe, then refund it (Payments → the payment → Refund) and set the price back. Or ask Claude to do the price switch for you.
8. **Receipts and notifications.** Settings → Customer emails: turn on receipts for successful payments. Settings → Communication preferences: turn on email for successful payments, so you hear about every sale.

Terminal alternative to steps 4–5: `cd stripe-worker && npx wrangler deploy && npx wrangler secret put STRIPE_SECRET_KEY`.

Optional: if checkout is used from a site address other than alvarosenqvist.art, www.alvarosenqvist.art or alvao-max.github.io, add a worker variable `ALLOWED_ORIGINS` with a comma-separated list of addresses.

## Project structure (new and changed files)

```
stripe-worker/worker.js     the server endpoint (Cloudflare Worker), no dependencies
stripe-worker/wrangler.toml only for deploying from a terminal
data.js                     stripe.endpoint (empty = no payments, request flow instead)
index.html                  Payment step text
app.js                      "Pay securely" sends the buyer to Stripe; thank-you page on return
```

## How it works

1. A visitor adds works to the cart and goes through checkout: The work → Collector → Delivery → **Payment**.
2. Pressing **Pay securely** sends the cart (work ids only) plus the collector and delivery details to the worker.
3. The worker looks up the real prices itself (the browser can't change them), creates a Checkout Session with the settings above, and returns Stripe's payment page address.
4. The buyer pays on Stripe's page (Stripe also asks for their phone and, when needed, billing address).
5. After paying, Stripe sends them back to `alvarosenqvist.art/?session_id=...`. The site asks the worker whether the payment is complete, empties the cart and shows "Thank you. The work is yours". If they cancel, they come back with the cart open.
6. In the Stripe Dashboard (Payments → click a payment → Metadata) each payment carries the buyer's name, phone, country, delivery choice, address, delivery window, certificate name and viewing wish in its **metadata**.

Shipping is not charged in Stripe: the buyer pays for the work, and you quote shipping separately, as the site already says.

## Testing

You chose to go live directly, so test with one small real purchase and a refund (step 7). If you ever want to try things without real money: switch the Dashboard to test mode, put an `sk_test_...` key in the worker instead, and pay with card 4242 4242 4242 4242 (any future date, any CVC). More test cards: https://docs.stripe.com/testing. Remember to put the `sk_live_...` key back afterwards.

## Next steps

- **Mark sold works.** The site doesn't mark a work sold by itself. After a sale, set its `status` to sold in data.js and remove it from `WORKS` in worker.js so it can't be bought twice (Claude can do both).
- **Webhook (optional, later).** For automatic follow-up such as marking works sold, add a `checkout.session.completed` webhook at https://dashboard.stripe.com/workbench/webhooks pointing to the worker.
- **New works for sale.** Add them to data.js with a price, and add a line with the same `id` to `WORKS` in worker.js.

## Resources

- Stripe support: https://support.stripe.com
- Stripe MCP (lets an AI assistant work with your Stripe account): https://docs.stripe.com/mcp
- Cloudflare Workers docs: https://developers.cloudflare.com/workers/
