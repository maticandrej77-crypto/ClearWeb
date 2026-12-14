#!/usr/bin/env node
/*
 * Clearwebdesign Studio – Build-Skript
 * Aufruf:  node build.js
 * Erzeugt:
 *   dist/            fertige Website für IONOS (inkl. .htaccess und kontakt-senden.php)
 *   dist-preview/    Vorschau für Netlify Drop (noindex, Formular im Demo-Modus)
 *   clearweb-live.zip / clearweb-preview.zip
 * Keine zusätzlichen npm-Pakete nötig (nur Node.js ab Version 22).
 */
'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');
const { pruefeGoLive } = require('./tools/check-golive.js');
const { textAusHtml, aehnlichkeit } = require('./tools/check-aehnlichkeit.js');

const ROOT = __dirname;
const SRC = path.join(ROOT, 'src');
const HEUTE = new Date().toISOString().slice(0, 10);
const AEHNLICHKEIT_GRENZE = 0.30;
const MIN_WOERTER = 500;

// ---------------------------------------------------------------- Hilfen
const lies = (p) => fs.readFileSync(p, 'utf8');
const liesJson = (p) => JSON.parse(lies(p));
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const ohneTags = (s) => String(s).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const entities = (s) => s.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"');
const PLATZHALTER_RE = /\[[A-ZÄÖÜ][A-ZÄÖÜ0-9 ,.:\/§\-–()+?!]*[A-ZÄÖÜ0-9)?!.]?(?:[:,][^\]]*)?\]/g;
const istPlatzhalter = (s) => /\[[A-ZÄÖÜ]{2,}/.test(String(s));
const warnungen = new Set();
function warnung(t) { warnungen.add(t); }
function mkdirp(p) { fs.mkdirSync(p, { recursive: true }); }
function rmrf(p) { fs.rmSync(p, { recursive: true, force: true }); }
function get(obj, pfad) { return pfad.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj); }
function euro(n) { return `${n} €`; }

const cfgDe = liesJson(path.join(SRC, 'data', 'site.config.json'));
const tDe = liesJson(path.join(SRC, 'lang', 'de.json'));
const tEn = fs.existsSync(path.join(SRC, 'lang', 'en.json')) ? liesJson(path.join(SRC, 'lang', 'en.json')) : null;
function tiefMischen(a, b) {
  if (Array.isArray(b) || typeof b !== 'object' || b === null) return b;
  const o = { ...a };
  for (const k of Object.keys(b)) o[k] = (a && typeof a[k] === 'object' && !Array.isArray(a[k])) ? tiefMischen(a[k], b[k]) : b[k];
  return o;
}
// Formular-Ziel: "formspree" (Standard, wenn Endpoint gesetzt) oder "php" (eigenes Skript auf IONOS). Für Tests: CW_FORMULAR=php
// Besucherstatistik (Umami, cookiefrei) – nur in der Live-Version und nur, wenn eine Website-ID eingetragen ist
const UMAMI = /^[0-9a-f-]{36}$/.test(cfgDe.UMAMI_WEBSITE_ID || '') && /^https:\/\/[\w.-]+\/[\w./-]+\.js$/.test(cfgDe.UMAMI_SKRIPT || '');
const FORMULAR = process.env.CW_FORMULAR || (cfgDe.FORMULAR_ZIEL === 'formspree' && /^https:\/\/formspree\.io\/f\/\w+$/.test(cfgDe.FORMSPREE_ENDPOINT || '') ? 'formspree' : 'php');
const cfgEn = tEn ? tiefMischen(cfgDe, tEn.cfg || {}) : cfgDe;
// Aktive Sprache (wird je Seite umgeschaltet)
let cfg = cfgDe;
let t = tDe;
let sprache = 'de';
function setzeSprache(l) { sprache = l === 'en' && tEn ? 'en' : 'de'; cfg = sprache === 'en' ? cfgEn : cfgDe; t = sprache === 'en' ? tEn : tDe; }
const T = (k, de) => (get(t, k) !== undefined ? get(t, k) : de);
const branchenDaten = liesJson(path.join(SRC, 'data', 'branchen.json'));
const bewertungen = liesJson(path.join(SRC, 'data', 'bewertungen.json'));
const referenzen = liesJson(path.join(SRC, 'data', 'referenzen.json'));
const googleBewertungen = liesJson(path.join(SRC, 'data', 'google-bewertungen.json'));
const ICONS = require('./src/vorlagen/icons.js');

const domainOffen = istPlatzhalter(cfg.DOMAIN) || !cfg.DOMAIN;
const HOST = domainOffen ? 'domain-platzhalter.invalid' : (cfg.MIT_WWW ? 'www.' : '') + cfg.DOMAIN.replace(/^www\./, '');
const BASIS = cfg.BASIS_PFAD.endsWith('/') ? cfg.BASIS_PFAD : cfg.BASIS_PFAD + '/';
const BASE_URL = `https://${HOST}${BASIS.replace(/\/$/, '')}`;
const abs = (url) => BASE_URL + url;

// ---------------------------------------------------------------- Vorlagen
const VORLAGEN = path.join(SRC, 'vorlagen');
const BAUSTEINE = path.join(VORLAGEN, 'bausteine');
const bausteinCache = {};
function baustein(name) {
  const key = sprache + ':' + name;
  if (!bausteinCache[key]) {
    const en = path.join(BAUSTEINE, name + '.en.html');
    bausteinCache[key] = lies(sprache === 'en' && fs.existsSync(en) ? en : path.join(BAUSTEINE, name + '.html'));
  }
  return bausteinCache[key];
}

/** Liest eine Seitendatei: <!--META { json } --> danach HTML */
function liesSeite(datei) {
  const roh = lies(datei);
  const m = roh.match(/^\s*<!--META\s*([\s\S]*?)-->\s*/);
  if (!m) throw new Error('META-Block fehlt in ' + datei);
  let meta;
  try { meta = JSON.parse(m[1]); } catch (e) { throw new Error('META-JSON fehlerhaft in ' + datei + ': ' + e.message); }
  return { meta, html: roh.slice(m[0].length) };
}

// ---------------------------------------------------------------- Registry aller Seiten
const seiten = []; // {url, meta, html, art}
function registriere(s) {
  if (seiten.find((x) => x.url === s.url)) throw new Error('Doppelte URL: ' + s.url);
  seiten.push(s);
}

for (const datei of fs.readdirSync(path.join(SRC, 'seiten')).filter((f) => f.endsWith('.html')).sort()) {
  const { meta, html } = liesSeite(path.join(SRC, 'seiten', datei));
  if (meta.nurWenn && !cfg[meta.nurWenn]) continue;
  meta.lang = 'de';
  registriere({ url: meta.url, meta, html, art: 'seite', datei: 'src/seiten/' + datei });
}
// Englische Seiten (src/seiten-en): META "de" verweist auf das deutsche Gegenstück
const PAARE = {};
if (tEn && fs.existsSync(path.join(SRC, 'seiten-en'))) {
  for (const datei of fs.readdirSync(path.join(SRC, 'seiten-en')).filter((f) => f.endsWith('.html')).sort()) {
    const { meta, html } = liesSeite(path.join(SRC, 'seiten-en', datei));
    meta.lang = 'en';
    registriere({ url: meta.url, meta, html, art: 'seite', datei: 'src/seiten-en/' + datei });
    if (meta.de) { PAARE[meta.url] = meta.de; PAARE[meta.de] = meta.url; }
  }
}

const ratgeberDateien = fs.readdirSync(path.join(SRC, 'data', 'ratgeber')).filter((f) => f.endsWith('.html')).sort();
for (const datei of ratgeberDateien) {
  const { meta, html } = liesSeite(path.join(SRC, 'data', 'ratgeber', datei));
  if (meta.aktiv === false) continue;
  meta.url = `/ratgeber/${meta.slug}/`;
  meta.eltern = [{ name: 'Ratgeber', url: '/ratgeber/' }];
  meta.seitentyp = 'Article';
  registriere({ url: meta.url, meta, html, art: 'ratgeber', datei: 'src/data/ratgeber/' + datei });
}

