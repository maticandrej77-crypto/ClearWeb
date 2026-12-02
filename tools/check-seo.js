#!/usr/bin/env node
/*
 * SEO- und Inhaltsprüfung der fertigen Seiten in dist/ (nach node build.js)
 * Aufruf:  node tools/check-seo.js [ordner]
 * Prüft: eine H1, Title-/Description-Länge und Einzigartigkeit, canonical, robots,
 * JSON-LD gültig und ohne Bewertungs-Schema, FAQ-Schema = sichtbare FAQ, Alt-Texte,
 * interne Links und Dateien vorhanden, Preise identisch zur Konfiguration,
 * Platzhalter nur auf erlaubten Seiten, Hauptkeywords nicht doppelt, Umlaute/Kodierung.
 */
'use strict';
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const DIST = path.resolve(process.argv[2] || path.join(ROOT, 'dist'));
const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'data', 'site.config.json'), 'utf8'));
const bericht = require('./bericht-seiten.json');

const fehler = [];
const warnungen = [];
const F = (url, t) => fehler.push(`${url}: ${t}`);
const W = (url, t) => warnungen.push(`${url}: ${t}`);
const strip = (s) => s.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/\s+/g, ' ').trim();

// Seiten, auf denen sichtbare Platzhalter erwartet werden (bis der Inhaber Angaben liefert)
const PH_ERLAUBT = ['/en/legal-notice/', '/en/privacy/', '/impressum/', '/datenschutz/', '/agb/', '/widerruf/', '/preise/', '/webdesign-festpreis-ohne-abo/', '/ratgeber/was-kostet-eine-website/',
  '/one-page-website-erstellen-lassen/', '/website-unbegrenzte-seiten/', '/website-erstellen-lassen/', '/'];
const PREISE_OK = new Set(Object.values(cfg.PREISE).map((p) => String(p.ab)));

const titel = new Map(), beschr = new Map(), keywords = new Map();
const dateiVon = (url) => url.endsWith('.html') ? path.join(DIST, url) : path.join(DIST, url, 'index.html');

