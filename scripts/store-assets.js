// Generates Chrome Web Store screenshots (1280x800), small promo tile (440x280) and the site OG image (1200x630).
const { chromium } = require('playwright');
const path = require('path');
const fs = require('fs');
const os = require('os');
const root = path.join(__dirname, '..');
const OUT = path.join(root, 'dist/store');
fs.mkdirSync(OUT, { recursive: true });
const logo = fs.readFileSync(path.join(root, 'web/img/logo.svg'), 'utf8');

const card = (w, h, title, sub) => `<html><body style="margin:0;width:${w}px;height:${h}px;display:flex;align-items:center;gap:${w / 20}px;padding:0 ${w / 12}px;box-sizing:border-box;
background:linear-gradient(135deg,#6d28d9,#4c1d95);color:#fff;font-family:'Noto Sans KR','Apple SD Gothic Neo',system-ui,sans-serif">
${logo.replace('<svg ', `<svg width="${h / 2.6}" height="${h / 2.6}" style="flex:none;filter:drop-shadow(0 10px 30px rgba(0,0,0,.3))" `)}
<div><div style="font-size:${h / 7.5}px;font-weight:800;letter-spacing:-.02em;line-height:1.15">${title}</div>
<div style="font-size:${h / 17}px;opacity:.9;margin-top:${h / 30}px;line-height:1.45">${sub}</div></div></body></html>`;

(async () => {
  const browser = await chromium.launch();
  const p = await browser.newPage();
  const shots = [
    [1200, 630, 'web/img/og.png', '같은 답장,<br>단축어 하나로', '크롬 상용구 자동입력 · 내 PC에만 저장 · 평생 Pro'],
    [440, 280, 'dist/store/promo-small-440x280.png', 'Hotphrase', 'Text expander<br>no account · lifetime Pro'],
  ];
  for (const [w, h, file, t, s] of shots) {
    await p.setViewportSize({ width: w, height: h });
    await p.setContent(card(w, h, t, s));
    await p.screenshot({ path: path.join(root, file) });
  }
  await browser.close();

  // Real UI screenshots with the extension loaded
  const EXT = path.join(root, 'extension');
  for (const locale of ['ko-KR', 'en-US']) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hp-assets-'));
    const ctx = await chromium.launchPersistentContext(dir, {
      headless: true, channel: 'chromium', locale, viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1,
      env: { ...process.env, LANGUAGE: locale.slice(0, 2), LANG: locale.replace('-', '_') + '.UTF-8' },
      args: [`--disable-extensions-except=${EXT}`, `--load-extension=${EXT}`, `--lang=${locale}`],
    });
    const sw = ctx.serviceWorkers()[0] || (await ctx.waitForEvent('serviceworker'));
    const id = sw.url().split('/')[2];
    await new Promise((r) => setTimeout(r, 800));
    const tag = locale.slice(0, 2);
    const page = await ctx.newPage();
    await page.goto(`chrome-extension://${id}/options.html#snippets`);
    await page.waitForSelector('.slist__item');
    await page.click('.slist__item >> nth=1');
    await page.waitForTimeout(200);
    await page.screenshot({ path: path.join(OUT, `screenshot-options-${tag}.png`) });
    await page.goto(`chrome-extension://${id}/options.html#welcome`);
    await page.click('#tryBox');
    await page.keyboard.type(tag === 'ko' ? '/배송' : ';ship', { delay: 30 });
    await page.waitForTimeout(200);
    await page.screenshot({ path: path.join(OUT, `screenshot-welcome-${tag}.png`) });
    await page.setViewportSize({ width: 380, height: 560 });
    await page.goto(`chrome-extension://${id}/popup.html`);
    await page.waitForSelector('.plist__item');
    await page.screenshot({ path: path.join(OUT, `popup-${tag}.png`) });
    await ctx.close();
  }
  console.log('store assets ->', OUT);
})();
