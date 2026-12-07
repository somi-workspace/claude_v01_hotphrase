/* Hotphrase service worker: first-run setup, license validation, usage counter. */
importScripts('engine.js', 'license.js', 'defaults.js');

const L = self.HotphraseLicense;

// Test hook: only honoured for unpacked (developer) installs, which have no update_url.
async function apiBase() {
  if (chrome.runtime.getManifest().update_url) return undefined;
  const r = await chrome.storage.local.get('__devApiBase');
  return r.__devApiBase || undefined;
}

chrome.runtime.onInstalled.addListener(async (details) => {
  if (details.reason !== 'install') return;
  const lang = (chrome.i18n.getUILanguage() || 'en').toLowerCase().startsWith('ko') ? 'ko' : 'en';
  const existing = await chrome.storage.local.get(['snippets']);
  if (!Array.isArray(existing.snippets) || existing.snippets.length === 0) {
    await chrome.storage.local.set({
      snippets: self.HotphraseDefaults.build(lang),
      settings: { enabled: true, disabledSites: [] },
      stats: { expansions: 0, installedAt: Date.now() },
    });
  }
  chrome.tabs.create({ url: chrome.runtime.getURL('options.html#welcome') });
});

async function validate(key) {
  const { license } = await chrome.storage.local.get('license');
  const result = await L.validateWithPolar(key, fetch, await apiBase());
  const next = L.applyResult(license, key, result);
  await chrome.storage.local.set({ license: next });
  return { result, license: next, pro: L.isPro(next) };
}

async function revalidateIfNeeded() {
  const { license } = await chrome.storage.local.get('license');
  if (L.needsRevalidation(license)) await validate(license.key);
}
chrome.runtime.onStartup.addListener(revalidateIfNeeded);

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg || typeof msg.type !== 'string') return false;
  if (msg.type === 'validateLicense') {
    // Only our own extension pages may trigger validation.
    if (sender.id !== chrome.runtime.id || (sender.url && !sender.url.startsWith(chrome.runtime.getURL('')))) return false;
    validate(msg.key).then(sendResponse, () => sendResponse({ result: { status: 'error' } }));
    return true;
  }
  if (msg.type === 'expanded') {
    chrome.storage.local.get('stats').then(({ stats }) => {
      const s = stats || { expansions: 0 };
      s.expansions = (s.expansions || 0) + 1;
      chrome.storage.local.set({ stats: s });
    });
    return false;
  }
  return false;
});
