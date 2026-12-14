#!/usr/bin/env node
/*
 * Prüft den GO-LIVE-Schutz in drei Szenarien – jeweils in einer KOPIE des Projekts
 * (das echte Projekt und dist/ bleiben unverändert):
 *  1) GO_LIVE=false                                  → noindex, robots Disallow, keine Sitemap
 *  2) GO_LIVE=true + Bestätigungen, Platzhalter offen → bleibt noindex, Liste der offenen Punkte
 *  3) GO_LIVE=true + alles ausgefüllt                → index, Sitemap, robots mit Sitemap-Verweis
 * Aufruf:  node tests/golive-test.js
 */
'use strict';
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
let ok = 0, fail = 0;
const pruefe = (n, b, i = '') => { if (b) { ok++; console.log('  ✓ ' + n); } else { fail++; console.log('  ✗ ' + n + (i ? ' → ' + i : '')); } };

function kopie() {
  const ziel = fs.mkdtempSync(path.join(os.tmpdir(), 'cw-golive-'));
  for (const e of ['build.js', 'src', 'tools', 'package.json']) fs.cpSync(path.join(ROOT, e), path.join(ziel, e), { recursive: true });
  // Szenarien starten immer vom gesperrten Zustand, unabhängig von der aktuellen Live-Einstellung
  const cp = path.join(ziel, 'src', 'data', 'site.config.json');
  const c = JSON.parse(fs.readFileSync(cp, 'utf8'));
  Object.assign(c, { GO_LIVE: false, INDEXIERUNG_ERZWINGEN: false });
  fs.writeFileSync(cp, JSON.stringify(c, null, 2));
  return ziel;
}
function bauen(dir) { return execFileSync(process.execPath, ['build.js'], { cwd: dir, encoding: 'utf8' }); }
const lies = (d, p) => fs.readFileSync(path.join(d, 'dist', p), 'utf8');

// Szenario 1
let d = kopie();
bauen(d);
pruefe('GO_LIVE=false: noindex auf der Startseite', /content="noindex, nofollow"/.test(lies(d, 'index.html')));
pruefe('GO_LIVE=false: robots.txt Disallow: /', /Disallow: \/\s*$/m.test(lies(d, 'robots.txt')));
pruefe('GO_LIVE=false: keine sitemap.xml', !fs.existsSync(path.join(d, 'dist', 'sitemap.xml')));
fs.rmSync(d, { recursive: true, force: true });

