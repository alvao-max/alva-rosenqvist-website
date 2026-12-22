// Stripe checkout endpoint for alvarosenqvist.art (Cloudflare Worker).
// GitHub Pages only serves static files, so this tiny worker is the "server" that
// talks to Stripe with the secret key. Don't put any keys in code.
// See https://docs.stripe.com/keys-best-practices.
// Set the secret in Cloudflare: Worker > Settings > Variables and Secrets > STRIPE_SECRET_KEY.
//
// POST /create-checkout-session  body {items:["untitled-hand", ...], email, meta:{...}}
//   -> {url}  (the site sends the buyer to Stripe's own payment page)
// GET  /session-status?session_id=cs_...  -> {status, payment_status, email}

// No Stripe-Version header is sent, so Stripe uses your account's default API version.

// Prices are decided HERE, never by the browser. Amounts are in cents (EUR).
// To use Price IDs from the Stripe Dashboard instead, fill in `price` (e.g. "price_123")
// and the amount/name below are ignored for that work.
const WORKS = {
  'untitled-hand':        { name: 'Saudade, original oil on canvas, 80 × 80 cm',              amount: 110000, price: '', image: 'img/untitled-hand-2.jpg' },
  'caught-in-the-moment': { name: 'Caught in the moment, original oil on canvas, 89 × 116 cm', amount: 83000,  price: '', image: 'img/caught-in-the-moment.jpg' },
  'let-go-with-love':     { name: 'Let go with love, original oil on canvas, 80 × 100 cm',     amount: 55000,  price: '', image: 'img/let-go-with-love.jpg' },
};
const CURRENCY = 'eur';

// Sites allowed to start a checkout (the site itself, and its GitHub Pages address).
const DEFAULT_ORIGINS = ['https://alvarosenqvist.art', 'https://www.alvarosenqvist.art', 'https://alvao-max.github.io'];
// The page Stripe sends the buyer back to after paying.
const SITE_PATH = { 'https://alvao-max.github.io': '/alva-rosenqvist-website/' };

export default {
  async fetch(req, env) {
    const origins = env.ALLOWED_ORIGINS ? env.ALLOWED_ORIGINS.split(',').map(s => s.trim()) : DEFAULT_ORIGINS;
    const origin = req.headers.get('Origin') || '';
    const okOrigin = origins.includes(origin);
    const cors = { 'Access-Control-Allow-Origin': okOrigin ? origin : origins[0], 'Access-Control-Allow-Methods': 'GET, POST, OPTIONS', 'Access-Control-Allow-Headers': 'Content-Type', 'Vary': 'Origin' };
    const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
    if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (!env.STRIPE_SECRET_KEY) return json({ error: 'STRIPE_SECRET_KEY is not set on the worker.' }, 500);
    const url = new URL(req.url);

    if (req.method === 'POST' && url.pathname.endsWith('/create-checkout-session')) {
      if (!okOrigin) return json({ error: 'Origin not allowed' }, 403);
      let body = {};
      try { body = await req.json(); } catch (e) {}
      const ids = [...new Set(Array.isArray(body.items) ? body.items : [])].filter(id => WORKS[id]);
      if (!ids.length) return json({ error: 'No purchasable works in the cart.' }, 400);
      const site = origin + (SITE_PATH[origin] || '/');

      const mode = 'payment'; // one-time purchase of original works
      const params = {
        // configured in Checkout Studio (fixed_by_ui)
        ui_mode: 'hosted_page',   // if Stripe ever rejects this, use 'hosted' (older API versions)
        billing_address_collection: 'auto',
        phone_number_collection: { enabled: true },
        automatic_tax: { enabled: false },
        allow_promotion_codes: false,
        submit_type: 'auto',
        integration_identifier: 'hosted_web_0001',
        origin_context: 'web',
        // this site's values
        mode,
        success_url: site + '?session_id={CHECKOUT_SESSION_ID}',
        cancel_url: site + '?checkout=cancel',
        line_items: ids.map(id => {
          const w = WORKS[id];
          return w.price ? { price: w.price, quantity: 1 }
            : { quantity: 1, price_data: { currency: CURRENCY, unit_amount: w.amount, product_data: { name: w.name, images: [new URL(w.image, 'https://alvarosenqvist.art/').href], metadata: { work_id: id } } } };
        }),
        metadata: clean({ works: ids.join(', '), ...(body.meta || {}) }),
      };
      // copy the details onto the payment too, so they show on the payment's page in the Stripe Dashboard
      if (mode === 'payment') params.payment_intent_data = { metadata: params.metadata };
      if (mode === 'subscription') params.payment_method_collection = 'always'; // only for subscriptions
      if (typeof body.email === 'string' && /^\S+@\S+\.\S+$/.test(body.email)) params.customer_email = body.email;

      const r = await stripe(env, 'POST', 'checkout/sessions', params);
      if (!r.ok) return json({ error: r.data.error?.message || 'Stripe error' }, 502);
      return json({ url: r.data.url });
    }

    if (req.method === 'GET' && url.pathname.endsWith('/session-status')) {
      const id = url.searchParams.get('session_id') || '';
      if (!/^cs_[A-Za-z0-9_]+$/.test(id)) return json({ error: 'Bad session id' }, 400);
      const r = await stripe(env, 'GET', 'checkout/sessions/' + id);
      if (!r.ok) return json({ error: r.data.error?.message || 'Stripe error' }, 502);
      return json({ status: r.data.status, payment_status: r.data.payment_status, email: r.data.customer_details?.email || '' });
    }
    return json({ error: 'Not found' }, 404);
  },
};

// Metadata: up to 50 short text values (Stripe's limit is 500 characters each).
function clean(m) {
  const out = {};
  Object.entries(m).slice(0, 40).forEach(([k, v]) => { if (v !== '' && v != null) out[String(k).slice(0, 40)] = String(v).slice(0, 500); });
  return out;
}

async function stripe(env, method, path, params) {
  const res = await fetch('https://api.stripe.com/v1/' + path, {
    method,
    headers: { Authorization: 'Bearer ' + env.STRIPE_SECRET_KEY, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: params ? form(params) : undefined,
  });
  return { ok: res.ok, data: await res.json() };
}

// Stripe's API takes nested form fields: line_items[0][price_data][currency]=eur
function form(obj, prefix = '', out = new URLSearchParams()) {
  for (const [k, v] of Object.entries(obj)) {
    const key = prefix ? `${prefix}[${k}]` : k;
    if (v === undefined || v === null) continue;
    if (typeof v === 'object') form(v, key, out);
    else out.append(key, String(v));
  }
  return out;
}
