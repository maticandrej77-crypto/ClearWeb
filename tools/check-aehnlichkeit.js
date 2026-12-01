#!/usr/bin/env node
/*
 * Ähnlichkeitsprüfung (gegen doppelte Inhalte / Doorway-Seiten)
 * Vergleicht Seiten paarweise über 4-Wort-Folgen (Shingles, Jaccard-Ähnlichkeit).
 * Aufruf nach dem Build:  node tools/check-aehnlichkeit.js
 * Prüft alle Branchenseiten untereinander und alle Leistungs-/Zielgruppenseiten untereinander.
 */
'use strict';
const fs = require('fs');
const path = require('path');

function textAusHtml(html, nurEinzigartig) {
  let h = html;
  if (nurEinzigartig) {
    const m = h.match(/<article[^>]*data-unique[^>]*>([\s\S]*?)<\/article>/);
    if (m) h = m[1];
  } else {
    const m = h.match(/<main[^>]*>([\s\S]*?)<\/main>/);
    if (m) h = m[1];
  }
  return h
    .replace(/<[^>]*data-shared[^>]*>[\s\S]*?<!--\/shared-->/g, ' ')
    .replace(/<script[\s\S]*?<\/script>/g, ' ')
    .replace(/<svg[\s\S]*?<\/svg>/g, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&[a-z]+;/g, ' ')
    .toLowerCase()
    .replace(/[^a-zäöüß0-9€ ]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function shingles(text, n = 4) {
  const w = text.split(' ').filter(Boolean);
  const set = new Set();
  for (let i = 0; i + n <= w.length; i++) set.add(w.slice(i, i + n).join(' '));
  return set;
}

function aehnlichkeit(a, b) {
  const A = shingles(a), B = shingles(b);
  if (!A.size || !B.size) return 0;
  let schnitt = 0;
  for (const x of A) if (B.has(x)) schnitt++;
  return schnitt / (A.size + B.size - schnitt);
}

module.exports = { textAusHtml, aehnlichkeit };

if (require.main === module) {
  const dist = path.join(__dirname, '..', 'dist');
  const bericht = require('./bericht-seiten.json');
  const gruppen = {
    Branchen: bericht.filter((s) => /^\/website-fuer-/.test(s.url) && !/(selbststaendige|existenzgruender|kleine-unternehmen|freiberufler)/.test(s.url)),
    'Leistungen und Zielgruppen': bericht.filter((s) => /erstellen-lassen|unbegrenzte|ki-|festpreis|weitere-leistungen|meta-ads|google-ads|seo-betreuung|selbststaendige|existenzgruender|kleine-unternehmen|freiberufler/.test(s.url))
  };
  let fehler = 0;
  for (const [name, liste] of Object.entries(gruppen)) {
    const texte = liste.map((s) => ({ url: s.url, text: textAusHtml(fs.readFileSync(path.join(dist, s.url, 'index.html'), 'utf8'), true) }));
    let max = { w: 0 };
    for (let i = 0; i < texte.length; i++) for (let j = i + 1; j < texte.length; j++) {
      const w = aehnlichkeit(texte[i].text, texte[j].text);
      if (w > max.w) max = { w, a: texte[i].url, b: texte[j].url };
      if (w > 0.3) { fehler++; console.log(`  ZU ÄHNLICH (${(w * 100).toFixed(1)} %): ${texte[i].url}  ↔  ${texte[j].url}`); }
    }
    console.log(`${name}: ${texte.length} Seiten, höchste Ähnlichkeit ${(max.w * 100).toFixed(1)} % (${max.a} ↔ ${max.b})`);
  }
  process.exit(fehler ? 1 : 0);
}
