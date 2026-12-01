#!/usr/bin/env node
/*
 * Erzeugt automatisch:
 *  - PLATZHALTER.md   (alle [PLATZHALTER] mit Datei und Zeile)
 *  - den Tabellenteil von SEO-KONZEPT.md (Keyword-Matrix, Title/Description mit Zeichenlängen)
 * Aufruf (nach node build.js):  node tools/doku-erzeugen.js
 */
'use strict';
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const bericht = require('./bericht-seiten.json');
const branchen = require('./bericht-branchen.json');

// ---------- PLATZHALTER.md
const RE = /\[[A-ZÄÖÜ]{2,}[^\]\n]*\]|[^"<>.;:()]{0,50}Angabe folgt[^"<>.;)]{0,40}/g;
const treffer = [];
(function lauf(d) {
  for (const e of fs.readdirSync(d, { withFileTypes: true })) {
    const p = path.join(d, e.name);
    if (e.isDirectory()) { if (!/assets$/.test(p)) lauf(p); continue; }
    if (!/\.(html|json|js|php|txt)$/.test(e.name)) continue;
    fs.readFileSync(p, 'utf8').split('\n').forEach((z, i) => {
      for (const m of z.matchAll(RE)) {
        if (/\[(?:A-Z|PLATZHALTER\]|ECKIGEN KLAMMERN)/.test(m[0])) continue;
        treffer.push({ datei: path.relative(ROOT, p), zeile: i + 1, text: m[0] });
      }
    });
  }
})(path.join(ROOT, 'src'));
const gruppen = {};
for (const t of treffer) (gruppen[t.text] ||= []).push(`${t.datei}:${t.zeile}`);
let md = `# Platzhalter-Liste

Automatisch erzeugt mit \`node tools/doku-erzeugen.js\` (Stand: ${new Date().toISOString().slice(0, 10)}).

Alles in **[ECKIGEN KLAMMERN IN GROSSBUCHSTABEN]** ist ein Platzhalter. Er erscheint auf der Website gelb markiert,
damit nichts versehentlich online geht. Die meisten Werte stehen zentral in \`src/data/site.config.json\` –
dort einmal ändern, und sie sind überall richtig.

Zusätzlich gibt es Schalter in \`site.config.json\`, die bestätigt werden müssen:
\`GO_LIVE\`, \`IMPRESSUM_BESTAETIGT\`, \`GEWERBE_STATUS_BESTAETIGT\`, \`PREISE_BESTAETIGT\`,
\`BEWERTUNGEN_EINWILLIGUNG_BESTAETIGT\` sowie \`"bestaetigt": true\` bei jeder Inklusivleistung.
\`node tools/check-golive.js\` zeigt jederzeit, was noch fehlt.

| Platzhalter | Fundstellen (Datei:Zeile) |
|---|---|
`;
for (const [text, orte] of Object.entries(gruppen).sort()) md += `| \`${text.replace(/\|/g, '\\|')}\` | ${orte.join('<br>')} |\n`;
md += `\nZusätzlich: Der Marker \`[BESTÄTIGEN]\` erscheint automatisch bei jeder Inklusivleistung bzw. „Nicht enthalten“-Zeile, solange dort \`"bestaetigt": false\` steht (src/data/site.config.json).\n`;
fs.writeFileSync(path.join(ROOT, 'PLATZHALTER.md'), md);

// ---------- SEO-KONZEPT.md (Tabellenteil zwischen Markierungen)
const zeilen = bericht.filter((s) => s.index && !s.url.endsWith('.html'));
let tab = `| URL | Hauptkeyword | Nebenbegriffe | Title (Zeichen) | Description (Zeichen) |\n|---|---|---|---|---|\n`;
for (const s of zeilen) {
  tab += `| \`${s.url}\` | ${s.keyword || '–'} | ${(s.neben || []).join(', ') || '–'} | ${s.titel} (${s.titel.length}) | ${s.beschreibung.length} |\n`;
}
const nichtIndex = bericht.filter((s) => !s.index).map((s) => `\`${s.url}\``).join(', ');
tab += `\nNicht indexiert (bewusst \`noindex\`): ${nichtIndex}.\n`;
tab += `\nBranchenseiten: ${branchen.branchen.filter((b) => b.status === 'aktiv').length} aktiv, höchste Ähnlichkeit zweier Branchenseiten ${(branchen.hoechsteAehnlichkeit.w * 100).toFixed(1)} % (Grenze ${branchen.grenze * 100} %).\n`;
const p = path.join(ROOT, 'SEO-KONZEPT.md');
let alt = fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : '<!-- TABELLE-START -->\n<!-- TABELLE-ENDE -->\n';
alt = alt.replace(/<!-- TABELLE-START -->[\s\S]*<!-- TABELLE-ENDE -->/, `<!-- TABELLE-START -->\n${tab}<!-- TABELLE-ENDE -->`);
fs.writeFileSync(p, alt);
console.log(`PLATZHALTER.md: ${Object.keys(gruppen).length} verschiedene Platzhalter an ${treffer.length} Stellen. SEO-KONZEPT.md: ${zeilen.length} Seiten in der Tabelle.`);
