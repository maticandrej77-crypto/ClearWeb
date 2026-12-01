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
| `[AKTUELLEN STANDARDTEXT ZUR STREITBEILEGUNG PRÜFEN LASSEN]` | src/data/site.config.json:32 |
| `[ANWALT KLÄREN: Angebot, Annahme, Form (z. B. Textform per E-Mail oder WhatsApp)]` | src/seiten/agb.html:28 |
| `[ANWALT KLÄREN: Bereitstellung von Texten, Bildern, Logo und Pflichtangaben; Rechte an gelieferten Inhalten]` | src/seiten/agb.html:31 |
| `[ANWALT KLÄREN: Entwurf, Korrekturschleifen, Abnahme vor Livegang]` | src/seiten/agb.html:34 |
| `[ANWALT KLÄREN: Erstellung von Websites (One-Page, Website mit unbegrenzten Seiten, Website mit KI-Systemen), Einrichtung von KI-Systemen; weitere Leistungen wie Meta Ads, Google Ads und SEO-Betreuung nur nach gesonderter Vereinbarung]` | src/seiten/agb.html:25 |
| `[ANWALT KLÄREN: Geltungsbereich, Vertragspartner {{cfg.FIRMENNAME_OFFIZIELL}}, Unterscheidung Verbraucher und Unternehmer]` | src/seiten/agb.html:22 |
| `[ANWALT KLÄREN: anwendbares Recht, Gerichtsstand (Sitz außerhalb der EU beachten), salvatorische Klausel]` | src/seiten/agb.html:55 |
| `[ANWALT KLÄREN: vollständige Widerrufsbelehrung nach gesetzlichem Muster, Muster-Widerrufsformular, Regelung zum vorzeitigen Beginn der Leistung und zum Wertersatz]` | src/seiten/widerruf.html:21 |
| `[ANWALT KLÄREN: Übertragung der Nutzungsrechte an Design und Code nach vollständiger Zahlung]` | src/seiten/agb.html:46 |
| `[ANWALT KLÄREN]` | src/seiten/agb.html:49 |
| `[BRANCHE]` | src/data/referenzen.json:6 |
| `[DATUM NACH PRÜFUNG]` | src/data/site.config.json:85 |
| `[DOMAIN]` | src/data/site.config.json:11<br>src/data/site.config.json:20 |
| `[FALLS VORHANDEN]` | src/data/site.config.json:30 |
| `[FIRMENNAME-OFFIZIELL, RECHTSFORM NACH GEWERBEANMELDUNG]` | src/data/site.config.json:7 |
| `[GEWERBE-ANGABEN NACH ANMELDUNG]` | src/data/site.config.json:29 |
| `[HINWEIS VOM INHABER: Registrierung der Domain, Vertragspartner beim Hosting, Kosten von KI-Diensten]` | src/seiten/agb.html:43 |
| `[HINWEIS VOM INHABER: Wer zahlt Domain und Hosting, und was kostet das?]` | src/data/site.config.json:41 |
| `[HOSTER: IONOS, AVV PRÜFEN]` | src/seiten/datenschutz.html:33 |
| `[KUNDENNAME]` | src/data/referenzen.json:5 |
| `[KURZBESCHREIBUNG DES PROJEKTS]` | src/data/referenzen.json:10 |
| `[LEISTUNG, z. B. Website ab 499 €]` | src/data/referenzen.json:7 |
| `[NC]` | src/server/htaccess.txt:27<br>src/server/htaccess.txt:33<br>src/server/htaccess.txt:36<br>src/server/htaccess.txt:37<br>src/server/htaccess.txt:41<br>src/server/htaccess.txt:42 |
| `[PLZ]` | src/data/site.config.json:24 |
| `[PREISHINWEIS RECHTLICH KLÄREN: netto/brutto bzw. Hinweis nach § 19 UStG]` | src/data/site.config.json:40 |
| `[PREISHINWEIS RECHTLICH KLÄREN: netto/brutto, § 19 UStG, Fälligkeit, ggf. Anzahlung]` | src/seiten/agb.html:37 |
| `[PRÜFEN: AVV abgeschlossen? Speicherdauer der Logfiles beim Hoster]` | src/seiten/datenschutz.html:34 |
| `[PRÜFEN: Kleinunternehmerregelung nach § 19 UStG nur angeben, wenn zutreffend]` | src/data/site.config.json:31 |
| `[RECHTLICH PRÜFEN LASSEN: Pflicht zur Benennung eines Vertreters in der EU nach Art. 27 DSGVO und dessen Kontaktdaten]` | src/seiten/datenschutz.html:30 |
| `[SCHREIBWEISE BESTÄTIGEN, evtl. Matić]` | src/data/site.config.json:9 |
| `[TEXT PRÜFEN LASSEN]` | src/seiten/datenschutz.html:44 |
| `[UMFANG UND KOSTEN SPÄTERER ÄNDERUNGEN VOM INHABER KLÄREN]` | src/seiten/agb.html:40 |

Zusätzlich: Der Marker `[BESTÄTIGEN]` erscheint automatisch bei jeder Inklusivleistung bzw. „Nicht enthalten“-Zeile, solange dort `"bestaetigt": false` steht (src/data/site.config.json).
