#!/usr/bin/env node
/*
 * Go-live-Prüfung
 * Die Website wird NUR für Suchmaschinen freigegeben, wenn ALLES stimmt:
 *   GO_LIVE=true, IMPRESSUM_BESTAETIGT=true, GEWERBE_STATUS_BESTAETIGT=true
 *   und in Impressum, Datenschutz, Preisen und Kontaktdaten steht kein [PLATZHALTER] mehr.
 * Aufruf:  node tools/check-golive.js   (prüft die fertigen Seiten in dist/)
 * build.js ruft die Prüfung automatisch auf.
 */
'use strict';
const fs = require('fs');
const path = require('path');

const PH = /\[[A-ZÄÖÜ]{2,}[^\]]*\]|[^.;:()]{0,40}(?:Angabe folgt|to be added)[^.;)]{0,40}/g;
const PRUEFSEITEN = { '/impressum/': 'Impressum', '/datenschutz/': 'Datenschutzerklärung', '/preise/': 'Preisseite', '/kontakt/': 'Kontaktseite', '/en/legal-notice/': 'Legal notice (EN)', '/en/privacy/': 'Privacy policy (EN)' };

function sichtbarerText(html) {
  const m = html.match(/<main[^>]*>([\s\S]*?)<\/main>/);
  return (m ? m[1] : html).replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');
}

function pruefeGoLive(cfg, htmlBySeite) {
  const offen = [];
  if (!cfg.GO_LIVE) offen.push('GO_LIVE ist auf false (in src/data/site.config.json auf true setzen, wenn alles fertig ist).');
  if (!cfg.IMPRESSUM_BESTAETIGT) offen.push('IMPRESSUM_BESTAETIGT ist false: Impressum prüfen lassen und dann auf true setzen.');
  if (!cfg.GEWERBE_STATUS_BESTAETIGT) offen.push('GEWERBE_STATUS_BESTAETIGT ist false: Gewerbe anmelden bzw. Status klären und dann auf true setzen.');

  const kontaktFelder = ['FIRMENNAME_OFFIZIELL', 'INHABER', 'DOMAIN', 'TELEFON_ANZEIGE', 'EMAIL', 'ABSENDER_EMAIL', 'ANSCHRIFT_IMPRESSUM', 'PREISHINWEIS', 'GEWERBE_ANGABEN', 'STEUERNUMMER_USTID', 'KLEINUNTERNEHMER_HINWEIS', 'STREITBEILEGUNG_TEXT', 'HOSTING_DOMAIN_HINWEIS', 'INHABER_HINWEIS', 'STAND_RECHTSTEXTE'];
  for (const k of kontaktFelder) {
    const v = JSON.stringify(cfg[k] ?? '');
    const treffer = v.match(PH);
    if (treffer) offen.push(`site.config.json → ${k}: ${[...new Set(treffer)].join(', ')}`);
  }
  if (!cfg.PREISE_BESTAETIGT) offen.push('PREISE_BESTAETIGT ist false: Preise und Preishinweis bestätigen.');
  const unbestaetigt = (cfg.INKLUSIVLEISTUNGEN || []).filter((i) => !i.bestaetigt).length + (cfg.NICHT_ENTHALTEN || []).filter((i) => !i.bestaetigt).length;
  if (unbestaetigt) offen.push(`${unbestaetigt} Punkte in INKLUSIVLEISTUNGEN / NICHT_ENTHALTEN sind noch nicht bestätigt („bestaetigt“: true setzen).`);
  if (cfg.SHOW_REVIEWS && !cfg.BEWERTUNGEN_EINWILLIGUNG_BESTAETIGT) offen.push('Bewertungs-Screenshots sind sichtbar, aber BEWERTUNGEN_EINWILLIGUNG_BESTAETIGT ist false (Einwilligung der Kunden bestätigen).');

  for (const [url, name] of Object.entries(PRUEFSEITEN)) {
    const html = htmlBySeite[url];
    if (!html) { if (!url.startsWith('/en/')) offen.push(`${name} (${url}) fehlt.`); continue; }
    const treffer = sichtbarerText(html).match(PH);
    if (treffer) offen.push(`${name}: noch ${treffer.length} Platzhalter, z. B. ${[...new Set(treffer)].slice(0, 4).join(' | ')}`);
  }
  const indexierbar = offen.length === 0;
  return { indexierbar, offen };
}

module.exports = { pruefeGoLive };

if (require.main === module) {
  const root = path.join(__dirname, '..');
  const cfg = JSON.parse(fs.readFileSync(path.join(root, 'src', 'data', 'site.config.json'), 'utf8'));
  const html = {};
  for (const url of Object.keys(PRUEFSEITEN)) {
    const p = path.join(root, 'dist', url, 'index.html');
    if (fs.existsSync(p)) html[url] = fs.readFileSync(p, 'utf8');
  }
  const r = pruefeGoLive(cfg, html);
  if (r.indexierbar) {
    console.log('Go-live-Prüfung: alles erfüllt. Die Website darf indexiert werden.');
  } else {
    console.log('Go-live-Prüfung: Die Website bleibt auf „noindex“. Noch offen:\n');
    r.offen.forEach((x, i) => console.log(`${String(i + 1).padStart(2)}. ${x}`));
  }
  process.exit(r.indexierbar ? 0 : 2);
}
