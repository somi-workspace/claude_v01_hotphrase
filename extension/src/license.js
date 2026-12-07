/*
 * License handling (Polar.sh license keys). Shared by background + options page.
 * Polar is the merchant of record; we only store the key and the last validation result
 * in chrome.storage.local. No personal data is sent anywhere except the key itself.
 */
(function (root) {
  'use strict';

  const CONFIG = {
    // TODO(owner): fill after creating the Polar organization & product. See docs/owner-todo.md
    POLAR_ORGANIZATION_ID: 'REPLACE_WITH_POLAR_ORG_ID',
    CHECKOUT_URL: 'https://hotphrase.app/#pricing',
    API_BASE: 'https://api.polar.sh',
    REVALIDATE_MS: 14 * 24 * 60 * 60 * 1000, // re-check every 14 days
    OFFLINE_GRACE_MS: 45 * 24 * 60 * 60 * 1000, // keep Pro if Polar is unreachable
  };

  function isPro(license, now) {
    if (!license || license.status !== 'granted') return false;
    const t = now || Date.now();
    if (license.expiresAt && Date.parse(license.expiresAt) < t) return false;
    if (license.validatedAt && t - license.validatedAt > CONFIG.OFFLINE_GRACE_MS) return false;
    return true;
  }

  function needsRevalidation(license, now) {
    if (!license || !license.key) return false;
    return (now || Date.now()) - (license.validatedAt || 0) > CONFIG.REVALIDATE_MS;
  }

  function normalizeKey(key) {
    return String(key || '').trim().slice(0, 200);
  }

  /**
   * Validate a key against Polar's public customer-portal endpoint.
   * Returns {status:'granted'|'invalid'|'revoked'|'disabled'|'error', ...}
   * 'error' = network/server problem (caller should keep the previous state).
   */
  async function validateWithPolar(key, fetchImpl, apiBase) {
    const k = normalizeKey(key);
    if (!k) return { status: 'invalid', reason: 'empty' };
    const f = fetchImpl || fetch;
    let res;
    try {
      res = await f((apiBase || CONFIG.API_BASE) + '/v1/customer-portal/license-keys/validate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ key: k, organization_id: CONFIG.POLAR_ORGANIZATION_ID }),
      });
    } catch (e) {
      return { status: 'error', reason: 'network' };
    }
    if (res.status === 404 || res.status === 422 || res.status === 400) {
      return { status: 'invalid', reason: 'not_found' };
    }
    if (!res.ok) return { status: 'error', reason: 'http_' + res.status };
    let data;
    try {
      data = await res.json();
    } catch (e) {
      return { status: 'error', reason: 'bad_json' };
    }
    const status = data && typeof data.status === 'string' ? data.status : 'invalid';
    if (status === 'granted' && data.expires_at && Date.parse(data.expires_at) < Date.now()) {
      return { status: 'invalid', reason: 'expired' };
    }
    return {
      status: status === 'granted' ? 'granted' : status,
      expiresAt: (data && data.expires_at) || null,
    };
  }

  /** Merge a validation result into the stored license object. */
  function applyResult(prev, key, result, now) {
    const t = now || Date.now();
    if (result.status === 'error') {
      // Unreachable: keep previous decision (offline grace handled by isPro).
      return Object.assign({}, prev || {}, { key: normalizeKey(key), lastError: result.reason, checkedAt: t });
    }
    return {
      key: normalizeKey(key),
      status: result.status,
      expiresAt: result.expiresAt || null,
      validatedAt: t,
      checkedAt: t,
      lastError: null,
    };
  }

  const api = { CONFIG, isPro, needsRevalidation, normalizeKey, validateWithPolar, applyResult };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.HotphraseLicense = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
