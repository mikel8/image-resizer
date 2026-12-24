var extensionInstallStorage = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // ../../analytics/extensionInstallStorage.js
  var extensionInstallStorage_exports = {};
  __export(extensionInstallStorage_exports, {
    FIRST_VERSION_KEY: () => FIRST_VERSION_KEY,
    INSTALLED_AT_ESTIMATED_KEY: () => INSTALLED_AT_ESTIMATED_KEY,
    INSTALLED_AT_KEY: () => INSTALLED_AT_KEY,
    INSTALL_ID_KEY: () => INSTALL_ID_KEY,
    SESSION_ID_KEY: () => SESSION_ID_KEY,
    buildAttributionFields: () => buildAttributionFields,
    daysSinceInstall: () => daysSinceInstall,
    ensureInstallMetadata: () => ensureInstallMetadata,
    extensionVersion: () => extensionVersion,
    getInstallId: () => getInstallId,
    getInstallMetadata: () => getInstallMetadata,
    getSessionId: () => getSessionId,
    handleOnInstalled: () => handleOnInstalled,
    registerInstallAnalytics: () => registerInstallAnalytics,
    startExtensionSession: () => startExtensionSession
  });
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
    const ms = Date.now() - installed.getTime();
    return Math.max(0, Math.floor(ms / (24 * 60 * 60 * 1e3)));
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
  function getInstallId() {
    return ensureInstallMetadata().then((fields) => fields.install_id);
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
  return __toCommonJS(extensionInstallStorage_exports);
})();
