/*
 * Hotphrase core engine — pure functions, no DOM access.
 * Loaded as a classic script in the extension (attaches to globalThis.HotphraseEngine)
 * and via require() in Node unit tests.
 */
(function (root) {
  'use strict';

  const FREE_SNIPPET_LIMIT = 15;
  const MAX_SHORTCUT_LENGTH = 32;
  const MAX_BODY_LENGTH = 20000;

  // Characters that may precede a shortcut (start of text, whitespace, opening punctuation).
  const BOUNDARY_RE = /[\s([{"'“‘<>]/;

  function isBoundary(ch) {
    return ch === undefined || ch === '' || BOUNDARY_RE.test(ch);
  }

  /**
   * Find the snippet whose shortcut ends the given text.
   * Longest shortcut wins so "/addr2" beats "/addr" when both could match.
   */
  function findMatch(textBefore, snippets) {
    if (!textBefore || !Array.isArray(snippets)) return null;
    let best = null;
    for (const s of snippets) {
      const sc = s && s.shortcut;
      if (!sc || !textBefore.endsWith(sc)) continue;
      const prev = textBefore[textBefore.length - sc.length - 1];
      if (!isBoundary(prev)) continue;
      if (!best || sc.length > best.shortcut.length) best = s;
    }
    return best;
  }

  /** Snippets that are usable for the given plan (free plan: first N by creation). */
  function activeSnippets(snippets, isPro) {
    if (!Array.isArray(snippets)) return [];
    if (isPro) return snippets;
    return snippets
      .slice()
      .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0))
      .slice(0, FREE_SNIPPET_LIMIT);
  }

  function validateShortcut(shortcut, snippets, selfId) {
    const errors = [];
    const sc = (shortcut || '').trim();
    if (!sc) errors.push('empty');
    if (sc.length > MAX_SHORTCUT_LENGTH) errors.push('too_long');
    if (/\s/.test(shortcut || '')) errors.push('whitespace');
    const others = (snippets || []).filter((s) => s.id !== selfId);
    if (others.some((s) => s.shortcut === sc)) errors.push('duplicate');
    const warnings = [];
    // A shortcut that is a prefix of another fires first and hides the longer one.
    const prefixOf = others.find((s) => s.shortcut !== sc && s.shortcut.startsWith(sc));
    const hasPrefix = others.find((s) => s.shortcut !== sc && sc.startsWith(s.shortcut));
    if (prefixOf) warnings.push({ code: 'prefix_of', other: prefixOf.shortcut });
    if (hasPrefix) warnings.push({ code: 'has_prefix', other: hasPrefix.shortcut });
    return { ok: errors.length === 0, errors, warnings };
  }

  // ---------- template rendering ----------
  // Supported tokens:
  //   {date} {date:FORMAT} {date+3} {date-1:FORMAT} {time} {time:FORMAT}
  //   {cursor}  {input:Label}  {input:Label=default}
  //   {{ and }} produce literal braces.
  const TOKEN_RE = /\{\{|\}\}|\{(date|time|cursor|input)([+-]\d{1,4})?(?::([^{}]*))?\}/g;

  const WEEKDAYS = {
    ko: ['일', '월', '화', '수', '목', '금', '토'],
    en: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
  };

  function pad(n, w) {
    return String(n).padStart(w || 2, '0');
  }

  function formatDate(d, fmt, lang) {
    const days = WEEKDAYS[lang] || WEEKDAYS.en;
    return fmt.replace(/YYYY|YY|MM|M|DD|D|HH|H|mm|ss|ddd/g, (t) => {
      switch (t) {
        case 'YYYY': return String(d.getFullYear());
        case 'YY': return String(d.getFullYear()).slice(-2);
        case 'MM': return pad(d.getMonth() + 1);
        case 'M': return String(d.getMonth() + 1);
        case 'DD': return pad(d.getDate());
        case 'D': return String(d.getDate());
        case 'HH': return pad(d.getHours());
        case 'H': return String(d.getHours());
        case 'mm': return pad(d.getMinutes());
        case 'ss': return pad(d.getSeconds());
        case 'ddd': return days[d.getDay()];
        default: return t;
      }
    });
  }

  function parseInputArg(arg) {
    const raw = (arg || '').trim();
    const eq = raw.indexOf('=');
    if (eq === -1) return { label: raw, def: '' };
    return { label: raw.slice(0, eq).trim(), def: raw.slice(eq + 1) };
  }

  /** Unique fill-in fields in order of appearance. */
  function parseFields(body) {
    const fields = [];
    const seen = new Set();
    String(body || '').replace(TOKEN_RE, (m, kind, offset, arg) => {
      if (kind === 'input') {
        const f = parseInputArg(arg);
        if (f.label && !seen.has(f.label)) {
          seen.add(f.label);
          fields.push(f);
        }
      }
      return m;
    });
    return fields;
  }

  /**
   * Render a snippet body.
   * @param {string} body
   * @param {{now?: Date, lang?: string, values?: Object<string,string>, allowFields?: boolean}} ctx
   * @returns {{text: string, cursor: number}} cursor = caret offset inside text
   */
  function render(body, ctx) {
    const opts = ctx || {};
    const now = opts.now instanceof Date ? opts.now : new Date();
    const lang = opts.lang === 'ko' ? 'ko' : 'en';
    const values = opts.values || {};
    const allowFields = opts.allowFields !== false;
    let out = '';
    let cursor = -1;
    let last = 0;
    const src = String(body || '');
    TOKEN_RE.lastIndex = 0;
    let m;
    while ((m = TOKEN_RE.exec(src)) !== null) {
      out += src.slice(last, m.index);
      last = m.index + m[0].length;
      if (m[0] === '{{') { out += '{'; continue; }
      if (m[0] === '}}') { out += '}'; continue; }
      const kind = m[1];
      const offset = m[2] ? parseInt(m[2], 10) : 0;
      const arg = m[3];
      if (kind === 'date' || kind === 'time') {
        const d = new Date(now.getTime());
        if (offset) d.setDate(d.getDate() + offset);
        const fmt = arg && arg.trim() ? arg : kind === 'date' ? 'YYYY-MM-DD' : 'HH:mm';
        out += formatDate(d, fmt, lang);
      } else if (kind === 'cursor') {
        if (cursor === -1) cursor = out.length;
      } else if (kind === 'input') {
        if (allowFields) {
          const f = parseInputArg(arg);
          const v = Object.prototype.hasOwnProperty.call(values, f.label) ? values[f.label] : f.def;
          out += String(v == null ? '' : v);
        }
      }
    }
    out += src.slice(last);
    return { text: out, cursor: cursor === -1 ? out.length : cursor };
  }

  /** Normalise imported data (backup files) — drops anything malformed. */
  function sanitizeImport(data) {
    const list = Array.isArray(data) ? data : data && Array.isArray(data.snippets) ? data.snippets : null;
    if (!list) throw new Error('invalid_format');
    const out = [];
    const seen = new Set();
    const t = Date.now();
    list.forEach((s, i) => {
      if (!s || typeof s.shortcut !== 'string' || typeof s.body !== 'string') return;
      const shortcut = s.shortcut.trim().slice(0, MAX_SHORTCUT_LENGTH);
      if (!shortcut || /\s/.test(shortcut) || seen.has(shortcut)) return;
      seen.add(shortcut);
      out.push({
        id: newId(),
        shortcut,
        title: typeof s.title === 'string' ? s.title.slice(0, 200) : '',
        body: s.body.slice(0, MAX_BODY_LENGTH),
        createdAt: t + i,
        updatedAt: t + i,
      });
    });
    return out;
  }

  function newId() {
    return 's_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  }

  const api = {
    FREE_SNIPPET_LIMIT,
    MAX_SHORTCUT_LENGTH,
    MAX_BODY_LENGTH,
    isBoundary,
    findMatch,
    activeSnippets,
    validateShortcut,
    parseFields,
    render,
    formatDate,
    sanitizeImport,
    newId,
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.HotphraseEngine = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