// Szenario 1b: Inhaber erzwingt die Freigabe trotz offener Punkte
d = kopie();
{
  const cp = path.join(d, 'src', 'data', 'site.config.json');
  const c = JSON.parse(fs.readFileSync(cp, 'utf8'));
  Object.assign(c, { GO_LIVE: true, INDEXIERUNG_ERZWINGEN: true });
  fs.writeFileSync(cp, JSON.stringify(c, null, 2));
  const out = bauen(d);
  pruefe('Erzwungen: index auf der Startseite', /content="index, follow/.test(lies(d, 'index.html')));
  pruefe('Erzwungen: sitemap.xml vorhanden', fs.existsSync(path.join(d, 'dist', 'sitemap.xml')));
  pruefe('Erzwungen: Build warnt mit offenen Punkten', /GO-LIVE ERZWUNGEN/.test(out) && /Impressum: noch/.test(out));
  pruefe('Erzwungen: Vorschau bleibt noindex', /content="noindex, nofollow"/.test(fs.readFileSync(path.join(d, 'dist-preview', 'index.html'), 'utf8')));
}
fs.rmSync(d, { recursive: true, force: true });

// Szenario 2
d = kopie();
let cfgPfad = path.join(d, 'src', 'data', 'site.config.json');
let cfg = JSON.parse(fs.readFileSync(cfgPfad, 'utf8'));
Object.assign(cfg, { GO_LIVE: true, IMPRESSUM_BESTAETIGT: true, GEWERBE_STATUS_BESTAETIGT: true });
fs.writeFileSync(cfgPfad, JSON.stringify(cfg, null, 2));
const out2 = bauen(d);
pruefe('GO_LIVE=true, aber Platzhalter offen: bleibt noindex', /content="noindex, nofollow"/.test(lies(d, 'index.html')));
pruefe('… und Build meldet verständlich, was fehlt', /GO-LIVE-SCHUTZ aktiv/.test(out2) && /Impressum: noch/.test(out2));
let cli = '';
try { execFileSync(process.execPath, ['tools/check-golive.js'], { cwd: d, encoding: 'utf8' }); } catch (e) { cli = e.stdout; }
pruefe('check-golive (eigenständig) listet offene Punkte', /Noch offen/.test(cli) && /Angabe folgt/.test(cli));
fs.rmSync(d, { recursive: true, force: true });

// Szenario 3: alles ausgefüllt (Testwerte nur in der Kopie)
d = kopie();
cfgPfad = path.join(d, 'src', 'data', 'site.config.json');
cfg = JSON.parse(fs.readFileSync(cfgPfad, 'utf8'));
Object.assign(cfg, {
  GO_LIVE: true, IMPRESSUM_BESTAETIGT: true, GEWERBE_STATUS_BESTAETIGT: true, PREISE_BESTAETIGT: true, BEWERTUNGEN_EINWILLIGUNG_BESTAETIGT: true,
  FIRMENNAME_OFFIZIELL: 'Testfirma', INHABER_HINWEIS: '', DOMAIN: 'test-domain.de', ABSENDER_EMAIL: 'noreply@test-domain.de',
  PREISHINWEIS: 'Testhinweis.', GEWERBE_ANGABEN: 'Test', STEUERNUMMER_USTID: 'Test', KLEINUNTERNEHMER_HINWEIS: '', STREITBEILEGUNG_TEXT: 'Test',
  HOSTING_DOMAIN_HINWEIS: 'Test.', STAND_RECHTSTEXTE: '01.01.2027'
});
cfg.ANSCHRIFT_IMPRESSUM.plz = '15316';
cfg.ANSCHRIFT_IMPRESSUM.strasse = 'Teststraße 1';
cfg.KLEINUNTERNEHMER_HINWEIS = '';
cfg.INKLUSIVLEISTUNGEN.forEach((x) => (x.bestaetigt = true));
cfg.NICHT_ENTHALTEN.forEach((x) => (x.bestaetigt = true));
fs.writeFileSync(cfgPfad, JSON.stringify(cfg, null, 2));
const enPfad = path.join(d, 'src', 'lang', 'en.json');
if (fs.existsSync(enPfad)) {
  const en = JSON.parse(fs.readFileSync(enPfad, 'utf8'));
  Object.assign(en.cfg, { FIRMENNAME_OFFIZIELL: 'Testfirma', GEWERBE_ANGABEN: 'Test', STEUERNUMMER_USTID: 'Test' });
  en.cfg.ANSCHRIFT_IMPRESSUM.plz = '15316';
  en.cfg.ANSCHRIFT_IMPRESSUM.strasse = 'Teststraße 1';
  fs.writeFileSync(enPfad, JSON.stringify(en, null, 2));
  const ep = path.join(d, 'src', 'seiten-en', 'privacy.html');
  fs.writeFileSync(ep, fs.readFileSync(ep, 'utf8').replace(/to be added/g, 'Test Ltd'));
}
const ds = path.join(d, 'src', 'seiten', 'datenschutz.html');
fs.writeFileSync(ds, fs.readFileSync(ds, 'utf8').replace(/\[[A-ZÄÖÜ]{2,}[^\]]*\]/g, 'Testtext').replace(/Angabe folgt/g, 'Test GmbH'));
const out3 = bauen(d);
const start = lies(d, 'index.html');
pruefe('Alles ausgefüllt: Startseite indexierbar', /content="index, follow/.test(start), out3.split('\n').slice(-8).join(' | '));
pruefe('Alles ausgefüllt: sitemap.xml mit https://test-domain.de', fs.existsSync(path.join(d, 'dist', 'sitemap.xml')) && /<loc>https:\/\/test-domain\.de\/preise\/<\/loc>/.test(lies(d, 'sitemap.xml')));
pruefe('Alles ausgefüllt: robots.txt verweist auf Sitemap', /Sitemap: https:\/\/test-domain\.de\/sitemap\.xml/.test(lies(d, 'robots.txt')));
pruefe('Alles ausgefüllt: canonical mit echter Domain', /<link rel="canonical" href="https:\/\/test-domain\.de\/">/.test(start));
pruefe('Alles ausgefüllt: Danke-Seite bleibt noindex', /noindex/.test(lies(d, 'kontakt/danke/index.html')));
pruefe('Alles ausgefüllt: Offer-Schema mit minPrice erscheint erst jetzt', /"minPrice":499/.test(lies(d, 'website-unbegrenzte-seiten/index.html')));
pruefe('Alles ausgefüllt: Adresse im Organisations-Schema erst jetzt', /"postalCode":"15316"/.test(start));
pruefe('Vorschau bleibt trotzdem noindex', /noindex, nofollow/.test(fs.readFileSync(path.join(d, 'dist-preview', 'index.html'), 'utf8')));
fs.rmSync(d, { recursive: true, force: true });

console.log(`\nGo-live-Test: ${ok} bestanden, ${fail} fehlgeschlagen.`);
process.exit(fail ? 1 : 0);
