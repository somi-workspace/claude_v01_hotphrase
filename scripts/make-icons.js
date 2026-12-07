// Renders web/img/logo.svg into PNG icons for the extension and site.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
(async () => {
  const svg = fs.readFileSync(path.join(__dirname, '../web/img/logo.svg'), 'utf8');
  const browser = await chromium.launch();
  const page = await browser.newPage();
  const out = [
    ...[16, 32, 48, 128].map((s) => [s, `extension/icons/icon${s}.png`]),
    [180, 'web/img/apple-touch-icon.png'],
    [32, 'web/img/favicon-32.png'],
  ];
  for (const [size, file] of out) {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(`<html><body style="margin:0;background:transparent">${svg.replace('<svg ', `<svg width="${size}" height="${size}" `)}</body></html>`);
    await page.screenshot({ path: path.join(__dirname, '..', file), omitBackground: true, clip: { x: 0, y: 0, width: size, height: size } });
  }
  await browser.close();
  console.log('icons done');
})();
