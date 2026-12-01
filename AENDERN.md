# Was ändere ich wo?

Ganz einfach: **Alles wird in `src/` geändert.** Danach einmal `node build.js` ausführen – fertig sind `dist/`, `dist-preview/` und die
beiden ZIP-Dateien. Die Ordner `dist/` und `dist-preview/` nie direkt bearbeiten, sie werden bei jedem Build überschrieben.

Am einfachsten: Projektordner als ZIP an Claude schicken, sagen was geändert werden soll, neue ZIP zurückbekommen.

## Häufige Änderungen

| Was? | Datei | Hinweis |
|---|---|---|
| Telefonnummer, WhatsApp, E-Mail | `src/data/site.config.json` → `TELEFON_*`, `WHATSAPP_LINK`, `EMAIL` | wirkt überall: Kopf, Fuß, Handy-Leiste, Kontakt, Impressum, Formular-Empfänger, Schema |
| Domain | `src/data/site.config.json` → `DOMAIN`, `ABSENDER_EMAIL`, `MIT_WWW` | wirkt auf canonical, Sitemap, .htaccess, Formular-Absender |
| Preise | `src/data/site.config.json` → `PREISE` | überall identisch: Pakete, Tabellen, Texte, Paket-Finder, Formular, Schema |
| Preishinweis (netto/brutto) | `src/data/site.config.json` → `PREISHINWEIS` | |
| Was im Paket enthalten ist | `src/data/site.config.json` → `INKLUSIVLEISTUNGEN` | `"pakete"`: in welchen Paketen; `"bestaetigt": true` entfernt den [BESTÄTIGEN]-Marker |
| Was nicht enthalten ist | `src/data/site.config.json` → `NICHT_ENTHALTEN` | |
| Impressum-Angaben | `src/data/site.config.json` → `FIRMENNAME_OFFIZIELL`, `ANSCHRIFT_IMPRESSUM`, `GEWERBE_ANGABEN`, `STEUERNUMMER_USTID` … | |
| Texte einer Seite | `src/seiten/<seite>.html` | oben im `<!--META … -->`-Block: Title, Description, FAQ; darunter der sichtbare Inhalt |
| Häufige Fragen einer Seite | im META-Block der Seite unter `"faq"` | sichtbare FAQ und FAQ-Schema kommen automatisch aus denselben Daten |
| Startseite | `src/seiten/index.html` | |
| Ratgeber-Beitrag ändern | `src/data/ratgeber/<nr>-<slug>.html` | `"aenderung"` auf das neue Datum setzen |
| **Neuen Ratgeber-Beitrag** | neue Datei in `src/data/ratgeber/` (eine bestehende kopieren) | `slug`, `titel`, `beschreibung`, `h1`, Datum anpassen; Inhaltsverzeichnis entsteht automatisch aus den `<h2>` |
| Branchenseite ändern | `src/data/branchen.json` | |
| **Neue Branchenseite** | `src/data/branchen.json` | Eintrag einer aktiven Branche kopieren, **alle Texte neu und eigenständig schreiben**, `"aktiv": true`. Der Build veröffentlicht die Seite nur, wenn sie ≥ 500 Wörter hat und keiner anderen Branchenseite zu mehr als 30 % gleicht. |
| Bewertungs-Screenshots | Bild in `src/assets/bewertungen-quelle/`, dann `python3 tools/bilder-vorbereiten.py`, Eintrag in `src/data/bewertungen.json` | persönliche Daten vorher schwärzen! |
| Bewertungen ein/aus | `src/data/site.config.json` → `SHOW_REVIEWS` | |
| Referenzen | `src/data/referenzen.json` + `SHOW_REFERENZEN: true` | nur mit Erlaubnis der Kunden (`"erlaubnis": true`) |
| Teamfoto | Foto als `src/assets/img/team.jpg` (800×600) + `SHOW_TEAMFOTO: true` | |
| Menü, Buttons, Formular-Beschriftungen | `src/lang/de.json` | |
| Kopfzeile / Fußzeile | `src/vorlagen/kopf.html`, `src/vorlagen/fuss.html` | |
| Wiederkehrende Bausteine | `src/vorlagen/bausteine/` | Kontaktformular, Paket-Finder, Chatbot-Demo, Mockup, Abschluss-Aufruf |
| Farben | `src/assets/css/style.css` → ganz oben `:root` | siehe `FARBEN.md` |
| Animationen / Interaktion | `src/assets/js/main.js` | |
| Logo | Originale in `src/assets/logo-quelle/`, dann `python3 tools/bilder-vorbereiten.py` | |
| Vorschaubilder für Social Media | `node build.js && node tools/og-bilder.js && node build.js` | braucht Playwright |
| .htaccess (Weiterleitungen, Header) | `src/server/htaccess.txt` | nach Änderung unbedingt testen |
| Kontaktformular-Logik | `src/server/kontakt-senden.php` | Empfänger/Absender werden automatisch eingesetzt |
| Cookie-Banner einschalten | `CONSENT_AKTIV: true` | erst nötig, wenn Statistik oder externe Medien dazukommen |

## Platzhalter-Schreibweise in Texten

- `{{@preis website}}` → „499 €“ aus der Konfiguration
- `{{cfg.TELEFON_ANZEIGE}}` → Wert aus `site.config.json`
- `{{@inklusiv website}}` → Inklusivliste eines Pakets
- `{{@faq}}` → die FAQ aus dem META-Block
- `{{@links /preise/ /kontakt/}}` → Linkkarten mit automatischem Linktext
- `{{@baustein paketfinder}}` → Baustein aus `src/vorlagen/bausteine/`
- `[IN GROSSBUCHSTABEN IN ECKIGEN KLAMMERN]` → wird als Platzhalter gelb markiert und blockiert ggf. das Go-live

Interne Links immer mit Schrägstrich am Anfang schreiben (z. B. `/preise/`) – der Build macht automatisch relative Links daraus.

## Go-live (Freigabe für Google)

Siehe README.md, Abschnitt 4. Kurz: alle Platzhalter ersetzen, Schalter in `site.config.json` auf `true`, `node build.js`.
Der Build gibt die Seite nur frei, wenn wirklich alles erfüllt ist; sonst zeigt er eine Liste.

## Eine weitere Sprache ergänzen (z. B. Englisch)

Vorbereitet ist:
- Alle festen Oberflächentexte stehen in `src/lang/de.json`.
- `SPRACHEN` in `site.config.json` enthält bereits `en` mit Pfad `en/` (inaktiv).
- Sobald mehr als eine Sprache aktiv ist, setzt der Build automatisch `hreflang`-Verweise (inkl. `x-default`).
- Ein unaufdringlicher Hinweis „This page is also available in English“ erscheint nur, wenn eine englische Version existiert und der
  Browser Englisch bevorzugt. **Keine** automatische Weiterleitung nach IP oder Browsersprache.

Noch zu tun, wenn Englisch kommen soll (ehrlich: das ist ein eigener Arbeitsschritt):
1. `src/lang/de.json` nach `src/lang/en.json` kopieren und übersetzen.
2. Englische Seiteninhalte anlegen (z. B. `src/seiten-en/`) – übersetzt, nicht maschinell eingefügt.
3. `build.js` um die Schleife über die Sprachen erweitern (Ausgabe nach `dist/en/…`) und `SPRACHEN.en.aktiv` auf `true` setzen.
