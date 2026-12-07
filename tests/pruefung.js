#!/usr/bin/env node
/*
 * Automatische Abschlussprüfung (Funktion, Sicherheit, Design/Mobile)
 * Voraussetzungen:
 *   - Live-Version (dist/) läuft unter https://localhost:8443 (Apache + PHP, .htaccess aktiv,
 *     Umgebungsvariable CW_TEST_MAIL=/tmp/cw-mail.log, damit keine echte Mail rausgeht)
 *   - Vorschau (dist-preview/) läuft unter http://127.0.0.1:8099
 * Aufruf:  node tests/pruefung.js [funktion|sicherheit|design|alle]
 */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const LIVE = 'https://localhost:8443';
const PREVIEW = 'http://127.0.0.1:8099';
const MAIL = '/tmp/cw-mail.log';
const ROOT = path.join(__dirname, '..');
const seiten = require('../tools/bericht-seiten.json');
const OUT = path.join(__dirname, 'out');
fs.mkdirSync(OUT, { recursive: true });

let ok = 0, fail = 0;
const log = [];
function pruefe(name, bedingung, info = '') {
  if (bedingung) { ok++; log.push(`  ✓ ${name}`); }
  else { fail++; log.push(`  ✗ ${name}${info ? ' → ' + info : ''}`); }
}
const mails = () => (fs.existsSync(MAIL) ? fs.readFileSync(MAIL, 'utf8') : '');
const warte = (ms) => new Promise((r) => setTimeout(r, ms));

