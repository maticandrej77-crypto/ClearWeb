#!/usr/bin/env node
/*
 * Erzeugt Open-Graph-Bilder (1200x630) für Social Media / Messenger-Vorschauen.
 * - src/assets/img/og-image.jpg   (Standardbild)
 * - src/assets/og/<seite>.jpg     (je indexierbarer Seite, mit Seitentitel)
 * Benötigt Playwright (nur beim Erstellen der Bilder, nicht für die Website).
 * Aufruf:  node build.js && node tools/og-bilder.js && node build.js
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const A = path.join(ROOT, 'src', 'assets');
const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'data', 'site.config.json'), 'utf8'));
const seiten = require('./bericht-seiten.json');
const b64 = (p) => fs.readFileSync(p).toString('base64');
const font = (n) => `url(data:font/woff2;base64,${b64(path.join(A, 'fonts', n))}) format("woff2")`;
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');

function html(titel, kicker) {
  return `<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:Sora;src:${font('sora-latin-700-normal.woff2')};font-weight:700}
@font-face{font-family:Inter;src:${font('inter-latin-600-normal.woff2')};font-weight:600}
*{box-sizing:border-box;margin:0}
body{width:1200px;height:630px;overflow:hidden;background:#070B18;color:#fff;font-family:Inter;position:relative}
.m1{position:absolute;width:900px;height:900px;left:-300px;top:-420px;border-radius:50%;background:radial-gradient(circle,rgba(0,128,252,.55),transparent 62%)}
.m2{position:absolute;width:800px;height:800px;right:-260px;bottom:-460px;border-radius:50%;background:radial-gradient(circle,rgba(18,230,248,.32),transparent 62%)}
.ring{position:absolute;width:760px;height:760px;right:-240px;top:-80px;border-radius:50%;border:2px solid rgba(18,230,248,.35)}
.raster{position:absolute;inset:0;background-image:linear-gradient(rgba(201,211,230,.05) 1px,transparent 1px),linear-gradient(90deg,rgba(201,211,230,.05) 1px,transparent 1px);background-size:60px 60px}
.inhalt{position:absolute;inset:64px 72px;display:flex;flex-direction:column}
.logo{display:flex;align-items:center;gap:18px}
.logo img{width:72px;height:72px}
.name{font-family:Sora;font-size:34px;letter-spacing:-.02em}
.name span{color:#12E6F8}
.sub{font-size:15px;letter-spacing:.32em;color:#00A0F8;margin-top:4px}
.kicker{margin-top:auto;font-size:22px;letter-spacing:.14em;text-transform:uppercase;color:#12E6F8}
h1{font-family:Sora;font-size:${titel.length > 60 ? 50 : 60}px;line-height:1.08;letter-spacing:-.03em;margin-top:14px;max-width:1000px}
.fuss{margin-top:28px;display:flex;gap:28px;font-size:22px;color:#C9D3E6}
.fuss b{color:#04101F;background:linear-gradient(115deg,#12E6F8,#2E9BFF);padding:6px 16px;border-radius:99px}
</style></head><body><div class="m1"></div><div class="m2"></div><div class="raster"></div><div class="ring"></div>
<div class="inhalt"><div class="logo"><img src="data:image/png;base64,${b64(path.join(A, 'img', 'logo-zeichen-144.png'))}"><div><div class="name">Clearwebdesign<span> Studio</span></div><div class="sub">${esc(cfg.UNTERTITEL.toUpperCase())}</div></div></div>
<div class="kicker">${esc(kicker)}</div><h1>${esc(titel)}</h1>
<div class="fuss"><b>ab ${cfg.PREISE.onepage.ab} €</b><span>Persönlich betreut · Einmal zahlen · Kein Abo</span></div></div></body></html>`;
}

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: 1200, height: 630 } });
  fs.mkdirSync(path.join(A, 'og'), { recursive: true });
  await p.setContent(html('Websites und KI-Systeme für lokale Unternehmen', 'Webdesign · KI-Chatbots · Deutschland'));
  await p.screenshot({ path: path.join(A, 'img', 'og-image.jpg'), type: 'jpeg', quality: 82 });
  let n = 0;
  for (const s of seiten) {
    if (!s.index || s.url.endsWith('.html')) continue;
    const slug = s.url === '/' ? 'start' : s.url.replace(/^\/|\/$/g, '').replace(/\//g, '-');
    const titel = s.titel.replace(/\s*\|\s*Clearwebdesign( Studio)?$/, '');
    const kicker = s.url.startsWith('/ratgeber/') && s.url !== '/ratgeber/' ? 'Ratgeber' : s.url.startsWith('/website-fuer-') ? 'Branchen' : 'Clearwebdesign Studio';
    await p.setContent(html(titel, kicker));
    await p.screenshot({ path: path.join(A, 'og', slug + '.jpg'), type: 'jpeg', quality: 78 });
    n++;
  }
  await b.close();
  console.log(`OG-Bilder erzeugt: Standardbild + ${n} Seitenbilder.`);
})();
