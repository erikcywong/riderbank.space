/* ZEBIKE / RiderBank — Stripe client-only integration (safe: publishable key only) */
(function () {
  /*
   * SETUP (no backend required for client-only Checkout):
   * 1. Stripe Dashboard > Developers > API keys  -> copy the TEST publishable key (pk_test_...)
   * 2. Stripe Dashboard > Product catalog        -> create 3 RECURRING prices (GBP monthly):
   *      Starter £60/mo, Pro £90/mo (24-mo instalments), Flex £59/mo -> copy each price id
   * 3. Replace the placeholders below. NEVER put a secret key (sk_...) here.
   * 4. For live payments, switch publishableKey to pk_live_... and use live price ids.
   * 5. Webhooks / subscription lifecycle need a backend — see CONFIG.md.
   */
  var CONFIG = {
    publishableKey: "pk_test_REPLACE_ME",
    prices: {
      starter: "price_REPLACE_ME_STARTER",
      pro: "price_REPLACE_ME_PRO",
      flex: "price_REPLACE_ME_FLEX"
    },
    // Optional: Stripe Dashboard > Payment Links (buy.stripe.com/...). If set, the
    // link is used instead of client-only Checkout (simplest, no price id needed).
    paymentLinks: {
      starter: "",
      pro: "",
      flex: ""
    },
    successPath: "dashboard.html",
    cancelPath: "dashboard.html",
    mode: "test"
  };

  var loaded = null;
  var sdkPromise = null;

  window.ZB_STRIPE_CONFIG = CONFIG;

  window.zbStripeConfigured = function () {
    var pk = CONFIG.publishableKey || "";
    if (!/^pk_(test|live)_/.test(pk) || pk.indexOf("REPLACE") !== -1) return false;
    var anyPrice = Object.keys(CONFIG.prices).some(function (k) {
      return CONFIG.prices[k] && CONFIG.prices[k].indexOf("price_") === 0 && CONFIG.prices[k].indexOf("REPLACE") === -1;
    });
    var anyLink = Object.keys(CONFIG.paymentLinks).some(function (k) {
      return /^https:\/\/buy\.stripe\.com\//.test(CONFIG.paymentLinks[k] || "");
    });
    return anyPrice || anyLink;
  };

  window.zbStripeReady = function () {
    if (loaded) return Promise.resolve(loaded);
    if (sdkPromise) return sdkPromise;
    sdkPromise = new Promise(function (resolve, reject) {
      if (typeof window.Stripe === "function") {
        try {
          loaded = window.Stripe(CONFIG.publishableKey);
          return resolve(loaded);
        } catch (e) { return reject(e); }
      }
      var s = document.createElement("script");
      s.src = "https://js.stripe.com/v3/";
      s.onload = function () {
        try {
          loaded = window.Stripe(CONFIG.publishableKey);
          resolve(loaded);
        } catch (e) { reject(e); }
      };
      s.onerror = function () { reject(new Error("Stripe.js failed to load / 無法載入 Stripe.js")); };
      document.head.appendChild(s);
    });
    return sdkPromise;
  };

  // Start a subscription Checkout. planKey: starter | pro | flex
  window.zbStripeCheckout = async function (planKey, customerEmail) {
    if (!zbStripeConfigured()) {
      throw new Error("Stripe not configured — fill pk_test_ / price ids in assets/js/stripe.js / 尚未設定 Stripe");
    }
    var link = CONFIG.paymentLinks[planKey];
    if (link && /^https:\/\/buy\.stripe\.com\//.test(link)) {
      window.location.assign(link);
      return { method: "payment_link" };
    }
    var price = CONFIG.prices[planKey];
    if (!price || price.indexOf("price_") !== 0) {
      throw new Error("No price / payment link for plan: " + planKey);
    }
    var stripe = await zbStripeReady();
    var origin = window.location.protocol + "//" + window.location.host;
    var res = await stripe.redirectToCheckout({
      lineItems: [{ price: price, quantity: 1 }],
      mode: "subscription",
      successUrl: origin + "/" + CONFIG.successPath + "?pay=success&session_id={CHECKOUT_SESSION_ID}&plan=" + encodeURIComponent(planKey),
      cancelUrl: origin + "/" + CONFIG.cancelPath + "?pay=cancel&plan=" + encodeURIComponent(planKey),
      customerEmail: customerEmail || undefined,
      clientReferenceId: "riderbank_" + Date.now()
    });
    if (res && res.error) throw new Error(res.error.message || "Checkout failed");
    return { method: "checkout" };
  };
})();