// Branchen: zunächst alle mit Inhalt anlegen, Ähnlichkeitsprüfung entscheidet später mit
const branchenBericht = [];
for (const b of branchenDaten.branchen) {
  if (!b.aktiv) { branchenBericht.push({ name: b.name, slug: b.slug, status: 'inaktiv', grund: b.grund_inaktiv || 'Noch kein eigener, geprüfter Inhalt' }); continue; }
  const meta = {
    url: `/website-fuer-${b.slug}/`,
    titel: b.titel,
    beschreibung: b.beschreibung,
    crumb: b.name,
    eltern: [{ name: 'Branchen', url: '/branchen/' }],
    faq: b.faq,
    keyword: b.suchbegriffe[0],
    neben: b.suchbegriffe.slice(1),
    seitentyp: 'WebPage',
    service: { name: `Website für ${b.name}`, preis: b.paket },
    aenderung: b.aenderung || branchenDaten.stand,
    ogtitel: b.h1
  };
  registriere({ url: meta.url, meta, html: null, art: 'branche', branche: b, datei: 'src/data/branchen.json' });
}

const seiteNach = (url) => seiten.find((s) => s.url === url);

// ---------------------------------------------------------------- Helfer für Inhalte ({{@name args}})
function icon(name, cls = 'ic') {
  const p = ICONS[name];
  if (!p) throw new Error('Icon fehlt: ' + name);
  return `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${p}</svg>`;
}

function platzhalterBadge(item) {
  return item.bestaetigt ? '' : ' <span class="ph-mini">[BESTÄTIGEN]</span>';
}

const helfer = {
  icon: (a) => icon(a[0], a[1] || 'ic'),
  preis: (a) => euro(cfg.PREISE[a[0]].ab),
  inklusiv(a) {
    const paket = a[0];
    const items = cfg.INKLUSIVLEISTUNGEN.filter((i) => !paket || i.pakete.includes(paket));
    return `<ul class="check">${items.map((i) => `<li>${icon('check')}<span>${esc(i.text)}${platzhalterBadge(i)}</span></li>`).join('')}</ul>`;
  },
  nichtenthalten() {
    return `<ul class="x-list">${cfg.NICHT_ENTHALTEN.map((i) => `<li>${icon('minus')}<span>${esc(i.text)}${platzhalterBadge(i)}</span></li>`).join('')}</ul>`;
  },
  pakete(a) { return renderPakete(a[0] === 'kompakt'); },
  vergleich() { return renderVergleich(); },
  faq(a, ctx) { return renderFaq(ctx.meta.faq || [], a[0]); },
  links(a) { return renderLinkKarten(a); },
  branchenlinks(a) { return renderBranchenLinks(a[0] ? Number(a[0]) : 0); },
  marquee() { return renderMarquee(); },
  ratgeberliste() { return renderRatgeberListe(); },
  weitereleistungen() {
    return `<div class="grid-${cfg.WEITERE_LEISTUNGEN.length % 2 === 0 ? '2' : '3'}">${cfg.WEITERE_LEISTUNGEN.map((w) => `<a class="card card--link tilt" href="${w.url}"><span class="card__kicker">${esc(w.preis)}</span><h3>${esc(w.name)}</h3><span class="card__more">${t.mehr} ${icon('arrow')}</span></a>`).join('')}</div>`;
  },
  galerie(a) { return a[0] === 'band' ? renderBand() : renderGalerie(a[0] ? Number(a[0]) : 0); },
  referenzen() { return renderReferenzen(); },
  googlebewertungen() { return renderGoogleBewertungen(); },
  kontaktformular() { return renderTpl(baustein('kontaktformular'), {}); },
  cfg: (a) => esc(get(cfg, a[0])),
  telefon: () => `<a href="${cfg.TELEFON_LINK}">${esc(cfg.TELEFON_ANZEIGE)}</a>`,
  whatsapp: () => `<a href="${cfg.WHATSAPP_LINK}" rel="noopener">WhatsApp: ${esc(cfg.TELEFON_ANZEIGE)}</a>`,
  email: () => `<a href="mailto:${cfg.EMAIL}">${esc(cfg.EMAIL)}</a>`,
  baustein: (a, ctx) => renderTpl(baustein(a[0]), ctx),
  fussbranchen: () => aktiveBranchen().slice(0, 8).map((x) => `<li><a href="${x.url}">${esc(x.branche.name)}</a></li>`).join(''),
  fussleistungen: () => T('fuss_leistungen', ['/website-erstellen-lassen/', '/one-page-website-erstellen-lassen/', '/website-unbegrenzte-seiten/', '/landingpage-erstellen-lassen/', '/ki-chatbot-fuer-website/', '/individuelle-webanwendungen/', '/weitere-leistungen/']).map((u) => { const x = seiteNach(u); return x ? `<li><a href="${u}">${esc(x.meta.linktext || x.meta.crumb)}</a></li>` : ''; }).join(''),
  jahr: () => String(new Date().getFullYear()),
  versprechen(a) {
    const art = a[0] || 'karten';
    const liste = cfg.VERSPRECHEN.slice(0, a[1] ? Number(a[1]) : 99);
    if (art === 'leiste') return `<ul class="vleiste" data-shared>${liste.map((v) => `<li>${icon(v.icon)}<span>${esc(v.titel)}</span></li>`).join('')}</ul><!--/shared-->`;
    return `<div class="vkarten" data-shared>${liste.map((v, i) => `<article class="vkarte spot reveal" style="--i:${i % 3}"><span class="vkarte__ic">${icon(v.icon)}</span><h3>${esc(v.titel)}</h3><p>${esc(v.text)}</p></article>`).join('')}</div><!--/shared-->`;
  },
  fakten() {
    const f = cfg.FAKTEN;
    const L = T('fakten', ['Projekte und Referenzen', 'zufriedene Kunden', 'bis zum kostenlosen Entwurf', 'für Sie erreichbar', 'Tage']);
    const z = [[f.referenzen, L[0]], [f.zufriedenheit, L[1]], [f.entwurf_tage + ' ' + L[4], L[2]], ['24/7', L[3]]];
    return `<dl class="fakten" data-shared>${z.map(([w, l], i) => `<div class="fakt reveal" style="--i:${i}"><dt class="fakt__wert" data-zaehlen>${esc(w)}</dt><dd>${esc(l)}</dd></div>`).join('')}</dl><!--/shared-->`;
  },
  seitenleiste(a) {
    const [pk, ...urls] = a;
    let html = '<div class="seitenleiste" data-shared>';
    if (pk && pk !== '-' && cfg.PREISE[pk]) {
      const p = cfg.PREISE[pk];
      html += `<aside class="b-paket" aria-label="${T('ui.passendes_paket', 'Passendes Paket')}"><p class="eyebrow">${T('ui.passendes_paket', 'Passendes Paket')}</p><p class="b-paket__name">${esc(p.name)} <span>${t.ab} ${euro(p.ab)}</span></p><p>${esc(p.kurz)}.</p><div class="btn-reihe"><a class="btn btn--primary magnet" href="${T('urls.kontakt', '/kontakt/')}?paket=${pk}">${t.cta_anfrage}</a><a class="btn btn--ghost" href="${T('urls.preise', '/preise/')}">${T('ui.alle_preise', 'Alle Preise')}</a></div></aside>`;
    }
    if (urls.length) {
      html += `<nav class="b-verwandt" aria-label="${T('ui.verwandte', 'Verwandte Seiten')}"><p class="eyebrow">${T('ui.passend_dazu', 'Passend dazu')}</p><ul>${urls.map((u) => { const x = seiteNach(u); if (!x) { warnung('Seitenleiste: Seite nicht vorhanden, übersprungen: ' + u); return ''; } return `<li><a href="${u}">${esc(x.meta.linktext || x.meta.crumb)}</a></li>`; }).join('')}</ul></nav>`;
    }
    return html + '</div><!--/shared-->';
  }
};

