/* ZEBIKE / RiderBank — WorkBuddy cloud client (Auth + Database + Storage) */
(function () {
  var sdk = document.createElement("script");
  sdk.src = "https://cdn.jsdelivr.net/npm/@tencent-ai/workbuddy-cloud-sdk@dev/lib/index.global.js";
  sdk.onload = function () {
    window.ZB_CLOUD = WorkBuddyCloud.createWorkBuddyCloud({
      endpoint: "https://riderbank.app.workbuddy.host",
      oauthRelayBaseUrl: "https://www.workbuddy.cn/v2/as/genie-baas/oauth",
      publishableKey: "wbpk_LBnj7De1m2k73ylr5gJsw4_1F8TrNBlhndEWhIe5dmKR3cUkjEcWcq0"
    });
    document.dispatchEvent(new Event("zbcloudready"));
  };
  sdk.onerror = function () {
    document.dispatchEvent(new CustomEvent("zbclouderror", { detail: "SDK load failed" }));
  };
  document.head.appendChild(sdk);

  window.zbReady = function () {
    return new Promise(function (resolve, reject) {
      if (window.ZB_CLOUD) return resolve(window.ZB_CLOUD);
      document.addEventListener("zbcloudready", function () { resolve(window.ZB_CLOUD); }, { once: true });
      document.addEventListener("zbclouderror", function (e) { reject(new Error(e.detail)); }, { once: true });
    });
  };

  window.zbErr = function (error) {
    if (!error) return "Unknown error";
    if (error.kind === "network" || error.name === "TypeError") return "Network error — please check your connection and retry.";
    if (error.kind === "unauthenticated" || error.kind === "invalid_grant") return "Session expired — please sign in again.";
    if (error.code === "42501") return "Permission denied by the database policy.";
    if (error.code === "23505") return "This record already exists.";
    return error.message || String(error);
  };

  window.zbSession = async function () {
    var cloud = await zbReady();
    var r = await cloud.auth.getSession();
    if (r.error) throw r.error;
    return r.data || null;
  };

  window.zbSendOtp = async function (phone) {
    var cloud = await zbReady();
    var r = await cloud.auth.sendOtp({ phone: phone });
    if (r.error) throw r.error;
    return r.data; // { verificationId, isExistingUser }
  };

  window.zbVerifyOtp = async function (phone, sent, token) {
    var cloud = await zbReady();
    var r = await cloud.auth.verifyOtp({
      phone: phone,
      verificationId: sent.verificationId,
      isExistingUser: sent.isExistingUser,
      token: token
    });
    if (r.error) throw r.error;
    return r.data;
  };

  window.zbSignOut = async function () {
    var cloud = await zbReady();
    var r = await cloud.auth.signOut();
    if (r.error) throw r.error;
  };

  window.zbInsert = async function (table, row) {
    var cloud = await zbReady();
    var s = await zbSession();
    if (!s) throw new Error("SIGN_IN_REQUIRED");
    var payload = Object.assign({}, row);
    if (s.user && s.user.name) payload.owner_name = s.user.name;
    var r = await cloud.database.from(table).insert(payload).select();
    if (r.error) throw r.error;
    return (r.data || [])[0] || null;
  };

  window.zbUpdate = async function (table, id, patch) {
    var cloud = await zbReady();
    var s = await zbSession();
    if (!s) throw new Error("SIGN_IN_REQUIRED");
    var r = await cloud.database.from(table).update(patch).eq("id", id).select();
    if (r.error) throw r.error;
    var rows = Array.isArray(r.data) ? r.data : [];
    if (rows.length === 0) throw new Error("PERMISSION_DENIED");
    return rows[0];
  };

  window.zbSelect = async function (table, cols) {
    var cloud = await zbReady();
    var s = await zbSession();
    if (!s) throw new Error("SIGN_IN_REQUIRED");
    var r = await cloud.database.from(table).select(cols || "*").order("created_at", { ascending: false }).limit(100);
    if (r.error) throw r.error;
    return r.data || [];
  };

  window.zbUploadDoc = async function (file, docType, appId) {
    var cloud = await zbReady();
    var s = await zbSession();
    if (!s) throw new Error("SIGN_IN_REQUIRED");
    if (!file) throw new Error("No file selected");
    if (file.size > 5 * 1024 * 1024) throw new Error("Max file size is 5 MB");
    var ok = ["application/pdf", "image/jpeg", "image/png"];
    if (ok.indexOf(file.type) === -1) throw new Error("Only PDF, JPG and PNG are accepted");
    var ext = (file.name.split(".").pop() || "bin").replace(/[^a-zA-Z0-9]/g, "").slice(0, 8) || "bin";
    var path = cloud.storage.userPath(s.user.id, "rider-documents/" + Date.now() + "-" + Math.random().toString(36).slice(2, 8) + "." + ext);
    var up = await cloud.storage.upload(path, file, { contentType: file.type, upsert: false });
    if (up.error) throw up.error;
    var rec = await zbInsert("rider_documents", {
      application_id: appId || null,
      doc_type: docType,
      file_path: path,
      file_name: file.name
    });
    return rec;
  };

  window.zbSignedUrl = async function (path) {
    var cloud = await zbReady();
    var r = await cloud.storage.createSignedUrl(path, 600);
    if (r.error) throw r.error;
    return r.data;
  };
})();
