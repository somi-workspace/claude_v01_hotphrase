/*
 * Hotphrase content script: watches typing in editable fields and expands shortcuts.
 * Runs entirely locally. Never reads or sends page content anywhere.
 */
(function () {
  'use strict';
  if (window.__hotphraseLoaded) return;
  window.__hotphraseLoaded = true;

  const E = globalThis.HotphraseEngine;
  const L = globalThis.HotphraseLicense;
  const LANG = (navigator.language || 'en').toLowerCase().startsWith('ko') ? 'ko' : 'en';

  const state = { snippets: [], active: [], settings: { enabled: true, disabledSites: [] }, pro: false };
  let inserting = false;
  let modalOpen = false;

  const TEXT_INPUT_TYPES = new Set(['text', 'search', 'email', 'url', 'tel', '']);

  function recompute() {
    state.active = E.activeSnippets(state.snippets, state.pro);
  }

  function load() {
    try {
      chrome.storage.local.get(['snippets', 'settings', 'license'], (r) => {
        if (chrome.runtime.lastError) return;
        state.snippets = Array.isArray(r.snippets) ? r.snippets : [];
        state.settings = Object.assign({ enabled: true, disabledSites: [] }, r.settings || {});
        state.pro = L.isPro(r.license);
        recompute();
      });
    } catch (e) {
      /* extension context invalidated (after update) — stay inert */
    }
  }
  load();
  try {
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area !== 'local') return;
      if (changes.snippets || changes.settings || changes.license) load();
    });
  } catch (e) { /* ignore */ }

  function siteDisabled() {
    const host = location.hostname;
    return (state.settings.disabledSites || []).some((d) => d && (host === d || host.endsWith('.' + d)));
  }

  function editableTarget(ev) {
    const path = ev.composedPath ? ev.composedPath() : [ev.target];
    const el = path[0];
    if (!el || el.nodeType !== 1) return null;
    if (el.closest && el.closest('[data-hotphrase-off]')) return null; // opt-out (e.g. our own editor)
    if (el.tagName === 'TEXTAREA') return { kind: 'field', el };
    if (el.tagName === 'INPUT') {
      const type = (el.getAttribute('type') || '').toLowerCase();
      return TEXT_INPUT_TYPES.has(type) ? { kind: 'field', el } : null;
    }
    if (el.isContentEditable) return { kind: 'ce', el };
    return null;
  }

  // ---------- reading the text before the caret ----------
  function fieldContext(el) {
    const end = el.selectionEnd;
    if (end == null || el.selectionStart !== end) return null;
    return { textBefore: el.value.slice(Math.max(0, end - 200), end), end };
  }

  function ceContext() {
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0 || !sel.isCollapsed) return null;
    const node = sel.anchorNode;
    if (!node || node.nodeType !== 3) return null;
    const offset = sel.anchorOffset;
    return { textBefore: node.data.slice(Math.max(0, offset - 200), offset), node, offset };
  }

  // ---------- inserting ----------
  function insertIntoField(el, start, end, text, cursor) {
    el.focus();
    el.setSelectionRange(start, end);
    let ok = false;
    try { ok = document.execCommand('insertText', false, text); } catch (e) { ok = false; }
    if (!ok || el.value.slice(start, start + text.length) !== text) {
      // Fallback for fields that block execCommand.
      el.setRangeText(text, start, el.selectionEnd, 'end');
      el.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: text }));
    }
    // Inputs (single line) drop newlines; compute the real inserted length.
    const insertedLen = el.tagName === 'INPUT' ? text.replace(/[\r\n]/g, '').length : text.length;
    const before = el.tagName === 'INPUT' ? text.slice(0, cursor).replace(/[\r\n]/g, '').length : cursor;
    const pos = start + Math.min(before, insertedLen);
    el.setSelectionRange(pos, pos);
  }

  function insertIntoCE(range, text, cursor) {
    const sel = window.getSelection();
    sel.removeAllRanges();
    sel.addRange(range);
    const lines = text.split('\n');
    lines.forEach((line, i) => {
      if (i > 0) document.execCommand('insertLineBreak');
      if (line) document.execCommand('insertText', false, line);
    });
    const back = text.length - cursor;
    for (let i = 0; i < back; i++) sel.modify('move', 'backward', 'character');
  }

  function doExpand(target, snippet, ctx, values) {
    const r = E.render(snippet.body, { lang: LANG, values, allowFields: state.pro });
    inserting = true;
    try {
      if (target.kind === 'field') {
        insertIntoField(target.el, ctx.start, ctx.end, r.text, r.cursor);
      } else {
        target.el.focus();
        insertIntoCE(ctx.range, r.text, r.cursor);
      }
    } finally {
      inserting = false;
    }
    try { chrome.runtime.sendMessage({ type: 'expanded' }); } catch (e) { /* ignore */ }
  }

  function check(ev) {
    if (inserting || modalOpen) return;
    if (!state.settings.enabled || !state.active.length) return;
    if (ev.isComposing) return; // Korean/Japanese IME still composing: wait for compositionend
    const target = editableTarget(ev);
    if (!target) return;
    if (siteDisabled()) return;

    let info;
    let ctx;
    if (target.kind === 'field') {
      info = fieldContext(target.el);
      if (!info) return;
    } else {
      info = ceContext();
      if (!info) return;
    }
    const snippet = E.findMatch(info.textBefore, state.active);
    if (!snippet) return;
    const len = snippet.shortcut.length;
    if (target.kind === 'field') {
      ctx = { start: info.end - len, end: info.end };
    } else {
      const range = document.createRange();
      range.setStart(info.node, info.offset - len);
      range.setEnd(info.node, info.offset);
      ctx = { range };
    }

    const fields = state.pro ? E.parseFields(snippet.body) : [];
    if (fields.length) {
      openForm(snippet, fields, (values) => {
        if (values) doExpand(target, snippet, ctx, values);
        else target.el.focus();
      });
    } else {
      doExpand(target, snippet, ctx, {});
    }
  }

  document.addEventListener('input', check, true);
  document.addEventListener(
    'compositionend',
    (ev) => {
      // The last input event of a composition still has isComposing=true, so check once the
      // composition is committed. composedPath() is only valid during dispatch: capture it now.
      const path = ev.composedPath ? ev.composedPath() : [ev.target];
      setTimeout(() => check({ composedPath: () => path, isComposing: false }), 0);
    },
    true
  );

  // ---------- fill-in form (Pro) ----------
  function openForm(snippet, fields, done) {
    modalOpen = true;
    const host = document.createElement('div');
    host.setAttribute('data-hotphrase', 'form');
    host.style.cssText = 'all:initial;position:fixed;inset:0;z-index:2147483647;';
    const root = host.attachShadow({ mode: 'closed' });
    const T = LANG === 'ko'
      ? { title: '빈칸 채우기', ok: '입력', cancel: '취소' }
      : { title: 'Fill in the blanks', ok: 'Insert', cancel: 'Cancel' };
    root.innerHTML = `
      <style>
        .bg{position:fixed;inset:0;background:rgba(15,23,42,.35);display:flex;align-items:center;justify-content:center;font:14px/1.5 system-ui,-apple-system,"Apple SD Gothic Neo","Malgun Gothic",sans-serif}
        form{background:#fff;color:#0f172a;border-radius:14px;padding:20px;width:min(360px,92vw);box-shadow:0 20px 50px rgba(0,0,0,.25)}
        h2{font-size:15px;margin:0 0 4px} p{margin:0 0 12px;color:#64748b;font-size:12px}
        label{display:block;font-size:12px;font-weight:600;margin:10px 0 4px}
        input{box-sizing:border-box;width:100%;padding:9px 10px;border:1px solid #cbd5e1;border-radius:8px;font:inherit}
        input:focus{outline:2px solid #6d28d9;outline-offset:0;border-color:#6d28d9}
        .row{display:flex;gap:8px;justify-content:flex-end;margin-top:16px}
        button{font:inherit;padding:8px 14px;border-radius:8px;border:1px solid #cbd5e1;background:#fff;cursor:pointer}
        button[type=submit]{background:#6d28d9;border-color:#6d28d9;color:#fff;font-weight:600}
      </style>
      <div class="bg"><form><h2></h2><p></p><div class="fields"></div>
      <div class="row"><button type="button" class="cancel"></button><button type="submit"></button></div></form></div>`;
    root.querySelector('h2').textContent = T.title;
    root.querySelector('p').textContent = snippet.title || snippet.shortcut;
    root.querySelector('.cancel').textContent = T.cancel;
    root.querySelector('[type=submit]').textContent = T.ok;
    const box = root.querySelector('.fields');
    fields.forEach((f, i) => {
      const lab = document.createElement('label');
      lab.textContent = f.label;
      const inp = document.createElement('input');
      inp.value = f.def || '';
      inp.dataset.label = f.label;
      inp.id = 'f' + i;
      lab.htmlFor = inp.id;
      box.append(lab, inp);
    });
    const finish = (values) => {
      host.remove();
      modalOpen = false;
      done(values);
    };
    root.querySelector('form').addEventListener('submit', (e) => {
      e.preventDefault();
      const values = {};
      root.querySelectorAll('input').forEach((i) => { values[i.dataset.label] = i.value; });
      finish(values);
    });
    root.querySelector('.cancel').addEventListener('click', () => finish(null));
    root.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Escape') finish(null);
    });
    (document.body || document.documentElement).appendChild(host);
    const first = root.querySelector('input');
    if (first) { first.focus(); first.select(); }
  }
})();
