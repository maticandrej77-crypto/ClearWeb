# Platzhalter-Liste

Automatisch erzeugt mit `node tools/doku-erzeugen.js` (Stand: 2026-12-01).

Alles in **[ECKIGEN KLAMMERN IN GROSSBUCHSTABEN]** ist ein Platzhalter. Er erscheint auf der Website gelb markiert,
damit nichts versehentlich online geht. Die meisten Werte stehen zentral in `src/data/site.config.json` –
dort einmal ändern, und sie sind überall richtig.

Zusätzlich gibt es Schalter in `site.config.json`, die bestätigt werden müssen:
`GO_LIVE`, `IMPRESSUM_BESTAETIGT`, `GEWERBE_STATUS_BESTAETIGT`, `PREISE_BESTAETIGT`,
`BEWERTUNGEN_EINWILLIGUNG_BESTAETIGT` sowie `"bestaetigt": true` bei jeder Inklusivleistung.
`node tools/check-golive.js` zeigt jederzeit, was noch fehlt.

| Platzhalter | Fundstellen (Datei:Zeile) |
|---|---|
| ` Angabe folgt nach Gewerbeanmeldung` | src/data/site.config.json:6 |
| ` Angabe folgt nach Prüfung des Formspree-Auftragsvera` | src/seiten/datenschutz.html:35 |
| ` Angabe folgt nach der Anmeldung` | src/data/site.config.json:25 |
| ` Angabe folgt` | src/data/site.config.json:20<br>src/seiten/datenschutz.html:26 |
| ` Angaben mit „Angabe folgt“ ersetzen und das Impressum rechtlich p` | src/seiten/impressum.html:12 |
| ` Fehlende Angaben stehen als „Angabe folgt“ bzw` | src/data/site.config.json:2 |
| `Angabe folgt` | src/data/site.config.json:26 |
| `[BRANCHE]` | src/data/referenzen.json:6 |
| `[DOMAIN]` | src/data/site.config.json:9<br>src/data/site.config.json:17 |
| `[KUNDENNAME]` | src/data/referenzen.json:5 |
| `[KURZBESCHREIBUNG DES PROJEKTS]` | src/data/referenzen.json:10 |
| `[LEISTUNG, z. B. Website ab 499 €]` | src/data/referenzen.json:7 |
| `[NC]` | src/server/htaccess.txt:27<br>src/server/htaccess.txt:33<br>src/server/htaccess.txt:36<br>src/server/htaccess.txt:37<br>src/server/htaccess.txt:41<br>src/server/htaccess.txt:42 |

Zusätzlich: Der Marker `[BESTÄTIGEN]` erscheint automatisch bei jeder Inklusivleistung bzw. „Nicht enthalten“-Zeile, solange dort `"bestaetigt": false` steht (src/data/site.config.json).
