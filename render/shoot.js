const { chromium } = require('playwright');
// usage: node shoot.js scene W H out.png [extra query]
(async () => {
  const [scene, W, H, out, extra = ''] = process.argv.slice(2);
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: +W, height: +H }, deviceScaleFactor: 1 });
  p.on('console', (m) => { if (['error', 'warning'].includes(m.type())) console.log('[console]', m.text().slice(0, 300)); });
  p.on('pageerror', (e) => console.log('[pageerror]', e.message));
  const t0 = Date.now();
  await p.goto(`http://127.0.0.1:8765/index.html?scene=${scene}&w=${W}&h=${H}&${extra}`);
  await p.waitForFunction(() => window.__done, null, { timeout: 600000, polling: 500 });
  const st = await p.evaluate(() => window.__done);
  if (st !== 'ok') { console.log(st); process.exit(1); }
  await p.locator('#stage').screenshot({ path: out, type: 'png' });
  console.log('rendered', scene, ((Date.now() - t0) / 1000).toFixed(1) + 's');
  await b.close();
})();