function renderTpl(tpl, ctx) {
  let out = tpl;
  // Bedingungen (innerste zuerst)
  const ifRe = /\{\{#if (!?)([\w.]+)\}\}((?:(?!\{\{#if )[\s\S])*?)(?:\{\{else\}\}((?:(?!\{\{#if )[\s\S])*?))?\{\{\/if\}\}/;
  let guard = 0;
  while (ifRe.test(out) && guard++ < 500) {
    out = out.replace(ifRe, (_, neg, key, ja, nein = '') => {
      let v = key.startsWith('cfg.') ? get(cfg, key.slice(4)) : get(ctx, key);
      if (Array.isArray(v)) v = v.length > 0;
      return (neg ? !v : !!v) ? ja : nein;
    });
  }
  // Helfer
  out = out.replace(/\{\{@([\w]+)((?:\s+[^\s}]+)*)\s*\}\}/g, (_, name, args) => {
    const f = helfer[name];
    if (!f) throw new Error('Unbekannter Helfer: ' + name);
    return f(args.trim() ? args.trim().split(/\s+/) : [], ctx);
  });
  // Texte
  out = out.replace(/\{\{\{([\w.]+)\}\}\}/g, (_, k) => String(k.startsWith('cfg.') ? get(cfg, k.slice(4)) ?? '' : k.startsWith('t.') ? get(t, k.slice(2)) ?? '' : get(ctx, k) ?? ''));
  out = out.replace(/\{\{([\w.]+)\}\}/g, (_, k) => {
    const v = k.startsWith('cfg.') ? get(cfg, k.slice(4)) : k.startsWith('t.') ? get(t, k.slice(2)) : get(ctx, k);
    if (v === undefined) throw new Error('Unbekannter Platzhalter in Vorlage: {{' + k + '}}');
    return esc(v);
  });
  return out;
}

// ---------------------------------------------------------------- Bausteine als Funktionen
function renderPakete(kompakt) {
  const order = ['onepage', 'website', 'ki'];
  const texte = {
    onepage: 'Für den schnellen, professionellen Start: Leistungen, Kontakt und alles Wichtige auf einer Seite.',
    website: 'Die vollständige Website mit beliebig vielen Unterseiten und Top-SEO, damit Sie bei Google gefunden werden.',
    ki: 'Ihre Website plus KI-Chatbot, Admin- oder Login-Bereich, Rechner, Buchungssystem oder was immer Sie brauchen.'
  };
  const karten = order.map((k, i) => {
    const p = cfg.PREISE[k];
    const items = cfg.INKLUSIVLEISTUNGEN.filter((x) => x.pakete.includes(k)).slice(0, kompakt ? 7 : 99);
    const hervor = k === 'website';
    return `<article class="paket${hervor ? ' paket--hervor' : ''} tilt reveal" style="--i:${i}">
  ${hervor ? `<span class="paket__badge">${T('pakete.badge', 'Alles dabei')}</span>` : ''}
  <h3 class="paket__name">${esc(p.name)}</h3>
  <p class="paket__preis"><span class="paket__ab">${t.ab}</span> <span class="paket__zahl">${p.ab}</span><span class="paket__eur"> €</span></p>
  <p class="paket__kurz">${esc(p.kurz)}</p>
  <p class="paket__text">${T('pakete.' + k, texte[k])}</p>
  <ul class="check check--klein">${items.map((x) => `<li>${icon('check')}<span>${esc(x.text)}</span></li>`).join('')}</ul>
  <p class="paket__kompromiss">${icon('handshake')} <span>${esc(cfg.KOMPROMISS_HINWEIS)}</span></p>
  <div class="paket__aktionen">
    <a class="btn ${hervor ? 'btn--primary' : 'btn--ghost'} magnet" href="${T('urls.kontakt', '/kontakt/')}?paket=${k}">${t.paket_waehlen}</a>
    <a class="paket__mehr" href="${p.url}">${T('pakete.details', 'Details zum Paket')} ${icon('arrow')}</a>
  </div>
</article>`;
  });
  return `<div class="pakete">${karten.join('')}</div>
<p class="preishinweis">${icon('info')} <span>${T('pakete.hinweis', 'Alle Preise sind „ab“-Preise.')} ${esc(cfg.PREISHINWEIS)}</span></p>`;
}

function renderVergleich() {
  const ks = ['onepage', 'website', 'ki'];
  const kopf = ks.map((k) => `<th scope="col"><span class="vgl__name">${esc(cfg.PREISE[k].name)}</span><span class="vgl__preis">${t.ab} ${euro(cfg.PREISE[k].ab)}</span></th>`).join('');
  const zeilen = cfg.INKLUSIVLEISTUNGEN.map((i) => `<tr><th scope="row">${esc(i.text)}${platzhalterBadge(i)}</th>${ks.map((k) => `<td>${i.pakete.includes(k) ? `${icon('check', 'ic ic--ja')}<span class="sr">${T('pakete.enthalten', 'enthalten')}</span>` : `${icon('minus', 'ic ic--nein')}<span class="sr">${T('pakete.nicht_enthalten', 'nicht enthalten')}</span>`}</td>`).join('')}</tr>`).join('');
  const tabelle = `<div class="vgl-wrap"><table class="vgl"><caption class="sr">${T('pakete.vergleich', 'Paketvergleich der drei Website-Pakete')}</caption><thead><tr><td></td>${kopf}</tr></thead><tbody>${zeilen}</tbody></table></div>`;
  return tabelle;
}

function renderFaq(faq, ueberschrift) {
  if (!faq || !faq.length) return '';
  // Gruppen: {gruppe:"..."} Einträge trennen
  let html = '';
  let offen = false;
  for (const f of faq) {
    if (f.gruppe) {
      if (offen) html += '</div>';
      html += `<h3 class="faq__gruppe">${esc(f.gruppe)}</h3><div class="faq">`;
      offen = true;
      continue;
    }
    if (!offen) { html += '<div class="faq">'; offen = true; }
    html += `<details class="faq__item"><summary><span>${esc(f.f)}</span>${icon('plus', 'ic faq__ic')}</summary><div class="faq__a"><p>${f.a}</p></div></details>`;
  }
  if (offen) html += '</div>';
  return html;
}

function renderLinkKarten(urls) {
  return `<div class="linkkarten">${urls.map((u) => {
    const s = seiteNach(u);
    if (!s) { warnung('Linkkarte übersprungen, Seite nicht vorhanden: ' + u); return ''; }
    const label = s.meta.linktext || s.meta.crumb || s.meta.titel;
    return `<a class="linkkarte" href="${u}"><span>${esc(label)}</span>${icon('arrow')}</a>`;
  }).join('')}</div>`;
}

function aktiveBranchen() { return seiten.filter((s) => s.art === 'branche'); }

function renderBranchenLinks(limit) {
  const liste = aktiveBranchen().slice(0, limit || 999);
  return `<ul class="branchen-chips">${liste.map((s) => `<li><a href="${s.url}">${esc(s.branche.name)}</a></li>`).join('')}</ul>`;
}

function renderMarquee() {
  const namen = T('marquee', null) || branchenDaten.branchen.map((b) => b.name);
  const reihe = namen.map((n) => `<span>${esc(n)}</span>`).join('<i aria-hidden="true">✦</i>');
  return `<div class="marquee" aria-hidden="true"><div class="marquee__spur"><div class="marquee__inhalt">${reihe}<i aria-hidden="true">✦</i></div><div class="marquee__inhalt">${reihe}<i aria-hidden="true">✦</i></div></div></div>`;
}

function renderRatgeberListe() {
  const liste = seiten.filter((s) => s.art === 'ratgeber');
  return `<div class="ratgeber-grid">${liste.map((s, i) => `<a class="card card--link artikel-karte tilt reveal" style="--i:${i}" href="${s.url}">
  <span class="card__kicker">Ratgeber · ${esc(s.meta.lesezeit || '')}</span>
  <h3>${esc(s.meta.h1)}</h3>
  <p>${esc(s.meta.teaser || s.meta.beschreibung)}</p>
  <span class="card__more">Weiterlesen ${icon('arrow')}</span>
</a>`).join('')}</div>`;
}

function renderGalerie(limit) {
  if (!cfg.SHOW_REVIEWS) return '';
  const liste = bewertungen.bewertungen.filter((b) => b.aktiv !== false).slice(0, limit || 999);
  return `<ul class="galerie" data-galerie>${liste.map((b, i) => `<li class="galerie__item reveal" style="--i:${i % 4}">
  <a class="galerie__link" href="/assets/bewertungen/${b.datei}-1080.jpg" data-gross="/assets/bewertungen/${b.datei}-1080.webp" data-index="${i}" aria-label="${T('ui.vergroessern', 'Screenshot vergrößern')}: ${esc(T('bewertung_alt.' + b.datei, b.alt))}">
    <picture>
      <source type="image/webp" srcset="/assets/bewertungen/${b.datei}-540.webp 540w, /assets/bewertungen/${b.datei}-1080.webp 1080w" sizes="(min-width: 1000px) 360px, (min-width: 640px) 45vw, 92vw">
      <img src="/assets/bewertungen/${b.datei}-540.jpg" srcset="/assets/bewertungen/${b.datei}-540.jpg 540w, /assets/bewertungen/${b.datei}-1080.jpg 1080w" sizes="(min-width: 1000px) 360px, (min-width: 640px) 45vw, 92vw" width="540" height="${Math.round(b.hoehe * 540 / b.breite)}" alt="${esc(T('bewertung_alt.' + b.datei, b.alt))}" loading="lazy" decoding="async">
    </picture>
  </a>
  ${b.branche || b.monat ? `<p class="galerie__meta">${[b.branche, b.monat].filter(Boolean).map(esc).join(' · ')}</p>` : ''}
</li>`).join('')}</ul>
<p class="galerie__hinweis">${icon('shield')} <span>${T('ui.bewertung_hinweis', 'Mit Zustimmung der Kunden veröffentlicht, persönliche Daten unkenntlich gemacht.')}</span></p>`;
}

function renderBand() {
  if (!cfg.SHOW_REVIEWS) return '';
  const liste = bewertungen.bewertungen.filter((b) => b.aktiv !== false).map((b, i) => ({ ...b, i }));
  const haelfte = Math.ceil(liste.length / 2);
  const reihen = [liste.slice(0, haelfte), liste.slice(haelfte)];
  const karte = (b, kopie) => `<li class="rband__item"${kopie ? ' aria-hidden="true"' : ''}>
  <a class="galerie__link rband__link" href="/assets/bewertungen/${b.datei}-1080.jpg" data-gross="/assets/bewertungen/${b.datei}-1080.webp" data-index="${b.i}"${kopie ? ' tabindex="-1"' : ''} aria-label="${T('ui.vergroessern', 'Screenshot vergrößern')}: ${esc(T('bewertung_alt.' + b.datei, b.alt))}">
    <picture><source type="image/webp" srcset="/assets/bewertungen/${b.datei}-540.webp"><img src="/assets/bewertungen/${b.datei}-540.jpg" width="540" height="${Math.round(b.hoehe * 540 / b.breite)}" alt="${kopie ? '' : esc(T('bewertung_alt.' + b.datei, b.alt))}" loading="lazy" decoding="async"></picture>
  </a>
</li>`;
  return `<div class="rband" data-galerie>
${reihen.map((r, n) => `<div class="rband__reihe rband__reihe--${n ? 'links' : 'rechts'}"><ul class="rband__spur">${r.map((b) => karte(b, false)).join('')}${r.map((b) => karte(b, true)).join('')}</ul></div>`).join('\n')}
</div>
<p class="galerie__hinweis">${icon('shield')} <span>${T('ui.bewertung_hinweis', 'Mit Zustimmung der Kunden veröffentlicht, persönliche Daten unkenntlich gemacht.')} ${T('ui.antippen', 'Antippen zum Vergrößern.')}</span></p>`;
}

function renderGoogleBewertungen() {
  const liste = (googleBewertungen.bewertungen || []).filter((b) => b.aktiv !== false);
  if (!liste.length) return '';
  const g = '<svg class="gbw__g" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';
  const stern = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M10 1.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8L10 14.9l-5.2 2.7 1-5.8L1.6 7.7l5.8-.8z"/></svg>';
  const sterne = (n) => `<span class="gbw__sterne" role="img" aria-label="${n} von 5 Sternen">${stern.repeat(n)}</span>`;
  const schnitt = cfg.GOOGLE_BEWERTUNG_SCHNITT ? esc(cfg.GOOGLE_BEWERTUNG_SCHNITT) : '';
  const kopf = `<div class="gbw__kopf reveal">
  <div class="gbw__badge">${g}<div><p class="gbw__wert">${schnitt ? `<strong>${schnitt}</strong>` : ''}${sterne(5)}</p><p class="gbw__label">${schnitt ? 'von 5 Sternen · ' : ''}Bewertungen auf Google</p></div></div>
  ${cfg.GOOGLE_PROFIL_LINK ? `<a class="btn btn--ghost" href="${cfg.GOOGLE_PROFIL_LINK}" target="_blank" rel="noopener">${icon('external')} Alle Bewertungen auf Google</a>` : ''}
</div>`;
  const karten = liste.map((b, i) => `<figure class="gbw__karte${b.gross ? ' gbw__karte--gross' : ''} reveal" style="--i:${i % 3}">
  <div class="gbw__oben">${sterne(b.sterne || 5)}${g}</div>
  <blockquote${b.sprache && b.sprache !== 'de' ? ` lang="${esc(b.sprache)}"` : ''}><p>„${esc(b.text)}“</p></blockquote>
  <figcaption><span class="gbw__avatar" aria-hidden="true">${esc(b.name.trim().charAt(0).toUpperCase())}</span><span><strong>${esc(b.name)}</strong><small>${b.zusatz ? esc(b.zusatz) + ' · ' : ''}Google-Rezension</small></span></figcaption>
</figure>`).join('');
  return `<div class="gbw">${kopf}<div class="gbw__grid">${karten}</div>
<p class="galerie__hinweis">${icon('shield')} <span>Echte Rezensionen von unserem Google-Unternehmensprofil, wörtlich übernommen (teilweise gekürzt).${cfg.GOOGLE_BEWERTEN_LINK ? ` <a href="${cfg.GOOGLE_BEWERTEN_LINK}" target="_blank" rel="noopener">Selbst eine Bewertung schreiben</a>` : ''}</span></p></div>`;
}

function renderReferenzen() {
  if (!cfg.SHOW_REFERENZEN) return '';
  const liste = referenzen.referenzen.filter((r) => r.erlaubnis === true);
  if (!liste.length) return '<p>Referenzen folgen in Kürze.</p>';
  return `<div class="grid-3">${liste.map((r) => `<article class="card ref">
  ${r.bild ? `<img src="/assets/referenzen/${esc(r.bild)}" alt="${esc(r.alt || 'Screenshot der Website ' + r.name)}" width="800" height="500" loading="lazy" decoding="async">` : ''}
  <p class="card__kicker">${esc(r.branche)} · ${esc(r.leistung)}</p>
  <h3>${esc(r.name)}</h3>
  <p>${esc(r.beschreibung)}</p>
  ${r.link ? `<a href="${esc(r.link)}" rel="noopener" target="_blank">Live-Seite ansehen ${icon('external')}</a>` : ''}
</article>`).join('')}</div>`;
}

// ---------------------------------------------------------------- Branchenseite rendern
function renderBranche(s) {
  const b = s.branche;
  const p = cfg.PREISE[b.paket];
  const abschnitte = b.abschnitte.map((a) => {
    let inhalt = '';
    if (a.text) inhalt += a.text.split('\n\n').map((x) => `<p>${x}</p>`).join('');
    if (a.punkte) {
      const cls = a.typ === 'fehler' ? 'x-list' : a.typ === 'struktur' ? 'struktur' : 'check';
      const ic = a.typ === 'fehler' ? 'alert' : a.typ === 'struktur' ? 'page' : 'check';
      inhalt += `<ul class="${cls}">${a.punkte.map((x) => `<li>${icon(ic)}<span>${x}</span></li>`).join('')}</ul>`;
    }
    if (a.typ === 'recht') inhalt += `<p class="note">${icon('info')} <span>Kurzüberblick ohne Rechtsberatung. Bitte lassen Sie die konkreten Pflichten für Ihren Betrieb von Ihrer Kammer, einem Verband oder einer Rechtsberatung prüfen.</span></p>`;
    return `<section class="b-abschnitt b-abschnitt--${a.typ}" aria-labelledby="${a.id}"><h2 id="${a.id}">${esc(a.titel)}</h2>${inhalt}</section>`;
  }).join('\n');
  const paketBox = `<aside class="b-paket reveal" aria-label="Empfohlenes Paket">
  <p class="eyebrow">Unsere Empfehlung</p>
  <p class="b-paket__name">${esc(p.name)} <span>${t.ab} ${euro(p.ab)}</span></p>
  <p>${b.paket_grund}</p>
  <div class="btn-reihe"><a class="btn btn--primary magnet" href="/kontakt/?paket=${b.paket}&amp;branche=${encodeURIComponent(b.name)}">${t.cta_anfrage}</a><a class="btn btn--ghost" href="${p.url}">Paket ansehen</a></div>
</aside>`;
  const verwandt = b.verwandt.map((slug) => `/website-fuer-${slug}/`).filter((u) => seiteNach(u));
  const leistungen = b.leistungen || ['/website-erstellen-lassen/', '/preise/'];
  return `<header class="seitenkopf seitenkopf--branche">
  <div class="wrap">
    <p class="eyebrow">${esc(b.kicker || 'Website für ' + b.name)}</p>
    <h1 class="text-reveal">${esc(b.h1)}</h1>
    <p class="lead">${b.lead}</p>
    <div class="btn-reihe"><a class="btn btn--primary magnet" href="/kontakt/?paket=${b.paket}&amp;branche=${encodeURIComponent(b.name)}">${t.cta_anfrage}</a><a class="btn btn--ghost" href="${cfg.WHATSAPP_LINK}" rel="noopener">${icon('whatsapp')} ${t.cta_whatsapp}</a></div>
  </div>
</header>
<div class="band band--light">
  <div class="wrap layout-artikel">
    <article class="prose" data-unique>
      <div class="kurzantwort"><p class="kurzantwort__label">Kurz gesagt</p><p>${b.kurzantwort}</p></div>
      ${abschnitte}
      <section aria-labelledby="faq-b"><h2 id="faq-b">${esc(b.faq_titel || 'Häufige Fragen')}</h2>${renderFaq(b.faq)}</section>
    </article>
    <div class="seitenleiste">${paketBox}
      <nav class="b-verwandt" aria-label="Verwandte Seiten"><p class="eyebrow">Passend dazu</p>
        <ul>${leistungen.map((u) => { const x = seiteNach(u); return x ? `<li><a href="${u}">${esc(x.meta.linktext || x.meta.crumb)}</a></li>` : ''; }).join('')}${verwandt.map((u) => `<li><a href="${u}">Website für ${esc(seiteNach(u).branche.name)}</a></li>`).join('')}<li><a href="/branchen/">Alle Branchen</a></li></ul>
      </nav>
    </div>
  </div>
</div>
${renderTpl(baustein('cta-abschluss'), {})}`;
}

// ---------------------------------------------------------------- Ratgeber rendern (Inhaltsverzeichnis)
function renderRatgeber(s) {
  const m = s.meta;
  let html = s.html;
  const toc = [];
  html = html.replace(/<h2>([\s\S]*?)<\/h2>/g, (_, inner) => {
    const id = ohneTags(inner).toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
    toc.push({ id, text: ohneTags(inner) });
    return `<h2 id="${id}">${inner}</h2>`;
  });
  const tocHtml = `<nav class="toc" aria-label="Inhaltsverzeichnis"><p class="toc__titel">Inhalt</p><ol>${toc.map((x) => `<li><a href="#${x.id}">${esc(x.text)}</a></li>`).join('')}</ol></nav>`;
  const datum = (d) => new Date(d + 'T12:00:00Z').toLocaleDateString('de-DE', { day: 'numeric', month: 'long', year: 'numeric' });
  return `<header class="seitenkopf seitenkopf--artikel">
  <div class="wrap">
    <p class="eyebrow">Ratgeber</p>
    <h1 class="text-reveal">${esc(m.h1)}</h1>
    <p class="lead">${m.lead}</p>
    <p class="artikel-meta">Von <span>${esc(cfg.INHABER)}</span> · Veröffentlicht am <time datetime="${m.datum}">${datum(m.datum)}</time> · Aktualisiert am <time datetime="${m.aenderung}">${datum(m.aenderung)}</time> · ${esc(m.lesezeit)}</p>
  </div>
</header>
<div class="band band--light">
  <div class="wrap layout-artikel layout-artikel--toc">
    <aside class="seitenleiste seitenleiste--links">${tocHtml}</aside>
    <article class="prose">
      ${renderTpl(html, { meta: m })}
      ${m.faq && m.faq.length ? `<h2 id="fragen">Häufige Fragen zum Thema</h2>${renderFaq(m.faq)}` : ''}
      <div class="autor-box"><p class="eyebrow">Über den Autor</p><p><strong>${esc(cfg.INHABER)}</strong> ist Inhaber von ${esc(cfg.FIRMENNAME)}, programmiert seit Jahren Websites und KI-Systeme für Unternehmen und Selbstständige und hat über 50 Projekte umgesetzt. Dieser Beitrag ersetzt keine Rechts- oder Steuerberatung.</p></div>
    </article>
  </div>
</div>
${renderTpl(baustein('cta-abschluss'), {})}`;
}

// ---------------------------------------------------------------- Strukturierte Daten
function orgSchema() {
  const o = {
    '@type': 'ProfessionalService',
    '@id': abs('/#organisation'),
    name: cfg.FIRMENNAME,
    alternateName: ['ClearWebStudio', 'Clear Web Studio', cfg.FIRMENNAME_KURZ, 'Clear Web Design Studio', 'Clear Web Design', 'ClearWeb Studio', 'clearwebstudio.de'],
    url: abs('/'),
    logo: { '@type': 'ImageObject', url: abs('/assets/img/icon-512.png'), width: 512, height: 512 },
    image: abs('/assets/img/og-image.jpg'),
    email: cfg.EMAIL,
    telephone: cfg.TELEFON_INTERNATIONAL.replace(/\s/g, ''),
    areaServed: { '@type': 'Country', name: 'Deutschland' },
    knowsAbout: ['Webdesign', 'Website-Erstellung', 'Webentwicklung', 'Landingpages', 'Online-Shops', 'Webanwendungen', 'Admin-Bereiche und Kundenportale', 'KI-Chatbots', 'KI-Systeme für Unternehmen', 'Automatisierung', 'Suchmaschinenoptimierung'],
    slogan: 'Alles ist möglich – persönlich programmiert, kostenloser Entwurf in 1–2 Tagen.',
    founder: { '@type': 'Person', name: cfg.INHABER }
  };
  const a = cfg.ANSCHRIFT_IMPRESSUM;
  if (cfg.IMPRESSUM_BESTAETIGT && !istPlatzhalter(JSON.stringify(a))) {
    o.address = { '@type': 'PostalAddress', streetAddress: a.strasse, postalCode: a.plz, addressLocality: a.ort, addressCountry: a.land_code };
  }
  const same = (cfg.SAME_AS || []).filter((x) => /^https:\/\//.test(x));
  if (same.length) o.sameAs = same;
  return o;
}

function schemaFuer(s, crumbs, titel, beschreibung) {
  const m = s.meta;
  const url = abs(s.url);
  const graph = [orgSchema(), {
    '@type': 'WebSite', '@id': abs('/#website'), url: abs('/'), name: cfg.FIRMENNAME, alternateName: ['ClearWebStudio', 'Clear Web Studio', cfg.FIRMENNAME_KURZ, 'Clear Web Design Studio', 'clearwebstudio.de'], inLanguage: sprache === 'en' ? 'en' : 'de-DE', publisher: { '@id': abs('/#organisation') }
  }];
  const typen = [m.seitentyp === 'Article' ? 'WebPage' : (m.seitentyp || 'WebPage')];
  const sichtbareFaq = (m.faq || []).filter((f) => !f.gruppe);
  if (sichtbareFaq.length && !typen.includes('FAQPage')) typen.push('FAQPage');
  const page = {
    '@type': typen.length === 1 ? typen[0] : typen,
    '@id': url + '#seite',
    url, name: titel, description: beschreibung, inLanguage: sprache === 'en' ? 'en' : 'de-DE',
    isPartOf: { '@id': abs('/#website') },
    about: { '@id': abs('/#organisation') },
    dateModified: m.aenderung || HEUTE,
    primaryImageOfPage: { '@type': 'ImageObject', url: abs(ogBildPfad(s)) }
  };
  if (crumbs.length) page.breadcrumb = { '@id': url + '#breadcrumb' };
  if (sichtbareFaq.length) {
    page.mainEntity = sichtbareFaq.map((f) => ({ '@type': 'Question', name: f.f, acceptedAnswer: { '@type': 'Answer', text: entities(ohneTags(f.a)) } }));
  }
  graph.push(page);
  if (crumbs.length) {
    graph.push({
      '@type': 'BreadcrumbList', '@id': url + '#breadcrumb',
      itemListElement: crumbs.map((c, i) => ({ '@type': 'ListItem', position: i + 1, name: c.name, item: abs(c.url) }))
    });
  }
  if (m.service) {
    const svc = {
      '@type': 'Service', '@id': url + '#leistung', name: m.service.name, serviceType: m.service.typ || 'Webdesign',
      provider: { '@id': abs('/#organisation') }, areaServed: { '@type': 'Country', name: 'Deutschland' }, url
    };
    const pk = m.service.preis;
    if (pk && cfg.PREISE[pk] && cfg.PREISE_BESTAETIGT) {
      svc.offers = { '@type': 'Offer', priceCurrency: 'EUR', price: cfg.PREISE[pk].ab, priceSpecification: { '@type': 'PriceSpecification', minPrice: cfg.PREISE[pk].ab, priceCurrency: 'EUR' }, url };
    }
    graph.push(svc);
  }
  if (m.seitentyp === 'Article') {
    graph.push({
      '@type': 'Article', '@id': url + '#artikel', headline: m.h1, description: beschreibung,
      author: { '@type': 'Person', name: cfg.INHABER, url: abs('/ueber-uns/') },
      publisher: { '@id': abs('/#organisation') },
      datePublished: m.datum, dateModified: m.aenderung, inLanguage: sprache === 'en' ? 'en' : 'de-DE',
      mainEntityOfPage: { '@id': url + '#seite' }, image: abs(ogBildPfad(s))
    });
  }
  return JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c');
}

function ogBildPfad(s) {
  const slug = s.url === '/' ? 'start' : s.url.replace(/^\/|\/$/g, '').replace(/\//g, '-');
  const p = path.join(SRC, 'assets', 'og', slug + '.jpg');
  return fs.existsSync(p) ? `/assets/og/${slug}.jpg` : '/assets/img/og-image.jpg';
}

// ---------------------------------------------------------------- Seite in Layout packen
const layoutTpl = lies(path.join(VORLAGEN, 'layout.html'));
const vorlage = (n) => { const en = path.join(VORLAGEN, n + '.en.html'); return lies(sprache === 'en' && fs.existsSync(en) ? en : path.join(VORLAGEN, n + '.html')); };

function breadcrumbs(s) {
  const start = sprache === 'en' ? '/en/' : '/';
  if (s.url === start || s.url === '/' || s.meta.keineBrotkrumen) return [];
  return [{ name: t.breadcrumb_start, url: start }, ...(s.meta.eltern || []), { name: s.meta.crumb || s.meta.h1 || s.meta.titel, url: s.url }];
}

function markierePlatzhalter(html) {
  // [PLATZHALTER] im sichtbaren Text hervorheben (nicht in Attributen/Skripten)
  const teile = html.split(/(<script[\s\S]*?<\/script>|<[^>]+>)/g);
  return teile.map((x) => (x.startsWith('<') ? x : x.replace(PLATZHALTER_RE, (m) => `<mark class="ph">${m}</mark>`))).join('');
}

function seiteRendern(s, modus, assets) {
  setzeSprache(s.meta.lang);
  const m = s.meta;
  let body;
  if (s.art === 'branche') body = renderBranche(s);
  else if (s.art === 'ratgeber') body = renderRatgeber(s);
  else body = renderTpl(s.html, { meta: m, modus });
  body = markierePlatzhalter(body);

  const crumbs = breadcrumbs(s);
  const titel = m.titel;
  const beschreibung = m.beschreibung;
  const crumbHtml = crumbs.length ? `<nav class="brotkrumen" aria-label="${t.breadcrumb_label}"><ol class="wrap">${crumbs.map((c, i) => i === crumbs.length - 1 ? `<li><span aria-current="page">${esc(c.name)}</span></li>` : `<li><a href="${c.url}">${esc(c.name)}</a></li>`).join('')}</ol></nav>` : '';

  // Englische Seiten werden nur indexiert (mit hreflang, x-default = Deutsch), wenn EN_INDEXIEREN true ist
  const enGesperrt = sprache === 'en' && cfgDe.EN_INDEXIEREN !== true;
  const indexierbar = modus.indexierbar && m.index !== false && !enGesperrt;
  const robots = indexierbar ? 'index, follow, max-image-preview:large' : 'noindex, nofollow';
  const og = ogBildPfad(s);
  const sprachen = cfg.SPRACHEN.filter((x) => x.aktiv);
  const gegen = PAARE[s.url];
  const deUrl = sprache === 'de' ? s.url : gegen, enUrl = sprache === 'en' ? s.url : gegen;
  const hreflang = (tEn && gegen && sprachen.length > 1 && cfgDe.EN_INDEXIEREN === true) ? `<link rel="alternate" hreflang="de" href="${abs(deUrl)}">\n<link rel="alternate" hreflang="en" href="${abs(enUrl)}">\n<link rel="alternate" hreflang="x-default" href="${abs(deUrl)}">` : '';
  const ziel = gegen || (sprache === 'de' ? '/en/' : '/');
  const sprachschalter = tEn ? `<div class="sprache" role="group" aria-label="${sprache === 'en' ? 'Language' : 'Sprache'}">${sprache === 'de' ? `<span class="sprache__aktiv" aria-current="true" lang="de">DE</span><a href="${ziel}" hreflang="en" lang="en" aria-label="English version">EN</a>` : `<a href="${ziel}" hreflang="de" lang="de" aria-label="Deutsche Version">DE</a><span class="sprache__aktiv" aria-current="true" lang="en">EN</span>`}</div>` : '';

  const ctx = {
    titel, beschreibung, robots, hreflang, og: abs(og), ogtitel: m.ogtitel || titel,
    lang: sprache, locale: sprache === 'en' ? 'en_US' : 'de_DE', sprachschalter, umami: (modus.name === 'live' && UMAMI) ? `<script defer src="${esc(cfgDe.UMAMI_SKRIPT)}" data-website-id="${esc(cfgDe.UMAMI_WEBSITE_ID)}" data-domains="${esc(cfgDe.DOMAIN)}"></script>` : '', jstexte: JSON.stringify(t.js || {}).replace(/</g, '\\u003c'),
    canonical: abs(s.url), css: assets.css, js: assets.js, thema: assets.thema, body, brotkrumen: crumbHtml,
    schema: schemaFuer(s, crumbs, titel, beschreibung),
    bodyklasse: (m.bodyklasse || '') + (s.url === '/' ? ' ist-start' : ''),
    modus: modus.name, demo: modus.name === 'preview' ? 'true' : 'false',
    kopf: '', fuss: '', aktuell: s.url
  };
  ctx.kopf = renderTpl(vorlage('kopf'), { ...ctx, nav: navFuer(s.url) });
  ctx.fuss = renderTpl(vorlage('fuss'), ctx);
  let html = renderTpl(layoutTpl, ctx);
  return html;
}

function navFuer(url) {
  const punkte = sprache === 'en' ? t.nav_urls : [
    ['leistungen', '/leistungen/'], ['preise', '/preise/'], ['branchen', '/branchen/'],
    ...(cfg.SHOW_REFERENZEN ? [['referenzen', '/referenzen/']] : []),
    ...(cfg.SHOW_REVIEWS ? [['bewertungen', '/bewertungen/']] : []),
    ['ratgeber', '/ratgeber/'], ['kontakt', '/kontakt/']
  ];
  return punkte.map(([k, u]) => `<li><a href="${u}"${url === u || (u !== '/' && url.startsWith(u)) ? ' aria-current="page"' : ''}>${t.nav[k]}</a></li>`).join('');
}

// Interne absolute Links ("/preise/") in relative umwandeln, damit die Seite auch im Unterordner und bei Netlify Drop läuft
function relativiere(html, url, festerPrefix) {
  const tiefe = url === '/' ? 0 : url.replace(/^\/|\/$/g, '').split('/').length;
  const prefix = festerPrefix != null ? festerPrefix : (tiefe === 0 ? '' : '../'.repeat(tiefe));
  const umwandeln = (u) => {
    if (!u.startsWith('/') || u.startsWith('//')) return u;
    const r = prefix + u.slice(1);
    return r === '' ? './' : r;
  };
  html = html.replace(/\b(href|src|action|data-gross|poster)="(\/[^"]*)"/g, (_, a, u) => `${a}="${umwandeln(u)}"`);
  html = html.replace(/\bsrcset="([^"]*)"/g, (_, v) => `srcset="${v.split(',').map((c) => { const p = c.trim().split(/\s+/); p[0] = umwandeln(p[0]); return p.join(' '); }).join(', ')}"`);
  return html;
}

// ---------------------------------------------------------------- Assets
function kopiereOrdner(von, nach, filter) {
  mkdirp(nach);
  for (const e of fs.readdirSync(von, { withFileTypes: true })) {
    const a = path.join(von, e.name), b = path.join(nach, e.name);
    if (filter && !filter(a, e)) continue;
    if (e.isDirectory()) kopiereOrdner(a, b, filter); else fs.copyFileSync(a, b);
  }
}
function hash(s) { return crypto.createHash('sha256').update(s).digest('hex').slice(0, 10); }
function minCss(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\s+/g, ' ').replace(/\s*([{};,>])\s*/g, '$1').replace(/:\s+/g, ':').replace(/;}/g, '}').trim();
}

