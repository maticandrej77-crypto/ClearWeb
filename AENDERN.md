# Was ändere ich wo?

Ganz einfach: **Alles wird in `src/` geändert.** Danach einmal `node build.js` ausführen – fertig sind `dist/`, `dist-preview/` und die
beiden ZIP-Dateien. Die Ordner `dist/` und `dist-preview/` nie direkt bearbeiten, sie werden bei jedem Build überschrieben.

## Automatisch online (seit 3. Dezember 2026)

Jede Änderung, die auf GitHub im Branch `claude/prompt-schreiben-104ewk` (oder `main`) landet, geht von selbst live:
GitHub baut die Seite (`.github/workflows/live-schalten.yml`), prüft sie und lädt `dist/` per SFTP auf den IONOS-Webspace.
Dateien, die es nicht mehr gibt, werden dort gelöscht. Dauer: etwa 1–2 Minuten. Kein ZIP und kein CX mehr nötig.

- Zugangsdaten liegen nur als GitHub-Secrets (`SFTP_SERVER`, `SFTP_BENUTZER`, `SFTP_PASSWORT`) unter
  Settings → Secrets and variables → Actions. Ändert sich das SFTP-Passwort bei IONOS, dort `SFTP_PASSWORT` neu eintragen.
- Status/Fehler: im Repository unter **Actions** → „Website live schalten“ (grüner Haken = online).
- Von Hand erneut hochladen: Actions → „Website live schalten“ → „Run workflow“.
- Schlägt eine Prüfung fehl (z. B. SEO-Fehler), wird **nichts** hochgeladen – die alte Version bleibt online.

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
| **Anrufe pausieren** (z. B. im Urlaub) | `src/data/site.config.json` → `ANRUF_PAUSIERT` | `true`: Klick auf die Telefonnummer zeigt einen Hinweis „Telefonisch gerade nicht erreichbar“ mit WhatsApp-Knopf. `false`: Anrufen funktioniert wieder normal. |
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
| Formular-Versand | `src/data/site.config.json` → `FORMULAR_ZIEL` (`"formspree"` oder `"php"`), `FORMSPREE_ENDPOINT` | Standard: Formspree (funktioniert überall, auch bei Netlify). Bei `"php"` wird `kontakt-senden.php` auf IONOS genutzt – dann den Formspree-Absatz in der Datenschutzerklärung entfernen. |
| Kontaktformular-Logik (nur PHP-Variante) | `src/server/kontakt-senden.php` | Empfänger/Absender werden automatisch eingesetzt |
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

## Englische Version (aktiv)

- Englische Seiten liegen in `src/seiten-en/` (Startseite, Services, Pricing, Web applications, AI chatbot, About, FAQ, Contact, Legal notice, Privacy).
- Im META-Block steht bei jeder englischen Seite `"de": "/deutsche-url/"`. Daraus entstehen automatisch der Sprachschalter DE | EN und die `hreflang`-Verweise.
- Feste englische Texte und die englischen Fassungen der Konfigurationswerte (Pakete, Versprechen, Hinweise) stehen in `src/lang/en.json` (Abschnitt `cfg`).
- Englische Bausteine: `src/vorlagen/bausteine/*.en.html`, Kopf/Fuß: `src/vorlagen/kopf.en.html`, `fuss.en.html`.
- Preise und Kontaktdaten kommen weiter aus `site.config.json` und sind damit in beiden Sprachen identisch.
- Branchenseiten und Ratgeber gibt es nur auf Deutsch; dort führt der Schalter zur englischen Startseite.
- Neue englische Seite: Datei in `src/seiten-en/` anlegen (eine bestehende kopieren), `url` mit `/en/…` und `de` setzen.
- Vor dem Livegang auch in `en.json` die Werte mit „to be added“ ersetzen – die Go-live-Prüfung kontrolliert das.

