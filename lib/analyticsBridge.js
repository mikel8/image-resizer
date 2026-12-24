/**
 * Lightweight bridge — forwards analytics events to the background service worker.
 */
(function () {
  const DISTINCT_ID_KEY = "imageResizerPosthogDistinctId";
  const INSTALL_ID_KEY = "portfolioExtensionInstallId";

  const SESSION_ID = crypto.randomUUID();
  const IS_EXTENSION_PAGE =
    typeof location !== "undefined" && location.protocol === "chrome-extension:";
  const NON_FEATURE_EVENTS = new Set([
    "extension_opened", "extension_installed", "extension_updated",
    "paywall_viewed", "pro_modal_viewed", "upgrade_clicked", "checkout_started",
    "restore_attempted", "restore_success", "restore_failed", "purchase_restored",
    "purchase_completed", "error_seen", "pro_feature_used",
  ]);
  let proFeatureTracked = false;
  globalThis.portfolioExtensionSessionId = SESSION_ID;

  try {
    if (chrome.storage.session) {
      chrome.storage.session.set({ portfolioExtensionSessionId: SESSION_ID });
    }
  } catch (_) {
    // session_id still travels on the event payload
  }

  function sendAnalyticsEvent(event, properties) {
    const payload = {
      type: "imageresizer_analytics",
      event,
      properties: Object.assign({}, properties || {}, { session_id: SESSION_ID }),
    };
    try {
      chrome.runtime.sendMessage(payload, () => {
        void chrome.runtime.lastError;
      });
    } catch (_) {
      // fail silently
    }
  }

  function maybeTrackProFeature(event, properties) {
    if (!IS_EXTENSION_PAGE || proFeatureTracked || NON_FEATURE_EVENTS.has(event)) return;
    chrome.storage.sync.get(["isPro"], (result) => {
      if (result.isPro !== true || proFeatureTracked) return;
      proFeatureTracked = true;
      const metadata = { feature: event, source_event: event, session_id: SESSION_ID };
      sendAnalyticsEvent("pro_feature_used", metadata);
      if (typeof globalThis.trackMonetizationEvent === "function") {
        globalThis.trackMonetizationEvent("pro_feature_used", metadata);
      }
    });
  }

  function track(event, properties) {
    if (typeof event !== "string" || !event) return;
    const eventProperties = properties && typeof properties === "object" ? properties : {};
    sendAnalyticsEvent(event, eventProperties);
    maybeTrackProFeature(event, eventProperties);

    const context = String(eventProperties.context || eventProperties.reason || "");
    if (event === "error_seen" && /restore|entitlement/i.test(context)) {
      const failure = {
        reason: eventProperties.reason || "verification_failed",
        context,
        session_id: SESSION_ID,
      };
      sendAnalyticsEvent("restore_failed", failure);
      if (typeof globalThis.trackMonetizationEvent === "function") {
        globalThis.trackMonetizationEvent("restore_failed", failure);
      }
    }
  }

  function getDistinctId(callback) {
    chrome.storage.local.get([DISTINCT_ID_KEY], (result) => {
      let id = result[DISTINCT_ID_KEY];
      if (typeof id !== "string" || !id) {
        id = crypto.randomUUID();
        chrome.storage.local.set({ [DISTINCT_ID_KEY]: id });
      }
      callback(id);
    });
  }

  function getDistinctIdAsync() {
    return new Promise((resolve) => getDistinctId(resolve));
  }

  function getInstallId(callback) {
    chrome.storage.local.get([INSTALL_ID_KEY], (result) => {
      let id = result[INSTALL_ID_KEY];
      if (typeof id !== "string" || !id) {
        id = crypto.randomUUID();
        chrome.storage.local.set({ [INSTALL_ID_KEY]: id });
      }
      callback(id);
    });
  }

  function getInstallIdAsync() {
    return new Promise((resolve) => getInstallId(resolve));
  }

  function createCheckoutReferenceId() {
    if (typeof crypto !== "undefined" && crypto.randomUUID) {
      return crypto.randomUUID();
    }
    return "cr-" + Date.now() + "-" + Math.random().toString(36).slice(2, 10);
  }

  function identifyUser(email) {
    if (typeof email !== "string") return;
    const normalized = email.trim().toLowerCase();
    if (!normalized || !normalized.includes("@")) return;
    try {
      chrome.runtime.sendMessage(
        {
          type: "imageresizer_analytics",
          action: "identify",
          email: normalized,
        },
        () => {
          void chrome.runtime.lastError;
        }
      );
    } catch (_) {
      // fail silently
    }
  }

  globalThis.imageResizerAnalytics = {
    track,
    identifyUser,
    getDistinctId,
    getDistinctIdAsync,
    getInstallId,
    getInstallIdAsync,
    createCheckoutReferenceId,
  };
})();