// ---------------------------------------------------------------- ZIP (ohne Zusatzpakete)
function zipOrdner(ordner, zielDatei) {
  const dateien = [];
  (function lauf(d, rel) {
    for (const e of fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      const p = path.join(d, e.name), r = rel ? rel + '/' + e.name : e.name;
      if (e.isDirectory()) lauf(p, r); else dateien.push({ p, r });
    }
  })(ordner, '');
  const teile = [], zentral = [];
  let offset = 0;
  const jetzt = new Date();
  const dosZeit = ((jetzt.getHours() << 11) | (jetzt.getMinutes() << 5) | (jetzt.getSeconds() >> 1)) & 0xffff;
  const dosDatum = (((jetzt.getFullYear() - 1980) << 9) | ((jetzt.getMonth() + 1) << 5) | jetzt.getDate()) & 0xffff;
  for (const { p, r } of dateien) {
    const daten = fs.readFileSync(p);
    const komp = zlib.deflateRawSync(daten, { level: 9 });
    const nutzeKomp = komp.length < daten.length;
    const inhalt = nutzeKomp ? komp : daten;
    const crc = zlib.crc32(daten) >>> 0;
    const name = Buffer.from(r, 'utf8');
    const lokal = Buffer.alloc(30);
    lokal.writeUInt32LE(0x04034b50, 0); lokal.writeUInt16LE(20, 4); lokal.writeUInt16LE(0x0800, 6);
    lokal.writeUInt16LE(nutzeKomp ? 8 : 0, 8); lokal.writeUInt16LE(dosZeit, 10); lokal.writeUInt16LE(dosDatum, 12);
    lokal.writeUInt32LE(crc, 14); lokal.writeUInt32LE(inhalt.length, 18); lokal.writeUInt32LE(daten.length, 22);
    lokal.writeUInt16LE(name.length, 26); lokal.writeUInt16LE(0, 28);
    teile.push(lokal, name, inhalt);
    const z = Buffer.alloc(46);
    z.writeUInt32LE(0x02014b50, 0); z.writeUInt16LE(0x0314, 4); z.writeUInt16LE(20, 6); z.writeUInt16LE(0x0800, 8);
    z.writeUInt16LE(nutzeKomp ? 8 : 0, 10); z.writeUInt16LE(dosZeit, 12); z.writeUInt16LE(dosDatum, 14);
    z.writeUInt32LE(crc, 16); z.writeUInt32LE(inhalt.length, 20); z.writeUInt32LE(daten.length, 24);
    z.writeUInt16LE(name.length, 28); z.writeUInt16LE(0, 30); z.writeUInt16LE(0, 32); z.writeUInt16LE(0, 34); z.writeUInt16LE(0, 36);
    z.writeUInt32LE((0o100644 << 16) >>> 0, 38); z.writeUInt32LE(offset, 42);
    zentral.push(z, name);
    offset += 30 + name.length + inhalt.length;
  }
  const zentralBuf = Buffer.concat(zentral);
  const ende = Buffer.alloc(22);
  ende.writeUInt32LE(0x06054b50, 0); ende.writeUInt16LE(dateien.length, 8); ende.writeUInt16LE(dateien.length, 10);
  ende.writeUInt32LE(zentralBuf.length, 12); ende.writeUInt32LE(offset, 16);
  fs.writeFileSync(zielDatei, Buffer.concat([...teile, zentralBuf, ende]));
  return dateien.length;
}

