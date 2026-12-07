/*
 * End-to-end test: loads the unpacked extension into Chromium and drives real pages.
 * Run: node tests/e2e/extension.e2e.js
 */
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const http = require('node:http');
const path = require('node:path');
const fs = require('node:fs');
const os = require('node:os');

const EXT = process.env.EXT_DIR ? path.resolve(process.env.EXT_DIR) : path.resolve(__dirname, '../../extension');
const results = [];
async function step(name, fn) {
  try {
    await fn();
    results.push(['PASS', name]);
    console.log('PASS', name);
  } catch (e) {
    results.push(['FAIL', name, e.message]);
    console.log('FAIL', name, '\n   ', e.message.split('\n').slice(0, 6).join('\n    '));
  }
}

const FIXTURE = `<!doctype html><html><head><meta charset="utf-8"><title>fixture</title></head><body>
<input id="inp" type="text" style="width:600px">
<textarea id="ta" rows="6" cols="80"></textarea>
<div id="ce" contenteditable="true" style="border:1px solid #ccc;min-height:60px"></div>
<input id="pw" type="password">
<div id="host"></div>
<script>
  const r = document.getElementById('host').attachShadow({mode:'open'});
  r.innerHTML = '<input id="shadowInp" type="text">';
</script>
</body></html>`;

function startServer() {
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'content-type,accept', 'Access-Control-Allow-Methods': 'POST,OPTIONS' };
      if (req.method === 'OPTIONS') { res.writeHead(204, cors); return res.end(); }
      if (req.url === '/v1/customer-portal/license-keys/validate' && req.method === 'POST') {
        let body = '';
        req.on('data', (c) => { body += c; });
        req.on('end', () => {
          const { key } = JSON.parse(body || '{}');
          if (key === 'GOOD-KEY') { res.writeHead(200, { ...cors, 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ status: 'granted', expires_at: null })); }
          if (key === 'REFUNDED-KEY') { res.writeHead(200, { ...cors, 'Content-Type': 'application/json' }); return res.end(JSON.stringify({ status: 'revoked' })); }
          res.writeHead(404, { ...cors, 'Content-Type': 'application/json' });
          res.end('{"error":"ResourceNotFound"}');
        });
        return;
      }
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      res.end(FIXTURE);
    });
    srv.listen(0, '127.0.0.1', () => resolve(srv));
  });
}

