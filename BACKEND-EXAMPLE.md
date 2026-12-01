# Backend example — Stripe Checkout + Webhooks (Node/Express)

> Optional but recommended for production. Deploy to Vercel / Cloudflare Workers /
> Render / Fly.io. Keep `STRIPE_SECRET_KEY` and `STRIPE_WEBHOOK_SECRET` as **environment
> variables only** — never in git. The WorkBuddy cloud-function service was unavailable
> at build time; this is provider-agnostic and works on any Node host.

## package.json
```json
{
  "name": "riderbank-billing",
  "version": "1.0.0",
  "type": "module",
  "scripts": { "start": "node server.js" },
  "dependencies": {
    "express": "^4.18.2",
    "stripe": "^17.0.0"
  }
}
```

## server.js
```js
import express from "express";
import Stripe from "stripe";

const app = express();
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY); // sk_test_... / sk_live_...

const PRICES = {
  starter: process.env.PRICE_STARTER,   // price_...
  pro:     process.env.PRICE_PRO,
  flex:    process.env.PRICE_FLEX
};
const ORIGIN = process.env.PUBLIC_ORIGIN; // https://www.riderbank.space

app.use(express.json());

// 1) Create a subscription Checkout Session (secret key stays server-side)
app.post("/api/checkout", async (req, res) => {
  try {
    const { plan, email, ownerId } = req.body;
    const price = PRICES[plan];
    if (!price) return res.status(400).json({ error: "unknown plan" });

    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      line_items: [{ price, quantity: 1 }],
      customer_email: email || undefined,
      client_reference_id: ownerId || undefined,
      success_url: `${ORIGIN}/dashboard.html?pay=success&session_id={CHECKOUT_SESSION_ID}&plan=${plan}`,
      cancel_url:  `${ORIGIN}/dashboard.html?pay=cancel&plan=${plan}`,
      subscription_data: { metadata: { ownerId: ownerId || "", plan } },
      allow_promotion_codes: true
    });
    res.json({ url: session.url, id: session.id });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// 2) Verify & handle webhooks — signature check is mandatory
app.post("/api/stripe-webhook", express.raw({ type: "application/json" }), async (req, res) => {
  const sig = req.headers["stripe-signature"];
  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (e) {
    return res.status(400).send(`Webhook signature failed: ${e.message}`);
  }

  // TODO: persist these state changes to your DB (Supabase / WorkBuddy Cloud DB / etc.)
  // using a server-side service credential. Map to rider_payments columns.
  switch (event.type) {
    case "checkout.session.completed": {
      const s = event.data.object;
      // update rider_payments set status='active',
      //   stripe_customer_id=s.customer, stripe_subscription_id=s.subscription,
      //   stripe_checkout_session_id=s.id where stripe_checkout_session_id=s.id
      break;
    }
    case "customer.subscription.updated": {
      const sub = event.data.object;
      // status: active | past_due | canceled -> stripe_status / status
      break;
    }
    case "customer.subscription.deleted": {
      const sub = event.data.object;
      // set status='canceled'
      break;
    }
    case "invoice.payment_failed": {
      const inv = event.data.object;
      // set stripe_status='past_due' -> trigger overdue ladder in operations.html
      break;
    }
  }
  res.json({ received: true });
});

app.listen(process.env.PORT || 3000, () => console.log("billing ready"));
```

## Environment variables (set on your host, never commit)
```
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
PRICE_STARTER=price_...
PRICE_PRO=price_...
PRICE_FLEX=price_...
PUBLIC_ORIGIN=https://www.riderbank.space
```

## Stripe Dashboard setup
1. **Developers → Webhooks → Add endpoint**:
   `https://<your-backend>/api/stripe-webhook`
   Events: `checkout.session.completed`, `customer.subscription.updated`,
   `customer.subscription.deleted`, `invoice.payment_failed`.
2. Copy the **signing secret** (`whsec_...`) into `STRIPE_WEBHOOK_SECRET`.
3. Use `stripe listen --forward-to localhost:3000/api/stripe-webhook` for local testing.

## Front-end switch (optional)
When the backend is live, replace the direct `zbStripeCheckout()` call in
`dashboard.html` with:
```js
const r = await fetch("https://<your-backend>/api/checkout", {
  method: "POST", headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ plan, email, ownerId: session.user.id })
}).then(x => x.json());
window.location.assign(r.url);
```
This gives you server-created sessions + verified webhooks + reliable DB sync.
