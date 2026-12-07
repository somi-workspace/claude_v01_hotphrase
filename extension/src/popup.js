(function () {
  'use strict';
  const E = HotphraseEngine, L = HotphraseLicense, I = HotphraseI18n, t = I.t;
  I.apply();
  const $ = (id) => document.getElementById(id);
  let snippets = [], pro = false, settings = { enabled: true, disabledSites: [] };

  function toast(msg) {
    const el = $('toast');
    el.textContent = msg;
    el.classList.add('is-on');
    clearTimeout(toast._t);
    toast._t = setTimeout(() => el.classList.remove('is-on'), 1400);
  }

  function render() {
    const q = $('q').value.trim().toLowerCase();
    const active = new Set(E.activeSnippets(snippets, pro).map((s) => s.id));
    const list = $('list');
    list.textContent = '';
    const items = snippets.filter((s) => !q || (s.shortcut + ' ' + (s.title || '') + ' ' + s.body).toLowerCase().includes(q));
    if (!items.length) {
      const li = document.createElement('li');
      li.className = 'plist__empty';
      li.textContent = t('emptyList');
      list.appendChild(li);
      return;
    }
    items.forEach((s) => {
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'plist__item' + (active.has(s.id) ? '' : ' is-locked');
      b.title = t('clickToCopy');
      const code = document.createElement('code');
      code.textContent = s.shortcut;
      const ttl = document.createElement('span');
      ttl.className = 'plist__title';
      ttl.textContent = s.title || s.body.slice(0, 40);
      const body = document.createElement('span');
      body.className = 'plist__body';
      body.textContent = E.render(s.body, { lang: I.lang, allowFields: false }).text.slice(0, 90);
      b.append(code, ttl, body);
      b.addEventListener('click', async () => {
        const text = E.render(s.body, { lang: I.lang, allowFields: false }).text;
        try { await navigator.clipboard.writeText(text); toast(t('copied')); } catch (e) { toast('Copy failed'); }
      });
      li.appendChild(b);
      list.appendChild(li);
    });
  }

  chrome.storage.local.get(['snippets', 'license', 'settings']).then((r) => {
    snippets = Array.isArray(r.snippets) ? r.snippets : [];
    pro = L.isPro(r.license);
    settings = Object.assign(settings, r.settings || {});
    $('plan').textContent = pro ? t('proBadge') : t('freeBadge');
    $('plan').classList.toggle('badge--pro', pro);
    $('upgrade').hidden = pro;
    $('enabled').checked = settings.enabled !== false;
    $('enabledLabel').textContent = settings.enabled !== false ? t('enabled') : t('disabled');
    render();
  });
  $('q').addEventListener('input', render);
  $('enabled').addEventListener('change', async (e) => {
    settings.enabled = e.target.checked;
    $('enabledLabel').textContent = settings.enabled ? t('enabled') : t('disabled');
    await chrome.storage.local.set({ settings });
  });
  $('upgrade').addEventListener('click', (e) => {
    e.preventDefault();
    chrome.tabs.create({ url: chrome.runtime.getURL('options.html#license') });
  });
})();
