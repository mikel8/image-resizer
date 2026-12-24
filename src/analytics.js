import posthog from "posthog-js/dist/module.no-external";
import { buildStandardEventProperties } from "../../../analytics/extensionIdentity.js";

const APP_KEY = __ANALYTICS_APP_KEY__;
const PRODUCT = __ANALYTICS_PRODUCT__;
const APP_NAME = __ANALYTICS_APP_NAME__;
const DISTINCT_ID_KEY = "imageResizerPosthogDistinctId";

let initialized = false;
let initPromise = null;

function devLog(...args) {
  if (__ANALYTICS_ENV__ === "development") {
    console.log("[Image Resizer Analytics]", ...args);
  }
}

function devError(...args) {
  if (__ANALYTICS_ENV__ === "development") {
    console.error("[Image Resizer Analytics]", ...args);
  }
}

function stripSensitiveProperties(event) {
  if (!event || typeof event !== "object") return event;
  const props = event.properties;
  if (props && typeof props === "object") {
    delete props.$current_url;
    delete props.$host;
    delete props.$pathname;
    delete props.$referrer;
    delete props.$referring_domain;
    delete props.$title;
    delete props.title;
    delete props.url;
  }
  return event;
}

function getDistinctId() {
  return new Promise((resolve) => {
    chrome.storage.local.get([DISTINCT_ID_KEY], (result) => {
      let id = result[DISTINCT_ID_KEY];
      if (typeof id !== "string" || !id) {
        id = crypto.randomUUID();
        chrome.storage.local.set({ [DISTINCT_ID_KEY]: id });
      }
      resolve(id);
    });
  });
}

function normalizeEmail(raw) {
  if (typeof raw !== "string") return null;
  const email = raw.trim().toLowerCase();
  if (!email || !email.includes("@")) return null;
  return email;
}

async function identityConfig() {
  return {
    appKey: APP_KEY,
    product: PRODUCT,
    appName: APP_NAME,
    environment: __ANALYTICS_ENV__,
  };
}

export function initAnalytics() {
  if (initPromise) return initPromise;

  initPromise = (async () => {
    const apiKey = __POSTHOG_API_KEY__;
    const apiHost = __POSTHOG_HOST__;
    const environment = __ANALYTICS_ENV__;

    if (!apiKey) {
      if (environment === "development") {
        console.warn("[Image Resizer Analytics] POSTHOG_API_KEY missing — analytics disabled.");
      }
      return;
    }

    const distinctId = await getDistinctId();
    devLog("init starting", { apiHost, distinctId });

    posthog.init(apiKey, {
      api_host: apiHost,
      autocapture: false,
      capture_pageview: false,
      disable_session_recording: true,
      disable_surveys: true,
      persistence: "memory",
      bootstrap: { distinctID: distinctId },
      opt_out_capturing_by_default: false,
      request_batching: false,
      fetch_options: { keepalive: true },
      save_referrer: false,
      save_campaign_params: false,
      advanced_disable_feature_flags: true,
      capture_exceptions: false,
      property_denylist: [
        "$current_url",
        "$host",
        "$pathname",
        "$referrer",
        "$referring_domain",
        "$title",
      ],
      before_send: stripSensitiveProperties,
    });

    posthog.register(await buildStandardEventProperties(await identityConfig()));
    initialized = true;
    devLog("init complete");
  })().catch((err) => {
    initPromise = null;
    devError("init failed", err);
    throw err;
  });

  return initPromise;
}

export async function track(eventName, properties = {}) {
  await initAnalytics();
  if (!initialized) {
    devLog("track skipped (not initialized)", eventName);
    return;
  }

  const payload = {
    ...(await buildStandardEventProperties(await identityConfig())),
    ...properties,
  };

  try {
    devLog("capture", eventName, payload);
    posthog.capture(eventName, payload, { send_instantly: true });
  } catch (err) {
    devError("capture failed", eventName, err);
    throw err;
  }
}

export async function identifyUser(email) {
  const normalized = normalizeEmail(email);
  if (!normalized) return;

  await initAnalytics();
  if (!initialized) {
    devLog("identify skipped (not initialized)");
    return;
  }

  const anonymousId = await getDistinctId();
  const currentId = posthog.get_distinct_id();

  try {
    if (currentId && currentId !== normalized && currentId === anonymousId) {
      posthog.alias(normalized, anonymousId);
    }
    posthog.identify(normalized, { email: normalized });
    await new Promise((resolve) => {
      chrome.storage.local.set({ [DISTINCT_ID_KEY]: normalized }, resolve);
    });
    devLog("identified user", normalized);
  } catch (err) {
    devError("identify failed", err);
    throw err;
  }
}
