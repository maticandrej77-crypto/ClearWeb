# Clearwebdesign Studio – Website

Die eigene Website von **Clearwebdesign Studio** (AI Systems). Eine reine **statische Website**: fertige HTML-Dateien, kein Admin-Bereich,
kein Login, keine Datenbank, kein CMS. Einzige Server-Datei ist ein kleines PHP-Skript für das Kontaktformular.

## Was liegt wo?

| Ordner / Datei | Inhalt |
|---|---|
| `clearweb-live.zip` | **Fertige Website für IONOS** (Inhalt von `dist/`) |
| `clearweb-preview.zip` | **Vorschau für Netlify Drop** (Inhalt von `dist-preview/`, nicht indexierbar, Formular im Demo-Modus) |
| `dist/` | fertige Live-Version (inkl. `.htaccess` und `kontakt-senden.php`) |
| `dist-preview/` | fertige Vorschau-Version |
| `src/` | **alle Quelldateien** – hier wird geändert (siehe `AENDERN.md`) |
| `build.js` | baut aus `src/` die Ordner `dist/` und `dist-preview/` und die beiden ZIPs |
| `tools/` | Prüfskripte (Go-live, SEO, Ähnlichkeit), Bild- und Doku-Werkzeuge |
| `tests/` | automatische Tests (Funktion, Sicherheit, Design, Go-live) |
| `AENDERN.md` | Welche Datei ändere ich für was? |
| `PLATZHALTER.md` | alle offenen Platzhalter mit Datei und Zeile |
| `OFFENE-FRAGEN.md` | was der Inhaber noch klären/liefern muss |
| `RECHT-CHECKLISTE.md` | rechtliche Punkte vor dem Livegang |
| `SEO-KONZEPT.md` | Keyword-Matrix, Titles, Linkstruktur, Aufgaben nach dem Livegang |
| `FARBEN.md` | Farben aus dem Logo |

## Website neu bauen

Voraussetzung: Node.js ab Version 22 (geprüft mit v22.23).

```bash
node build.js
```

Danach sind `dist/`, `dist-preview/`, `clearweb-live.zip` und `clearweb-preview.zip` aktuell. Am Ende zeigt der Build, ob die Seite
für Suchmaschinen freigegeben ist oder was noch fehlt.

## 1. Vorschau ansehen (Netlify Drop)

1. `clearweb-preview.zip` entpacken (die Datei `index.html` liegt direkt im entpackten Ordner).
2. <https://app.netlify.com/drop> öffnen.
3. Den **entpackten Ordner** in das Feld ziehen. Nach ein paar Sekunden gibt es eine Vorschau-Adresse.

Die Vorschau ist für Suchmaschinen gesperrt (noindex). Das Kontaktformular sendet dort nichts, sondern zeigt einen Hinweis auf WhatsApp,
Telefon und E-Mail. (Netlify kann kein PHP.)

## 2. Hochladen zu IONOS – Schritt für Schritt

1. **Domain und Webspace** im IONOS-Kundenbereich bereithalten.
2. **SSL-Zertifikat** für die Domain aktivieren (IONOS: Domains & SSL → SSL). Erst wenn `https://ihre-domain.de` funktioniert, weitermachen.
3. **PHP-Version** auf **8.1 oder neuer** stellen (IONOS: Hosting → PHP-Einstellungen). PHP wird nur für das Kontaktformular gebraucht.
4. **E-Mail-Absender:** IONOS erlaubt als Absender nur Adressen der eigenen Domain. In `src/data/site.config.json` ist dafür
   `ABSENDER_EMAIL` = `noreply@[DOMAIN]` vorgesehen. Nach dem Eintragen der Domain `node build.js` ausführen.
5. `clearweb-live.zip` entpacken.
6. Per **SFTP** (z. B. mit FileZilla; Zugangsdaten stehen im IONOS-Kundenbereich unter Hosting → SFTP & SSH) **den Inhalt** des
   entpackten Ordners ins Hauptverzeichnis des Webspace hochladen – also `index.html`, `assets/`, alle Unterordner usw.
7. **Wichtig: versteckte Datei `.htaccess`!** Sie beginnt mit einem Punkt und wird von vielen Programmen ausgeblendet.
   In FileZilla: Menü *Server → Versteckte Dateien anzeigen erzwingen*. Prüfen, dass `.htaccess` auf dem Server liegt.
