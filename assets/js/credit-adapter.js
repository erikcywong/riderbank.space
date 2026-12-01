/* ZEBIKE / RiderBank — Credit / Open-Banking adapter (mock by default; swap to licensed provider) */
(function () {
  /*
   * IMPORTANT COMPLIANCE NOTE
   * -------------------------
   * This is a PRE-CHECK adapter. It NEVER performs a real credit-file search or
   * Open Banking call unless a licensed provider is configured with real credentials
   * AND the applicant has given explicit, revocable consent. The default mode is MOCK
   * and every record is flagged is_mock = true. Final decisions belong to the licensed
   * local institution under UK FCA/CCA or EU CCD2 (2023/2225/EU) + national law.
   *
   * TO GO LIVE (choose ONE path):
   *   A) Open Banking AISP (income verification): TrueLayer / Plaid / Tink.
   *      - Replace authorizeUrl + tokenExchange endpoint with the provider's sandbox URL.
   *      - Store client_id in front-end (public), client_secret ONLY in a backend.
   *   B) Credit reference agency: Experian / Equifax / TransUnion (UK), SCHUFA (DE),
   *      FICP (FR), BKR (NL), CRIF (IT), ASNEF (ES), BIK (PL) etc.
   *      - These REQUIRE a backend + signed agreement + applicant consent.
   *   C) Keep mock for demos — never present mock results as real.
   */
  var PROVIDERS = {
    mock: {
      name: "Demo / Mock (not a real credit check)",
      markets: ["*"],
      authorizeUrl: "",
      note: "Generates a simulated score for demonstration only. Not stored as a real decision."
    },
    truelayer: {
      name: "TrueLayer (Open Banking AISP)",
      markets: ["UK","IE","FR","DE","ES","IT","NL","BE","AT","PT","FI","DK","SE","NO"],
      authorizeUrl: "https://auth.truelayer.com/?response_type=code&scope=info%20accounts%20balance%20transactions",
      note: "Income/account verification via PSD2/Open Banking. Requires client_id + backend token exchange."
    },
    plaid: {
      name: "Plaid (Open Banking)",
      markets: ["UK","FR","ES","IT","DE","NL","IE"],
      authorizeUrl: "https://paylink.plaid.com/",
      note: "Income verification. Requires client_id + backend token exchange."
    },
    experian: {
      name: "Experian (credit reference agency)",
      markets: ["UK","IE"],
      authorizeUrl: "",
      note: "Real credit-file search. Backend + signed agreement + explicit consent required."
    },
    schufa: {
      name: "SCHUFA (Germany)",
      markets: ["DE"],
      authorizeUrl: "",
      note: "Real credit check. Backend + signed agreement + explicit consent required."
    }
  };

  var CONFIG = {
    mode: "mock",                 // "mock" | "live"
    provider: "mock",             // key in PROVIDERS
    clientId: "",                 // public client id (if any)
    backendBase: "",              // e.g. https://your-backend.example.com  (token exchange / report fetch)
    // Backend endpoints expected when mode === "live":
    //   POST {backendBase}/api/credit/token     {code, provider, redirectUri} -> {accessToken}
    //   POST {backendBase}/api/credit/report    {accessToken, provider}       -> {score, band, summary}
    //   All calls must be consent-gated server-side. Never place client_secret here.
    mockSeed: 0
  };

  window.ZB_CREDIT_CONFIG = CONFIG;
  window.ZB_CREDIT_PROVIDERS = PROVIDERS;

  window.zbCreditSupported = function (providerKey, country) {
    var p = PROVIDERS[providerKey];
    if (!p) return false;
    if (!country || p.markets.indexOf("*") !== -1) return true;
    return p.markets.indexOf(country) !== -1;
  };

  // Step 1 — begin authorization. Returns an object the UI can act on.
  window.zbCreditAuthorize = async function (providerKey, country, applicantRef) {
    var p = PROVIDERS[providerKey];
    if (!p) throw new Error("Unknown provider / 未知提供者");
    if (!zbCreditSupported(providerKey, country)) {
      throw new Error("Provider not available in " + country + " / 此provider不適用於該地區");
    }
    if (CONFIG.mode === "mock" || providerKey === "mock") {
      var seed = (CONFIG.mockSeed++ + Date.now()) % 100;
      return {
        mode: "mock",
        provider: providerKey,
        authorizationId: "mock-auth-" + Date.now(),
        consentStatus: "granted",
        redirectUrl: null,
        applicantRef: applicantRef || null,
        note: p.note
      };
    }
    if (!p.authorizeUrl) {
      throw new Error("Provider " + providerKey + " has no front-end authorize URL — use backend path / 請使用后臺路徑");
    }
    var state = encodeURIComponent(JSON.stringify({ c: country, r: applicantRef || "", t: Date.now() }));
    var sep = p.authorizeUrl.indexOf("?") !== -1 ? "&" : "?";
    return {
      mode: "live",
      provider: providerKey,
      authorizationId: null,
      consentStatus: "pending",
      redirectUrl: p.authorizeUrl + sep + "client_id=" + encodeURIComponent(CONFIG.clientId) + "&state=" + state,
      applicantRef: applicantRef || null,
      note: p.note
    };
  };

  // Step 2 — fetch (or simulate) the report after authorization.
  window.zbCreditReport = async function (auth, country) {
    if (!auth) throw new Error("No authorization / 未授權");
    if (auth.mode === "mock" || CONFIG.mode === "mock") {
      var score = 45 + (Date.now() % 45); // simulated 45-89
      var band = score >= 75 ? "green" : score >= 55 ? "blue" : score >= 40 ? "yellow" : "red";
      return {
        isMock: true,
        provider: auth.provider,
        rawScore: score,
        normalizedScore: score,
        band: band,
        summary: "SIMULATED result for demo only — not a real credit check / 模擬結果，僅供演示，並非真實征信",
        authorizationId: auth.authorizationId,
        country: country
      };
    }
    if (!CONFIG.backendBase) {
      throw new Error("Live mode needs backendBase configured / 正式模式需設定後端地址");
    }
    var r = await fetch(CONFIG.backendBase.replace(/\/$/, "") + "/api/credit/report", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ authorizationId: auth.authorizationId, provider: auth.provider, country: country })
    });
    if (!r.ok) throw new Error("Credit report request failed / 征信報告請求失敗: " + r.status);
    var d = await r.json();
    return {
      isMock: false,
      provider: auth.provider,
      rawScore: d.score != null ? d.score : null,
      normalizedScore: d.normalizedScore != null ? d.normalizedScore : d.score,
      band: d.band || null,
      summary: d.summary || "",
      authorizationId: auth.authorizationId,
      country: country
    };
  };
})();
