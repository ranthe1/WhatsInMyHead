// Renders the app icon PNGs into public/ (run once: node scripts/make-icons.js).
// Uses the Playwright + Chromium that are available in the dev environment.
const { chromium } = require('playwright');
const path = require('path');

const html = (size) => `<!doctype html><html><head><meta charset="utf-8"><style>
  html,body{margin:0;width:${size}px;height:${size}px}
  body{background:#C55347;display:flex;align-items:center;justify-content:center;
       font-family:'Noto Sans Hebrew','Arial Hebrew',Arial,sans-serif;direction:rtl}
  .t{color:#FFF6EC;font-weight:800;text-align:center;line-height:1.02;font-size:${Math.round(size * 0.22)}px}
  .d{display:block;width:${Math.round(size * 0.16)}px;height:${Math.round(size * 0.022)}px;background:#C2AE93;
     border-radius:99px;margin:${Math.round(size * 0.06)}px auto 0}
</style></head><body><div class="t">מה שיש<br>לי בראש<span class="d"></span></div></body></html>`;

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage();
  for (const [size, name] of [[180, 'apple-touch-icon.png'], [192, 'icon-192.png'], [512, 'icon-512.png'], [48, 'favicon.png']]) {
    await page.setViewportSize({ width: size, height: size });
    await page.setContent(html(size));
    await page.screenshot({ path: path.join(__dirname, '..', 'public', name) });
  }
  await browser.close();
})();
