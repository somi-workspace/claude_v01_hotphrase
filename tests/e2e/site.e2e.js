/*
 * Website test: serves web/ with the same security headers as Cloudflare Pages (_headers),
 * then checks every page on desktop + mobile for console/CSP errors, layout overflow,
 * broken internal links and the live demo.
 * Run: node tests/e2e/site.e2e.js
 */
const { chromium, devices } = require('playwright');
const assert = require('node:assert/strict');
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');

const WEB = path.resolve(__dirname, '../../web');
const SHOTS = path.resolve(__dirname, '../../docs/screenshots');
fs.mkdirSync(SHOTS, { recursive: true });
const TYPES = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.png': 'image/png', '.xml': 'application/xml', '.txt': 'text/plain' };

function globalHeaders() {
  const lines = fs.readFileSync(path.join(WEB, '_headers'), 'utf8').split('\n');
  const h = {};
  let inGlobal = false;
  for (const l of lines) {
    if (!l.startsWith(' ')) { inGlobal = l.trim() === '/*'; continue; }
    if (inGlobal && l.includes(':')) { const i = l.indexOf(':'); h[l.slice(0, i).trim()] = l.slice(i + 1).trim(); }
  }
  return h;
}

function serve() {
  const hdr = globalHeaders();
  return new Promise((resolve) => {
    const srv = http.createServer((req, res) => {
      let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      if (p.endsWith('/')) p += 'index.html';
      const file = path.join(WEB, p);
      if (!file.startsWith(WEB) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
        res.writeHead(404, { ...hdr, 'Content-Type': TYPES['.html'] });
        return res.end(fs.readFileSync(path.join(WEB, '404.html')));
      }
      res.writeHead(200, { ...hdr, 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
      res.end(fs.readFileSync(file));
    });
    srv.listen(0, '127.0.0.1', () => resolve(srv));
  });
}

const PAGES = ['/', '/en/', '/guide/smartstore-cs-reply.html', '/privacy.html', '/terms.html', '/404.html'];
const results = [];
async function step(name, fn) {
  try { await fn(); results.push(['PASS', name]); console.log('PASS', name); }
  catch (e) { results.push(['FAIL', name]); console.log('FAIL', name, '\n   ', e.message.split('\n').slice(0, 5).join('\n    ')); }
}

(async () => {
  const srv = await serve();
  const base = `http://127.0.0.1:${srv.address().port}`;
  const browser = await chromium.launch();
  const profiles = {
    desktop: { viewport: { width: 1280, height: 800 } },
    mobile: devices['iPhone 13'],
  };

  for (const [pname, opts] of Object.entries(profiles)) {
    const ctx = await browser.newContext({ ...opts, deviceScaleFactor: pname === 'mobile' ? undefined : 1 });
    for (const url of PAGES) {
      await step(`[${pname}] ${url}: loads with no console/CSP errors and no horizontal overflow`, async () => {
        const page = await ctx.newPage();
        const errs = [];
        page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
        page.on('pageerror', (e) => errs.push(e.message));
        const res = await page.goto(base + url, { waitUntil: 'load' });
        assert.equal(res.status(), 200);
        assert.ok((await page.title()).length > 5, 'has title');
        if (url !== '/404.html') {
          const desc = await page.getAttribute('meta[name=description]', 'content');
          assert.ok(desc && desc.length > 40, 'has meta description');
          assert.ok(await page.getAttribute('link[rel=canonical]', 'href'), 'has canonical');
        }
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        assert.ok(overflow <= 0, `horizontal overflow ${overflow}px`);
        assert.deepEqual(errs, []);
        if (url === '/' || url === '/en/') {
          await page.screenshot({ path: path.join(SHOTS, `site-${url === '/' ? 'ko' : 'en'}-${pname}.png`), fullPage: false });
        }
        await page.close();
      });
    }
    await ctx.close();
  }

  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();

  await step('internal links all resolve (no 404s)', async () => {
    const seen = new Set();
    for (const url of PAGES.filter((p) => p !== '/404.html')) {
      await page.goto(base + url);
      const hrefs = await page.$$eval('a[href^="/"], link[href^="/"], script[src^="/"], img[src^="/"]', (els) => els.map((e) => e.getAttribute('href') || e.getAttribute('src')));
      hrefs.forEach((h) => seen.add(h.split('#')[0]));
    }
    const bad = [];
    for (const h of seen) {
      const r = await page.request.get(base + h);
      if (r.status() !== 200) bad.push(h + ' ' + r.status());
    }
    assert.deepEqual(bad, []);
  });

  await step('KO demo: typing /인사 expands; chips work; status counts', async () => {
    await page.goto(base + '/');
    await page.click('#demo');
    await page.keyboard.insertText('/인사');
    await page.waitForFunction(() => document.getElementById('demo').value.startsWith('안녕하세요'));
    await page.click('[data-try="/배송"]');
    const v = await page.inputValue('#demo');
    assert.match(v, /\d{1,2}월 \d{1,2}일 \([일월화수목금토]\)에 발송/);
    assert.match(await page.textContent('#demoStatus'), /2번 자동 입력/);
  });

  await step('EN demo: typing ;ship expands with date', async () => {
    await page.goto(base + '/en/');
    await page.click('#demo');
    await page.keyboard.type(';ship', { delay: 10 });
    assert.match(await page.inputValue('#demo'), /^Your order will ship on \w{3}, \d\d\/\d\d/);
  });

  await step('config wiring: store links set, checkout shows "coming soon" until configured', async () => {
    await page.goto(base + '/');
    const cws = await page.getAttribute('[data-cws]', 'href');
    assert.match(cws, /^https:\/\/chromewebstore\.google\.com\//);
    const checkout = page.locator('[data-checkout]');
    assert.equal(await checkout.textContent(), '결제 준비 중');
    assert.equal(await checkout.getAttribute('aria-disabled'), 'true');
  });

  await step('unknown URL returns 404 page', async () => {
    const r = await page.goto(base + '/nope');
    assert.equal(r.status(), 404);
    assert.match(await page.textContent('h1'), /404/);
  });

  await browser.close();
  srv.close();
  const failed = results.filter((r) => r[0] === 'FAIL');
  console.log(`\n${results.length - failed.length}/${results.length} passed`);
  process.exit(failed.length ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