// ---------------------------------------------------------------- Server-Dateien
function htaccess() {
  return renderTpl(lies(path.join(SRC, 'server', 'htaccess.txt')), { basis: BASIS, wwwRegel: cfg.MIT_WWW ? 'www.' : '', formspree: FORMULAR === 'formspree' ? ' https://formspree.io' : '', umamiSkript: UMAMI ? ' ' + new URL(cfgDe.UMAMI_SKRIPT).origin : '', umamiVerbindung: UMAMI ? ' ' + new URL(cfgDe.UMAMI_SKRIPT).origin + ' https://gateway.umami.is https://api-gateway.umami.dev' : '' });
}
function kontaktPhp() {
  const absender = istPlatzhalter(cfg.ABSENDER_EMAIL) ? 'noreply@' + (domainOffen ? 'example.invalid' : cfg.DOMAIN.replace(/^www\./, '')) : cfg.ABSENDER_EMAIL;
  return lies(path.join(SRC, 'server', 'kontakt-senden.php'))
    .replace("'__EMPFAENGER__'", `'${cfg.EMAIL}'`)
    .replace("'__ABSENDER__'", `'${absender}'`)
    .replace("'__GEHEIM__'", `'${crypto.randomBytes(24).toString('hex')}'`);
}

// ---------------------------------------------------------------- Hauptablauf
function baue() {
  const t0 = Date.now();
  console.log('Clearwebdesign Studio – Build startet …');
  console.log('  Formular: ' + (FORMULAR === 'formspree' ? 'Formspree (' + cfgDe.FORMSPREE_ENDPOINT + ')' : 'eigenes PHP-Skript (kontakt-senden.php)'));

  // 1) Assets vorbereiten
  const cssRoh = lies(path.join(SRC, 'assets', 'css', 'style.css'));
  const css = minCss(cssRoh);
  const jsRoh = lies(path.join(SRC, 'assets', 'js', 'main.js'));
  const assets = { css: `/assets/css/style.css?v=${hash(css)}`, js: `/assets/js/main.js?v=${hash(jsRoh)}`, thema: `/assets/js/thema.js?v=${hash(lies(path.join(SRC, 'assets', 'js', 'thema.js')))}` };

  // 2) Ähnlichkeitsprüfung der Branchenseiten (vor dem Schreiben)
  const probe = { name: 'probe', indexierbar: false };
  const texte = aktiveBranchen().map((s) => ({ s, text: textAusHtml(renderBranche(s), true) }));
  const deaktiviert = new Set();
  const paare = [];
  for (let i = 0; i < texte.length; i++) {
    for (let j = i + 1; j < texte.length; j++) {
      const w = aehnlichkeit(texte[i].text, texte[j].text);
      paare.push({ a: texte[i].s.branche.name, b: texte[j].s.branche.name, w });
      if (w > AEHNLICHKEIT_GRENZE && !deaktiviert.has(texte[i].s.url)) deaktiviert.add(texte[j].s.url);
    }
  }
  for (const x of texte) {
    const woerter = x.text.split(/\s+/).length;
    if (woerter < MIN_WOERTER) deaktiviert.add(x.s.url);
    branchenBericht.push({ name: x.s.branche.name, slug: x.s.branche.slug, status: deaktiviert.has(x.s.url) ? 'deaktiviert' : 'aktiv', woerter, grund: deaktiviert.has(x.s.url) ? (woerter < MIN_WOERTER ? 'zu wenig Inhalt' : 'zu ähnlich zu einer anderen Branchenseite') : '' });
  }
  for (const url of deaktiviert) seiten.splice(seiten.findIndex((s) => s.url === url), 1);
  const maxPaar = paare.sort((a, b) => b.w - a.w)[0];

  // 3) Go-live-Prüfung auf Basis der gerenderten Seiten
  const probeHtml = {};
  for (const s of seiten) probeHtml[s.url] = seiteRendern(s, probe, assets);
  setzeSprache('de');
  const golive = pruefeGoLive(cfg, probeHtml);
  // Inhaber-Entscheidung: Freigabe trotz offener Punkte (GO_LIVE + INDEXIERUNG_ERZWINGEN)
  const erzwungen = !golive.indexierbar && cfg.GO_LIVE === true && cfg.INDEXIERUNG_ERZWINGEN === true;
  const indexierbar = golive.indexierbar || erzwungen;

  // 4) Beide Ausgaben schreiben
  const modi = [
    { name: 'live', ordner: path.join(ROOT, 'dist'), zip: path.join(ROOT, 'clearweb-live.zip'), indexierbar },
    { name: 'preview', ordner: path.join(ROOT, 'dist-preview'), zip: path.join(ROOT, 'clearweb-preview.zip'), indexierbar: false }
  ];
  for (const modus of modi) {
    rmrf(modus.ordner); mkdirp(modus.ordner);
    // Assets
    kopiereOrdner(path.join(SRC, 'assets'), path.join(modus.ordner, 'assets'), (p, e) => !(e.isDirectory() && /-quelle$/.test(e.name)) && !/\.(md|py)$/.test(e.name));
    fs.writeFileSync(path.join(modus.ordner, 'assets', 'css', 'style.css'), css);
    for (const f of ['favicon.ico']) fs.copyFileSync(path.join(SRC, 'assets', 'img', f), path.join(modus.ordner, f));

    for (const s of seiten) {
      let html = seiteRendern(s, modus, assets);
      if (s.url === '/404.html') html = relativiere(html, s.url, BASIS);
      else html = relativiere(html, s.url);
      if (FORMULAR === 'formspree') {
        // Formulare gehen direkt an Formspree (funktioniert auch ohne PHP, z. B. bei Netlify)
        html = html.replace(/action="[^"]*kontakt-senden\.php" method="post"/g, `action="${esc(cfgDe.FORMSPREE_ENDPOINT)}" method="post" data-formspree="true"`)
          .replace(/name="firmen_webadresse"/g, 'name="_gotcha"');
      } else if (modus.name === 'preview') {
        html = html.replace(/action="[^"]*kontakt-senden\.php" method="post"/g, 'action="#" method="get" data-demo="true"')
          .replace(/hidden data-demo-hinweis/g, 'data-demo-hinweis');
      }
      const ziel = s.url.endsWith('.html') ? path.join(modus.ordner, s.url) : path.join(modus.ordner, s.url, 'index.html');
      mkdirp(path.dirname(ziel));
      fs.writeFileSync(ziel, html);
    }
    setzeSprache('de');
    // robots.txt, sitemap.xml, llms.txt, manifest
    const idx = modus.indexierbar;
    fs.writeFileSync(path.join(modus.ordner, 'robots.txt'), idx
      ? `User-agent: *\nAllow: /\nDisallow: /kontakt/danke/\nDisallow: /kontakt/fehler/\n\nSitemap: ${abs('/sitemap.xml')}\n`
      : `# Go-live-Schutz aktiv: Diese Website ist noch nicht zur Indexierung freigegeben.\nUser-agent: *\nDisallow: /\n`);
    if (idx) {
      const urls = seiten.filter((s) => s.meta.index !== false && !s.url.endsWith('.html') && (cfgDe.EN_INDEXIEREN === true || !s.url.startsWith('/en/')));
      fs.writeFileSync(path.join(modus.ordner, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((s) => `  <url><loc>${abs(s.url)}</loc><lastmod>${s.meta.aenderung || HEUTE}</lastmod></url>`).join('\n')}\n</urlset>\n`);
    }
    fs.writeFileSync(path.join(modus.ordner, 'llms.txt'), llmsTxt());
    fs.writeFileSync(path.join(modus.ordner, 'site.webmanifest'), JSON.stringify({
      name: cfg.FIRMENNAME, short_name: cfg.FIRMENNAME_KURZ, lang: 'de', start_url: './', display: 'browser',
      background_color: '#070B18', theme_color: '#070B18',
      icons: [{ src: 'assets/img/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: 'assets/img/icon-512.png', sizes: '512x512', type: 'image/png' }]
    }, null, 2));
    if (modus.name === 'live') {
      fs.writeFileSync(path.join(modus.ordner, '.htaccess'), htaccess());
      fs.writeFileSync(path.join(modus.ordner, 'kontakt-senden.php'), kontaktPhp());
    } else {
      fs.writeFileSync(path.join(modus.ordner, '_headers'), `/*\n  X-Robots-Tag: noindex, nofollow\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  X-Frame-Options: SAMEORIGIN\n`);
    }
    rmrf(modus.zip);
    const n = zipOrdner(modus.ordner, modus.zip);
    console.log(`  ${modus.name.padEnd(8)} ${seiten.length} Seiten → ${path.relative(ROOT, modus.ordner)}/  (${n} Dateien in ${path.basename(modus.zip)})`);
  }

  setzeSprache('de');
  // 5) Berichte
  fs.writeFileSync(path.join(ROOT, 'tools', 'bericht-branchen.json'), JSON.stringify({ grenze: AEHNLICHKEIT_GRENZE, hoechsteAehnlichkeit: maxPaar, branchen: branchenBericht }, null, 2));
  fs.writeFileSync(path.join(ROOT, 'tools', 'bericht-seiten.json'), JSON.stringify(seiten.map((s) => ({ url: s.url, titel: s.meta.titel, beschreibung: s.meta.beschreibung, keyword: s.meta.keyword || '', neben: s.meta.neben || [], index: s.meta.index !== false, datei: s.datei })), null, 2));

  const aktiv = branchenBericht.filter((b) => b.status === 'aktiv');
  console.log(`  Branchenseiten aktiv: ${aktiv.length}, nicht veröffentlicht: ${branchenBericht.length - aktiv.length}` + (maxPaar ? ` (höchste Ähnlichkeit ${(maxPaar.w * 100).toFixed(1)} %: ${maxPaar.a} / ${maxPaar.b})` : ''));
  console.log('');
  if (erzwungen) {
    console.log('  GO-LIVE ERZWUNGEN (INDEXIERUNG_ERZWINGEN=true): freigegeben, obwohl noch offen ist:');
    for (const p of golive.offen) console.log('   - ' + p);
  } else if (indexierbar) console.log('  GO-LIVE: aktiv. Die Live-Version ist für Suchmaschinen freigegeben.');
  else {
    console.log(`  GO-LIVE-SCHUTZ aktiv: dist/ bleibt auf noindex.${cfg.GO_LIVE ? ' (GO_LIVE=true, aber es fehlt noch etwas)' : ''}`);
    console.log('  Noch offen:');
    for (const p of golive.offen) console.log('   - ' + p);
  }
  if (warnungen.size) { console.log('\n  Hinweise:'); for (const w of warnungen) console.log('   - ' + w); }
  console.log(`\nFertig in ${((Date.now() - t0) / 1000).toFixed(1)} s.`);
}

function llmsTxt() {
  const zeile = (u) => { const s = seiteNach(u); return s ? `- [${s.meta.crumb || s.meta.titel}](${abs(u)}): ${s.meta.beschreibung}` : null; };
  const p = cfg.PREISE;
  return `# ${cfg.FIRMENNAME}

> ${cfg.FIRMENNAME} (${cfg.UNTERTITEL}) programmiert Websites und KI-Systeme (Chatbots, Admin- und Login-Bereiche, Rechner, Buchungssysteme, Automatisierungen) für Unternehmen und Selbstständige in ganz Deutschland. Kostenloser Entwurf in 1–2 Tagen, Bezahlung erst bei Zufriedenheit, alles selbst programmiert. Inhaber: ${cfg.INHABER}. Pakete: ${p.onepage.name} ab ${p.onepage.ab} €, ${p.website.name} ab ${p.website.ab} € (unbegrenzt viele Seiten), ${p.ki.name} ab ${p.ki.ab} €. Meta Ads, Google Ads und SEO-Betreuung gibt es zusätzlich auf Anfrage.

Kontakt: ${cfg.EMAIL}, Telefon und WhatsApp ${cfg.TELEFON_INTERNATIONAL}.

## Wichtigste Seiten
${['/', '/leistungen/', '/preise/', '/website-erstellen-lassen/', '/one-page-website-erstellen-lassen/', '/website-unbegrenzte-seiten/', '/ki-chatbot-fuer-website/', '/branchen/', '/ratgeber/', '/faq/', '/kontakt/'].map(zeile).filter(Boolean).join('\n')}

## Ratgeber
${seiten.filter((s) => s.art === 'ratgeber').map((s) => zeile(s.url)).join('\n')}

## Branchen
${aktiveBranchen().map((s) => zeile(s.url)).join('\n')}
`;
}

module.exports = { renderTpl, seiten, cfg };
if (require.main === module) {
  try { baue(); } catch (e) { console.error('\nBUILD-FEHLER: ' + e.message + '\n'); if (process.env.DEBUG) console.error(e.stack); process.exit(1); }
}