for (const s of bericht) {
  const datei = dateiVon(s.url);
  if (!fs.existsSync(datei)) { F(s.url, 'Datei fehlt'); continue; }
  const html = fs.readFileSync(datei, 'utf8');
  const main = (html.match(/<main[^>]*>([\s\S]*?)<\/main>/) || [, ''])[1];

  // Grundgerüst
  if (!/^<!doctype html>\s*<html lang="(de|en)">/i.test(html) || (s.url.startsWith('/en/') !== /<html lang="en">/.test(html))) F(s.url, 'doctype/lang fehlt oder falsch');
  if (!/<meta charset="utf-8">/.test(html)) F(s.url, 'charset fehlt');
  if (/Ã¤|Ã¶|Ã¼|ÃŸ|â‚¬/.test(html)) F(s.url, 'Kodierungsfehler (kaputte Umlaute)');
  const h1 = (main.match(/<h1[\s>]/g) || []).length + (html.replace(main, '').match(/<h1[\s>]/g) || []).length;
  if (h1 !== 1) F(s.url, `${h1} H1-Überschriften (erwartet: genau 1)`);

  // Title & Description
  const t = strip((html.match(/<title>([\s\S]*?)<\/title>/) || [, ''])[1]);
  const d = strip((html.match(/<meta name="description" content="([^"]*)"/) || [, ''])[1]);
  if (!t) F(s.url, 'Title fehlt');
  if (t.length > 65) W(s.url, `Title lang (${t.length} Zeichen): ${t}`);
  if (t.length < 25) W(s.url, `Title kurz (${t.length})`);
  if (!d) F(s.url, 'Description fehlt');
  if (d.length > 160) W(s.url, `Description lang (${d.length})`);
  if (d.length < 70) W(s.url, `Description kurz (${d.length})`);
  if (/\[[A-ZÄÖÜ]{2,}/.test(t + d)) F(s.url, 'Platzhalter in Title/Description');
  if (s.index) {
    if (titel.has(t)) F(s.url, `Title doppelt mit ${titel.get(t)}`); else titel.set(t, s.url);
    if (beschr.has(d)) F(s.url, `Description doppelt mit ${beschr.get(d)}`); else beschr.set(d, s.url);
    if (s.keyword) {
      const k = s.keyword.toLowerCase();
      if (keywords.has(k)) F(s.url, `Hauptkeyword „${s.keyword}“ doppelt (Kannibalisierung) mit ${keywords.get(k)}`); else keywords.set(k, s.url);
    } else W(s.url, 'kein Hauptkeyword zugeordnet');
  }

  // canonical, robots, og
  const can = (html.match(/<link rel="canonical" href="([^"]+)"/) || [, ''])[1];
  if (!can) F(s.url, 'canonical fehlt'); else if (!can.endsWith(s.url === '/' ? '/' : s.url)) F(s.url, `canonical passt nicht: ${can}`);
  const robots = (html.match(/<meta name="robots" content="([^"]+)"/) || [, ''])[1];
  if (!robots) F(s.url, 'meta robots fehlt');
  if (!/property="og:image"/.test(html)) F(s.url, 'og:image fehlt');

  // JSON-LD
  const lds = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => m[1]);
  if (!lds.length) F(s.url, 'kein JSON-LD');
  for (const ld of lds) {
    let j;
    try { j = JSON.parse(ld); } catch (e) { F(s.url, 'JSON-LD ungültig: ' + e.message); continue; }
    const txt = JSON.stringify(j);
    if (/aggregateRating|"@type":"Review"|ratingValue/i.test(txt)) F(s.url, 'Bewertungs-Schema gefunden (verboten)');
    const page = (j['@graph'] || []).find((n) => [].concat(n['@type']).includes('FAQPage'));
    const sichtbar = [...main.matchAll(/<summary><span>([\s\S]*?)<\/span>/g)].map((m) => strip(m[1]));
    if (page) {
      const fragen = page.mainEntity.map((q) => q.name);
      if (fragen.length !== sichtbar.length || fragen.some((f, i) => f !== sichtbar[i])) F(s.url, `FAQ-Schema (${fragen.length}) ≠ sichtbare FAQ (${sichtbar.length})`);
      const antworten = [...main.matchAll(/<div class="faq__a"><p>([\s\S]*?)<\/p><\/div>/g)].map((m) => strip(m[1]));
      page.mainEntity.forEach((q, i) => { if (antworten[i] !== undefined && q.acceptedAnswer.text !== antworten[i]) F(s.url, `FAQ-Antwort ${i + 1} weicht vom sichtbaren Text ab`); });
    } else if (sichtbar.length) F(s.url, 'sichtbare FAQ ohne FAQPage-Schema');
    const bc = (j['@graph'] || []).find((n) => n['@type'] === 'BreadcrumbList');
    if (s.url !== '/' && s.url !== '/en/' && !s.url.endsWith('.html') && !bc) F(s.url, 'BreadcrumbList fehlt');
    const svc = (j['@graph'] || []).find((n) => n['@type'] === 'Service');
    if (svc && svc.offers && !cfg.PREISE_BESTAETIGT) F(s.url, 'Offer-Schema obwohl Preise nicht bestätigt');
  }

  // Bilder: alt, width/height
  for (const m of html.matchAll(/<img\b[^>]*>/g)) {
    if (!/\balt="/.test(m[0])) F(s.url, 'Bild ohne alt: ' + m[0].slice(0, 80));
    if (!/\bwidth="\d+"/.test(m[0]) || !/\bheight="\d+"/.test(m[0])) F(s.url, 'Bild ohne feste Maße: ' + m[0].slice(0, 80));
  }

  // Interne Links / Ressourcen vorhanden
  const basis = path.dirname(datei);
  const refs = [...html.matchAll(/\b(?:href|src|srcset|data-gross|action)="([^"]+)"/g)].flatMap((m) => m[1].split(',').map((x) => x.trim().split(/\s+/)[0]));
  for (const r of refs) {
    if (/^(https?:|mailto:|tel:|#|data:)/.test(r) || !r) continue;
    let ziel = r.split('#')[0].split('?')[0];
    if (!ziel) continue;
    const abs = s.url.endsWith('.html') && ziel.startsWith('/') ? path.join(DIST, ziel) : path.resolve(basis, ziel);
    const kandidat = fs.existsSync(abs) && fs.statSync(abs).isDirectory() ? path.join(abs, 'index.html') : abs;
    if (!fs.existsSync(kandidat) && !/kontakt-senden\.php$/.test(ziel)) F(s.url, 'toter Link/Datei: ' + r);
  }
  // Externe Links nur per Klick (keine eingebetteten Fremdressourcen)
  for (const m of html.matchAll(/<(?:script|link|img|iframe|source)\b[^>]*(?:src|href|srcset)="(https?:\/\/[^"]+)"/g)) {
    if (!/rel="canonical"|rel="alternate"/.test(m[0]) && !/^https:\/\/cloud\.umami\.is\/script\.js$/.test(m[1])) F(s.url, 'eingebettete Fremdressource: ' + m[1]);
  }

  // Preise im sichtbaren Text identisch zur Konfiguration
  const sichtbarText = strip(main.replace(/<script[\s\S]*?<\/script>/g, ''));
  for (const m of sichtbarText.matchAll(/(?:ab|Ab)\s+(\d{2,5})\s?€/g)) if (!PREISE_OK.has(m[1])) F(s.url, `Preis ${m[1]} € passt nicht zur Konfiguration`);

  // Platzhalter
  const ph = sichtbarText.match(/\[[A-ZÄÖÜ]{2,}[^\]]*\]/g);
  if (ph && !PH_ERLAUBT.includes(s.url)) F(s.url, 'Platzhalter auf nicht vorgesehener Seite: ' + [...new Set(ph)].join(' | '));

  // Verbotene / riskante Werbeaussagen
  for (const wort of ['garantiert', 'Garantie', 'für immer', 'kostenlos', 'Platz 1 garantiert', 'Nr. 1', 'TÜV-geprüft', 'zertifiziert']) {
    const re = new RegExp(wort, 'i');
    const treffer = sichtbarText.match(new RegExp(`[^.]{0,60}${wort}[^.]{0,60}`, 'i'));
    if (treffer && re.test(sichtbarText)) W(s.url, `Wort „${wort}“ prüfen: …${treffer[0].trim()}…`);
  }
}

console.log(`SEO-/Inhaltsprüfung: ${bericht.length} Seiten in ${path.relative(ROOT, DIST) || '.'}`);
if (warnungen.length) { console.log(`\nHinweise (${warnungen.length}):`); warnungen.forEach((w) => console.log('  · ' + w)); }
if (fehler.length) { console.log(`\nFEHLER (${fehler.length}):`); fehler.forEach((f) => console.log('  ✗ ' + f)); process.exit(1); }
console.log('\nKeine Fehler gefunden.');
