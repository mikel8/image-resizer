// ../../analytics/extensionInstallStorage.js
var INSTALL_ID_KEY = "portfolioExtensionInstallId";
var INSTALLED_AT_KEY = "portfolioExtensionInstalledAt";
var INSTALLED_AT_ESTIMATED_KEY = "portfolioExtensionInstalledAtEstimated";
var FIRST_VERSION_KEY = "portfolioExtensionFirstVersion";
var SESSION_ID_KEY = "portfolioExtensionSessionId";
var STORAGE_KEYS = [
  INSTALL_ID_KEY,
  INSTALLED_AT_KEY,
  INSTALLED_AT_ESTIMATED_KEY,
  FIRST_VERSION_KEY
];
function extensionVersion() {
  try {
    return chrome.runtime.getManifest().version;
  } catch {
    return "unknown";
  }
}
function daysSinceInstall(installedAtIso) {
  if (typeof installedAtIso !== "string" || !installedAtIso) return null;
  const installed = new Date(installedAtIso);
  if (Number.isNaN(installed.getTime())) return null;
  const ms2 = Date.now() - installed.getTime();
  return Math.max(0, Math.floor(ms2 / (24 * 60 * 60 * 1e3)));
}
function readStorage() {
  return new Promise((resolve) => {
    chrome.storage.local.get(STORAGE_KEYS, resolve);
  });
}
function persistRecord(record) {
  return new Promise((resolve) => {
    chrome.storage.local.set(
      {
        [INSTALL_ID_KEY]: record[INSTALL_ID_KEY],
        [INSTALLED_AT_KEY]: record[INSTALLED_AT_KEY],
        [INSTALLED_AT_ESTIMATED_KEY]: record[INSTALLED_AT_ESTIMATED_KEY],
        [FIRST_VERSION_KEY]: record[FIRST_VERSION_KEY]
      },
      resolve
    );
  });
}
function ensureInstallId(record) {
  let id = record[INSTALL_ID_KEY];
  if (typeof id !== "string" || !id) {
    id = crypto.randomUUID();
    record[INSTALL_ID_KEY] = id;
  }
  return id;
}
function backfillMissingTimestamp(record) {
  let changed = false;
  ensureInstallId(record);
  if (!record[INSTALLED_AT_KEY]) {
    record[INSTALLED_AT_KEY] = (/* @__PURE__ */ new Date()).toISOString();
    record[INSTALLED_AT_ESTIMATED_KEY] = true;
    changed = true;
  } else if (typeof record[INSTALLED_AT_ESTIMATED_KEY] !== "boolean") {
    record[INSTALLED_AT_ESTIMATED_KEY] = true;
    changed = true;
  }
  if (!record[FIRST_VERSION_KEY]) {
    record[FIRST_VERSION_KEY] = extensionVersion();
    changed = true;
  }
  return changed;
}
function buildAttributionFields(record) {
  const installedAt = typeof record[INSTALLED_AT_KEY] === "string" ? record[INSTALLED_AT_KEY] : null;
  return {
    install_id: record[INSTALL_ID_KEY] ?? null,
    installed_at: installedAt,
    installed_at_estimated: record[INSTALLED_AT_ESTIMATED_KEY] === true,
    first_extension_version: typeof record[FIRST_VERSION_KEY] === "string" ? record[FIRST_VERSION_KEY] : null,
    days_since_install: installedAt ? daysSinceInstall(installedAt) : null
  };
}
async function ensureInstallMetadata() {
  const record = await readStorage();
  const changed = backfillMissingTimestamp(record);
  if (changed) await persistRecord(record);
  return buildAttributionFields(record);
}
function getInstallMetadata() {
  return ensureInstallMetadata();
}
function readSessionStorage() {
  return new Promise((resolve) => {
    if (!chrome.storage.session) {
      resolve({});
      return;
    }
    chrome.storage.session.get([SESSION_ID_KEY], resolve);
  });
}
function writeSessionId(sessionId) {
  return new Promise((resolve) => {
    if (!chrome.storage.session) {
      resolve();
      return;
    }
    chrome.storage.session.set({ [SESSION_ID_KEY]: sessionId }, resolve);
  });
}
async function startExtensionSession() {
  const sessionId = crypto.randomUUID();
  await writeSessionId(sessionId);
  return sessionId;
}
async function getSessionId() {
  const record = await readSessionStorage();
  const existing = record[SESSION_ID_KEY];
  if (typeof existing === "string" && existing) return existing;
  return startExtensionSession();
}
async function handleOnInstalled(details) {
  const record = await readStorage();
  if (details.reason === "install") {
    ensureInstallId(record);
    record[INSTALLED_AT_KEY] = (/* @__PURE__ */ new Date()).toISOString();
    record[INSTALLED_AT_ESTIMATED_KEY] = false;
    record[FIRST_VERSION_KEY] = extensionVersion();
    await persistRecord(record);
    return { reason: "install" };
  }
  if (details.reason === "update") {
    ensureInstallId(record);
    if (!record[INSTALLED_AT_KEY]) {
      record[INSTALLED_AT_KEY] = (/* @__PURE__ */ new Date()).toISOString();
      record[INSTALLED_AT_ESTIMATED_KEY] = true;
    }
    if (!record[FIRST_VERSION_KEY]) {
      record[FIRST_VERSION_KEY] = extensionVersion();
    }
    await persistRecord(record);
    return {
      reason: "update",
      previousVersion: typeof details.previousVersion === "string" ? details.previousVersion : null
    };
  }
  return { reason: details.reason };
}
function registerInstallAnalytics(_track, onError) {
  chrome.runtime.onInstalled.addListener((details) => {
    handleOnInstalled(details).catch((error) => {
      if (typeof onError === "function") onError(error);
    });
  });
}

// node_modules/posthog-js/dist/module.no-external.js
function e(e2, t2, i2, r2, s2, n2, o2) {
  try {
    var a2 = e2[n2](o2), l2 = a2.value;
  } catch (e3) {
    return void i2(e3);
  }
  a2.done ? t2(l2) : Promise.resolve(l2).then(r2, s2);
}
function t(t2) {
  return function() {
    var i2 = this, r2 = arguments;
    return new Promise((function(s2, n2) {
      var o2 = t2.apply(i2, r2);
      function a2(t3) {
        e(o2, s2, n2, a2, l2, "next", t3);
      }
      function l2(t3) {
        e(o2, s2, n2, a2, l2, "throw", t3);
      }
      a2(void 0);
    }));
  };
}
function i() {
  return i = Object.assign ? Object.assign.bind() : function(e2) {
    for (var t2 = 1; arguments.length > t2; t2++) {
      var i2 = arguments[t2];
      for (var r2 in i2) ({}).hasOwnProperty.call(i2, r2) && (e2[r2] = i2[r2]);
    }
    return e2;
  }, i.apply(null, arguments);
}
function r(e2, t2) {
  if (null == e2) return {};
  var i2 = {};
  for (var r2 in e2) if ({}.hasOwnProperty.call(e2, r2)) {
    if (-1 !== t2.indexOf(r2)) continue;
    i2[r2] = e2[r2];
  }
  return i2;
}
var s = "1.395.0";
var n = { DEBUG: false, LIB_VERSION: s, LIB_NAME: "web", JS_SDK_VERSION: s };
var o = "$people_distinct_id";
var a = "$device_id";
var l = "$device_model";
var u = "__alias";
var c = "__timers";
var d = "$autocapture_disabled_server_side";
var _ = "$heatmaps_enabled_server_side";
var h = "$exception_capture_enabled_server_side";
var p = "$error_tracking_suppression_rules";
var g = "$error_tracking_capture_extension_exceptions";
var v = "$web_vitals_enabled_server_side";
var f = "$dead_clicks_enabled_server_side";
var m = "$product_tours_enabled_server_side";
var y = "$web_vitals_allowed_metrics";
var b = "$session_recording_remote_config";
var w = "$replay_sample_rate";
var S = "$replay_override_sampling";
var E = "$replay_override_linked_flag";
var x = "$replay_override_url_trigger";
var P = "$replay_override_event_trigger";
var k = "$sesid";
var I = "$session_is_sampled";
var T = "$enabled_feature_flags";
var C = "$active_feature_flags";
var F = "$early_access_features";
var R = "$feature_flag_details";
var L = "$feature_flag_payloads";
var A = "$feature_flag_request_id";
var M = "$override_feature_flags";
var O = "$override_feature_flag_payloads";
var D = "$stored_person_properties";
var N = "$stored_group_properties";
var B = "$surveys";
var U = "$surveys_loaded_at";
var q = "$surveys_activated";
var H = "ph_product_tours";
var z = "$flag_call_reported";
var j = "$flag_call_reported_session_id";
var V = "$feature_flag_errors";
var W = "$feature_flag_evaluated_at";
var G = "$user_state";
var Q = "$client_session_props";
var K = "$capture_rate_limit";
var Y = "$initial_campaign_params";
var J = "$initial_referrer_info";
var X = "$initial_person_info";
var Z = "$epp";
var ee = "__POSTHOG_TOOLBAR__";
var te = "$posthog_cookieless";
var ie = "$sdk_debug_extensions_init_method";
var re = "$sdk_debug_extensions_init_time_ms";
var se = "$sdk_debug_recording_script_not_loaded";
var ne = "PostHog loadExternalDependency extension not found.";
var oe = "on_reject";
var ae = "always";
var le = "anonymous";
var ue = "identified";
var ce = "identified_only";
var de = "visibilitychange";
var _e = "beforeunload";
var he = "$pageview";
var pe = "$pageleave";
var ge = "$identify";
var ve = "$groupidentify";
var fe = "undefined" != typeof window ? window : void 0;
var me = "undefined" != typeof globalThis ? globalThis : fe;
"undefined" == typeof self && (me.self = me), "undefined" == typeof File && (me.File = function() {
});
var ye = null == me ? void 0 : me.navigator;
var be = null == me ? void 0 : me.document;
var we = null == me ? void 0 : me.location;
var Se = null == me ? void 0 : me.fetch;
var Ee = null != me && me.XMLHttpRequest && "withCredentials" in new me.XMLHttpRequest() ? me.XMLHttpRequest : void 0;
var xe = null == me ? void 0 : me.AbortController;
var Pe = null == me ? void 0 : me.CompressionStream;
var ke = null == ye ? void 0 : ye.userAgent;
var Ie = null != fe ? fe : {};
var Te = (e2) => {
  if ("string" != typeof e2) return e2;
  try {
    return JSON.parse(e2);
  } catch (t2) {
    return e2;
  }
};
function Ce(e2) {
  return "string" == typeof e2 || e2;
}
function Fe(e2) {
  return "string" == typeof e2 ? e2 : void 0;
}
var Re;
var Le = (function(e2) {
  return e2.AnonymousId = "anonymous_id", e2.DistinctId = "distinct_id", e2.Props = "props", e2.EnablePersonProcessing = "enable_person_processing", e2.PersonMode = "person_mode", e2.FeatureFlagDetails = "feature_flag_details", e2.FeatureFlags = "feature_flags", e2.FeatureFlagPayloads = "feature_flag_payloads", e2.BootstrapFeatureFlagDetails = "bootstrap_feature_flag_details", e2.BootstrapFeatureFlags = "bootstrap_feature_flags", e2.BootstrapFeatureFlagPayloads = "bootstrap_feature_flag_payloads", e2.OverrideFeatureFlags = "override_feature_flags", e2.Queue = "queue", e2.LogsQueue = "logs_queue", e2.OptedOut = "opted_out", e2.SessionId = "session_id", e2.SessionStartTimestamp = "session_start_timestamp", e2.SessionLastTimestamp = "session_timestamp", e2.PersonProperties = "person_properties", e2.GroupProperties = "group_properties", e2.InstalledAppBuild = "installed_app_build", e2.InstalledAppVersion = "installed_app_version", e2.SessionReplay = "session_replay", e2.SessionReplayEventTriggerActivatedSession = "session_replay_event_trigger_activated_session", e2.SurveyLastSeenDate = "survey_last_seen_date", e2.SurveysSeen = "surveys_seen", e2.Surveys = "surveys", e2.RemoteConfig = "remote_config", e2.FlagsEndpointWasHit = "flags_endpoint_was_hit", e2.DeviceId = "device_id", e2;
})({});
var Ae = (function(e2) {
  return e2.GZipJS = "gzip-js", e2.Base64 = "base64", e2;
})({});
var Me = ["$snapshot", "$pageview", "$pageleave", "$set", "survey dismissed", "survey sent", "survey shown", "$identify", "$groupidentify", "$create_alias", "$$client_ingestion_warning", "$web_experiment_applied", "$feature_enrollment_update", "$feature_flag_called"];
var Oe = ["token"];
var $e = "NativeGzipValidationError";
var De = (e2) => e2.length >= 2 && 31 === e2[0] && 139 === e2[1];
var Ne = (e2) => !(!e2 || "object" != typeof e2) && "NotReadableError" === ("name" in e2 ? String(e2.name) : "");
var Be = (e2) => {
  var t2 = new Error("Native gzip produced invalid output: " + e2);
  throw t2.name = $e, t2;
};
var Ue = (function() {
  var e2 = t((function* (e3, t2) {
    18 > e3.size && Be("too-short");
    var i2 = new Uint8Array(yield e3.slice(0, 10).arrayBuffer());
    De(i2) && 8 === i2[2] || Be("invalid-header");
    var r2 = new DataView(yield e3.slice(e3.size - 8).arrayBuffer());
    r2.getUint32(0, true) !== ((e4) => {
      for (var t3 = (() => {
        if (Re) return Re;
        Re = [];
        for (var e5 = 0; 256 > e5; e5++) {
          for (var t4 = e5, i4 = 0; 8 > i4; i4++) t4 = 1 & t4 ? 3988292384 ^ t4 >>> 1 : t4 >>> 1;
          Re[e5] = t4 >>> 0;
        }
        return Re;
      })(), i3 = 4294967295, r3 = 0; e4.length > r3; r3++) i3 = t3[255 & (i3 ^ e4[r3])] ^ i3 >>> 8;
      return (4294967295 ^ i3) >>> 0;
    })(t2) && Be("invalid-crc");
    var s2 = t2.length >>> 0;
    r2.getUint32(4, true) !== s2 && Be("invalid-size");
  }));
  return function(t2, i2) {
    return e2.apply(this, arguments);
  };
})();
function qe() {
  return qe = t((function* (e2, i2, r2) {
    void 0 === i2 && (i2 = true);
    try {
      var s2 = new TextEncoder().encode(e2), n2 = new CompressionStream("gzip"), o2 = n2.writable.getWriter(), a2 = o2.write(s2).then((() => o2.close())).catch((function() {
        var e3 = t((function* (e4) {
          try {
            yield o2.abort(e4);
          } catch (e5) {
          }
          throw e4;
        }));
        return function(t2) {
          return e3.apply(this, arguments);
        };
      })()), l2 = new Response(n2.readable).blob(), [u2] = yield Promise.all([l2, a2]);
      return yield Ue(u2, s2), u2;
    } catch (e3) {
      if (null != r2 && r2.rethrow) throw e3;
      return i2 && console.error("Failed to gzip compress data", e3), null;
    }
  })), qe.apply(this, arguments);
}
var He = ["amazonbot", "amazonproductbot", "app.hypefactors.com", "applebot", "archive.org_bot", "awariobot", "backlinksextendedbot", "baiduspider", "bingbot", "bingpreview", "chrome-lighthouse", "dataforseobot", "deepscan", "duckduckbot", "facebookexternal", "facebookcatalog", "http://yandex.com/bots", "hubspot", "ia_archiver", "leikibot", "linkedinbot", "meta-externalagent", "mj12bot", "msnbot", "nessus", "petalbot", "pinterest", "prerender", "rogerbot", "screaming frog", "sebot-wa", "sitebulb", "slackbot", "slurp", "trendictionbot", "turnitin", "twitterbot", "vercel-screenshot", "vercelbot", "yahoo! slurp", "yandexbot", "zoombot", "bot.htm", "bot.php", "(bot;", "bot/", "crawler", "ahrefsbot", "ahrefssiteaudit", "semrushbot", "siteauditbot", "splitsignalbot", "gptbot", "oai-searchbot", "chatgpt-user", "perplexitybot", "better uptime bot", "sentryuptimebot", "uptimerobot", "headlesschrome", "cypress", "google-hoteladsverifier", "adsbot-google", "apis-google", "duplexweb-google", "feedfetcher-google", "google favicon", "google web preview", "google-read-aloud", "googlebot", "googleother", "google-cloudvertexbot", "googleweblight", "mediapartners-google", "storebot-google", "google-inspectiontool", "bytespider"];
var ze = function(e2, t2) {
  if (void 0 === t2 && (t2 = []), !e2) return false;
  var i2 = e2.toLowerCase();
  return He.concat(t2).some(((e3) => {
    var t3 = e3.toLowerCase();
    return -1 !== i2.indexOf(t3);
  }));
};
function je(e2, t2) {
  return -1 !== e2.indexOf(t2);
}
var Ve = function(e2) {
  return e2.trim();
};
var We = function(e2) {
  return e2.replace(/^\$/, "");
};
var Ge = Object.prototype;
var Qe = Ge.hasOwnProperty;
var Ke = Ge.toString;
var Ye = Array.isArray || function(e2) {
  return "[object Array]" === Ke.call(e2);
};
var Je = (e2) => "function" == typeof e2;
var Xe = (e2) => e2 === Object(e2) && !Ye(e2);
var Ze = (e2) => {
  if (Xe(e2)) {
    for (var t2 in e2) if (Qe.call(e2, t2)) return false;
    return true;
  }
  return false;
};
var et = (e2) => void 0 === e2;
var tt = (e2) => "[object String]" == Ke.call(e2);
var it = (e2) => tt(e2) && 0 === e2.trim().length;
var rt = (e2) => null === e2;
var st = (e2) => et(e2) || rt(e2);
var nt = (e2) => "[object Number]" == Ke.call(e2) && e2 == e2;
var ot = (e2) => nt(e2) && e2 > 0;
var at = (e2) => "[object Boolean]" === Ke.call(e2);
var lt = (e2) => e2 instanceof FormData;
var ut = (e2) => je(Me, e2);
var ct = (e2) => je(Oe, e2);
function dt(e2) {
  return null === e2 || "object" != typeof e2;
}
function _t(e2, t2) {
  return {}.toString.call(e2) === "[object " + t2 + "]";
}
function ht(e2) {
  return "undefined" != typeof Event && (function(e3, t2) {
    try {
      return e3 instanceof t2;
    } catch (e4) {
      return false;
    }
  })(e2, Event);
}
var pt = [true, "true", 1, "1", "yes"];
var gt = (e2) => je(pt, e2);
var vt = [false, "false", 0, "0", "no"];
function ft(e2, t2, i2, r2, s2) {
  return t2 > i2 && (r2.warn("min cannot be greater than max."), t2 = i2), nt(e2) ? e2 > i2 ? (r2.warn(" cannot be  greater than max: " + i2 + ". Using max value instead."), i2) : t2 > e2 ? (r2.warn(" cannot be less than min: " + t2 + ". Using min value instead."), t2) : e2 : (r2.warn(" must be a number. using max or fallback. max: " + i2 + ", fallback: " + s2), ft(s2 || i2, t2, i2, r2));
}
var mt = class {
  constructor(e2) {
    this._buckets = {}, this._onBucketRateLimited = e2._onBucketRateLimited, this._bucketSize = ft(e2.bucketSize, 0, 100, e2._logger), this._refillRate = ft(e2.refillRate, 0, this._bucketSize, e2._logger), this._refillInterval = ft(e2.refillInterval, 0, 864e5, e2._logger);
  }
  _applyRefill(e2, t2) {
    var i2 = Math.floor((t2 - e2.lastAccess) / this._refillInterval);
    i2 > 0 && (e2.tokens = Math.min(e2.tokens + i2 * this._refillRate, this._bucketSize), e2.lastAccess = e2.lastAccess + i2 * this._refillInterval);
  }
  consumeRateLimit(e2) {
    var t2, i2 = Date.now(), r2 = String(e2), s2 = this._buckets[r2];
    return s2 ? this._applyRefill(s2, i2) : this._buckets[r2] = s2 = { tokens: this._bucketSize, lastAccess: i2 }, 0 === s2.tokens || (s2.tokens--, 0 === s2.tokens && (null == (t2 = this._onBucketRateLimited) || t2.call(this, e2)), 0 === s2.tokens);
  }
  stop() {
    this._buckets = {};
  }
};
var yt = "Mobile";
var bt = "iOS";
var wt = "Android";
var St = "Tablet";
var Et = wt + " " + St;
var xt = "iPad";
var Pt = "Apple";
var kt = Pt + " Watch";
var It = "Safari";
var Tt = "BlackBerry";
var Ct = "Samsung";
var Ft = Ct + "Browser";
var Rt = Ct + " Internet";
var Lt = "Chrome";
var At = Lt + " OS";
var Mt = Lt + " " + bt;
var Ot = "Internet Explorer";
var $t = Ot + " " + yt;
var Dt = "Opera";
var Nt = Dt + " Mini";
var Bt = "Edge";
var Ut = "Microsoft " + Bt;
var qt = "Firefox";
var Ht = qt + " " + bt;
var zt = "Nintendo";
var jt = "PlayStation";
var Vt = "Xbox";
var Wt = wt + " " + yt;
var Gt = yt + " " + It;
var Qt = "Windows";
var Kt = Qt + " Phone";
var Yt = "Nokia";
var Jt = "Ouya";
var Xt = "Generic";
var Zt = Xt + " " + yt.toLowerCase();
var ei = Xt + " " + St.toLowerCase();
var ti = "Konqueror";
var ii = "Oculus Browser";
var ri = "Vivaldi";
var si = "Yandex";
var ni = "Whale";
var oi = "DuckDuckGo";
var ai = "Pale Moon";
var li = "Waterfox";
var ui = "Brave";
var ci = "Google Search App";
var di = "(\\d+(\\.\\d+)?)";
var _i = new RegExp("Version/" + di);
var hi = new RegExp(Vt, "i");
var pi = new RegExp(jt + " \\w+", "i");
var gi = new RegExp(zt + " \\w+", "i");
var vi = new RegExp(Tt + "|PlayBook|BB10", "i");
var fi = { "NT3.51": "NT 3.11", "NT4.0": "NT 4.0", "5.0": "2000", 5.1: "XP", 5.2: "XP", "6.0": "Vista", 6.1: "7", 6.2: "8", 6.3: "8.1", 6.4: "10", "10.0": "10" };
var mi = function(e2, t2, i2, r2) {
  t2 = t2 || "";
  var s2 = (function(e3) {
    return null != e3 && e3.brave ? ui : null;
  })(i2);
  return s2 || (null != r2 && r2.detectGoogleSearchApp && je(e2, "GSA/") ? ci : je(e2, " OPR/") && je(e2, "Mini") ? Nt : je(e2, " OPR/") ? Dt : vi.test(e2) ? Tt : je(e2, "IE" + yt) || je(e2, "WPDesktop") ? $t : je(e2, "OculusBrowser") ? ii : je(e2, Ft) ? Rt : je(e2, Bt) || je(e2, "Edg/") ? Ut : je(e2, ri + "/") ? ri : je(e2, "YaBrowser/") ? si : je(e2, ni + "/") ? ni : je(e2, oi + "/") || je(e2, "Ddg/") ? oi : je(e2, "FBIOS") ? "Facebook " + yt : je(e2, "UCWEB") || je(e2, "UCBrowser") ? "UC Browser" : je(e2, "CriOS") ? Mt : je(e2, "CrMo") || je(e2, Lt) ? Lt : je(e2, wt) && je(e2, It) ? Wt : je(e2, "FxiOS") ? Ht : je(e2.toLowerCase(), ti.toLowerCase()) ? ti : je(e2, ui + "/") ? ui : ((e3, t3) => t3 && je(t3, Pt) || (function(e4) {
    return je(e4, It) && !je(e4, Lt) && !je(e4, wt);
  })(e3))(e2, t2) ? je(e2, yt) ? Gt : It : je(e2, "PaleMoon/") ? ai : je(e2, li + "/") ? li : je(e2, qt) ? qt : je(e2, "MSIE") || je(e2, "Trident/") ? Ot : je(e2, "Gecko") ? qt : "");
};
var yi = { [$t]: [new RegExp("rv:" + di)], [Ut]: [new RegExp(Bt + "?\\/" + di)], [Lt]: [new RegExp("(" + Lt + "|CrMo)\\/" + di)], [Mt]: [new RegExp("CriOS\\/" + di)], "UC Browser": [new RegExp("(UCBrowser|UCWEB)\\/" + di)], [It]: [_i], [Gt]: [_i], [Dt]: [new RegExp("(Opera|OPR)\\/" + di)], [qt]: [new RegExp(qt + "\\/" + di)], [Ht]: [new RegExp("FxiOS\\/" + di)], [ti]: [new RegExp("Konqueror[:/]?" + di, "i")], [Tt]: [new RegExp(Tt + " " + di), _i], [Wt]: [new RegExp("android\\s" + di, "i")], [Rt]: [new RegExp(Ft + "\\/" + di)], [ii]: [new RegExp("OculusBrowser\\/" + di)], [ri]: [new RegExp(ri + "\\/" + di)], [si]: [new RegExp("YaBrowser\\/" + di)], [ni]: [new RegExp(ni + "\\/" + di)], [ui]: [new RegExp(ui + "\\/" + di)], [oi]: [new RegExp("(DuckDuckGo|Ddg)\\/" + di)], [ai]: [new RegExp("PaleMoon\\/" + di)], [li]: [new RegExp(li + "\\/" + di)], [ci]: [new RegExp("GSA\\/" + di)], [Ot]: [new RegExp("(rv:|MSIE )" + di)], Mozilla: [new RegExp("rv:" + di)] };
var bi = function(e2, t2, i2, r2) {
  var s2 = mi(e2, t2, i2, r2), n2 = yi[s2];
  if (et(n2)) return null;
  for (var o2 = 0; n2.length > o2; o2++) {
    var a2 = e2.match(n2[o2]);
    if (a2) return parseFloat(a2[a2.length - 2]);
  }
  return null;
};
var wi = [[new RegExp(Vt + "; " + Vt + " (.*?)[);]", "i"), (e2) => [Vt, e2 && e2[1] || ""]], [new RegExp(zt, "i"), [zt, ""]], [new RegExp(jt, "i"), [jt, ""]], [vi, [Tt, ""]], [new RegExp(Qt, "i"), (e2, t2) => {
  if (/Phone/.test(t2) || /WPDesktop/.test(t2)) return [Kt, ""];
  if (new RegExp(yt).test(t2) && !/IEMobile\b/.test(t2)) return [Qt + " " + yt, ""];
  var i2 = /Windows NT ([0-9.]+)/i.exec(t2);
  if (i2 && i2[1]) {
    var r2 = fi[i2[1]] || "";
    return /arm/i.test(t2) && (r2 = "RT"), [Qt, r2];
  }
  return [Qt, ""];
}], [/((iPhone|iPad|iPod).*?OS (\d+)_(\d+)_?(\d+)?|iPhone)/, (e2) => e2 && e2[3] ? [bt, [e2[3], e2[4], e2[5] || "0"].join(".")] : [bt, ""]], [/(watch.*\/(\d+\.\d+\.\d+)|watch os,(\d+\.\d+),)/i, (e2) => {
  var t2 = "";
  return e2 && e2.length >= 3 && (t2 = et(e2[2]) ? e2[3] : e2[2]), ["watchOS", t2];
}], [new RegExp("(" + wt + " (\\d+)\\.(\\d+)\\.?(\\d+)?|" + wt + ")", "i"), (e2) => e2 && e2[2] ? [wt, [e2[2], e2[3], e2[4] || "0"].join(".")] : [wt, ""]], [/Mac OS X (\d+)[_.](\d+)[_.]?(\d+)?/i, (e2) => {
  var t2 = ["Mac OS X", ""];
  return e2 && e2[1] && (t2[1] = [e2[1], e2[2], e2[3] || "0"].join(".")), t2;
}], [/Mac/i, ["Mac OS X", ""]], [/CrOS/, [At, ""]], [/Linux|debian/i, ["Linux", ""]]];
var Si = function(e2) {
  return gi.test(e2) ? zt : pi.test(e2) ? jt : hi.test(e2) ? Vt : new RegExp(Jt, "i").test(e2) ? Jt : new RegExp("(" + Kt + "|WPDesktop)", "i").test(e2) ? Kt : /iPad/.test(e2) ? xt : /iPod/.test(e2) ? "iPod Touch" : /iPhone/.test(e2) ? "iPhone" : /(watch)(?: ?os[,/]|\d,\d\/)[\d.]+/i.test(e2) ? kt : vi.test(e2) ? Tt : /(kobo)\s(ereader|touch)/i.test(e2) ? "Kobo" : new RegExp(Yt, "i").test(e2) ? Yt : /(kf[a-z]{2}wi|aeo[c-r]{2})( bui|\))/i.test(e2) || /(kf[a-z]+)( bui|\)).+silk\//i.test(e2) ? "Kindle Fire" : /(Android|ZTE)/i.test(e2) ? new RegExp(yt).test(e2) && !/(9138B|TB782B|Nexus [97]|pixel c|HUAWEISHT|BTV|noble nook|smart ultra 6)/i.test(e2) || /pixel[\daxl ]{1,6}/i.test(e2) && !/pixel c/i.test(e2) || /(huaweimed-al00|tah-|APA|SM-G92|i980|zte|U304AA)/i.test(e2) || /lmy47v/i.test(e2) && !/QTAQZ3/i.test(e2) ? wt : Et : new RegExp("(pda|" + yt + ")", "i").test(e2) ? Zt : new RegExp(St, "i").test(e2) && !new RegExp(St + " pc", "i").test(e2) ? ei : "";
};
var Ei = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function xi(e2, t2) {
  return "string" == typeof (i2 = e2) && Ei.test(i2) ? e2 : t2();
  var i2;
}
function Pi(e2) {
  return e2 ? e2.split("#")[0] : e2;
}
function ki(e2, t2) {
  var i2 = setTimeout(e2, t2);
  return (null == i2 ? void 0 : i2.unref) && (null == i2 || i2.unref()), i2;
}
var Ii = (e2) => e2 instanceof Error;
var Ti = { trace: { text: "TRACE", number: 1 }, debug: { text: "DEBUG", number: 5 }, info: { text: "INFO", number: 9 }, warn: { text: "WARN", number: 13 }, error: { text: "ERROR", number: 17 }, fatal: { text: "FATAL", number: 21 } };
var Ci = Ti.info;
function Fi(e2) {
  if (at(e2)) return { boolValue: e2 };
  if ("number" == typeof e2) return Number.isFinite(e2) ? Number.isInteger(e2) ? { intValue: e2 } : { doubleValue: e2 } : { stringValue: String(e2) };
  if ("string" == typeof e2) return { stringValue: e2 };
  if (Ye(e2)) return { arrayValue: { values: e2.map(((e3) => Fi(e3))) } };
  try {
    return { stringValue: JSON.stringify(e2) };
  } catch (t2) {
    return { stringValue: String(e2) };
  }
}
function Ri(e2) {
  var t2 = [];
  for (var i2 in e2) {
    var r2 = e2[i2];
    rt(r2) || et(r2) || t2.push({ key: i2, value: Fi(r2) });
  }
  return t2;
}
function Li(e2, t2) {
  var r2 = e2.level || "info", { text: s2, number: n2 } = Ti[r2] || Ci, o2 = String(Date.now()) + "000000", a2 = {};
  t2.distinctId && (a2.posthogDistinctId = t2.distinctId), t2.sessionId && (a2.sessionId = t2.sessionId), t2.windowId && (a2["window.id"] = t2.windowId), st(t2.sessionStartTimestamp) || (a2.sessionStartTimestamp = String(t2.sessionStartTimestamp)), st(t2.lastActivityTimestamp) || (a2.lastActivityTimestamp = String(t2.lastActivityTimestamp)), t2.currentUrl && (a2["url.full"] = t2.currentUrl), t2.screenName && (a2["screen.name"] = t2.screenName), t2.appState && (a2["app.state"] = t2.appState), t2.activeFeatureFlags && t2.activeFeatureFlags.length > 0 && (a2.feature_flags = t2.activeFeatureFlags);
  var l2 = i({}, a2, e2.attributes || {}), u2 = { timeUnixNano: o2, observedTimeUnixNano: o2, severityNumber: n2, severityText: s2, body: { stringValue: e2.body }, attributes: Ri(l2) };
  return e2.trace_id && (u2.traceId = e2.trace_id), e2.span_id && (u2.spanId = e2.span_id), et(e2.trace_flags) || (u2.flags = e2.trace_flags), u2;
}
function Ai(e2, t2, r2) {
  return i({}, e2.resourceAttributes, { "service.name": e2.serviceName || "unknown_service" }, e2.environment && { "deployment.environment": e2.environment }, e2.serviceVersion && { "service.version": e2.serviceVersion }, { "telemetry.sdk.name": t2, "telemetry.sdk.version": r2 });
}
function Mi(e2, t2, i2, r2) {
  return { resourceLogs: [{ resource: { attributes: Ri(t2) }, scopeLogs: [{ scope: { name: i2, version: r2 }, logRecords: e2 }] }] };
}
var Oi = class {
  constructor(e2, t2, i2, r2, s2, n2, o2) {
    var a2;
    void 0 === n2 && (n2 = () => Promise.resolve()), this._instance = e2, this._config = t2, this._logger = i2, this._getContext = r2, this._onReady = s2, this._waitForStoragePersist = n2, this._scopeName = o2, this._flushPromise = null, this._evictedSinceAdvance = 0, this._consecutiveFlushFailures = 0, this._intervalWindowStart = 0, this._intervalLogCount = 0, this._droppedWarned = false, this._maxBufferSize = t2.maxBufferSize, this._maxQueueSize = Math.max(null !== (a2 = t2.maxQueueSize) && void 0 !== a2 ? a2 : t2.maxBufferSize, t2.maxBufferSize), this._flushIntervalMs = t2.flushIntervalMs, this._maxBatchRecordsPerPost = t2.maxBatchRecordsPerPost, this._rateCapWindowMs = t2.rateCapWindowMs, this._maxLogsPerInterval = t2.maxLogsPerInterval;
  }
  reset() {
    this._clearFlushTimer(), this._flushPromise = null, this._intervalWindowStart = 0, this._intervalLogCount = 0, this._droppedWarned = false, this._evictedSinceAdvance = 0, this._consecutiveFlushFailures = 0, this._maxBatchRecordsPerPost = this._config.maxBatchRecordsPerPost;
  }
  onReconnect() {
    this._consecutiveFlushFailures = 0, this._flushInBackground();
  }
  captureLog(e2) {
    if (!this._instance.isDisabled && !this._instance.optedOut && null != e2 && e2.body) {
      var t2 = this._runBeforeSend(e2);
      if (null !== t2) if (t2.body) {
        if (this._checkRateLimit()) {
          var i2 = { record: Li(t2, this._getContext()) };
          this._onReady((() => this._enqueue(i2)));
        }
      } else this._logger.info("Log was rejected in beforeSend function");
    }
  }
  _runBeforeSend(e2) {
    var t2 = this._config.beforeSend;
    if (!t2) return e2;
    var i2 = Ye(t2) ? t2 : [t2], r2 = e2;
    for (var s2 of i2) try {
      var n2 = s2(r2);
      if (!n2) return this._logger.info("Log was rejected in beforeSend function"), null;
      r2 = n2;
    } catch (e3) {
      return this._logger.error("Error in beforeSend function for log:", e3), null;
    }
    return r2;
  }
  _checkRateLimit() {
    if (void 0 === this._maxLogsPerInterval) return true;
    var e2 = Date.now(), t2 = e2 - this._intervalWindowStart;
    return this._rateCapWindowMs > t2 && t2 >= 0 || (this._intervalWindowStart = e2, this._intervalLogCount = 0, this._droppedWarned = false), this._maxLogsPerInterval > this._intervalLogCount ? (this._intervalLogCount++, true) : (this._droppedWarned || (this._logger.warn("captureLog dropping logs: exceeded " + this._maxLogsPerInterval + " logs per " + this._rateCapWindowMs + "ms"), this._droppedWarned = true), false);
  }
  flush() {
    var e2 = this;
    return t((function* () {
      if (!e2._instance.isDisabled) return e2._flushPromise || (e2._flushPromise = e2._flushInner().finally((() => {
        e2._flushPromise = null;
      }))), e2._flushPromise;
    }))();
  }
  _flushInner() {
    var e2 = this;
    return t((function* () {
      var t2;
      e2._clearFlushTimer();
      var i2 = null !== (t2 = e2._instance.getPersistedProperty(Le.LogsQueue)) && void 0 !== t2 ? t2 : [];
      if (0 !== i2.length) for (var r2 = i2.length, s2 = 0; i2.length > 0 && r2 > s2; ) {
        var n2, o2;
        e2._evictedSinceAdvance = 0;
        var a2 = Math.min(i2.length, e2._maxBatchRecordsPerPost), l2 = i2.slice(0, a2), u2 = Mi(l2.map(((e3) => e3.record)), e2._buildResourceAttributes(), null !== (n2 = e2._scopeName) && void 0 !== n2 ? n2 : e2._instance.getLibraryId(), e2._instance.getLibraryVersion()), c2 = yield e2._instance._sendLogsBatch(u2);
        if ("too-large" === c2.kind && l2.length > 1) e2._maxBatchRecordsPerPost = Math.max(1, Math.floor(l2.length / 2)), e2._logger.warn("Received 413 when sending logs batch of size " + l2.length + ", reducing batch size to " + e2._maxBatchRecordsPerPost);
        else {
          if ("retry-later" === c2.kind) throw c2.error;
          if ("too-large" === c2.kind ? e2._logger.warn("Dropping a single log record after 413 with batch size 1 \u2014 the record is larger than the server cap and cannot be split further.") : "ok" === c2.kind && e2._config.maxBatchRecordsPerPost > e2._maxBatchRecordsPerPost && (e2._maxBatchRecordsPerPost = Math.min(e2._config.maxBatchRecordsPerPost, e2._maxBatchRecordsPerPost + 1)), yield e2._persistQueueAdvance(l2.length), i2 = null !== (o2 = e2._instance.getPersistedProperty(Le.LogsQueue)) && void 0 !== o2 ? o2 : [], s2 += l2.length, "fatal" === c2.kind) throw c2.error;
        }
      }
    }))();
  }
  _persistQueueAdvance(e2) {
    var i2 = this;
    return t((function* () {
      var t2, r2 = Math.max(0, e2 - i2._evictedSinceAdvance), s2 = null !== (t2 = i2._instance.getPersistedProperty(Le.LogsQueue)) && void 0 !== t2 ? t2 : [];
      i2._instance.setPersistedProperty(Le.LogsQueue, s2.slice(r2)), yield i2._waitForStoragePersist();
    }))();
  }
  _buildResourceAttributes() {
    return Ai(this._config, this._instance.getLibraryId(), this._instance.getLibraryVersion());
  }
  _enqueue(e2) {
    var t2;
    if (!this._instance.optedOut) {
      var i2 = null !== (t2 = this._instance.getPersistedProperty(Le.LogsQueue)) && void 0 !== t2 ? t2 : [];
      this._maxQueueSize > i2.length || (i2.shift(), this._evictedSinceAdvance++, this._logger.info("Logs queue is full, dropping oldest record.")), i2.push(e2), this._instance.setPersistedProperty(Le.LogsQueue, i2), this._maxBufferSize > i2.length ? this._armFlushTimer() : this._flushInBackground();
    }
  }
  _armFlushTimer(e2) {
    void 0 === e2 && (e2 = this._flushIntervalMs), this._flushTimer || (this._flushTimer = ki((() => {
      this._flushTimer = void 0, this._flushInBackground();
    }), e2));
  }
  _nextFlushDelay() {
    var e2 = Math.min(Math.max(0, this._consecutiveFlushFailures - 1), 6);
    return this._flushIntervalMs * Math.pow(2, e2);
  }
  _hasQueuedRecords() {
    var e2 = this._instance.getPersistedProperty(Le.LogsQueue);
    return !!e2 && e2.length > 0;
  }
  shutdown(e2) {
    var i2 = this;
    return t((function* () {
      i2._clearFlushTimer();
      var t2 = i2.flush().catch((() => {
      }));
      void 0 !== e2 ? yield Promise.race([t2, new Promise(((t3) => ki(t3, e2)))]) : yield t2;
    }))();
  }
  flushWithTimeout(e2) {
    var i2 = this;
    return t((function* () {
      var t2 = false, r2 = i2.flush(), s2 = new Promise(((i3) => ki((() => {
        t2 = true, i3();
      }), e2)));
      try {
        yield Promise.race([r2, s2]);
      } finally {
        t2 && r2.catch((() => {
        }));
      }
    }))();
  }
  _flushInBackground() {
    this.flush().then((() => {
      this._consecutiveFlushFailures = 0;
    }), ((e2) => {
      this._consecutiveFlushFailures++, this._logger.error("PostHog logs flush failed:", e2);
    })).finally((() => {
      !this._instance.isDisabled && this._hasQueuedRecords() && this._armFlushTimer(this._nextFlushDelay());
    }));
  }
  _clearFlushTimer() {
    this._flushTimer && (clearTimeout(this._flushTimer), this._flushTimer = void 0);
  }
};
var $i;
var Di;
var Ni;
function Bi(e2) {
  var t2 = globalThis._posthogChunkIds;
  if (t2) {
    var i2 = Object.keys(t2);
    return Ni && i2.length === Di || (Di = i2.length, Ni = i2.reduce(((i3, r2) => {
      $i || ($i = {});
      var s2 = $i[r2];
      if (s2) i3[s2[0]] = s2[1];
      else for (var n2 = e2(r2), o2 = n2.length - 1; o2 >= 0; o2--) {
        var a2 = n2[o2], l2 = null == a2 ? void 0 : a2.filename, u2 = t2[r2];
        if (l2 && u2) {
          i3[l2] = u2, $i[r2] = [l2, u2];
          break;
        }
      }
      return i3;
    }), {})), Ni;
  }
}
var Ui = class {
  constructor(e2, t2, i2) {
    void 0 === i2 && (i2 = []), this.coercers = e2, this.stackParser = t2, this.modifiers = i2;
  }
  buildFromUnknown(e2, t2) {
    void 0 === t2 && (t2 = {});
    var i2 = t2 && t2.mechanism || { handled: true, type: "generic" }, r2 = this.buildCoercingContext(i2, t2, 0).apply(e2), s2 = this.buildParsingContext(t2), n2 = this.parseStacktrace(r2, s2);
    return { $exception_list: this.convertToExceptionList(n2, i2), $exception_level: "error" };
  }
  modifyFrames(e2) {
    var i2 = this;
    return t((function* () {
      for (var t2 of e2) t2.stacktrace && t2.stacktrace.frames && Ye(t2.stacktrace.frames) && (t2.stacktrace.frames = yield i2.applyModifiers(t2.stacktrace.frames));
      return e2;
    }))();
  }
  coerceFallback(e2) {
    var t2;
    return { type: "Error", value: "Unknown error", stack: null == (t2 = e2.syntheticException) ? void 0 : t2.stack, synthetic: true };
  }
  parseStacktrace(e2, t2) {
    var r2, s2;
    return null != e2.cause && (r2 = this.parseStacktrace(e2.cause, t2)), "" != e2.stack && null != e2.stack && (s2 = this.applyChunkIds(this.stackParser(e2.stack, e2.synthetic ? t2.skipFirstLines : 0), t2.chunkIdMap)), i({}, e2, { cause: r2, stack: s2 });
  }
  applyChunkIds(e2, t2) {
    return e2.map(((e3) => (e3.filename && t2 && (e3.chunk_id = t2[e3.filename]), e3)));
  }
  applyCoercers(e2, t2) {
    for (var i2 of this.coercers) if (i2.match(e2)) return i2.coerce(e2, t2);
    return this.coerceFallback(t2);
  }
  applyModifiers(e2) {
    var i2 = this;
    return t((function* () {
      var t2 = e2;
      for (var r2 of i2.modifiers) t2 = yield r2(t2);
      return t2;
    }))();
  }
  convertToExceptionList(e2, t2) {
    var r2, s2, n2, o2 = { type: e2.type, value: e2.value, mechanism: { type: null !== (r2 = t2.type) && void 0 !== r2 ? r2 : "generic", handled: null === (s2 = t2.handled) || void 0 === s2 || s2, synthetic: null !== (n2 = e2.synthetic) && void 0 !== n2 && n2 } };
    e2.stack && (o2.stacktrace = { type: "raw", frames: e2.stack });
    var a2 = [o2];
    return null != e2.cause && a2.push(...this.convertToExceptionList(e2.cause, i({}, t2, { handled: true }))), a2;
  }
  buildParsingContext(e2) {
    var t2;
    return { chunkIdMap: Bi(this.stackParser), skipFirstLines: null !== (t2 = e2.skipFirstLines) && void 0 !== t2 ? t2 : 1 };
  }
  buildCoercingContext(e2, t2, r2) {
    void 0 === r2 && (r2 = 0);
    var s2 = (i2, r3) => {
      if (4 >= r3) {
        var s3 = this.buildCoercingContext(e2, t2, r3);
        return this.applyCoercers(i2, s3);
      }
    };
    return i({}, t2, { syntheticException: 0 == r2 ? t2.syntheticException : void 0, mechanism: e2, apply: (e3) => s2(e3, r2), next: (e3) => s2(e3, r2 + 1) });
  }
};
var qi = "?";
function Hi(e2, t2, i2, r2, s2) {
  var n2 = { platform: e2, filename: t2, function: "<anonymous>" === i2 ? qi : i2, in_app: true };
  return et(r2) || (n2.lineno = r2), et(s2) || (n2.colno = s2), n2;
}
var zi = (e2, t2) => {
  var i2 = -1 !== e2.indexOf("safari-extension"), r2 = -1 !== e2.indexOf("safari-web-extension");
  return i2 || r2 ? [-1 !== e2.indexOf("@") ? e2.split("@")[0] : qi, i2 ? "safari-extension:" + t2 : "safari-web-extension:" + t2] : [e2, t2];
};
var ji = /^\s*at (\S+?)(?::(\d+))(?::(\d+))\s*$/i;
var Vi = /^\s*at (?:(.+?\)(?: \[.+\])?|.*?) ?\((?:address at )?)?(?:async )?((?:<anonymous>|[-a-z]+:|.*bundle|\/)?.*?)(?::(\d+))?(?::(\d+))?\)?\s*$/i;
var Wi = /\((\S*)(?::(\d+))(?::(\d+))\)/;
var Gi = (e2, t2) => {
  var i2 = ji.exec(e2);
  if (i2) {
    var [, r2, s2, n2] = i2;
    return Hi(t2, r2, qi, +s2, +n2);
  }
  var o2 = Vi.exec(e2);
  if (o2) {
    if (o2[2] && 0 === o2[2].indexOf("eval")) {
      var a2 = Wi.exec(o2[2]);
      a2 && (o2[2] = a2[1], o2[3] = a2[2], o2[4] = a2[3]);
    }
    var [l2, u2] = zi(o2[1] || qi, o2[2]);
    return Hi(t2, u2, l2, o2[3] ? +o2[3] : void 0, o2[4] ? +o2[4] : void 0);
  }
};
var Qi = /^\s*(.*?)(?:\((.*?)\))?(?:^|@)?((?:[-a-z]+)?:\/.*?|\[native code\]|[^@]*(?:bundle|\d+\.js)|\/[\w\-. /=]+)(?::(\d+))?(?::(\d+))?\s*$/i;
var Ki = /(\S+) line (\d+)(?: > eval line \d+)* > eval/i;
var Yi = (e2, t2) => {
  var i2 = Qi.exec(e2);
  if (i2) {
    if (i2[3] && i2[3].indexOf(" > eval") > -1) {
      var r2 = Ki.exec(i2[3]);
      r2 && (i2[1] = i2[1] || "eval", i2[3] = r2[1], i2[4] = r2[2], i2[5] = "");
    }
    var s2 = i2[3], n2 = i2[1] || qi;
    return [n2, s2] = zi(n2, s2), Hi(t2, s2, n2, i2[4] ? +i2[4] : void 0, i2[5] ? +i2[5] : void 0);
  }
};
var Ji = /\(error: (.*)\)/;
var Xi = class {
  match(e2) {
    return this.isDOMException(e2) || this.isDOMError(e2);
  }
  coerce(e2, t2) {
    var i2 = tt(e2.stack);
    return { type: this.getType(e2), value: this.getValue(e2), stack: i2 ? e2.stack : void 0, cause: e2.cause ? t2.next(e2.cause) : void 0, synthetic: false };
  }
  getType(e2) {
    return this.isDOMError(e2) ? "DOMError" : "DOMException";
  }
  getValue(e2) {
    var t2 = e2.name || (this.isDOMError(e2) ? "DOMError" : "DOMException");
    return e2.message ? t2 + ": " + e2.message : t2;
  }
  isDOMException(e2) {
    return _t(e2, "DOMException");
  }
  isDOMError(e2) {
    return _t(e2, "DOMError");
  }
};
var Zi = class {
  match(e2) {
    return ((e3) => e3 instanceof Error)(e2);
  }
  coerce(e2, t2) {
    return { type: this.getType(e2), value: this.getMessage(e2, t2), stack: this.getStack(e2), cause: e2.cause ? t2.next(e2.cause) : void 0, synthetic: false };
  }
  getType(e2) {
    return e2.name || e2.constructor.name;
  }
  getMessage(e2, t2) {
    var i2 = e2.message;
    return String(i2.error && "string" == typeof i2.error.message ? i2.error.message : i2);
  }
  getStack(e2) {
    return e2.stacktrace || e2.stack || void 0;
  }
};
var er = class {
  constructor() {
  }
  match(e2) {
    return _t(e2, "ErrorEvent") && null != e2.error;
  }
  coerce(e2, t2) {
    var i2;
    return t2.apply(e2.error) || { type: "ErrorEvent", value: e2.message, stack: null == (i2 = t2.syntheticException) ? void 0 : i2.stack, synthetic: true };
  }
};
var tr = /^(?:[Uu]ncaught (?:exception: )?)?(?:((?:Eval|Internal|Range|Reference|Syntax|Type|URI|)Error): )?(.*)$/i;
var ir = class {
  match(e2) {
    return "string" == typeof e2;
  }
  coerce(e2, t2) {
    var i2, [r2, s2] = this.getInfos(e2);
    return { type: null != r2 ? r2 : "Error", value: null != s2 ? s2 : e2, stack: null == (i2 = t2.syntheticException) ? void 0 : i2.stack, synthetic: true };
  }
  getInfos(e2) {
    var t2 = "Error", i2 = e2, r2 = e2.match(tr);
    return r2 && (t2 = r2[1], i2 = r2[2]), [t2, i2];
  }
};
var rr = ["fatal", "error", "warning", "log", "info", "debug"];
function sr(e2, t2) {
  void 0 === t2 && (t2 = 40);
  var i2 = Object.keys(e2);
  if (i2.sort(), !i2.length) return "[object has no keys]";
  for (var r2 = i2.length; r2 > 0; r2--) {
    var s2 = i2.slice(0, r2).join(", ");
    if (t2 >= s2.length) return r2 === i2.length ? s2 : s2.length > t2 ? s2.slice(0, t2) + "..." : s2;
  }
  return "";
}
var nr = class {
  match(e2) {
    return "object" == typeof e2 && null !== e2;
  }
  coerce(e2, t2) {
    var i2, r2 = this.getErrorPropertyFromObject(e2);
    return r2 ? t2.apply(r2) : { type: this.getType(e2), value: this.getValue(e2), stack: null == (i2 = t2.syntheticException) ? void 0 : i2.stack, level: this.isSeverityLevel(e2.level) ? e2.level : "error", synthetic: true };
  }
  getType(e2) {
    return ht(e2) ? e2.constructor.name : "Error";
  }
  getValue(e2) {
    if ("name" in e2 && "string" == typeof e2.name) {
      var t2 = "'" + e2.name + "' captured as exception";
      return "message" in e2 && "string" == typeof e2.message && (t2 += " with message: '" + e2.message + "'"), t2;
    }
    if ("message" in e2 && "string" == typeof e2.message) return e2.message;
    var i2 = this.getObjectClassName(e2);
    return (i2 && "Object" !== i2 ? "'" + i2 + "'" : "Object") + " captured as exception with keys: " + sr(e2);
  }
  isSeverityLevel(e2) {
    return tt(e2) && !it(e2) && rr.indexOf(e2) >= 0;
  }
  getErrorPropertyFromObject(e2) {
    for (var t2 in e2) if ({}.hasOwnProperty.call(e2, t2)) {
      var i2 = e2[t2];
      if (Ii(i2)) return i2;
    }
  }
  getObjectClassName(e2) {
    try {
      var t2 = Object.getPrototypeOf(e2);
      return t2 ? t2.constructor.name : void 0;
    } catch (e3) {
      return;
    }
  }
};
var or = class {
  match(e2) {
    return ht(e2);
  }
  coerce(e2, t2) {
    var i2, r2 = e2.constructor.name;
    return { type: r2, value: r2 + " captured as exception with keys: " + sr(e2), stack: null == (i2 = t2.syntheticException) ? void 0 : i2.stack, synthetic: true };
  }
};
var ar = class {
  match(e2) {
    return dt(e2);
  }
  coerce(e2, t2) {
    var i2;
    return { type: "Error", value: "Primitive value captured as exception: " + String(e2), stack: null == (i2 = t2.syntheticException) ? void 0 : i2.stack, synthetic: true };
  }
};
var lr = class {
  match(e2) {
    return _t(e2, "PromiseRejectionEvent") || this.isCustomEventWrappingRejection(e2);
  }
  isCustomEventWrappingRejection(e2) {
    if (!ht(e2)) return false;
    try {
      var t2 = e2.detail;
      return null != t2 && "object" == typeof t2 && "reason" in t2;
    } catch (e3) {
      return false;
    }
  }
  coerce(e2, t2) {
    var i2, r2 = this.getUnhandledRejectionReason(e2);
    return dt(r2) ? { type: "UnhandledRejection", value: "Non-Error promise rejection captured with value: " + String(r2), stack: null == (i2 = t2.syntheticException) ? void 0 : i2.stack, synthetic: true } : t2.apply(r2);
  }
  getUnhandledRejectionReason(e2) {
    try {
      if ("reason" in e2) return e2.reason;
      if ("detail" in e2 && null != e2.detail && "object" == typeof e2.detail && "reason" in e2.detail) return e2.detail.reason;
    } catch (e3) {
    }
    return e2;
  }
};
var ur = "$message";
var cr = "$timestamp";
var dr = /* @__PURE__ */ new Set([ur, cr]);
var _r = { enabled: true, max_bytes: 32768 };
function hr(e2) {
  var t2;
  return e2 ? { enabled: null !== (t2 = e2.enabled) && void 0 !== t2 ? t2 : _r.enabled, max_bytes: gr(e2.max_bytes, _r.max_bytes) } : i({}, _r);
}
var pr = class {
  constructor(e2) {
    this._entries = [], this._totalBytes = 0, this._config = hr(e2);
  }
  setConfig(e2) {
    this._config = hr(e2), this._trimToMaxBytes();
  }
  add(e2) {
    var t2 = (function(e3) {
      var t3 = (function(e4) {
        var t4 = /* @__PURE__ */ new WeakSet();
        try {
          return JSON.stringify(e4, ((e5, i4) => {
            if ("bigint" == typeof i4) return i4.toString();
            if ("function" != typeof i4 && "symbol" != typeof i4) {
              if (i4 instanceof Date) return i4.toISOString();
              if (i4 instanceof Error) return { name: i4.name, message: i4.message, stack: i4.stack };
              if (i4 && "object" == typeof i4) {
                if (t4.has(i4)) return "[Circular]";
                t4.add(i4);
              }
              return i4;
            }
          }));
        } catch (e5) {
          return;
        }
      })(e3);
      if (t3) try {
        var i3 = JSON.parse(t3);
        if (!Xe(i3)) return;
        var r2 = i3, s2 = r2[ur], n2 = r2[cr];
        if (!tt(s2) || 0 === s2.trim().length) return;
        if (!tt(n2) && !nt(n2)) return;
        return { step: r2, json: t3 };
      } catch (e4) {
        return;
      }
    })(e2);
    if (t2) {
      var i2 = (function(e3) {
        if ("undefined" != typeof TextEncoder) return new TextEncoder().encode(e3).length;
        for (var t3 = encodeURIComponent(e3), i3 = 0, r2 = 0; t3.length > r2; r2++) "%" === t3[r2] ? (i3 += 1, r2 += 2) : i3 += 1;
        return i3;
      })(t2.json);
      i2 > this._config.max_bytes || (this._entries.push({ step: t2.step, bytes: i2 }), this._totalBytes += i2, this._trimToMaxBytes());
    }
  }
  getAttachable() {
    return this._entries.map(((e2) => e2.step));
  }
  clear() {
    this._entries = [], this._totalBytes = 0;
  }
  size() {
    return this._entries.length;
  }
  _trimToMaxBytes() {
    for (; this._totalBytes > this._config.max_bytes && this._entries.length > 0; ) {
      var e2 = this._entries.shift();
      e2 && (this._totalBytes -= e2.bytes);
    }
  }
};
function gr(e2, t2) {
  if (!nt(e2) || e2 === 1 / 0 || e2 === -1 / 0) return t2;
  var i2 = Math.floor(e2);
  return 0 > i2 ? t2 : i2;
}
var vr = function(e2, t2) {
  var { debugEnabled: i2 } = void 0 === t2 ? {} : t2, r2 = { _log(t3) {
    if (fe && (n.DEBUG || Ie.POSTHOG_DEBUG || i2) && !et(fe.console) && fe.console) {
      for (var r3 = ("__rrweb_original__" in fe.console[t3]) ? fe.console[t3].__rrweb_original__ : fe.console[t3], s2 = arguments.length, o2 = new Array(s2 > 1 ? s2 - 1 : 0), a2 = 1; s2 > a2; a2++) o2[a2 - 1] = arguments[a2];
      r3(e2, ...o2);
    }
  }, debug() {
    for (var e3 = arguments.length, t3 = new Array(e3), i3 = 0; e3 > i3; i3++) t3[i3] = arguments[i3];
    r2._log("debug", ...t3);
  }, info() {
    for (var e3 = arguments.length, t3 = new Array(e3), i3 = 0; e3 > i3; i3++) t3[i3] = arguments[i3];
    r2._log("log", ...t3);
  }, warn() {
    for (var e3 = arguments.length, t3 = new Array(e3), i3 = 0; e3 > i3; i3++) t3[i3] = arguments[i3];
    r2._log("warn", ...t3);
  }, error() {
    for (var e3 = arguments.length, t3 = new Array(e3), i3 = 0; e3 > i3; i3++) t3[i3] = arguments[i3];
    r2._log("error", ...t3);
  }, critical() {
    for (var t3 = arguments.length, i3 = new Array(t3), r3 = 0; t3 > r3; r3++) i3[r3] = arguments[r3];
    console.error(e2, ...i3);
  }, uninitializedWarning(e3) {
    r2.error("You must initialize PostHog before calling " + e3);
  }, createLogger: (t3, i3) => vr(e2 + " " + t3, i3) };
  return r2;
};
var fr = vr("[PostHog.js]");
var mr = fr.createLogger;
function yr(e2, t2) {
  Ye(e2) && e2.forEach(t2);
}
function br(e2, t2) {
  if (!st(e2)) if (Ye(e2)) e2.forEach(t2);
  else if (lt(e2)) e2.forEach(((e3, i3) => t2(e3, i3)));
  else for (var i2 in e2) Qe.call(e2, i2) && t2(e2[i2], i2);
}
var wr = function(e2) {
  for (var t2 = arguments.length, i2 = new Array(t2 > 1 ? t2 - 1 : 0), r2 = 1; t2 > r2; r2++) i2[r2 - 1] = arguments[r2];
  for (var s2 of i2) for (var n2 in s2) void 0 !== s2[n2] && (e2[n2] = s2[n2]);
  return e2;
};
function Sr(e2) {
  for (var t2 = Object.keys(e2), i2 = t2.length, r2 = new Array(i2); i2--; ) r2[i2] = [t2[i2], e2[t2[i2]]];
  return r2;
}
var Er = function(e2) {
  try {
    return e2();
  } catch (e3) {
    return;
  }
};
var xr = function(e2) {
  return function() {
    try {
      for (var t2 = arguments.length, i2 = new Array(t2), r2 = 0; t2 > r2; r2++) i2[r2] = arguments[r2];
      return e2.apply(this, i2);
    } catch (e3) {
      fr.critical("Implementation error. Please turn on debug mode and open a ticket on https://app.posthog.com/home#panel=support%3Asupport%3A."), fr.critical(e3);
    }
  };
};
var Pr = function(e2) {
  var t2 = {};
  return br(e2, (function(e3, i2) {
    (tt(e3) && e3.length > 0 || nt(e3)) && (t2[i2] = e3);
  })), t2;
};
var kr = ["herokuapp.com", "vercel.app", "netlify.app"];
function Ir(e2) {
  var t2 = null == e2 ? void 0 : e2.hostname;
  if (!tt(t2)) return false;
  var i2 = t2.split(".").slice(-2).join(".");
  for (var r2 of kr) if (i2 === r2) return false;
  return true;
}
function Tr(e2, t2, i2, r2) {
  var { capture: s2 = false, passive: n2 = true } = null != r2 ? r2 : {};
  null == e2 || e2.addEventListener(t2, i2, { capture: s2, passive: n2 });
}
function Cr(e2) {
  return "ph_toolbar_internal" === e2.name;
}
Math.trunc || (Math.trunc = function(e2) {
  return 0 > e2 ? Math.ceil(e2) : Math.floor(e2);
}), Number.isInteger || (Number.isInteger = function(e2) {
  return nt(e2) && isFinite(e2) && Math.floor(e2) === e2;
});
var Fr = class _Fr {
  constructor(e2) {
    if (this.bytes = e2, 16 !== e2.length) throw new TypeError("not 128-bit length");
  }
  static fromFieldsV7(e2, t2, i2, r2) {
    if (!Number.isInteger(e2) || !Number.isInteger(t2) || !Number.isInteger(i2) || !Number.isInteger(r2) || 0 > e2 || 0 > t2 || 0 > i2 || 0 > r2 || e2 > 281474976710655 || t2 > 4095 || i2 > 1073741823 || r2 > 4294967295) throw new RangeError("invalid field value");
    var s2 = new Uint8Array(16);
    return s2[0] = e2 / Math.pow(2, 40), s2[1] = e2 / Math.pow(2, 32), s2[2] = e2 / Math.pow(2, 24), s2[3] = e2 / Math.pow(2, 16), s2[4] = e2 / Math.pow(2, 8), s2[5] = e2, s2[6] = 112 | t2 >>> 8, s2[7] = t2, s2[8] = 128 | i2 >>> 24, s2[9] = i2 >>> 16, s2[10] = i2 >>> 8, s2[11] = i2, s2[12] = r2 >>> 24, s2[13] = r2 >>> 16, s2[14] = r2 >>> 8, s2[15] = r2, new _Fr(s2);
  }
  toString() {
    for (var e2 = "", t2 = 0; this.bytes.length > t2; t2++) e2 = e2 + (this.bytes[t2] >>> 4).toString(16) + (15 & this.bytes[t2]).toString(16), 3 !== t2 && 5 !== t2 && 7 !== t2 && 9 !== t2 || (e2 += "-");
    if (36 !== e2.length) throw new Error("Invalid UUIDv7 was generated");
    return e2;
  }
  clone() {
    return new _Fr(this.bytes.slice(0));
  }
  equals(e2) {
    return 0 === this.compareTo(e2);
  }
  compareTo(e2) {
    for (var t2 = 0; 16 > t2; t2++) {
      var i2 = this.bytes[t2] - e2.bytes[t2];
      if (0 !== i2) return Math.sign(i2);
    }
    return 0;
  }
};
var Rr = class {
  constructor() {
    this._timestamp = 0, this._counter = 0, this._random = new Mr();
  }
  generate() {
    var e2 = this.generateOrAbort();
    if (et(e2)) {
      this._timestamp = 0;
      var t2 = this.generateOrAbort();
      if (et(t2)) throw new Error("Could not generate UUID after timestamp reset");
      return t2;
    }
    return e2;
  }
  generateOrAbort() {
    var e2 = Date.now();
    if (e2 > this._timestamp) this._timestamp = e2, this._resetCounter();
    else {
      if (this._timestamp >= e2 + 1e4) return;
      this._counter++, this._counter > 4398046511103 && (this._timestamp++, this._resetCounter());
    }
    return Fr.fromFieldsV7(this._timestamp, Math.trunc(this._counter / Math.pow(2, 30)), this._counter & Math.pow(2, 30) - 1, this._random.nextUint32());
  }
  _resetCounter() {
    this._counter = 1024 * this._random.nextUint32() + (1023 & this._random.nextUint32());
  }
};
var Lr;
var Ar = (e2) => {
  if ("undefined" != typeof UUIDV7_DENY_WEAK_RNG && UUIDV7_DENY_WEAK_RNG) throw new Error("no cryptographically strong RNG available");
  for (var t2 = 0; e2.length > t2; t2++) e2[t2] = 65536 * Math.trunc(65536 * Math.random()) + Math.trunc(65536 * Math.random());
  return e2;
};
fe && !et(fe.crypto) && crypto.getRandomValues && (Ar = (e2) => crypto.getRandomValues(e2));
var Mr = class {
  constructor() {
    this._buffer = new Uint32Array(8), this._cursor = 1 / 0;
  }
  nextUint32() {
    return this._buffer.length > this._cursor || (Ar(this._buffer), this._cursor = 0), this._buffer[this._cursor++];
  }
};
var Or = () => $r().toString();
var $r = () => (Lr || (Lr = new Rr())).generate();
var Dr = "";
var Nr = /[a-z0-9][a-z0-9-]+\.[a-z]{2,}$/i;
var Br = { _is_supported: () => !!be, _error(e2) {
  fr.error("cookieStore error: " + e2);
}, _get(e2) {
  if (be) {
    try {
      for (var t2 = e2 + "=", i2 = be.cookie.split(";").filter(((e3) => e3.length)), r2 = 0; i2.length > r2; r2++) {
        for (var s2 = i2[r2]; " " == s2.charAt(0); ) s2 = s2.substring(1, s2.length);
        if (0 === s2.indexOf(t2)) return decodeURIComponent(s2.substring(t2.length, s2.length));
      }
    } catch (e3) {
    }
    return null;
  }
}, _parse(e2) {
  var t2;
  try {
    t2 = JSON.parse(Br._get(e2)) || {};
  } catch (e3) {
  }
  return t2;
}, _set(e2, t2, i2, r2, s2) {
  if (!be) return false;
  try {
    var n2 = "", o2 = "", a2 = (function(e3, t3) {
      if (t3) {
        var i3 = (function(e4, t4) {
          if (void 0 === t4 && (t4 = be), Dr) return Dr;
          if (!t4) return "";
          if (["localhost", "127.0.0.1"].includes(e4)) return "";
          for (var i4 = e4.split("."), r4 = Math.min(i4.length, 8), s3 = "dmn_chk_" + Or(); !Dr && r4--; ) {
            var n3 = i4.slice(r4).join("."), o3 = s3 + "=1;domain=." + n3 + ";path=/";
            t4.cookie = o3 + ";max-age=3", t4.cookie.includes(s3) && (t4.cookie = o3 + ";max-age=0", Dr = n3);
          }
          return Dr;
        })(e3);
        if (!i3) {
          var r3 = ((e4) => {
            var t4 = e4.match(Nr);
            return t4 ? t4[0] : "";
          })(e3);
          r3 !== i3 && fr.info("Warning: cookie subdomain discovery mismatch", r3, i3), i3 = r3;
        }
        return i3 ? "; domain=." + i3 : "";
      }
      return "";
    })(be.location.hostname, r2);
    if (i2) {
      var l2 = /* @__PURE__ */ new Date();
      l2.setTime(l2.getTime() + 864e5 * i2), n2 = "; expires=" + l2.toUTCString();
    }
    s2 && (o2 = "; secure");
    var u2 = e2 + "=" + encodeURIComponent(JSON.stringify(t2)) + n2 + "; SameSite=Lax; path=/" + a2 + o2;
    return u2.length > 3686.4 && fr.warn("cookieStore warning: large cookie, len=" + u2.length), be.cookie = u2, true;
  } catch (e3) {
    return false;
  }
}, _remove(e2, t2) {
  if (null != be && be.cookie) try {
    Br._set(e2, "", -1, t2);
  } catch (e3) {
    return;
  }
} };
var Ur = null;
var qr = { _is_supported() {
  if (!rt(Ur)) return Ur;
  var e2 = true;
  if (et(fe)) e2 = false;
  else try {
    var t2 = "__mplssupport__";
    qr._set(t2, "xyz"), '"xyz"' !== qr._get(t2) && (e2 = false), qr._remove(t2);
  } catch (t3) {
    e2 = false;
  }
  return e2 || fr.error("localStorage unsupported; falling back to cookie store"), Ur = e2, e2;
}, _error(e2) {
  fr.error("localStorage error: " + e2);
}, _get(e2) {
  try {
    return null == fe ? void 0 : fe.localStorage.getItem(e2);
  } catch (e3) {
    qr._error(e3);
  }
  return null;
}, _parse(e2) {
  try {
    return JSON.parse(qr._get(e2)) || {};
  } catch (e3) {
  }
  return null;
}, _set(e2, t2) {
  try {
    return null == fe || fe.localStorage.setItem(e2, JSON.stringify(t2)), true;
  } catch (e3) {
    qr._error(e3);
  }
  return false;
}, _remove(e2) {
  try {
    null == fe || fe.localStorage.removeItem(e2);
  } catch (e3) {
    qr._error(e3);
  }
} };
var Hr = [a, "distinct_id", k, I, Z, X, G];
var zr = {};
var jr = { _is_supported: () => true, _error(e2) {
  fr.error("memoryStorage error: " + e2);
}, _get: (e2) => zr[e2] || null, _parse: (e2) => zr[e2] || null, _set: (e2, t2) => (zr[e2] = t2, true), _remove(e2) {
  delete zr[e2];
} };
var Vr = null;
var Wr = { _is_supported() {
  if (!rt(Vr)) return Vr;
  if (Vr = true, et(fe)) Vr = false;
  else try {
    var e2 = "__support__";
    Wr._set(e2, "xyz"), '"xyz"' !== Wr._get(e2) && (Vr = false), Wr._remove(e2);
  } catch (e3) {
    Vr = false;
  }
  return Vr;
}, _error(e2) {
  fr.error("sessionStorage error: ", e2);
}, _get(e2) {
  try {
    return null == fe ? void 0 : fe.sessionStorage.getItem(e2);
  } catch (e3) {
    Wr._error(e3);
  }
  return null;
}, _parse(e2) {
  try {
    return JSON.parse(Wr._get(e2)) || null;
  } catch (e3) {
  }
  return null;
}, _set(e2, t2) {
  try {
    return null == fe || fe.sessionStorage.setItem(e2, JSON.stringify(t2)), true;
  } catch (e3) {
    Wr._error(e3);
  }
  return false;
}, _remove(e2) {
  try {
    null == fe || fe.sessionStorage.removeItem(e2);
  } catch (e3) {
    Wr._error(e3);
  }
} };
var Gr = class {
  constructor(e2) {
    this._instance = e2;
  }
  get _config() {
    return this._instance.config;
  }
  get consent() {
    return this._getDnt() ? 0 : this._storedConsent;
  }
  isOptedOut() {
    return this._config.cookieless_mode === ae || this.isRejected() || -1 === this.consent && this._config.cookieless_mode === oe;
  }
  isOptedIn() {
    return !this.isOptedOut();
  }
  isExplicitlyOptedOut() {
    return 0 === this.consent;
  }
  isRejected() {
    return 0 === this.consent || -1 === this.consent && this._config.opt_out_capturing_by_default;
  }
  optInOut(e2) {
    this._storage._set(this._storageKey, e2 ? 1 : 0, this._config.cookie_expiration, this._config.cross_subdomain_cookie, this._config.secure_cookie);
  }
  reset() {
    this._storage._remove(this._storageKey, this._config.cross_subdomain_cookie);
  }
  get _storageKey() {
    var { token: e2, opt_out_capturing_cookie_prefix: t2, consent_persistence_name: i2 } = this._instance.config;
    return i2 || (t2 ? t2 + e2 : "__ph_opt_in_out_" + e2);
  }
  get _storedConsent() {
    var e2 = this._storage._get(this._storageKey);
    return gt(e2) ? 1 : je(vt, e2) ? 0 : -1;
  }
  get _storage() {
    var e2 = this._config.opt_out_capturing_persistence_type, t2 = "localStorage" === e2 ? qr : Br;
    if (!this._persistentStore || this._persistentStore !== t2) {
      this._persistentStore = t2;
      var i2 = "localStorage" === e2 ? Br : qr;
      i2._get(this._storageKey) && (this._persistentStore._get(this._storageKey) || this.optInOut(gt(i2._get(this._storageKey))), i2._remove(this._storageKey, this._config.cross_subdomain_cookie));
    }
    return this._persistentStore;
  }
  _getDnt() {
    return !!this._config.respect_dnt && [null == ye ? void 0 : ye.doNotTrack, null == ye ? void 0 : ye.msDoNotTrack, Ie.doNotTrack].some(((e2) => gt(e2)));
  }
};
var Qr = 1;
var Kr = 3;
var Yr = 11;
function Jr(e2) {
  return e2 instanceof Element && (e2.id === ee || !(null == e2.closest || !e2.closest(".toolbar-global-fade-container")));
}
function Xr(e2) {
  return !!e2 && e2.nodeType === Qr;
}
function Zr(e2, t2) {
  return !!e2 && !!e2.tagName && e2.tagName.toLowerCase() === t2.toLowerCase();
}
function es(e2) {
  return !!e2 && e2.nodeType === Kr;
}
function ts(e2) {
  return !!e2 && e2.nodeType === Yr && Xr(e2.host);
}
function is(e2) {
  return e2 ? Ve(e2).split(/\s+/) : [];
}
function rs(e2) {
  var t2 = null == fe ? void 0 : fe.location.href;
  return !!(t2 && e2 && e2.some(((e3) => t2.match(e3))));
}
function ss(e2) {
  var t2 = "";
  switch (typeof e2.className) {
    case "string":
      t2 = e2.className;
      break;
    case "object":
      t2 = (e2.className && "baseVal" in e2.className ? e2.className.baseVal : null) || e2.getAttribute("class") || "";
      break;
    default:
      t2 = "";
  }
  return is(t2);
}
function ns(e2) {
  return st(e2) ? null : Ve(e2).split(/(\s+)/).filter(((e3) => Ts(e3))).join("").replace(/[\r\n]/g, " ").replace(/[ ]+/g, " ").substring(0, 255);
}
function os(e2) {
  var t2 = "";
  return bs(e2) && !ws(e2) && e2.childNodes && e2.childNodes.length && br(e2.childNodes, (function(e3) {
    var i2;
    es(e3) && e3.textContent && (t2 += null !== (i2 = ns(e3.textContent)) && void 0 !== i2 ? i2 : "");
  })), Ve(t2);
}
function as(e2) {
  return et(e2.target) ? e2.srcElement || null : null != (t2 = e2.target) && t2.shadowRoot ? e2.composedPath()[0] || null : e2.target || null;
  var t2;
}
var ls = ["a", "button", "form", "input", "select", "textarea", "label"];
function us(e2, t2) {
  if (et(t2)) return true;
  var i2, r2 = function(e3) {
    if (t2.some(((t3) => (function(e4, t4) {
      var i3 = e4.matches || e4.matchesSelector || e4.msMatchesSelector || e4.mozMatchesSelector || e4.webkitMatchesSelector || e4.oMatchesSelector;
      try {
        return !!i3 && i3.call(e4, t4);
      } catch (e5) {
        return false;
      }
    })(e3, t3)))) return { v: true };
  };
  for (var s2 of e2) if (i2 = r2(s2)) return i2.v;
  return false;
}
function cs(e2) {
  var t2 = e2.parentNode;
  return !(!t2 || !Xr(t2)) && t2;
}
var ds = [".ph-no-autocapture", "[data-ph-no-autocapture]"];
var _s = ["next", "previous", "prev", ">", "<"];
var hs = [..._s, "+", "-", "\u2212", "\u2013"];
var ps = (e2, t2) => /[a-z0-9]/i.test(t2) ? e2.includes(t2) : e2 === t2;
var gs = [".ph-no-rageclick", ".ph-no-capture"];
var vs = ["", "text", "search", "email", "password", "url", "tel", "number"];
function fs(e2, t2) {
  if (!fe || ms(e2)) return false;
  var i2, r2, s2, n2, o2;
  if (at(t2) ? (i2 = !!t2 && gs, r2 = void 0, s2 = false) : (i2 = null !== (n2 = null == t2 ? void 0 : t2.css_selector_ignorelist) && void 0 !== n2 ? n2 : gs, r2 = null == t2 ? void 0 : t2.content_ignorelist, s2 = null !== (o2 = null == t2 ? void 0 : t2.ignore_text_selection) && void 0 !== o2 && o2), false === i2) return false;
  if (s2 && (function(e3) {
    return !(!e3 || !Xr(e3)) && (!!Zr(e3, "textarea") || (Zr(e3, "input") ? je(vs, (e3.getAttribute("type") || "").toLowerCase()) : (function(e4) {
      if (e4.isContentEditable) return true;
      var t3 = null == e4.getAttribute ? void 0 : e4.getAttribute("contenteditable");
      return "true" === t3 || "" === t3;
    })(e3)));
  })(e2)) return false;
  var { targetElementList: a2 } = ys(e2, false);
  return !(function(e3, t3) {
    if (false === e3 || et(e3)) return false;
    var i3;
    if (true === e3) i3 = _s;
    else {
      if (!Ye(e3)) return false;
      if (e3.length > 10) return fr.error("[PostHog] content_ignorelist array cannot exceed 10 items. Use css_selector_ignorelist for more complex matching."), false;
      i3 = e3.map(((e4) => e4.toLowerCase()));
    }
    return t3.some(((e4) => {
      var { safeText: t4, ariaLabel: r3 } = e4;
      return i3.some(((e5) => ps(t4, e5) || ps(r3, e5)));
    }));
  })(r2, a2.map(((e3) => {
    var t3;
    return { safeText: os(e3).toLowerCase(), ariaLabel: (null == (t3 = e3.getAttribute("aria-label")) ? void 0 : t3.toLowerCase().trim()) || "" };
  }))) && !us(a2, i2);
}
var ms = (e2) => !e2 || Zr(e2, "html") || !Xr(e2);
var ys = (e2, t2) => {
  if (!fe || ms(e2)) return { parentIsUsefulElement: false, targetElementList: [] };
  for (var i2 = false, r2 = [e2], s2 = e2; s2.parentNode && !Zr(s2, "body"); ) if (ts(s2.parentNode)) r2.push(s2.parentNode.host), s2 = s2.parentNode.host;
  else {
    var n2 = cs(s2);
    if (!n2) break;
    if (t2 || ls.indexOf(n2.tagName.toLowerCase()) > -1) i2 = true;
    else {
      var o2 = fe.getComputedStyle(n2);
      o2 && "pointer" === o2.getPropertyValue("cursor") && (i2 = true);
    }
    r2.push(n2), s2 = n2;
  }
  return { parentIsUsefulElement: i2, targetElementList: r2 };
};
function bs(e2) {
  for (var t2 = e2; t2.parentNode && !Zr(t2, "body"); t2 = t2.parentNode) {
    var i2 = ss(t2);
    if (je(i2, "ph-sensitive") || je(i2, "ph-no-capture")) return false;
  }
  if (je(ss(e2), "ph-include")) return true;
  var r2 = e2.type || "";
  if (tt(r2)) switch (r2.toLowerCase()) {
    case "hidden":
    case "password":
      return false;
  }
  var s2 = e2.name || e2.id || "";
  return !tt(s2) || !/^cc|cardnum|ccnum|creditcard|csc|cvc|cvv|exp|pass|pwd|routing|seccode|securitycode|securitynum|socialsec|socsec|ssn/i.test(s2.replace(/[^a-zA-Z0-9]/g, ""));
}
function ws(e2) {
  return !!(Zr(e2, "input") && !["button", "checkbox", "submit", "reset"].includes(e2.type) || Zr(e2, "select") || Zr(e2, "textarea") || "true" === e2.getAttribute("contenteditable"));
}
var Ss = "(4[0-9]{12}(?:[0-9]{3})?)|(5[1-5][0-9]{14})|(6(?:011|5[0-9]{2})[0-9]{12})|(3[47][0-9]{13})|(3(?:0[0-5]|[68][0-9])[0-9]{11})|((?:2131|1800|35[0-9]{3})[0-9]{11})";
var Es = new RegExp("^(?:" + Ss + ")$");
var xs = new RegExp(Ss);
var Ps = "\\d{3}-?\\d{2}-?\\d{4}";
var ks = new RegExp("^(" + Ps + ")$");
var Is = new RegExp("(" + Ps + ")");
function Ts(e2, t2) {
  if (void 0 === t2 && (t2 = true), st(e2)) return false;
  if (tt(e2)) {
    if (e2 = Ve(e2), (t2 ? Es : xs).test((e2 || "").replace(/[- ]/g, ""))) return false;
    if ((t2 ? ks : Is).test(e2)) return false;
  }
  return true;
}
function Cs(e2) {
  var t2 = os(e2);
  return Ts(t2 = (t2 + " " + Fs(e2)).trim()) ? t2 : "";
}
function Fs(e2) {
  var t2 = "";
  return e2 && e2.childNodes && e2.childNodes.length && br(e2.childNodes, (function(e3) {
    var i2;
    if (e3 && "span" === (null == (i2 = e3.tagName) ? void 0 : i2.toLowerCase())) try {
      var r2 = os(e3);
      t2 = (t2 + " " + r2).trim(), e3.childNodes && e3.childNodes.length && (t2 = (t2 + " " + Fs(e3)).trim());
    } catch (e4) {
      fr.error("[AutoCapture]", e4);
    }
  })), t2;
}
function Rs(e2) {
  return e2.replace(/"|\\"/g, '\\"');
}
function Ls(e2) {
  var t2 = e2.attr__class;
  return t2 ? Ye(t2) ? t2 : is(t2) : void 0;
}
var As = mr("[Dead Clicks]");
var Ms = () => true;
var Os = (e2) => {
  var t2, i2 = !(null == (t2 = e2.instance.persistence) || !t2.get_property(f)), r2 = e2.instance.config.capture_dead_clicks;
  return at(r2) ? r2 : !!Xe(r2) || i2;
};
var $s = class {
  get lazyLoadedDeadClicksAutocapture() {
    return this._lazyLoadedDeadClicksAutocapture;
  }
  constructor(e2, t2, i2) {
    this.instance = e2, this.isEnabled = t2, this.onCapture = i2, this.startIfEnabledOrStop();
  }
  onRemoteConfig(e2) {
    "captureDeadClicks" in e2 && (this.instance.persistence && this.instance.persistence.register({ [f]: e2.captureDeadClicks }), this.startIfEnabledOrStop());
  }
  startIfEnabledOrStop() {
    this.isEnabled(this) ? this._loadScript((() => {
      this._start();
    })) : this.stop();
  }
  _loadScript(e2) {
    var t2, i2;
    null != (t2 = Ie.__PosthogExtensions__) && t2.initDeadClicksAutocapture ? e2() : null == (i2 = Ie.__PosthogExtensions__) || null == i2.loadExternalDependency || i2.loadExternalDependency(this.instance, "dead-clicks-autocapture", ((t3) => {
      t3 ? As.error("failed to load script", t3) : e2();
    }));
  }
  _start() {
    var e2;
    if (be) {
      if (!this._lazyLoadedDeadClicksAutocapture && null != (e2 = Ie.__PosthogExtensions__) && e2.initDeadClicksAutocapture) {
        var t2 = Xe(this.instance.config.capture_dead_clicks) ? this.instance.config.capture_dead_clicks : {};
        t2.__onCapture = this.onCapture, this._lazyLoadedDeadClicksAutocapture = Ie.__PosthogExtensions__.initDeadClicksAutocapture(this.instance, t2), this._lazyLoadedDeadClicksAutocapture.start(be), As.info("starting...");
      }
    } else As.error("`document` not found. Cannot start.");
  }
  stop() {
    this._lazyLoadedDeadClicksAutocapture && (this._lazyLoadedDeadClicksAutocapture.stop(), this._lazyLoadedDeadClicksAutocapture = void 0, As.info("stopping..."));
  }
};
var Ds = mr("[SegmentIntegration]");
var Ns = "posthog-js";
function Bs(e2, t2) {
  var { organization: r2, projectId: s2, prefix: n2, severityAllowList: o2 = ["error"], sendExceptionsToPostHog: a2 = true } = void 0 === t2 ? {} : t2;
  return (t3) => {
    var l2, u2, c2, d2, _2;
    if ("*" !== o2 && !o2.includes(t3.level) || !e2.__loaded) return t3;
    t3.tags || (t3.tags = {});
    var h2 = e2.requestRouter.endpointFor("ui", "/project/" + e2.config.token + "/person/" + e2.get_distinct_id());
    t3.tags["PostHog Person URL"] = h2, e2.sessionRecordingStarted() && (t3.tags["PostHog Recording URL"] = e2.get_session_replay_url({ withTimestamp: true }));
    var p2, g2 = (null == (l2 = t3.exception) ? void 0 : l2.values) || [], v2 = g2.map(((e3) => i({}, e3, { stacktrace: e3.stacktrace ? i({}, e3.stacktrace, { type: "raw", frames: (e3.stacktrace.frames || []).map(((e4) => i({}, e4, { platform: "web:javascript" }))) }) : void 0 }))), f2 = { $exception_message: (null == (u2 = g2[0]) ? void 0 : u2.value) || t3.message, $exception_type: null == (c2 = g2[0]) ? void 0 : c2.type, $exception_level: t3.level, $exception_list: v2, $sentry_event_id: t3.event_id, $sentry_exception: t3.exception, $sentry_exception_message: (null == (d2 = g2[0]) ? void 0 : d2.value) || t3.message, $sentry_exception_type: null == (_2 = g2[0]) ? void 0 : _2.type, $sentry_tags: t3.tags };
    return r2 && s2 && (f2.$sentry_url = (n2 || "https://sentry.io/organizations/") + r2 + "/issues/?project=" + s2 + "&query=" + t3.event_id), a2 && (null == (p2 = e2.exceptions) || p2.sendExceptionEvent(f2)), t3;
  };
}
var Us = class {
  constructor(e2, t2, i2, r2, s2, n2) {
    this.name = Ns, this.setupOnce = function(o2) {
      o2(Bs(e2, { organization: t2, projectId: i2, prefix: r2, severityAllowList: s2, sendExceptionsToPostHog: null == n2 || n2 }));
    };
  }
};
var qs = class {
  constructor(e2) {
    this._onSessionIdChange = (e3, t2, i2) => {
      i2 && (i2.noSessionId || i2.activityTimeout || i2.sessionPastMaximumLength || i2.crossTabAdoption) && (fr.info("[PageViewManager] Session rotated, clearing pageview state", { sessionId: e3, changeReason: i2 }), this._currentPageview = void 0, this._instance.scrollManager.resetContext());
    }, this._instance = e2, this._setupSessionRotationHandler();
  }
  _setupSessionRotationHandler() {
    var e2;
    this._unsubscribeSessionId = null == (e2 = this._instance.sessionManager) ? void 0 : e2.onSessionId(this._onSessionIdChange);
  }
  destroy() {
    var e2;
    null == (e2 = this._unsubscribeSessionId) || e2.call(this), this._unsubscribeSessionId = void 0;
  }
  doPageView(e2, t2) {
    var i2, r2 = this._previousPageViewProperties(e2, t2);
    return this._currentPageview = { pathname: null !== (i2 = null == fe ? void 0 : fe.location.pathname) && void 0 !== i2 ? i2 : "", pageViewId: t2, timestamp: e2 }, this._instance.scrollManager.resetContext(), r2;
  }
  doPageLeave(e2) {
    var t2;
    return this._previousPageViewProperties(e2, null == (t2 = this._currentPageview) ? void 0 : t2.pageViewId);
  }
  doEvent() {
    var e2;
    return { $pageview_id: null == (e2 = this._currentPageview) ? void 0 : e2.pageViewId };
  }
  _previousPageViewProperties(e2, t2) {
    var i2 = this._currentPageview;
    if (!i2) return { $pageview_id: t2 };
    var r2 = { $pageview_id: t2, $prev_pageview_id: i2.pageViewId }, s2 = this._instance.scrollManager.getContext();
    if (s2 && !this._instance.config.disable_scroll_properties) {
      var { maxScrollHeight: n2, lastScrollY: o2, maxScrollY: a2, maxContentHeight: l2, lastContentY: u2, maxContentY: c2 } = s2;
      if (!(et(n2) || et(o2) || et(a2) || et(l2) || et(u2) || et(c2))) {
        n2 = Math.ceil(n2), o2 = Math.ceil(o2), a2 = Math.ceil(a2), l2 = Math.ceil(l2), u2 = Math.ceil(u2), c2 = Math.ceil(c2);
        var d2 = n2 > 1 ? ft(o2 / n2, 0, 1, fr) : 1, _2 = n2 > 1 ? ft(a2 / n2, 0, 1, fr) : 1, h2 = l2 > 1 ? ft(u2 / l2, 0, 1, fr) : 1, p2 = l2 > 1 ? ft(c2 / l2, 0, 1, fr) : 1;
        r2 = wr(r2, { $prev_pageview_last_scroll: o2, $prev_pageview_last_scroll_percentage: d2, $prev_pageview_max_scroll: a2, $prev_pageview_max_scroll_percentage: _2, $prev_pageview_last_content: u2, $prev_pageview_last_content_percentage: h2, $prev_pageview_max_content: c2, $prev_pageview_max_content_percentage: p2 });
      }
    }
    return i2.pathname && (r2.$prev_pageview_pathname = i2.pathname), i2.timestamp && (r2.$prev_pageview_duration = (e2.getTime() - i2.timestamp.getTime()) / 1e3), r2;
  }
};
var Hs = ["flags", "surveys"];
var zs = { [o]: { exposure: "hidden" }, [u]: { exposure: "hidden" }, __cmpns: { exposure: "hidden" }, [c]: { exposure: "hidden" }, [d]: { exposure: "event" }, [_]: { exposure: "hidden" }, [h]: { exposure: "event" }, [p]: { exposure: "hidden" }, [g]: { exposure: "event" }, [v]: { exposure: "event" }, [f]: { exposure: "event" }, [m]: { exposure: "hidden" }, [y]: { exposure: "event" }, [b]: { exposure: "hidden" }, $session_recording_enabled_server_side: { exposure: "hidden" }, [k]: { exposure: "hidden" }, [I]: { exposure: "event" }, [w]: { exposure: "event", shouldSkipFromEventProperties: (e2) => rt(e2) }, $session_past_minimum_duration: { exposure: "event" }, $session_recording_url_trigger_activated_session: { exposure: "event" }, $session_recording_event_trigger_activated_session: { exposure: "event" }, $debug_first_full_snapshot_timestamp: { exposure: "event" }, $sess_rec_flush_size: { exposure: "hidden" }, [T]: { exposure: "derived", storageGroup: "flags", shouldSkipFromEventProperties: (e2, t2) => t2(), transformToEventProperties(e2) {
  if (!Xe(e2)) return {};
  for (var t2 = {}, i2 = Object.keys(e2), r2 = 0; i2.length > r2; r2++) t2["$feature/" + i2[r2]] = e2[i2[r2]];
  return t2;
} }, [C]: { exposure: "event", storageGroup: "flags" }, [F]: { exposure: "hidden" }, [R]: { exposure: "hidden", storageGroup: "flags" }, [L]: { exposure: "event", storageGroup: "flags" }, [A]: { exposure: "event", storageGroup: "flags", volatile: true }, [M]: { exposure: "event" }, [O]: { exposure: "hidden" }, [D]: { exposure: "hidden" }, [N]: { exposure: "hidden" }, [B]: { exposure: "hidden", storageGroup: "surveys" }, [U]: { exposure: "hidden", storageGroup: "surveys", volatile: true }, [q]: { exposure: "event" }, [H]: { exposure: "hidden" }, $product_tours_activated: { exposure: "hidden" }, $conversations_widget_session_id: { exposure: "event" }, $conversations_ticket_id: { exposure: "event" }, $conversations_widget_state: { exposure: "event" }, $conversations_user_traits: { exposure: "event" }, [z]: { exposure: "hidden" }, [j]: { exposure: "hidden" }, [V]: { exposure: "hidden" }, [W]: { exposure: "hidden", storageGroup: "flags", volatile: true }, [G]: { exposure: "hidden" }, [Q]: { exposure: "hidden" }, [K]: { exposure: "hidden" }, [Y]: { exposure: "hidden" }, [J]: { exposure: "hidden" }, [X]: { exposure: "hidden" }, [Z]: { exposure: "hidden" }, [S]: { exposure: "event" }, [E]: { exposure: "event" }, [x]: { exposure: "event" }, [P]: { exposure: "event" }, [ie]: { exposure: "event" }, [re]: { exposure: "event" }, [se]: { exposure: "event" }, $sdk_debug_replay_event_trigger_status: { exposure: "event" }, $sdk_debug_replay_linked_flag_trigger_status: { exposure: "event" }, $sdk_debug_replay_matched_recording_trigger_groups: { exposure: "event" }, $sdk_debug_replay_remote_trigger_matching_config: { exposure: "event" }, $sdk_debug_replay_trigger_groups_count: { exposure: "event" }, $sdk_debug_replay_url_trigger_status: { exposure: "event" }, $session_recording_start_reason: { exposure: "event" } };
var js = [["$posthog_sr_group_event_trigger_", { exposure: "hidden" }], ["$posthog_sr_group_url_trigger_", { exposure: "hidden" }], ["$posthog_sr_group_sampling_", { exposure: "hidden" }]];
var Vs = (e2) => {
  var t2 = zs[e2];
  if (t2) return t2;
  for (var [i2, r2] of js) if (0 === e2.indexOf(i2)) return r2;
};
var Ws = (e2) => {
  var t2 = null == be ? void 0 : be.createElement("a");
  return et(t2) ? null : (t2.href = e2, t2);
};
var Gs = function(e2, t2) {
  for (var i2, r2 = ((e2.split("#")[0] || "").split(/\?(.*)/)[1] || "").replace(/^\?+/g, "").split("&"), s2 = 0; r2.length > s2; s2++) {
    var n2 = r2[s2].split("=");
    if (n2[0] === t2) {
      i2 = n2;
      break;
    }
  }
  if (!Ye(i2) || 2 > i2.length) return "";
  var o2 = i2[1];
  try {
    o2 = decodeURIComponent(o2);
  } catch (e3) {
    fr.error("Skipping decoding for malformed query param: " + o2);
  }
  return o2.replace(/\+/g, " ");
};
var Qs = function(e2, t2, i2) {
  if (!e2 || !t2 || !t2.length) return e2;
  for (var r2 = e2.split("#"), s2 = r2[1], n2 = (r2[0] || "").split("?"), o2 = n2[1], a2 = n2[0], l2 = (o2 || "").split("&"), u2 = [], c2 = 0; l2.length > c2; c2++) {
    var d2 = l2[c2].split("=");
    Ye(d2) && (t2.includes(d2[0]) ? u2.push(d2[0] + "=" + i2) : u2.push(l2[c2]));
  }
  var _2 = a2;
  return null != o2 && (_2 += "?" + u2.join("&")), null != s2 && (_2 += "#" + s2), _2;
};
var Ks = function(e2, t2) {
  var i2 = e2.match(new RegExp(t2 + "=([^&]*)"));
  return i2 ? i2[1] : null;
};
var Ys = "https?://(.*)";
var Js = ["gclid", "gclsrc", "dclid", "gbraid", "wbraid", "fbclid", "msclkid", "twclid", "li_fat_id", "igshid", "ttclid", "rdt_cid", "epik", "qclid", "sccid", "irclid", "_kx"];
var Xs = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term", "gad_source", "mc_cid", ...Js];
var Zs = "<masked>";
var en = ["li_fat_id"];
function tn(e2, t2, i2) {
  if (!be) return {};
  var r2, s2 = t2 ? [...Js, ...i2 || []] : [], n2 = rn(Qs(be.URL, s2, Zs), e2), o2 = (r2 = {}, br(en, (function(e3) {
    var t3 = Br._get(e3);
    r2[e3] = t3 || null;
  })), r2);
  return wr(o2, n2);
}
function rn(e2, t2) {
  var i2 = Xs.concat(t2 || []), r2 = {};
  return br(i2, (function(t3) {
    var i3 = Gs(e2, t3);
    r2[t3] = i3 || null;
  })), r2;
}
function sn(e2) {
  var t2 = (function(e3) {
    return e3 ? 0 === e3.search(Ys + "google.([^/?]*)") ? "google" : 0 === e3.search(Ys + "bing.com") ? "bing" : 0 === e3.search(Ys + "yahoo.com") ? "yahoo" : 0 === e3.search(Ys + "duckduckgo.com") ? "duckduckgo" : null : null;
  })(e2), i2 = "yahoo" != t2 ? "q" : "p", r2 = {};
  if (!rt(t2)) {
    r2.$search_engine = t2;
    var s2 = be ? Gs(be.referrer, i2) : "";
    s2.length && (r2.ph_keyword = s2);
  }
  return r2;
}
function nn() {
  return navigator.language || navigator.userLanguage;
}
var on = "$direct";
function an() {
  return (null == be ? void 0 : be.referrer) || on;
}
function ln(e2, t2, i2) {
  void 0 === i2 && (i2 = false);
  var r2 = e2 ? [...Js, ...t2 || []] : [], s2 = i2 ? Pi(null == we ? void 0 : we.href) : null == we ? void 0 : we.href, n2 = null == s2 ? void 0 : s2.substring(0, 1e3);
  return { r: an().substring(0, 1e3), u: n2 ? Qs(n2, r2, Zs) : void 0 };
}
function un(e2, t2) {
  var i2;
  void 0 === t2 && (t2 = false);
  var { r: r2, u: s2 } = e2, n2 = t2 ? Pi(s2) : s2, o2 = { $referrer: r2, $referring_domain: null == r2 ? void 0 : r2 == on ? on : null == (i2 = Ws(r2)) ? void 0 : i2.host };
  if (n2) {
    o2.$current_url = n2;
    var a2 = Ws(n2);
    o2.$host = null == a2 ? void 0 : a2.host, o2.$pathname = null == a2 ? void 0 : a2.pathname;
    var l2 = rn(n2);
    wr(o2, l2);
  }
  if (r2) {
    var u2 = sn(r2);
    wr(o2, u2);
  }
  return o2;
}
function cn() {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch (e2) {
    return;
  }
}
function dn() {
  try {
    return (/* @__PURE__ */ new Date()).getTimezoneOffset();
  } catch (e2) {
    return;
  }
}
var _n = { flags: W, surveys: U };
var hn = ["cookie", "localstorage", "localstorage+cookie", "sessionstorage", "memory"];
var pn = "main";
var gn = class {
  constructor(e2, t2, r2) {
    if (void 0 === r2 && (r2 = true), this._slotState = {}, this._splitStorageEligible = false, this._splitStorage = false, this._config = e2, this._ownsSplitStorage = r2, this.props = {}, this._campaign_params_saved = false, this._name = ((e3) => {
      var t3 = "";
      return e3.token && (t3 = e3.token.replace(/\+/g, "PL").replace(/\//g, "SL").replace(/=/g, "EQ")), e3.persistence_name ? "ph_" + e3.persistence_name : "ph_" + t3 + "_posthog";
    })(e2), this._storage = this._buildStorage(e2), this._splitStorage = this._resolveSplitStorage(e2), this.load(), e2.debug && fr.info("Persistence loaded", e2.persistence, i({}, this.props)), this.update_config(e2, e2, t2), this.save(), fe) {
      var s2 = () => this.flush();
      Tr(fe, "beforeunload", s2, { capture: false }), Tr(fe, "pagehide", s2, { capture: false });
    }
  }
  _saveDebounceMs() {
    var e2, t2 = null == (e2 = this._config) ? void 0 : e2.persistence_save_debounce_ms;
    return nt(t2) && t2 > 0 ? t2 : 0;
  }
  isDisabled() {
    return !!this._disabled;
  }
  _buildStorage(e2) {
    -1 === hn.indexOf(e2.persistence.toLowerCase()) && (fr.critical("Unknown persistence type " + e2.persistence + "; falling back to localStorage+cookie"), e2.persistence = "localStorage+cookie");
    var t2, r2 = (function(e3, t3) {
      void 0 === e3 && (e3 = []), void 0 === t3 && (t3 = false);
      var r3 = [...Hr, ...e3];
      return i({}, qr, { _parse(e4) {
        try {
          var i2 = {};
          try {
            i2 = Br._parse(e4) || {};
          } catch (e5) {
          }
          var r4, s3 = JSON.parse(qr._get(e4) || "{}");
          if (t3) {
            var n3 = {};
            for (var o2 in i2) {
              var a2 = i2[o2];
              rt(a2) || "" === a2 || (n3[o2] = a2);
            }
            r4 = wr(s3, n3);
          } else r4 = wr(i2, s3);
          return qr._set(e4, r4), r4;
        } catch (e5) {
        }
        return null;
      }, _set(e4, t4, i2, s3, n3, o2) {
        var a2 = qr._set(e4, t4, void 0, void 0, o2);
        try {
          var l2 = {};
          r3.forEach(((e5) => {
            t4[e5] && (l2[e5] = t4[e5]);
          })), Object.keys(l2).length && Br._set(e4, l2, i2, s3, n3, o2);
        } catch (e5) {
          qr._error(e5);
        }
        return a2;
      }, _remove(e4, t4) {
        try {
          null == fe || fe.localStorage.removeItem(e4), Br._remove(e4, t4);
        } catch (e5) {
          qr._error(e5);
        }
      } });
    })(e2.cookie_persisted_properties || [], e2.__preview_cookie_wins_on_conflict || false), s2 = false, n2 = e2.persistence.toLowerCase();
    return "localstorage" === n2 && qr._is_supported() ? (t2 = qr, s2 = true) : "localstorage+cookie" === n2 && r2._is_supported() ? (t2 = r2, s2 = true) : "sessionstorage" === n2 && Wr._is_supported() ? t2 = Wr : "memory" === n2 ? t2 = jr : "cookie" === n2 ? t2 = Br : r2._is_supported() ? (t2 = r2, s2 = true) : t2 = Br, this._splitStorageEligible = s2, t2;
  }
  _groupEntryName(e2) {
    return this._name + "__" + e2;
  }
  _resolveSplitStorage(e2) {
    return this._splitStorageEligible && !!e2.split_storage;
  }
  _isFeatureFlagCacheStale(e2) {
    var t2 = null != e2 ? e2 : this._config.feature_flag_cache_ttl_ms;
    if (!t2 || 0 >= t2) return false;
    var i2 = this.props[W];
    return !i2 || "number" != typeof i2 || Date.now() - i2 > t2;
  }
  properties() {
    var e2 = {};
    return br(this.props, ((t2, i2) => {
      var r2 = Vs(i2);
      if ("derived" === (null == r2 ? void 0 : r2.exposure)) {
        if (null != r2.shouldSkipFromEventProperties && r2.shouldSkipFromEventProperties(t2, i2 === T ? () => this._isFeatureFlagCacheStale() : () => false)) return;
        r2.transformToEventProperties && wr(e2, r2.transformToEventProperties(t2));
      } else if (!r2 || "event" === r2.exposure) {
        if (null != r2 && null != r2.shouldSkipFromEventProperties && r2.shouldSkipFromEventProperties(t2, (() => false))) return;
        e2[i2] = t2;
      }
    })), e2;
  }
  load() {
    if (!this._disabled) {
      var e2 = this._storage._parse(this._name);
      e2 && (this.props = wr({}, e2)), this._splitStorage && this._loadGroupEntries();
    }
  }
  _loadGroupEntries() {
    for (var e2 of Hs) {
      var t2 = qr._parse(this._groupEntryName(e2));
      if (t2 && !Ze(t2)) {
        var i2 = this._slotWriteState(e2);
        i2.persisted = true, this._mainCarriesGroupKey(e2) || (i2.fingerprint = this._entryFingerprint(t2, e2)), this._groupEntryIsStale(e2, t2) || wr(this.props, t2);
      }
    }
  }
  _mainCarriesGroupKey(e2) {
    return Object.keys(this.props).some(((t2) => {
      var i2;
      return (null == (i2 = Vs(t2)) ? void 0 : i2.storageGroup) === e2;
    }));
  }
  _groupEntryIsStale(e2, t2) {
    var i2 = _n[e2];
    if (!i2) return false;
    var r2 = t2[i2], s2 = this.props[i2];
    return nt(r2) && nt(s2) && s2 > r2;
  }
  refreshKey(e2) {
    var t2;
    if (!this._disabled) {
      var i2 = this._splitStorage ? null == (t2 = Vs(e2)) ? void 0 : t2.storageGroup : void 0, r2 = i2 ? qr._parse(this._groupEntryName(i2)) : this._storage._parse(this._name);
      if (r2 && e2 in r2) this._setProp(e2, r2[e2]);
      else {
        if (i2) {
          var s2 = this._storage._parse(this._name);
          if (s2 && e2 in s2) return void this._setProp(e2, s2[e2]);
        }
        this._deleteProp(e2);
      }
    }
  }
  save() {
    if (!this._disabled) {
      var e2 = this._saveDebounceMs();
      e2 > 0 ? et(this._pendingSaveTimer) && (this._pendingSaveTimer = setTimeout((() => {
        this._pendingSaveTimer = void 0, this._writeNow();
      }), e2)) : this._writeNow();
    }
  }
  flush() {
    et(this._pendingSaveTimer) || (clearTimeout(this._pendingSaveTimer), this._pendingSaveTimer = void 0, this._writeNow());
  }
  _writeNow() {
    this._disabled || (this._splitStorage ? this._writeNowSplit() : this._writeEntry(this._storage, this._name, this.props, pn));
  }
  _writeNowSplit() {
    var { main: e2, groups: t2 } = this._partitionProps();
    for (var i2 of (this._writeEntry(this._storage, this._name, e2, pn), Hs)) {
      var r2, s2 = t2[i2];
      (!Ze(s2) || null != (r2 = this._slotState[i2]) && r2.persisted) && this._writeEntry(qr, this._groupEntryName(i2), s2, i2);
    }
  }
  _partitionProps() {
    var e2 = {}, t2 = {};
    for (var i2 of Hs) t2[i2] = {};
    return br(this.props, ((i3, r2) => {
      var s2, n2 = null == (s2 = Vs(r2)) ? void 0 : s2.storageGroup;
      n2 ? t2[n2][r2] = i3 : e2[r2] = i3;
    })), { main: e2, groups: t2 };
  }
  _entryFingerprint(e2, t2) {
    if (t2 === pn) return JSON.stringify(e2) + "|" + this._expire_days + "|" + this._cross_subdomain + "|" + this._secure;
    var i2 = {};
    return br(e2, ((e3, t3) => {
      var r2;
      i2[t3] = null != (r2 = Vs(t3)) && r2.volatile ? "__volatile__" : e3;
    })), JSON.stringify(i2);
  }
  _writeEntry(e2, t2, i2, r2) {
    var s2 = this._slotWriteState(r2);
    if (r2 === pn || s2.dirty || et(s2.fingerprint)) {
      var n2;
      try {
        if ((n2 = this._entryFingerprint(i2, r2)) === s2.fingerprint) return void (s2.dirty = false);
      } catch (e3) {
        n2 = void 0;
      }
      e2._set(t2, i2, this._expire_days, this._cross_subdomain, this._secure, this._config.debug) ? (s2.dirty = false, r2 !== pn && (s2.persisted = true), et(n2) || (s2.fingerprint = n2)) : this._config.debug && fr.warn('failed to persist storage entry "' + t2 + '"; will retry on next save');
    }
  }
  remove(e2) {
    var { keepGroupEntries: t2 = false } = void 0 === e2 ? {} : e2;
    if (et(this._pendingSaveTimer) || (clearTimeout(this._pendingSaveTimer), this._pendingSaveTimer = void 0), this._storage._remove(this._name, false), this._storage._remove(this._name, true), !t2 && this._ownsSplitStorage) for (var i2 of Hs) qr._remove(this._groupEntryName(i2));
    t2 ? delete this._slotState[pn] : this._slotState = {};
  }
  clear() {
    this.remove(), this.props = {};
  }
  register_once(e2, t2, i2) {
    if (Xe(e2)) {
      et(t2) && (t2 = "None"), this._expire_days = et(i2) ? this._default_expiry : i2;
      var r2 = false;
      if (br(e2, ((e3, i3) => {
        this.props.hasOwnProperty(i3) && this.props[i3] !== t2 || (this._setProp(i3, e3), r2 = true);
      })), r2) return this.save(), true;
    }
    return false;
  }
  register(e2, t2) {
    if (Xe(e2)) {
      this._expire_days = et(t2) ? this._default_expiry : t2;
      var i2 = false;
      if (br(e2, ((t3, r2) => {
        e2.hasOwnProperty(r2) && this.props[r2] !== t3 && (this._setProp(r2, t3), i2 = true);
      })), i2) return this.save(), true;
    }
    return false;
  }
  unregister(e2) {
    e2 in this.props && (this._deleteProp(e2), this.save());
  }
  update_campaign_params() {
    if (!this._campaign_params_saved) {
      var e2 = tn(this._config.custom_campaign_params, this._config.mask_personal_data_properties, this._config.custom_personal_data_properties);
      Ze(Pr(e2)) || this.register(e2), this._campaign_params_saved = true;
    }
  }
  update_search_keyword() {
    var e2;
    this.register((e2 = null == be ? void 0 : be.referrer) ? sn(e2) : {});
  }
  update_referrer_info() {
    var e2;
    this.register_once({ $referrer: an(), $referring_domain: null != be && be.referrer && (null == (e2 = Ws(be.referrer)) ? void 0 : e2.host) || on }, void 0);
  }
  set_initial_person_info() {
    this.props[Y] || this.props[J] || this.register_once({ [X]: ln(this._config.mask_personal_data_properties, this._config.custom_personal_data_properties, this._config.disable_capture_url_hashes) }, void 0);
  }
  get_initial_props() {
    var e2 = {};
    br([J, Y], ((t3) => {
      var i3 = this.props[t3];
      i3 && br(i3, (function(t4, i4) {
        e2["$initial_" + We(i4)] = t4;
      }));
    }));
    var t2 = this.props[X];
    if (t2) {
      var i2 = (function(e3, t3) {
        void 0 === t3 && (t3 = false);
        var i3 = un(e3, t3), r2 = {};
        return br(i3, (function(e4, t4) {
          r2["$initial_" + We(t4)] = e4;
        })), r2;
      })(t2, this._config.disable_capture_url_hashes);
      wr(e2, i2);
    }
    return e2;
  }
  safe_merge(e2) {
    return br(this.props, (function(t2, i2) {
      i2 in e2 || (e2[i2] = t2);
    })), e2;
  }
  update_config(e2, t2, i2) {
    this._default_expiry = this._expire_days = e2.cookie_expiration, this.set_disabled(e2.disable_persistence || !!i2), this.set_cross_subdomain(e2.cross_subdomain_cookie), this.set_secure(e2.secure_cookie);
    var r2 = e2.persistence !== t2.persistence || !((e3, t3) => {
      if (e3.length !== t3.length) return false;
      var i3 = [...e3].sort(), r3 = [...t3].sort();
      return i3.every(((e4, t4) => e4 === r3[t4]));
    })(e2.cookie_persisted_properties || [], t2.cookie_persisted_properties || []), s2 = r2 ? this._buildStorage(e2) : this._storage, n2 = this._resolveSplitStorage(e2);
    if (r2 || n2 !== this._splitStorage) {
      var o2 = this.props;
      this.clear(), this._storage = s2, this._splitStorage = n2, this.props = o2, this.save();
    }
  }
  set_disabled(e2) {
    this._disabled = e2, this._disabled ? this.remove() : this.save();
  }
  set_cross_subdomain(e2) {
    e2 !== this._cross_subdomain && (this._cross_subdomain = e2, this.remove({ keepGroupEntries: true }), this.save());
  }
  set_secure(e2) {
    e2 !== this._secure && (this._secure = e2, this.remove({ keepGroupEntries: true }), this.save());
  }
  set_event_timer(e2, t2) {
    var i2 = this.props[c] || {};
    i2[e2] = t2, this._setProp(c, i2), this.save();
  }
  remove_event_timer(e2) {
    var t2 = this.props[c] || {}, i2 = t2[e2];
    return et(i2) || (delete t2[e2], this._setProp(c, t2), this.save()), i2;
  }
  get_property(e2) {
    return this.props[e2];
  }
  set_property(e2, t2) {
    this._setProp(e2, t2), this.save();
  }
  _setProp(e2, t2) {
    var i2;
    this.props[e2] = t2, null != (i2 = Vs(e2)) && i2.volatile || this._markGroupDirty(e2);
  }
  _deleteProp(e2) {
    delete this.props[e2], this._markGroupDirty(e2);
  }
  _markGroupDirty(e2) {
    var t2, i2 = null == (t2 = Vs(e2)) ? void 0 : t2.storageGroup;
    i2 && (this._slotWriteState(i2).dirty = true);
  }
  _slotWriteState(e2) {
    return this._slotState[e2] || (this._slotState[e2] = {});
  }
};
var vn = { Activation: "events", Cancellation: "cancelEvents" };
var bn = { Popover: "popover", API: "api", Widget: "widget", ExternalSurvey: "external_survey" };
var En = { Once: "once", Recurring: "recurring", Always: "always" };
var xn = { SHOWN: "survey shown", DISMISSED: "survey dismissed", SENT: "survey sent", ABANDONED: "survey abandoned" };
var Pn = { SURVEY_ID: "$survey_id", SURVEY_NAME: "$survey_name", SURVEY_RESPONSE: "$survey_response", SURVEY_ITERATION: "$survey_iteration", SURVEY_ITERATION_START_DATE: "$survey_iteration_start_date", SURVEY_PARTIALLY_COMPLETED: "$survey_partially_completed", SURVEY_SUBMISSION_ID: "$survey_submission_id", SURVEY_QUESTIONS: "$survey_questions", SURVEY_COMPLETED: "$survey_completed", PRODUCT_TOUR_ID: "$product_tour_id", SURVEY_LAST_SEEN_DATE: "$survey_last_seen_date", SURVEY_LANGUAGE: "$survey_language" };
var kn = { Popover: "popover", Inline: "inline" };
var Tn = { SHOWN: "product tour shown", DISMISSED: "product tour dismissed", COMPLETED: "product tour completed", STEP_SHOWN: "product tour step shown", STEP_COMPLETED: "product tour step completed", BUTTON_CLICKED: "product tour button clicked", STEP_SELECTOR_FAILED: "product tour step selector failed", BANNER_CONTAINER_SELECTOR_FAILED: "product tour banner container selector failed", BANNER_ACTION_CLICKED: "product tour banner action clicked" };
var Cn = { TOUR_ID: "$product_tour_id", TOUR_NAME: "$product_tour_name", TOUR_ITERATION: "$product_tour_iteration", TOUR_RENDER_REASON: "$product_tour_render_reason", TOUR_STEP_ID: "$product_tour_step_id", TOUR_STEP_ORDER: "$product_tour_step_order", TOUR_STEP_TYPE: "$product_tour_step_type", TOUR_DISMISS_REASON: "$product_tour_dismiss_reason", TOUR_BUTTON_TEXT: "$product_tour_button_text", TOUR_BUTTON_ACTION: "$product_tour_button_action", TOUR_BUTTON_LINK: "$product_tour_button_link", TOUR_BUTTON_TOUR_ID: "$product_tour_button_tour_id", TOUR_STEPS_COUNT: "$product_tour_steps_count", TOUR_STEP_SELECTOR: "$product_tour_step_selector", TOUR_STEP_SELECTOR_FOUND: "$product_tour_step_selector_found", TOUR_STEP_ELEMENT_TAG: "$product_tour_step_element_tag", TOUR_STEP_ELEMENT_ID: "$product_tour_step_element_id", TOUR_STEP_ELEMENT_CLASSES: "$product_tour_step_element_classes", TOUR_STEP_ELEMENT_TEXT: "$product_tour_step_element_text", TOUR_ERROR: "$product_tour_error", TOUR_MATCHES_COUNT: "$product_tour_matches_count", TOUR_FAILURE_PHASE: "$product_tour_failure_phase", TOUR_WAITED_FOR_ELEMENT: "$product_tour_waited_for_element", TOUR_WAIT_DURATION_MS: "$product_tour_wait_duration_ms", TOUR_BANNER_SELECTOR: "$product_tour_banner_selector", TOUR_LINKED_SURVEY_ID: "$product_tour_linked_survey_id", USE_MANUAL_SELECTOR: "$use_manual_selector", INFERENCE_DATA_PRESENT: "$inference_data_present", TOUR_LAST_SEEN_DATE: "$product_tour_last_seen_date", TOUR_TYPE: "$product_tour_type" };
var Fn = mr("[RateLimiter]");
var Rn = class {
  constructor(e2) {
    this.serverLimits = {}, this.lastEventRateLimited = false, this.checkForLimiting = (e3) => {
      var t2 = e3.text;
      if (t2 && t2.length) try {
        (JSON.parse(t2).quota_limited || []).forEach(((e4) => {
          Fn.info((e4 || "events") + " is quota limited."), this.serverLimits[e4] = (/* @__PURE__ */ new Date()).getTime() + 6e4;
        }));
      } catch (e4) {
        return void Fn.warn('could not rate limit - continuing. Error: "' + (null == e4 ? void 0 : e4.message) + '"', { text: t2 });
      }
    }, this.instance = e2, this.lastEventRateLimited = this.clientRateLimitContext(true).isRateLimited;
  }
  get captureEventsPerSecond() {
    var e2;
    return (null == (e2 = this.instance.config.rate_limiting) ? void 0 : e2.events_per_second) || 10;
  }
  get captureEventsBurstLimit() {
    var e2;
    return Math.max((null == (e2 = this.instance.config.rate_limiting) ? void 0 : e2.events_burst_limit) || 10 * this.captureEventsPerSecond, this.captureEventsPerSecond);
  }
  clientRateLimitContext(e2) {
    var t2, i2, r2;
    void 0 === e2 && (e2 = false);
    var { captureEventsBurstLimit: s2, captureEventsPerSecond: n2 } = this, o2 = (/* @__PURE__ */ new Date()).getTime(), a2 = null !== (t2 = null == (i2 = this.instance.persistence) ? void 0 : i2.get_property(K)) && void 0 !== t2 ? t2 : { tokens: s2, last: o2 };
    a2.tokens += (o2 - a2.last) / 1e3 * n2, a2.last = o2, a2.tokens > s2 && (a2.tokens = s2);
    var l2 = 1 > a2.tokens;
    return l2 || e2 || (a2.tokens = Math.max(0, a2.tokens - 1)), !l2 || this.lastEventRateLimited || e2 || this.instance.capture("$$client_ingestion_warning", { $$client_ingestion_warning_message: "posthog-js client rate limited. Config is set to " + n2 + " events per second and " + s2 + " events burst limit." }, { skip_client_rate_limiting: true }), this.lastEventRateLimited = l2, null == (r2 = this.instance.persistence) || r2.set_property(K, a2), { isRateLimited: l2, remainingTokens: a2.tokens };
  }
  isServerRateLimited(e2) {
    var t2 = this.serverLimits[e2 || "events"] || false;
    return false !== t2 && (/* @__PURE__ */ new Date()).getTime() < t2;
  }
};
var Ln = mr("[RemoteConfig]");
var An = class {
  constructor(e2) {
    this._instance = e2;
  }
  get remoteConfig() {
    var e2;
    return null == (e2 = Ie._POSTHOG_REMOTE_CONFIG) || null == (e2 = e2[this._instance.config.token]) ? void 0 : e2.config;
  }
  _loadRemoteConfigJs(e2) {
    var t2, i2;
    null != (t2 = Ie.__PosthogExtensions__) && t2.loadExternalDependency ? null == (i2 = Ie.__PosthogExtensions__) || null == i2.loadExternalDependency || i2.loadExternalDependency(this._instance, "remote-config", (() => e2(this.remoteConfig))) : e2();
  }
  _loadRemoteConfigJSON(e2) {
    this._instance._send_request({ method: "GET", url: this._instance.requestRouter.endpointFor("assets", "/array/" + this._instance.config.token + "/config"), callback(t2) {
      e2(t2.json);
    } });
  }
  load() {
    try {
      if (this.remoteConfig) return Ln.info("Using preloaded remote config", this.remoteConfig), this._onRemoteConfig(this.remoteConfig), void this._startRefreshInterval();
      if (this._instance._shouldDisableFlags()) return void Ln.warn("Remote config is disabled. Falling back to local config.");
      this._loadRemoteConfigJs(((e2) => {
        if (!e2) return Ln.info("No config found after loading remote JS config. Falling back to JSON."), void this._loadRemoteConfigJSON(((e3) => {
          this._onRemoteConfig(e3), this._startRefreshInterval();
        }));
        this._onRemoteConfig(e2), this._startRefreshInterval();
      }));
    } catch (e2) {
      Ln.error("Error loading remote config", e2);
    }
  }
  stop() {
    this._refreshInterval && (clearInterval(this._refreshInterval), this._refreshInterval = void 0);
  }
  refresh() {
    !this._instance._shouldDisableFlags() && be && "hidden" !== be.visibilityState && this._instance.reloadFeatureFlags();
  }
  _startRefreshInterval() {
    var e2;
    if (!this._refreshInterval) {
      var t2 = null !== (e2 = this._instance.config.remote_config_refresh_interval_ms) && void 0 !== e2 ? e2 : 3e5;
      0 !== t2 && (this._refreshInterval = setInterval((() => {
        this.refresh();
      }), t2));
    }
  }
  _onRemoteConfig(e2) {
    var t2;
    e2 || Ln.error("Failed to fetch remote config from PostHog."), this._instance._onRemoteConfig(null != e2 ? e2 : {}), false !== (null == e2 ? void 0 : e2.hasFeatureFlags) && (this._instance.config.advanced_disable_feature_flags_on_first_load || null == (t2 = this._instance.featureFlags) || t2.ensureFlagsLoaded());
  }
};
var On = { GZipJS: "gzip-js", Base64: "base64" };
var $n = Uint8Array;
var Dn = Uint16Array;
var Nn = Uint32Array;
var Bn = new $n([0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0, 0, 0, 0]);
var Un = new $n([0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13, 0, 0]);
var qn = new $n([16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15]);
var Hn = function(e2, t2) {
  for (var i2 = new Dn(31), r2 = 0; 31 > r2; ++r2) i2[r2] = t2 += 1 << e2[r2 - 1];
  var s2 = new Nn(i2[30]);
  for (r2 = 1; 30 > r2; ++r2) for (var n2 = i2[r2]; i2[r2 + 1] > n2; ++n2) s2[n2] = n2 - i2[r2] << 5 | r2;
  return [i2, s2];
};
var zn = Hn(Bn, 2);
var jn = zn[1];
zn[0][28] = 258, jn[258] = 28;
for (Vn = Hn(Un, 0)[1], Wn = new Dn(32768), Gn = 0; 32768 > Gn; ++Gn) {
  Qn = (43690 & Gn) >>> 1 | (21845 & Gn) << 1;
  Wn[Gn] = ((65280 & (Qn = (61680 & (Qn = (52428 & Qn) >>> 2 | (13107 & Qn) << 2)) >>> 4 | (3855 & Qn) << 4)) >>> 8 | (255 & Qn) << 8) >>> 1;
}
var Qn;
var Vn;
var Wn;
var Gn;
var Kn = function(e2, t2, i2) {
  for (var r2 = e2.length, s2 = 0, n2 = new Dn(t2); r2 > s2; ++s2) ++n2[e2[s2] - 1];
  var o2, a2 = new Dn(t2);
  for (s2 = 0; t2 > s2; ++s2) a2[s2] = a2[s2 - 1] + n2[s2 - 1] << 1;
  if (i2) {
    o2 = new Dn(1 << t2);
    var l2 = 15 - t2;
    for (s2 = 0; r2 > s2; ++s2) if (e2[s2]) for (var u2 = s2 << 4 | e2[s2], c2 = t2 - e2[s2], d2 = a2[e2[s2] - 1]++ << c2, _2 = d2 | (1 << c2) - 1; _2 >= d2; ++d2) o2[Wn[d2] >>> l2] = u2;
  } else for (o2 = new Dn(r2), s2 = 0; r2 > s2; ++s2) o2[s2] = Wn[a2[e2[s2] - 1]++] >>> 15 - e2[s2];
  return o2;
};
var Yn = new $n(288);
for (Gn = 0; 144 > Gn; ++Gn) Yn[Gn] = 8;
for (Gn = 144; 256 > Gn; ++Gn) Yn[Gn] = 9;
for (Gn = 256; 280 > Gn; ++Gn) Yn[Gn] = 7;
for (Gn = 280; 288 > Gn; ++Gn) Yn[Gn] = 8;
var Jn = new $n(32);
for (Gn = 0; 32 > Gn; ++Gn) Jn[Gn] = 5;
var Xn = Kn(Yn, 9, 0);
var Zn = Kn(Jn, 5, 0);
var eo = function(e2) {
  return (e2 / 8 >> 0) + (7 & e2 && 1);
};
var to = function(e2, t2, i2) {
  (null == i2 || i2 > e2.length) && (i2 = e2.length);
  var r2 = new (e2 instanceof Dn ? Dn : e2 instanceof Nn ? Nn : $n)(i2 - t2);
  return r2.set(e2.subarray(t2, i2)), r2;
};
var io = function(e2, t2, i2) {
  var r2 = t2 / 8 >> 0;
  e2[r2] |= i2 <<= 7 & t2, e2[r2 + 1] |= i2 >>> 8;
};
var ro = function(e2, t2, i2) {
  var r2 = t2 / 8 >> 0;
  e2[r2] |= i2 <<= 7 & t2, e2[r2 + 1] |= i2 >>> 8, e2[r2 + 2] |= i2 >>> 16;
};
var so = function(e2, t2) {
  for (var i2 = [], r2 = 0; e2.length > r2; ++r2) e2[r2] && i2.push({ s: r2, f: e2[r2] });
  var s2 = i2.length, n2 = i2.slice();
  if (!s2) return [new $n(0), 0];
  if (1 == s2) {
    var o2 = new $n(i2[0].s + 1);
    return o2[i2[0].s] = 1, [o2, 1];
  }
  i2.sort((function(e3, t3) {
    return e3.f - t3.f;
  })), i2.push({ s: -1, f: 25001 });
  var a2 = i2[0], l2 = i2[1], u2 = 0, c2 = 1, d2 = 2;
  for (i2[0] = { s: -1, f: a2.f + l2.f, l: a2, r: l2 }; c2 != s2 - 1; ) a2 = i2[i2[d2].f > i2[u2].f ? u2++ : d2++], l2 = i2[u2 != c2 && i2[d2].f > i2[u2].f ? u2++ : d2++], i2[c2++] = { s: -1, f: a2.f + l2.f, l: a2, r: l2 };
  var _2 = n2[0].s;
  for (r2 = 1; s2 > r2; ++r2) n2[r2].s > _2 && (_2 = n2[r2].s);
  var h2 = new Dn(_2 + 1), p2 = no(i2[c2 - 1], h2, 0);
  if (p2 > t2) {
    r2 = 0;
    var g2 = 0, v2 = p2 - t2, f2 = 1 << v2;
    for (n2.sort((function(e3, t3) {
      return h2[t3.s] - h2[e3.s] || e3.f - t3.f;
    })); s2 > r2; ++r2) {
      var m2 = n2[r2].s;
      if (t2 >= h2[m2]) break;
      g2 += f2 - (1 << p2 - h2[m2]), h2[m2] = t2;
    }
    for (g2 >>>= v2; g2 > 0; ) {
      var y2 = n2[r2].s;
      t2 > h2[y2] ? g2 -= 1 << t2 - h2[y2]++ - 1 : ++r2;
    }
    for (; r2 >= 0 && g2; --r2) {
      var b2 = n2[r2].s;
      h2[b2] == t2 && (--h2[b2], ++g2);
    }
    p2 = t2;
  }
  return [new $n(h2), p2];
};
var no = function(e2, t2, i2) {
  return -1 == e2.s ? Math.max(no(e2.l, t2, i2 + 1), no(e2.r, t2, i2 + 1)) : t2[e2.s] = i2;
};
var oo = function(e2) {
  for (var t2 = e2.length; t2 && !e2[--t2]; ) ;
  for (var i2 = new Dn(++t2), r2 = 0, s2 = e2[0], n2 = 1, o2 = function(e3) {
    i2[r2++] = e3;
  }, a2 = 1; t2 >= a2; ++a2) if (e2[a2] == s2 && a2 != t2) ++n2;
  else {
    if (!s2 && n2 > 2) {
      for (; n2 > 138; n2 -= 138) o2(32754);
      n2 > 2 && (o2(n2 > 10 ? n2 - 11 << 5 | 28690 : n2 - 3 << 5 | 12305), n2 = 0);
    } else if (n2 > 3) {
      for (o2(s2), --n2; n2 > 6; n2 -= 6) o2(8304);
      n2 > 2 && (o2(n2 - 3 << 5 | 8208), n2 = 0);
    }
    for (; n2--; ) o2(s2);
    n2 = 1, s2 = e2[a2];
  }
  return [i2.subarray(0, r2), t2];
};
var ao = function(e2, t2) {
  for (var i2 = 0, r2 = 0; t2.length > r2; ++r2) i2 += e2[r2] * t2[r2];
  return i2;
};
var lo = function(e2, t2, i2) {
  var r2 = i2.length, s2 = eo(t2 + 2);
  e2[s2] = 255 & r2, e2[s2 + 1] = r2 >>> 8, e2[s2 + 2] = 255 ^ e2[s2], e2[s2 + 3] = 255 ^ e2[s2 + 1];
  for (var n2 = 0; r2 > n2; ++n2) e2[s2 + n2 + 4] = i2[n2];
  return 8 * (s2 + 4 + r2);
};
var uo = function(e2, t2, i2, r2, s2, n2, o2, a2, l2, u2, c2) {
  io(t2, c2++, i2), ++s2[256];
  for (var d2 = so(s2, 15), _2 = d2[0], h2 = d2[1], p2 = so(n2, 15), g2 = p2[0], v2 = p2[1], f2 = oo(_2), m2 = f2[0], y2 = f2[1], b2 = oo(g2), w2 = b2[0], S2 = b2[1], E2 = new Dn(19), x2 = 0; m2.length > x2; ++x2) E2[31 & m2[x2]]++;
  for (x2 = 0; w2.length > x2; ++x2) E2[31 & w2[x2]]++;
  for (var P2 = so(E2, 7), k2 = P2[0], I2 = P2[1], T2 = 19; T2 > 4 && !k2[qn[T2 - 1]]; --T2) ;
  var C2, F2, R2, L2, A2 = u2 + 5 << 3, M2 = ao(s2, Yn) + ao(n2, Jn) + o2, O2 = ao(s2, _2) + ao(n2, g2) + o2 + 14 + 3 * T2 + ao(E2, k2) + (2 * E2[16] + 3 * E2[17] + 7 * E2[18]);
  if (M2 >= A2 && O2 >= A2) return lo(t2, c2, e2.subarray(l2, l2 + u2));
  if (io(t2, c2, 1 + (M2 > O2)), c2 += 2, M2 > O2) {
    C2 = Kn(_2, h2, 0), F2 = _2, R2 = Kn(g2, v2, 0), L2 = g2;
    var D2 = Kn(k2, I2, 0);
    for (io(t2, c2, y2 - 257), io(t2, c2 + 5, S2 - 1), io(t2, c2 + 10, T2 - 4), c2 += 14, x2 = 0; T2 > x2; ++x2) io(t2, c2 + 3 * x2, k2[qn[x2]]);
    c2 += 3 * T2;
    for (var N2 = [m2, w2], B2 = 0; 2 > B2; ++B2) {
      var U2 = N2[B2];
      for (x2 = 0; U2.length > x2; ++x2) io(t2, c2, D2[q2 = 31 & U2[x2]]), c2 += k2[q2], q2 > 15 && (io(t2, c2, U2[x2] >>> 5 & 127), c2 += U2[x2] >>> 12);
    }
  } else C2 = Xn, F2 = Yn, R2 = Zn, L2 = Jn;
  for (x2 = 0; a2 > x2; ++x2) if (r2[x2] > 255) {
    var q2;
    ro(t2, c2, C2[257 + (q2 = r2[x2] >>> 18 & 31)]), c2 += F2[q2 + 257], q2 > 7 && (io(t2, c2, r2[x2] >>> 23 & 31), c2 += Bn[q2]);
    var H2 = 31 & r2[x2];
    ro(t2, c2, R2[H2]), c2 += L2[H2], H2 > 3 && (ro(t2, c2, r2[x2] >>> 5 & 8191), c2 += Un[H2]);
  } else ro(t2, c2, C2[r2[x2]]), c2 += F2[r2[x2]];
  return ro(t2, c2, C2[256]), c2 + F2[256];
};
var co = new Nn([65540, 131080, 131088, 131104, 262176, 1048704, 1048832, 2114560, 2117632]);
var _o = (function() {
  for (var e2 = new Nn(256), t2 = 0; 256 > t2; ++t2) {
    for (var i2 = t2, r2 = 9; --r2; ) i2 = (1 & i2 && 3988292384) ^ i2 >>> 1;
    e2[t2] = i2;
  }
  return e2;
})();
var ho = function(e2, t2, i2) {
  for (; i2; ++t2) e2[t2] = i2, i2 >>>= 8;
};
function po(e2, t2) {
  void 0 === t2 && (t2 = {});
  var i2 = /* @__PURE__ */ (function() {
    var e3 = 4294967295;
    return { p(t3) {
      for (var i3 = e3, r3 = 0; t3.length > r3; ++r3) i3 = _o[255 & i3 ^ t3[r3]] ^ i3 >>> 8;
      e3 = i3;
    }, d() {
      return 4294967295 ^ e3;
    } };
  })(), r2 = e2.length;
  i2.p(e2);
  var s2, n2, o2, a2, l2, u2 = (a2 = 10 + ((s2 = t2).filename && s2.filename.length + 1 || 0), l2 = 8, (function(e3, t3, i3, r3, s3, n3) {
    var o3 = e3.length, a3 = new $n(r3 + o3 + 5 * (1 + Math.floor(o3 / 7e3)) + s3), l3 = a3.subarray(r3, a3.length - s3), u3 = 0;
    if (!t3 || 8 > o3) for (var c3 = 0; o3 >= c3; c3 += 65535) {
      var d2 = c3 + 65535;
      o3 > d2 ? u3 = lo(l3, u3, e3.subarray(c3, d2)) : (l3[c3] = true, u3 = lo(l3, u3, e3.subarray(c3, o3)));
    }
    else {
      for (var _2 = co[t3 - 1], h2 = _2 >>> 13, p2 = 8191 & _2, g2 = (1 << i3) - 1, v2 = new Dn(32768), f2 = new Dn(g2 + 1), m2 = Math.ceil(i3 / 3), y2 = 2 * m2, b2 = function(t4) {
        return (e3[t4] ^ e3[t4 + 1] << m2 ^ e3[t4 + 2] << y2) & g2;
      }, w2 = new Nn(25e3), S2 = new Dn(288), E2 = new Dn(32), x2 = 0, P2 = 0, k2 = (c3 = 0, 0), I2 = 0, T2 = 0; o3 > c3; ++c3) {
        var C2 = b2(c3), F2 = 32767 & c3, R2 = f2[C2];
        if (v2[F2] = R2, f2[C2] = F2, c3 >= I2) {
          var L2 = o3 - c3;
          if ((x2 > 7e3 || k2 > 24576) && L2 > 423) {
            u3 = uo(e3, l3, 0, w2, S2, E2, P2, k2, T2, c3 - T2, u3), k2 = x2 = P2 = 0, T2 = c3;
            for (var A2 = 0; 286 > A2; ++A2) S2[A2] = 0;
            for (A2 = 0; 30 > A2; ++A2) E2[A2] = 0;
          }
          var M2 = 2, O2 = 0, D2 = p2, N2 = F2 - R2 & 32767;
          if (L2 > 2 && C2 == b2(c3 - N2)) for (var B2 = Math.min(h2, L2) - 1, U2 = Math.min(32767, c3), q2 = Math.min(258, L2); U2 >= N2 && --D2 && F2 != R2; ) {
            if (e3[c3 + M2] == e3[c3 + M2 - N2]) {
              for (var H2 = 0; q2 > H2 && e3[c3 + H2] == e3[c3 + H2 - N2]; ++H2) ;
              if (H2 > M2) {
                if (M2 = H2, O2 = N2, H2 > B2) break;
                var z2 = Math.min(N2, H2 - 2), j2 = 0;
                for (A2 = 0; z2 > A2; ++A2) {
                  var V2 = c3 - N2 + A2 + 32768 & 32767, W2 = V2 - v2[V2] + 32768 & 32767;
                  W2 > j2 && (j2 = W2, R2 = V2);
                }
              }
            }
            N2 += (F2 = R2) - (R2 = v2[F2]) + 32768 & 32767;
          }
          if (O2) {
            w2[k2++] = 268435456 | jn[M2] << 18 | Vn[O2];
            var G2 = 31 & jn[M2], Q2 = 31 & Vn[O2];
            P2 += Bn[G2] + Un[Q2], ++S2[257 + G2], ++E2[Q2], I2 = c3 + M2, ++x2;
          } else w2[k2++] = e3[c3], ++S2[e3[c3]];
        }
      }
      u3 = uo(e3, l3, true, w2, S2, E2, P2, k2, T2, c3 - T2, u3);
    }
    return to(a3, 0, r3 + eo(u3) + s3);
  })(n2 = e2, null == (o2 = t2).level ? 6 : o2.level, null == o2.mem ? Math.ceil(1.5 * Math.max(8, Math.min(13, Math.log(n2.length)))) : 12 + o2.mem, a2, l2)), c2 = u2.length;
  return (function(e3, t3) {
    var i3 = t3.filename;
    if (e3[0] = 31, e3[1] = 139, e3[2] = 8, e3[8] = 2 > t3.level ? 4 : 9 == t3.level ? 2 : 0, e3[9] = 3, 0 != t3.mtime && ho(e3, 4, Math.floor(new Date(t3.mtime || Date.now()) / 1e3)), i3) {
      e3[3] = 8;
      for (var r3 = 0; i3.length >= r3; ++r3) e3[r3 + 10] = i3.charCodeAt(r3);
    }
  })(u2, t2), ho(u2, c2 - 8, i2.d()), ho(u2, c2 - 4, r2), u2;
}
var go = !!Ee || !!Se;
var vo = "text/plain";
var fo = false;
var mo = (e2, t2) => {
  var [i2, r2] = e2.split("#"), [s2, n2] = i2.split("?");
  if (!n2) return e2;
  var o2 = n2.split("&").filter(((e3) => e3.split("=")[0] !== t2)).join("&");
  return s2 + (o2 ? "?" + o2 : "") + (r2 ? "#" + r2 : "");
};
var yo = function(e2, t2, r2) {
  var s2;
  void 0 === r2 && (r2 = true);
  var [n2, o2] = e2.split("?"), a2 = i({}, t2), l2 = null !== (s2 = null == o2 ? void 0 : o2.split("&").map(((e3) => {
    var t3, [i2, s3] = e3.split("="), n3 = r2 && null !== (t3 = a2[i2]) && void 0 !== t3 ? t3 : s3;
    return delete a2[i2], i2 + "=" + n3;
  }))) && void 0 !== s2 ? s2 : [], u2 = (function(e3, t3) {
    var i2, r3;
    void 0 === t3 && (t3 = "&");
    var s3 = [];
    return br(e3, (function(e4, t4) {
      et(e4) || et(t4) || "undefined" === t4 || (i2 = encodeURIComponent(((e5) => e5 instanceof File)(e4) ? e4.name : e4.toString()), r3 = encodeURIComponent(t4), s3[s3.length] = r3 + "=" + i2);
    })), s3.join(t3);
  })(a2);
  return u2 && l2.push(u2), n2 + "?" + l2.join("&");
};
var bo = (e2, t2) => JSON.stringify(e2, ((e3, t3) => "bigint" == typeof t3 ? t3.toString() : t3), t2);
var wo = (e2) => {
  if (e2._encodedBody) return e2._encodedBody;
  var { data: t2, compression: i2 } = e2;
  if (t2) {
    if (i2 === On.GZipJS) {
      var r2 = po((function(e3, t3) {
        var i3 = e3.length;
        if ("undefined" != typeof TextEncoder) return new TextEncoder().encode(e3);
        for (var r3 = new $n(e3.length + (e3.length >>> 1)), s3 = 0, n3 = function(e4) {
          r3[s3++] = e4;
        }, o3 = 0; i3 > o3; ++o3) {
          if (s3 + 5 > r3.length) {
            var a2 = new $n(s3 + 8 + (i3 - o3 << 1));
            a2.set(r3), r3 = a2;
          }
          var l2 = e3.charCodeAt(o3);
          128 > l2 ? n3(l2) : 2048 > l2 ? (n3(192 | l2 >>> 6), n3(128 | 63 & l2)) : l2 > 55295 && 57344 > l2 ? (n3(240 | (l2 = 65536 + (1047552 & l2) | 1023 & e3.charCodeAt(++o3)) >>> 18), n3(128 | l2 >>> 12 & 63), n3(128 | l2 >>> 6 & 63), n3(128 | 63 & l2)) : (n3(224 | l2 >>> 12), n3(128 | l2 >>> 6 & 63), n3(128 | 63 & l2));
        }
        return to(r3, 0, s3);
      })(bo(t2)), { mtime: 0 });
      return { contentType: vo, body: r2.buffer.slice(r2.byteOffset, r2.byteOffset + r2.byteLength), estimatedSize: r2.byteLength };
    }
    if (i2 === On.Base64) {
      var s2 = (function(e3) {
        return e3 ? btoa(encodeURIComponent(e3).replace(/%([0-9A-F]{2})/g, ((e4, t3) => String.fromCharCode(parseInt(t3, 16))))) : e3;
      })(bo(t2)), n2 = ((e3) => "data=" + encodeURIComponent("string" == typeof e3 ? e3 : bo(e3)))(s2);
      return { contentType: "application/x-www-form-urlencoded", body: n2, estimatedSize: new Blob([n2]).size };
    }
    var o2 = bo(t2);
    return { contentType: "application/json", body: o2, estimatedSize: new Blob([o2]).size };
  }
};
var So = (e2) => {
  var t2, r2, s2, n2 = wo(e2);
  return !n2 || (r2 = e2.compression, s2 = Gs(e2.url, "compression"), r2 !== Ae.GZipJS && s2 !== Ae.GZipJS && "gzip" !== s2) || ((t2 = n2.body) instanceof ArrayBuffer ? De(new Uint8Array(t2)) : ArrayBuffer.isView(t2) && De(new Uint8Array(t2.buffer, t2.byteOffset, t2.byteLength))) ? { url: e2.url, encodedBody: n2 } : (fo = true, { url: mo(e2.url, "compression"), encodedBody: wo(i({}, e2, { compression: void 0, _encodedBody: void 0 })) });
};
var Eo = (e2) => {
  try {
    return So(e2);
  } catch (t2) {
    return fr.error(t2), void (null == e2.callback || e2.callback({ statusCode: 0, error: t2 }));
  }
};
var xo = (function() {
  var e2 = t((function* (e3) {
    var t2 = bo(e3.data), r2 = yield (function(e4, t3, i2) {
      return qe.apply(this, arguments);
    })(t2, n.DEBUG, { rethrow: true });
    if (!r2) return e3;
    var s2 = yield r2.arrayBuffer();
    return i({}, e3, { _encodedBody: { contentType: vo, body: s2, estimatedSize: s2.byteLength } });
  }));
  return function(t2) {
    return e2.apply(this, arguments);
  };
})();
var Po = (e2, t2) => yo(e2, { _: (/* @__PURE__ */ new Date()).getTime().toString(), ver: n.JS_SDK_VERSION, compression: t2 });
var ko = [];
Se && ko.push({ transport: "fetch", method(e2) {
  var t2, r2 = Eo(e2);
  if (r2) {
    var { url: s2, encodedBody: n2 } = r2, { contentType: o2, body: a2, estimatedSize: l2 } = null != n2 ? n2 : {}, u2 = new Headers();
    br(e2.headers, (function(e3, t3) {
      u2.append(t3, e3);
    })), o2 && u2.append("Content-Type", o2);
    var c2 = null, d2 = null;
    if (xe) {
      var _2 = new xe();
      c2 = { signal: _2.signal, timeout: setTimeout((() => {
        var t3, i2;
        t3 = e2.timeout, (i2 = new Error("PostHog request timed out" + (t3 ? " after " + t3 + "ms" : ""))).name = "AbortError", _2.abort(d2 = i2);
      }), e2.timeout) };
    }
    Se(s2, i({ method: (null == e2 ? void 0 : e2.method) || "GET", headers: u2, keepalive: "POST" === e2.method && 52428.8 > (l2 || 0), body: a2, signal: null == (t2 = c2) ? void 0 : t2.signal }, e2.fetchOptions)).then(((t3) => t3.text().then(((i2) => {
      var r3 = { statusCode: t3.status, text: i2 };
      if (200 === t3.status) try {
        r3.json = JSON.parse(i2);
      } catch (e3) {
        fr.error(e3);
      }
      null == e2.callback || e2.callback(r3);
    })))).catch(((t3) => {
      t3 === d2 ? fr.warn(t3) : fr.error(t3), null == e2.callback || e2.callback({ statusCode: 0, error: t3 });
    })).finally((() => c2 ? clearTimeout(c2.timeout) : null));
  }
} }), Ee && ko.push({ transport: "XHR", method(e2) {
  var t2 = Eo(e2);
  if (t2) {
    var i2 = new Ee(), { url: r2, encodedBody: s2 } = t2;
    i2.open(e2.method || "GET", r2, true);
    var { contentType: n2, body: o2 } = null != s2 ? s2 : {};
    br(e2.headers, (function(e3, t3) {
      i2.setRequestHeader(t3, e3);
    })), n2 && i2.setRequestHeader("Content-Type", n2), e2.timeout && (i2.timeout = e2.timeout), i2.onreadystatechange = () => {
      if (4 === i2.readyState) {
        var t3 = { statusCode: i2.status, text: i2.responseText };
        if (200 === i2.status) try {
          t3.json = JSON.parse(i2.responseText);
        } catch (e3) {
        }
        null == e2.callback || e2.callback(t3);
      }
    }, i2.send(o2);
  }
} }), null != ye && ye.sendBeacon && ko.push({ transport: "sendBeacon", method(e2) {
  try {
    var { url: t2, encodedBody: i2 } = So(e2), { contentType: r2, body: s2 } = null != i2 ? i2 : {};
    if (!s2) return;
    var n2 = s2 instanceof Blob ? s2 : new Blob([s2], { type: r2 });
    ye.sendBeacon(t2, n2);
  } catch (e3) {
  }
} });
var Io = 3e3;
var To = class {
  constructor(e2, t2) {
    this._isPaused = true, this._queue = [], this._flushTimeoutMs = ft((null == t2 ? void 0 : t2.flush_interval_ms) || Io, 250, 5e3, fr.createLogger("flush interval"), Io), this._sendRequest = e2;
  }
  enqueue(e2) {
    this._queue.push(e2), this._flushTimeout || this._setFlushTimeout();
  }
  unload() {
    this._clearFlushTimeout();
    var e2 = this._queue.length > 0 ? this._formatQueue() : {}, t2 = Object.values(e2);
    [...t2.filter(((e3) => 0 === e3.url.indexOf("/e"))), ...t2.filter(((e3) => 0 !== e3.url.indexOf("/e")))].map(((e3) => {
      this._sendRequestSafely(i({}, e3, { transport: "sendBeacon" }));
    }));
  }
  enable() {
    this._isPaused = false, this._setFlushTimeout();
  }
  _setFlushTimeout() {
    var e2 = this;
    this._isPaused || (this._flushTimeout = setTimeout((() => {
      if (this._clearFlushTimeout(), this._queue.length > 0) {
        var t2 = this._formatQueue(), i2 = function() {
          var i3 = t2[r2], s2 = (/* @__PURE__ */ new Date()).getTime();
          i3.data && Ye(i3.data) && br(i3.data, ((e3) => {
            e3.offset = Math.abs(e3.timestamp - s2), delete e3.timestamp;
          })), e2._sendRequestSafely(i3);
        };
        for (var r2 in t2) i2();
      }
    }), this._flushTimeoutMs));
  }
  _sendRequestSafely(e2) {
    try {
      this._sendRequest(e2);
    } catch (e3) {
      fr.error(e3);
    }
  }
  _clearFlushTimeout() {
    clearTimeout(this._flushTimeout), this._flushTimeout = void 0;
  }
  _formatQueue() {
    var e2 = {};
    return br(this._queue, ((t2) => {
      var r2, s2 = t2, n2 = (s2 ? s2.batchKey : null) || s2.url;
      et(e2[n2]) && (e2[n2] = i({}, s2, { data: [] })), null == (r2 = e2[n2].data) || r2.push(s2.data);
    })), this._queue = [], e2;
  }
};
var Co = ["retriesPerformedSoFar"];
var Fo = class {
  constructor(e2) {
    this._isPolling = false, this._pollIntervalMs = 3e3, this._queue = [], this._instance = e2, this._queue = [], this._areWeOnline = true, !et(fe) && "onLine" in fe.navigator && (this._areWeOnline = fe.navigator.onLine, this._onlineListener = () => {
      this._areWeOnline = true, this._flush();
    }, this._offlineListener = () => {
      this._areWeOnline = false;
    }, Tr(fe, "online", this._onlineListener), Tr(fe, "offline", this._offlineListener));
  }
  get length() {
    return this._queue.length;
  }
  retriableRequest(e2) {
    var { retriesPerformedSoFar: t2 } = e2, s2 = r(e2, Co);
    ot(t2) && (s2.url = yo(s2.url, { retry_count: t2 })), this._instance._send_request(i({}, s2, { callback: (e3) => {
      if (200 !== e3.statusCode && (400 > e3.statusCode || e3.statusCode >= 500)) {
        if ((0 === e3.statusCode ? 3 : 10) > (null != t2 ? t2 : 0)) return void this._enqueue(i({ retriesPerformedSoFar: t2 }, s2));
        0 === e3.statusCode && fr.warn("Request failed before receiving an HTTP response; this can happen due to network issues, CORS, browser blocking, or ad blockers. Stopped retrying after " + (null != t2 ? t2 : 0) + " retries.");
      }
      null == s2.callback || s2.callback(e3);
    } }));
  }
  _enqueue(e2) {
    var t2 = e2.retriesPerformedSoFar || 0;
    e2.retriesPerformedSoFar = t2 + 1;
    var i2 = (function(e3) {
      var t3 = 3e3 * Math.pow(2, e3), i3 = t3 / 2, r3 = Math.min(18e5, t3), s3 = Math.random() - 0.5;
      return Math.ceil(r3 + s3 * (r3 - i3));
    })(t2), r2 = Date.now() + i2;
    this._queue.push({ retryAt: r2, requestOptions: e2 });
    var s2 = "Enqueued failed request for retry in " + i2;
    navigator.onLine || (s2 += " (Browser is offline)"), fr.warn(s2), this._isPolling || (this._isPolling = true, this._poll());
  }
  _poll() {
    if (this._poller && clearTimeout(this._poller), 0 === this._queue.length) return this._isPolling = false, void (this._poller = void 0);
    this._poller = setTimeout((() => {
      this._areWeOnline && this._queue.length > 0 && this._flush(), this._poll();
    }), this._pollIntervalMs);
  }
  _flush() {
    var e2 = Date.now(), t2 = [], i2 = this._queue.filter(((i3) => e2 > i3.retryAt || (t2.push(i3), false)));
    if (this._queue = t2, i2.length > 0) for (var { requestOptions: r2 } of i2) this.retriableRequest(r2);
  }
  unload() {
    for (var { requestOptions: e2 } of (this._poller && (clearTimeout(this._poller), this._poller = void 0), this._isPolling = false, et(fe) || (this._onlineListener && (fe.removeEventListener("online", this._onlineListener), this._onlineListener = void 0), this._offlineListener && (fe.removeEventListener("offline", this._offlineListener), this._offlineListener = void 0)), this._queue)) try {
      this._instance._send_request(i({}, e2, { transport: "sendBeacon" }));
    } catch (e3) {
      fr.error(e3);
    }
    this._queue = [];
  }
};
var Ro = class {
  constructor(e2) {
    this._updateScrollData = () => {
      var e3, t2, i2, r2;
      this._context || (this._context = {});
      var s2 = this.scrollElement(), n2 = this.scrollY(), o2 = s2 ? Math.max(0, s2.scrollHeight - s2.clientHeight) : 0, a2 = n2 + ((null == s2 ? void 0 : s2.clientHeight) || 0), l2 = (null == s2 ? void 0 : s2.scrollHeight) || 0;
      this._context.lastScrollY = Math.ceil(n2), this._context.maxScrollY = Math.max(n2, null !== (e3 = this._context.maxScrollY) && void 0 !== e3 ? e3 : 0), this._context.maxScrollHeight = Math.max(o2, null !== (t2 = this._context.maxScrollHeight) && void 0 !== t2 ? t2 : 0), this._context.lastContentY = a2, this._context.maxContentY = Math.max(a2, null !== (i2 = this._context.maxContentY) && void 0 !== i2 ? i2 : 0), this._context.maxContentHeight = Math.max(l2, null !== (r2 = this._context.maxContentHeight) && void 0 !== r2 ? r2 : 0);
    }, this._instance = e2;
  }
  get _scrollRoot() {
    return this._instance.config.scroll_root_selector;
  }
  getContext() {
    return this._context;
  }
  resetContext() {
    var e2 = this._context;
    return setTimeout(this._updateScrollData, 0), e2;
  }
  startMeasuringScrollPosition() {
    Tr(fe, "scroll", this._updateScrollData, { capture: true }), Tr(fe, "scrollend", this._updateScrollData, { capture: true }), Tr(fe, "resize", this._updateScrollData);
  }
  scrollElement() {
    if (!this._scrollRoot) return null == fe ? void 0 : fe.document.documentElement;
    var e2 = Ye(this._scrollRoot) ? this._scrollRoot : [this._scrollRoot];
    for (var t2 of e2) {
      var i2 = null == fe ? void 0 : fe.document.querySelector(t2);
      if (i2) return i2;
    }
  }
  _scrollPosition(e2) {
    var t2 = "y" === e2 ? "scrollTop" : "scrollLeft";
    if (this._scrollRoot) {
      var i2 = this.scrollElement();
      return i2 && i2[t2] || 0;
    }
    return fe ? "y" === e2 ? fe.scrollY || fe.pageYOffset || fe.document.documentElement.scrollTop || 0 : fe.scrollX || fe.pageXOffset || fe.document.documentElement.scrollLeft || 0 : 0;
  }
  scrollY() {
    return this._scrollPosition("y");
  }
  scrollX() {
    return this._scrollPosition("x");
  }
};
var Lo = (e2) => ln(null == e2 ? void 0 : e2.config.mask_personal_data_properties, null == e2 ? void 0 : e2.config.custom_personal_data_properties, null == e2 ? void 0 : e2.config.disable_capture_url_hashes);
var Ao = class {
  constructor(e2, t2, i2, r2) {
    this._onSessionIdCallback = (e3) => {
      var t3 = this._getStored();
      if (!t3 || t3.sessionId !== e3) {
        var i3 = { sessionId: e3, props: this._sessionSourceParamGenerator(this._instance) };
        this._persistence.register({ [Q]: i3 });
      }
    }, this._instance = e2, this._sessionIdManager = t2, this._persistence = i2, this._sessionSourceParamGenerator = r2 || Lo, this._sessionIdManager.onSessionId(this._onSessionIdCallback);
  }
  _getStored() {
    return this._persistence.props[Q];
  }
  getSetOnceProps() {
    var e2, t2 = null == (e2 = this._getStored()) ? void 0 : e2.props;
    return t2 ? "r" in t2 ? un(t2, this._instance.config.disable_capture_url_hashes) : { $referring_domain: t2.referringDomain, $pathname: t2.initialPathName, utm_source: t2.utm_source, utm_campaign: t2.utm_campaign, utm_medium: t2.utm_medium, utm_content: t2.utm_content, utm_term: t2.utm_term } : {};
  }
  getSessionProps() {
    var e2 = {};
    return br(Pr(this.getSetOnceProps()), ((t2, i2) => {
      "$current_url" === i2 && (i2 = "url"), e2["$session_entry_" + We(i2)] = t2;
    })), e2;
  }
};
var Mo = class {
  constructor() {
    this._events = {};
  }
  on(e2, t2) {
    return this._events[e2] || (this._events[e2] = []), this._events[e2].push(t2), () => {
      this._events[e2] = this._events[e2].filter(((e3) => e3 !== t2));
    };
  }
  emit(e2, t2) {
    for (var i2 of this._events[e2] || []) i2(t2);
    for (var r2 of this._events["*"] || []) r2(e2, t2);
  }
};
var Oo = mr("[SessionId]");
var $o = class {
  on(e2, t2) {
    return this._eventEmitter.on(e2, t2);
  }
  constructor(e2, t2, i2) {
    var r2;
    if (this._lastPersistedActivityTimestamp = null, this._sessionIdChangedHandlers = [], this._beforeUnloadListener = void 0, this._destroyed = false, this._eventEmitter = new Mo(), this._sessionHasBeenIdleTooLong = (e3, t3) => !(!ot(e3) || !ot(t3)) && Math.abs(e3 - t3) > this.sessionTimeoutMs, !e2.persistence) throw new Error("SessionIdManager requires a PostHogPersistence instance");
    if (e2.config.cookieless_mode === ae) throw new Error('SessionIdManager cannot be used with cookieless_mode="always"');
    this._config = e2.config, this._persistence = e2.persistence, this._windowId = void 0, this._sessionId = void 0, this._sessionStartTimestamp = null, this._sessionActivityTimestamp = null, this._sessionIdGenerator = t2 || Or, this._windowIdGenerator = i2 || Or;
    var s2 = this._config.persistence_name || this._config.token;
    if (this._sessionTimeoutMs = 1e3 * ft(this._config.session_idle_timeout_seconds || 1800, 60, 36e3, Oo.createLogger("session_idle_timeout_seconds"), 1800), e2.register({ $configured_session_timeout_ms: this._sessionTimeoutMs }), this._resetIdleTimer(), this._window_id_storage_key = "ph_" + s2 + "_window_id", this._primary_window_exists_storage_key = "ph_" + s2 + "_primary_window_exists", this._canUseSessionStorage()) {
      var n2 = Wr._parse(this._window_id_storage_key), o2 = Wr._parse(this._primary_window_exists_storage_key);
      n2 && !o2 ? this._windowId = n2 : Wr._remove(this._window_id_storage_key), Wr._set(this._primary_window_exists_storage_key, true);
    }
    if (null != (r2 = this._config.bootstrap) && r2.sessionID) try {
      var a2 = ((e3) => {
        var t3 = this._config.bootstrap.sessionID.replace(/-/g, "");
        if (32 !== t3.length) throw new Error("Not a valid UUID");
        if ("7" !== t3[12]) throw new Error("Not a UUIDv7");
        return parseInt(t3.substring(0, 12), 16);
      })();
      this._setSessionId(this._config.bootstrap.sessionID, (/* @__PURE__ */ new Date()).getTime(), a2);
    } catch (e3) {
      Oo.error("Invalid sessionID in bootstrap", e3);
    }
    this._listenToReloadWindow();
  }
  get sessionTimeoutMs() {
    return this._sessionTimeoutMs;
  }
  onSessionId(e2) {
    return et(this._sessionIdChangedHandlers) && (this._sessionIdChangedHandlers = []), this._sessionIdChangedHandlers.push(e2), this._sessionId && e2(this._sessionId, this._windowId), () => {
      this._sessionIdChangedHandlers = this._sessionIdChangedHandlers.filter(((t2) => t2 !== e2));
    };
  }
  _canUseSessionStorage() {
    return "memory" !== this._config.persistence && !this._persistence._disabled && Wr._is_supported();
  }
  _setWindowId(e2) {
    e2 !== this._windowId && (this._windowId = e2, this._canUseSessionStorage() && Wr._set(this._window_id_storage_key, e2));
  }
  _getWindowId() {
    return this._windowId ? this._windowId : this._canUseSessionStorage() ? Wr._parse(this._window_id_storage_key) : null;
  }
  _isActivityChangeBelowGranularity(e2) {
    var t2 = this._lastPersistedActivityTimestamp;
    return !rt(t2) && !rt(e2) && 5e3 > Math.abs(e2 - t2);
  }
  _setSessionId(e2, t2, i2) {
    var r2 = t2 !== this._sessionActivityTimestamp, s2 = !(e2 !== this._sessionId || i2 !== this._sessionStartTimestamp);
    this._sessionStartTimestamp = i2, this._sessionActivityTimestamp = t2, this._sessionId = e2, s2 && !r2 || s2 && this._isActivityChangeBelowGranularity(t2) || (this._lastPersistedActivityTimestamp = t2, this._persistence.register({ [k]: [t2, e2, i2] }));
  }
  _useCrossTabRefreshHardening() {
    var e2, t2 = null == (e2 = this._config) ? void 0 : e2.persistence_save_debounce_ms;
    return ot(t2) && t2 > 0;
  }
  _refreshSessionIdFromStorage() {
    this._useCrossTabRefreshHardening() ? this._persistence.refreshKey(k) : (this._persistence.flush(), this._persistence.load());
  }
  _flushPendingActivityTimestamp() {
    var e2;
    if (!rt(this._sessionActivityTimestamp) && this._sessionActivityTimestamp !== this._lastPersistedActivityTimestamp) {
      this._refreshSessionIdFromStorage();
      var [, t2, i2] = this._getSessionId();
      t2 === this._sessionId && i2 === this._sessionStartTimestamp && (this._lastPersistedActivityTimestamp = this._sessionActivityTimestamp, this._persistence.register({ [k]: [this._sessionActivityTimestamp, null !== (e2 = this._sessionId) && void 0 !== e2 ? e2 : null, this._sessionStartTimestamp] }), this._persistence.flush());
    }
  }
  _freshestActivityTimestamp() {
    var [e2] = this._getSessionId(), t2 = ot(e2) ? e2 : 0, i2 = ot(this._sessionActivityTimestamp) ? this._sessionActivityTimestamp : 0;
    return Math.max(t2, i2);
  }
  _isSessionIdleAfterCrossTabRefresh(e2) {
    return this._refreshSessionIdFromStorage(), this._sessionHasBeenIdleTooLong(e2, this._freshestActivityTimestamp());
  }
  _getSessionId() {
    var e2 = this._persistence.props[k];
    return Ye(e2) && 2 === e2.length && e2.push(e2[0]), e2 || [0, null, 0];
  }
  resetSessionId() {
    this._lastPersistedActivityTimestamp = null, clearTimeout(this._enforceIdleTimeout), this._enforceIdleTimeout = void 0, this._setSessionId(null, null, null);
  }
  destroy() {
    this._destroyed = true, this._flushPendingActivityTimestamp(), clearTimeout(this._enforceIdleTimeout), this._enforceIdleTimeout = void 0, this._beforeUnloadListener && fe && (fe.removeEventListener(_e, this._beforeUnloadListener, { capture: false }), this._beforeUnloadListener = void 0), this._sessionIdChangedHandlers = [];
  }
  _listenToReloadWindow() {
    this._beforeUnloadListener = () => {
      this._flushPendingActivityTimestamp(), this._canUseSessionStorage() && Wr._remove(this._primary_window_exists_storage_key);
    }, Tr(fe, _e, this._beforeUnloadListener, { capture: false });
  }
  checkAndGetSessionAndWindowId(e2, t2) {
    if (void 0 === e2 && (e2 = false), void 0 === t2 && (t2 = null), this._config.cookieless_mode === ae) throw new Error('checkAndGetSessionAndWindowId should not be called with cookieless_mode="always"');
    var i2 = t2 || (/* @__PURE__ */ new Date()).getTime(), [, r2, s2] = this._getSessionId(), n2 = this._freshestActivityTimestamp(), o2 = this._getWindowId(), a2 = ot(s2) && Math.abs(i2 - s2) > 864e5, l2 = false, u2 = false, c2 = !r2, d2 = r2, _2 = !c2 && !e2 && this._sessionHasBeenIdleTooLong(i2, n2);
    _2 && ((_2 = this._isSessionIdleAfterCrossTabRefresh(i2)) || Oo.info("cross-tab refresh kept the session alive", { sessionId: r2 }), [, r2, s2] = this._getSessionId()), c2 || _2 || a2 ? (r2 = this._sessionIdGenerator(), o2 = this._windowIdGenerator(), Oo.info("new session ID generated", { sessionId: r2, windowId: o2, changeReason: { noSessionId: c2, activityTimeout: _2, sessionPastMaximumLength: a2 } }), s2 = i2, l2 = true) : (o2 || (o2 = this._windowIdGenerator(), l2 = true), (u2 = r2 !== d2) && (Oo.info("adopted cross-tab session id", { sessionId: r2, windowId: o2 }), l2 = true));
    var h2 = ot(n2) && e2 && !a2 ? n2 : i2, p2 = ot(s2) ? s2 : (/* @__PURE__ */ new Date()).getTime();
    this._setWindowId(o2), this._setSessionId(r2, h2, p2), e2 || this._resetIdleTimer();
    var g2 = { noSessionId: c2, activityTimeout: _2, sessionPastMaximumLength: a2, crossTabAdoption: u2 };
    return l2 && this._sessionIdChangedHandlers.forEach(((e3) => e3(r2, o2, g2))), { sessionId: r2, windowId: o2, sessionStartTimestamp: p2, changeReason: l2 ? g2 : void 0, lastActivityTimestamp: n2 };
  }
  _resetIdleTimer() {
    this._destroyed || (clearTimeout(this._enforceIdleTimeout), this._enforceIdleTimeout = setTimeout((() => {
      if (!this._destroyed) if (this._isSessionIdleAfterCrossTabRefresh((/* @__PURE__ */ new Date()).getTime())) {
        var e2 = this._sessionId;
        this.resetSessionId(), this._eventEmitter.emit("forcedIdleReset", { idleSessionId: e2 });
      } else this._resetIdleTimer();
    }), 1.1 * this.sessionTimeoutMs));
  }
};
var Do = function(e2, t2) {
  if (!e2) return false;
  var i2 = e2.userAgent;
  if (i2 && ze(i2, t2)) return true;
  try {
    var r2 = null == e2 ? void 0 : e2.userAgentData;
    if (null != r2 && r2.brands && r2.brands.some(((e3) => ze(null == e3 ? void 0 : e3.brand, t2)))) return true;
  } catch (e3) {
  }
  return !!e2.webdriver;
};
function No() {
  return (No = t((function* () {
    var e2 = null == ye ? void 0 : ye.userAgentData;
    if (null != e2 && e2.getHighEntropyValues) try {
      var t2 = yield e2.getHighEntropyValues(["model"]), i2 = null == t2 ? void 0 : t2.model;
      return tt(i2) && i2.length > 0 ? i2 : void 0;
    } catch (e3) {
      return void fr.info("Unable to resolve $device_model from userAgentData.getHighEntropyValues", e3);
    }
  }))).apply(this, arguments);
}
var Bo = function(e2, t2) {
  if (!(function(e3) {
    try {
      new RegExp(e3);
    } catch (e4) {
      return false;
    }
    return true;
  })(t2)) return false;
  try {
    return new RegExp(t2).test(e2);
  } catch (e3) {
    return false;
  }
};
function Uo(e2, t2, i2) {
  return bo({ distinct_id: e2, userPropertiesToSet: t2, userPropertiesToSetOnce: i2 });
}
var qo = { exact: (e2, t2) => t2.some(((t3) => e2.some(((e3) => t3 === e3)))), is_not: (e2, t2) => t2.every(((t3) => e2.every(((e3) => t3 !== e3)))), regex: (e2, t2) => t2.some(((t3) => e2.some(((e3) => Bo(t3, e3))))), not_regex: (e2, t2) => t2.every(((t3) => e2.every(((e3) => !Bo(t3, e3))))), icontains: (e2, t2) => t2.map(Ho).some(((t3) => e2.map(Ho).some(((e3) => t3.includes(e3))))), not_icontains: (e2, t2) => t2.map(Ho).every(((t3) => e2.map(Ho).every(((e3) => !t3.includes(e3))))), gt: (e2, t2) => t2.some(((t3) => {
  var i2 = parseFloat(t3);
  return !isNaN(i2) && e2.some(((e3) => i2 > parseFloat(e3)));
})), lt: (e2, t2) => t2.some(((t3) => {
  var i2 = parseFloat(t3);
  return !isNaN(i2) && e2.some(((e3) => i2 < parseFloat(e3)));
})) };
var Ho = (e2) => e2.toLowerCase();
function zo(e2, t2) {
  return !e2 || Object.entries(e2).every(((e3) => {
    var [i2, r2] = e3, s2 = null == t2 ? void 0 : t2[i2];
    if (et(s2) || rt(s2)) return false;
    var n2 = [String(s2)], o2 = qo[r2.operator];
    return !!o2 && o2(r2.values, n2);
  }));
}
var jo = "custom";
var Vo = "i.posthog.com";
var Wo = /^\/static\//;
var Go = class {
  constructor(e2) {
    this._regionCache = {}, this.instance = e2;
  }
  get apiHost() {
    var e2 = this.instance.config.api_host.trim().replace(/\/$/, "");
    return "https://app.posthog.com" === e2 ? "https://us.i.posthog.com" : e2;
  }
  get flagsApiHost() {
    var e2 = this.instance.config.flags_api_host;
    return e2 ? e2.trim().replace(/\/$/, "") : this.apiHost;
  }
  get uiHost() {
    var e2, t2 = null == (e2 = this.instance.config.ui_host) ? void 0 : e2.replace(/\/$/, "");
    return t2 || (t2 = this.apiHost.replace("." + Vo, ".posthog.com")), "https://app.posthog.com" === t2 ? "https://us.posthog.com" : t2;
  }
  get region() {
    return this._regionCache[this.apiHost] || (this._regionCache[this.apiHost] = /https:\/\/(app|us|us-assets)(\.i)?\.posthog\.com/i.test(this.apiHost) ? "us" : /https:\/\/(eu|eu-assets)(\.i)?\.posthog\.com/i.test(this.apiHost) ? "eu" : jo), this._regionCache[this.apiHost];
  }
  _staticAssetHostOverride(e2) {
    if (Wo.test(e2)) {
      var t2 = this.instance.config.asset_host;
      if ("string" == typeof t2) return t2.trim().replace(/\/$/, "") || void 0;
    }
  }
  endpointFor(e2, t2) {
    if (void 0 === t2 && (t2 = ""), t2 && (t2 = "/" === t2[0] ? t2 : "/" + t2), "ui" === e2) return this.uiHost + t2;
    if ("flags" === e2) return this.flagsApiHost + t2;
    if ("assets" === e2) {
      var i2 = this._staticAssetHostOverride(t2);
      if (i2) return "" + i2 + t2;
    }
    if (this.region === jo) return this.apiHost + t2;
    var r2 = Vo + t2;
    switch (e2) {
      case "assets":
        return "https://" + this.region + "-assets." + r2;
      case "api":
        return "https://" + this.region + "." + r2;
    }
  }
};
var Qo = mr("[Surveys]");
var Ko = "seenSurvey_";
var Yo = [bn.Popover, bn.Widget, bn.API];
var Jo = { ignoreConditions: false, ignoreDelay: false, displayType: kn.Popover };
var Xo = mr("[PostHog ExternalIntegrations]");
var Zo = { intercom: "intercom-integration", crispChat: "crisp-chat-integration" };
var ea = class {
  constructor(e2) {
    this._instance = e2;
  }
  _loadScript(e2, t2) {
    var i2;
    null == (i2 = Ie.__PosthogExtensions__) || null == i2.loadExternalDependency || i2.loadExternalDependency(this._instance, e2, ((e3) => {
      if (e3) return Xo.error("failed to load script", e3);
      t2();
    }));
  }
  startIfEnabledOrStop() {
    var e2 = this, t2 = function(t3) {
      var i3, s3, n2;
      !r2 || null != (i3 = Ie.__PosthogExtensions__) && null != (i3 = i3.integrations) && i3[t3] || e2._loadScript(Zo[t3], (() => {
        var i4;
        null == (i4 = Ie.__PosthogExtensions__) || null == (i4 = i4.integrations) || null == (i4 = i4[t3]) || i4.start(e2._instance);
      })), !r2 && null != (s3 = Ie.__PosthogExtensions__) && null != (s3 = s3.integrations) && s3[t3] && (null == (n2 = Ie.__PosthogExtensions__) || null == (n2 = n2.integrations) || null == (n2 = n2[t3]) || n2.stop());
    };
    for (var [i2, r2] of Object.entries(null !== (s2 = this._instance.config.integrations) && void 0 !== s2 ? s2 : {})) {
      var s2;
      t2(i2);
    }
  }
};
var ta;
var ia = {};
var ra = 0;
var sa = () => {
};
var na = 'Consent opt in/out is not valid with cookieless_mode="always" and will be ignored';
var oa = "Surveys module not available";
var aa = "sanitize_properties is deprecated. Use before_send instead";
var la = "Invalid value for property_denylist config: ";
var ua = "posthog";
var ca = !go && -1 === (null == ke ? void 0 : ke.indexOf("MSIE")) && -1 === (null == ke ? void 0 : ke.indexOf("Mozilla"));
var da = (e2) => {
  var t2;
  return i({ api_host: "https://us.i.posthog.com", flags_api_host: null, ui_host: null, asset_host: null, token: "", autocapture: true, cross_subdomain_cookie: Ir(null == be ? void 0 : be.location), persistence: "localStorage+cookie", persistence_name: "", cookie_persisted_properties: [], loaded: sa, save_campaign_params: true, custom_campaign_params: [], custom_blocked_useragents: [], save_referrer: true, capture_pageleave: "if_capture_pageview", defaults: null != e2 ? e2 : "unset", __preview_deferred_init_extensions: false, __preview_external_dependency_versioned_paths: false, __preview_cookie_wins_on_conflict: false, debug: we && tt(null == we ? void 0 : we.search) && -1 !== we.search.indexOf("__posthog_debug=true") || false, cookie_expiration: 365, upgrade: false, disable_session_recording: false, disable_persistence: false, disable_web_experiments: true, disable_surveys: false, disable_surveys_automatic_display: false, disable_conversations: false, disable_product_tours: false, disableDeviceModel: false, disable_external_dependency_loading: false, strict_script_versioning: false, enable_recording_console_log: void 0, secure_cookie: "https:" === (null == fe || null == (t2 = fe.location) ? void 0 : t2.protocol), ip: false, opt_out_capturing_by_default: false, opt_out_persistence_by_default: false, opt_out_useragent_filter: false, opt_out_capturing_persistence_type: "localStorage", consent_persistence_name: null, opt_out_capturing_cookie_prefix: null, opt_in_site_apps: false, property_denylist: [], respect_dnt: false, sanitize_properties: null, request_headers: {}, request_batching: true, properties_string_max_length: 65535, mask_all_element_attributes: false, mask_all_text: false, mask_personal_data_properties: false, custom_personal_data_properties: [], advanced_disable_flags: false, advanced_disable_decide: false, advanced_disable_feature_flags: false, advanced_disable_feature_flags_on_first_load: false, advanced_only_evaluate_survey_feature_flags: false, advanced_feature_flags_dedup_per_session: false, advanced_enable_surveys: false, advanced_disable_toolbar_metrics: false, feature_flag_request_timeout_ms: 3e3, surveys_request_timeout_ms: 1e4, on_request_error(e3) {
    fr.error("Bad HTTP status: " + e3.statusCode + " " + e3.text);
  }, get_device_id: (e3) => e3, capture_performance: void 0, name: "posthog", bootstrap: {}, disable_compression: false, session_idle_timeout_seconds: 1800, person_profiles: ce, before_send: void 0, request_queue_config: { flush_interval_ms: Io }, error_tracking: {}, _onCapture: sa }, ((e3) => ({ rageclick: e3 && e3 >= "2026-05-30" ? { content_ignorelist: hs, ignore_text_selection: true } : !e3 || "2025-11-30" > e3 || { content_ignorelist: true }, capture_pageview: !e3 || "2025-05-24" > e3 || "history_change", session_recording: e3 && e3 >= "2026-06-25" ? { strictMinimumDuration: true, canvasCapture: { resolutionScale: 0.6 }, streamNetworkBody: true } : e3 && e3 >= "2026-05-30" ? { strictMinimumDuration: true, canvasCapture: { resolutionScale: 0.6 } } : e3 && e3 >= "2025-11-30" ? { strictMinimumDuration: true } : {}, external_scripts_inject_target: e3 && e3 >= "2026-01-30" ? "head" : "body", internal_or_test_user_hostname: e3 && e3 >= "2026-01-30" ? /^(localhost|127\.0\.0\.1)$/ : void 0, persistence_save_debounce_ms: e3 && e3 >= "2026-05-30" ? 250 : 0, split_storage: !(!e3 || "2026-05-30" > e3), detect_google_search_app: !(!e3 || "2026-05-30" > e3), disable_capture_url_hashes: !(!e3 || "2026-06-25" > e3) }))(e2));
};
var _a = [["process_person", "person_profiles"], ["xhr_headers", "request_headers"], ["cookie_name", "persistence_name"], ["disable_cookie", "disable_persistence"], ["__preview_disable_beacon", "disable_beacon"], ["store_google", "save_campaign_params"], ["verbose", "debug"]];
var ha = (e2) => {
  var t2 = {};
  for (var [i2, r2] of _a) et(e2[i2]) || (t2[r2] = e2[i2]);
  var s2 = wr({}, t2, e2), n2 = e2.__preview_external_dependency_versioned_paths;
  return et(n2) || (et(e2.strict_script_versioning) && (s2.strict_script_versioning = !!n2), tt(n2) && et(e2.asset_host) && (s2.asset_host = n2)), Ye(e2.property_blacklist) && (et(e2.property_denylist) ? s2.property_denylist = e2.property_blacklist : Ye(e2.property_denylist) ? s2.property_denylist = [...e2.property_blacklist, ...e2.property_denylist] : fr.error(la + e2.property_denylist)), s2;
};
var pa = class {
  constructor() {
    this.__forceAllowLocalhost = false;
  }
  get _forceAllowLocalhost() {
    return this.__forceAllowLocalhost;
  }
  set _forceAllowLocalhost(e2) {
    fr.error("WebPerformanceObserver is deprecated and has no impact on network capture. Use `_forceAllowLocalhostNetworkCapture` on `posthog.sessionRecording`"), this.__forceAllowLocalhost = e2;
  }
};
var ga = class _ga {
  _replaceExtension(e2, t2) {
    if (e2) {
      var i2 = this._extensions.indexOf(e2);
      -1 !== i2 && this._extensions.splice(i2, 1);
    }
    return this._extensions.push(t2), null == t2.initialize || t2.initialize(), t2;
  }
  _inCookielessMode() {
    return this.config.cookieless_mode === ae || this.config.cookieless_mode === oe && this.consent.isRejected();
  }
  get decideEndpointWasHit() {
    var e2, t2;
    return null !== (e2 = null == (t2 = this.featureFlags) ? void 0 : t2.hasLoadedFlags) && void 0 !== e2 && e2;
  }
  get flagsEndpointWasHit() {
    var e2, t2;
    return null !== (e2 = null == (t2 = this.featureFlags) ? void 0 : t2.hasLoadedFlags) && void 0 !== e2 && e2;
  }
  constructor() {
    var e2;
    this.webPerformance = new pa(), this._personProcessingSetOncePropertiesSent = false, this.version = n.LIB_VERSION, this._internalEventEmitter = new Mo(), this._extensions = [], this._calculate_event_properties = this.calculateEventProperties.bind(this), this.config = da(), this.SentryIntegration = Us, this.sentryIntegration = (e3) => (function(e4, t3) {
      var i2 = Bs(e4, t3);
      return { name: Ns, processEvent: (e5) => i2(e5) };
    })(this, e3), this.__request_queue = [], this.__loaded = false, this.analyticsDefaultEndpoint = "/e/", this._initialPageviewCaptured = false, this._visibilityStateListener = null, this._initialPersonProfilesConfig = null, this._cachedPersonProperties = null, this.scrollManager = new Ro(this), this.pageViewManager = new qs(this), this.rateLimiter = new Rn(this), this.requestRouter = new Go(this), this.consent = new Gr(this), this.externalIntegrations = new ea(this);
    var t2 = null !== (e2 = _ga.__defaultExtensionClasses) && void 0 !== e2 ? e2 : {};
    this.featureFlags = t2.featureFlags && new t2.featureFlags(this), this.toolbar = t2.toolbar && new t2.toolbar(this), this.surveys = t2.surveys && new t2.surveys(this), this.conversations = t2.conversations && new t2.conversations(this), this.logs = t2.logs && new t2.logs(this), this.experiments = t2.experiments && new t2.experiments(this), this.exceptions = t2.exceptions && new t2.exceptions(this), this.people = { set: (e3, t3, i2) => {
      var r2 = tt(e3) ? { [e3]: t3 } : e3;
      this.setPersonProperties(r2), null == i2 || i2({});
    }, set_once: (e3, t3, i2) => {
      var r2 = tt(e3) ? { [e3]: t3 } : e3;
      this.setPersonProperties(void 0, r2), null == i2 || i2({});
    } }, this.on("eventCaptured", ((e3) => fr.info('send "' + (null == e3 ? void 0 : e3.event) + '"', e3)));
  }
  init(e2, t2, i2) {
    if (i2 && i2 !== ua) {
      var r2, s2 = null !== (r2 = ia[i2]) && void 0 !== r2 ? r2 : new _ga();
      return s2._init(e2, t2, i2), ia[i2] = s2, ia[ua][i2] = s2, s2;
    }
    return this._init(e2, t2, i2);
  }
  _init(e2, t2, r2) {
    var s2, o2;
    void 0 === t2 && (t2 = {});
    var a2 = tt(e2) ? e2.trim() : "";
    if (!a2) return fr.critical("PostHog was initialized without a token. This likely indicates a misconfiguration. Please check the first argument passed to posthog.init()"), this;
    if (this.__loaded) return console.warn("[PostHog.js]", "You have already initialized PostHog! Re-initializing is a no-op"), this;
    this.__loaded = true, this.config = {}, t2.debug = this._checkLocalStorageForDebug(t2.debug), this._originalUserConfig = t2, this._triggered_notifs = [], t2.person_profiles ? this._initialPersonProfilesConfig = t2.person_profiles : t2.process_person && (this._initialPersonProfilesConfig = t2.process_person);
    var u2 = da(t2.defaults), c2 = ha(t2), d2 = wr({}, u2, c2, { name: r2, token: a2 });
    Xe(u2.rageclick) && Xe(c2.rageclick) && (d2.rageclick = wr({}, u2.rageclick, c2.rageclick)), Xe(u2.session_recording) && Xe(c2.session_recording) && (d2.session_recording = wr({}, u2.session_recording, c2.session_recording)), this.set_config(d2), this.config.on_xhr_error && fr.error("on_xhr_error is deprecated. Use on_request_error instead"), this.compression = t2.disable_compression ? void 0 : On.GZipJS;
    var _2 = this._is_persistence_disabled();
    this.persistence = new gn(this.config, _2), this.sessionPersistence = "sessionStorage" === this.config.persistence || "memory" === this.config.persistence ? this.persistence : new gn(i({}, this.config, { persistence: "sessionStorage" }), _2, false);
    var h2 = i({}, this.persistence.props), p2 = i({}, this.sessionPersistence.props);
    this.register({ $initialization_time: (/* @__PURE__ */ new Date()).toISOString() }), this._requestQueue = new To(((e3) => this._send_retriable_request(e3)), this.config.request_queue_config), this._retryQueue = new Fo(this), this.__request_queue = [];
    var g2 = this._inCookielessMode();
    if (g2 || (this.sessionManager = new $o(this), this.sessionPropsManager = new Ao(this, this.sessionManager, this.persistence)), this.config.__preview_deferred_init_extensions ? (fr.info("Deferring extension initialization to improve startup performance"), setTimeout((() => {
      this._initExtensions(g2);
    }), 0)) : (fr.info("Initializing extensions synchronously"), this._initExtensions(g2)), n.DEBUG = n.DEBUG || this.config.debug, n.DEBUG && fr.info("Starting in debug mode", { this: this, config: t2, thisC: i({}, this.config), p: h2, s: p2 }), !this.config.identity_distinct_id || null != (s2 = t2.bootstrap) && s2.distinctID || (t2.bootstrap = i({}, t2.bootstrap, { distinctID: this.config.identity_distinct_id, isIdentifiedID: true })), void 0 !== (null == (o2 = t2.bootstrap) ? void 0 : o2.distinctID)) {
      var v2 = t2.bootstrap.distinctID, f2 = this.get_distinct_id(), m2 = this.persistence.get_property(G);
      if (t2.bootstrap.isIdentifiedID && null != f2 && f2 !== v2 && m2 === le) this.identify(v2);
      else if (t2.bootstrap.isIdentifiedID && null != f2 && f2 !== v2 && m2 === ue) fr.warn("Bootstrap distinctID differs from an already-identified user. The existing identity is preserved. Call reset() before reinitializing if you intend to switch users.");
      else {
        var y2 = this.config.get_device_id(Or()), b2 = t2.bootstrap.isIdentifiedID ? y2 : v2;
        this.persistence.set_property(G, t2.bootstrap.isIdentifiedID ? ue : le), this.register({ distinct_id: v2, $device_id: b2 });
      }
    }
    if (g2) this.register_once({ distinct_id: te, $device_id: null }, "");
    else if (!this.get_distinct_id()) {
      var w2 = this.config.get_device_id(Or());
      this.register_once({ distinct_id: w2, $device_id: w2 }, ""), this.persistence.set_property(G, le);
    }
    return Tr(fe, "onpagehide" in self ? "pagehide" : "unload", this._handle_unload.bind(this), { passive: false }), t2.segment ? (function(e3, t3) {
      var i2 = e3.config.segment;
      if (!i2) return t3();
      !(function(e4, t4) {
        var i3 = e4.config.segment;
        if (!i3) return t4();
        var r3 = (i4) => {
          var r4 = () => i4.anonymousId() || Or();
          e4.config.get_device_id = r4, i4.id() && (e4.register({ distinct_id: i4.id(), $device_id: r4() }), e4.persistence.set_property(G, ue)), t4();
        }, s3 = i3.user();
        "then" in s3 && Je(s3.then) ? s3.then(r3) : r3(s3);
      })(e3, (() => {
        i2.register(((e4) => {
          Promise && Promise.resolve || Ds.warn("This browser does not have Promise support, and can not use the segment integration");
          var t4 = (t5, i3) => {
            if (!i3) return t5;
            t5.event.userId || t5.event.anonymousId === e4.get_distinct_id() || (Ds.info("No userId set, resetting PostHog"), e4.reset()), t5.event.userId && t5.event.userId !== e4.get_distinct_id() && (Ds.info("UserId set, identifying with PostHog"), e4.identify(t5.event.userId));
            var r3 = e4.calculateEventProperties(i3, t5.event.properties);
            return t5.event.properties = Object.assign({}, r3, t5.event.properties), t5;
          };
          return { name: "PostHog JS", type: "enrichment", version: "1.0.0", isLoaded: () => true, load: () => Promise.resolve(), track: (e5) => t4(e5, e5.event.event), page: (e5) => t4(e5, he), identify: (e5) => t4(e5, ge), screen: (e5) => t4(e5, "$screen") };
        })(e3)).then((() => {
          t3();
        }));
      }));
    })(this, (() => this._loaded())) : this._loaded(), Je(this.config._onCapture) && this.config._onCapture !== sa && (fr.warn("onCapture is deprecated. Please use `before_send` instead"), this.on("eventCaptured", ((e3) => this.config._onCapture(e3.event, e3)))), this.config.ip && fr.warn('The `ip` config option has NO EFFECT AT ALL and has been deprecated. Use a custom transformation or "Discard IP data" project setting instead. See https://posthog.com/tutorials/web-redact-properties#hiding-customer-ip-address for more information.'), this.config.disableDeviceModel || (function() {
      return No.apply(this, arguments);
    })().then(((e3) => {
      e3 && this.register({ [l]: e3 });
    })).catch(sa), this;
  }
  _initExtensions(e2) {
    var t2, r2, s2, n2, o2, a2, l2, u2 = performance.now(), c2 = i({}, _ga.__defaultExtensionClasses, this.config.__extensionClasses), d2 = [];
    c2.featureFlags && this._extensions.push(this.featureFlags = null !== (t2 = this.featureFlags) && void 0 !== t2 ? t2 : new c2.featureFlags(this)), c2.exceptions && this._extensions.push(this.exceptions = null !== (r2 = this.exceptions) && void 0 !== r2 ? r2 : new c2.exceptions(this)), c2.historyAutocapture && this._extensions.push(this.historyAutocapture = new c2.historyAutocapture(this)), c2.tracingHeaders && this._extensions.push(this.tracingHeaders = new c2.tracingHeaders(this)), c2.siteApps && this._extensions.push(this.siteApps = new c2.siteApps(this)), c2.sessionRecording && !e2 && this._extensions.push(this.sessionRecording = new c2.sessionRecording(this)), this.config.disable_scroll_properties || d2.push((() => {
      this.scrollManager.startMeasuringScrollPosition();
    })), c2.autocapture && this._extensions.push(this.autocapture = new c2.autocapture(this)), c2.surveys && this._extensions.push(this.surveys = null !== (s2 = this.surveys) && void 0 !== s2 ? s2 : new c2.surveys(this)), c2.logs && this._extensions.push(this.logs = null !== (n2 = this.logs) && void 0 !== n2 ? n2 : new c2.logs(this)), c2.conversations && this._extensions.push(this.conversations = null !== (o2 = this.conversations) && void 0 !== o2 ? o2 : new c2.conversations(this)), c2.productTours && this._extensions.push(this.productTours = new c2.productTours(this)), c2.heatmaps && this._extensions.push(this.heatmaps = new c2.heatmaps(this)), c2.webVitalsAutocapture && this._extensions.push(this.webVitalsAutocapture = new c2.webVitalsAutocapture(this)), c2.exceptionObserver && this._extensions.push(this.exceptionObserver = new c2.exceptionObserver(this)), c2.deadClicksAutocapture && this._extensions.push(this.deadClicksAutocapture = new c2.deadClicksAutocapture(this, Os)), c2.toolbar && this._extensions.push(this.toolbar = null !== (a2 = this.toolbar) && void 0 !== a2 ? a2 : new c2.toolbar(this)), c2.experiments && this._extensions.push(this.experiments = null !== (l2 = this.experiments) && void 0 !== l2 ? l2 : new c2.experiments(this)), this._extensions.forEach(((e3) => {
      e3.initialize && d2.push((() => {
        null == e3.initialize || e3.initialize();
      }));
    })), d2.push((() => {
      if (this._pendingRemoteConfig) {
        var e3 = this._pendingRemoteConfig;
        this._pendingRemoteConfig = void 0, this._onRemoteConfig(e3);
      }
    })), this._processInitTaskQueue(d2, u2);
  }
  _processInitTaskQueue(e2, t2) {
    for (; e2.length > 0; ) {
      if (this.config.__preview_deferred_init_extensions && performance.now() - t2 >= 30 && e2.length > 0) return void setTimeout((() => {
        this._processInitTaskQueue(e2, t2);
      }), 0);
      var i2 = e2.shift();
      if (i2) try {
        i2();
      } catch (e3) {
        fr.error("Error initializing extension:", e3);
      }
    }
    var r2 = Math.round(performance.now() - t2);
    this.register_for_session({ [ie]: this.config.__preview_deferred_init_extensions ? "deferred" : "synchronous", [re]: r2 }), this.config.__preview_deferred_init_extensions && fr.info("PostHog extensions initialized (" + r2 + "ms)");
  }
  _onRemoteConfig(e2) {
    var t2;
    if (!be || !be.body) return fr.info("document not ready yet, trying again in 500 milliseconds..."), void setTimeout((() => {
      this._onRemoteConfig(e2);
    }), 500);
    this.config.__preview_deferred_init_extensions && (this._pendingRemoteConfig = e2), this._lastRemoteConfig = e2, this.compression = void 0, e2.supportedCompression && !this.config.disable_compression && (this.compression = je(e2.supportedCompression, On.GZipJS) ? On.GZipJS : je(e2.supportedCompression, On.Base64) ? On.Base64 : void 0), null != (t2 = e2.analytics) && t2.endpoint && (this.analyticsDefaultEndpoint = e2.analytics.endpoint), this.set_config({ person_profiles: this._initialPersonProfilesConfig ? this._initialPersonProfilesConfig : ce }), this._extensions.forEach(((t3) => null == t3.onRemoteConfig ? void 0 : t3.onRemoteConfig(e2)));
  }
  _loaded() {
    try {
      this.config.loaded(this);
    } catch (e3) {
      fr.critical("`loaded` function failed", e3);
    }
    if (this._start_queue_if_opted_in(), this.config.internal_or_test_user_hostname && null != we && we.hostname) {
      var e2 = we.hostname, t2 = this.config.internal_or_test_user_hostname;
      ("string" == typeof t2 ? e2 === t2 : t2.test(e2)) && this.setInternalOrTestUser();
    }
    this.config.capture_pageview && setTimeout((() => {
      (this.consent.isOptedIn() || this._inCookielessMode()) && this._captureInitialPageview();
    }), 1), this._remoteConfigLoader = new An(this), this._remoteConfigLoader.load();
  }
  _start_queue_if_opted_in() {
    var e2;
    this.is_capturing() && this.config.request_batching && (null == (e2 = this._requestQueue) || e2.enable());
  }
  _dom_loaded() {
    this.is_capturing() && yr(this.__request_queue, ((e2) => this._send_retriable_request(e2))), this.__request_queue = [], this._start_queue_if_opted_in();
  }
  _handle_unload() {
    var e2, t2, i2, r2;
    null == (e2 = this.surveys) || null == e2.handlePageUnload || e2.handlePageUnload(), this.config.request_batching ? (this._shouldCapturePageleave() && this.capture(pe), null == (t2 = this.logs) || t2.flushLogs("sendBeacon"), null == (i2 = this._requestQueue) || i2.unload(), null == (r2 = this._retryQueue) || r2.unload()) : this._shouldCapturePageleave() && this.capture(pe, null, { transport: "sendBeacon" });
  }
  _send_request(e2) {
    this.__loaded ? ca ? this.__request_queue.push(e2) : this.rateLimiter.isServerRateLimited(e2.batchKey) ? e2.fireCallbackOnDrop && (null == e2.callback || e2.callback({ statusCode: 429 })) : (e2.transport = e2.transport || this.config.api_transport, e2.headers = i({}, this.config.request_headers, e2.headers), e2.compression = "best-available" === e2.compression ? this.compression : e2.compression, (et(this.config.disable_beacon) ? this.config.__preview_disable_beacon : this.config.disable_beacon) && (e2.disableTransport = ["sendBeacon"]), e2.fetchOptions = e2.fetchOptions || this.config.fetch_options, ((e3) => {
      var t2, r2, s2, n2 = i({}, e3);
      n2.timeout = n2.timeout || 6e4, n2.url = Po(n2.url, n2.compression);
      var o2 = null !== (t2 = n2.transport) && void 0 !== t2 ? t2 : "fetch", a2 = ko.filter(((e4) => !n2.disableTransport || !e4.transport || !n2.disableTransport.includes(e4.transport))), l2 = null !== (r2 = null == (s2 = (function(e4, t3) {
        for (var i2 = 0; e4.length > i2; i2++) if (e4[i2].transport === o2) return e4[i2];
      })(a2)) ? void 0 : s2.method) && void 0 !== r2 ? r2 : a2[0].method;
      if (!l2) throw new Error("No available transport method");
      "sendBeacon" !== o2 && n2.data && n2.compression === On.GZipJS && Pe && !fo ? xo(n2).then(((e4) => {
        l2(e4);
      })).catch(((t3) => {
        if (Ne(t3)) return fo = true, void l2(i({}, n2, { compression: void 0, url: Po(e3.url, void 0) }));
        ((e4) => {
          if (!e4 || "object" != typeof e4) return false;
          var t4 = "name" in e4 ? String(e4.name) : "";
          return Ne(e4) || t4 === $e;
        })(t3) && (fo = true), l2(n2);
      })) : l2(n2);
    })(i({}, e2, { callback: (t2) => {
      var i2, r2;
      this.rateLimiter.checkForLimiting(t2), 400 > t2.statusCode || null == (i2 = (r2 = this.config).on_request_error) || i2.call(r2, t2), null == e2.callback || e2.callback(t2);
    } }))) : e2.fireCallbackOnDrop && (null == e2.callback || e2.callback({ statusCode: 0 }));
  }
  _send_retriable_request(e2) {
    this._retryQueue ? this._retryQueue.retriableRequest(e2) : this._send_request(e2);
  }
  _execute_array(e2) {
    ra++;
    try {
      var t2, i2 = [], r2 = [], s2 = [];
      yr(e2, ((e3) => {
        if (e3) if (Ye(t2 = e3[0])) s2.push(e3);
        else if (Je(e3)) try {
          e3.call(this);
        } catch (t3) {
          fr.error("Error executing queued PostHog call", e3, t3);
        }
        else Ye(e3) && "alias" === t2 ? i2.push(e3) : Ye(e3) && -1 !== t2.indexOf("capture") && Je(this[t2]) ? s2.push(e3) : r2.push(e3);
      }));
      var n2 = function(e3, t3) {
        yr(e3, (function(e4) {
          try {
            if (Ye(e4[0])) {
              var i3 = t3;
              br(e4, (function(e5) {
                i3 = i3[e5[0]].apply(i3, e5.slice(1));
              }));
            } else t3[e4[0]].apply(t3, e4.slice(1));
          } catch (t4) {
            fr.error("Error executing queued PostHog call", e4, t4);
          }
        }));
      };
      n2(i2, this), n2(r2, this), n2(s2, this);
    } finally {
      ra--;
    }
  }
  push(e2) {
    if (ra > 0 && Ye(e2) && tt(e2[0])) {
      var t2 = _ga.prototype[e2[0]];
      Je(t2) && t2.apply(this, e2.slice(1));
    } else this._execute_array([e2]);
  }
  capture(e2, t2, r2) {
    var s2, n2, o2, a2, l2;
    if (this.__loaded && this.persistence && this.sessionPersistence && this._requestQueue) {
      if (this.is_capturing()) if (!et(e2) && tt(e2)) {
        var u2 = !this.config.opt_out_useragent_filter && this._is_bot();
        if (!u2 || this.config.__preview_capture_bot_pageviews) {
          var c2 = null != r2 && r2.skip_client_rate_limiting ? void 0 : this.rateLimiter.clientRateLimitContext();
          if (null == c2 || !c2.isRateLimited) {
            null != t2 && t2.$current_url && !tt(null == t2 ? void 0 : t2.$current_url) && (fr.error("Invalid `$current_url` property provided to `posthog.capture`. Input must be a string. Ignoring provided value."), null == t2 || delete t2.$current_url), "$exception" !== e2 || null != r2 && r2._originatedFromCaptureException || fr.warn("Using `posthog.capture('$exception')` is unreliable because it does not attach required metadata. Use `posthog.captureException(error)` instead, which attaches required metadata automatically."), this.sessionPersistence.update_search_keyword(), this.config.save_campaign_params && this.sessionPersistence.update_campaign_params(), this.config.save_referrer && this.sessionPersistence.update_referrer_info(), (this.config.save_campaign_params || this.config.save_referrer) && this.persistence.set_initial_person_info();
            var d2 = /* @__PURE__ */ new Date(), _2 = (null == r2 ? void 0 : r2.timestamp) || d2, h2 = xi(null == r2 ? void 0 : r2.uuid, Or), p2 = { uuid: h2, event: e2, properties: this.calculateEventProperties(e2, t2 || {}, _2, h2) };
            e2 === he && this.config.__preview_capture_bot_pageviews && u2 && (p2.event = "$bot_pageview", p2.properties.$browser_type = "bot"), c2 && (p2.properties.$lib_rate_limit_remaining_tokens = c2.remainingTokens), (null == r2 ? void 0 : r2.$set) && (p2.$set = null == r2 ? void 0 : r2.$set);
            var g2 = null == r2 ? void 0 : r2.$unset;
            g2 && (p2.$unset = g2);
            var v2, f2, m2, y2 = this._calculate_set_once_properties(null == r2 ? void 0 : r2.$set_once, e2 !== ve, e2 === ge);
            if (y2 && (p2.$set_once = y2), null != r2 && r2._noTruncate || (n2 = this.config.properties_string_max_length, o2 = p2, a2 = (e3) => tt(e3) ? e3.slice(0, n2) : e3, l2 = /* @__PURE__ */ new Set(), p2 = (function e3(t3, i2) {
              return t3 !== Object(t3) ? a2 ? a2(t3) : t3 : l2.has(t3) ? void 0 : (l2.add(t3), Ye(t3) ? (r3 = [], yr(t3, ((t4) => {
                r3.push(e3(t4));
              }))) : (r3 = {}, br(t3, ((t4, i3) => {
                l2.has(t4) || (r3[i3] = e3(t4, i3));
              }))), r3);
              var r3;
            })(o2)), p2.timestamp = _2, et(null == r2 ? void 0 : r2.timestamp) || (p2.properties.$event_time_override_provided = true, p2.properties.$event_time_override_system_time = d2), e2 === xn.DISMISSED || e2 === xn.SENT) {
              var b2 = null == t2 ? void 0 : t2[Pn.SURVEY_ID], w2 = null == t2 ? void 0 : t2[Pn.SURVEY_ITERATION];
              ((e3) => {
                try {
                  var t3 = ((e4) => ((e5, t4) => {
                    var i2 = "" + Ko + t4.id;
                    return t4.current_iteration && t4.current_iteration > 0 && (i2 = "" + Ko + t4.id + "_" + t4.current_iteration), i2;
                  })(0, e4))(e3);
                  if (localStorage.getItem(t3)) return;
                  localStorage.setItem(t3, "true");
                } catch (e4) {
                  Qo.error("Failed to persist survey seen state", e4);
                }
              })({ id: b2, current_iteration: w2 }), p2.$set = i({}, p2.$set, { [(v2 = { id: b2, current_iteration: w2 }, f2 = e2 === xn.SENT ? "responded" : "dismissed", m2 = "$survey_" + f2 + "/" + v2.id, v2.current_iteration && v2.current_iteration > 0 && (m2 = "$survey_" + f2 + "/" + v2.id + "/" + v2.current_iteration), m2)]: true });
            } else e2 === xn.SHOWN && (p2.$set = i({}, p2.$set, { [Pn.SURVEY_LAST_SEEN_DATE]: (/* @__PURE__ */ new Date()).toISOString() }));
            if (e2 === Tn.SHOWN) {
              var S2 = null == t2 ? void 0 : t2[Cn.TOUR_TYPE];
              S2 && (p2.$set = i({}, p2.$set, { [Cn.TOUR_LAST_SEEN_DATE + "/" + S2]: (/* @__PURE__ */ new Date()).toISOString() }));
            }
            var E2 = i({}, p2.properties.$set, p2.$set);
            if (Ze(E2) || this.setPersonPropertiesForFlags(E2), !st(this.config.before_send)) {
              var x2 = this._runBeforeSend(p2);
              if (!x2) return;
              (p2 = x2).uuid = xi(p2.uuid, Or);
            }
            this._internalEventEmitter.emit("eventCaptured", p2);
            var P2 = { method: "POST", url: null !== (s2 = null == r2 ? void 0 : r2._url) && void 0 !== s2 ? s2 : this.requestRouter.endpointFor("api", this.analyticsDefaultEndpoint), data: p2, compression: "best-available", batchKey: null == r2 ? void 0 : r2._batchKey, transport: null == r2 ? void 0 : r2.transport };
            return !this.config.request_batching || r2 && (null == r2 || !r2._batchKey) || null != r2 && r2.send_instantly ? this._send_retriable_request(P2) : this._requestQueue.enqueue(P2), p2;
          }
          fr.critical("This capture call is ignored due to client rate limiting.");
        }
      } else fr.error("No event name provided to posthog.capture");
    } else fr.uninitializedWarning("posthog.capture");
  }
  _addCaptureHook(e2) {
    return this.on("eventCaptured", ((t2) => e2(t2.event, t2)));
  }
  calculateEventProperties(e2, t2, r2, s2, o2) {
    if (r2 = r2 || /* @__PURE__ */ new Date(), !this.persistence || !this.sessionPersistence) return t2;
    var a2 = o2 ? void 0 : this.persistence.remove_event_timer(e2), l2 = i({}, t2);
    if (l2.token = this.config.token, l2.$config_defaults = this.config.defaults, this._inCookielessMode() && (l2.$cookieless_mode = true), "$snapshot" === e2) {
      var u2 = i({}, this.persistence.properties(), this.sessionPersistence.properties());
      return l2.distinct_id = u2.distinct_id, (!tt(l2.distinct_id) && !nt(l2.distinct_id) || it(l2.distinct_id)) && fr.error("Invalid distinct_id for replay event. This indicates a bug in your implementation"), l2;
    }
    var c2, d2 = (function(e3, t3, i2, r3) {
      var s3, o3, a3, l3;
      if (void 0 === r3 && (r3 = false), !ke) return {};
      var u3, c3, d3, _3, h3, p3, g3, v3, f3, m2 = e3 ? [...Js, ...t3 || []] : [], [y2, b2] = (function(e4) {
        for (var t4 = 0; wi.length > t4; t4++) {
          var [i3, r4] = wi[t4], s4 = i3.exec(e4), n2 = s4 && (Je(r4) ? r4(s4, e4) : r4);
          if (n2) return n2;
        }
        return ["", ""];
      })(ke), w2 = null != (u3 = "undefined" != typeof navigator ? navigator : void 0) && u3.brave ? { brave: true } : {}, S2 = { detectGoogleSearchApp: i2 }, E2 = wr(Pr({ $os: y2, $os_version: b2, $browser: mi(ke, navigator.vendor, w2, S2), $device: Si(ke), $device_type: (d3 = ke, _3 = { userAgentDataPlatform: null == (s3 = navigator) || null == (s3 = s3.userAgentData) ? void 0 : s3.platform, maxTouchPoints: null == (o3 = navigator) ? void 0 : o3.maxTouchPoints, screenWidth: null == fe || null == (a3 = fe.screen) ? void 0 : a3.width, screenHeight: null == fe || null == (l3 = fe.screen) ? void 0 : l3.height, devicePixelRatio: null == fe ? void 0 : fe.devicePixelRatio }, f3 = Si(d3), f3 === xt || f3 === Et || "Kobo" === f3 || "Kindle Fire" === f3 || f3 === ei ? St : f3 === zt || f3 === Vt || f3 === jt || f3 === Jt ? "Console" : f3 === kt ? "Wearable" : f3 ? yt : "Android" === (null == _3 ? void 0 : _3.userAgentDataPlatform) && (null !== (h3 = null == _3 ? void 0 : _3.maxTouchPoints) && void 0 !== h3 ? h3 : 0) > 0 ? 600 > Math.min(null !== (p3 = null == _3 ? void 0 : _3.screenWidth) && void 0 !== p3 ? p3 : 0, null !== (g3 = null == _3 ? void 0 : _3.screenHeight) && void 0 !== g3 ? g3 : 0) / (null !== (v3 = null == _3 ? void 0 : _3.devicePixelRatio) && void 0 !== v3 ? v3 : 1) ? yt : St : "Desktop"), $timezone: cn(), $timezone_offset: dn() }), { $current_url: Qs(r3 ? Pi(null == we ? void 0 : we.href) : null == we ? void 0 : we.href, m2, Zs), $host: null == we ? void 0 : we.host, $pathname: null == we ? void 0 : we.pathname, $raw_user_agent: ke.length > 1e3 ? ke.substring(0, 997) + "..." : ke, $browser_version: bi(ke, navigator.vendor, w2, S2), $browser_language: nn(), $browser_language_prefix: (c3 = nn(), "string" == typeof c3 ? c3.split("-")[0] : void 0), $screen_height: null == fe ? void 0 : fe.screen.height, $screen_width: null == fe ? void 0 : fe.screen.width, $viewport_height: null == fe ? void 0 : fe.innerHeight, $viewport_width: null == fe ? void 0 : fe.innerWidth, $lib: n.LIB_NAME, $lib_version: n.LIB_VERSION, $insert_id: Math.random().toString(36).substring(2, 10) + Math.random().toString(36).substring(2, 10), $time: Date.now() / 1e3 });
      return n.SDK_DIST_CHANNEL && (E2.$sdk_dist_channel = n.SDK_DIST_CHANNEL), E2;
    })(this.config.mask_personal_data_properties, this.config.custom_personal_data_properties, this.config.detect_google_search_app, this.config.disable_capture_url_hashes);
    if (this.sessionManager) {
      var { sessionId: _2, windowId: h2 } = this.sessionManager.checkAndGetSessionAndWindowId(o2, r2.getTime());
      l2.$session_id = _2, l2.$window_id = h2;
    }
    this.sessionPropsManager && wr(l2, this.sessionPropsManager.getSessionProps());
    try {
      var p2;
      this.sessionRecording && wr(l2, this.sessionRecording.sdkDebugProperties), l2.$sdk_debug_retry_queue_size = null == (p2 = this._retryQueue) ? void 0 : p2.length;
    } catch (e3) {
      l2.$sdk_debug_error_capturing_properties = String(e3);
    }
    if (this.requestRouter.region === jo && (l2.$lib_custom_api_host = this.config.api_host), c2 = e2 !== he || o2 ? e2 !== pe || o2 ? this.pageViewManager.doEvent() : this.pageViewManager.doPageLeave(r2) : this.pageViewManager.doPageView(r2, s2), l2 = wr(l2, c2), e2 === he && be && (l2.title = be.title), !et(a2)) {
      var g2 = r2.getTime() - a2;
      l2.$duration = parseFloat((g2 / 1e3).toFixed(3));
    }
    ke && this.config.opt_out_useragent_filter && (l2.$browser_type = this._is_bot() ? "bot" : "browser"), (l2 = wr({}, d2, this.persistence.properties(), this.sessionPersistence.properties(), l2)).$is_identified = this._isIdentified(), Ye(this.config.property_denylist) ? br(this.config.property_denylist, (function(e3) {
      delete l2[e3];
    })) : fr.error(la + this.config.property_denylist + " or property_blacklist config: " + this.config.property_blacklist);
    var v2 = this.config.sanitize_properties;
    v2 && (fr.error(aa), l2 = v2(l2, e2));
    var f2 = this._hasPersonProcessing();
    return l2.$process_person_profile = f2, f2 && !o2 && this._requirePersonProcessing("_calculate_event_properties"), l2;
  }
  _calculate_set_once_properties(e2, t2, i2) {
    var r2;
    if (void 0 === t2 && (t2 = true), void 0 === i2 && (i2 = false), !this.persistence || !this._hasPersonProcessing()) return e2;
    if (this._personProcessingSetOncePropertiesSent && !i2) return e2;
    var s2 = this.persistence.get_initial_props(), n2 = null == (r2 = this.sessionPropsManager) ? void 0 : r2.getSetOnceProps(), o2 = wr({}, s2, n2 || {}, e2 || {}), a2 = this.config.sanitize_properties;
    return a2 && (fr.error(aa), o2 = a2(o2, "$set_once")), t2 && (this._personProcessingSetOncePropertiesSent = true), Ze(o2) ? void 0 : o2;
  }
  register(e2, t2) {
    var i2;
    null == (i2 = this.persistence) || i2.register(e2, t2);
  }
  register_once(e2, t2, i2) {
    var r2;
    null == (r2 = this.persistence) || r2.register_once(e2, t2, i2);
  }
  register_for_session(e2) {
    var t2;
    null == (t2 = this.sessionPersistence) || t2.register(e2);
  }
  unregister(e2) {
    var t2;
    null == (t2 = this.persistence) || t2.unregister(e2);
  }
  unregister_for_session(e2) {
    var t2;
    null == (t2 = this.sessionPersistence) || t2.unregister(e2);
  }
  _register_single(e2, t2) {
    this.register({ [e2]: t2 });
  }
  getFeatureFlag(e2, t2) {
    var i2;
    return null == (i2 = this.featureFlags) ? void 0 : i2.getFeatureFlag(e2, t2);
  }
  getFeatureFlagPayload(e2) {
    var t2;
    return null == (t2 = this.featureFlags) ? void 0 : t2.getFeatureFlagPayload(e2);
  }
  getFeatureFlagResult(e2, t2) {
    var i2;
    return null == (i2 = this.featureFlags) ? void 0 : i2.getFeatureFlagResult(e2, t2);
  }
  getAllFeatureFlags() {
    var e2, t2;
    return null !== (e2 = null == (t2 = this.featureFlags) ? void 0 : t2.getAllFeatureFlags()) && void 0 !== e2 ? e2 : [];
  }
  isFeatureEnabled(e2, t2) {
    var i2;
    return null == (i2 = this.featureFlags) ? void 0 : i2.isFeatureEnabled(e2, t2);
  }
  reloadFeatureFlags() {
    var e2;
    null == (e2 = this.featureFlags) || e2.reloadFeatureFlags();
  }
  updateFlags(e2, t2, i2) {
    var r2;
    null == (r2 = this.featureFlags) || r2.updateFlags(e2, t2, i2);
  }
  updateEarlyAccessFeatureEnrollment(e2, t2, i2) {
    var r2;
    null == (r2 = this.featureFlags) || r2.updateEarlyAccessFeatureEnrollment(e2, t2, i2);
  }
  getEarlyAccessFeatures(e2, t2, i2) {
    var r2;
    return void 0 === t2 && (t2 = false), null == (r2 = this.featureFlags) ? void 0 : r2.getEarlyAccessFeatures(e2, t2, i2);
  }
  on(e2, t2) {
    return this._internalEventEmitter.on(e2, t2);
  }
  onFeatureFlags(e2) {
    return this.featureFlags ? this.featureFlags.onFeatureFlags(e2) : (e2([], {}, { errorsLoading: true }), () => {
    });
  }
  onSurveysLoaded(e2) {
    return this.surveys ? this.surveys.onSurveysLoaded(e2) : (e2([], { isLoaded: false, error: oa }), () => {
    });
  }
  onSessionId(e2) {
    var t2, i2;
    return null !== (t2 = null == (i2 = this.sessionManager) ? void 0 : i2.onSessionId(e2)) && void 0 !== t2 ? t2 : () => {
    };
  }
  getSurveys(e2, t2) {
    void 0 === t2 && (t2 = false), this.surveys ? this.surveys.getSurveys(e2, t2) : e2([], { isLoaded: false, error: oa });
  }
  getActiveMatchingSurveys(e2, t2) {
    void 0 === t2 && (t2 = false), this.surveys ? this.surveys.getActiveMatchingSurveys(e2, t2) : e2([], { isLoaded: false, error: oa });
  }
  renderSurvey(e2, t2) {
    var i2;
    null == (i2 = this.surveys) || i2.renderSurvey(e2, t2);
  }
  displaySurvey(e2, t2) {
    var i2;
    void 0 === t2 && (t2 = Jo), null == (i2 = this.surveys) || i2.displaySurvey(e2, t2);
  }
  cancelPendingSurvey(e2) {
    var t2;
    null == (t2 = this.surveys) || t2.cancelPendingSurvey(e2);
  }
  canRenderSurvey(e2) {
    var t2, i2;
    return null !== (t2 = null == (i2 = this.surveys) ? void 0 : i2.canRenderSurvey(e2)) && void 0 !== t2 ? t2 : { visible: false, disabledReason: oa };
  }
  canRenderSurveyAsync(e2, t2) {
    var i2, r2;
    return void 0 === t2 && (t2 = false), null !== (i2 = null == (r2 = this.surveys) ? void 0 : r2.canRenderSurveyAsync(e2, t2)) && void 0 !== i2 ? i2 : Promise.resolve({ visible: false, disabledReason: oa });
  }
  _validateIdentifyId(e2) {
    return !e2 || it(e2) ? (fr.critical("Unique user id has not been set in posthog.identify"), false) : e2 === te ? (fr.critical('The string "' + e2 + '" was set in posthog.identify which indicates an error. This ID is only used as a sentinel value.'), false) : !["distinct_id", "distinctid"].includes(e2.toLowerCase()) && !["undefined", "null"].includes(e2.toLowerCase()) || (fr.critical('The string "' + e2 + '" was set in posthog.identify which indicates an error. This ID should be unique to the user and not a hardcoded string.'), false);
  }
  identify(e2, t2, i2) {
    if (!this.__loaded || !this.persistence) return fr.uninitializedWarning("posthog.identify");
    if (nt(e2) && (e2 = e2.toString(), fr.warn("The first argument to posthog.identify was a number, but it should be a string. It has been converted to a string.")), this._validateIdentifyId(e2) && this._requirePersonProcessing("posthog.identify")) {
      var r2 = this.get_distinct_id();
      this.register({ $user_id: e2 }), this.get_property(a) || this.register_once({ $had_persisted_distinct_id: true, $device_id: r2 }, ""), e2 !== r2 && e2 !== this.get_property(u) && (this.unregister(u), this.register({ distinct_id: e2 }));
      var s2, n2 = (this.persistence.get_property(G) || le) === le;
      e2 !== r2 && n2 ? (this.persistence.set_property(G, ue), this.setPersonPropertiesForFlags({ $set: t2 || {}, $set_once: i2 || {} }, false), this.capture(ge, { distinct_id: e2, $anon_distinct_id: r2 }, { $set: t2 || {}, $set_once: i2 || {} }), this._cachedPersonProperties = Uo(e2, t2, i2), null == (s2 = this.featureFlags) || s2.setAnonymousDistinctId(r2)) : (t2 || i2) && this.setPersonProperties(t2, i2), e2 !== r2 && (this.reloadFeatureFlags(), this.unregister(z));
    }
  }
  setPersonProperties(e2, t2) {
    if ((e2 || t2) && this._requirePersonProcessing("posthog.setPersonProperties")) {
      var i2 = Uo(this.get_distinct_id(), e2, t2);
      this._cachedPersonProperties !== i2 ? (this.setPersonPropertiesForFlags({ $set: e2 || {}, $set_once: t2 || {} }, true), this.capture("$set", { $set: e2 || {}, $set_once: t2 || {} }), this._cachedPersonProperties = i2) : fr.info("A duplicate setPersonProperties call was made with the same properties. It has been ignored.");
    }
  }
  unsetPersonProperties(e2) {
    var t2, i2 = (Ye(e2) ? e2 : [e2]).filter(((e3) => tt(e3) && e3.length > 0));
    0 !== i2.length && this._requirePersonProcessing("posthog.unsetPersonProperties") && (null == (t2 = this.featureFlags) || t2.unsetPersonPropertiesForFlags(i2, true), this.capture("$set", { $unset: i2 }), this._cachedPersonProperties = null);
  }
  group(e2, t2, r2) {
    if (e2 && t2) {
      var s2 = this.getGroups(), n2 = s2[e2] !== t2;
      if (n2 && this.resetGroupPropertiesForFlags(e2), this.register({ $groups: i({}, s2, { [e2]: t2 }) }), n2 || r2) {
        var o2 = { $group_type: e2, $group_key: t2 };
        r2 && (o2.$group_set = r2), this.capture(ve, o2);
      }
      r2 && this.setGroupPropertiesForFlags({ [e2]: r2 }), n2 && !r2 && this.reloadFeatureFlags();
    } else fr.error("posthog.group requires a group type and group key");
  }
  resetGroups() {
    this.register({ $groups: {} }), this.resetGroupPropertiesForFlags(), this.reloadFeatureFlags();
  }
  setPersonPropertiesForFlags(e2, t2) {
    var i2;
    void 0 === t2 && (t2 = true), null == (i2 = this.featureFlags) || i2.setPersonPropertiesForFlags(e2, t2);
  }
  resetPersonPropertiesForFlags(e2) {
    var t2;
    void 0 === e2 && (e2 = true), null == (t2 = this.featureFlags) || t2.resetPersonPropertiesForFlags(e2);
  }
  setGroupPropertiesForFlags(e2, t2) {
    var i2;
    void 0 === t2 && (t2 = true), this._requirePersonProcessing("posthog.setGroupPropertiesForFlags") && (null == (i2 = this.featureFlags) || i2.setGroupPropertiesForFlags(e2, t2));
  }
  resetGroupPropertiesForFlags(e2) {
    var t2;
    null == (t2 = this.featureFlags) || t2.resetGroupPropertiesForFlags(e2);
  }
  reset(e2) {
    var t2, i2, r2, s2, n2, o2, u2, c2, d2;
    if (fr.info("reset"), !this.__loaded) return fr.uninitializedWarning("posthog.reset");
    var _2, h2 = this.get_property(a), p2 = this.get_property(l), g2 = this.get_property(b);
    if (this.consent.reset(), null == (t2 = this.persistence) || t2.clear(), null == (i2 = this.sessionPersistence) || i2.clear(), et(g2) || null == (_2 = this.persistence) || _2.register({ [b]: g2 }), null == (r2 = this.surveys) || r2.reset(), null == (s2 = this._remoteConfigLoader) || s2.stop(), null == (n2 = this.featureFlags) || n2.reset(), null == (o2 = this.conversations) || o2.reset(), null == (u2 = this.logs) || u2.reset(), null == (c2 = this.persistence) || c2.set_property(G, le), null == (d2 = this.sessionManager) || d2.resetSessionId(), this._cachedPersonProperties = null, this.config.cookieless_mode === ae) this.register_once({ distinct_id: te, $device_id: null }, "");
    else {
      var v2 = this.config.get_device_id(Or());
      this.register_once({ distinct_id: v2, $device_id: e2 ? v2 : h2 }, ""), e2 || et(p2) || this.register({ [l]: p2 });
    }
    this.register({ $last_posthog_reset: (/* @__PURE__ */ new Date()).toISOString() }, 1), delete this.config.identity_distinct_id, delete this.config.identity_hash, this.reloadFeatureFlags();
  }
  setIdentity(e2, t2) {
    var i2;
    this.config.identity_distinct_id = e2, this.config.identity_hash = t2, this.alias(e2), null == (i2 = this.conversations) || i2._onIdentityChanged();
  }
  clearIdentity() {
    var e2;
    delete this.config.identity_distinct_id, delete this.config.identity_hash, null == (e2 = this.conversations) || e2._onIdentityCleared();
  }
  get_distinct_id() {
    return this.get_property("distinct_id");
  }
  getGroups() {
    return this.get_property("$groups") || {};
  }
  get_session_id() {
    var e2, t2;
    return null !== (e2 = null == (t2 = this.sessionManager) ? void 0 : t2.checkAndGetSessionAndWindowId(true).sessionId) && void 0 !== e2 ? e2 : "";
  }
  get_session_replay_url(e2) {
    if (!this.sessionManager) return "";
    var { sessionId: t2, sessionStartTimestamp: i2 } = this.sessionManager.checkAndGetSessionAndWindowId(true), r2 = this.requestRouter.endpointFor("ui", "/project/" + this.config.token + "/replay/" + t2);
    if (null != e2 && e2.withTimestamp && i2) {
      var s2, n2 = null !== (s2 = e2.timestampLookBack) && void 0 !== s2 ? s2 : 10;
      if (!i2) return r2;
      r2 += "?t=" + Math.max(Math.floor(((/* @__PURE__ */ new Date()).getTime() - i2) / 1e3) - n2, 0);
    }
    return r2;
  }
  alias(e2, t2) {
    return e2 === this.get_property(o) ? (fr.critical("Attempting to create alias for existing People user - aborting."), -2) : this._requirePersonProcessing("posthog.alias") ? (et(t2) && (t2 = this.get_distinct_id()), e2 !== t2 ? (this._register_single(u, e2), this.capture("$create_alias", { alias: e2, distinct_id: t2 })) : (fr.warn("alias matches current distinct_id - skipping api call."), this.identify(e2), -1)) : void 0;
  }
  set_config(e2) {
    var t2 = i({}, this.config);
    if (Xe(e2)) {
      var r2, s2, o2, a2, l2, u2, c2, d2, _2, h2, p2;
      wr(this.config, ha(e2));
      var g2 = this._is_persistence_disabled();
      null == (r2 = this.persistence) || r2.update_config(this.config, t2, g2), this.sessionPersistence = "sessionStorage" === this.config.persistence || "memory" === this.config.persistence ? this.persistence : new gn(i({}, this.config, { persistence: "sessionStorage" }), g2, false);
      var v2 = this._checkLocalStorageForDebug(this.config.debug);
      at(v2) && (this.config.debug = v2), at(this.config.debug) && (this.config.debug ? (n.DEBUG = true, qr._is_supported() && qr._set("ph_debug", true), fr.info("set_config", { config: e2, oldConfig: t2, newConfig: i({}, this.config) })) : (n.DEBUG = false, qr._is_supported() && qr._remove("ph_debug"))), null == (s2 = this.exceptionObserver) || s2.onConfigChange(), null == (o2 = this.exceptions) || o2.onConfigChange(), null == (a2 = this.sessionRecording) || a2.startIfEnabledOrStop(), null == (l2 = this.tracingHeaders) || l2.startIfEnabledOrStop(), null == (u2 = this.autocapture) || u2.startIfEnabled(), null == (c2 = this.heatmaps) || c2.startIfEnabled(), null == (d2 = this.exceptionObserver) || d2.startIfEnabledOrStop(), null == (_2 = this.deadClicksAutocapture) || _2.startIfEnabledOrStop(), null == (h2 = this.surveys) || h2.loadIfEnabled(), this._sync_opt_out_with_persistence(), null == (p2 = this.externalIntegrations) || p2.startIfEnabledOrStop();
    }
  }
  _overrideSDKInfo(e2, t2) {
    n.LIB_NAME = e2, n.LIB_VERSION = t2;
  }
  startSessionRecording(e2) {
    var t2, i2, r2, s2, n2, o2 = true === e2, a2 = { sampling: o2 || !(null == e2 || !e2.sampling), linked_flag: o2 || !(null == e2 || !e2.linked_flag), url_trigger: o2 || !(null == e2 || !e2.url_trigger), event_trigger: o2 || !(null == e2 || !e2.event_trigger) };
    Object.values(a2).some(Boolean) && (null == (t2 = this.sessionManager) || t2.checkAndGetSessionAndWindowId(), a2.sampling && (null == (i2 = this.sessionRecording) || i2.overrideSampling()), a2.linked_flag && (null == (r2 = this.sessionRecording) || r2.overrideLinkedFlag()), a2.url_trigger && (null == (s2 = this.sessionRecording) || s2.overrideTrigger("url")), a2.event_trigger && (null == (n2 = this.sessionRecording) || n2.overrideTrigger("event")));
    this.set_config({ disable_session_recording: false });
  }
  stopSessionRecording() {
    this.set_config({ disable_session_recording: true });
  }
  sessionRecordingStarted() {
    var e2;
    return !(null == (e2 = this.sessionRecording) || !e2.started);
  }
  captureException(e2, t2) {
    if (this.exceptions) {
      var r2 = new Error("PostHog syntheticException"), s2 = this.exceptions.buildProperties(e2, { handled: true, syntheticException: r2 });
      return this.exceptions.sendExceptionEvent(i({}, s2, t2));
    }
  }
  addExceptionStep(e2, t2) {
    var i2;
    null == (i2 = this.exceptions) || i2.addExceptionStep(e2, t2);
  }
  captureLog(e2) {
    var t2;
    null == (t2 = this.logs) || t2.captureLog(e2);
  }
  get logger() {
    var e2, t2;
    return null !== (e2 = null == (t2 = this.logs) ? void 0 : t2.logger) && void 0 !== e2 ? e2 : _ga._noopLogger;
  }
  startExceptionAutocapture(e2) {
    this.set_config({ capture_exceptions: null == e2 || e2 });
  }
  stopExceptionAutocapture() {
    this.set_config({ capture_exceptions: false });
  }
  loadToolbar(e2) {
    var t2, i2;
    return null !== (t2 = null == (i2 = this.toolbar) ? void 0 : i2.loadToolbar(e2)) && void 0 !== t2 && t2;
  }
  get_property(e2) {
    var t2;
    return null == (t2 = this.persistence) ? void 0 : t2.props[e2];
  }
  getSessionProperty(e2) {
    var t2;
    return null == (t2 = this.sessionPersistence) ? void 0 : t2.props[e2];
  }
  toString() {
    var e2, t2 = null !== (e2 = this.config.name) && void 0 !== e2 ? e2 : ua;
    return t2 !== ua && (t2 = ua + "." + t2), t2;
  }
  _isIdentified() {
    var e2, t2;
    return (null == (e2 = this.persistence) ? void 0 : e2.get_property(G)) === ue || (null == (t2 = this.sessionPersistence) ? void 0 : t2.get_property(G)) === ue;
  }
  _hasPersonProcessing() {
    var e2, t2;
    return !("never" === this.config.person_profiles || this.config.person_profiles === ce && !this._isIdentified() && Ze(this.getGroups()) && (null == (e2 = this.persistence) || null == (e2 = e2.props) || !e2[u]) && (null == (t2 = this.persistence) || null == (t2 = t2.props) || !t2[Z]));
  }
  _shouldCapturePageleave() {
    return true === this.config.capture_pageleave || "if_capture_pageview" === this.config.capture_pageleave && (true === this.config.capture_pageview || "history_change" === this.config.capture_pageview);
  }
  createPersonProfile() {
    this._hasPersonProcessing() || this._requirePersonProcessing("posthog.createPersonProfile") && this.setPersonProperties({}, {});
  }
  setInternalOrTestUser() {
    this._requirePersonProcessing("posthog.setInternalOrTestUser") && this.setPersonProperties({ $internal_or_test_user: true });
  }
  _requirePersonProcessing(e2) {
    return "never" === this.config.person_profiles ? (fr.error(e2 + ' was called, but process_person is set to "never". This call will be ignored.'), false) : (this._register_single(Z, true), true);
  }
  _is_persistence_disabled() {
    if ("always" === this.config.cookieless_mode) return true;
    var e2 = this.consent.isOptedOut();
    return this.config.disable_persistence || e2 && !(!this.config.opt_out_persistence_by_default && this.config.cookieless_mode !== oe);
  }
  _sync_opt_out_with_persistence() {
    var e2, t2, i2, r2, s2 = this._is_persistence_disabled();
    return (null == (e2 = this.persistence) ? void 0 : e2._disabled) !== s2 && (null == (i2 = this.persistence) || i2.set_disabled(s2)), (null == (t2 = this.sessionPersistence) ? void 0 : t2._disabled) !== s2 && (null == (r2 = this.sessionPersistence) || r2.set_disabled(s2)), s2;
  }
  opt_in_capturing(e2) {
    var t2;
    if (this.config.cookieless_mode !== ae) {
      if (this._inCookielessMode()) {
        var i2, r2, s2, n2, o2;
        this.reset(true), null == (i2 = this.sessionManager) || i2.destroy(), null == (r2 = this.pageViewManager) || r2.destroy(), this.sessionManager = new $o(this), this.pageViewManager = new qs(this), this.persistence && (this.sessionPropsManager = new Ao(this, this.sessionManager, this.persistence));
        var a2, l2 = null !== (s2 = null == (n2 = this.config.__extensionClasses) ? void 0 : n2.sessionRecording) && void 0 !== s2 ? s2 : null == (o2 = _ga.__defaultExtensionClasses) ? void 0 : o2.sessionRecording;
        l2 && (this.sessionRecording = this._replaceExtension(this.sessionRecording, new l2(this)), this._lastRemoteConfig && (null == (a2 = this.sessionRecording) || null == a2.onRemoteConfig || a2.onRemoteConfig(this._lastRemoteConfig)));
      }
      var u2, c2;
      this.consent.optInOut(true), this._sync_opt_out_with_persistence(), this._start_queue_if_opted_in(), null == (t2 = this.sessionRecording) || t2.startIfEnabledOrStop(), this.config.cookieless_mode == oe && (null == (u2 = this.surveys) || u2.loadIfEnabled()), (et(null == e2 ? void 0 : e2.captureEventName) || null != e2 && e2.captureEventName) && this.capture(null !== (c2 = null == e2 ? void 0 : e2.captureEventName) && void 0 !== c2 ? c2 : "$opt_in", null == e2 ? void 0 : e2.captureProperties, { send_instantly: true }), this.config.capture_pageview && this._captureInitialPageview();
    } else fr.warn(na);
  }
  opt_out_capturing() {
    var e2, t2, i2;
    this.config.cookieless_mode !== ae ? (this.config.cookieless_mode === oe && this.consent.isOptedIn() && this.reset(true), this.consent.optInOut(false), this._sync_opt_out_with_persistence(), this.config.cookieless_mode === oe && (this.register({ distinct_id: te, $device_id: null }), null == (e2 = this.sessionRecording) || e2.stopRecording(), this.sessionRecording = void 0, null == (t2 = this.sessionManager) || t2.destroy(), null == (i2 = this.pageViewManager) || i2.destroy(), this.sessionManager = void 0, this.sessionPropsManager = void 0, this.config.capture_pageview && this._captureInitialPageview(), this._start_queue_if_opted_in())) : fr.warn(na);
  }
  has_opted_in_capturing() {
    return this.consent.isOptedIn();
  }
  has_opted_out_capturing() {
    return this.consent.isOptedOut();
  }
  get_explicit_consent_status() {
    var e2 = this.consent.consent;
    return 1 === e2 ? "granted" : 0 === e2 ? "denied" : "pending";
  }
  is_capturing() {
    return this.config.cookieless_mode === ae || (this.config.cookieless_mode === oe ? this.consent.isRejected() || this.consent.isOptedIn() : !this.has_opted_out_capturing());
  }
  clear_opt_in_out_capturing() {
    this.consent.reset(), this._sync_opt_out_with_persistence();
  }
  _is_bot() {
    return ye ? Do(ye, this.config.custom_blocked_useragents) : void 0;
  }
  _captureInitialPageview() {
    be && ("visible" === be.visibilityState ? this._initialPageviewCaptured || (this._initialPageviewCaptured = true, this.capture(he, { title: be.title }, { send_instantly: true }), this._visibilityStateListener && (be.removeEventListener(de, this._visibilityStateListener), this._visibilityStateListener = null)) : this._visibilityStateListener || (this._visibilityStateListener = this._captureInitialPageview.bind(this), Tr(be, de, this._visibilityStateListener)));
  }
  debug(e2) {
    false === e2 ? (null == fe || fe.console.log("You've disabled debug mode."), this.set_config({ debug: false })) : (null == fe || fe.console.log("You're now in debug mode. All calls to PostHog will be logged in your console.\nYou can disable this with `posthog.debug(false)`."), this.set_config({ debug: true }));
  }
  _shouldDisableFlags() {
    var e2, t2, i2, r2, s2, n2, o2 = this._originalUserConfig || {};
    return "advanced_disable_flags" in o2 ? !!o2.advanced_disable_flags : false !== this.config.advanced_disable_flags ? !!this.config.advanced_disable_flags : true === this.config.advanced_disable_decide ? (fr.warn("Config field 'advanced_disable_decide' is deprecated. Please use 'advanced_disable_flags' instead. The old field will be removed in a future major version."), true) : (i2 = "advanced_disable_decide", false, r2 = fr, s2 = (t2 = "advanced_disable_flags") in (e2 = o2) && !st(e2[t2]), n2 = i2 in e2 && !st(e2[i2]), s2 ? e2[t2] : !!n2 && (r2 && r2.warn("Config field '" + i2 + "' is deprecated. Please use '" + t2 + "' instead. The old field will be removed in a future major version."), e2[i2]));
  }
  _runBeforeSend(e2) {
    var t2;
    if (st(this.config.before_send)) return e2;
    var i2 = Object.keys(null !== (t2 = e2.properties) && void 0 !== t2 ? t2 : {}).filter(ct), r2 = Ye(this.config.before_send) ? this.config.before_send : [this.config.before_send], s2 = e2;
    for (var n2 of r2) {
      if (s2 = n2(s2), st(s2)) {
        var o2 = "Event '" + e2.event + "' was rejected in beforeSend function";
        return ut(e2.event) ? fr.warn(o2 + ". This can cause unexpected behavior.") : fr.info(o2), null;
      }
      s2.properties && !Ze(s2.properties) || fr.warn("Event '" + e2.event + "' has no properties after beforeSend function, this is likely an error.");
    }
    for (var a2 of i2) if (s2.properties && st(s2.properties[a2])) return fr.warn("Event '" + e2.event + "' had its '" + a2 + "' property removed in a beforeSend function. This property is required for ingestion, so the event will be dropped."), null;
    return s2;
  }
  getPageViewId() {
    var e2;
    return null == (e2 = this.pageViewManager._currentPageview) ? void 0 : e2.pageViewId;
  }
  captureTraceFeedback(e2, t2) {
    this.capture("$ai_feedback", { $ai_trace_id: String(e2), $ai_feedback_text: t2 });
  }
  captureTraceMetric(e2, t2, i2) {
    this.capture("$ai_metric", { $ai_trace_id: String(e2), $ai_metric_name: t2, $ai_metric_value: String(i2) });
  }
  _checkLocalStorageForDebug(e2) {
    var t2 = at(e2) && !e2, i2 = qr._is_supported() && "true" === qr._get("ph_debug");
    return !t2 && (!!i2 || e2);
  }
};
ga.__defaultExtensionClasses = {}, ga._noopLogger = { trace: ta = () => {
}, debug: ta, info: ta, warn: ta, error: ta, fatal: ta }, (function(e2, t2) {
  for (var i2 = 0; t2.length > i2; i2++) e2.prototype[t2[i2]] = xr(e2.prototype[t2[i2]]);
})(ga, ["identify"]);
var va = class {
  constructor(e2) {
    this.disabled = false === e2;
    var t2 = Xe(e2) ? e2 : {};
    this.thresholdPx = t2.threshold_px || 30, this.timeoutMs = t2.timeout_ms || 1e3, this.clickCount = t2.click_count || 3, this.clicks = [];
  }
  isRageClick(e2, t2, i2) {
    if (this.disabled) return false;
    var r2 = this.clicks[this.clicks.length - 1];
    if (r2 && Math.abs(e2 - r2.x) + Math.abs(t2 - r2.y) < this.thresholdPx && this.timeoutMs > i2 - r2.timestamp) {
      if (this.clicks.push({ x: e2, y: t2, timestamp: i2 }), this.clicks.length === this.clickCount) return true;
    } else this.clicks = [{ x: e2, y: t2, timestamp: i2 }];
    return false;
  }
};
var fa = "$copy_autocapture";
var ma = mr("[AutoCapture]");
function ya(e2, t2) {
  return t2.length > e2 ? t2.slice(0, e2) + "..." : t2;
}
function ba(e2) {
  if (e2.previousElementSibling) return e2.previousElementSibling;
  var t2 = e2;
  do {
    t2 = t2.previousSibling;
  } while (t2 && !Xr(t2));
  return t2;
}
function wa(e2, t2) {
  var r2, s2, { e: n2, maskAllElementAttributes: o2, maskAllText: a2, elementAttributeIgnoreList: l2, elementsChainAsString: u2, disableCaptureUrlHashes: c2 } = t2;
  if (!Xr(e2)) return { props: {} };
  for (var d2 = [e2], _2 = e2; _2.parentNode && !Zr(_2, "body"); ) if (ts(_2.parentNode)) d2.push(_2.parentNode.host), _2 = _2.parentNode.host;
  else {
    if (!Xr(_2.parentNode)) break;
    d2.push(_2.parentNode), _2 = _2.parentNode;
  }
  var h2, p2, g2 = [], v2 = {}, f2 = false, m2 = false;
  if (br(d2, ((e3) => {
    var t3 = bs(e3);
    if (Zr(e3, "a")) {
      var i2 = e3.getAttribute("href");
      f2 = !!(t3 && i2 && Ts(i2)) && (c2 ? Pi(i2) : i2);
    }
    je(ss(e3), "ph-no-capture") && (m2 = true), g2.push((function(e4, t4, i3, r4, s3) {
      void 0 === s3 && (s3 = false);
      var n3 = e4.tagName.toLowerCase(), o3 = { tag_name: n3 };
      ls.indexOf(n3) > -1 && !i3 && (o3.$el_text = "a" === n3.toLowerCase() || "button" === n3.toLowerCase() ? ya(1024, Cs(e4)) : ya(1024, os(e4)));
      var a3 = ss(e4);
      a3.length > 0 && (o3.classes = a3.filter((function(e5) {
        return "" !== e5;
      }))), br(e4.attributes, (function(i4) {
        var n4;
        if ((!ws(e4) || -1 !== ["name", "id", "class", "aria-label"].indexOf(i4.name)) && (null == r4 || !r4.includes(i4.name)) && !t4 && Ts(i4.value) && (!tt(n4 = i4.name) || "_ngcontent" !== n4.substring(0, 10) && "_nghost" !== n4.substring(0, 7))) {
          var a4 = i4.value;
          "class" === i4.name && (a4 = is(a4).join(" ")), o3["attr__" + i4.name] = ya(1024, "href" === i4.name && s3 ? Pi(a4) : a4);
        }
      }));
      for (var l3 = 1, u3 = 1, c3 = e4; c3 = ba(c3); ) l3++, c3.tagName === e4.tagName && u3++;
      return o3.nth_child = l3, o3.nth_of_type = u3, o3;
    })(e3, o2, a2, l2, c2));
    var r3 = (function(e4) {
      if (!bs(e4)) return {};
      var t4 = {};
      return br(e4.attributes, (function(e5) {
        if (e5.name && 0 === e5.name.indexOf("data-ph-capture-attribute")) {
          var i3 = e5.name.replace("data-ph-capture-attribute-", ""), r4 = e5.value;
          i3 && r4 && Ts(r4) && (t4[i3] = r4);
        }
      })), t4;
    })(e3);
    wr(v2, r3);
  })), m2) return { props: {}, explicitNoCapture: m2 };
  if (a2 || (g2[0].$el_text = Zr(e2, "a") || Zr(e2, "button") ? Cs(e2) : os(e2)), f2) {
    var y2, b2;
    g2[0].attr__href = f2;
    var w2 = null == (y2 = Ws(f2)) ? void 0 : y2.host, S2 = null == fe || null == (b2 = fe.location) ? void 0 : b2.host;
    w2 && S2 && w2 !== S2 && (h2 = f2);
  }
  return { props: wr({ $event_type: n2.type, $ce_version: 1 }, u2 ? {} : { $elements: g2 }, { $elements_chain: (p2 = g2, (function(e3) {
    return e3.map(((e4) => {
      var t3, r3, s3 = "";
      if (e4.tag_name && (s3 += e4.tag_name), e4.attr_class) for (var n3 of (e4.attr_class.sort(), e4.attr_class)) s3 += "." + n3.replace(/"/g, "");
      var o3 = i({}, e4.text ? { text: e4.text } : {}, { "nth-child": null !== (t3 = e4.nth_child) && void 0 !== t3 ? t3 : 0, "nth-of-type": null !== (r3 = e4.nth_of_type) && void 0 !== r3 ? r3 : 0 }, e4.href ? { href: e4.href } : {}, e4.attr_id ? { attr_id: e4.attr_id } : {}, e4.attributes), a3 = {};
      return Sr(o3).sort(((e5, t4) => {
        var [i2] = e5, [r4] = t4;
        return i2.localeCompare(r4);
      })).forEach(((e5) => {
        var [t4, i2] = e5;
        return a3[Rs(t4.toString())] = Rs(i2.toString());
      })), (s3 += ":") + Sr(a3).map(((e5) => {
        var [t4, i2] = e5;
        return t4 + '="' + i2 + '"';
      })).join("");
    })).join(";");
  })((function(e3) {
    return e3.map(((e4) => {
      var t3, i2, r3 = { text: null == (t3 = e4.$el_text) ? void 0 : t3.slice(0, 400), tag_name: e4.tag_name, href: null == (i2 = e4.attr__href) ? void 0 : i2.slice(0, 2048), attr_class: Ls(e4), attr_id: e4.attr__id, nth_child: e4.nth_child, nth_of_type: e4.nth_of_type, attributes: {} };
      return Sr(e4).filter(((e5) => {
        var [t4] = e5;
        return 0 === t4.indexOf("attr__");
      })).forEach(((e5) => {
        var [t4, i3] = e5;
        return r3.attributes[t4] = i3;
      })), r3;
    }));
  })(p2))) }, null != (r2 = g2[0]) && r2.$el_text ? { $el_text: null == (s2 = g2[0]) ? void 0 : s2.$el_text } : {}, h2 && "click" === n2.type ? { $external_click_url: h2 } : {}, v2) };
}
var Sa = mr("[ExceptionAutocapture]");
var Ea = mr("[TracingHeaders]");
var xa = mr("[Web Vitals]");
var Pa = 9e5;
var ka = "disabled";
var Ia = "lazy_loading";
var Ta = "awaiting_config";
var Ca = "missing_config";
mr("[SessionRecording]"), mr("[SessionRecording]");
var Fa = "[SessionRecording]";
var Ra = mr(Fa);
var La = mr("[Heatmaps]");
function Aa(e2) {
  return Xe(e2) && "clientX" in e2 && "clientY" in e2 && nt(e2.clientX) && nt(e2.clientY);
}
var Ma = mr("[Product Tours]");
var Oa = (e2) => {
  var t2;
  return !e2.config.disable_product_tours && !(null == (t2 = e2.persistence) || !t2.get_property(m));
};
var $a = ["$set_once", "$set"];
var Da = mr("[SiteApps]");
var Na = "Error while initializing PostHog app with config id ";
function Ba(e2, t2, i2) {
  if (st(e2)) return false;
  switch (i2) {
    case "exact":
      return e2 === t2;
    case "contains":
      var r2 = t2.replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/_/g, ".").replace(/%/g, ".*");
      return new RegExp(r2, "i").test(e2);
    case "regex":
      try {
        return new RegExp(t2).test(e2);
      } catch (e3) {
        return false;
      }
    default:
      return false;
  }
}
var Ua = class {
  constructor(e2) {
    this._debugEventEmitter = new Mo(), this._checkStep = (e3, t2) => this._checkStepEvent(e3, t2) && this._checkStepUrl(e3, t2) && this._checkStepElement(e3, t2) && this._checkStepProperties(e3, t2), this._checkStepEvent = (e3, t2) => null == t2 || !t2.event || (null == e3 ? void 0 : e3.event) === (null == t2 ? void 0 : t2.event), this._instance = e2, this._actionEvents = /* @__PURE__ */ new Set(), this._actionRegistry = /* @__PURE__ */ new Set();
  }
  init() {
    var e2, t2;
    et(null == (e2 = this._instance) ? void 0 : e2._addCaptureHook) || (null == (t2 = this._instance) || t2._addCaptureHook(((e3, t3) => {
      this.on(e3, t3);
    })));
  }
  register(e2) {
    var t2, i2;
    if (!et(null == (t2 = this._instance) ? void 0 : t2._addCaptureHook) && (e2.forEach(((e3) => {
      var t3, i3;
      null == (t3 = this._actionRegistry) || t3.add(e3), null == (i3 = e3.steps) || i3.forEach(((e4) => {
        var t4;
        null == (t4 = this._actionEvents) || t4.add((null == e4 ? void 0 : e4.event) || "");
      }));
    })), null != (i2 = this._instance) && i2.autocapture)) {
      var r2, s2 = /* @__PURE__ */ new Set();
      e2.forEach(((e3) => {
        var t3;
        null == (t3 = e3.steps) || t3.forEach(((e4) => {
          null != e4 && e4.selector && s2.add(null == e4 ? void 0 : e4.selector);
        }));
      })), null == (r2 = this._instance) || r2.autocapture.setElementSelectors(s2);
    }
  }
  on(e2, t2) {
    var i2;
    null != t2 && 0 != e2.length && (this._actionEvents.has(e2) || this._actionEvents.has(null == t2 ? void 0 : t2.event)) && this._actionRegistry && (null == (i2 = this._actionRegistry) ? void 0 : i2.size) > 0 && this._actionRegistry.forEach(((e3) => {
      this._checkAction(t2, e3) && this._debugEventEmitter.emit("actionCaptured", e3.name);
    }));
  }
  _addActionHook(e2) {
    this.onAction("actionCaptured", ((t2) => e2(t2)));
  }
  _checkAction(e2, t2) {
    if (null == (null == t2 ? void 0 : t2.steps)) return false;
    for (var i2 of t2.steps) if (this._checkStep(e2, i2)) return true;
    return false;
  }
  onAction(e2, t2) {
    return this._debugEventEmitter.on(e2, t2);
  }
  _checkStepUrl(e2, t2) {
    if (null != t2 && t2.url) {
      var i2, r2 = null == e2 || null == (i2 = e2.properties) ? void 0 : i2.$current_url;
      if (!r2 || "string" != typeof r2) return false;
      if (!Ba(r2, t2.url, t2.url_matching || "contains")) return false;
    }
    return true;
  }
  _checkStepElement(e2, t2) {
    return !!this._checkStepHref(e2, t2) && !!this._checkStepText(e2, t2) && !!this._checkStepSelector(e2, t2);
  }
  _checkStepHref(e2, t2) {
    var i2;
    if (null == t2 || !t2.href) return true;
    var r2 = this._getElementsList(e2);
    if (r2.length > 0) return r2.some(((e3) => Ba(e3.href, t2.href, t2.href_matching || "exact")));
    var s2, n2 = (null == e2 || null == (i2 = e2.properties) ? void 0 : i2.$elements_chain) || "";
    return !!n2 && Ba((s2 = n2.match(/(?::|")href="(.*?)"/)) ? s2[1] : "", t2.href, t2.href_matching || "exact");
  }
  _checkStepText(e2, t2) {
    var i2;
    if (null == t2 || !t2.text) return true;
    var r2 = this._getElementsList(e2);
    if (r2.length > 0) return r2.some(((e3) => Ba(e3.text, t2.text, t2.text_matching || "exact") || Ba(e3.$el_text, t2.text, t2.text_matching || "exact")));
    var s2, n2, o2, a2 = (null == e2 || null == (i2 = e2.properties) ? void 0 : i2.$elements_chain) || "";
    return !!a2 && (s2 = (function(e3) {
      for (var t3, i3 = [], r3 = /(?::|")text="(.*?)"/g; !st(t3 = r3.exec(e3)); ) i3.includes(t3[1]) || i3.push(t3[1]);
      return i3;
    })(a2), n2 = t2.text, o2 = t2.text_matching || "exact", s2.some(((e3) => Ba(e3, n2, o2))));
  }
  _checkStepSelector(e2, t2) {
    var i2, r2;
    if (null == t2 || !t2.selector) return true;
    var s2 = null == e2 || null == (i2 = e2.properties) ? void 0 : i2.$element_selectors;
    if (null != s2 && s2.includes(t2.selector)) return true;
    var n2 = (null == e2 || null == (r2 = e2.properties) ? void 0 : r2.$elements_chain) || "";
    if (t2.selector_regex && n2) try {
      return new RegExp(t2.selector_regex).test(n2);
    } catch (e3) {
      return false;
    }
    return false;
  }
  _getElementsList(e2) {
    var t2;
    return null == (null == e2 || null == (t2 = e2.properties) ? void 0 : t2.$elements) ? [] : null == e2 ? void 0 : e2.properties.$elements;
  }
  _checkStepProperties(e2, t2) {
    return null == t2 || !t2.properties || 0 === t2.properties.length || zo(t2.properties.reduce(((e3, t3) => {
      var i2 = Ye(t3.value) ? t3.value.map(String) : null != t3.value ? [String(t3.value)] : [];
      return e3[t3.key] = { values: i2, operator: t3.operator || "exact" }, e3;
    }), {}), null == e2 ? void 0 : e2.properties);
  }
};
var qa = class {
  constructor(e2) {
    this._pendingActivatedItems = [], this._instance = e2, this._eventToItems = /* @__PURE__ */ new Map(), this._cancelEventToItems = /* @__PURE__ */ new Map(), this._actionToItems = /* @__PURE__ */ new Map();
  }
  _doesEventMatchFilter(e2, t2) {
    return !!e2 && zo(e2.propertyFilters, null == t2 ? void 0 : t2.properties);
  }
  _buildEventToItemMap(e2, t2) {
    var i2 = /* @__PURE__ */ new Map();
    return e2.forEach(((e3) => {
      var r2;
      null == (r2 = e3.conditions) || null == (r2 = r2[t2]) || null == (r2 = r2.values) || r2.forEach(((t3) => {
        if (null != t3 && t3.name) {
          var r3 = i2.get(t3.name) || [];
          r3.push(e3.id), i2.set(t3.name, r3);
        }
      }));
    })), i2;
  }
  _getMatchingItems(e2, t2, i2) {
    var r2 = (i2 === vn.Activation ? this._eventToItems : this._cancelEventToItems).get(e2), s2 = [];
    return this._getItems(((e3) => {
      s2 = e3.filter(((e4) => null == r2 ? void 0 : r2.includes(e4.id)));
    })), s2.filter(((r3) => {
      var s3, n2 = null == (s3 = r3.conditions) || null == (s3 = s3[i2]) || null == (s3 = s3.values) ? void 0 : s3.find(((t3) => t3.name === e2));
      return this._doesEventMatchFilter(n2, t2);
    }));
  }
  register(e2) {
    var t2;
    et(null == (t2 = this._instance) ? void 0 : t2._addCaptureHook) || (this._setupEventBasedItems(e2), this._setupActionBasedItems(e2));
  }
  _setupActionBasedItems(e2) {
    var t2 = e2.filter(((e3) => {
      var t3, i2;
      return (null == (t3 = e3.conditions) ? void 0 : t3.actions) && (null == (i2 = e3.conditions) || null == (i2 = i2.actions) || null == (i2 = i2.values) ? void 0 : i2.length) > 0;
    }));
    0 !== t2.length && (null == this._actionMatcher && (this._actionMatcher = new Ua(this._instance), this._actionMatcher.init(), this._actionMatcher._addActionHook(((e3) => {
      this.onAction(e3);
    }))), t2.forEach(((e3) => {
      var t3, i2, r2, s2, n2;
      e3.conditions && null != (t3 = e3.conditions) && t3.actions && null != (i2 = e3.conditions) && null != (i2 = i2.actions) && i2.values && (null == (r2 = e3.conditions) || null == (r2 = r2.actions) || null == (r2 = r2.values) ? void 0 : r2.length) > 0 && (null == (s2 = this._actionMatcher) || s2.register(e3.conditions.actions.values), null == (n2 = e3.conditions) || null == (n2 = n2.actions) || null == (n2 = n2.values) || n2.forEach(((t4) => {
        if (t4 && t4.name) {
          var i3 = this._actionToItems.get(t4.name);
          i3 && i3.push(e3.id), this._actionToItems.set(t4.name, i3 || [e3.id]);
        }
      })));
    })));
  }
  _setupEventBasedItems(e2) {
    var t2, i2 = e2.filter(((e3) => {
      var t3, i3;
      return (null == (t3 = e3.conditions) ? void 0 : t3.events) && (null == (i3 = e3.conditions) || null == (i3 = i3.events) || null == (i3 = i3.values) ? void 0 : i3.length) > 0;
    })), r2 = e2.filter(((e3) => {
      var t3, i3;
      return (null == (t3 = e3.conditions) ? void 0 : t3.cancelEvents) && (null == (i3 = e3.conditions) || null == (i3 = i3.cancelEvents) || null == (i3 = i3.values) ? void 0 : i3.length) > 0;
    }));
    0 === i2.length && 0 === r2.length || (null == (t2 = this._instance) || t2._addCaptureHook(((e3, t3) => {
      this.onEvent(e3, t3);
    })), this._eventToItems = this._buildEventToItemMap(e2, vn.Activation), this._cancelEventToItems = this._buildEventToItemMap(e2, vn.Cancellation));
  }
  onEvent(e2, t2) {
    var i2, r2, s2 = this._getLogger(), n2 = (null == t2 || null == (i2 = t2.properties) ? void 0 : i2.$survey_id) || (null == t2 || null == (r2 = t2.properties) ? void 0 : r2.$product_tour_id);
    if (n2 && this.getActivatedIds().includes(n2)) {
      var o2 = this._activationOutcome(e2, n2);
      if ("consume" === o2) return s2.info("event consumed activated item, removing it", { event: e2, itemId: n2 }), void this._deactivateItems([n2]);
      if ("persist" === o2) return s2.info("shown item promoted to persisted activation", { event: e2, itemId: n2 }), void this._persistActivation(n2);
    }
    if (this._cancelEventToItems.has(e2)) {
      var a2 = this._getMatchingItems(e2, t2, vn.Cancellation);
      a2.length > 0 && (s2.info("cancel event matched, cancelling items", { event: e2, itemsToCancel: a2.map(((e3) => e3.id)) }), this._deactivateItems(a2.map(((e3) => e3.id))), a2.forEach(((e3) => this._cancelPendingItem(e3.id))));
    }
    if (this._eventToItems.has(e2)) {
      s2.info("event name matched", { event: e2, eventPayload: t2, items: this._eventToItems.get(e2) });
      var l2 = this._getMatchingItems(e2, t2, vn.Activation);
      this._activateItems(l2.map(((e3) => e3.id)));
    }
  }
  onAction(e2) {
    this._actionToItems.has(e2) && this._activateItems(this._actionToItems.get(e2) || []);
  }
  _activateItems(e2) {
    0 !== e2.length && (this._pendingActivatedItems = [.../* @__PURE__ */ new Set([...this._pendingActivatedItems, ...e2])], this._getLogger().info("updating activated items", { activatedItems: this.getActivatedIds() }));
  }
  _persistActivation(e2) {
    this._pendingActivatedItems = this._pendingActivatedItems.filter(((t3) => t3 !== e2));
    var t2 = this._getPersistedActivatedIds();
    t2.includes(e2) || this._setActivatedItems([...t2, e2]);
  }
  _deactivateItems(e2) {
    var t2 = new Set(e2);
    this._pendingActivatedItems = this._pendingActivatedItems.filter(((e3) => !t2.has(e3)));
    var i2 = this._getPersistedActivatedIds(), r2 = i2.filter(((e3) => !t2.has(e3)));
    r2.length !== i2.length && this._setActivatedItems(r2);
  }
  _getPersistedActivatedIds() {
    var e2, t2 = this._getActivatedKey();
    return (null == (e2 = this._instance) || null == (e2 = e2.persistence) ? void 0 : e2.props[t2]) || [];
  }
  getActivatedIds() {
    return [.../* @__PURE__ */ new Set([...this._getPersistedActivatedIds(), ...this._pendingActivatedItems])].filter(((e2) => !this._isItemPermanentlyIneligible(e2)));
  }
  reset() {
    this._pendingActivatedItems = [], this._getPersistedActivatedIds().length > 0 && this._setActivatedItems([]);
  }
  getEventToItemsMap() {
    return this._eventToItems;
  }
  _getActionMatcher() {
    return this._actionMatcher;
  }
};
var Ha = class extends qa {
  constructor(e2) {
    super(e2);
  }
  _getActivatedKey() {
    return q;
  }
  _getShownEventName() {
    return xn.SHOWN;
  }
  _getItems(e2) {
    var t2;
    null == (t2 = this._instance) || t2.getSurveys(e2);
  }
  _cancelPendingItem(e2) {
    var t2;
    null == (t2 = this._instance) || t2.cancelPendingSurvey(e2);
  }
  _getLogger() {
    return Qo;
  }
  _setActivatedItems(e2) {
    var t2;
    null == (t2 = this._instance) || null == (t2 = t2.persistence) || t2.register({ [q]: e2 });
  }
  _isItemPermanentlyIneligible() {
    return false;
  }
  _activationOutcome(e2, t2) {
    var i2;
    this._getItems(((e3) => {
      i2 = e3.find(((e4) => e4.id === t2));
    }));
    var r2 = !i2 || (function(e3) {
      var t3, i3, r3, s2 = (null !== (t3 = null == (i3 = e3.conditions) || null == (i3 = i3.events) || null == (i3 = i3.values) ? void 0 : i3.length) && void 0 !== t3 ? t3 : 0) > 0;
      return e3.schedule === En.Always || !(null == (r3 = e3.conditions) || null == (r3 = r3.events) || !r3.repeatedActivation || !s2);
    })(i2);
    return r2 ? e2 === xn.SHOWN ? "consume" : "ignore" : e2 === xn.SHOWN ? "persist" : e2 === xn.DISMISSED || e2 === xn.SENT ? "consume" : "ignore";
  }
  getSurveys() {
    return this.getActivatedIds();
  }
  getEventToSurveys() {
    return this.getEventToItemsMap();
  }
};
var za = "SDK is not enabled or survey functionality is not yet loaded";
var ja = "Disabled. Not loading surveys.";
var Va = null != fe && fe.location ? Ks(fe.location.hash, "__posthog") || Ks(location.hash, "state") : null;
var Wa = "_postHogToolbarParams";
var Ga = mr("[Toolbar]");
var Qa = mr("[FeatureFlags]");
var Ka = mr("[FeatureFlags]", { debugEnabled: true });
var Ya = `" failed. Feature flags didn't load in time.`;
var Ja = (e2) => {
  for (var t2 = {}, i2 = 0; e2.length > i2; i2++) t2[e2[i2]] = true;
  return t2;
};
var Xa = (e2) => {
  var t2 = {};
  for (var [i2, r2] of Sr(e2 || {})) r2 && (t2[i2] = r2);
  return t2;
};
var Za = mr("[Error tracking]");
var el = "Refusing to render web experiment since the viewer is a likely bot";
var tl = { icontains: (e2, t2) => !!fe && t2.href.toLowerCase().indexOf(e2.toLowerCase()) > -1, not_icontains: (e2, t2) => !!fe && -1 === t2.href.toLowerCase().indexOf(e2.toLowerCase()), regex: (e2, t2) => !!fe && Bo(t2.href, e2), not_regex: (e2, t2) => !!fe && !Bo(t2.href, e2), exact: (e2, t2) => t2.href === e2, is_not: (e2, t2) => t2.href !== e2 };
var il = class _il {
  get _config() {
    return this._instance.config;
  }
  constructor(e2) {
    var t2 = this;
    this.getWebExperimentsAndEvaluateDisplayLogic = function(e3) {
      void 0 === e3 && (e3 = false), t2.getWebExperiments(((e4) => {
        _il._logInfo("retrieved web experiments from the server"), t2._flagToExperiments = /* @__PURE__ */ new Map(), e4.forEach(((e5) => {
          if (e5.feature_flag_key) {
            var i2;
            t2._flagToExperiments && (_il._logInfo("setting flag key ", e5.feature_flag_key, " to web experiment ", e5), null == (i2 = t2._flagToExperiments) || i2.set(e5.feature_flag_key, e5));
            var r2 = t2._instance.getFeatureFlag(e5.feature_flag_key);
            tt(r2) && e5.variants[r2] && t2._applyTransforms(e5.name, r2, e5.variants[r2].transforms);
          } else if (e5.variants) for (var s2 in e5.variants) {
            var n2 = e5.variants[s2];
            _il._matchesTestVariant(n2) && t2._applyTransforms(e5.name, s2, n2.transforms);
          }
        }));
      }), e3);
    }, this._instance = e2, this._instance.onFeatureFlags(((e3) => {
      this.onFeatureFlags(e3);
    }));
  }
  initialize() {
  }
  onFeatureFlags(e2) {
    if (this._is_bot()) _il._logInfo(el);
    else if (!this._config.disable_web_experiments) {
      if (st(this._flagToExperiments)) return this._flagToExperiments = /* @__PURE__ */ new Map(), this.loadIfEnabled(), void this.previewWebExperiment();
      _il._logInfo("applying feature flags", e2), e2.forEach(((e3) => {
        var t2;
        if (this._flagToExperiments && null != (t2 = this._flagToExperiments) && t2.has(e3)) {
          var i2, r2 = this._instance.getFeatureFlag(e3), s2 = null == (i2 = this._flagToExperiments) ? void 0 : i2.get(e3);
          r2 && null != s2 && s2.variants[r2] && this._applyTransforms(s2.name, r2, s2.variants[r2].transforms);
        }
      }));
    }
  }
  previewWebExperiment() {
    var e2 = _il.getWindowLocation();
    if (null != e2 && e2.search) {
      var t2 = Gs(null == e2 ? void 0 : e2.search, "__experiment_id"), i2 = Gs(null == e2 ? void 0 : e2.search, "__experiment_variant");
      t2 && i2 && (_il._logInfo("previewing web experiments " + t2 + " && " + i2), this.getWebExperiments(((e3) => {
        this._showPreviewWebExperiment(parseInt(t2), i2, e3);
      }), false, true));
    }
  }
  loadIfEnabled() {
    this._config.disable_web_experiments || this.getWebExperimentsAndEvaluateDisplayLogic();
  }
  getWebExperiments(e2, t2, i2) {
    if (this._config.disable_web_experiments && !i2) return e2([]);
    var r2 = this._instance.get_property("$web_experiments");
    if (r2 && !t2) return e2(r2);
    this._instance._send_request({ url: this._instance.requestRouter.endpointFor("api", "/api/web_experiments/?token=" + this._config.token), method: "GET", callback: (t3) => e2(200 === t3.statusCode && t3.json && t3.json.experiments || []) });
  }
  _showPreviewWebExperiment(e2, t2, i2) {
    var r2 = i2.filter(((t3) => t3.id === e2));
    r2 && r2.length > 0 && (_il._logInfo("Previewing web experiment [" + r2[0].name + "] with variant [" + t2 + "]"), this._applyTransforms(r2[0].name, t2, r2[0].variants[t2].transforms));
  }
  static _matchesTestVariant(e2) {
    return !st(e2.conditions) && _il._matchUrlConditions(e2) && _il._matchUTMConditions(e2);
  }
  static _matchUrlConditions(e2) {
    var t2;
    if (st(e2.conditions) || st(null == (t2 = e2.conditions) ? void 0 : t2.url)) return true;
    var i2, r2, s2, n2 = _il.getWindowLocation();
    return !!n2 && (null == (i2 = e2.conditions) || !i2.url || tl[null !== (r2 = null == (s2 = e2.conditions) ? void 0 : s2.urlMatchType) && void 0 !== r2 ? r2 : "icontains"](e2.conditions.url, n2));
  }
  static getWindowLocation() {
    return null == fe ? void 0 : fe.location;
  }
  static _matchUTMConditions(e2) {
    var t2;
    if (st(e2.conditions) || st(null == (t2 = e2.conditions) ? void 0 : t2.utm)) return true;
    var i2 = tn();
    if (i2.utm_source) {
      var r2, s2, n2, o2, a2, l2, u2, c2, d2 = null == (r2 = e2.conditions) || null == (r2 = r2.utm) || !r2.utm_campaign || (null == (s2 = e2.conditions) || null == (s2 = s2.utm) ? void 0 : s2.utm_campaign) == i2.utm_campaign, _2 = null == (n2 = e2.conditions) || null == (n2 = n2.utm) || !n2.utm_source || (null == (o2 = e2.conditions) || null == (o2 = o2.utm) ? void 0 : o2.utm_source) == i2.utm_source, h2 = null == (a2 = e2.conditions) || null == (a2 = a2.utm) || !a2.utm_medium || (null == (l2 = e2.conditions) || null == (l2 = l2.utm) ? void 0 : l2.utm_medium) == i2.utm_medium, p2 = null == (u2 = e2.conditions) || null == (u2 = u2.utm) || !u2.utm_term || (null == (c2 = e2.conditions) || null == (c2 = c2.utm) ? void 0 : c2.utm_term) == i2.utm_term;
      return d2 && h2 && p2 && _2;
    }
    return false;
  }
  static _logInfo(e2) {
    for (var t2 = arguments.length, i2 = new Array(t2 > 1 ? t2 - 1 : 0), r2 = 1; t2 > r2; r2++) i2[r2 - 1] = arguments[r2];
    fr.info("[WebExperiments] " + e2, i2);
  }
  _applyTransforms(e2, t2, i2) {
    this._is_bot() ? _il._logInfo(el) : "control" !== t2 ? i2.forEach(((i3) => {
      if (i3.selector) {
        var r2;
        _il._logInfo("applying transform of variant " + t2 + " for experiment " + e2 + " ", i3);
        var s2 = null == (r2 = document) ? void 0 : r2.querySelectorAll(i3.selector);
        null == s2 || s2.forEach(((e3) => {
          var t3 = e3;
          i3.html && (t3.innerHTML = i3.html), i3.css && t3.setAttribute("style", i3.css);
        }));
      }
    })) : _il._logInfo("Control variants leave the page unmodified.");
  }
  _is_bot() {
    return ye && this._instance ? Do(ye, this._config.custom_blocked_useragents) : void 0;
  }
};
var rl = mr("[Conversations]");
var sl = "Conversations not available yet.";
var nl = "console";
var ol = { featureFlags: class {
  constructor(e2) {
    this._override_warning = false, this._hasLoadedFlags = false, this._requestInFlight = false, this._reloadingDisabled = false, this._additionalReloadRequested = false, this._flagsLoadedFromRemote = false, this._hasLoggedDeprecationWarning = false, this._staleCacheRefreshTriggered = false, this._instance = e2, this.featureFlagEventHandlers = [];
  }
  get _config() {
    return this._instance.config;
  }
  get _persistence() {
    return this._instance.persistence;
  }
  _prop(e2) {
    return this._instance.get_property(e2);
  }
  _isCacheStale() {
    var e2, t2;
    return null !== (e2 = null == (t2 = this._persistence) ? void 0 : t2._isFeatureFlagCacheStale(this._config.feature_flag_cache_ttl_ms)) && void 0 !== e2 && e2;
  }
  _checkAndTriggerStaleRefresh() {
    return !!this._isCacheStale() && (this._staleCacheRefreshTriggered || this._requestInFlight || (this._staleCacheRefreshTriggered = true, Qa.warn("Feature flag cache is stale, triggering refresh..."), this.reloadFeatureFlags()), true);
  }
  _getValidEvaluationEnvironments() {
    var e2, t2 = null !== (e2 = this._config.evaluation_contexts) && void 0 !== e2 ? e2 : this._config.evaluation_environments;
    return !this._config.evaluation_environments || this._config.evaluation_contexts || this._hasLoggedDeprecationWarning || (Qa.warn("evaluation_environments is deprecated. Use evaluation_contexts instead. evaluation_environments will be removed in a future version."), this._hasLoggedDeprecationWarning = true), null != t2 && t2.length ? t2.filter(((e3) => {
      var t3 = e3 && "string" == typeof e3 && e3.trim().length > 0;
      return t3 || Qa.error("Invalid evaluation context found:", e3, "Expected non-empty string"), t3;
    })) : [];
  }
  _shouldIncludeEvaluationEnvironments() {
    return this._getValidEvaluationEnvironments().length > 0;
  }
  _getValidFlagKeys() {
    var e2 = this._config.flag_keys;
    if (!et(e2)) {
      if (Ye(e2)) return e2.filter(((e3) => {
        var t2 = e3 && "string" == typeof e3 && e3.trim().length > 0;
        return t2 || Qa.error("Invalid flag key found:", e3, "Expected non-empty string"), t2;
      }));
      Qa.error("Invalid flag_keys found:", e2, "Expected array of non-empty strings");
    }
  }
  initialize() {
    var e2, t2, { config: i2 } = this._instance, r2 = null !== (e2 = null == (t2 = i2.bootstrap) ? void 0 : t2.featureFlags) && void 0 !== e2 ? e2 : {};
    if (Object.keys(r2).length) {
      var s2, n2, o2 = null !== (s2 = null == (n2 = i2.bootstrap) ? void 0 : n2.featureFlagPayloads) && void 0 !== s2 ? s2 : {}, a2 = Object.keys(r2).filter(((e3) => !!r2[e3])).reduce(((e3, t3) => (e3[t3] = r2[t3] || false, e3)), {}), l2 = Object.keys(o2).filter(((e3) => a2[e3])).reduce(((e3, t3) => (o2[t3] && (e3[t3] = o2[t3]), e3)), {});
      this.receivedFeatureFlags({ featureFlags: a2, featureFlagPayloads: l2 });
    }
  }
  updateFlags(e2, t2, r2) {
    var s2, n2, o2 = null != r2 && r2.merge && null !== (s2 = this._prop(T)) && void 0 !== s2 ? s2 : {}, a2 = null != r2 && r2.merge && null !== (n2 = this._prop(L)) && void 0 !== n2 ? n2 : {}, l2 = i({}, o2, e2), u2 = i({}, a2, t2), c2 = {};
    for (var [d2, _2] of Object.entries(l2)) c2[d2] = { key: d2, enabled: Ce(_2), variant: Fe(_2), reason: void 0, metadata: et(null == u2 ? void 0 : u2[d2]) ? void 0 : { id: 0, version: void 0, description: void 0, payload: u2[d2] } };
    this.receivedFeatureFlags({ flags: c2 });
  }
  get hasLoadedFlags() {
    return this._hasLoadedFlags;
  }
  getFlags() {
    return Object.keys(this.getFlagVariants());
  }
  getFlagsWithDetails() {
    var e2 = this._prop(R), t2 = this._prop(M), r2 = this._prop(O);
    if (!r2 && !t2) return e2 || {};
    var s2 = wr({}, e2 || {}), n2 = [.../* @__PURE__ */ new Set([...Object.keys(r2 || {}), ...Object.keys(t2 || {})])];
    for (var o2 of n2) {
      var a2, l2, u2 = s2[o2], c2 = null == t2 ? void 0 : t2[o2], d2 = et(c2) ? null !== (a2 = null == u2 ? void 0 : u2.enabled) && void 0 !== a2 && a2 : !!c2, _2 = et(c2) ? u2.variant : "string" == typeof c2 ? c2 : void 0, h2 = null == r2 ? void 0 : r2[o2], p2 = i({}, u2, { enabled: d2, variant: d2 ? null != _2 ? _2 : null == u2 ? void 0 : u2.variant : void 0 });
      d2 !== (null == u2 ? void 0 : u2.enabled) && (p2.original_enabled = null == u2 ? void 0 : u2.enabled), _2 !== (null == u2 ? void 0 : u2.variant) && (p2.original_variant = null == u2 ? void 0 : u2.variant), h2 && (p2.metadata = i({}, null == u2 ? void 0 : u2.metadata, { payload: h2, original_payload: null == u2 || null == (l2 = u2.metadata) ? void 0 : l2.payload })), s2[o2] = p2;
    }
    return this._override_warning || (Qa.warn(" Overriding feature flag details!", { flagDetails: e2, overriddenPayloads: r2, finalDetails: s2 }), this._override_warning = true), s2;
  }
  getAllFeatureFlags() {
    var e2 = this.getFlagVariants(), t2 = this.getFlagPayloads();
    return Object.keys(e2).map(((i2) => {
      var r2 = e2[i2];
      return { key: i2, enabled: Ce(r2), variant: Fe(r2), payload: Te(t2[i2]) };
    }));
  }
  getFlagVariants() {
    var e2 = this._prop(T), t2 = this._prop(M);
    if (!t2) return e2 || {};
    for (var i2 = wr({}, e2), r2 = Object.keys(t2), s2 = 0; r2.length > s2; s2++) i2[r2[s2]] = t2[r2[s2]];
    return this._override_warning || (Qa.warn(" Overriding feature flags!", { enabledFlags: e2, overriddenFlags: t2, finalFlags: i2 }), this._override_warning = true), i2;
  }
  getFlagPayloads() {
    var e2 = this._prop(L), t2 = this._prop(O);
    if (!t2) return e2 || {};
    for (var i2 = wr({}, e2 || {}), r2 = Object.keys(t2), s2 = 0; r2.length > s2; s2++) i2[r2[s2]] = t2[r2[s2]];
    return this._override_warning || (Qa.warn(" Overriding feature flag payloads!", { flagPayloads: e2, overriddenPayloads: t2, finalPayloads: i2 }), this._override_warning = true), i2;
  }
  reloadFeatureFlags() {
    this._reloadingDisabled || this._config.advanced_disable_feature_flags || this._reloadDebouncer || (this._instance._internalEventEmitter.emit("featureFlagsReloading", true), this._reloadDebouncer = setTimeout((() => {
      this._callFlagsEndpoint();
    }), 5));
  }
  _clearDebouncer() {
    clearTimeout(this._reloadDebouncer), this._reloadDebouncer = void 0;
  }
  ensureFlagsLoaded() {
    this._hasLoadedFlags || this._requestInFlight || this._reloadDebouncer || this.reloadFeatureFlags();
  }
  setAnonymousDistinctId(e2) {
    this.$anon_distinct_id = e2;
  }
  setReloadingPaused(e2) {
    this._reloadingDisabled = e2;
  }
  _callFlagsEndpoint(e2) {
    var t2;
    if (this._clearDebouncer(), !this._instance._shouldDisableFlags()) if (this._requestInFlight) this._additionalReloadRequested = true;
    else {
      var r2 = this._config.token, s2 = this._prop(a), n2 = { token: r2, distinct_id: this._instance.get_distinct_id(), groups: this._instance.getGroups(), $anon_distinct_id: this.$anon_distinct_id, person_properties: i({}, (null == (t2 = this._persistence) ? void 0 : t2.get_initial_props()) || {}, this._prop(D) || {}), group_properties: this._prop(N), timezone: cn() };
      rt(s2) || et(s2) || (n2.$device_id = s2), (null != e2 && e2.disableFlags || this._config.advanced_disable_feature_flags) && (n2.disable_flags = true), this._shouldIncludeEvaluationEnvironments() && (n2.evaluation_contexts = this._getValidEvaluationEnvironments());
      var o2 = this._getValidFlagKeys();
      et(o2) || (n2.flag_keys = o2);
      var l2 = !!this._config.advanced_only_evaluate_survey_feature_flags, u2 = this._instance.requestRouter.endpointFor("flags", "/flags/?v=2" + (this._config.advanced_only_evaluate_survey_feature_flags ? "&only_evaluate_survey_feature_flags=true" : ""));
      this._requestInFlight = true, this._instance._send_request({ method: "POST", url: u2, data: n2, compression: this._config.disable_compression ? void 0 : On.Base64, timeout: this._config.feature_flag_request_timeout_ms, callback: (e3) => {
        var t3, i2, r3, s3 = true;
        if (200 === e3.statusCode && (this._additionalReloadRequested || (this.$anon_distinct_id = void 0), s3 = false), this._requestInFlight = false, !n2.disable_flags || this._additionalReloadRequested) {
          this._flagsLoadedFromRemote = !s3;
          var o3 = [];
          e3.error ? e3.error instanceof Error ? o3.push("AbortError" === e3.error.name ? "timeout" : "connection_error") : o3.push("unknown_error") : 200 !== e3.statusCode && o3.push("api_error_" + e3.statusCode), null != (t3 = e3.json) && t3.errorsWhileComputingFlags && o3.push("errors_while_computing_flags");
          var a2, u3 = !(null == (i2 = e3.json) || null == (i2 = i2.quotaLimited) || !i2.includes("feature_flags"));
          if (u3 && o3.push("quota_limited"), null == (r3 = this._persistence) || r3.register({ [V]: o3 }), u3) Qa.warn("You have hit your feature flags quota limit, and will not be able to load feature flags until the quota is reset.  Please visit https://posthog.com/docs/billing/limits-alerts to learn more.");
          else n2.disable_flags || this.receivedFeatureFlags(null !== (a2 = e3.json) && void 0 !== a2 ? a2 : {}, s3, { partialResponse: l2 }), this._additionalReloadRequested && (this._additionalReloadRequested = false, this._callFlagsEndpoint());
        }
      } });
    }
  }
  getFeatureFlag(e2, t2) {
    var i2;
    if (void 0 === t2 && (t2 = {}), !t2.fresh || this._flagsLoadedFromRemote) if (this._hasLoadedFlags || this.getFlags() && this.getFlags().length > 0) {
      if (!this._checkAndTriggerStaleRefresh()) {
        var r2 = this.getFeatureFlagResult(e2, t2);
        return null !== (i2 = null == r2 ? void 0 : r2.variant) && void 0 !== i2 ? i2 : null == r2 ? void 0 : r2.enabled;
      }
    } else Qa.warn('getFeatureFlag for key "' + e2 + Ya);
  }
  getFeatureFlagDetails(e2) {
    return this.getFlagsWithDetails()[e2];
  }
  getFeatureFlagPayload(e2) {
    var t2 = this.getFeatureFlagResult(e2, { send_event: false });
    return null == t2 ? void 0 : t2.payload;
  }
  getFeatureFlagResult(e2, t2) {
    if (void 0 === t2 && (t2 = {}), !t2.fresh || this._flagsLoadedFromRemote) if (this._hasLoadedFlags || this.getFlags() && this.getFlags().length > 0) {
      if (!this._checkAndTriggerStaleRefresh()) {
        var i2 = this.getFlagVariants(), r2 = e2 in i2, s2 = i2[e2], n2 = this.getFlagPayloads()[e2], o2 = String(s2), a2 = this._prop(A) || void 0, l2 = this._prop(W) || void 0, u2 = this._prop(z) || {};
        if (this._config.advanced_feature_flags_dedup_per_session) {
          var c2, d2 = this._instance.get_session_id(), _2 = this._prop(j);
          d2 && d2 !== _2 && (u2 = {}, null == (c2 = this._persistence) || c2.register({ [z]: u2, [j]: d2 }));
        }
        if ((t2.send_event || !("send_event" in t2)) && (!(e2 in u2) || !u2[e2].includes(o2))) {
          var h2, p2, g2, v2, f2, m2, y2, b2, w2, S2;
          Ye(u2[e2]) ? u2[e2].push(o2) : u2[e2] = [o2], null == (h2 = this._persistence) || h2.register({ [z]: u2 });
          var E2 = this.getFeatureFlagDetails(e2), x2 = [...null !== (p2 = this._prop(V)) && void 0 !== p2 ? p2 : []];
          et(s2) && x2.push("flag_missing");
          var P2 = { $feature_flag: e2, $feature_flag_response: s2, $feature_flag_payload: n2 || null, $feature_flag_request_id: a2, $feature_flag_evaluated_at: l2, $feature_flag_bootstrapped_response: (null == (g2 = this._config.bootstrap) || null == (g2 = g2.featureFlags) ? void 0 : g2[e2]) || null, $feature_flag_bootstrapped_payload: (null == (v2 = this._config.bootstrap) || null == (v2 = v2.featureFlagPayloads) ? void 0 : v2[e2]) || null, $used_bootstrap_value: !this._flagsLoadedFromRemote };
          et(null == E2 || null == (f2 = E2.metadata) ? void 0 : f2.version) || (P2.$feature_flag_version = E2.metadata.version);
          var k2, I2 = null !== (m2 = null == E2 || null == (y2 = E2.reason) ? void 0 : y2.description) && void 0 !== m2 ? m2 : null == E2 || null == (b2 = E2.reason) ? void 0 : b2.code;
          I2 && (P2.$feature_flag_reason = I2), null != E2 && null != (w2 = E2.metadata) && w2.id && (P2.$feature_flag_id = E2.metadata.id), et(null == E2 ? void 0 : E2.original_variant) && et(null == E2 ? void 0 : E2.original_enabled) || (P2.$feature_flag_original_response = et(E2.original_variant) ? E2.original_enabled : E2.original_variant), null != E2 && null != (S2 = E2.metadata) && S2.original_payload && (P2.$feature_flag_original_payload = null == E2 || null == (k2 = E2.metadata) ? void 0 : k2.original_payload), x2.length && (P2.$feature_flag_error = x2.join(",")), this._instance.capture("$feature_flag_called", P2);
        }
        if (r2) return { key: e2, enabled: !!s2, variant: "string" == typeof s2 ? s2 : void 0, payload: Te(n2) };
      }
    } else Qa.warn('getFeatureFlagResult for key "' + e2 + Ya);
  }
  getRemoteConfigPayload(e2, t2) {
    var i2 = this._config.token, r2 = { distinct_id: this._instance.get_distinct_id(), token: i2 };
    this._shouldIncludeEvaluationEnvironments() && (r2.evaluation_contexts = this._getValidEvaluationEnvironments());
    var s2 = this._getValidFlagKeys();
    et(s2) || (r2.flag_keys = s2), this._instance._send_request({ method: "POST", url: this._instance.requestRouter.endpointFor("flags", "/flags/?v=2"), data: r2, compression: this._config.disable_compression ? void 0 : On.Base64, timeout: this._config.feature_flag_request_timeout_ms, callback(i3) {
      var r3, s3 = null == (r3 = i3.json) ? void 0 : r3.featureFlagPayloads;
      t2((null == s3 ? void 0 : s3[e2]) || void 0);
    } });
  }
  isFeatureEnabled(e2, t2) {
    if (void 0 === t2 && (t2 = {}), !t2.fresh || this._flagsLoadedFromRemote) {
      if (this._hasLoadedFlags || this.getFlags() && this.getFlags().length > 0) {
        var i2 = this.getFeatureFlag(e2, t2);
        return et(i2) ? void 0 : !!i2;
      }
      Qa.warn('isFeatureEnabled for key "' + e2 + Ya);
    }
  }
  addFeatureFlagsHandler(e2) {
    this.featureFlagEventHandlers.push(e2);
  }
  removeFeatureFlagsHandler(e2) {
    this.featureFlagEventHandlers = this.featureFlagEventHandlers.filter(((t2) => t2 !== e2));
  }
  receivedFeatureFlags(e2, t2, r2) {
    if (this._persistence) {
      this._hasLoadedFlags = true;
      var s2 = this.getFlagVariants(), n2 = this.getFlagPayloads(), o2 = this.getFlagsWithDetails();
      !(function(e3, t3, r3, s3, n3, o3) {
        void 0 === r3 && (r3 = {}), void 0 === s3 && (s3 = {}), void 0 === n3 && (n3 = {});
        var a2 = ((e4) => {
          var t4 = e4.flags;
          return t4 ? (e4.featureFlags = Object.fromEntries(Object.keys(t4).map(((e5) => {
            var i2;
            return [e5, null !== (i2 = t4[e5].variant) && void 0 !== i2 ? i2 : t4[e5].enabled];
          }))), e4.featureFlagPayloads = Object.fromEntries(Object.keys(t4).filter(((e5) => t4[e5].enabled)).filter(((e5) => {
            var i2;
            return null == (i2 = t4[e5].metadata) ? void 0 : i2.payload;
          })).map(((e5) => {
            var i2;
            return [e5, null == (i2 = t4[e5].metadata) ? void 0 : i2.payload];
          })))) : e4.featureFlags && Qa.warn("Using an older version of the feature flags endpoint. Please upgrade your PostHog server to the latest version"), e4;
        })(e3), l2 = a2.flags, u2 = a2.featureFlags, c2 = a2.featureFlagPayloads;
        if (u2) {
          var d2 = e3.requestId, _2 = e3.evaluatedAt;
          if (Ye(u2)) {
            Qa.warn("v1 of the feature flags endpoint is deprecated. Please use the latest version.");
            var h2 = {};
            if (u2) for (var p2 = 0; u2.length > p2; p2++) h2[u2[p2]] = true;
            t3 && t3.register({ [C]: u2, [T]: h2 });
          } else {
            var g2 = u2, v2 = c2, f2 = l2;
            if (null != o3 && o3.partialResponse) g2 = i({}, r3, g2), v2 = i({}, s3, v2), f2 = i({}, n3, f2);
            else if (e3.errorsWhileComputingFlags) if (l2) {
              var m2 = new Set(Object.keys(l2).filter(((e4) => {
                var t4;
                return !(null != (t4 = l2[e4]) && t4.failed);
              })));
              g2 = i({}, r3, Object.fromEntries(Object.entries(g2).filter(((e4) => {
                var [t4] = e4;
                return m2.has(t4);
              })))), v2 = i({}, s3, Object.fromEntries(Object.entries(v2 || {}).filter(((e4) => {
                var [t4] = e4;
                return m2.has(t4);
              })))), f2 = i({}, n3, Object.fromEntries(Object.entries(f2 || {}).filter(((e4) => {
                var [t4] = e4;
                return m2.has(t4);
              }))));
            } else g2 = i({}, r3, g2), v2 = i({}, s3, v2), f2 = i({}, n3, f2);
            t3 && t3.register(i({ [C]: Object.keys(Xa(g2)), [T]: g2 || {}, [L]: v2 || {}, [R]: f2 || {} }, d2 ? { [A]: d2 } : {}, _2 ? { [W]: _2 } : {}));
          }
        }
      })(e2, this._persistence, s2, n2, o2, r2), t2 || (this._staleCacheRefreshTriggered = false), this._fireFeatureFlagsCallbacks(t2);
    }
  }
  override(e2, t2) {
    void 0 === t2 && (t2 = false), Qa.warn("override is deprecated. Please use overrideFeatureFlags instead."), this.overrideFeatureFlags({ flags: e2, suppressWarning: t2 });
  }
  overrideFeatureFlags(e2) {
    if (!this._instance.__loaded || !this._persistence) return Qa.uninitializedWarning("posthog.featureFlags.overrideFeatureFlags");
    if (false === e2) return this._persistence.unregister(M), this._persistence.unregister(O), this._fireFeatureFlagsCallbacks(), Ka.info("All overrides cleared");
    if (Ye(e2)) {
      var t2 = Ja(e2);
      return this._persistence.register({ [M]: t2 }), this._fireFeatureFlagsCallbacks(), Ka.info("Flag overrides set", { flags: e2 });
    }
    if (e2 && "object" == typeof e2 && ("flags" in e2 || "payloads" in e2)) {
      var i2, r2 = e2;
      if (this._override_warning = Boolean(null !== (i2 = r2.suppressWarning) && void 0 !== i2 && i2), "flags" in r2) {
        if (false === r2.flags) this._persistence.unregister(M), Ka.info("Flag overrides cleared");
        else if (r2.flags) {
          if (Ye(r2.flags)) {
            var s2 = Ja(r2.flags);
            this._persistence.register({ [M]: s2 });
          } else this._persistence.register({ [M]: r2.flags });
          Ka.info("Flag overrides set", { flags: r2.flags });
        }
      }
      return "payloads" in r2 && (false === r2.payloads ? (this._persistence.unregister(O), Ka.info("Payload overrides cleared")) : r2.payloads && (this._persistence.register({ [O]: r2.payloads }), Ka.info("Payload overrides set", { payloads: r2.payloads }))), void this._fireFeatureFlagsCallbacks();
    }
    if (e2 && "object" == typeof e2) return this._persistence.register({ [M]: e2 }), this._fireFeatureFlagsCallbacks(), Ka.info("Flag overrides set", { flags: e2 });
    Qa.warn("Invalid overrideOptions provided to overrideFeatureFlags", { overrideOptions: e2 });
  }
  onFeatureFlags(e2) {
    if (this.addFeatureFlagsHandler(e2), this._hasLoadedFlags) {
      var { flags: t2, flagVariants: i2 } = this._prepareFeatureFlagsForCallbacks();
      e2(t2, i2);
    }
    return () => this.removeFeatureFlagsHandler(e2);
  }
  updateEarlyAccessFeatureEnrollment(e2, t2, r2) {
    var s2, n2 = (this._prop(F) || []).find(((t3) => t3.flagKey === e2)), o2 = { ["$feature_enrollment/" + e2]: t2 }, a2 = { $feature_flag: e2, $feature_enrollment: t2, $set: o2 };
    n2 && (a2.$early_access_feature_name = n2.name), r2 && (a2.$feature_enrollment_stage = r2), this._instance.capture("$feature_enrollment_update", a2), this.setPersonPropertiesForFlags(o2, false);
    var l2 = i({}, this.getFlagVariants(), { [e2]: t2 });
    null == (s2 = this._persistence) || s2.register({ [C]: Object.keys(Xa(l2)), [T]: l2 }), this._fireFeatureFlagsCallbacks();
  }
  getEarlyAccessFeatures(e2, t2, i2) {
    void 0 === t2 && (t2 = false);
    var r2 = this._prop(F), s2 = i2 ? "&" + i2.map(((e3) => "stage=" + e3)).join("&") : "";
    if (r2 && !t2) return e2(r2);
    this._instance._send_request({ url: this._instance.requestRouter.endpointFor("api", "/api/early_access_features/?token=" + this._config.token + s2), method: "GET", callback: (t3) => {
      var i3, r3;
      if (t3.json) {
        var s3 = t3.json.earlyAccessFeatures;
        return null == (i3 = this._persistence) || i3.unregister(F), null == (r3 = this._persistence) || r3.register({ [F]: s3 }), e2(s3);
      }
    } });
  }
  _prepareFeatureFlagsForCallbacks() {
    var e2 = this.getFlags(), t2 = this.getFlagVariants();
    return { flags: e2.filter(((e3) => t2[e3])), flagVariants: Object.keys(t2).filter(((e3) => t2[e3])).reduce(((e3, i2) => (e3[i2] = t2[i2], e3)), {}) };
  }
  _fireFeatureFlagsCallbacks(e2) {
    var { flags: t2, flagVariants: i2 } = this._prepareFeatureFlagsForCallbacks();
    this.featureFlagEventHandlers.forEach(((r2) => r2(t2, i2, { errorsLoading: e2 })));
  }
  setPersonPropertiesForFlags(e2, t2) {
    void 0 === t2 && (t2 = true);
    var r2 = this._prop(D) || {}, s2 = (null == e2 ? void 0 : e2.$set) || (null != e2 && e2.$set_once ? {} : e2), n2 = null == e2 ? void 0 : e2.$set_once, o2 = {};
    if (n2) for (var a2 in n2) ({}).hasOwnProperty.call(n2, a2) && (a2 in r2 || (o2[a2] = n2[a2]));
    this._instance.register({ [D]: i({}, r2, o2, s2) }), t2 && this._instance.reloadFeatureFlags();
  }
  unsetPersonPropertiesForFlags(e2, t2) {
    void 0 === t2 && (t2 = true);
    var r2 = i({}, this._prop(D) || {});
    e2.forEach(((e3) => {
      delete r2[e3];
    })), this._instance.register({ [D]: r2 }), t2 && this._instance.reloadFeatureFlags();
  }
  resetPersonPropertiesForFlags(e2) {
    void 0 === e2 && (e2 = true), this._instance.unregister(D), e2 && this._instance.reloadFeatureFlags();
  }
  setGroupPropertiesForFlags(e2, t2) {
    void 0 === t2 && (t2 = true);
    var r2 = this._prop(N) || {};
    0 !== Object.keys(r2).length && Object.keys(r2).forEach(((t3) => {
      r2[t3] = i({}, r2[t3], e2[t3]), delete e2[t3];
    })), this._instance.register({ [N]: i({}, r2, e2) }), t2 && this._instance.reloadFeatureFlags();
  }
  resetGroupPropertiesForFlags(e2) {
    if (e2) {
      var t2 = this._prop(N) || {};
      this._instance.register({ [N]: i({}, t2, { [e2]: {} }) });
    } else this._instance.unregister(N);
  }
  reset() {
    this._hasLoadedFlags = false, this._requestInFlight = false, this._reloadingDisabled = false, this._additionalReloadRequested = false, this._flagsLoadedFromRemote = false, this.$anon_distinct_id = void 0, this._clearDebouncer(), this._override_warning = false;
  }
} };
var al = { sessionRecording: class {
  get _config() {
    return this._instance.config;
  }
  get _persistence() {
    return this._instance.persistence;
  }
  get started() {
    var e2;
    return !(null == (e2 = this._lazyLoadedSessionRecording) || !e2.isStarted);
  }
  get status() {
    var e2, t2;
    return this._recordingStatus === Ta || this._recordingStatus === Ca ? this._recordingStatus : null !== (e2 = null == (t2 = this._lazyLoadedSessionRecording) ? void 0 : t2.status) && void 0 !== e2 ? e2 : this._recordingStatus;
  }
  constructor(e2) {
    if (this._forceAllowLocalhostNetworkCapture = false, this._recordingStatus = ka, this._persistFlagsOnSessionListener = void 0, this._instance = e2, !this._instance.sessionManager) throw Ra.error("started without valid sessionManager"), new Error(Fa + " started without valid sessionManager. This is a bug.");
    if (this._config.cookieless_mode === ae) throw new Error(Fa + ' cannot be used with cookieless_mode="always"');
  }
  initialize() {
    this.startIfEnabledOrStop();
  }
  get _isRecordingEnabled() {
    var e2, t2 = !(null == (e2 = this._instance.get_property(b)) || !e2.enabled), i2 = !this._config.disable_session_recording, r2 = this._config.disable_session_recording || this._instance.consent.isOptedOut();
    return fe && t2 && i2 && !r2;
  }
  startIfEnabledOrStop(e2) {
    var t2;
    if (!this._isRecordingEnabled || null == (t2 = this._lazyLoadedSessionRecording) || !t2.isStarted) {
      var i2 = !et(Object.assign) && !et(Array.from);
      this._isRecordingEnabled && i2 ? (this._lazyLoadAndStart(e2), Ra.info("starting")) : (this._recordingStatus = ka, this.stopRecording());
    }
  }
  _lazyLoadAndStart(e2) {
    var t2, i2, r2;
    this._isRecordingEnabled && (this._recordingStatus !== Ta && this._recordingStatus !== Ca && (this._recordingStatus = Ia), null != Ie && null != (t2 = Ie.__PosthogExtensions__) && null != (t2 = t2.rrweb) && t2.record && null != (i2 = Ie.__PosthogExtensions__) && i2.initSessionRecording ? this._onScriptLoaded(e2) : null == (r2 = Ie.__PosthogExtensions__) || null == r2.loadExternalDependency || r2.loadExternalDependency(this._instance, this._scriptName, ((t3) => {
      if (t3) return Ra.error("could not load recorder", t3);
      this._onScriptLoaded(e2);
    })));
  }
  stopRecording() {
    var e2, t2;
    null == (e2 = this._persistFlagsOnSessionListener) || e2.call(this), this._persistFlagsOnSessionListener = void 0, null == (t2 = this._lazyLoadedSessionRecording) || t2.stop();
  }
  _discardRecording() {
    var e2, t2;
    null == (e2 = this._persistFlagsOnSessionListener) || e2.call(this), this._persistFlagsOnSessionListener = void 0, null == (t2 = this._lazyLoadedSessionRecording) || t2.discard();
  }
  _resetSampling() {
    var e2, t2;
    null == (e2 = this._persistence) || e2.unregister(I), null == (t2 = this._persistence) || t2.unregister(w);
  }
  _validateSampleRate(e2, t2) {
    if (st(e2)) return null;
    var i2, r2 = nt(e2) ? e2 : parseFloat(e2);
    return "number" != typeof (i2 = r2) || !Number.isFinite(i2) || 0 > i2 || i2 > 1 ? (Ra.warn(t2 + " must be between 0 and 1. Ignoring invalid value:", e2), null) : r2;
  }
  _persistRemoteConfig(e2) {
    if (this._persistence) {
      var t2, r2, s2 = this._persistence, n2 = () => {
        var t3, r3 = false === e2.sessionRecording ? void 0 : e2.sessionRecording, n3 = this._validateSampleRate(null == (t3 = this._config.session_recording) ? void 0 : t3.sampleRate, "session_recording.sampleRate"), o2 = this._validateSampleRate(null == r3 ? void 0 : r3.sampleRate, "remote config sampleRate"), a2 = null != n3 ? n3 : o2;
        st(a2) && this._resetSampling();
        var l2 = null == r3 ? void 0 : r3.minimumDurationMilliseconds;
        s2.register({ [b]: i({ cache_timestamp: Date.now(), enabled: !!r3 }, r3, { networkPayloadCapture: i({ capturePerformance: e2.capturePerformance }, null == r3 ? void 0 : r3.networkPayloadCapture), canvasRecording: { enabled: null == r3 ? void 0 : r3.recordCanvas, fps: null == r3 ? void 0 : r3.canvasFps, quality: null == r3 ? void 0 : r3.canvasQuality }, sampleRate: a2, minimumDurationMilliseconds: et(l2) ? null : l2, endpoint: null == r3 ? void 0 : r3.endpoint, triggerMatchType: null == r3 ? void 0 : r3.triggerMatchType, masking: null == r3 ? void 0 : r3.masking, urlTriggers: null == r3 ? void 0 : r3.urlTriggers, version: null == r3 ? void 0 : r3.version, triggerGroups: null == r3 ? void 0 : r3.triggerGroups }) });
      };
      n2(), null == (t2 = this._persistFlagsOnSessionListener) || t2.call(this), this._persistFlagsOnSessionListener = null == (r2 = this._instance.sessionManager) ? void 0 : r2.onSessionId(n2);
    }
  }
  onRemoteConfig(e2) {
    return "sessionRecording" in e2 ? false === e2.sessionRecording ? (this._persistRemoteConfig(e2), void this._discardRecording()) : (this._persistRemoteConfig(e2), void this.startIfEnabledOrStop()) : (this._recordingStatus === Ta && (this._recordingStatus = Ca, Ra.warn("config refresh failed, recording will not start until page reload")), void this.startIfEnabledOrStop());
  }
  log(e2, t2) {
    var i2;
    void 0 === t2 && (t2 = "log"), null != (i2 = this._lazyLoadedSessionRecording) && i2.log ? this._lazyLoadedSessionRecording.log(e2, t2) : Ra.warn("log called before recorder was ready");
  }
  get _scriptName() {
    var e2, t2, i2 = null == (e2 = this._instance) || null == (e2 = e2.persistence) ? void 0 : e2.get_property(b);
    return (null == i2 || null == (t2 = i2.scriptConfig) ? void 0 : t2.script) || "lazy-recorder";
  }
  _isRemoteConfigFresh() {
    var e2, t2, i2 = this._instance.get_property(b);
    if (!i2) return false;
    try {
      t2 = "object" == typeof i2 ? i2 : JSON.parse(i2);
    } catch (e3) {
      return Ra.warn("persisted remote config for session recording is invalid and will be ignored", e3), false;
    }
    var r2 = null !== (e2 = t2.cache_timestamp) && void 0 !== e2 ? e2 : Date.now();
    return 36e5 >= Date.now() - r2;
  }
  _onScriptLoaded(e2) {
    var t2, i2;
    if (null == (t2 = Ie.__PosthogExtensions__) || !t2.initSessionRecording) return Ra.warn("Called on script loaded before session recording is available. This can be caused by adblockers."), void this._instance.register_for_session({ [se]: true });
    if (this._lazyLoadedSessionRecording || (this._lazyLoadedSessionRecording = null == (i2 = Ie.__PosthogExtensions__) ? void 0 : i2.initSessionRecording(this._instance), this._lazyLoadedSessionRecording._forceAllowLocalhostNetworkCapture = this._forceAllowLocalhostNetworkCapture), !this._isRemoteConfigFresh()) {
      if (this._recordingStatus === Ca || this._recordingStatus === Ta) return;
      return this._recordingStatus = Ta, Ra.info("persisted remote config is stale, requesting fresh config before starting"), void new An(this._instance).load();
    }
    this._recordingStatus = Ia, this._lazyLoadedSessionRecording.start(e2);
  }
  onRRwebEmit(e2) {
    var t2;
    null == (t2 = this._lazyLoadedSessionRecording) || null == t2.onRRwebEmit || t2.onRRwebEmit(e2);
  }
  overrideLinkedFlag() {
    var e2, t2;
    this._lazyLoadedSessionRecording || null == (t2 = this._persistence) || t2.register({ [E]: true }), null == (e2 = this._lazyLoadedSessionRecording) || e2.overrideLinkedFlag();
  }
  overrideSampling() {
    var e2, t2;
    this._lazyLoadedSessionRecording || null == (t2 = this._persistence) || t2.register({ [S]: true }), null == (e2 = this._lazyLoadedSessionRecording) || e2.overrideSampling();
  }
  overrideTrigger(e2) {
    var t2, i2;
    this._lazyLoadedSessionRecording || null == (i2 = this._persistence) || i2.register({ ["url" === e2 ? x : P]: true }), null == (t2 = this._lazyLoadedSessionRecording) || t2.overrideTrigger(e2);
  }
  get sdkDebugProperties() {
    var e2;
    return (null == (e2 = this._lazyLoadedSessionRecording) ? void 0 : e2.sdkDebugProperties) || { $recording_status: this.status };
  }
  tryAddCustomEvent(e2, t2) {
    var i2;
    return !(null == (i2 = this._lazyLoadedSessionRecording) || !i2.tryAddCustomEvent(e2, t2));
  }
} };
var ll = { autocapture: class {
  constructor(e2) {
    this._initialized = false, this._isDisabledServerSide = null, this._elementsChainAsString = false, this.instance = e2, this.rageclicks = new va(e2.config.rageclick), this._elementSelectors = null;
  }
  initialize() {
    this.startIfEnabled();
  }
  get _config() {
    var e2, t2, i2 = Xe(this.instance.config.autocapture) ? this.instance.config.autocapture : {};
    return i2.url_allowlist = null == (e2 = i2.url_allowlist) ? void 0 : e2.map(((e3) => new RegExp(e3))), i2.url_ignorelist = null == (t2 = i2.url_ignorelist) ? void 0 : t2.map(((e3) => new RegExp(e3))), i2;
  }
  _addDomEventHandlers() {
    if (this.isBrowserSupported()) {
      if (fe && be) {
        var e2 = (e3) => {
          e3 = e3 || (null == fe ? void 0 : fe.event);
          try {
            this._captureEvent(e3);
          } catch (e4) {
            ma.error("Failed to capture event", e4);
          }
        };
        if (Tr(be, "submit", e2, { capture: true }), Tr(be, "change", e2, { capture: true }), Tr(be, "click", e2, { capture: true }), this._config.capture_copied_text) {
          var t2 = (e3) => {
            e3 = e3 || (null == fe ? void 0 : fe.event);
            try {
              this._captureEvent(e3, fa);
            } catch (e4) {
              ma.error("Failed to capture copy/cut event", e4);
            }
          };
          Tr(be, "copy", t2, { capture: true }), Tr(be, "cut", t2, { capture: true });
        }
      }
    } else ma.info("Disabling Automatic Event Collection because this browser is not supported");
  }
  startIfEnabled() {
    this.isEnabled && !this._initialized && (this._addDomEventHandlers(), this._initialized = true);
  }
  onRemoteConfig(e2) {
    e2.elementsChainAsString && (this._elementsChainAsString = e2.elementsChainAsString), this.instance.persistence && this.instance.persistence.register({ [d]: !!e2.autocapture_opt_out }), this._isDisabledServerSide = !!e2.autocapture_opt_out, this.startIfEnabled();
  }
  setElementSelectors(e2) {
    this._elementSelectors = e2;
  }
  getElementSelectors(e2) {
    var t2, i2 = [];
    return null == (t2 = this._elementSelectors) || t2.forEach(((t3) => {
      var r2 = null == be ? void 0 : be.querySelectorAll(t3);
      null == r2 || r2.forEach(((r3) => {
        e2 === r3 && i2.push(t3);
      }));
    })), i2;
  }
  get isEnabled() {
    var e2, t2, i2 = null == (e2 = this.instance.persistence) ? void 0 : e2.props[d];
    if (rt(this._isDisabledServerSide) && !at(i2) && !this.instance._shouldDisableFlags()) return false;
    var r2 = null !== (t2 = this._isDisabledServerSide) && void 0 !== t2 ? t2 : !!i2;
    return !!this.instance.config.autocapture && !r2;
  }
  _captureEvent(e2, t2) {
    if (void 0 === t2 && (t2 = "$autocapture"), this.isEnabled) {
      var i2, r2 = as(e2);
      es(r2) && (r2 = r2.parentNode || null), "$autocapture" === t2 && "click" === e2.type && e2 instanceof MouseEvent && this.instance.config.rageclick && null != (i2 = this.rageclicks) && i2.isRageClick(e2.clientX, e2.clientY, e2.timeStamp || (/* @__PURE__ */ new Date()).getTime()) && fs(r2, this.instance.config.rageclick) && this._captureEvent(e2, "$rageclick");
      var s2 = t2 === fa;
      if (r2 && (function(e3, t3, i3, r3, s3) {
        var n3, o3, a3, l3, u3, c3;
        if (void 0 === i3 && (i3 = void 0), !fe || ms(e3)) return false;
        if (null != (n3 = i3) && n3.url_allowlist && !rs(i3.url_allowlist)) return false;
        if (null != (o3 = i3) && o3.url_ignorelist && rs(i3.url_ignorelist)) return false;
        if (null != (a3 = i3) && a3.dom_event_allowlist) {
          var d2 = i3.dom_event_allowlist;
          if (d2 && !d2.some(((e4) => t3.type === e4))) return false;
        }
        var { parentIsUsefulElement: _2, targetElementList: h2 } = ys(e3, r3);
        if (!(function(e4, t4) {
          var i4 = null == t4 ? void 0 : t4.element_allowlist;
          if (et(i4)) return true;
          var r4, s4 = function(e5) {
            if (i4.some(((t5) => e5.tagName.toLowerCase() === t5))) return { v: true };
          };
          for (var n4 of e4) if (r4 = s4(n4)) return r4.v;
          return false;
        })(h2, i3)) return false;
        if (!us(h2, null == (l3 = i3) ? void 0 : l3.css_selector_allowlist)) return false;
        if (us(h2, null !== (u3 = null == (c3 = i3) ? void 0 : c3.css_selector_ignorelist) && void 0 !== u3 ? u3 : ds)) return false;
        var p2 = fe.getComputedStyle(e3);
        if (p2 && "pointer" === p2.getPropertyValue("cursor") && "click" === t3.type) return true;
        var g2 = e3.tagName.toLowerCase();
        switch (g2) {
          case "html":
            return false;
          case "form":
            return (s3 || ["submit"]).indexOf(t3.type) >= 0;
          case "input":
          case "select":
          case "textarea":
            return (s3 || ["change", "click"]).indexOf(t3.type) >= 0;
          default:
            return _2 ? (s3 || ["click"]).indexOf(t3.type) >= 0 : (s3 || ["click"]).indexOf(t3.type) >= 0 && (ls.indexOf(g2) > -1 || "true" === e3.getAttribute("contenteditable"));
        }
      })(r2, e2, this._config, s2, s2 ? ["copy", "cut"] : void 0)) {
        var { props: n2, explicitNoCapture: o2 } = wa(r2, { e: e2, maskAllElementAttributes: this.instance.config.mask_all_element_attributes, maskAllText: this.instance.config.mask_all_text, elementAttributeIgnoreList: this._config.element_attribute_ignorelist, elementsChainAsString: this._elementsChainAsString, disableCaptureUrlHashes: this.instance.config.disable_capture_url_hashes });
        if (o2) return false;
        var a2 = this.getElementSelectors(r2);
        if (a2 && a2.length > 0 && (n2.$element_selectors = a2), t2 === fa) {
          var l2, u2 = ns(null == fe || null == (l2 = fe.getSelection()) ? void 0 : l2.toString()), c2 = e2.type || "clipboard";
          if (!u2) return false;
          n2.$selected_content = u2, n2.$copy_type = c2;
        }
        return this.instance.capture(t2, n2), true;
      }
    }
  }
  isBrowserSupported() {
    return Je(null == be ? void 0 : be.querySelectorAll);
  }
}, historyAutocapture: class {
  constructor(e2) {
    var t2;
    this._instance = e2, this._lastPathname = (null == fe || null == (t2 = fe.location) ? void 0 : t2.pathname) || "";
  }
  initialize() {
    this.startIfEnabled();
  }
  get isEnabled() {
    return "history_change" === this._instance.config.capture_pageview;
  }
  startIfEnabled() {
    this.isEnabled && (fr.info("History API monitoring enabled, starting..."), this.monitorHistoryChanges());
  }
  stop() {
    this._popstateListener && this._popstateListener(), this._popstateListener = void 0, fr.info("History API monitoring stopped");
  }
  monitorHistoryChanges() {
    fe && fe.history && (this._patchHistoryMethod("pushState"), this._patchHistoryMethod("replaceState"), this._setupPopstateListener());
  }
  _patchHistoryMethod(e2) {
    var t2;
    if (fe && (null == (t2 = fe.history[e2]) || !t2.__posthog_wrapped__)) {
      var i2 = this;
      !(function(e3, t3, i3) {
        try {
          if (!(t3 in e3)) return () => {
          };
          var r2 = e3[t3], s2 = i3(r2);
          return Je(s2) && (s2.prototype = s2.prototype || {}, Object.defineProperties(s2, { __posthog_wrapped__: { enumerable: false, value: true } })), e3[t3] = s2, () => {
            e3[t3] === s2 && (e3[t3] = r2);
          };
        } catch (e4) {
          return () => {
          };
        }
      })(fe.history, e2, ((t3) => function(r2, s2, n2) {
        t3.call(this, r2, s2, n2), i2._capturePageview(e2);
      }));
    }
  }
  _capturePageview(e2) {
    try {
      var t2, i2 = null == fe || null == (t2 = fe.location) ? void 0 : t2.pathname;
      if (!i2) return;
      i2 !== this._lastPathname && this.isEnabled && this._instance.capture(he, { navigation_type: e2 }), this._lastPathname = i2;
    } catch (t3) {
      fr.error("Error capturing " + e2 + " pageview", t3);
    }
  }
  _setupPopstateListener() {
    if (!this._popstateListener) {
      var e2 = () => {
        this._capturePageview("popstate");
      };
      Tr(fe, "popstate", e2), this._popstateListener = () => {
        fe && fe.removeEventListener("popstate", e2);
      };
    }
  }
}, heatmaps: class {
  get _config() {
    return this.instance.config;
  }
  constructor(e2) {
    var t2;
    this._enabledServerSide = false, this._initialized = false, this._flushInterval = null, this.instance = e2, this._enabledServerSide = !(null == (t2 = this.instance.persistence) || !t2.props[_]), this.rageclicks = new va(e2.config.rageclick);
  }
  initialize() {
    this.startIfEnabled();
  }
  get flushIntervalMilliseconds() {
    var e2 = 5e3;
    return Xe(this._config.capture_heatmaps) && this._config.capture_heatmaps.flush_interval_milliseconds && (e2 = this._config.capture_heatmaps.flush_interval_milliseconds), e2;
  }
  get isEnabled() {
    return st(this._config.capture_heatmaps) ? st(this._config.enable_heatmaps) ? this._enabledServerSide : this._config.enable_heatmaps : false !== this._config.capture_heatmaps;
  }
  startIfEnabled() {
    if (this.isEnabled) {
      if (this._initialized) return;
      La.info("starting..."), this._setupListeners(), this._onVisibilityChange();
    } else {
      var e2;
      clearInterval(null !== (e2 = this._flushInterval) && void 0 !== e2 ? e2 : void 0), this._removeListeners(), this.getAndClearBuffer();
    }
  }
  onRemoteConfig(e2) {
    if ("heatmaps" in e2) {
      var t2 = !!e2.heatmaps;
      this.instance.persistence && this.instance.persistence.register({ [_]: t2 }), this._enabledServerSide = t2, this.startIfEnabled();
    }
  }
  getAndClearBuffer() {
    var e2 = this._buffer;
    return this._buffer = void 0, e2;
  }
  _onDeadClick(e2) {
    this._onClick(e2.originalEvent, "deadclick");
  }
  _onVisibilityChange() {
    this._flushInterval && clearInterval(this._flushInterval), this._flushInterval = "visible" === (null == be ? void 0 : be.visibilityState) ? setInterval(this._flush.bind(this), this.flushIntervalMilliseconds) : null;
  }
  _setupListeners() {
    fe && be && (this._flushHandler = this._flush.bind(this), Tr(fe, _e, this._flushHandler), this._onClickHandler = (e2) => this._onClick(e2 || (null == fe ? void 0 : fe.event)), Tr(be, "click", this._onClickHandler, { capture: true }), this._onMouseMoveHandler = (e2) => this._onMouseMove(e2 || (null == fe ? void 0 : fe.event)), Tr(be, "mousemove", this._onMouseMoveHandler, { capture: true }), this._deadClicksCapture = new $s(this.instance, Ms, this._onDeadClick.bind(this)), this._deadClicksCapture.startIfEnabledOrStop(), this._onVisibilityChange_handler = this._onVisibilityChange.bind(this), Tr(be, de, this._onVisibilityChange_handler), this._initialized = true);
  }
  _removeListeners() {
    var e2;
    fe && be && (this._flushHandler && fe.removeEventListener(_e, this._flushHandler), this._onClickHandler && be.removeEventListener("click", this._onClickHandler, { capture: true }), this._onMouseMoveHandler && be.removeEventListener("mousemove", this._onMouseMoveHandler, { capture: true }), this._onVisibilityChange_handler && be.removeEventListener(de, this._onVisibilityChange_handler), clearTimeout(this._mouseMoveTimeout), null == (e2 = this._deadClicksCapture) || e2.stop(), this._initialized = false);
  }
  _getProperties(e2, t2) {
    var i2 = this.instance.scrollManager.scrollY(), r2 = this.instance.scrollManager.scrollX(), s2 = this.instance.scrollManager.scrollElement(), n2 = (function(e3, t3, i3) {
      for (var r3 = e3; r3 && Xr(r3) && !Zr(r3, "body"); ) {
        if (r3 === i3) return false;
        if (je(t3, null == fe ? void 0 : fe.getComputedStyle(r3).position)) return true;
        r3 = cs(r3);
      }
      return false;
    })(as(e2), ["fixed", "sticky"], s2);
    return { x: e2.clientX + (n2 ? 0 : r2), y: e2.clientY + (n2 ? 0 : i2), target_fixed: n2, type: t2 };
  }
  _onClick(e2, t2) {
    var r2;
    if (void 0 === t2 && (t2 = "click"), !Jr(e2.target) && Aa(e2)) {
      var s2 = this._getProperties(e2, t2);
      null != (r2 = this.rageclicks) && r2.isRageClick(e2.clientX, e2.clientY, (/* @__PURE__ */ new Date()).getTime()) && fs(as(e2), this.instance.config.rageclick) && this._capture(i({}, s2, { type: "rageclick" })), this._capture(s2);
    }
  }
  _onMouseMove(e2) {
    !Jr(e2.target) && Aa(e2) && (clearTimeout(this._mouseMoveTimeout), this._mouseMoveTimeout = setTimeout((() => {
      this._capture(this._getProperties(e2, "mousemove"));
    }), 500));
  }
  _capture(e2) {
    if (fe) {
      var t2 = this._config.disable_capture_url_hashes ? Pi(fe.location.href) : fe.location.href, i2 = this._config.custom_personal_data_properties, r2 = this._config.mask_personal_data_properties ? [...Js, ...i2 || []] : [], s2 = Qs(t2, r2, Zs);
      this._buffer = this._buffer || {}, this._buffer[s2] || (this._buffer[s2] = []), this._buffer[s2].push(e2);
    }
  }
  _flush() {
    this._buffer && !Ze(this._buffer) && this.instance.capture("$$heatmap", { $heatmap_data: this.getAndClearBuffer() });
  }
}, deadClicksAutocapture: $s, webVitalsAutocapture: class {
  constructor(e2) {
    var t2;
    this._enabledServerSide = false, this._initialized = false, this._buffer = { url: void 0, metrics: [], firstMetricTimestamp: void 0 }, this._flushToCapture = () => {
      clearTimeout(this._delayedFlushTimer), 0 !== this._buffer.metrics.length && (this._instance.capture("$web_vitals", this._buffer.metrics.reduce(((e3, t3) => i({}, e3, { ["$web_vitals_" + t3.name + "_event"]: i({}, t3), ["$web_vitals_" + t3.name + "_value"]: t3.value })), {})), this._buffer = { url: void 0, metrics: [], firstMetricTimestamp: void 0 });
    }, this._addToBuffer = (e3) => {
      var t3;
      this._buffer = this._buffer || { url: void 0, metrics: [], firstMetricTimestamp: void 0 };
      var r2 = this._currentURL();
      if (!et(r2)) if (st(null == e3 ? void 0 : e3.name) || st(null == e3 ? void 0 : e3.value)) xa.error("Invalid metric received", e3);
      else if (!this._maxAllowedValue || this._maxAllowedValue > e3.value) {
        this._buffer.url !== r2 && (this._flushToCapture(), this._delayedFlushTimer = setTimeout(this._flushToCapture, this.flushToCaptureTimeoutMs)), et(this._buffer.url) && (this._buffer.url = r2), this._buffer.firstMetricTimestamp = et(this._buffer.firstMetricTimestamp) ? Date.now() : this._buffer.firstMetricTimestamp, e3.attribution && e3.attribution.interactionTargetElement && (e3.attribution.interactionTargetElement = void 0);
        var s2 = null == (t3 = this._instance.sessionManager) ? void 0 : t3.checkAndGetSessionAndWindowId(true), n2 = i({}, e3, { $current_url: r2, timestamp: Date.now() });
        et(s2) || (n2.$session_id = s2.sessionId, n2.$window_id = s2.windowId), this._buffer.metrics.push(n2), this._buffer.metrics.length === this.allowedMetrics.length && this._flushToCapture();
      } else xa.error("Ignoring metric with value >= " + this._maxAllowedValue, e3);
    }, this._startCapturing = () => {
      if (!this._initialized) {
        var e3, t3, i2, r2, s2 = Ie.__PosthogExtensions__;
        et(s2) || et(s2.postHogWebVitalsCallbacks) || ({ onLCP: e3, onCLS: t3, onFCP: i2, onINP: r2 } = s2.postHogWebVitalsCallbacks), e3 && t3 && i2 && r2 ? (this.allowedMetrics.indexOf("LCP") > -1 && e3(this._addToBuffer.bind(this)), this.allowedMetrics.indexOf("CLS") > -1 && t3(this._addToBuffer.bind(this)), this.allowedMetrics.indexOf("FCP") > -1 && i2(this._addToBuffer.bind(this)), this.allowedMetrics.indexOf("INP") > -1 && r2(this._addToBuffer.bind(this)), this._initialized = true) : xa.error("web vitals callbacks not loaded - not starting");
      }
    }, this._instance = e2, this._enabledServerSide = !(null == (t2 = this._instance.persistence) || !t2.props[v]), this.startIfEnabled();
  }
  get _perfConfig() {
    return this._instance.config.capture_performance;
  }
  get allowedMetrics() {
    var e2, t2, i2 = Xe(this._perfConfig) ? null == (e2 = this._perfConfig) ? void 0 : e2.web_vitals_allowed_metrics : void 0;
    return st(i2) ? (null == (t2 = this._instance.persistence) ? void 0 : t2.props[y]) || ["CLS", "FCP", "INP", "LCP"] : i2;
  }
  get flushToCaptureTimeoutMs() {
    return (Xe(this._perfConfig) ? this._perfConfig.web_vitals_delayed_flush_ms : void 0) || 5e3;
  }
  get useAttribution() {
    var e2 = Xe(this._perfConfig) ? this._perfConfig.web_vitals_attribution : void 0;
    return null != e2 && e2;
  }
  get _maxAllowedValue() {
    var e2 = Xe(this._perfConfig) && nt(this._perfConfig.__web_vitals_max_value) ? this._perfConfig.__web_vitals_max_value : Pa;
    return e2 > 0 && 6e4 >= e2 ? Pa : e2;
  }
  get isEnabled() {
    var e2 = null == we ? void 0 : we.protocol;
    if ("http:" !== e2 && "https:" !== e2) return xa.info("Web Vitals are disabled on non-http/https protocols"), false;
    var t2 = Xe(this._perfConfig) ? this._perfConfig.web_vitals : at(this._perfConfig) ? this._perfConfig : void 0;
    return at(t2) ? t2 : this._enabledServerSide;
  }
  startIfEnabled() {
    this.isEnabled && !this._initialized && (xa.info("enabled, starting..."), this._loadScript(this._startCapturing));
  }
  onRemoteConfig(e2) {
    if ("capturePerformance" in e2) {
      var t2 = Xe(e2.capturePerformance) && !!e2.capturePerformance.web_vitals, i2 = Xe(e2.capturePerformance) ? e2.capturePerformance.web_vitals_allowed_metrics : void 0;
      this._instance.persistence && (this._instance.persistence.register({ [v]: t2 }), this._instance.persistence.register({ [y]: i2 })), this._enabledServerSide = t2, this.startIfEnabled();
    }
  }
  _loadScript(e2) {
    var t2, i2;
    null != (t2 = Ie.__PosthogExtensions__) && t2.postHogWebVitalsCallbacks ? e2() : null == (i2 = Ie.__PosthogExtensions__) || null == i2.loadExternalDependency || i2.loadExternalDependency(this._instance, this.useAttribution ? "web-vitals-with-attribution" : "web-vitals", ((t3) => {
      t3 ? xa.error("failed to load script", t3) : e2();
    }));
  }
  _currentURL() {
    var e2 = fe ? this._instance.config.disable_capture_url_hashes ? Pi(fe.location.href) : fe.location.href : void 0;
    if (e2) {
      var t2 = this._instance.config.custom_personal_data_properties, i2 = this._instance.config.mask_personal_data_properties ? [...Js, ...t2 || []] : [];
      return Qs(e2, i2, Zs);
    }
    xa.error("Could not determine current URL");
  }
} };
var ul = { exceptionObserver: class {
  constructor(e2) {
    var t2, i2, r2;
    this._startCapturing = () => {
      var e3;
      if (fe && this.isEnabled && null != (e3 = Ie.__PosthogExtensions__) && e3.errorWrappingFunctions) {
        var t3 = Ie.__PosthogExtensions__.errorWrappingFunctions.wrapOnError, i3 = Ie.__PosthogExtensions__.errorWrappingFunctions.wrapUnhandledRejection, r3 = Ie.__PosthogExtensions__.errorWrappingFunctions.wrapConsoleError;
        try {
          !this._unwrapOnError && this._config.capture_unhandled_errors && (this._unwrapOnError = t3(this.captureException.bind(this))), !this._unwrapUnhandledRejection && this._config.capture_unhandled_rejections && (this._unwrapUnhandledRejection = i3(this.captureException.bind(this))), !this._unwrapConsoleError && this._config.capture_console_errors && (this._unwrapConsoleError = r3(this.captureException.bind(this)));
        } catch (e4) {
          Sa.error("failed to start", e4), this._stopCapturing();
        }
      }
    }, this._instance = e2, this._remoteEnabled = !(null == (t2 = this._instance.persistence) || !t2.props[h]), this._rateLimiter = new mt({ refillRate: null !== (i2 = this._instance.config.error_tracking.__exceptionRateLimiterRefillRate) && void 0 !== i2 ? i2 : 1, bucketSize: null !== (r2 = this._instance.config.error_tracking.__exceptionRateLimiterBucketSize) && void 0 !== r2 ? r2 : 10, refillInterval: 1e4, _logger: Sa }), this._config = this._requiredConfig(), this.startIfEnabledOrStop();
  }
  _requiredConfig() {
    var e2 = this._instance.config.capture_exceptions, t2 = { capture_unhandled_errors: false, capture_unhandled_rejections: false, capture_console_errors: false };
    return Xe(e2) ? t2 = i({}, t2, e2) : (et(e2) ? this._remoteEnabled : e2) && (t2 = i({}, t2, { capture_unhandled_errors: true, capture_unhandled_rejections: true })), t2;
  }
  get isEnabled() {
    return this._config.capture_console_errors || this._config.capture_unhandled_errors || this._config.capture_unhandled_rejections;
  }
  startIfEnabledOrStop() {
    this.isEnabled ? (Sa.info("enabled"), this._stopCapturing(), this._loadScript(this._startCapturing)) : this._stopCapturing();
  }
  _loadScript(e2) {
    var t2, i2;
    null != (t2 = Ie.__PosthogExtensions__) && t2.errorWrappingFunctions ? e2() : null == (i2 = Ie.__PosthogExtensions__) || null == i2.loadExternalDependency || i2.loadExternalDependency(this._instance, "exception-autocapture", ((t3) => {
      if (t3) return Sa.error("failed to load script", t3);
      e2();
    }));
  }
  _stopCapturing() {
    var e2, t2, i2;
    null == (e2 = this._unwrapOnError) || e2.call(this), this._unwrapOnError = void 0, null == (t2 = this._unwrapUnhandledRejection) || t2.call(this), this._unwrapUnhandledRejection = void 0, null == (i2 = this._unwrapConsoleError) || i2.call(this), this._unwrapConsoleError = void 0;
  }
  onRemoteConfig(e2) {
    "autocaptureExceptions" in e2 && (this._remoteEnabled = !!e2.autocaptureExceptions || false, this._instance.persistence && this._instance.persistence.register({ [h]: this._remoteEnabled }), this._config = this._requiredConfig(), this.startIfEnabledOrStop());
  }
  onConfigChange() {
    this._config = this._requiredConfig();
  }
  captureException(e2) {
    var t2, i2, r2, s2 = null !== (t2 = null == e2 || null == (i2 = e2.$exception_list) || null == (i2 = i2[0]) ? void 0 : i2.type) && void 0 !== t2 ? t2 : "Exception";
    this._rateLimiter.consumeRateLimit(s2) ? Sa.info("Skipping exception capture because of client rate limiting.", { exception: s2 }) : null == (r2 = this._instance.exceptions) || r2.sendExceptionEvent(e2);
  }
}, exceptions: class {
  constructor(e2) {
    var t2, r2;
    this._suppressionRules = [], this._errorPropertiesBuilder = new Ui([new Xi(), new lr(), new er(), new Zi(), new or(), new nr(), new ir(), new ar()], (function(e3) {
      for (var t3 = arguments.length, r3 = new Array(t3 > 1 ? t3 - 1 : 0), s2 = 1; t3 > s2; s2++) r3[s2 - 1] = arguments[s2];
      return function(t4, s3) {
        void 0 === s3 && (s3 = 0);
        for (var n2 = [], o2 = t4.split("\n"), a2 = s3; o2.length > a2; a2++) {
          var l2 = o2[a2];
          if (1024 >= l2.length) {
            var u2 = Ji.test(l2) ? l2.replace(Ji, "$1") : l2;
            if (!u2.match(/\S*Error: /)) {
              for (var c2 of r3) {
                var d2 = c2(u2, e3);
                if (d2) {
                  n2.push(d2);
                  break;
                }
              }
              if (n2.length >= 50) break;
            }
          }
        }
        return (function(e4) {
          if (!e4.length) return [];
          var t5 = Array.from(e4);
          return t5.reverse(), t5.slice(0, 50).map(((e5) => {
            return i({}, e5, { filename: e5.filename || (r4 = t5, r4[r4.length - 1] || {}).filename, function: e5.function || qi });
            var r4;
          }));
        })(n2);
      };
    })("web:javascript", Gi, Yi)), this._instance = e2, this._suppressionRules = null !== (t2 = null == (r2 = this._instance.persistence) ? void 0 : r2.get_property(p)) && void 0 !== t2 ? t2 : [], this._exceptionStepsConfig = hr(this._getExceptionStepsConfig()), this._exceptionStepsBuffer = new pr(this._exceptionStepsConfig);
  }
  onConfigChange() {
    this._exceptionStepsConfig = hr(this._getExceptionStepsConfig()), this._exceptionStepsBuffer.setConfig(this._exceptionStepsConfig);
  }
  onRemoteConfig(e2) {
    var t2, i2, r2;
    if ("errorTracking" in e2) {
      var s2 = null !== (t2 = null == (i2 = e2.errorTracking) ? void 0 : i2.suppressionRules) && void 0 !== t2 ? t2 : [], n2 = null == (r2 = e2.errorTracking) ? void 0 : r2.captureExtensionExceptions;
      this._suppressionRules = s2, this._instance.persistence && this._instance.persistence.register({ [p]: this._suppressionRules, [g]: n2 });
    }
  }
  get _captureExtensionExceptions() {
    var e2, t2 = !!this._instance.get_property(g), i2 = this._instance.config.error_tracking.captureExtensionExceptions;
    return null !== (e2 = null != i2 ? i2 : t2) && void 0 !== e2 && e2;
  }
  buildProperties(e2, t2) {
    return this._errorPropertiesBuilder.buildFromUnknown(e2, { syntheticException: null == t2 ? void 0 : t2.syntheticException, mechanism: { handled: null == t2 ? void 0 : t2.handled } });
  }
  addExceptionStep(e2, t2) {
    if (this._exceptionStepsConfig.enabled) try {
      if (!tt(e2) || 0 === e2.trim().length) return void Za.warn("Ignoring exception step because message must be a non-empty string");
      var r2 = this._coerceExceptionStepProperties(t2), { sanitizedProperties: s2, droppedKeys: n2 } = (function(e3) {
        if (!e3) return { sanitizedProperties: {}, droppedKeys: [] };
        var t3 = [];
        return { sanitizedProperties: Object.keys(e3).reduce(((i2, r3) => dr.has(r3) ? (t3.push(r3), i2) : (i2[r3] = e3[r3], i2)), {}), droppedKeys: t3 };
      })(r2);
      n2.length > 0 && Za.warn("Ignoring reserved exception step fields", { droppedKeys: n2 }), this._exceptionStepsBuffer.add(i({ [ur]: e2, [cr]: (/* @__PURE__ */ new Date()).toISOString() }, s2));
    } catch (e3) {
      Za.error("Failed to add exception step. Ignoring breadcrumb.", e3);
    }
  }
  sendExceptionEvent(e2) {
    try {
      var t2 = e2.$exception_list;
      if (this._isExceptionList(t2)) {
        if (this._matchesSuppressionRule(t2)) return this._addDroppedExceptionStep("Exception dropped: matched a suppression rule"), void Za.info("Skipping exception capture because a suppression rule matched");
        if (!this._captureExtensionExceptions && this._isExtensionException(t2)) return this._addDroppedExceptionStep("Exception dropped: thrown by a browser extension"), void Za.info("Skipping exception capture because it was thrown by an extension");
        if (!this._instance.config.error_tracking.__capturePostHogExceptions && this._isPostHogException(t2)) return this._addDroppedExceptionStep("Exception dropped: thrown by the PostHog SDK"), void Za.info("Skipping exception capture because it was thrown by the PostHog SDK");
      }
      var i2 = this._exceptionStepsConfig.enabled && st(e2.$exception_steps) ? this._addBufferedExceptionSteps(e2) : e2;
      try {
        var r2 = this._instance.capture("$exception", i2, { _noTruncate: true, _batchKey: "exceptionEvent", _originatedFromCaptureException: true });
        return r2 && this._exceptionStepsBuffer.clear(), r2;
      } catch (e3) {
        return Za.error("Failed to capture exception event. Dropping this exception.", e3), void this._exceptionStepsBuffer.clear();
      }
    } catch (e3) {
      return void Za.error("Failed to process exception event. Ignoring this exception.", e3);
    }
  }
  _addBufferedExceptionSteps(e2) {
    try {
      var t2 = this._exceptionStepsBuffer.getAttachable();
      return 0 === t2.length ? e2 : i({}, e2, { $exception_steps: t2 });
    } catch (t3) {
      return Za.error("Failed to read buffered exception steps. Capturing exception without steps.", t3), e2;
    }
  }
  _addDroppedExceptionStep(e2) {
    this._exceptionStepsConfig.enabled && this._exceptionStepsBuffer.add({ [ur]: e2, [cr]: (/* @__PURE__ */ new Date()).toISOString() });
  }
  _coerceExceptionStepProperties(e2) {
    return Xe(e2) ? i({}, e2) : {};
  }
  _getExceptionStepsConfig() {
    var e2, t2;
    return null !== (e2 = null == (t2 = this._instance.config.error_tracking) ? void 0 : t2.exception_steps) && void 0 !== e2 ? e2 : {};
  }
  _matchesSuppressionRule(e2) {
    if (0 === e2.length) return false;
    var t2 = e2.reduce(((e3, t3) => {
      var { type: i2, value: r2 } = t3;
      return tt(i2) && i2.length > 0 && e3.$exception_types.push(i2), tt(r2) && r2.length > 0 && e3.$exception_values.push(r2), e3;
    }), { $exception_types: [], $exception_values: [] });
    return this._suppressionRules.some(((e3) => {
      var i2 = e3.values.map(((e4) => {
        var i3, r2 = qo[e4.operator], s2 = Ye(e4.value) ? e4.value : [e4.value], n2 = null !== (i3 = t2[e4.key]) && void 0 !== i3 ? i3 : [];
        return s2.length > 0 && r2(s2, n2);
      }));
      return "OR" === e3.type ? i2.some(Boolean) : i2.every(Boolean);
    }));
  }
  _isExtensionException(e2) {
    return e2.flatMap(((e3) => {
      var t2, i2;
      return null !== (t2 = null == (i2 = e3.stacktrace) ? void 0 : i2.frames) && void 0 !== t2 ? t2 : [];
    })).some(((e3) => e3.filename && e3.filename.startsWith("chrome-extension://")));
  }
  _isPostHogException(e2) {
    if (e2.length > 0) {
      var t2, i2, r2, s2, n2 = null !== (t2 = null == (i2 = e2[0].stacktrace) ? void 0 : i2.frames) && void 0 !== t2 ? t2 : [], o2 = n2[n2.length - 1];
      return null !== (r2 = null == o2 || null == (s2 = o2.filename) ? void 0 : s2.includes("posthog.com/static")) && void 0 !== r2 && r2;
    }
    return false;
  }
  _isExceptionList(e2) {
    return !st(e2) && Ye(e2);
  }
} };
var cl = i({ productTours: class {
  get _persistence() {
    return this._instance.persistence;
  }
  constructor(e2) {
    this._productTourManager = null, this._cachedTours = null, this._instance = e2;
  }
  initialize() {
    this.loadIfEnabled();
  }
  onRemoteConfig(e2) {
    if ("productTours" in e2) {
      var t2, i2;
      if (this._persistence && this._persistence.register({ [m]: !!e2.productTours }), !Oa(this._instance)) return !this._productTourManager && st(null == (t2 = this._persistence) ? void 0 : t2.props[H]) || Ma.info("product tours disabled; stopping and clearing cached tours"), null == (i2 = this._productTourManager) || i2.stop(), this._productTourManager = null, void this.clearCache();
      this.loadIfEnabled();
    }
  }
  loadIfEnabled() {
    !this._productTourManager && Oa(this._instance) && this._loadScript((() => this._startProductTours()));
  }
  _loadScript(e2) {
    var t2, i2;
    null != (t2 = Ie.__PosthogExtensions__) && t2.generateProductTours ? e2() : null == (i2 = Ie.__PosthogExtensions__) || null == i2.loadExternalDependency || i2.loadExternalDependency(this._instance, "product-tours", ((t3) => {
      t3 ? Ma.error("Could not load product tours script", t3) : e2();
    }));
  }
  _startProductTours() {
    var e2;
    !this._productTourManager && null != (e2 = Ie.__PosthogExtensions__) && e2.generateProductTours && (this._productTourManager = Ie.__PosthogExtensions__.generateProductTours(this._instance, true));
  }
  getProductTours(e2, t2) {
    if (void 0 === t2 && (t2 = false), !Ye(this._cachedTours) || t2) {
      var i2 = this._persistence;
      if (i2) {
        var r2 = i2.props[H];
        if (Ye(r2) && !t2) return this._cachedTours = r2, void e2(r2, { isLoaded: true });
      }
      this._instance._send_request({ url: this._instance.requestRouter.endpointFor("api", "/api/product_tours/?token=" + this._instance.config.token), method: "GET", callback: (t3) => {
        if (Oa(this._instance)) {
          var r3 = t3.statusCode;
          if (200 !== r3 || !t3.json) {
            var s2 = "Product Tours API could not be loaded, status: " + r3;
            return Ma.error(s2), void e2([], { isLoaded: false, error: s2 });
          }
          var n2 = Ye(t3.json.product_tours) ? t3.json.product_tours : [];
          this._cachedTours = n2, i2 && i2.register({ [H]: n2 }), e2(n2, { isLoaded: true });
        } else e2([], { isLoaded: true });
      } });
    } else e2(this._cachedTours, { isLoaded: true });
  }
  getActiveProductTours(e2) {
    st(this._productTourManager) ? e2([], { isLoaded: false, error: "Product tours not loaded" }) : this._productTourManager.getActiveProductTours(e2);
  }
  showProductTour(e2) {
    var t2;
    null == (t2 = this._productTourManager) || t2.showTourById(e2);
  }
  previewTour(e2) {
    this._productTourManager ? this._productTourManager.previewTour(e2) : this._loadScript((() => {
      var t2;
      this._startProductTours(), null == (t2 = this._productTourManager) || t2.previewTour(e2);
    }));
  }
  dismissProductTour() {
    var e2;
    null == (e2 = this._productTourManager) || e2.dismissTour("user_clicked_skip");
  }
  nextStep() {
    var e2;
    null == (e2 = this._productTourManager) || e2.nextStep();
  }
  previousStep() {
    var e2;
    null == (e2 = this._productTourManager) || e2.previousStep();
  }
  clearCache() {
    var e2;
    this._cachedTours = null, null == (e2 = this._persistence) || e2.unregister(H);
  }
  resetTour(e2) {
    var t2;
    null == (t2 = this._productTourManager) || t2.resetTour(e2);
  }
  resetAllTours() {
    var e2;
    null == (e2 = this._productTourManager) || e2.resetAllTours();
  }
  cancelPendingTour(e2) {
    var t2;
    null == (t2 = this._productTourManager) || t2.cancelPendingTour(e2);
  }
} }, ol);
var dl = { siteApps: class {
  constructor(e2) {
    this._siteAppElementPatchCount = 0, this._instance = e2, this._bufferedInvocations = [], this.apps = {};
  }
  get isEnabled() {
    return !!this._instance.config.opt_in_site_apps;
  }
  _eventCollector(e2, t2) {
    if (t2) {
      var i2 = this.globalsForEvent(t2);
      this._bufferedInvocations.push(i2), this._bufferedInvocations.length > 1e3 && (this._bufferedInvocations = this._bufferedInvocations.slice(10));
    }
  }
  get siteAppLoaders() {
    var e2;
    return null == (e2 = Ie._POSTHOG_REMOTE_CONFIG) || null == (e2 = e2[this._instance.config.token]) ? void 0 : e2.siteApps;
  }
  initialize() {
    if (this.isEnabled) {
      var e2 = this._instance._addCaptureHook(this._eventCollector.bind(this));
      this._stopBuffering = () => {
        e2(), this._bufferedInvocations = [], this._stopBuffering = void 0;
      };
    }
  }
  globalsForEvent(e2) {
    var t2, s2, n2, o2, a2, l2, u2;
    if (!e2) throw new Error("Event payload is required");
    var c2 = {}, d2 = this._instance.get_property("$groups") || [], _2 = this._instance.get_property("$stored_group_properties") || {};
    for (var [h2, p2] of Object.entries(_2)) c2[h2] = { id: d2[h2], type: h2, properties: p2 };
    var { $set_once: g2, $set: v2 } = e2;
    return { event: i({}, r(e2, $a), { properties: i({}, e2.properties, v2 ? { $set: i({}, null !== (t2 = null == (s2 = e2.properties) ? void 0 : s2.$set) && void 0 !== t2 ? t2 : {}, v2) } : {}, g2 ? { $set_once: i({}, null !== (n2 = null == (o2 = e2.properties) ? void 0 : o2.$set_once) && void 0 !== n2 ? n2 : {}, g2) } : {}), elements_chain: null !== (a2 = null == (l2 = e2.properties) ? void 0 : l2.$elements_chain) && void 0 !== a2 ? a2 : "", distinct_id: null == (u2 = e2.properties) ? void 0 : u2.distinct_id }), person: { properties: this._instance.get_property("$stored_person_properties") }, groups: c2 };
  }
  _prepareElementForSiteApp(e2) {
    var t2, i2 = null == (t2 = e2.tagName) ? void 0 : t2.toLowerCase();
    return "style" === i2 && this._instance.config.prepare_external_dependency_stylesheet ? this._instance.config.prepare_external_dependency_stylesheet(e2) || (Da.error("prepare_external_dependency_stylesheet returned null"), null) : "script" === i2 && this._instance.config.prepare_external_dependency_script ? this._instance.config.prepare_external_dependency_script(e2) || (Da.error("prepare_external_dependency_script returned null"), null) : e2;
  }
  _patchSiteAppElementInsertionMethods() {
    var e2, t2, i2, r2, s2, n2, o2, a2;
    if (!this._instance.config.prepare_external_dependency_stylesheet && !this._instance.config.prepare_external_dependency_script) return () => {
    };
    var l2 = null == be ? void 0 : be.defaultView, u2 = null == l2 || null == (e2 = l2.Node) ? void 0 : e2.prototype;
    if (!l2 || !u2) return () => {
    };
    if (this._siteAppElementPatchCount++, this._restoreSiteAppElementPatches) return this._releaseSiteAppElementPatches();
    var c2 = [], d2 = this, _2 = /* @__PURE__ */ new WeakSet(), h2 = (e3, t3, i3) => {
      if (null != e3 && e3[t3]) {
        var r3 = e3[t3];
        e3[t3] = i3(r3), c2.push((() => {
          e3[t3] = r3;
        }));
      }
    }, p2 = (e3) => {
      if (_2.has(e3)) return e3;
      var t3 = d2._prepareElementForSiteApp(e3);
      return t3 && _2.add(t3), t3;
    }, g2 = (e3) => e3.map(((e4) => "string" == typeof e4 ? e4 : p2(e4))).filter(((e4) => !rt(e4)));
    return h2(u2, "appendChild", ((e3) => function(t3) {
      var i3 = p2(t3);
      return i3 ? e3.call(this, i3) : t3;
    })), h2(u2, "insertBefore", ((e3) => function(t3, i3) {
      var r3 = p2(t3);
      return r3 ? e3.call(this, r3, i3) : t3;
    })), h2(u2, "replaceChild", ((e3) => function(t3, i3) {
      var r3 = p2(t3);
      return r3 ? e3.call(this, r3, i3) : i3;
    })), [null == (t2 = l2.Element) ? void 0 : t2.prototype, null == (i2 = l2.Document) ? void 0 : i2.prototype, null == (r2 = l2.DocumentFragment) ? void 0 : r2.prototype].forEach(((e3) => {
      h2(e3, "append", ((e4) => function() {
        for (var t3 = arguments.length, i3 = new Array(t3), r3 = 0; t3 > r3; r3++) i3[r3] = arguments[r3];
        return e4.apply(this, g2(i3));
      })), h2(e3, "prepend", ((e4) => function() {
        for (var t3 = arguments.length, i3 = new Array(t3), r3 = 0; t3 > r3; r3++) i3[r3] = arguments[r3];
        return e4.apply(this, g2(i3));
      }));
    })), [null == (s2 = l2.Element) ? void 0 : s2.prototype, null == (n2 = l2.CharacterData) ? void 0 : n2.prototype, null == (o2 = l2.DocumentType) ? void 0 : o2.prototype].forEach(((e3) => {
      h2(e3, "before", ((e4) => function() {
        for (var t3 = arguments.length, i3 = new Array(t3), r3 = 0; t3 > r3; r3++) i3[r3] = arguments[r3];
        return e4.apply(this, g2(i3));
      })), h2(e3, "after", ((e4) => function() {
        for (var t3 = arguments.length, i3 = new Array(t3), r3 = 0; t3 > r3; r3++) i3[r3] = arguments[r3];
        return e4.apply(this, g2(i3));
      })), h2(e3, "replaceWith", ((e4) => function() {
        for (var t3 = arguments.length, i3 = new Array(t3), r3 = 0; t3 > r3; r3++) i3[r3] = arguments[r3];
        var s3 = g2(i3);
        return i3.length && !s3.length ? void 0 : e4.apply(this, s3);
      }));
    })), h2(null == (a2 = l2.Element) ? void 0 : a2.prototype, "insertAdjacentElement", ((e3) => function(t3, i3) {
      var r3 = p2(i3);
      return r3 ? e3.call(this, t3, r3) : null;
    })), this._restoreSiteAppElementPatches = () => {
      c2.forEach(((e3) => e3())), this._restoreSiteAppElementPatches = void 0;
    }, this._releaseSiteAppElementPatches();
  }
  _releaseSiteAppElementPatches() {
    var e2 = false;
    return () => {
      var t2;
      e2 || (e2 = true, this._siteAppElementPatchCount--, 0 === this._siteAppElementPatchCount && (null == (t2 = this._restoreSiteAppElementPatches) || t2.call(this)));
    };
  }
  _runWithPreparedSiteAppElements(e2, t2) {
    void 0 === t2 && (t2 = true);
    var i2 = this._patchSiteAppElementInsertionMethods();
    try {
      var r2 = e2(i2);
      return t2 && i2(), r2;
    } catch (e3) {
      throw i2(), e3;
    }
  }
  setupSiteApp(e2) {
    var t2 = this.apps[e2.id], i2 = () => {
      var i3;
      !t2.errored && this._bufferedInvocations.length && (Da.info("Processing " + this._bufferedInvocations.length + " events for site app with id " + e2.id), this._bufferedInvocations.forEach(((e3) => this._runWithPreparedSiteAppElements((() => null == t2.processEvent ? void 0 : t2.processEvent(e3))))), t2.processedBuffer = true), Object.values(this.apps).every(((e3) => e3.processedBuffer || e3.errored)) && (null == (i3 = this._stopBuffering) || i3.call(this));
    }, r2 = false, s2 = (s3) => {
      t2.errored = !s3, t2.loaded = true, Da.info("Site app with id " + e2.id + " " + (s3 ? "loaded" : "errored")), r2 && i2();
    };
    try {
      var { processEvent: n2 } = this._runWithPreparedSiteAppElements(((t3) => e2.init({ posthog: this._instance, callback(e3) {
        t3(), s2(e3);
      } })), false);
      n2 && (t2.processEvent = n2), r2 = true;
    } catch (t3) {
      Da.error(Na + e2.id, t3), s2(false);
    }
    if (r2 && t2.loaded) try {
      i2();
    } catch (i3) {
      Da.error("Error while processing buffered events PostHog app with config id " + e2.id, i3), t2.errored = true;
    }
  }
  _setupSiteApps() {
    var e2 = this.siteAppLoaders || [];
    for (var t2 of e2) this.apps[t2.id] = { id: t2.id, loaded: false, errored: false, processedBuffer: false };
    for (var i2 of e2) this.setupSiteApp(i2);
  }
  _onCapturedEvent(e2) {
    var t2 = this;
    if (0 !== Object.keys(this.apps).length) {
      var i2 = this.globalsForEvent(e2), r2 = function(r3) {
        try {
          t2._runWithPreparedSiteAppElements((() => null == r3.processEvent ? void 0 : r3.processEvent(i2)));
        } catch (t3) {
          Da.error("Error while processing event " + e2.event + " for site app " + r3.id, t3);
        }
      };
      for (var s2 of Object.values(this.apps)) r2(s2);
    }
  }
  onRemoteConfig(e2) {
    var t2, i2, r2, s2 = this;
    if (null != (t2 = this.siteAppLoaders) && t2.length) return this.isEnabled ? (this._setupSiteApps(), void this._instance.on("eventCaptured", ((e3) => this._onCapturedEvent(e3)))) : void Da.error('PostHog site apps are disabled. Enable the "opt_in_site_apps" config to proceed.');
    if (null == (i2 = this._stopBuffering) || i2.call(this), null != (r2 = e2.siteApps) && r2.length) if (this.isEnabled) {
      var n2 = function(e3) {
        var t3;
        Ie["__$$ph_site_app_" + e3] = s2._instance, null == (t3 = Ie.__PosthogExtensions__) || null == t3.loadSiteApp || t3.loadSiteApp(s2._instance, a2, ((t4) => {
          if (t4) return Da.error(Na + e3, t4);
        }));
      };
      for (var { id: o2, url: a2 } of e2.siteApps) n2(o2);
    } else Da.error('PostHog site apps are disabled. Enable the "opt_in_site_apps" config to proceed.');
  }
} };
var _l = { tracingHeaders: class {
  constructor(e2) {
    this._restoreXHRPatch = void 0, this._restoreFetchPatch = void 0, this._hostnamesForPatch = void 0, this._startCapturing = () => {
      var e3, t2, i2 = this._syncHostnamesForPatch();
      i2 ? (et(this._restoreXHRPatch) && (this._restoreXHRPatch = null == (e3 = Ie.__PosthogExtensions__) || null == (e3 = e3.tracingHeadersPatchFns) ? void 0 : e3._patchXHR(i2, (() => this._instance.get_distinct_id()), this._instance.sessionManager)), et(this._restoreFetchPatch) && (this._restoreFetchPatch = null == (t2 = Ie.__PosthogExtensions__) || null == (t2 = t2.tracingHeadersPatchFns) ? void 0 : t2._patchFetch(i2, (() => this._instance.get_distinct_id()), this._instance.sessionManager))) : this._stopCapturing();
    }, this._instance = e2;
  }
  initialize() {
    this.startIfEnabledOrStop();
  }
  _loadScript(e2) {
    var t2, i2;
    null != (t2 = Ie.__PosthogExtensions__) && t2.tracingHeadersPatchFns ? e2() : null == (i2 = Ie.__PosthogExtensions__) || null == i2.loadExternalDependency || i2.loadExternalDependency(this._instance, "tracing-headers", ((t3) => {
      if (t3) return Ea.error("failed to load script", t3);
      e2();
    }));
  }
  _getConfiguredHostnames() {
    var e2, t2;
    return null !== (e2 = null !== (t2 = this._instance.config.tracing_headers) && void 0 !== t2 ? t2 : this._instance.config.addTracingHeaders) && void 0 !== e2 ? e2 : this._instance.config.__add_tracing_headers;
  }
  _syncHostnamesForPatch() {
    var e2 = this._getConfiguredHostnames();
    return Ye(e2) ? (Ye(this._hostnamesForPatch) ? this._hostnamesForPatch.splice(0, this._hostnamesForPatch.length, ...e2) : this._hostnamesForPatch = [...e2], e2.length > 0 ? this._hostnamesForPatch : void 0) : (Ye(this._hostnamesForPatch) && this._hostnamesForPatch.splice(0), this._hostnamesForPatch = e2 || void 0, this._hostnamesForPatch);
  }
  _stopCapturing() {
    var e2, t2;
    null == (e2 = this._restoreXHRPatch) || e2.call(this), null == (t2 = this._restoreFetchPatch) || t2.call(this), this._restoreXHRPatch = void 0, this._restoreFetchPatch = void 0;
  }
  startIfEnabledOrStop() {
    this._syncHostnamesForPatch() ? this._loadScript(this._startCapturing) : this._stopCapturing();
  }
} };
var hl = i({ surveys: class {
  get _config() {
    return this._instance.config;
  }
  constructor(e2) {
    this._isSurveysEnabled = void 0, this._surveyManager = null, this._isInitializingSurveys = false, this._surveyCallbacks = [], this._getSurveysInFlightPromise = null, this._instance = e2, this._surveyEventReceiver = null;
  }
  initialize() {
    this.loadIfEnabled();
  }
  onRemoteConfig(e2) {
    if (!this._config.disable_surveys) {
      var t2 = e2.surveys;
      if (st(t2)) return Qo.warn("Flags not loaded yet. Not loading surveys.");
      var i2 = Ye(t2);
      this._isSurveysEnabled = i2 ? t2.length > 0 : t2, Qo.info("flags response received, isSurveysEnabled: " + this._isSurveysEnabled), this.loadIfEnabled();
    }
  }
  reset() {
    try {
      var e2;
      null == (e2 = this._surveyEventReceiver) || e2.reset(), localStorage.removeItem("lastSeenSurveyDate");
      for (var t2 = [], i2 = 0; i2 < localStorage.length; i2++) {
        var r2 = localStorage.key(i2);
        (null != r2 && r2.startsWith(Ko) || null != r2 && r2.startsWith("inProgressSurvey_")) && t2.push(r2);
      }
      t2.forEach(((e3) => localStorage.removeItem(e3)));
    } catch (e3) {
    }
  }
  loadIfEnabled() {
    if (!this._surveyManager) if (this._isInitializingSurveys) Qo.info("Already initializing surveys, skipping...");
    else if (this._config.disable_surveys) Qo.info(ja);
    else if (this._config.cookieless_mode && this._instance.consent.isOptedOut()) Qo.info("Not loading surveys in cookieless mode without consent.");
    else {
      var e2 = null == Ie ? void 0 : Ie.__PosthogExtensions__;
      if (e2) {
        if (!et(this._isSurveysEnabled) || this._config.advanced_enable_surveys) {
          var t2 = this._isSurveysEnabled || this._config.advanced_enable_surveys;
          this._isInitializingSurveys = true;
          try {
            var i2 = e2.generateSurveys;
            if (i2) return void this._completeSurveyInitialization(i2, t2);
            var r2 = e2.loadExternalDependency;
            if (!r2) return void this._handleSurveyLoadError(ne);
            r2(this._instance, "surveys", ((i3) => {
              i3 || !e2.generateSurveys ? this._handleSurveyLoadError("Could not load surveys script", i3) : this._completeSurveyInitialization(e2.generateSurveys, t2);
            }));
          } catch (e3) {
            throw this._handleSurveyLoadError("Error initializing surveys", e3), e3;
          } finally {
            this._isInitializingSurveys = false;
          }
        }
      } else Qo.error("PostHog Extensions not found.");
    }
  }
  _completeSurveyInitialization(e2, t2) {
    this._surveyManager = e2(this._instance, t2), this._surveyEventReceiver = new Ha(this._instance), Qo.info("Surveys loaded successfully"), this._notifySurveyCallbacks({ isLoaded: true });
  }
  _handleSurveyLoadError(e2, t2) {
    Qo.error(e2, t2), this._notifySurveyCallbacks({ isLoaded: false, error: e2 });
  }
  onSurveysLoaded(e2) {
    return this._surveyCallbacks.push(e2), this._surveyManager && this._notifySurveyCallbacks({ isLoaded: true }), () => {
      this._surveyCallbacks = this._surveyCallbacks.filter(((t2) => t2 !== e2));
    };
  }
  getSurveys(e2, t2) {
    if (void 0 === t2 && (t2 = false), this._config.disable_surveys) return Qo.info(ja), e2([]);
    var i2, r2 = this._instance.get_property(B);
    if (r2 && !t2) return e2(r2, { isLoaded: true });
    "undefined" != typeof Promise && this._getSurveysInFlightPromise ? this._getSurveysInFlightPromise.then(((t3) => {
      var { surveys: i3, context: r3 } = t3;
      return e2(i3, r3);
    })) : ("undefined" != typeof Promise && (this._getSurveysInFlightPromise = new Promise(((e3) => {
      i2 = e3;
    }))), this._instance._send_request({ url: this._instance.requestRouter.endpointFor("api", "/api/surveys/?token=" + this._config.token), method: "GET", timeout: this._config.surveys_request_timeout_ms, callback: (t3) => {
      var r3;
      this._getSurveysInFlightPromise = null;
      var s2 = t3.statusCode;
      if (200 !== s2 || !t3.json) {
        var n2 = "Surveys API could not be loaded, status: " + s2;
        Qo.error(n2);
        var o2 = { isLoaded: false, error: n2 };
        return e2([], o2), void (null == i2 || i2({ surveys: [], context: o2 }));
      }
      var a2, l2 = t3.json.surveys || [], u2 = l2.filter(((e3) => (function(e4) {
        return !(!e4.start_date || e4.end_date);
      })(e3) && ((function(e4) {
        var t4;
        return !(null == (t4 = e4.conditions) || null == (t4 = t4.events) || null == (t4 = t4.values) || !t4.length);
      })(e3) || (function(e4) {
        var t4;
        return !(null == (t4 = e4.conditions) || null == (t4 = t4.actions) || null == (t4 = t4.values) || !t4.length);
      })(e3))));
      u2.length > 0 && (null == (a2 = this._surveyEventReceiver) || a2.register(u2)), null == (r3 = this._instance.persistence) || r3.register({ [B]: l2, [U]: Date.now() });
      var c2 = { isLoaded: true };
      e2(l2, c2), null == i2 || i2({ surveys: l2, context: c2 });
    } }));
  }
  _notifySurveyCallbacks(e2) {
    for (var t2 of this._surveyCallbacks) try {
      if (!e2.isLoaded) return t2([], e2);
      this.getSurveys(t2);
    } catch (e3) {
      Qo.error("Error in survey callback", e3);
    }
  }
  getActiveMatchingSurveys(e2, t2) {
    if (void 0 === t2 && (t2 = false), !st(this._surveyManager)) return this._surveyManager.getActiveMatchingSurveys(e2, t2);
    Qo.warn("init was not called");
  }
  _getSurveyById(e2) {
    var t2 = null;
    return this.getSurveys(((i2) => {
      var r2;
      t2 = null !== (r2 = i2.find(((t3) => t3.id === e2))) && void 0 !== r2 ? r2 : null;
    })), t2;
  }
  _checkSurveyEligibility(e2) {
    if (st(this._surveyManager)) return { eligible: false, reason: za };
    var t2 = "string" == typeof e2 ? this._getSurveyById(e2) : e2;
    return t2 ? this._surveyManager.checkSurveyEligibility(t2) : { eligible: false, reason: "Survey not found" };
  }
  canRenderSurvey(e2) {
    if (st(this._surveyManager)) return Qo.warn("init was not called"), { visible: false, disabledReason: za };
    var t2 = this._checkSurveyEligibility(e2);
    return { visible: t2.eligible, disabledReason: t2.reason };
  }
  canRenderSurveyAsync(e2, t2) {
    return st(this._surveyManager) ? (Qo.warn("init was not called"), Promise.resolve({ visible: false, disabledReason: za })) : new Promise(((i2) => {
      this.getSurveys(((t3) => {
        var r2, s2 = null !== (r2 = t3.find(((t4) => t4.id === e2))) && void 0 !== r2 ? r2 : null;
        if (s2) {
          var n2 = this._checkSurveyEligibility(s2);
          i2({ visible: n2.eligible, disabledReason: n2.reason });
        } else i2({ visible: false, disabledReason: "Survey not found" });
      }), t2);
    }));
  }
  renderSurvey(e2, t2, i2) {
    var r2;
    if (st(this._surveyManager)) Qo.warn("init was not called");
    else {
      var s2 = "string" == typeof e2 ? this._getSurveyById(e2) : e2;
      if (null != s2 && s2.id) if (Yo.includes(s2.type)) {
        var n2 = null == be ? void 0 : be.querySelector(t2);
        if (n2) return null != (r2 = s2.appearance) && r2.surveyPopupDelaySeconds ? (Qo.info("Rendering survey " + s2.id + " with delay of " + s2.appearance.surveyPopupDelaySeconds + " seconds"), void setTimeout((() => {
          var e3, t3;
          Qo.info("Rendering survey " + s2.id + " with delay of " + (null == (e3 = s2.appearance) ? void 0 : e3.surveyPopupDelaySeconds) + " seconds"), null == (t3 = this._surveyManager) || t3.renderSurvey(s2, n2, i2), Qo.info("Survey " + s2.id + " rendered");
        }), 1e3 * s2.appearance.surveyPopupDelaySeconds)) : void this._surveyManager.renderSurvey(s2, n2, i2);
        Qo.warn("Survey element not found");
      } else Qo.warn("Surveys of type " + s2.type + " cannot be rendered in the app");
      else Qo.warn("Survey not found");
    }
  }
  displaySurvey(e2, t2) {
    var r2;
    if (st(this._surveyManager)) Qo.warn("init was not called");
    else {
      var s2 = this._getSurveyById(e2);
      if (s2) {
        var n2 = s2;
        if (null != (r2 = s2.appearance) && r2.surveyPopupDelaySeconds && t2.ignoreDelay && (n2 = i({}, s2, { appearance: i({}, s2.appearance, { surveyPopupDelaySeconds: 0 }) })), t2.displayType !== kn.Popover && t2.initialResponses && Qo.warn("initialResponses is only supported for popover surveys. prefill will not be applied."), false === t2.ignoreConditions) {
          var o2 = this.canRenderSurvey(s2);
          if (!o2.visible) return void Qo.warn("Survey is not eligible to be displayed: ", o2.disabledReason);
        }
        t2.displayType !== kn.Inline ? this._surveyManager.handlePopoverSurvey(n2, t2) : this.renderSurvey(n2, t2.selector, t2.properties);
      } else Qo.warn("Survey not found");
    }
  }
  cancelPendingSurvey(e2) {
    st(this._surveyManager) ? Qo.warn("init was not called") : this._surveyManager.cancelSurvey(e2);
  }
  handlePageUnload() {
    var e2;
    null == (e2 = this._surveyManager) || e2.handlePageUnload();
  }
} }, ol);
var pl = { toolbar: class {
  constructor(e2) {
    this.instance = e2;
  }
  _setToolbarState(e2) {
    Ie.ph_toolbar_state = e2;
  }
  _getToolbarState() {
    var e2;
    return null !== (e2 = Ie.ph_toolbar_state) && void 0 !== e2 ? e2 : 0;
  }
  initialize() {
    return this.maybeLoadToolbar();
  }
  maybeLoadToolbar(e2, t2, i2) {
    if (void 0 === e2 && (e2 = void 0), void 0 === t2 && (t2 = void 0), void 0 === i2 && (i2 = void 0), Cr(this.instance.config)) return false;
    if (!fe || !be) return false;
    e2 = null != e2 ? e2 : fe.location, i2 = null != i2 ? i2 : fe.history;
    try {
      if (!t2) {
        try {
          fe.localStorage.setItem("test", "test"), fe.localStorage.removeItem("test");
        } catch (e3) {
          return false;
        }
        t2 = null == fe ? void 0 : fe.localStorage;
      }
      var r2, s2 = Va || Ks(e2.hash, "__posthog") || Ks(e2.hash, "state"), n2 = s2 ? Er((() => JSON.parse(atob(decodeURIComponent(s2))))) || Er((() => JSON.parse(decodeURIComponent(s2)))) : null;
      return n2 && "ph_authorize" === n2.action ? ((r2 = n2).source = "url", r2 && Object.keys(r2).length > 0 && (n2.desiredHash ? e2.hash = n2.desiredHash : i2 ? i2.replaceState(i2.state, "", e2.pathname + e2.search) : e2.hash = "")) : ((r2 = JSON.parse(t2.getItem(Wa) || "{}")).source = "localstorage", delete r2.userIntent), !(!r2.token || this.instance.config.token !== r2.token || (this.loadToolbar(r2), 0));
    } catch (e3) {
      return false;
    }
  }
  _callLoadToolbar(e2) {
    var t2 = Ie.ph_load_toolbar || Ie.ph_load_editor;
    !st(t2) && Je(t2) ? t2(e2, this.instance) : Ga.warn("No toolbar load function found");
  }
  loadToolbar(e2) {
    var t2 = !(null == be || !be.getElementById(ee));
    if (!fe || t2) return false;
    var r2 = "custom" === this.instance.requestRouter.region && this.instance.config.advanced_disable_toolbar_metrics, s2 = i({ token: this.instance.config.token }, e2, { apiURL: this.instance.requestRouter.endpointFor("ui") }, r2 ? { instrument: false } : {});
    if (fe.localStorage.setItem(Wa, JSON.stringify(i({}, s2, { source: void 0 }))), 2 === this._getToolbarState()) this._callLoadToolbar(s2);
    else if (0 === this._getToolbarState()) {
      var n2;
      this._setToolbarState(1), null == (n2 = Ie.__PosthogExtensions__) || null == n2.loadExternalDependency || n2.loadExternalDependency(this.instance, "toolbar", ((e3) => {
        if (e3) return Ga.error("[Toolbar] Failed to load", e3), void this._setToolbarState(0);
        this._setToolbarState(2), this._callLoadToolbar(s2);
      })), Tr(fe, "turbolinks:load", (() => {
        this._setToolbarState(0), this.loadToolbar(s2);
      }));
    }
    return true;
  }
  _loadEditor(e2) {
    return this.loadToolbar(e2);
  }
  maybeLoadEditor(e2, t2, i2) {
    return void 0 === e2 && (e2 = void 0), void 0 === t2 && (t2 = void 0), void 0 === i2 && (i2 = void 0), this.maybeLoadToolbar(e2, t2, i2);
  }
} };
var gl = i({ experiments: il }, ol);
var vl = i({}, ol, al, ll, ul, cl, dl, hl, _l, pl, gl, { conversations: class {
  constructor(e2) {
    this._isConversationsEnabled = void 0, this._conversationsManager = null, this._isInitializing = false, this._remoteConfig = null, this._instance = e2;
  }
  initialize() {
    this.loadIfEnabled();
  }
  onRemoteConfig(e2) {
    if (!this._instance.config.disable_conversations) {
      var t2 = e2.conversations;
      st(t2) || (at(t2) ? this._isConversationsEnabled = t2 : (this._isConversationsEnabled = t2.enabled, this._remoteConfig = t2), this.loadIfEnabled());
    }
  }
  reset() {
    var e2;
    null == (e2 = this._conversationsManager) || e2.reset(), this._conversationsManager = null, this._isConversationsEnabled = void 0, this._remoteConfig = null;
  }
  loadIfEnabled() {
    if (!(this._conversationsManager || this._isInitializing || this._instance.config.disable_conversations || Cr(this._instance.config) || this._instance.config.cookieless_mode && this._instance.consent.isOptedOut())) {
      var e2 = null == Ie ? void 0 : Ie.__PosthogExtensions__;
      if (e2 && !et(this._isConversationsEnabled) && this._isConversationsEnabled) if (this._remoteConfig && this._remoteConfig.token) {
        this._isInitializing = true;
        try {
          var t2 = e2.initConversations;
          if (t2) return this._completeInitialization(t2), void (this._isInitializing = false);
          var i2 = e2.loadExternalDependency;
          if (!i2) return void this._handleLoadError(ne);
          i2(this._instance, "conversations", ((t3) => {
            t3 || !e2.initConversations ? this._handleLoadError("Could not load conversations script", t3) : this._completeInitialization(e2.initConversations), this._isInitializing = false;
          }));
        } catch (e3) {
          this._handleLoadError("Error initializing conversations", e3), this._isInitializing = false;
        }
      } else rl.error("Conversations enabled but missing token in remote config.");
    }
  }
  _completeInitialization(e2) {
    if (this._remoteConfig) try {
      this._conversationsManager = e2(this._remoteConfig, this._instance), rl.info("Conversations loaded successfully");
    } catch (e3) {
      this._handleLoadError("Error completing conversations initialization", e3);
    }
    else rl.error("Cannot complete initialization: remote config is null");
  }
  _handleLoadError(e2, t2) {
    rl.error(e2, t2), this._conversationsManager = null, this._isInitializing = false;
  }
  show() {
    this._conversationsManager ? this._conversationsManager.show() : rl.warn("Conversations not loaded yet.");
  }
  hide() {
    this._conversationsManager && this._conversationsManager.hide();
  }
  isAvailable() {
    return true === this._isConversationsEnabled && !rt(this._conversationsManager);
  }
  isVisible() {
    var e2, t2;
    return null !== (e2 = null == (t2 = this._conversationsManager) ? void 0 : t2.isVisible()) && void 0 !== e2 && e2;
  }
  sendMessage(e2, i2, r2) {
    var s2 = this;
    return t((function* () {
      return s2._conversationsManager ? s2._conversationsManager.sendMessage(e2, i2, r2) : (rl.warn(sl), null);
    }))();
  }
  getMessages(e2, i2) {
    var r2 = this;
    return t((function* () {
      return r2._conversationsManager ? r2._conversationsManager.getMessages(e2, i2) : (rl.warn(sl), null);
    }))();
  }
  markAsRead(e2) {
    var i2 = this;
    return t((function* () {
      return i2._conversationsManager ? i2._conversationsManager.markAsRead(e2) : (rl.warn(sl), null);
    }))();
  }
  getTickets(e2) {
    var i2 = this;
    return t((function* () {
      return i2._conversationsManager ? i2._conversationsManager.getTickets(e2) : (rl.warn(sl), null);
    }))();
  }
  requestRestoreLink(e2) {
    var i2 = this;
    return t((function* () {
      return i2._conversationsManager ? i2._conversationsManager.requestRestoreLink(e2) : (rl.warn(sl), null);
    }))();
  }
  restoreFromToken(e2) {
    var i2 = this;
    return t((function* () {
      return i2._conversationsManager ? i2._conversationsManager.restoreFromToken(e2) : (rl.warn(sl), null);
    }))();
  }
  restoreFromUrlToken() {
    var e2 = this;
    return t((function* () {
      return e2._conversationsManager ? e2._conversationsManager.restoreFromUrlToken() : (rl.warn(sl), null);
    }))();
  }
  getCurrentTicketId() {
    var e2, t2;
    return null !== (e2 = null == (t2 = this._conversationsManager) ? void 0 : t2.getCurrentTicketId()) && void 0 !== e2 ? e2 : null;
  }
  getWidgetSessionId() {
    var e2, t2;
    return null !== (e2 = null == (t2 = this._conversationsManager) ? void 0 : t2.getWidgetSessionId()) && void 0 !== e2 ? e2 : null;
  }
  _onIdentityChanged() {
    var e2;
    null == (e2 = this._conversationsManager) || e2.setIdentity();
  }
  _onIdentityCleared() {
    var e2;
    null == (e2 = this._conversationsManager) || e2.clearIdentity();
  }
} }, { logs: class {
  constructor(e2) {
    var t2;
    this._isLogsEnabled = false, this._isLoaded = false, this._logger = mr("[logs]"), this._queue = [], this._consoleQueue = [], this._onReconnect = () => {
      var e3, t3;
      null == (e3 = this._core) || e3.onReconnect(), null == (t3 = this._consoleCore) || t3.onReconnect();
    }, this._instance = e2, this._instance && null != (t2 = this._instance.config.logs) && t2.captureConsoleLogs && (this._isLogsEnabled = true), fe && Tr(fe, "online", this._onReconnect);
  }
  _buildCore(e2, t2, i2, r2) {
    var s2, n2 = (function(e3, t3) {
      var i3, r3, s3, n3, o2, a2, l2, u2 = null !== (i3 = null == e3 ? void 0 : e3.flushIntervalMs) && void 0 !== i3 ? i3 : 3e3, c2 = null !== (r3 = null == e3 ? void 0 : e3.maxBufferSize) && void 0 !== r3 ? r3 : 100, d2 = null != t3 && t3.consoleCapture ? void 0 : null !== (s3 = null == e3 ? void 0 : e3.maxLogsPerInterval) && void 0 !== s3 ? s3 : 1e3, _2 = et(d2) ? Math.max(c2, 2048) : Math.max(c2, d2), h2 = null == e3 ? void 0 : e3.resourceAttributes;
      return { serviceName: null !== (n3 = null !== (o2 = null == h2 ? void 0 : h2["service.name"]) && void 0 !== o2 ? o2 : null == e3 ? void 0 : e3.serviceName) && void 0 !== n3 ? n3 : null == t3 ? void 0 : t3.serviceNameDefault, serviceVersion: null !== (a2 = null == h2 ? void 0 : h2["service.version"]) && void 0 !== a2 ? a2 : null == e3 ? void 0 : e3.serviceVersion, environment: null !== (l2 = null == h2 ? void 0 : h2["deployment.environment"]) && void 0 !== l2 ? l2 : null == e3 ? void 0 : e3.environment, resourceAttributes: h2, beforeSend: null == e3 ? void 0 : e3.beforeSend, flushIntervalMs: u2, maxBufferSize: c2, maxQueueSize: _2, maxBatchRecordsPerPost: 100, rateCapWindowMs: u2, maxLogsPerInterval: d2, backgroundFlushBudgetMs: 0, terminationFlushBudgetMs: 0 };
    })(null == (s2 = this._instance) || null == (s2 = s2.config) ? void 0 : s2.logs, i2);
    return [new Oi(this._createHost(e2, t2), n2, this._logger, (() => this._getSdkContext()), ((e3) => e3()), void 0, r2), n2];
  }
  _getCore() {
    var e2, t2, i2 = null == (e2 = this._instance) || null == (e2 = e2.config) ? void 0 : e2.logs;
    return this._core && this._resolvedFrom === i2 || (null == (t2 = this._core) || t2.reset(), this._resolvedFrom = i2, [this._core, this._resolvedConfig] = this._buildCore((() => this._queue), ((e3) => {
      this._queue = e3;
    }))), this._core;
  }
  _getConsoleCore() {
    var e2, t2, i2 = null == (e2 = this._instance) || null == (e2 = e2.config) ? void 0 : e2.logs;
    return this._consoleCore && this._consoleResolvedFrom === i2 || (null == (t2 = this._consoleCore) || t2.reset(), this._consoleResolvedFrom = i2, [this._consoleCore, this._consoleResolvedConfig] = this._buildCore((() => this._consoleQueue), ((e3) => {
      this._consoleQueue = e3;
    }), { serviceNameDefault: "posthog-browser-logs", consoleCapture: true }, nl)), this._consoleCore;
  }
  initialize() {
    this.loadIfEnabled();
  }
  onRemoteConfig(e2) {
    var t2, i2 = null == (t2 = e2.logs) ? void 0 : t2.captureConsoleLogs;
    !st(i2) && i2 && (this._isLogsEnabled = true, this.loadIfEnabled());
  }
  reset() {
    var e2, t2;
    this._queue = [], null == (e2 = this._core) || e2.reset(), this._consoleQueue = [], null == (t2 = this._consoleCore) || t2.reset();
  }
  captureLog(e2) {
    this._getCore().captureLog(e2);
  }
  _captureConsoleLog(e2) {
    this._getConsoleCore().captureLog(e2);
  }
  get logger() {
    return this._capture_logger || (this._capture_logger = { trace: (e2, t2) => this.captureLog({ body: e2, level: "trace", attributes: t2 }), debug: (e2, t2) => this.captureLog({ body: e2, level: "debug", attributes: t2 }), info: (e2, t2) => this.captureLog({ body: e2, level: "info", attributes: t2 }), warn: (e2, t2) => this.captureLog({ body: e2, level: "warn", attributes: t2 }), error: (e2, t2) => this.captureLog({ body: e2, level: "error", attributes: t2 }), fatal: (e2, t2) => this.captureLog({ body: e2, level: "fatal", attributes: t2 }) }), this._capture_logger;
  }
  flushLogs(e2) {
    e2 ? this._flushViaTransport(e2) : (this._core && this._core.flush().catch(((e3) => this._logger.error("PostHog logs flush failed:", e3))), this._consoleCore && this._consoleCore.flush().catch(((e3) => this._logger.error("PostHog logs flush failed:", e3))));
  }
  loadIfEnabled() {
    if (this._isLogsEnabled && !this._isLoaded) {
      var e2 = null == Ie ? void 0 : Ie.__PosthogExtensions__;
      if (e2) {
        var t2 = e2.loadExternalDependency;
        t2 ? t2(this._instance, "logs", ((t3) => {
          var i2;
          t3 || null == (i2 = e2.logs) || !i2.initializeLogs ? this._logger.error("Could not load logs script", t3) : (e2.logs.initializeLogs(this._instance), this._isLoaded = true);
        })) : this._logger.error(ne);
      } else this._logger.error("PostHog Extensions not found.");
    }
  }
  _createHost(e2, t2) {
    var i2 = this._instance;
    return { get isDisabled() {
      return false;
    }, get optedOut() {
      return !i2.is_capturing();
    }, getPersistedProperty: (t3) => t3 === Le.LogsQueue ? e2() : void 0, setPersistedProperty(e3, i3) {
      var r2;
      e3 === Le.LogsQueue && t2(null !== (r2 = i3) && void 0 !== r2 ? r2 : []);
    }, _sendLogsBatch: (e3) => this._sendLogsBatch(e3), getLibraryId: () => n.LIB_NAME, getLibraryVersion: () => n.LIB_VERSION };
  }
  _sendLogsBatch(e2) {
    return new Promise(((t2) => {
      var i2 = false, r2 = (e3) => {
        i2 || (i2 = true, clearTimeout(s2), t2(e3));
      }, s2 = setTimeout((() => r2({ kind: "retry-later", error: new Error("logs request timed out") })), 9e4);
      this._instance._send_request({ method: "POST", url: this._logsUrl(), data: e2, compression: "best-available", batchKey: "logs", fireCallbackOnDrop: true, callback(e3) {
        var t3 = e3.statusCode;
        if (t3 >= 200 && 300 > t3) r2({ kind: "ok" });
        else if (413 === t3) r2({ kind: "too-large" });
        else if (0 !== t3 && 429 !== t3 && 500 > t3) r2({ kind: "fatal", error: new Error("logs request failed with status " + t3) });
        else {
          var i3;
          r2({ kind: "retry-later", error: null !== (i3 = e3.error) && void 0 !== i3 ? i3 : new Error("logs request failed with status " + t3) });
        }
      } });
    }));
  }
  _flushViaTransport(e2) {
    this._queue.length > 0 && this._drainQueueViaTransport(e2, this._queue, this._resolvedConfig, n.LIB_NAME, ((e3) => {
      this._queue = e3;
    })), this._consoleQueue.length > 0 && this._drainQueueViaTransport(e2, this._consoleQueue, this._consoleResolvedConfig, nl, ((e3) => {
      this._consoleQueue = e3;
    }));
  }
  _drainQueueViaTransport(e2, t2, i2, r2, s2) {
    if (0 !== t2.length) {
      var o2 = t2.map(((e3) => e3.record));
      s2([]);
      var a2 = Mi(o2, Ai(i2, n.LIB_NAME, n.LIB_VERSION), r2, n.LIB_VERSION);
      this._instance._send_request({ method: "POST", url: this._logsUrl(), data: a2, compression: "best-available", batchKey: "logs", transport: e2 });
    }
  }
  _logsUrl() {
    return this._instance.requestRouter.endpointFor("api", "/i/v1/logs") + "?token=" + encodeURIComponent(this._instance.config.token);
  }
  _getSdkContext() {
    var e2, t2 = {};
    if (t2.distinctId = this._instance.get_distinct_id(), this._instance.sessionManager) {
      var { sessionId: i2, windowId: r2, sessionStartTimestamp: s2, lastActivityTimestamp: n2 } = this._instance.sessionManager.checkAndGetSessionAndWindowId(true);
      t2.sessionId = i2, t2.windowId = r2, st(s2) || (t2.sessionStartTimestamp = s2), st(n2) || (t2.lastActivityTimestamp = n2);
    }
    if (null != Ie && null != (e2 = Ie.location) && e2.href && (t2.currentUrl = this._instance.config.disable_capture_url_hashes ? Pi(Ie.location.href) : Ie.location.href), this._instance.featureFlags) {
      var o2 = this._instance.featureFlags.getFlags();
      o2 && o2.length > 0 && (t2.activeFeatureFlags = o2);
    }
    return t2;
  }
} });
ga.__defaultExtensionClasses = i({}, vl);
var fl = (function() {
  n.SDK_DIST_CHANNEL = "npm";
  var e2 = ia[ua] = new ga();
  return (function() {
    function e3() {
      e3.done || (e3.done = true, ca = false, br(ia, (function(e4) {
        e4._dom_loaded();
      })));
    }
    null != be && be.addEventListener ? "complete" === be.readyState ? e3() : Tr(be, "DOMContentLoaded", e3, { capture: false }) : fe && fr.error("Browser doesn't support `document.addEventListener` so PostHog couldn't be initialized");
  })(), e2;
})();

// ../../analytics/extensionIdentity.js
function extensionId() {
  try {
    return chrome.runtime.id ?? null;
  } catch {
    return null;
  }
}
function extensionVersion2() {
  try {
    return chrome.runtime.getManifest().version;
  } catch {
    return "unknown";
  }
}
async function buildStandardEventProperties(config) {
  const [attribution, sessionId] = await Promise.all([
    getInstallMetadata(),
    getSessionId()
  ]);
  const props = {
    app_key: config.appKey,
    product: config.product,
    extension_id: extensionId(),
    extension_version: extensionVersion2(),
    install_id: attribution.install_id,
    installed_at: attribution.installed_at,
    installed_at_estimated: attribution.installed_at_estimated,
    first_extension_version: attribution.first_extension_version,
    days_since_install: attribution.days_since_install,
    session_id: sessionId,
    platform: "chrome_extension",
    environment: config.environment
  };
  if (config.appName) {
    props.app_name = config.appName;
  }
  return props;
}

// src/analytics.js
var APP_KEY = "image_resizer_pro";
var PRODUCT = "ImageResizer";
var APP_NAME = "Image Resizer Extension";
var DISTINCT_ID_KEY = "imageResizerPosthogDistinctId";
var initialized = false;
var initPromise = null;
function devLog(...args) {
  if (false) {
    console.log("[Image Resizer Analytics]", ...args);
  }
}
function devError(...args) {
  if (false) {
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
    environment: "production"
  };
}
function initAnalytics() {
  if (initPromise) return initPromise;
  initPromise = (async () => {
    const apiKey = "phc_qehuetKPrvabKezGmQSNJQXD8NGv2htMWq5sqix6JSDp";
    const apiHost = "https://us.i.posthog.com";
    const environment = "production";
    if (!apiKey) {
      if (environment === "development") {
        console.warn("[Image Resizer Analytics] POSTHOG_API_KEY missing \u2014 analytics disabled.");
      }
      return;
    }
    const distinctId = await getDistinctId();
    devLog("init starting", { apiHost, distinctId });
    fl.init(apiKey, {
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
        "$title"
      ],
      before_send: stripSensitiveProperties
    });
    fl.register(await buildStandardEventProperties(await identityConfig()));
    initialized = true;
    devLog("init complete");
  })().catch((err) => {
    initPromise = null;
    devError("init failed", err);
    throw err;
  });
  return initPromise;
}
async function track(eventName, properties = {}) {
  await initAnalytics();
  if (!initialized) {
    devLog("track skipped (not initialized)", eventName);
    return;
  }
  const payload = {
    ...await buildStandardEventProperties(await identityConfig()),
    ...properties
  };
  try {
    devLog("capture", eventName, payload);
    fl.capture(eventName, payload, { send_instantly: true });
  } catch (err) {
    devError("capture failed", eventName, err);
    throw err;
  }
}
async function identifyUser(email) {
  const normalized = normalizeEmail(email);
  if (!normalized) return;
  await initAnalytics();
  if (!initialized) {
    devLog("identify skipped (not initialized)");
    return;
  }
  const anonymousId = await getDistinctId();
  const currentId = fl.get_distinct_id();
  try {
    if (currentId && currentId !== normalized && currentId === anonymousId) {
      fl.alias(normalized, anonymousId);
    }
    fl.identify(normalized, { email: normalized });
    await new Promise((resolve) => {
      chrome.storage.local.set({ [DISTINCT_ID_KEY]: normalized }, resolve);
    });
    devLog("identified user", normalized);
  } catch (err) {
    devError("identify failed", err);
    throw err;
  }
}

// src/backgroundApp.js
chrome.sidePanel.setPanelBehavior({ openPanelOnActionClick: true }).catch((error) => console.error(error));

// src/background.js
initAnalytics();
registerInstallAnalytics(track);
chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (!message || message.type !== "imageresizer_analytics") return;
  if (message.action === "identify") {
    identifyUser(message.email).then(() => sendResponse({ ok: true })).catch((err) => sendResponse({ ok: false, error: String(err) }));
    return true;
  }
  const event = message.event;
  const properties = message.properties && typeof message.properties === "object" ? message.properties : {};
  track(event, properties).then(() => sendResponse({ ok: true })).catch((err) => sendResponse({ ok: false, error: String(err) }));
  return true;
});
//# sourceMappingURL=service-worker.js.map
