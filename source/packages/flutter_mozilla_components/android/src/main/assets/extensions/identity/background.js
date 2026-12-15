// WebLibre Lite changelog
// v0.5.0: new. Keeps one identity per container, registers a content script
// per container with the identity baked in, and rewrites User-Agent and
// Accept-Language request headers per container.
"use strict";

const CONTAINER_PREFIX = "firefox-container-";
const port = browser.runtime.connectNative("eshaIdentity");

let identities = {};
let registered = [];
let injectSource = null;

function contextIdOf(cookieStoreId) {
  if (typeof cookieStoreId !== "string") return null;
  return cookieStoreId.startsWith(CONTAINER_PREFIX)
    ? cookieStoreId.substring(CONTAINER_PREFIX.length)
    : null;
}

async function loadInjectSource() {
  if (injectSource === null) {
    const response = await fetch(browser.runtime.getURL("inject.js"));
    injectSource = await response.text();
  }
  return injectSource;
}

async function applyIdentities() {
  for (const handle of registered) {
    try {
      await handle.unregister();
    } catch (e) {
      console.warn("identity: unregister failed", e);
    }
  }
  registered = [];

  const source = await loadInjectSource();
  for (const [contextId, cfg] of Object.entries(identities)) {
    if (!cfg || cfg.enabled === false) continue;
    const code =
      "(function(){const __IDENTITY__=" + JSON.stringify(cfg) + ";" + source + "})();";
    try {
      const handle = await browser.contentScripts.register({
        matches: ["<all_urls>"],
        js: [{ code }],
        runAt: "document_start",
        allFrames: true,
        matchAboutBlank: true,
        cookieStoreId: CONTAINER_PREFIX + contextId,
      });
      registered.push(handle);
    } catch (e) {
      console.error("identity: register failed for " + contextId, e);
    }
  }
}

async function setAll(next) {
  identities = next && typeof next === "object" ? next : {};
  await browser.storage.local.set({ identities });
  await applyIdentities();
}

port.onMessage.addListener((message) => {
  if (message && message.action === "setAll") {
    setAll(message.args && message.args.identities).catch((e) =>
      console.error("identity: setAll failed", e),
    );
  }
});

browser.webRequest.onBeforeSendHeaders.addListener(
  (details) => {
    const cfg = identities[contextIdOf(details.cookieStoreId)];
    if (!cfg || cfg.enabled === false) return {};
    const headers = details.requestHeaders.filter((h) => {
      const name = h.name.toLowerCase();
      if (name === "user-agent" && cfg.ua) return false;
      if (name === "accept-language" && cfg.acceptLanguage) return false;
      return true;
    });
    if (cfg.ua) headers.push({ name: "User-Agent", value: cfg.ua });
    if (cfg.acceptLanguage) {
      headers.push({ name: "Accept-Language", value: cfg.acceptLanguage });
    }
    return { requestHeaders: headers };
  },
  { urls: ["<all_urls>"] },
  ["blocking", "requestHeaders"],
);

browser.storage.local.get("identities").then((stored) => {
  if (Object.keys(identities).length === 0 && stored && stored.identities) {
    identities = stored.identities;
    applyIdentities().catch((e) => console.error("identity: restore failed", e));
  }
});
