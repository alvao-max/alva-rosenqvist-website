# Stripe integration: what's left to do

This file is the single source of truth for finishing card payments on alvarosenqvist.art.

Until the two values in `data.js` are filled in, checkout keeps working exactly as before (a purchase *request*, no payment taken). As soon as they are filled in, step 4 of checkout becomes **Payment** with Stripe's card form.

## Values to Replace

The following values are placeholders and must be updated before going live.

**Files containing placeholders:**
- [data.js](data.js)
- [stripe-worker/worker.js](stripe-worker/worker.js)

| Field | Current Value | What to Set |
|-------|--------------|-------------|
| `stripe.publishableKey` (data.js) | `""` | Your publishable key from https://dashboard.stripe.com/apikeys. Starts with `pk_test_` (testing) or `pk_live_` (real money). It is meant to be public, so it is fine in the repo. |
| `stripe.endpoint` (data.js) | `""` | The address of your Cloudflare worker, e.g. `https://alva-checkout.yourname.workers.dev`. |
| `mode` (worker.js) | `payment` | Correct already: original works are one-time purchases. Only change to `subscription` if you ever sell something recurring. |
| `return_url` (worker.js) | `https://alvarosenqvist.art/?session_id={CHECKOUT_SESSION_ID}` | Already your real site; the buyer comes back to the wall and sees "Thank you. The work is yours". Built from the site the buyer came from, so the GitHub Pages address works too. Keep `{CHECKOUT_SESSION_ID}`. |
| `line_items` (worker.js, `WORKS` list) | `price_data` in EUR: Saudade 110000 cents (€1 100), Caught in the moment 83000 cents (€830) | Fine as is. If you prefer Products/Prices in the Stripe Dashboard (https://dashboard.stripe.com/products), paste each Price ID (`price_...`) into that work's `price: ''`. **When a price changes, update both `data.js` (what the site shows) and `WORKS` in worker.js (what Stripe charges).** A new work for sale needs a line in `WORKS` with the same `id` as in data.js. |

The secret key (`sk_test_...` / `sk_live_...`) is **never** put in any file. Don't put any keys in code. See https://docs.stripe.com/keys-best-practices.

## Configured Parameters

These parameters were configured in Checkout Studio and are already set correctly.

**Files containing these parameters:**
- [stripe-worker/worker.js](stripe-worker/worker.js) (server: Checkout Session)
- [app.js](app.js) (client: appearance and form setup, search for `APPEARANCE`)

| Parameter | Value |
|-----------|-------|
| ui_mode | `form` |
| billing_address_collection | `auto` |
| phone_number_collection | `{ enabled: false }` |
| automatic_tax | `{ enabled: false }` |
| submit_type | `auto` |
| name_collection | `{ individual: { enabled: true, optional: true } }` |
| saved_payment_method_options | `{ payment_method_save: "enabled" }` |
| integration_identifier | `custom_embedded_web_0001` |
| payment_method_collection | `always`, sent only for subscriptions (this site uses `payment`, so it is left out) |
| Stripe API version | `2026-03-25.dahlia` |
| Stripe.js | `https://js.stripe.com/dahlia/stripe.js`, loaded in `<head>` of index.html |
| Appearance | theme `night`, labels `auto`, inputs `spaced`, borderRadius 4px, colorBackground #ffffff, colorDanger #960d28, colorPrimary #000000, colorSuccess #6a907a, colorText #30313d, fontSizeBase 16px, spacingUnit 4px |

## Setup steps (about 15 minutes)

GitHub Pages can only serve files, it can't keep a secret key. So a tiny free "worker" on Cloudflare does the one thing that needs the secret: it asks Stripe to start a payment.

1. **Stripe account.** Sign up or log in at https://dashboard.stripe.com. Stay in **test mode** first. Copy the **publishable key** (`pk_test_...`) and the **secret key** (`sk_test_...`) from https://dashboard.stripe.com/test/apikeys.
2. **Cloudflare account.** Sign up free at https://dash.cloudflare.com.
3. **Create the worker.** Workers & Pages → Create → Create Worker → name it `alva-checkout` → Deploy. Then **Edit code**, delete what's there, paste the whole of [stripe-worker/worker.js](stripe-worker/worker.js), and click **Deploy**.
4. **Add the secret key.** In the worker: Settings → Variables and Secrets → Add → type **Secret**, name `STRIPE_SECRET_KEY`, value your `sk_test_...` key → Deploy.
5. **Copy the worker address** shown on its page, e.g. `https://alva-checkout.yourname.workers.dev`.
6. **Fill in data.js** on GitHub (or send both values to Claude): `stripe: { publishableKey: "pk_test_...", endpoint: "https://alva-checkout.yourname.workers.dev" }`.
7. **Test** with the cards below on https://alvarosenqvist.art.
8. **Go live:** switch Stripe to live mode, activate your account (business and bank details), then replace the secret in Cloudflare with `sk_live_...` and the publishable key in data.js with `pk_live_...`.

Optional: if you test from somewhere other than alvarosenqvist.art or alvao-max.github.io, add a worker variable `ALLOWED_ORIGINS` with a comma-separated list of site addresses.

Terminal alternative to steps 3–4: `cd stripe-worker && npx wrangler deploy && npx wrangler secret put STRIPE_SECRET_KEY`.

## Project structure (new and changed files)

```
stripe-worker/worker.js     the server endpoint (Cloudflare Worker), no dependencies
stripe-worker/wrangler.toml only for deploying from a terminal
data.js                     stripe.publishableKey + stripe.endpoint (empty = no payments)
index.html                  Stripe.js in <head>; Payment step with <div id="checkout-form">
app.js                      starts the payment, mounts the form, shows the thank-you page
style.css                   the white card the payment form sits in
```

## How it works

1. A visitor adds works to the cart and goes through checkout: The work → Collector → Delivery → **Payment**.
2. On the Payment step the site sends the cart (work ids only) plus the collector and delivery details to the worker.
3. The worker looks up the real prices itself (the browser can't change them), asks Stripe for a Checkout Session with the settings above, and returns its `client_secret`.
4. The site shows Stripe's card form (it lives in a Stripe frame; card numbers never reach this site).
5. After paying, Stripe sends the buyer back to `alvarosenqvist.art/?session_id=...`. The site asks the worker whether the session is complete, empties the cart and shows "Thank you. The work is yours".
6. You get the payment in the Stripe Dashboard, with the buyer's name, phone, country, delivery choice, address, certificate name and viewing wish in the payment's **metadata**. Stripe emails the buyer a receipt if receipts are turned on (Settings → Customer emails).

Shipping is not charged in Stripe: the buyer pays for the work, and you quote shipping separately, as the site already says.

## Test cards (test mode only)

| Card | Result |
|------|--------|
| 4242 4242 4242 4242 | Payment succeeds |
| 4000 0025 0000 3155 | Asks for 3D Secure authentication |
| 4000 0000 0000 9995 | Declined (insufficient funds) |

Use any future expiry date, any 3-digit CVC and any postcode. More: https://docs.stripe.com/testing

## Next steps

- **Mark sold works.** The site doesn't change a work to "sold" by itself. After a sale, set its `status` to sold in data.js and remove it from `WORKS` in worker.js so it can't be bought twice.
- **Payment notifications.** Turn on email notifications for successful payments in Stripe (Settings → Communication preferences) so you hear about every sale.
- **Webhook (optional, later).** For automatic follow-up (e.g. marking works sold), add a `checkout.session.completed` webhook at https://dashboard.stripe.com/workbench/webhooks pointing to the worker.
- **Prices.** Keep data.js and the `WORKS` list in worker.js in step whenever a price changes.

## Resources

- Stripe support: https://support.stripe.com
- Stripe MCP (lets an AI assistant work with your Stripe account): https://docs.stripe.com/mcp
- Cloudflare Workers docs: https://developers.cloudflare.com/workers/
