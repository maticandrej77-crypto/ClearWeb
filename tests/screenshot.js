// Screenshots für die Sichtprüfung: node tests/screenshot.js <url-pfad> <name> [breite] [hoehe] [voll]
const { chromium } = require('playwright');
(async () => {
  const [pfad = '/', name = 'start', w = '1440', h = '900', voll = '0'] = process.argv.slice(2);
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: 1 });
  const fehler = [];
  p.on('console', (m) => { if (m.type() === 'error') fehler.push(m.text()); });
  p.on('pageerror', (e) => fehler.push(e.message));
  await p.goto('http://127.0.0.1:8099' + pfad, { waitUntil: 'networkidle' });
  await p.waitForTimeout(1200);
  if (voll === '1') { await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { window.scrollTo(0, y); await new Promise(r => setTimeout(r, 120)); } window.scrollTo(0, 0); }); await p.waitForTimeout(600); }
  require('fs').mkdirSync('tests/out', { recursive: true });
  await p.screenshot({ path: `tests/out/${name}.png`, fullPage: voll === '1' });
  const sw = await p.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  console.log(name, 'horizontaler Überlauf:', sw, 'Fehler:', fehler.length ? fehler : 'keine');
  await b.close();
})();
