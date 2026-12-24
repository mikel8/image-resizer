/**
 * Browser build of monetizationAnalytics.ts — load via <script> in extension pages.
 * To port: change APP_NAME and copy this file (or the .ts source) into the other app.
 */
(function () {
  const APP_NAME = "image_resizer";

  const SUPABASE_FUNCTIONS_BASE =
    "https://hqcklghtagnlihrccyqo.supabase.co/functions/v1";

  const TRACK_MONETIZATION_URL =
    SUPABASE_FUNCTIONS_BASE + "/track-monetization-event";

  const SUPABASE_REST_BASE =
    "https://hqcklghtagnlihrccyqo.supabase.co/rest/v1";

  const FEATURE_REQUESTS_URL = SUPABASE_REST_BASE + "/feature_requests";

  const SUPABASE_ANON_KEY =
    "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhxY2tsZ2h0YWdubGlocmNjeXFvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjcyOTY5OTksImV4cCI6MjA4Mjg3Mjk5OX0.kNawv0_A4_EsHpgWNAojChMh-3x_mUflE94KFINv1X8";

  const PLATFORM =
    typeof chrome !== "undefined" && chrome.runtime && chrome.runtime.id
      ? "chrome_extension"
      : typeof navigator !== "undefined"
        ? "web"
        : "unknown";
  const SURFACE = "chrome_web_store";

  function getSupabaseAuthHeaders(extra) {
    const headers = Object.assign({ "Content-Type": "application/json" }, extra || {});
    if (SUPABASE_ANON_KEY) {
      headers.apikey = SUPABASE_ANON_KEY;
      headers.Authorization = "Bearer " + SUPABASE_ANON_KEY;
    }
    return headers;
  }

  function authHeaders() {
    return getSupabaseAuthHeaders();
  }

  function submitFeatureRequest(request, userEmail) {
    const payload = {
      app_id: APP_NAME,
      request: request,
      source: PLATFORM,
      user_email: userEmail || null,
    };

    return fetch(FEATURE_REQUESTS_URL, {
      method: "POST",
      headers: getSupabaseAuthHeaders({ Prefer: "return=minimal" }),
      body: JSON.stringify(payload),
    }).then(function (res) {
      if (!res.ok) throw new Error("feature_request_failed");
      return res;
    });
  }

  function extensionVersion() {
    try {
      return chrome.runtime.getManifest().version;
    } catch (_err) {
      return "unknown";
    }
  }

  function sendMonetizationPayload(eventName, metadata) {
    var meta = metadata && typeof metadata === "object" && !Array.isArray(metadata)
      ? Object.assign({}, metadata)
      : {};
    if (!meta.session_id && globalThis.portfolioExtensionSessionId) {
      meta.session_id = globalThis.portfolioExtensionSessionId;
    }
    var payload = {
      app: APP_NAME,
      platform: PLATFORM,
      surface: SURFACE,
      timestamp: new Date().toISOString(),
      event: eventName,
      metadata: meta,
    };
    if (typeof meta.email === "string" && meta.email.trim()) payload.email = meta.email.trim().toLowerCase();
    if (typeof meta.source === "string" && meta.source.trim()) payload.source = meta.source.trim();
    if (typeof meta.plan === "string" && meta.plan.trim()) payload.plan = meta.plan.trim();

    fetch(TRACK_MONETIZATION_URL, {
      method: "POST",
      headers: authHeaders(),
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(function () {});
  }

  function trackMonetizationEvent(eventName, metadata) {
    try {
      var storage = globalThis.extensionInstallStorage;
      if (storage && typeof storage.getInstallMetadata === "function") {
        storage.getInstallMetadata().then(function (installFields) {
          sendMonetizationPayload(eventName, Object.assign({}, metadata || {}, installFields, {
            extension_version: extensionVersion(),
            session_id: globalThis.portfolioExtensionSessionId || null,
          }));
        }).catch(function () {
          sendMonetizationPayload(eventName, Object.assign({}, metadata || {}, {
            extension_version: extensionVersion(),
            session_id: globalThis.portfolioExtensionSessionId || null,
          }));
        });
        return;
      }
      sendMonetizationPayload(eventName, Object.assign({}, metadata || {}, {
        extension_version: extensionVersion(),
        session_id: globalThis.portfolioExtensionSessionId || null,
      }));
    } catch (_err) {
      // fail silently
    }
  }

  globalThis.trackMonetizationEvent = trackMonetizationEvent;
  globalThis.submitFeatureRequest = submitFeatureRequest;
  globalThis.getSupabaseAuthHeaders = getSupabaseAuthHeaders;
  globalThis.APP_NAME = APP_NAME;
})();