async function funktion(browser) {
  log.push('\nDurchgang 1: Funktion');
  const ctx = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1280, height: 900 } });
  const page = await ctx.newPage();

  // Alle Seiten erreichbar, noindex aktiv (GO_LIVE=false)
  const cfgT = JSON.parse(require('fs').readFileSync(require('path').join(__dirname, '..', 'src', 'data', 'site.config.json'), 'utf8'));
  const frei = cfgT.GO_LIVE === true && cfgT.INDEXIERUNG_ERZWINGEN === true; // vom Inhaber freigegeben
  let alle200 = true, alleNoindex = true, alleIndex = true, telWa = true;
  for (const s of seiten) {
    const r = await ctx.request.get(LIVE + s.url, { maxRedirects: 0 });
    if (r.status() !== 200) { alle200 = false; log.push(`    ${s.url} → ${r.status()}`); continue; }
    const h = await r.text();
    if (!/<meta name="robots" content="noindex, nofollow">/.test(h)) alleNoindex = false;
    const sollGesperrt = s.index === false || (cfgT.EN_INDEXIEREN !== true && s.url.startsWith('/en/')) || /\/(kontakt\/(danke|fehler)|en\/contact\/(thank-you|error))\/|404/.test(s.url);
    if (!sollGesperrt && !/<meta name="robots" content="index, follow/.test(h)) alleIndex = false;
    if (!h.includes('href="tel:+4917662524849"') || !h.includes('href="https://wa.me/4917662524849"')) telWa = false;
  }
  pruefe(`Alle ${seiten.length} Seiten liefern HTTP 200`, alle200);
  if (frei) pruefe('Freigegeben: Seiten haben index, follow', alleIndex);
  else pruefe('GO-LIVE-Schutz: jede Seite hat noindex, nofollow', alleNoindex);
  pruefe('WhatsApp- (wa.me/4917662524849) und Telefon-Link (tel:+4917662524849) auf jeder Seite', telWa);
  const robots = await (await ctx.request.get(LIVE + '/robots.txt')).text();
  if (frei) {
    pruefe('robots.txt erlaubt Crawling und nennt die Sitemap', /Allow: \/\s*$/m.test(robots) && /Sitemap: https:\/\/clearwebstudio\.de\/sitemap\.xml/.test(robots));
    pruefe('sitemap.xml erreichbar', (await ctx.request.get(LIVE + '/sitemap.xml')).status() === 200);
  } else {
    pruefe('robots.txt sperrt alles (Disallow: /)', /Disallow: \/\s*$/m.test(robots));
    pruefe('keine sitemap.xml solange nicht freigegeben', (await ctx.request.get(LIVE + '/sitemap.xml')).status() === 404);
  }
  pruefe('llms.txt vorhanden', (await ctx.request.get(LIVE + '/llms.txt')).status() === 200);
  const r404 = await ctx.request.get(LIVE + '/gibt-es-nicht/');
  pruefe('eigene 404-Seite mit Status 404', r404.status() === 404 && (await r404.text()).includes('Diese Seite gibt es leider nicht'));

  // Kurzanfrage-Fenster
  fs.writeFileSync(MAIL, '');
  const kc = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1280, height: 900 } });
  // Fenster erscheint nur bei jedem 5. Seitenaufruf, nach 12 s und nach etwas Scrollen
  const kpc = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1280, height: 900 } });
  const kpp = await kpc.newPage();
  await kpp.goto(LIVE + '/preise/', { waitUntil: 'load' });
  await kpp.evaluate(() => localStorage.setItem('cw-aufrufe', '3'));
  await kpp.clock.install();
  await kpp.goto(LIVE + '/preise/', { waitUntil: 'load' }); // 4. Aufruf
  await kpp.evaluate(() => window.scrollTo(0, 2500)); await kpp.clock.runFor(20000);
  pruefe('Kurzanfrage-Fenster erscheint nicht bei jedem Aufruf (4. Aufruf)', !(await kpp.isVisible('[data-kurzanfrage]')));
  await kpp.goto(LIVE + '/preise/', { waitUntil: 'load' }); // 5. Aufruf
  await kpp.clock.runFor(6000);
  pruefe('Kurzanfrage-Fenster ist anfangs geschlossen (5. Aufruf, 6 s)', !(await kpp.isVisible('[data-kurzanfrage]')));
  await kpp.clock.runFor(7000);
  pruefe('Kurzanfrage-Fenster wartet auf Scrollen (13 s, nicht gescrollt)', !(await kpp.isVisible('[data-kurzanfrage]')));
  await kpp.evaluate(() => window.scrollTo(0, 2500)); await kpp.clock.runFor(500);
  pruefe('Kurzanfrage-Fenster erscheint nach 12 s und Scrollen beim 5. Aufruf', await kpp.isVisible('[data-kurzanfrage]'));
  const kp = kpp;
  await kp.fill('#p-name', 'Popup Kunde'); await kp.fill('#p-email', 'popup@example.org'); await kp.fill('#p-telefon', '0151 1234567'); await kp.check('#p-datenschutz');
  await kp.clock.runFor(4200); await warte(4200); // Zeitsperre: Browser-Uhr und echte Server-Zeit
  await kp.click('[data-kurzanfrage] [data-senden]');
  await kp.clock.runFor(1000);
  await kp.waitForSelector('[data-kurzanfrage] .formular__status.ist-ok, [data-kurzanfrage] .formular__status.ist-fehler', { timeout: 8000 });
  const mk = mails();
  pruefe('Kurzanfrage wird direkt verschickt (Name, E-Mail, Telefon)', await kp.isVisible('[data-kurzanfrage] .ist-ok') && mk.includes('popup@example.org') && mk.includes('0151 1234567') && mk.includes('Kurzanfrage-Fenster'), mk.slice(0, 200));
  await kp.evaluate(() => localStorage.setItem('cw-aufrufe', '9'));
  await kp.goto(LIVE + '/leistungen/', { waitUntil: 'load' });
  await kp.evaluate(() => window.scrollTo(0, 2500)); await kp.clock.runFor(15000);
  pruefe('Kurzanfrage-Fenster erscheint nach dem Absenden nicht erneut', !(await kp.isVisible('[data-kurzanfrage]')));
  await kpc.close();
  const kp2 = await kc.newPage();
  await kp2.goto(LIVE + '/leistungen/', { waitUntil: 'networkidle' });
  // Hell/Dunkel
  await kp2.click('[data-thema-knopf]');
  pruefe('Hell/Dunkel-Umschalter wechselt und merkt sich die Wahl', (await kp2.getAttribute('html', 'data-theme')) === 'hell' && (await kp2.evaluate(() => localStorage.getItem('cw-thema'))) === 'hell');
  await kp2.reload({ waitUntil: 'networkidle' });
  pruefe('Helle Ansicht bleibt nach Neuladen aktiv', (await kp2.getAttribute('html', 'data-theme')) === 'hell');
  await kp2.click('[data-thema-knopf]');
  // Seitenübergang
  await kp2.click('.kopf a[href="../preise/"]');
  pruefe('Seitenübergang mit Logo wird angezeigt', await kp2.evaluate(() => document.querySelector('.wechsel') && document.querySelector('.wechsel').classList.contains('ist-aktiv')));
  await kp2.waitForURL(/\/preise\/$/);
  pruefe('Seitenübergang führt zur Zielseite', kp2.url().endsWith('/preise/'));
  await kc.close();

  // Englische Version
  const ec = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1280, height: 900 } });
  const ep = await ec.newPage();
  await ep.goto(LIVE + '/preise/', { waitUntil: 'networkidle' });
  pruefe('Sprachschalter DE | EN in der Kopfzeile', await ep.isVisible('.kopf__innen > .sprache a[hreflang="en"]'));
  await ep.click('.kopf__innen > .sprache a[hreflang="en"]');
  await ep.waitForURL(/\/en\/pricing\/$/);
  pruefe('Schalter führt von /preise/ zur englischen Preisseite', ep.url().endsWith('/en/pricing/'));
  if (cfgT.EN_INDEXIEREN === true) pruefe('Englische Seite hat lang="en", ist indexierbar und hat hreflang de/en/x-default (x-default = Deutsch)', (await ep.getAttribute('html', 'lang')) === 'en' && (await ep.locator('link[rel="alternate"][hreflang]').count()) === 3 && /\/preise\/$/.test(await ep.getAttribute('link[hreflang="x-default"]', 'href')) && !/noindex/.test(await ep.getAttribute('meta[name="robots"]', 'content')));
  else pruefe('Englische Seite hat lang="en", ist nicht indexiert und ohne hreflang (Besucher kommen auf Deutsch an)', (await ep.getAttribute('html', 'lang')) === 'en' && (await ep.locator('link[rel="alternate"][hreflang]').count()) === 0 && /noindex/.test(await ep.getAttribute('meta[name="robots"]', 'content')));
  {
    const fc = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1280, height: 900 }, locale: 'de-DE' });
    const fp = await fc.newPage();
    await fp.goto(LIVE + '/en/pricing/', { waitUntil: 'load' }); await fp.waitForURL(/\/preise\/$/, { timeout: 5000 }).catch(() => {});
    pruefe('Direkter Aufruf einer englischen Seite mit deutschem Browser landet auf der deutschen Seite', new URL(fp.url()).pathname === '/preise/', fp.url());
    await fc.close();
    const gc = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1280, height: 900 }, locale: 'en-US' });
    const gp = await gc.newPage();
    await gp.goto(LIVE + '/en/pricing/', { waitUntil: 'load' }); await gp.waitForTimeout(1500);
    pruefe('Direkter Aufruf einer englischen Seite mit englischem Browser bleibt auf Englisch', new URL(gp.url()).pathname === '/en/pricing/' && await gp.isVisible('h1'), gp.url());
    await gc.close();
  }
  const enSeiten = seiten.filter((x) => x.url.startsWith('/en/'));
  let deutschReste = [];
  for (const x of enSeiten) {
    await ep.goto(LIVE + x.url, { waitUntil: 'load' });
    const txt = await ep.evaluate(() => { const m = document.querySelector('main').cloneNode(true); m.querySelectorAll('[lang="de"], .rband, .galerie, .branchen-chips, .marquee').forEach((e) => e.remove()); return m.innerText; });
    const treffer = txt.match(/\b(Sie|Ihre|und|für|oder|bitte|Kostenlos|Anfrage)\b/g);
    if (treffer && treffer.length > 2) deutschReste.push(x.url + ': ' + [...new Set(treffer)].join(','));
  }
  pruefe(`Englische Seiten (${enSeiten.length}) ohne deutsche Textreste`, deutschReste.length === 0, deutschReste.join(' | '));
  await ep.goto(LIVE + '/en/', { waitUntil: 'networkidle' });
  pruefe('Englische Startseite: Menü, Formular und Chatbot englisch', (await ep.textContent('.kopf')).includes('Pricing') && (await ep.textContent('#anfrage')).includes('What can I build for you?') && (await ep.textContent('.chatdemo')).includes('Book appointment'));
  await ep.click('.kopf__innen > .sprache a[hreflang="de"]');
  await ep.waitForURL((u) => new URL(u).pathname === '/');
  pruefe('Schalter führt von /en/ zurück zur deutschen Startseite', new URL(ep.url()).pathname === '/');
  await ec.close();
  fs.writeFileSync(MAIL, '');
  const en2 = await browser.newContext({ ignoreHTTPSErrors: true, javaScriptEnabled: false, reducedMotion: 'reduce' });
  const enp = await en2.newPage();
  await enp.goto(LIVE + '/en/contact/');
  await enp.fill('#f-name', 'English Client'); await enp.fill('#f-email', 'en@example.org'); await enp.fill('#f-nachricht', 'I need a website for my company, please.'); await enp.check('#f-datenschutz');
  await Promise.all([enp.waitForNavigation(), enp.click('[data-senden]')]);
  pruefe('Englisches Formular ohne JS → englische Danke-Seite + Mail', enp.url().endsWith('/en/contact/thank-you/') && mails().includes('en@example.org'), enp.url());
  await en2.close();

  // Cookie-Hinweis
  const cb = await browser.newContext({ ignoreHTTPSErrors: true, mitBanner: true });
  const cp = await cb.newPage();
  await cp.goto(LIVE + '/', { waitUntil: 'networkidle' });
  pruefe('Cookie-Hinweis erscheint beim ersten Besuch', await cp.isVisible('[data-consent-banner]'));
  pruefe('Cookie-Hinweis: „Nur notwendige“ und „Alle akzeptieren“ gleichwertig (beide gleiche Klasse)', (await cp.getAttribute('[data-consent="notwendig"]', 'class')) === (await cp.getAttribute('[data-consent="alle"]', 'class')));
  await cp.click('[data-consent="notwendig"]');
  pruefe('Cookie-Hinweis: Auswahl wird gespeichert und Hinweis verschwindet', !(await cp.isVisible('[data-consent-banner]')) && /"version":"2"/.test(await cp.evaluate(() => localStorage.getItem('cw-consent'))));
  await cp.reload({ waitUntil: 'networkidle' });
  pruefe('Cookie-Hinweis erscheint nach Auswahl nicht erneut', !(await cp.isVisible('[data-consent-banner]')));
  await cp.click('[data-consent-oeffnen]');
  pruefe('Cookie-Einstellungen jederzeit über den Fußbereich änderbar', await cp.isVisible('[data-consent-banner]'));
  pruefe('Cookie-Hinweis setzt keine Cookies', (await cb.cookies()).length === 0);
  await cb.close();

  // Navigation mobil
  const mob = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const mp = await mob.newPage();
  await mp.goto(LIVE + '/', { waitUntil: 'networkidle' });
  await mp.click('[data-menue]');
  await warte(400);
  pruefe('Handy-Menü öffnet sich', await mp.isVisible('#hauptnav a[href="preise/"]'));
  const navBox = await mp.evaluate(() => { const n = document.querySelector('#hauptnav'); const r = n.getBoundingClientRect(); const links = [...n.querySelectorAll('ul a')].map((a) => a.getBoundingClientRect()); return { h: r.height, alleSichtbar: links.every((l) => l.bottom <= window.innerHeight && l.height >= 48) }; });
  pruefe('Handy-Menü füllt den Bildschirm, alle Menüpunkte sichtbar und ≥ 48 px', navBox.h > 600 && navBox.alleSichtbar, JSON.stringify(navBox));
  pruefe('Menü-Knopf ist beschriftet („Schließen“)', (await mp.textContent('[data-menue-text]')).trim() === 'Schließen');
  await mp.keyboard.press('Escape');
  await warte(400);
  pruefe('Handy-Menü schließt mit Escape', !(await mp.isVisible('#hauptnav a[href="preise/"]')));
  pruefe('Untere Handy-Leiste sichtbar (Anrufen | WhatsApp | Anfrage)', (await mp.locator('.handyleiste a').count()) === 3 && await mp.isVisible('.handyleiste'));
  await mob.close();

  // Paket-Finder
  await page.goto(LIVE + '/', { waitUntil: 'networkidle' });
  const f = page.locator('[data-finder]').first();
  await f.scrollIntoViewIfNeeded();
  await f.locator('input[name="bedarf"][value="neu"]').check({ force: true }); await warte(400);
  await f.locator('input[name="seiten"][value="einige"]').check({ force: true }); await warte(400);
  await f.locator('input[name="ki"][value="ja"]').check({ force: true }); await warte(400);
  await f.locator('input[name="zeit"][value="sofort"]').check({ force: true }); await warte(500);
  const ergebnisSichtbar = await f.locator('[data-finder-ergebnis]').isVisible();
  const empf = ergebnisSichtbar ? await f.locator('[data-ergebnis-name]').textContent() : '';
  const link = await f.locator('[data-ergebnis-link]').getAttribute('href');
  pruefe('Paket-Finder zeigt Empfehlung (KI gewählt → Website + KI-Systeme, ab 699 €)', ergebnisSichtbar && /KI/.test(empf) && (await f.locator('[data-ergebnis-preis]').textContent()) === '699', empf);
  pruefe('Paket-Finder-Link füllt Kontaktformular vor (paket=ki&info=…)', /kontakt\/\?paket=ki&info=/.test(link), link);
  await page.goto(new URL(link, page.url()).toString(), { waitUntil: 'networkidle' });
  pruefe('Kontaktformular übernimmt Paket aus URL (Chip ausgewählt)', await page.isChecked('input[name="leistungen[]"][value="ki"]'));
  pruefe('Kontaktformular übernimmt Auswahl als Nachricht', (await page.inputValue('#f-nachricht')).includes('Paket-Finder'));

  // Startseite: großes Kontaktformular unten, Hero-Texte
  await page.goto(LIVE + '/', { waitUntil: 'networkidle' });
  pruefe('Startseite hat Kontaktformular mit Leistungs-Auswahl (#anfrage)', (await page.locator('#anfrage form[data-formular] input[name="leistungen[]"]').count()) >= 10);
  pruefe('Hero: „Websites + KI-Systeme für Unternehmen“ ohne „lokale“', (await page.textContent('.hero__pille')).trim() === 'Websites + KI-Systeme für Unternehmen');
  pruefe('Keine Erwähnung „lokale Unternehmen“ auf der Startseite', !/lokale(n)? Unternehmen/i.test(await page.textContent('body')));
  pruefe('„Alles ist möglich“-Bereich mit 7 Karten', (await page.locator('.mglk__karte').count()) === 7);
  pruefe('Bewertungen laufen als Band (2 Reihen, gegenläufig animiert)', (await page.locator('.rband__reihe').count()) === 2 && await page.evaluate(() => { const a = getComputedStyle(document.querySelector('.rband__reihe--rechts .rband__spur')).animationName; const b = getComputedStyle(document.querySelector('.rband__reihe--links .rband__spur')).animationName; return a === 'rband-rechts' && b === 'rband-links'; }));
  pruefe('3D-Handy im Hero mit 3 Beispielseiten', (await page.locator('[data-handy3d] [data-screen]').count()) === 3);
  await page.evaluate(() => window.scrollTo({ top: 500, behavior: 'instant' })); await warte(800);
  pruefe('3D-Handy dreht sich beim Scrollen', (await page.evaluate(() => getComputedStyle(document.querySelector('[data-handy3d]')).getPropertyValue('--dreh'))).trim() !== '0.00deg');
  pruefe('Überschriften bauen sich Buchstabe für Buchstabe auf', (await page.locator('.abschnitt-kopf h2 .z').count()) > 50);
  // Website-Check
  fs.writeFileSync(MAIL, '');
  await page.locator('#website-check').scrollIntoViewIfNeeded();
  await page.fill('#c-website-url', 'meine-firma-test.de');
  await page.fill('#c-name', 'Check Kunde'); await page.fill('#c-email', 'check@example.org'); await page.check('#c-datenschutz');
  await warte(4200);
  await page.click('#website-check [data-senden]');
  await page.waitForSelector('#website-check .formular__status.ist-ok, #website-check .formular__status.ist-fehler', { timeout: 8000 });
  const mc = mails();
  pruefe('Website-Check: Anfrage mit klickbarer Website-Adresse in der Mail', mc.includes('Website-Check: meine-firma-test.de') && mc.includes('https://meine-firma-test.de'), mc.slice(0, 300));

  // Chatbot-Demo
  await page.goto(LIVE + '/', { waitUntil: 'networkidle' });
  const anfragenVorher = [];
  page.on('request', (r) => { if (r.method() === 'GET' && /\/assets\//.test(new URL(r.url()).pathname)) return; anfragenVorher.push(r.method() + ' ' + r.url()); }); // nachgeladene Bilder beim Scrollen zählen nicht
  await page.locator('[data-frage="termin"]').first().click();
  await warte(1300);
  await page.locator('.chatdemo__verlauf .cd-slot').first().click();
  await warte(1300);
  pruefe('Chatbot-Demo: Terminauswahl führt zur Bestätigung', (await page.locator('.chatdemo__verlauf .cd-bestaetigt').count()) === 1);
  pruefe('Chatbot-Demo antwortet (Frage + Antwort erscheinen)', (await page.locator('.msg--ich').count()) === 2 && (await page.locator('.msg--bot').count()) >= 3);
  pruefe('Chatbot-Demo sendet keine Daten (keine Anfrage beim Klicken)', anfragenVorher.length === 0, anfragenVorher.join(', '));
  pruefe('Chatbot-Demo klar als Beispiel beschriftet', (await page.textContent('.chatdemo__hinweis')).includes('Beispiel-Demo'));

  // Lightbox
  await page.goto(LIVE + '/bewertungen/', { waitUntil: 'networkidle' });
  await page.locator('ul.galerie .galerie__link').first().click();
  await warte(300);
  pruefe('Bewertungs-Lightbox öffnet', await page.isVisible('.lightbox'));
  await page.keyboard.press('ArrowRight');
  pruefe('Lightbox: Pfeiltaste blättert weiter', (await page.textContent('.lightbox__zaehler')).startsWith('Bild 2'));
  await page.keyboard.press('Escape');
  pruefe('Lightbox: Escape schließt', !(await page.isVisible('.lightbox')));
  pruefe('Hinweis „Mit Zustimmung der Kunden veröffentlicht…“ vorhanden', (await page.textContent('main')).includes('Mit Zustimmung der Kunden veröffentlicht, persönliche Daten unkenntlich gemacht.'));

  // Kontaktformular mit JavaScript
  fs.writeFileSync(MAIL, '');
  await page.goto(LIVE + '/kontakt/', { waitUntil: 'networkidle' });
  await page.click('[data-senden]');
  pruefe('Formular: Pflichtfelder werden markiert', (await page.locator('.feld.hat-fehler').count()) === 4);
  pruefe('Formular: Datenschutz-Checkbox nicht vorausgewählt', !(await page.isChecked('#f-datenschutz')));
  await page.fill('#f-name', 'Testkunde Ümlaut');
  await page.fill('#f-email', 'test@example.org');
  pruefe('Leistungs-Auswahl ist zugeklappt, bis man sie antippt', !(await page.isVisible('[data-hauptformular] input[value="website"] + span')));
  await page.click('[data-hauptformular] .auswahl__kopf');
  await page.check('[data-hauptformular] input[name="leistungen[]"][value="website"]', { force: true });
  await page.check('[data-hauptformular] input[name="leistungen[]"][value="google-profil"]', { force: true });
  pruefe('Auswahl zeigt Anzahl und gewählte Leistungen im Kopf', (await page.textContent('[data-auswahl-zahl]')).trim() === '2' && (await page.textContent('[data-auswahl-info]')).includes('Google-Unternehmensprofil'));
  await page.fill('#f-website-url', 'www.alte-seite-beispiel.de');
  await page.fill('#f-branche', 'Elektriker');
  await page.fill('#f-nachricht', 'Ich brauche eine Website für meinen Betrieb. Grüße, ß ä ö ü €');
  await page.check('#f-datenschutz');
  await warte(4200); // Zeitsperre (mindestens 4 Sekunden)
  await page.click('[data-senden]');
  await page.waitForSelector('.formular__status.ist-ok, .formular__status.ist-fehler', { timeout: 8000 });
  const okSichtbar = await page.waitForSelector('[data-hauptformular] .formular__status.ist-ok', { state: 'visible', timeout: 5000 }).then(() => true).catch(() => false);
  pruefe('Formular: Erfolgsmeldung ohne Seitenwechsel', okSichtbar, await page.textContent('[data-hauptformular] [data-status]'));
  const m = mails();
  pruefe('Mail in Testausgabe: Empfänger, Betreff, Reply-To, Umlaute', m.includes('"an": "clearwebdesignstudio@gmail.com"') && m.includes('Neue Anfrage über die Website: Website (unbegrenzte Seiten), Google-Unternehmensprofil einrichten/pflegen') && m.includes('https://www.alte-seite-beispiel.de') && m.includes('"Reply-To": "test@example.org"') && m.includes('ß ä ö ü €'), m.slice(0, 300));
  await ctx.close();

  // Kontaktformular ohne JavaScript
  fs.writeFileSync(MAIL, '');
  const nojs = await browser.newContext({ ignoreHTTPSErrors: true, javaScriptEnabled: false, reducedMotion: 'reduce' });
  const np = await nojs.newPage();
  await np.goto(LIVE + '/kontakt/');
  await np.fill('#f-name', 'Ohne JS');
  await np.fill('#f-email', 'nojs@example.org');
  await np.fill('#f-nachricht', 'Anfrage ohne JavaScript, bitte melden.');
  await np.check('#f-datenschutz');
  await Promise.all([np.waitForNavigation(), np.click('[data-senden]')]);
  pruefe('Formular ohne JavaScript → Bestätigungsseite', np.url().endsWith('/kontakt/danke/'), np.url());
  pruefe('Formular ohne JavaScript → Mail versendet', mails().includes('nojs@example.org'));
  await np.goto(LIVE + '/');
  pruefe('Seite ohne JavaScript vollständig lesbar (Pakete + FAQ im HTML)', (await np.locator('.paket').count()) === 3 && (await np.locator('.faq__item').count()) > 3);
  await nojs.close();

  // Vorschau (Netlify) mit Formspree – Anfrage wird abgefangen, nichts geht an das echte Formspree
  const pv = await browser.newContext();
  const pp = await pv.newPage();
  let fsAnfrage = null;
  await pp.route('https://formspree.io/**', async (route) => { fsAnfrage = route.request(); await route.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true,"next":"/thanks"}' }); });
  await pp.goto(PREVIEW + '/kontakt/', { waitUntil: 'networkidle' });
  pruefe('Formspree: Formular zeigt auf https://formspree.io/f/xzernrwe (POST)', (await pp.getAttribute('[data-hauptformular]', 'action')) === 'https://formspree.io/f/xzernrwe' && (await pp.getAttribute('[data-hauptformular]', 'method')) === 'post');
  pruefe('Formspree: Honeypot heißt _gotcha', (await pp.locator('[data-hauptformular] input[name="_gotcha"]').count()) === 1);
  await pp.click('[data-hauptformular] .auswahl__kopf');
  await pp.check('[data-hauptformular] input[value="website"]', { force: true });
  await pp.fill('#f-name', 'Formspree Test'); await pp.fill('#f-email', 'fs@example.org'); await pp.fill('#f-telefon', '0151 999'); await pp.fill('#f-nachricht', 'Testanfrage über Formspree.'); await pp.check('#f-datenschutz');
  await pp.click('[data-hauptformular] [data-senden]');
  await pp.waitForSelector('[data-hauptformular] .formular__status.ist-ok, [data-hauptformular] .formular__status.ist-fehler', { timeout: 8000 });
  const fsBody = fsAnfrage ? fsAnfrage.postData() || '' : '';
  pruefe('Formspree: Erfolgsmeldung ohne Seitenwechsel', await pp.isVisible('[data-hauptformular] .ist-ok'));
  pruefe('Formspree: Betreff, E-Mail (Reply-To), Leistungen, Telefon werden gesendet', /Neue Anfrage über die Website: Website, unbegrenzte Seiten/.test(fsBody) && fsBody.includes('fs@example.org') && fsBody.includes('0151 999') && fsBody.includes('name="Leistungen"'), fsBody.slice(0, 300));
  pruefe('Formspree: interne Felder (token, kurzform) werden nicht gesendet', !/name="token"|name="kurzform"/.test(fsBody));
  const pr = await (await pv.request.get(PREVIEW + '/robots.txt')).text();
  pruefe('Vorschau: robots.txt Disallow + noindex-Meta', /Disallow: \//.test(pr) && /noindex, nofollow/.test(await (await pv.request.get(PREVIEW + '/')).text()));
  await pv.close();
}

async function sicherheit(browser) {
  log.push('\nDurchgang 2: Sicherheit und Technik');
  const ctx = await browser.newContext({ ignoreHTTPSErrors: true });
  const post = async (felder, opt = {}) => {
    const c = opt.ctx || ctx;
    const r = await c.request.post(LIVE + '/kontakt-senden.php', { form: felder, headers: { Accept: 'application/json' }, maxRedirects: 0 });
    return { status: r.status(), text: await r.text() };
  };
  const basis = { name: 'Sicherheit Test', email: 'sec@example.org', nachricht: 'Testnachricht für die Sicherheitsprüfung.', datenschutz: 'ja', paket: 'onepage' };
  const neuCtx = () => browser.newContext({ ignoreHTTPSErrors: true });

  fs.writeFileSync(MAIL, '');
  let c = await neuCtx();
  let r = await post({ ...basis, email: 'a@b.de\r\nBcc: opfer@example.org' }, { ctx: c });
  pruefe('Header-Injection im E-Mail-Feld wird abgelehnt (422)', r.status === 422 && !mails().includes('opfer@'), `${r.status} ${r.text}`);
  r = await post({ ...basis, name: 'Max\r\nBcc: opfer@example.org' }, { ctx: c });
  const m1 = mails();
  pruefe('Zeilenumbruch im Namen landet nicht im Mail-Header', !/\n(Bcc|Cc):/i.test(m1.split('"text"')[0] || ''), m1.slice(0, 200));
  await c.close();

  fs.writeFileSync(MAIL, '');
  c = await neuCtx();
  r = await post({ ...basis, name: '<script>alert(1)</script>' }, { ctx: c });
  pruefe('XSS im Namen: Antwort enthält kein ausführbares HTML', !r.text.includes('<script>'), r.text);
  pruefe('XSS: Mail ist reiner Text (Content-Type text/plain)', mails().includes('text/plain; charset=UTF-8'));
  await c.close();

  fs.writeFileSync(MAIL, '');
  c = await neuCtx();
  r = await post({ ...basis, firmen_webadresse: 'http://spam.example' }, { ctx: c });
  pruefe('Honeypot ausgefüllt → keine Mail', r.status === 200 && mails() === '');
  await c.close();

  c = await neuCtx();
  const tok = JSON.parse(await (await c.request.get(LIVE + '/kontakt-senden.php?token=1')).text()).token;
  fs.writeFileSync(MAIL, '');
  r = await post({ ...basis, token: tok }, { ctx: c });
  pruefe('Zeitsperre: sofortiges Absenden → keine Mail', mails() === '', r.text);
  r = await post({ ...basis, token: '123456789.' + 'a'.repeat(64) }, { ctx: c });
  pruefe('Manipuliertes Zeit-Token → abgelehnt (400)', r.status === 400);
  await c.close();

  r = await ctx.request.get(LIVE + '/kontakt-senden.php', { maxRedirects: 0 });
  pruefe('GET auf kontakt-senden.php → 405', r.status() === 405);

  c = await neuCtx();
  fs.writeFileSync(MAIL, '');
  const st = [];
  for (let i = 0; i < 4; i++) st.push((await post(basis, { ctx: c })).status);
  pruefe('Rate-Limit: 4. Anfrage in einer Sitzung → 429', st.join(',') === '200,200,200,429', st.join(','));
  await c.close();

  r = await post({ ...basis, email: 'kein-mail' }, { ctx: await neuCtx() });
  pruefe('Ungültige E-Mail → 422', r.status === 422);
  r = await post({ ...basis, datenschutz: '' }, { ctx: await neuCtx() });
  pruefe('Fehlende Datenschutz-Zustimmung → 422', r.status === 422);
  r = await post({ ...basis, nachricht: 'x'.repeat(20000) }, { ctx: await neuCtx() });
  pruefe('Überlange Nachricht wird gekürzt statt abzustürzen', r.status === 200);

  for (const p of ['/.htaccess', '/assets/', '/tools/check-seo.js', '/src/data/site.config.json']) {
    const s = (await ctx.request.get(LIVE + p, { maxRedirects: 0 })).status();
    pruefe(`Geschützt/nicht vorhanden: ${p} → ${s}`, s === 403 || s === 404);
  }
  const head = (await ctx.request.get(LIVE + '/')).headers();
  pruefe('Sicherheits-Header gesetzt (CSP, nosniff, Referrer, Frame, Permissions)', head['content-security-policy'] && head['x-content-type-options'] === 'nosniff' && head['referrer-policy'] && head['x-frame-options'] && head['permissions-policy']);
  const rd = await ctx.request.get('http://localhost:8080/preise', { maxRedirects: 0 });
  pruefe('HTTP → HTTPS mit Slash in EINEM Schritt (keine Kette)', rd.status() === 301 && rd.headers()['location'] === 'https://localhost:8080/preise/', rd.headers()['location']);

  // Netzwerk: keine Fremdanfragen beim Erstaufruf
  const pg = await ctx.newPage();
  const extern = new Set();
  pg.on('request', (q) => { const u = new URL(q.url()); if (!['localhost', '127.0.0.1'].includes(u.hostname) && u.protocol !== 'data:' && u.hostname !== 'cloud.umami.is') extern.add(u.hostname); });
  for (const u of ['/', '/preise/', '/kontakt/', '/website-fuer-elektriker/', '/ratgeber/was-kostet-eine-website/', '/bewertungen/']) await pg.goto(LIVE + u, { waitUntil: 'networkidle' });
  pruefe('Keine Anfragen an Fremddomains außer der Statistik Umami (6 Seiten geladen)', extern.size === 0, [...extern].join(', '));
  const fonts = await pg.evaluate(() => performance.getEntriesByType('resource').filter((e) => /\.woff2/.test(e.name)).map((e) => e.name));
  pruefe('Schriften lokal geladen (woff2 vom eigenen Server)', fonts.length > 0 && fonts.every((x) => x.startsWith(LIVE)), fonts.join(', '));
  const cookies = await ctx.cookies();
  await ctx.close();
  const frisch = await browser.newContext({ ignoreHTTPSErrors: true });
  const fp = await frisch.newPage();
  await fp.goto(LIVE + '/', { waitUntil: 'networkidle' });
  pruefe('Beim Besuch werden keine Cookies gesetzt', (await frisch.cookies()).length === 0);
  await frisch.close();
}

async function design(browser) {
  log.push('\nDurchgang 4: Design und Mobile');
  const breiten = [360, 390, 412, 768, 1024, 1280, 1440, 1920];
  const ctx = await browser.newContext({ ignoreHTTPSErrors: true });
  const page = await ctx.newPage();
  const ueberlauf = [];
  const konsole = [];
  page.on('console', (m) => { if (m.type() === 'error') konsole.push(m.text()); });
  page.on('pageerror', (e) => konsole.push(e.message));
  for (const w of breiten) {
    await page.setViewportSize({ width: w, height: 900 });
    const liste = w === 360 || w === 1920 ? seiten : seiten.filter((s, i) => i % 4 === 0);
    for (const s of liste) {
      await page.goto(LIVE + s.url, { waitUntil: 'load' });
      const x = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      if (x > 0) ueberlauf.push(`${w}px ${s.url} (+${x}px)`);
    }
  }
  pruefe(`Kein horizontales Scrollen (8 Breiten, alle Seiten bei 360 und 1920 px)`, ueberlauf.length === 0, ueberlauf.slice(0, 8).join('; '));
  pruefe('Keine JavaScript-Fehler in der Konsole', konsole.length === 0, konsole.slice(0, 3).join(' | '));

  // Handy-Leiste verdeckt nichts
  await page.setViewportSize({ width: 390, height: 844 });
  let verdeckt = [];
  for (const u of ['/', '/kontakt/', '/preise/', '/website-fuer-elektriker/']) {
    await page.goto(LIVE + u, { waitUntil: 'load' });
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await warte(300);
    const r = await page.evaluate(() => { const a = document.querySelector('.fuss__unten').getBoundingClientRect(); const b = document.querySelector('.handyleiste').getBoundingClientRect(); return { a: a.bottom, b: b.top }; });
    if (r.a > r.b + 1) verdeckt.push(u);
  }
  pruefe('Untere Handy-Leiste verdeckt keinen Inhalt (Fußzeile vollständig sichtbar)', verdeckt.length === 0, verdeckt.join(', '));

  // Tippflächen
  await page.goto(LIVE + '/', { waitUntil: 'load' });
  const klein = await page.evaluate(() => [...document.querySelectorAll('.btn, .chip, .handyleiste a, .menue-knopf, .faq__item summary, .option__box, .fuss a, .brotkrumen a, .linkkarte, .branchen-chips a')]
    .filter((e) => e.offsetParent !== null).map((e) => ({ t: (e.textContent || '').trim().slice(0, 30), h: e.getBoundingClientRect().height })).filter((x) => x.h > 0 && x.h < 47.5));
  pruefe('Tippflächen mindestens 48 px hoch (Handy)', klein.length === 0, JSON.stringify(klein.slice(0, 5)));
  const fs16 = await page.evaluate(() => { const i = document.createElement('div'); return true; });
  await page.goto(LIVE + '/kontakt/', { waitUntil: 'load' });
  const schrift = await page.evaluate(() => [...document.querySelectorAll('.formular input:not([type=checkbox]):not([type=hidden]), .formular textarea, .formular select')].map((e) => parseFloat(getComputedStyle(e).fontSize)));
  pruefe('Formularfelder mit 16 px Schrift (kein Zoom auf iOS)', schrift.every((x) => x >= 16), schrift.join(','));

  // Reduzierte Bewegung
  const rm = await browser.newContext({ ignoreHTTPSErrors: true, reducedMotion: 'reduce', viewport: { width: 1280, height: 900 } });
  const rp = await rm.newPage();
  await rp.goto(LIVE + '/', { waitUntil: 'load' });
  // Entscheidung des Inhabers: Animationen laufen auch bei „Bewegung reduzieren“
  const anim = await rp.evaluate(() => getComputedStyle(document.querySelector('.marquee__spur')).animationName);
  const t1 = await rp.evaluate(() => getComputedStyle(document.querySelector('.marquee__spur')).transform); await warte(1200);
  const t2 = await rp.evaluate(() => getComputedStyle(document.querySelector('.marquee__spur')).transform);
  pruefe('„Bewegung reduzieren“ eingestellt: Laufband läuft trotzdem', anim !== 'none' && t1 !== t2, anim);
  await rp.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 500) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 60)); } });
  await warte(1200);
  const versteckt = await rp.evaluate(() => [...document.querySelectorAll('.reveal')].filter((e) => getComputedStyle(e).opacity !== '1').length);
  pruefe('„Bewegung reduzieren“ eingestellt: alle Inhalte werden beim Scrollen eingeblendet', versteckt === 0, String(versteckt));
  pruefe('„Bewegung reduzieren“ eingestellt: Sprungmarken springen direkt (kein weiches Scrollen)', (await rp.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior)) === 'auto');
  await rm.close();

  // Screenshots für die Sichtprüfung
  const shots = [['/', 'start'], ['/preise/', 'preise'], ['/website-erstellen-lassen/', 'leistung'], ['/website-fuer-elektriker/', 'branche'], ['/kontakt/', 'kontakt'], ['/ratgeber/was-kostet-eine-website/', 'ratgeber']];
  for (const [vw, vh] of [[390, 844], [1440, 900]]) {
    const sc = await browser.newContext({ ignoreHTTPSErrors: true, viewport: { width: vw, height: vh }, deviceScaleFactor: 1 });
    const sp = await sc.newPage();
    for (const [u, n] of shots) {
      await sp.goto(LIVE + u, { waitUntil: 'networkidle' });
      await sp.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 400) { window.scrollTo({ top: y, behavior: 'instant' }); await new Promise((r) => setTimeout(r, 90)); } window.scrollTo({ top: 0, behavior: 'instant' }); });
      await warte(900);
      await sp.screenshot({ path: path.join(OUT, `${n}-${vw}.png`), fullPage: true });
    }
    await sc.close();
  }
  pruefe('Screenshots 390×844 und 1440×900 erstellt (tests/out/)', true);
  await ctx.close();
}

