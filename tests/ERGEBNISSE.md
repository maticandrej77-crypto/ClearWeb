# Testergebnisse (Abschlussprüfung)

## Update v4 (Englische Version + Sprachschalter)
- Browser-Tests gesamt: alle bestanden (neu: Sprachschalter DE | EN, hreflang de/en/x-default, 12 englische Seiten ohne deutsche Textreste, englisches Formular ohne JS → englische Danke-Seite)
- Go-live-Prüfung umfasst jetzt auch die englischen Rechtsseiten („to be added“ blockiert)

## Update v3 (Bewertungs-Laufband, 3D-Handy, Website-Check, Kurzanfrage, Hell/Dunkel)
- Browser-Tests gesamt: **89/89 bestanden** (neu: Laufband 2 Reihen gegenläufig, 3D-Handy dreht beim Scrollen, Buchstaben-Überschriften, aufklappbare Leistungs-Auswahl mit Zähler, Website-Check-Mail mit klickbarer Adresse, Kurzanfrage-Fenster sendet direkt und erscheint nur einmal, Hell/Dunkel merkt sich die Wahl, Seitenübergang mit Logo)
- Gefunden und behoben: Buchstaben-Überschriften blieben unsichtbar, Feld-Symbole überschrieben, dunkle Checkboxen, helle Ansicht verschob fixierte Elemente, Kurzanfrage-Fenster stand in einer Liste (Barrierefreiheit)
- Lighthouse mobil Startseite: Performance 93–94, Barrierefreiheit 100, Best Practices 100, CLS 0

## Update v2 (Dezember 2026, nach Änderungswünschen des Inhabers)
- Browser-Tests gesamt: **74/74 bestanden** (neu u. a.: Handy-Menü füllt den Bildschirm und alle Punkte sind sichtbar, Cookie-Hinweis mit gleichwertigem Ablehnen/Speichern/Wiederöffnen, Kontaktformular mit Leistungs-Chips auf Start- und Kontaktseite, Chatbot-Terminauswahl mit Bestätigung, keine „lokale Unternehmen“ mehr)
- Go-live-Test 14/14 (erkennt jetzt auch „Angabe folgt“), SEO-Prüfung ohne Fehler, Ähnlichkeit max. 2,5 % / 5,8 %
- Gefunden und behoben: Handy-Menü war leer (Ursache: `backdrop-filter` an der Kopfzeile begrenzte das fixierte Menü), 37 px horizontales Scrollen auf der Kontaktseite bei 360 px
- Lighthouse mobil: Start 94 / 100 / 100, Kontakt 98 / 100 / 100 (Performance / Barrierefreiheit / Best Practices); SEO 69 nur wegen der absichtlichen Go-live-Sperre

## Erste Abnahme

Stand: 01.12.2026. Testumgebung: Linux-Container, Node.js 22.23, Playwright mit **Chromium**, **Apache 2.4 + mod_php (PHP 8.3)**
mit HTTPS (Testzertifikat), `.htaccess` aktiv (`AllowOverride All`), Mailversand umgeleitet in eine Testdatei (keine echte Mail).
Nach jedem Durchgang wurden gefundene Fehler behoben und erneut getestet.

## Durchgang 1 – Funktion (33/33 bestanden)
- Alle 58 Seiten HTTP 200; eigene 404 mit Status 404; `llms.txt` vorhanden
- GO-LIVE-Schutz: jede Seite `noindex, nofollow`, `robots.txt` = `Disallow: /`, keine `sitemap.xml`
- WhatsApp (`wa.me/4917662524849`) und Telefon (`tel:+4917662524849`) auf jeder Seite
- Handy-Menü öffnet/schließt (auch mit Escape), Beschriftung „Menü“/„Schließen“, untere Leiste mit 3 Knöpfen
- Paket-Finder → Empfehlung mit „ab“-Preis → füllt Kontaktformular per URL vor
- Chatbot-Demo antwortet, sendet keinerlei Anfragen, ist als Beispiel beschriftet
- Bewertungs-Lightbox: öffnen, Pfeiltasten, Escape; Einwilligungs-Hinweis sichtbar
- Kontaktformular mit JS: Pflichtfelder markiert, Checkbox nicht vorausgewählt, Erfolg ohne Seitenwechsel, Mail korrekt (Empfänger, Betreff, Reply-To, Umlaute)
- Kontaktformular **ohne JS**: normaler POST → Bestätigungsseite → Mail versendet; Seiten ohne JS vollständig lesbar
- Vorschau (Netlify-Version): Demo-Hinweis, kein Versand, WhatsApp-Alternative, noindex + robots Disallow
- Go-live-Szenarien (`tests/golive-test.js`, 14/14): gesperrt bei `GO_LIVE=false`; bleibt gesperrt bei `GO_LIVE=true` mit offenen Platzhaltern (verständliche Liste); freigegeben mit Sitemap, canonical, Offer- und Adress-Schema erst, wenn alles ausgefüllt ist

