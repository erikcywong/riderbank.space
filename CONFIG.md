# RiderBank / ZEBIKE — Stripe & Credit Go-Live Guide

> This file documents how to turn on **real payments** and **real credit/income checks**.
> Nothing here contains secrets. Secret keys must NEVER be placed in front-end files or git.

---

## 1. Stripe — real instalments

### 1.1 What is already built
- `assets/js/stripe.js` — loads Stripe.js (v3) and starts a **client-only Checkout** in
  `instalment` mode. Three plans: Starter £60/mo × 24, Pro £90/mo × 24, Flex £59/mo rental.
- `dashboard.html` — "Subscribe with Stripe" card. On click, it:
  1. writes a `rider_payments` row with `status = checkout_started`, then
  2. redirects to Stripe Checkout; on return it reads `?pay=success|cancel&session_id=...`.
- Test-mode banner and test card hint are shown automatically.

### 1.2 Steps to go live (no backend needed for the basic flow)
1. Create a Stripe account (https://dashboard.stripe.com/register). Complete KYC.
2. **Developers → API keys** → copy the **publishable key**:
   - Test: `pk_test_...` / Live: `pk_live_...`
   - Paste into `assets/js/stripe.js` → `CONFIG.publishableKey`.
3. **Product catalog** → create three **recurring monthly** prices (GBP):
   - Starter £60/mo × 24, Pro £90/mo × 24, Flex £59/mo rental.
   - Copy each `price_...` id into `CONFIG.prices.{starter,pro,flex}`.
   - (Alternative) Create **Payment Links** in Stripe Dashboard and paste them into
     `CONFIG.paymentLinks` — this bypasses price IDs entirely and is the simplest path.
4. Test with card `4242 4242 4242 4242`, any expiry, CVC 123.
5. For live: switch to `pk_live_...` **and** live price ids / live payment links.
6. In Stripe Dashboard → **Settings → Billing → Instalments**, set:
   - `success_url` / `cancel_url` are already passed in code;
   - enable "Save payment method" for renewals;
   - configure dunning (retry) and cancellation rules to match `operations.html`.

### 1.3 What needs a backend (optional but recommended for production)
Client-only Checkout cannot verify webhooks or reliably sync instalment lifecycle
(renewals, failures, cancellations) back to your DB. For full automation you need a
backend endpoint that:
- creates Checkout Sessions server-side (holds `sk_test_/sk_live_` as an env var), and
- verifies `Stripe-Signature` on webhooks and updates `rider_payments`.

Webhook events to handle:
```
checkout.session.completed      -> set status='active', save stripe_customer_id / instalment_id
customer.instalment.updated   -> sync status (active / past_due / canceled)
customer.instalment.deleted   -> set status='canceled'
invoice.payment_failed          -> set stripe_status='past_due' -> trigger operations.html overdue ladder
```

A ready-to-adapt Node/Express handler is included in `BACKEND-EXAMPLE.md` (same repo).
DB columns already exist: `stripe_customer_id`, `stripe_instalment_id`,
`stripe_checkout_session_id`, `stripe_payment_intent_id`, `stripe_status`.

> ⚠️ **Never commit a secret key (`sk_...`).** Keep it in a backend environment variable.
> The WorkBuddy cloud-function service is currently unavailable; if it becomes available,
> move the Checkout + Webhook code there. Otherwise use any Node host (Vercel/Cloudflare
> Workers/Render/Fly.io) with `STRIPE_SECRET_KEY` set in its environment.

---

## 2. Credit / income verification — real checks

### 2.1 Compliance first (read before enabling)
- The existing **RideScore** is a self-declared **preliminary indication**, not a credit
  decision. Keep it that way.
- A real credit-file search requires: a signed agreement with the agency, a **licensed**
  purpose (UK: FCA/CCA "credit reference" permissible purpose; EU: CCD2 2023/2225/EU +
  national law), and the applicant's **explicit, revocable consent**.
- Open Banking (income verification) requires an AISP/PISD connection via PSD2 with
  applicant consent (TrueLayer / Plaid / Tink).

### 2.2 What is already built
- `assets/js/credit-adapter.js` — provider registry + two-step flow:
  1. `zbCreditAuthorize(provider, country)` — mock or provider authorize URL;
  2. `zbCreditReport(auth, country)` — mock result or backend report call.
- Mock mode is the **default**. Every mock row is stored with `is_mock = true` and a
  banner "MOCK — not a real credit check". Nothing is presented as a real decision.
- `credit_checks` table stores: provider, country, authorization id, consent status,
  report status, raw/normalized score, band, summary, is_mock.

### 2.3 Go live — choose ONE path
**Path A — Open Banking income check (easiest to add):**
1. Open a TrueLayer or Plaid sandbox account; get a public `client_id`.
2. Set in `credit-adapter.js`: `CONFIG.mode = "live"`, `CONFIG.clientId = "..."`,
   `CONFIG.backendBase = "https://<your-backend>"`.
3. Your backend implements:
   - `POST /api/credit/token` — exchange auth `code` for token (uses **client_secret**
     server-side only).
   - `POST /api/credit/report` — call provider API, map to `{score, band, summary}`.
4. Test in provider sandbox before requesting production access.

**Path B — Credit reference agency (harder, regulated):**
1. Sign with the agency for your market(s): Experian/Equifax/TransUnion (UK/IE),
   SCHUFA (DE), FICP (FR), BKR (NL), CRIF (IT), ASNEF (ES), BIK (PL) …
2. Build a server-side "soft search" flow with consent capture and audit log.
3. Return the mapped score through the same `credit_checks` table; set `is_mock = false`.
4. Have local counsel review disclosures before launch.

**Path C — keep mock** for investor demos and user testing. Never show mock scores as real.

### 2.4 Result mapping
`credit-adapter.js` stores both `raw_score` (provider-native) and `normalized_score`
(mapped to 0–100 with the same green/blue/yellow/red bands as RideScore), so the UI
stays consistent across providers and markets.

---

## 3. Verification checklist
- [ ] Stripe test checkout completes with 4242 card; `checkout_started` row created.
- [ ] Stripe webhook (if backend added) flips a payment to `active`.
- [ ] Mock credit check saves a row with `is_mock = true` and shows the MOCK banner.
- [ ] Live credit mode is NEVER enabled without consent flow + licensed provider.
- [ ] No `sk_...` or client_secret appears in any committed file.

---

## 4. Outstanding placeholders (from earlier phases)
- `apply.html` WhatsApp deep link: `wa.me/447936423002`
- `contact.html` phone: `+44 7936 423002`
- DNS at registrar: A `@` ×4 → 185.199.108–111.153; CNAME `www` → erikcywong.github.io

## Language switcher & WhatsApp contact (2026-12-07)
- Nav dropdown: EN / Nederlands / Deutsch / Español / 简体中文 — same UX as zebike.space
- Engine: `assets/js/i18n.js` (dictionary-driven, localStorage `riderbank_language_v1`)
- Dictionaries: `assets/js/i18n_{nl,de,es}.json` (697 strings each); ZH uses legacy `.en`/`.zh` span pairs
- Floating WhatsApp button: all pages, wa.me/447936423002 with pre-filled greeting
- To add a language: add to LANGS in i18n.js + generate `assets/js/i18n_<code>.json`