(async () => {
  const welche = process.argv[2] || 'alle';
  const browser = await chromium.launch();
  // Cookie-Hinweis in den Tests vorab bestätigen (außer im eigenen Consent-Test), damit er keine Klicks verdeckt
  const orig = browser.newContext.bind(browser);
  browser.newContext = async (o = {}) => {
    const { mitBanner, ...rest } = o;
    const c = await orig(rest);
    // Statistik-Skript (Umami) im Test durch eine Attrappe ersetzen – die Testumgebung hat keinen Zugang zu cloud.umami.is
    await c.route('https://cloud.umami.is/**', (r) => r.fulfill({ contentType: 'application/javascript', body: 'window.umami={track:function(){}};' }));
    if (!mitBanner) await c.addInitScript(() => { try { localStorage.setItem('cw-consent', JSON.stringify({ version: '2', datum: 'test', statistik: false, medien: false })); } catch (e) {} });
    return c;
  };
  try {
    if (welche === 'alle' || welche === 'funktion') await funktion(browser);
    if (welche === 'alle' || welche === 'sicherheit') await sicherheit(browser);
    if (welche === 'alle' || welche === 'design') await design(browser);
  } catch (e) { fail++; log.push('  ✗ Testabbruch: ' + e.message); }
  await browser.close();
  console.log(log.join('\n'));
  console.log(`\nErgebnis: ${ok} bestanden, ${fail} fehlgeschlagen.`);
  fs.writeFileSync(path.join(OUT, `ergebnis-${welche}.txt`), log.join('\n') + `\n\nErgebnis: ${ok} bestanden, ${fail} fehlgeschlagen.\n`);
  process.exit(fail ? 1 : 0);
})();
