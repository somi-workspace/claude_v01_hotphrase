(function () {
  'use strict';
  const E = HotphraseEngine, L = HotphraseLicense, I = HotphraseI18n, t = I.t;
  I.apply();
  const $ = (id) => document.getElementById(id);

  let snippets = [];
  let license = null;
  let pro = false;
  let settings = { enabled: true, disabledSites: [] };
  let editingId = null;

  function toast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.add('is-on');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.remove('is-on'), 1600);
  }

  // ---------- tabs ----------
  function showTab() {
    const hash = (location.hash || '#snippets').slice(1);
    const tab = hash === 'welcome' ? 'snippets' : hash;
    $('welcome').hidden = hash !== 'welcome';
    document.querySelectorAll('[data-panel]').forEach((p) => { p.hidden = p.dataset.panel !== tab; });
    document.querySelectorAll('[data-tab]').forEach((a) => a.classList.toggle('is-on', a.dataset.tab === tab));
    if (hash === 'welcome') setTimeout(() => $('tryBox').focus(), 50);
  }
  window.addEventListener('hashchange', showTab);

  // ---------- data ----------
  async function load() {
    const r = await chrome.storage.local.get(['snippets', 'license', 'settings', 'stats']);
    snippets = Array.isArray(r.snippets) ? r.snippets : [];
    license = r.license || null;
    pro = L.isPro(license);
    settings = Object.assign({ enabled: true, disabledSites: [] }, r.settings || {});
    $('plan').textContent = pro ? t('proBadge') : t('freeBadge');
    $('plan').classList.toggle('badge--pro', pro);
    $('sites').value = (settings.disabledSites || []).join('\n');
    $('stats').textContent = t('expansions', { n: (r.stats && r.stats.expansions) || 0 });
    renderLicense();
    renderList();
  }

  function saveSnippets() {
    return chrome.storage.local.set({ snippets });
  }

  // ---------- list ----------
  function renderList() {
    const q = $('q').value.trim().toLowerCase();
    const active = new Set(E.activeSnippets(snippets, pro).map((s) => s.id));
    const list = $('list');
    list.textContent = '';
    snippets
      .slice()
      .sort((a, b) => (a.createdAt || 0) - (b.createdAt || 0))
      .filter((s) => !q || (s.shortcut + ' ' + (s.title || '') + ' ' + s.body).toLowerCase().includes(q))
      .forEach((s) => {
        const li = document.createElement('li');
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'slist__item' + (s.id === editingId ? ' is-on' : '') + (active.has(s.id) ? '' : ' is-locked');
        b.dataset.id = s.id;
        const code = document.createElement('code');
        code.textContent = s.shortcut;
        const span = document.createElement('span');
        span.textContent = s.title || s.body.slice(0, 50);
        b.append(code, span);
        if (!active.has(s.id)) b.title = t('overLimit');
        b.addEventListener('click', () => openEditor(s.id));
        li.appendChild(b);
        list.appendChild(li);
      });
    $('limitNote').textContent = pro ? '' : t('limitNote', { used: Math.min(snippets.length, E.FREE_SNIPPET_LIMIT), n: E.FREE_SNIPPET_LIMIT })
      + (snippets.length > E.FREE_SNIPPET_LIMIT ? ' · ' + t('overLimit') : '');
  }

  // ---------- editor ----------
  function openEditor(id) {
    if (!id && !pro && snippets.length >= E.FREE_SNIPPET_LIMIT) {
      toast(t('limitReached', { n: E.FREE_SNIPPET_LIMIT }));
      location.hash = '#license';
      return;
    }
    editingId = id || null;
    const s = snippets.find((x) => x.id === id) || { shortcut: '', title: '', body: '' };
    $('fShortcut').value = s.shortcut;
    $('fTitle').value = s.title || '';
    $('fBody').value = s.body;
    $('delBtn').hidden = !id;
    $('editor').hidden = false;
    $('fMsg').textContent = '';
    updatePreview();
    renderList();
    $('fShortcut').focus();
  }

  function closeEditor() {
    editingId = null;
    $('editor').hidden = true;
    renderList();
  }

  function messages() {
    const v = E.validateShortcut($('fShortcut').value, snippets, editingId);
    const out = [];
    const map = { empty: 'errEmpty', whitespace: 'errWhitespace', duplicate: 'errDuplicate', too_long: 'errTooLong' };
    v.errors.forEach((e) => out.push({ level: 'error', text: t(map[e]) }));
    if (!$('fBody').value.trim()) out.push({ level: 'error', text: t('errBody') });
    v.warnings.forEach((w) => out.push({ level: 'warn', text: t(w.code === 'prefix_of' ? 'warnPrefixOf' : 'warnHasPrefix', { other: w.other }) }));
    if (!pro && E.parseFields($('fBody').value).length) out.push({ level: 'warn', text: t('fieldsPro') });
    return out;
  }

  function showMessages(list) {
    const box = $('fMsg');
    box.textContent = '';
    list.forEach((m) => {
      const p = document.createElement('p');
      p.className = 'msg__' + m.level;
      p.textContent = m.text;
      box.appendChild(p);
    });
  }

  function updatePreview() {
    const r = E.render($('fBody').value, { lang: I.lang, allowFields: pro });
    $('fPreview').textContent = r.text.slice(0, r.cursor) + '▍' + r.text.slice(r.cursor);
  }

  $('fBody').addEventListener('input', () => { updatePreview(); showMessages(messages().filter((m) => m.level === 'warn')); });
  $('fShortcut').addEventListener('input', () => showMessages(messages().filter((m) => m.level === 'warn')));

  $('editor').addEventListener('submit', async (e) => {
    e.preventDefault();
    const msgs = messages();
    showMessages(msgs);
    if (msgs.some((m) => m.level === 'error')) return;
    const now = Date.now();
    const data = {
      shortcut: $('fShortcut').value.trim(),
      title: $('fTitle').value.trim(),
      body: $('fBody').value,
      updatedAt: now,
    };
    if (editingId) {
      snippets = snippets.map((s) => (s.id === editingId ? Object.assign({}, s, data) : s));
    } else {
      if (!pro && snippets.length >= E.FREE_SNIPPET_LIMIT) { toast(t('limitReached', { n: E.FREE_SNIPPET_LIMIT })); return; }
      const s = Object.assign({ id: E.newId(), createdAt: now }, data);
      snippets.push(s);
      editingId = s.id;
    }
    await saveSnippets();
    toast(t('saved'));
    closeEditor();
  });

  $('delBtn').addEventListener('click', async () => {
    if (!editingId || !confirm(t('confirmDelete'))) return;
    snippets = snippets.filter((s) => s.id !== editingId);
    await saveSnippets();
    toast(t('deleted'));
    closeEditor();
  });
  $('cancelBtn').addEventListener('click', closeEditor);
  $('newBtn').addEventListener('click', () => openEditor(null));
  $('q').addEventListener('input', renderList);

  // ---------- settings ----------
  $('saveSettings').addEventListener('click', async () => {
    if (!pro) { toast(t('proOnly')); location.hash = '#license'; return; }
    settings.disabledSites = $('sites').value
      .split(/\s+/)
      .map((d) => d.trim().toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, ''))
      .filter(Boolean)
      .slice(0, 200);
    $('sites').value = settings.disabledSites.join('\n');
    await chrome.storage.local.set({ settings });
    toast(t('saved'));
  });

  $('exportBtn').addEventListener('click', () => {
    if (!pro) { toast(t('proOnly')); location.hash = '#license'; return; }
    const blob = new Blob([JSON.stringify({ app: 'hotphrase', version: 1, exportedAt: new Date().toISOString(), snippets }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'hotphrase-backup-' + new Date().toISOString().slice(0, 10) + '.json';
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });

  $('importFile').addEventListener('change', async (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    if (!pro) { toast(t('proOnly')); location.hash = '#license'; return; }
    try {
      if (file.size > 5 * 1024 * 1024) throw new Error('too_big');
      const incoming = E.sanitizeImport(JSON.parse(await file.text()));
      const existing = new Set(snippets.map((s) => s.shortcut));
      const fresh = incoming.filter((s) => !existing.has(s.shortcut));
      snippets = snippets.concat(fresh);
      await saveSnippets();
      $('backupMsg').textContent = t('importDone', { n: fresh.length });
      renderList();
    } catch (err) {
      $('backupMsg').textContent = t('importFail');
    }
  });

  // ---------- license ----------
  $('buyBtn').href = L.CONFIG.CHECKOUT_URL;

  function renderLicense() {
    $('licKey').value = (license && license.key) || '';
    $('removeKeyBtn').hidden = !(license && license.key);
    const msg = $('licMsg');
    msg.className = 'msg';
    if (pro) { msg.textContent = t('licActive'); msg.classList.add('msg--ok'); }
    else if (license && license.status === 'revoked') { msg.textContent = t('licRevoked'); msg.classList.add('msg--err'); }
    else if (license && license.status && license.status !== 'granted') { msg.textContent = t('licInvalid'); msg.classList.add('msg--err'); }
    else msg.textContent = '';
  }

  $('activateBtn').addEventListener('click', async () => {
    const key = L.normalizeKey($('licKey').value);
    if (!key) { $('licMsg').textContent = t('licInvalid'); return; }
    const btn = $('activateBtn');
    btn.disabled = true;
    btn.textContent = t('checking');
    try {
      const res = await chrome.runtime.sendMessage({ type: 'validateLicense', key });
      if (res && res.result && res.result.status === 'error') {
        $('licMsg').textContent = t('licError');
        $('licMsg').className = 'msg msg--err';
      } else {
        await load();
      }
    } finally {
      btn.disabled = false;
      btn.textContent = t('activate');
    }
  });

  $('removeKeyBtn').addEventListener('click', async () => {
    await chrome.storage.local.remove('license');
    await load();
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && (changes.license || changes.stats)) load();
  });

  showTab();
  load();
})();