8. Im Browser testen: `https://ihre-domain.de/`, `http://ihre-domain.de/preise` (muss auf `https://…/preise/` springen),
   `https://ihre-domain.de/gibt-es-nicht/` (muss die eigene 404-Seite zeigen).
9. **Kontaktformular testen:** Formular ausfüllen und absenden → Bestätigung erscheint → E-Mail kommt bei
   `clearwebdesignstudio@gmail.com` an (auch im Spam-Ordner nachsehen). Mit „Antworten“ schreibt man direkt dem Absender.

Die Seite läuft auch in einem **Unterordner** (z. B. `ihre-domain.de/neu/`): Alle Links sind relativ. Nur die Fehlerseite braucht
den Pfad – dafür in `site.config.json` `BASIS_PFAD` auf `"/neu/"` setzen und neu bauen.

## Kontaktformular über Formspree

Alle Formulare (Kontakt, Website-Check, Kurzanfrage) senden an Formspree: `https://formspree.io/f/xzernrwe`. Das funktioniert bei Netlify und bei IONOS, ganz ohne PHP.

1. Beim **ersten** Absenden schickt Formspree eine Bestätigungs-E-Mail an die hinterlegte Adresse – einmal bestätigen, danach kommen alle Anfragen an.
2. Empfehlung im Formspree-Dashboard: unter „Settings“ die eigene Domain (und die Netlify-Adresse) als erlaubte Domain eintragen, reCAPTCHA aus lassen (die Seite hat einen eigenen Spam-Schutz und lädt keine Google-Skripte).
3. Ohne JavaScript zeigt Formspree nach dem Absenden seine eigene Danke-Seite, mit JavaScript erscheint die Bestätigung direkt im Formular.

## 3. Fehlerhilfe

| Problem | Lösung |
|---|---|
| **Seite zeigt 403 oder 500** | `.htaccess` per SFTP in `htaccess-aus.txt` umbenennen. Geht die Seite dann, liegt es an einer Server-Einstellung (z. B. fehlendes Apache-Modul). Datei zurückbenennen und IONOS-Support fragen oder uns schicken. |
| Endlos-Weiterleitung | SSL im IONOS-Kundenbereich prüfen. Notfalls `.htaccess` wie oben umbenennen. |
| Formular meldet Fehler | PHP-Version prüfen (8.1+). `ABSENDER_EMAIL` muss zur Domain gehören. Spam-Ordner prüfen. |
| Seite ohne Design | Ordner `assets/` vollständig hochgeladen? |
| Änderungen nicht sichtbar | Browser-Cache leeren (Strg+F5). |

## 4. Go-live: Seite für Google freigeben

Standardmäßig ist **alles gesperrt** (noindex, robots.txt „Disallow: /“, keine Sitemap). Das ist Absicht: Das Gewerbe ist derzeit
abgemeldet, und Impressum/Gewerbestatus sind nicht bestätigt.

Freigabe erst, wenn **alles** stimmt:

1. Alle Platzhalter in Impressum, Datenschutz, Preisen und Kontaktdaten ersetzt (Liste: `PLATZHALTER.md`).
2. Rechtstexte geprüft (eRecht24 oder Anwalt) – siehe `RECHT-CHECKLISTE.md`.
3. In `src/data/site.config.json` auf `true` setzen: `IMPRESSUM_BESTAETIGT`, `GEWERBE_STATUS_BESTAETIGT`, `PREISE_BESTAETIGT`,
   `BEWERTUNGEN_EINWILLIGUNG_BESTAETIGT`, bei jeder Inklusivleistung `"bestaetigt": true`, zuletzt `GO_LIVE`.
4. `node build.js` – der Build prüft alles automatisch. Fehlt noch etwas, **bleibt die Seite gesperrt** und der Build listet die offenen Punkte.
   Einzeln prüfen: `node tools/check-golive.js`.
5. Neue `clearweb-live.zip` hochladen. Danach Search Console & Co. einrichten (siehe `SEO-KONZEPT.md`, Abschnitt 5).

## 5. Tests

| Prüfung | Befehl |
|---|---|
| SEO und Inhalte (H1, Titles, Schema, Links, Preise, Platzhalter) | `node tools/check-seo.js` |
| Ähnlichkeit der Branchen- und Leistungsseiten | `node tools/check-aehnlichkeit.js` |
| Go-live-Prüfung | `node tools/check-golive.js` |
| Go-live-Schutz in 3 Szenarien | `node tests/golive-test.js` |
| Browser-Tests (Funktion, Sicherheit, Design) | `tests/server-starten.sh` und dann `node tests/pruefung.js` |

