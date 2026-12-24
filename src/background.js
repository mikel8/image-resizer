import { registerInstallAnalytics } from "../../../analytics/extensionInstallStorage.js";
import { initAnalytics, identifyUser, track } from "./analytics.js";
import "./backgroundApp.js";

initAnalytics();
registerInstallAnalytics(track);

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (!message || message.type !== "imageresizer_analytics") return;

  if (message.action === "identify") {
    identifyUser(message.email)
      .then(() => sendResponse({ ok: true }))
      .catch((err) => sendResponse({ ok: false, error: String(err) }));
    return true;
  }

  const event = message.event;
  const properties =
    message.properties && typeof message.properties === "object"
      ? message.properties
      : {};

  track(event, properties)
    .then(() => sendResponse({ ok: true }))
    .catch((err) => sendResponse({ ok: false, error: String(err) }));

  return true;
});