(async () => {
  const srv = await startServer();
  const base = `http://127.0.0.1:${srv.address().port}`;
  const userDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hp-e2e-'));
  const ctx = await chromium.launchPersistentContext(userDir, {
    headless: true,
    channel: 'chromium',
    locale: 'en-US',
    args: [`--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`],
  });
  const errors = [];
  let sw = ctx.serviceWorkers()[0] || (await ctx.waitForEvent('serviceworker'));
  const extId = sw.url().split('/')[2];
  sw.on?.('console', () => {});

  await step('first install seeds starter snippets and opens welcome page', async () => {
    let welcome;
    for (let i = 0; i < 30 && !welcome; i++) {
      welcome = ctx.pages().find((p) => p.url().includes('options.html#welcome'));
      if (!welcome) await new Promise((r) => setTimeout(r, 200));
    }
    assert.ok(welcome, 'welcome tab opened');
    const data = await sw.evaluate(() => chrome.storage.local.get(['snippets', 'settings']));
    assert.equal(data.snippets.length, 6);
    assert.ok(data.snippets.some((s) => s.shortcut === ';hi'));
    // try-box on the welcome page expands too
    await welcome.waitForSelector('#tryBox');
    await welcome.click('#tryBox');
    await welcome.keyboard.type(';hi', { delay: 20 });
    await welcome.waitForFunction(() => document.getElementById('tryBox').value.startsWith('Hi there'));
    await welcome.close();
  });

  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(base + '/');
  await page.waitForTimeout(300);

  await step('input: ;hi expands and caret lands at {cursor}', async () => {
    await page.click('#inp');
    await page.keyboard.type('Hello ;hi', { delay: 15 });
    const v = await page.$eval('#inp', (e) => [e.value, e.selectionStart]);
    assert.equal(v[0], 'Hello Hi there, thanks for reaching out! ');
    assert.equal(v[1], v[0].length);
    await page.keyboard.type('more');
    assert.match(await page.inputValue('#inp'), /reaching out! more$/);
  });

  await step('textarea: multi-line snippet keeps newlines', async () => {
    await page.click('#ta');
    await page.keyboard.type(';refund', { delay: 15 });
    const v = await page.inputValue('#ta');
    assert.ok(v.includes('\n'), 'has newline');
    assert.ok(v.startsWith('You can request a return'));
  });

  await step('undo (Ctrl+Z) restores the shortcut text in textarea', async () => {
    await page.fill('#ta', '');
    await page.click('#ta');
    await page.keyboard.type(';thx', { delay: 15 });
    assert.ok((await page.inputValue('#ta')).startsWith('Let me know'));
    await page.keyboard.press('Control+z');
    const v = await page.inputValue('#ta');
    assert.ok(!v.startsWith('Let me know'), 'expansion undone, got: ' + JSON.stringify(v));
  });

  await step('contenteditable: expands with line breaks', async () => {
    await page.click('#ce');
    await page.keyboard.type('x ;refund', { delay: 15 });
    const text = await page.$eval('#ce', (e) => e.innerText);
    assert.ok(text.startsWith('x You can request a return'), text);
    assert.ok(text.includes('\n'), 'line break kept');
  });

  await step('date variable renders with offset', async () => {
    await page.fill('#inp', '');
    await page.click('#inp');
    await page.keyboard.type(';ship', { delay: 15 });
    assert.match(await page.inputValue('#inp'), /^Your order will ship on (Sun|Mon|Tue|Wed|Thu|Fri|Sat), \d\d\/\d\d\./);
  });

  await step('no expansion inside a word or in password fields', async () => {
    await page.fill('#inp', '');
    await page.click('#inp');
    await page.keyboard.type('abc;hi', { delay: 15 });
    assert.equal(await page.inputValue('#inp'), 'abc;hi');
    await page.click('#pw');
    await page.keyboard.type(';hi', { delay: 15 });
    assert.equal(await page.inputValue('#pw'), ';hi');
  });

  await step('shadow DOM input expands', async () => {
    await page.locator('#host').locator('#shadowInp').click();
    await page.keyboard.type(';hi', { delay: 15 });
    const v = await page.locator('#host').locator('#shadowInp').inputValue();
    assert.ok(v.startsWith('Hi there'), v);
  });

  await step('Korean IME: no expansion mid-composition, expands after commit', async () => {
    await sw.evaluate(async () => {
      const { snippets } = await chrome.storage.local.get('snippets');
      snippets.push({ id: 'ko1', shortcut: '/인사', title: 'ko', body: '안녕하세요, 고객님!', createdAt: 1, updatedAt: 1 });
      await chrome.storage.local.set({ snippets });
    });
    await page.waitForTimeout(200);
    await page.fill('#inp', '');
    await page.click('#inp');
    const cdp = await ctx.newCDPSession(page);
    await page.keyboard.type('/');
    await page.keyboard.insertText('인');
    // simulate composing the last syllable: '사' is shown while composing
    await cdp.send('Input.imeSetComposition', { text: '사', selectionStart: 1, selectionEnd: 1 });
    await page.waitForTimeout(100);
    const mid = await page.inputValue('#inp');
    assert.equal(mid, '/인사', 'still raw while composing, got ' + mid);
    await cdp.send('Input.insertText', { text: '사' }); // commit composition
    await page.waitForTimeout(150);
    assert.equal(await page.inputValue('#inp'), '안녕하세요, 고객님!');
  });

  await step('free plan: snippet #16+ does not expand', async () => {
    await sw.evaluate(async () => {
      const { snippets } = await chrome.storage.local.get('snippets');
      for (let i = 0; i < 12; i++) snippets.push({ id: 'x' + i, shortcut: ';x' + 'abcdefghijkl'[i], title: '', body: 'X' + i, createdAt: Date.now() + 1000 + i, updatedAt: 0 });
      await chrome.storage.local.set({ snippets }); // total 19
    });
    await page.waitForTimeout(200);
    await page.fill('#inp', '');
    await page.click('#inp');
    await page.keyboard.type(';xa ', { delay: 10 }); // #8 (ko1 is oldest) -> active
    await page.keyboard.type(';xl', { delay: 10 }); // #19 -> locked
    assert.equal(await page.inputValue('#inp'), 'X0 ;xl');
  });

  let opts;
  await step('license: invalid key rejected, refunded key rejected', async () => {
    await sw.evaluate((b) => chrome.storage.local.set({ __devApiBase: b }), base);
    opts = await ctx.newPage();
    opts.on('pageerror', (e) => errors.push('options: ' + e.message));
    await opts.goto(`chrome-extension://${extId}/options.html#license`);
    await opts.fill('#licKey', 'WRONG');
    await opts.click('#activateBtn');
    await opts.waitForFunction(() => document.getElementById('licMsg').textContent.length > 0);
    assert.match(await opts.textContent('#licMsg'), /not valid/);
    await opts.fill('#licKey', 'REFUNDED-KEY');
    await opts.click('#activateBtn');
    await opts.waitForFunction(() => /refunded/.test(document.getElementById('licMsg').textContent));
  });

  await step('license: valid key activates Pro and unlocks all snippets', async () => {
    await opts.fill('#licKey', 'GOOD-KEY');
    await opts.click('#activateBtn');
    await opts.waitForFunction(() => /Pro is active/.test(document.getElementById('licMsg').textContent));
    assert.equal(await opts.textContent('#plan'), 'PRO');
    await page.waitForTimeout(200);
    await page.fill('#inp', '');
    await page.click('#inp');
    await page.keyboard.type(';xl', { delay: 10 });
    assert.equal(await page.inputValue('#inp'), 'X11');
  });

  await step('Pro fill-in form: values inserted, Esc cancels', async () => {
    await page.fill('#ta', '');
    await page.click('#ta');
    await page.keyboard.type(';order', { delay: 15 });
    await page.waitForSelector('[data-hotphrase=form]', { state: 'attached' });
    // closed shadow root: type into the auto-focused first field, Tab to next
    await page.keyboard.type('Somi');
    await page.keyboard.press('Tab');
    await page.keyboard.type('A-1001');
    await page.keyboard.press('Enter');
    await page.waitForFunction(() => !document.querySelector('[data-hotphrase=form]'));
    assert.equal(await page.inputValue('#ta'), 'Hi Somi, I found your order #A-1001. ');
    await page.keyboard.type(';order', { delay: 15 });
    await page.waitForSelector('[data-hotphrase=form]', { state: 'attached' });
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('[data-hotphrase=form]'));
    assert.match(await page.inputValue('#ta'), /;order$/);
  });

  await step('Pro: disabled site list stops expansion there', async () => {
    await opts.goto(`chrome-extension://${extId}/options.html#settings`);
    await opts.fill('#sites', 'http://127.0.0.1/path');
    await opts.click('#saveSettings');
    await opts.waitForTimeout(200);
    assert.equal(await opts.inputValue('#sites'), '127.0.0.1');
    await page.reload();
    await page.waitForTimeout(300);
    await page.click('#inp');
    await page.keyboard.type(';hi', { delay: 15 });
    assert.equal(await page.inputValue('#inp'), ';hi');
    await opts.fill('#sites', '');
    await opts.click('#saveSettings');
  });

  await step('options UI: create, validate, edit and delete a snippet', async () => {
    await opts.goto(`chrome-extension://${extId}/options.html#snippets`);
    await opts.click('#newBtn');
    await opts.click('#editor button[type=submit]');
    assert.match(await opts.textContent('#fMsg'), /Enter a shortcut/);
    await opts.fill('#fShortcut', ';hi');
    await opts.fill('#fBody', 'dup');
    await opts.click('#editor button[type=submit]');
    assert.match(await opts.textContent('#fMsg'), /already used/);
    await opts.fill('#fShortcut', ';h');
    await opts.dispatchEvent('#fShortcut', 'input');
    assert.match(await opts.textContent('#fMsg'), /can never be reached/);
    await opts.fill('#fShortcut', ';sig');
    await opts.fill('#fTitle', 'Signature');
    await opts.fill('#fBody', 'Best,\nSomi');
    await opts.click('#editor button[type=submit]');
    await opts.waitForSelector('#editor', { state: 'hidden' });
    const has = await sw.evaluate(async () => (await chrome.storage.local.get('snippets')).snippets.some((s) => s.shortcut === ';sig'));
    assert.ok(has);
    await opts.click('text=Signature');
    opts.once('dialog', (d) => d.accept());
    await opts.click('#delBtn');
    await opts.waitForSelector('#editor', { state: 'hidden' });
    const gone = await sw.evaluate(async () => !(await chrome.storage.local.get('snippets')).snippets.some((s) => s.shortcut === ';sig'));
    assert.ok(gone);
  });

  await step('backup: export downloads JSON, import skips duplicates', async () => {
    await opts.goto(`chrome-extension://${extId}/options.html#settings`);
    const [dl] = await Promise.all([opts.waitForEvent('download'), opts.click('#exportBtn')]);
    const file = await dl.path();
    const json = JSON.parse(fs.readFileSync(file, 'utf8'));
    assert.equal(json.app, 'hotphrase');
    assert.ok(json.snippets.length >= 19);
    const imp = path.join(userDir, 'imp.json');
    fs.writeFileSync(imp, JSON.stringify({ snippets: [{ shortcut: ';hi', body: 'dup' }, { shortcut: ';newone', body: 'N' }] }));
    await opts.setInputFiles('#importFile', imp);
    await opts.waitForFunction(() => /Imported 1/.test(document.getElementById('backupMsg').textContent));
    fs.writeFileSync(imp, 'not json');
    await opts.setInputFiles('#importFile', imp);
    await opts.waitForFunction(() => /not a valid/.test(document.getElementById('backupMsg').textContent));
  });

  await step('popup: lists, searches and copies a snippet', async () => {
    const pop = await ctx.newPage();
    pop.on('pageerror', (e) => errors.push('popup: ' + e.message));
    await pop.goto(`chrome-extension://${extId}/popup.html`);
    await pop.waitForSelector('.plist__item');
    assert.equal(await pop.textContent('#plan'), 'PRO');
    await pop.fill('#q', 'refund');
    assert.equal(await pop.locator('.plist__item').count(), 1);
    await pop.click('.plist__item');
    await pop.waitForFunction(() => document.getElementById('toast').textContent === 'Copied');
    await page.bringToFront();
    await page.fill('#inp', '');
    await page.click('#inp');
    await page.keyboard.press('Control+v');
    assert.ok((await page.inputValue('#inp')).startsWith('You can request a return'), 'pasted from clipboard');
    await pop.bringToFront();
    await pop.uncheck('#enabled', { force: true });
    const s = await sw.evaluate(async () => (await chrome.storage.local.get('settings')).settings.enabled);
    assert.equal(s, false);
    await page.fill('#inp', '');
    await page.click('#inp');
    await page.keyboard.type(';hi', { delay: 15 });
    assert.equal(await page.inputValue('#inp'), ';hi', 'globally disabled');
    await pop.check('#enabled', { force: true });
    await pop.close();
  });

  await step('no uncaught page errors', async () => {
    assert.deepEqual(errors, []);
  });

  await ctx.close();
  srv.close();
  const failed = results.filter((r) => r[0] === 'FAIL');
  console.log(`\n${results.length - failed.length}/${results.length} passed`);
  process.exit(failed.length ? 1 : 0);
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