Die Browser-Tests brauchen Playwright (Chromium) sowie einen lokalen Apache 2.4 mit PHP und HTTPS auf Port 8443 – so wurde getestet
(Details und Ergebnisse siehe Abschlussbericht). Firefox und WebKit waren in der Testumgebung nicht installiert.

## 6. Ehrlicher Hinweis zum Ranking

Die Website ist technisch und inhaltlich sauber für Suchmaschinen vorbereitet. **Eine bestimmte Platzierung bei Google kann trotzdem
niemand garantieren.** Sie hängt von Konkurrenz, Alter der Domain, Verlinkungen und Zeit ab. Branchen-, Preis- und Long-Tail-Begriffe
sind deutlich realistischer als „Webdesign“ allein. Was nach dem Livegang zu tun ist, steht in `SEO-KONZEPT.md`.

## Sicherheit und Datenschutz

- Keine Fremd-Cookies, kein werbliches Tracking. Einzige externe Anfrage beim Seitenaufruf: die cookiefreie Besucherstatistik **Umami** (nur Live-Version, `UMAMI_WEBSITE_ID` in `site.config.json`; leeren = abgeschaltet). Gezählt werden Seitenaufrufe, Anfragen (Ereignis „Anfrage“) sowie Klicks auf WhatsApp, Telefon und E-Mail.
- Das Formular speichert nichts auf dem Server und keine IP-Adressen. Spam-Schutz: Honeypot, Zeitsperre, Rate-Limit über eine kurze Sitzung.
- In diesem Projekt stehen **keine Passwörter oder Zugangsdaten**. Bitte auch keine hineinschreiben.

## Freigabe trotz offener Punkte (Entscheidung des Inhabers)

`GO_LIVE: true` **und** `INDEXIERUNG_ERZWINGEN: true` in `site.config.json` geben die Live-Version für Suchmaschinen frei, auch wenn
Impressum/Datenschutz noch Platzhalter enthalten. Der Build listet die offenen Punkte trotzdem als Warnung auf. Zurück zum Schutz:
`INDEXIERUNG_ERZWINGEN` auf `false` setzen und neu bauen.

## Verhalten (Stand 3. Dezember 2026)

- **Animationen** laufen immer, auch wenn im Betriebssystem „Bewegung reduzieren“/„Animationseffekte aus“ eingestellt ist (Entscheidung des Inhabers). Nur das weiche Scrollen bei Sprungmarken richtet sich nach dieser Einstellung.
- **Bewertungs-Laufband** hält bei Berührung oder Mauszeiger nicht mehr an (38 s bzw. 44 s pro Durchlauf).
- **Sprache:** Besucher landen immer auf Deutsch. Englisch nur über den DE|EN-Schalter (gilt für den aktuellen Besuch). Englische Seiten sind auf `noindex`, ohne hreflang und nicht in der Sitemap (`EN_INDEXIEREN: false` in `site.config.json`).
- **Kurzanfrage-Fenster:** nur bei jedem 5. Seitenaufruf, frühestens nach 12 Sekunden und erst nach etwas Scrollen; nach dem Absenden nie wieder. Einstellbar oben im Abschnitt „Kurzanfrage-Fenster“ in `src/assets/js/main.js` (`KURZ_JEDES`, `KURZ_SEKUNDEN`, `KURZ_SCROLL`). Test: Adresse mit `?kurz=1` aufrufen.
- **Statistik-Test:** Die Prüfseite wurde nach erfolgreichem Test entfernt. Zum erneuten Prüfen eine Seite mit `<div data-statistik-test>` anlegen (Auswertung steckt noch in `main.js`).
- **Eigene Besuche ausschließen:** `https://clearwebstudio.de/nicht-zaehlen/` auf jedem eigenen Gerät/Browser einmal öffnen und „Dieses Gerät nicht mehr zählen“ tippen (setzt `umami.disabled`). Seite ist noindex und nirgends verlinkt.
- **Einmalige Zählung je Gerät:** Mit Statistik-Einwilligung sendet die Seite pro Browser genau einmal das Ereignis „Neues Gerät“ (Merker `cw-geraet-gezaehlt` im localStorage). In Umami unter „Events“ → „Neues Gerät“ = Anzahl verschiedener Geräte. Ohne Einwilligung nur die normale, cookiefreie Zählung. `CONSENT_VERSION` dafür auf 2 erhöht.