## Durchgang 2 – Sicherheit und Technik (21/21 bestanden)
- Header-Injection (E-Mail und Name) abgewehrt; XSS wird nicht ausgegeben, Mail ist reiner Text
- Honeypot, Zeitsperre (signiertes Token), manipuliertes Token (400), GET → 405, Rate-Limit (4. Anfrage → 429), Validierung (422), überlange Eingaben
- `.htaccess`, Verzeichnislisting, Projektdateien → 403/404; Sicherheits-Header gesetzt (CSP, nosniff, Referrer-Policy, X-Frame-Options, Permissions-Policy)
- Weiterleitungen in **einem** Schritt: http→https, www→ohne www, fehlender Slash, `/index.html` → `/`
- Keine Anfragen an Fremddomains, Schriften lokal, beim Besuch keine Cookies
- `.htaccess` unter echtem Apache 2.4 getestet: keine 500er, gzip aktiv, Cache-Header für CSS/JS/Fonts 1 Jahr, HTML `no-cache`

## Durchgang 3 – SEO, Recht, Texte (0 Fehler)
- `tools/check-seo.js`: genau eine H1 je Seite, Titles ≤ 65 / Descriptions ≤ 160 Zeichen und einzigartig, canonical, robots, og:image, JSON-LD gültig, **kein** Rating/Review-Schema, FAQ-Schema = sichtbare FAQ (Fragen und Antworten), BreadcrumbList, Alt-Texte und feste Bildmaße, keine toten Links, keine eingebetteten Fremdressourcen, Preise identisch zur Konfiguration, Platzhalter nur auf vorgesehenen Seiten, keine doppelten Hauptkeywords, keine Kodierungsfehler
- Riskante Wörter („Garantie“, „kostenlos“, „für immer“) kommen nur in verneinter/erklärender Form vor (manuell geprüft)
- `tools/check-aehnlichkeit.js`: Branchenseiten max. 2,5 %, Leistungs-/Zielgruppenseiten max. 5,9 % Ähnlichkeit (Grenze 30 %)
- Ratgeber: alle 5 Beiträge ≥ 900 Wörter; Branchenseiten: alle 20 ≥ 500 Wörter eigener Inhalt

## Durchgang 4 – Design und Mobile (8/8 bestanden)
- Kein horizontales Scrollen bei 360, 390, 412, 768, 1024, 1280, 1440, 1920 px (alle Seiten bei 360 und 1920 px, Stichprobe bei den übrigen)
- Keine JavaScript-Fehler; untere Handy-Leiste verdeckt nichts; Tippflächen ≥ 48 px; Formularfelder 16 px
- `prefers-reduced-motion`: alle Inhalte sofort sichtbar, Laufband und Animationen aus
- Screenshots 390×844 und 1440×900 von Start, Preise, Leistungsseite, Branchenseite, Kontakt, Ratgeber angesehen; dabei gefunden und behoben: sichtbarer „Zurück“-Knopf im Paket-Finder (`[hidden]`), zu hohe klebende Seitenleiste, Einrückung im Ratgeber-Kopf
- **Lighthouse 12.6 (mobil)**, Live-Version mit Go-live-Schutz: Performance 97–99, Barrierefreiheit 100, Best Practices 100, SEO 61–69 (einziger Grund: Seite absichtlich auf noindex)
- **Lighthouse auf freigegebener Testkopie:** Performance 98–99, Barrierefreiheit 100, Best Practices 100, **SEO 100**; LCP ca. 2,0 s, CLS 0, TBT ≤ 130 ms

## Nicht testbar
- **Firefox, WebKit/Safari, Samsung Internet:** in der Testumgebung nicht installiert. Der Code nutzt nur breit unterstützte Standards; die Seitenübergänge (View Transitions) sind eine reine Verbesserung und fallen in Browsern ohne Unterstützung einfach weg. Bitte nach dem Hochladen einmal auf iPhone (Safari) und Android ansehen.
- **Echter Mailversand bei IONOS:** `mail()` wurde lokal in eine Testdatei umgeleitet. Nach dem Hochladen einmal ein echtes Formular absenden.
- **IONOS-spezifische Server-Eigenheiten:** getestet wurde mit Standard-Apache 2.4. Notfallanleitung bei 403/500 steht in README.md.
- **HSTS:** bewusst noch nicht aktiv (erst nach erfolgreichem HTTPS-Test auf der echten Domain).
