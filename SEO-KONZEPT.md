# SEO-Konzept Clearwebdesign Studio

Ziel: bestmögliche Auffindbarkeit in ganz Deutschland bei Google, Bing und KI-Suchsystemen, ausschließlich mit erlaubten Mitteln.
**Ehrlich vorweg:** Eine bestimmte Platzierung kann niemand garantieren. Das Ranking hängt von Konkurrenz, Alter der Domain,
Verlinkungen und Zeit ab. Bei umkämpften Begriffen wie „Webdesign“ oder „Website erstellen lassen“ ist eine Spitzenposition
nicht planbar. Realistischer sind Long-Tail-Begriffe, Branchen- und Preis-Keywords (z. B. „Website für Elektriker“, „One-Page-Website 299 €“).

## 1. Grundprinzipien

- **Eine Seite = ein Hauptthema = ein Hauptkeyword.** Kein Hauptkeyword ist doppelt vergeben (wird von `tools/check-seo.js` geprüft).
- **Hub-and-Spoke:** `/leistungen/` und `/website-erstellen-lassen/` sind Hubs; Leistungs-, Zielgruppen-, Branchen- und Ratgeberseiten verlinken
  untereinander mit sprechenden Linktexten (Seitenleiste „Passend dazu“, Linkkarten „Weiterlesen“, Fußzeile).
- **Keine verbotenen Tricks:** kein Keyword-Stuffing, keine versteckten Texte, keine Doorway-Seiten, keine gekauften Links, keine erfundenen Bewertungen, kein Cloaking.
- **Branchenseiten nur mit echtem Mehrwert:** Jede aktive Branchenseite hat ≥ 500 Wörter eigenen Inhalt; der Build vergleicht alle
  Branchenseiten paarweise (4-Wort-Folgen) und veröffentlicht keine Seite, die einer anderen zu mehr als 30 % gleicht.
- **Kurzantwort zuerst (GEO):** Jede Leistungs-, Branchen- und Ratgeberseite beginnt mit einem zitierfähigen Absatz „Kurz gesagt“.
  Dazu Definitionen, Listen, Tabellen und FAQ. Name, Preise und Leistungen sind überall identisch (kommen aus `site.config.json`).

## 2. Begriffswelt (wie Menschen suchen)

| Gruppe | Begriffe | Wo eingesetzt |
|---|---|---|
| Objekt | Website, Webseite, Homepage, Internetseite, Landingpage/Landing Page, One-Page/Onepager, Onlinepräsenz, Webauftritt, Firmenwebsite, Firmenhomepage | jeweils eigene Seite bzw. natürlich verteilt; Webshop/Onlineshop **nicht** beworben (Leistung nicht bestätigt) |
| Aktion | erstellen lassen, bauen lassen, machen lassen, gestalten lassen, brauche eine, Webdesign für, Relaunch | Überschriften, Linktexte, FAQ |
| Preis/Absicht | Kosten, Preis, günstig, ab 299 €, Festpreis, ohne Abo, ohne monatliche Kosten, einmalig bezahlen, Anfrage | `/preise/`, `/webdesign-festpreis-ohne-abo/`, Ratgeber „Was kostet eine Website?“ |
| Anbieter | Webdesigner, Webdesign Studio, Freelancer, KI-Agentur | Startseite, `/leistungen/`, Über uns |
| KI | KI-Chatbot für Website, Chatbot für Unternehmen, KI-Systeme für Unternehmen, KI-Automatisierung | `/ki-chatbot-fuer-website/`, `/ki-systeme-fuer-unternehmen/`, Ratgeber |
| Zielgruppe/Branche | für Selbstständige, Existenzgründer, Kleinunternehmen, Freiberufler, Handwerker + 20 Branchen | Zielgruppen- und Branchenseiten |
| Marke | Clearwebdesign Studio, Clearwebdesign | Title-Suffix, Über uns, Schema |

**Bewusste Abweichung vom Briefing:** Die Startseite heißt „Website ab 299 €, persönlich betreut | Clearwebdesign Studio“ statt
„Website erstellen lassen ab 299 €“. Grund: Das Hauptkeyword „Website erstellen lassen“ gehört dem Hub `/website-erstellen-lassen/`;
zwei Seiten mit demselben Hauptkeyword würden sich gegenseitig Konkurrenz machen (Kannibalisierung). Genauso: `/preise/` → „Website Preise“,
Ratgeber → „was kostet eine Website“.

## 3. Keyword-Matrix, Titles und Descriptions

Automatisch aus den Seitendaten erzeugt (`node tools/doku-erzeugen.js`). Title-Ziel ≤ 60–65 Zeichen, Description ≤ 160 Zeichen
(geprüft von `tools/check-seo.js`).

<!-- TABELLE-START -->
| URL | Hauptkeyword | Nebenbegriffe | Title (Zeichen) | Description (Zeichen) |
|---|---|---|---|---|
| `/bewertungen/` | Clearwebdesign Erfahrungen | Clearwebdesign Studio Bewertungen, Webdesigner Erfahrungen | Kundenstimmen: echte WhatsApp-Nachrichten | Clearwebdesign (58) | 142 |
| `/branchen/` | Website für Branchen | Webdesign für Handwerker, Website für Dienstleister, Branchen-Website | Websites für Ihre Branche: Handwerk bis Gastro | Clearwebdesign (63) | 156 |
| `/datenschutz/` | – | – | Datenschutzerklärung | Clearwebdesign Studio (44) | 149 |
| `/faq/` | Website erstellen Fragen | FAQ Webdesign, Fragen Website Kosten, Fragen KI-Chatbot | Häufige Fragen zu Website, Preisen & KI | Clearwebdesign (56) | 146 |
| `/google-ads-einrichten-lassen/` | Google Ads einrichten lassen | Google Werbung schalten lassen, Suchanzeigen lokal, Google Ads für Handwerker, Google Ads Betreuung | Google Ads einrichten lassen | Clearwebdesign (45) | 147 |
| `/homepage-erstellen-lassen/` | Homepage erstellen lassen | Firmenhomepage, Homepage für Firma, Homepage machen lassen, Homepage gestalten lassen, Webauftritt | Homepage erstellen lassen für Ihre Firma | Clearwebdesign (57) | 153 |
| `/impressum/` | – | – | Impressum | Clearwebdesign Studio (33) | 93 |
| `/` | Webdesign ab 299 Euro | Website ab 299 Euro, Clear Web Design, Clearwebdesign Studio, Webdesign Studio, Website ohne Abo, Webdesigner für Unternehmen, KI-Agentur, kostenloser Website-Entwurf | Webdesign ab 299 €, persönlich betreut | Clearwebdesign Studio (62) | 144 |
| `/individuelle-webanwendungen/` | Webanwendung programmieren lassen | Admin-Bereich programmieren lassen, Kundenportal erstellen lassen, Buchungssystem für Website, Preisrechner für Website, Login-Bereich Website, Onlineshop erstellen lassen | Webanwendung programmieren lassen | Clearwebdesign (50) | 159 |
| `/ki-chatbot-fuer-website/` | KI-Chatbot für Website | Chatbot für Unternehmen, Chatbot Website erstellen lassen, KI Chatbot Kosten, Chatbot für Handwerker | KI-Chatbot für Ihre Website ab 699 € | Clearwebdesign (53) | 150 |
| `/ki-systeme-fuer-unternehmen/` | KI-Systeme für Unternehmen | KI-Automatisierung kleine Unternehmen, KI für Handwerker, KI-Agentur, künstliche Intelligenz im Betrieb | KI-Systeme für kleine Unternehmen | Clearwebdesign (50) | 153 |
| `/kontakt/` | Webdesigner kontaktieren | Website Angebot anfragen, Webdesign Anfrage, Website anfragen | Kontakt: Website unverbindlich anfragen | Clearwebdesign (56) | 151 |
| `/landingpage-erstellen-lassen/` | Landingpage erstellen lassen | Landing Page erstellen lassen, Landingpage für Werbung, Landingpage Facebook Werbung, Landingpage Google Ads | Landingpage erstellen lassen für Ihre Werbung | Clearwebdesign (62) | 148 |
| `/leistungen/` | Webdesigner für Unternehmen | Webdesign Leistungen, Webdesign Studio, Freelancer Webdesign, KI-Agentur für kleine Unternehmen | Webdesign & KI-Leistungen im Überblick | Clearwebdesign (55) | 148 |
| `/meta-ads-fuer-unternehmen/` | Meta Ads für Unternehmen | Facebook Werbung schalten lassen, Instagram Werbung für Unternehmen, Social Media Anzeigen lokal, Facebook Ads Handwerker | Meta Ads für Unternehmen: Facebook & Instagram | Clearwebdesign (63) | 145 |
| `/one-page-website-erstellen-lassen/` | One-Page-Website erstellen lassen | Onepager erstellen lassen, One Page Website Kosten, einfache Website erstellen lassen, Website günstig | One-Page-Website erstellen lassen ab 299 € | Clearwebdesign (59) | 159 |
| `/preise/` | Website Preise | Website Kosten Pakete, Homepage Preis, Webdesign Preise, Website günstig, Website Festpreis | Website-Preise: ab 299 €, ab 499 €, ab 699 € | Clearwebdesign (61) | 149 |
| `/ratgeber/` | Website Ratgeber | Website Tipps Selbstständige, Homepage Ratgeber, Webdesign Wissen | Ratgeber: Website, Kosten, KI & Recht | Clearwebdesign (54) | 158 |
| `/seo-betreuung-fuer-websites/` | SEO-Betreuung | Suchmaschinenoptimierung kleine Unternehmen, lokale SEO, bei Google gefunden werden, SEO für Handwerker | Top-SEO & SEO-Betreuung für Websites | Clearwebdesign (53) | 142 |
| `/ueber-uns/` | Clearwebdesign Studio | Andrej Matic Webdesign, Webdesigner persönlich, Webentwickler Erfahrung | Über uns: Andrej Matic & Clearwebdesign Studio (46) | 154 |
| `/webdesign-festpreis-ohne-abo/` | Website ohne Abo | Webdesign Festpreis, Website einmalig bezahlen, Website ohne monatliche Kosten, Website kaufen statt mieten | Webdesign zum Festpreis, ohne Abo | Clearwebdesign (50) | 160 |
| `/webseite-erstellen-lassen/` | Webseite erstellen lassen | Internetseite erstellen lassen, Webseite Kleinunternehmen, Onlinepräsenz erstellen lassen, Webseite günstig erstellen lassen | Webseite erstellen lassen für Selbstständige | Clearwebdesign (61) | 144 |
| `/website-erstellen-lassen/` | Website erstellen lassen | Website erstellen lassen Kosten, Website bauen lassen, Webseite machen lassen, Webdesigner beauftragen, Website Relaunch | Website erstellen lassen: Preise & Ablauf | Clearwebdesign (58) | 147 |
| `/website-fuer-existenzgruender/` | Website für Existenzgründer | Website für Gründer, Homepage Gründung, Website zur Geschäftseröffnung, Startup Website günstig | Website für Existenzgründer: gut starten | Clearwebdesign (57) | 154 |
| `/website-fuer-freiberufler/` | Website für Freiberufler | Homepage Freiberufler, Website für Berater, Website für Coaches, Portfolio-Website erstellen lassen | Website für Freiberufler: seriös & klar | Clearwebdesign (56) | 152 |
| `/website-fuer-kleine-unternehmen/` | Website für kleine Unternehmen | Website für Handwerker, Website für Kleinunternehmer, Firmenwebsite KMU, Webdesign für Handwerksbetriebe | Website für kleine Unternehmen & Handwerker | Clearwebdesign (60) | 154 |
| `/website-fuer-selbststaendige/` | Website für Selbstständige | Homepage für Selbstständige, Webdesign für Selbstständige, Website Solo-Selbstständige, Onlinepräsenz Selbstständige | Website für Selbstständige: einfach & bezahlbar | Clearwebdesign (64) | 152 |
| `/website-unbegrenzte-seiten/` | Website mit unbegrenzten Seiten | Firmenwebsite erstellen lassen, mehrseitige Website, Website mit Unterseiten, Website alles inklusive | Website mit unbegrenzt vielen Seiten ab 499 € | Clearwebdesign (62) | 148 |
| `/weitere-leistungen/` | Online-Marketing für kleine Unternehmen | Werbung für Handwerker, Social Media Werbung, Sichtbarkeit bei Google, Google-Unternehmensprofil einrichten lassen | Ads, SEO & Google-Profil auf Anfrage | Clearwebdesign (53) | 147 |
| `/en/about/` | Clearwebdesign Studio about | Andrej Matic web developer, freelance web designer | About: Andrej Matic & Clearwebdesign Studio (43) | 142 |
| `/en/ai-chatbot/` | AI chatbot for website | chatbot for business, AI automation small business, website chatbot development | AI Chatbot for Your Website from €699 | Clearwebdesign (54) | 148 |
| `/en/contact/` | contact web designer | request website quote, free website draft | Contact: request your free website draft | Clearwebdesign (57) | 137 |
| `/en/faq/` | website design questions | web design FAQ, website cost questions | FAQ: Websites, Pricing & AI | Clearwebdesign Studio (51) | 137 |
| `/en/` | website design from 299 euros | web designer Germany, custom website no subscription, AI chatbot for website, free website draft | Website from €299, personally built | Clearwebdesign Studio (59) | 137 |
| `/en/legal-notice/` | – | – | Legal notice | Clearwebdesign Studio (36) | 121 |
| `/en/pricing/` | website pricing | website cost, website package price, website no subscription, affordable web design | Website Pricing: from €299, €499, €699 | Clearwebdesign (55) | 146 |
| `/en/privacy/` | – | – | Privacy policy | Clearwebdesign Studio (38) | 137 |
| `/en/services/` | web design services | website development, custom web application, AI chatbot development, SEO for small business | Web Design, Web Apps & AI Services | Clearwebdesign (51) | 152 |
| `/en/web-applications/` | custom web application development | admin dashboard development, customer portal, booking system for website, price calculator website | Custom Web Application Development | Clearwebdesign (51) | 144 |
| `/ratgeber/was-kostet-eine-website/` | was kostet eine Website | Website Kosten, Homepage Kosten, Kosten Webdesigner, laufende Kosten Website | Was kostet eine Website? Preise & was zählt | Clearwebdesign (60) | 154 |
| `/ratgeber/one-page-oder-mehrseitige-website/` | One-Page oder mehrseitige Website | Onepager Vor- und Nachteile, One Page SEO, mehrseitige Website Vorteile | One-Page oder mehrseitige Website? | Clearwebdesign (51) | 152 |
| `/ratgeber/homepage-webseite-landingpage-unterschiede/` | Unterschied Homepage Webseite Website | Was ist eine Landingpage, Website oder Webseite, Onepager Bedeutung, Internetseite Begriff | Homepage, Webseite, Landingpage: Unterschiede | Clearwebdesign (62) | 153 |
| `/ratgeber/impressum-und-datenschutz-firmenwebsite/` | Impressum Datenschutz Firmenwebsite | Impressumspflicht Website, Datenschutzerklärung Website Pflicht, Impressum Angaben, DSGVO Website kleine Unternehmen | Impressum & Datenschutz auf der Firmenwebsite | Clearwebdesign (62) | 149 |
| `/ratgeber/ki-chatbot-website-nutzen-grenzen-datenschutz/` | KI-Chatbot Website Datenschutz | Chatbot Vor- und Nachteile, KI Chatbot kleine Unternehmen, Chatbot DSGVO, lohnt sich ein Chatbot | KI-Chatbot auf der Website: Nutzen & Grenzen | Clearwebdesign (61) | 156 |
| `/website-fuer-elektriker/` | Website für Elektriker | Homepage für Elektriker, Webseite Elektriker erstellen lassen, Webdesign Elektriker, Elektrobetrieb Website | Website für Elektriker: Aufträge statt Anrufe | Clearwebdesign (62) | 145 |
| `/website-fuer-sanitaer-und-heizung/` | Website für Sanitär und Heizung | Homepage SHK-Betrieb, Webseite Installateur erstellen lassen, Webdesign Heizungsbauer, Internetseite Klempner | Website für Sanitär- und Heizungsbetriebe | Clearwebdesign (58) | 149 |
| `/website-fuer-maler-und-lackierer/` | Website für Maler | Homepage Malerbetrieb, Webseite Maler und Lackierer erstellen lassen, Webdesign Maler, Malerbetrieb Internetseite | Website für Maler und Lackierer: Farbe zeigen | Clearwebdesign (62) | 150 |
| `/website-fuer-dachdecker/` | Website für Dachdecker | Homepage Dachdeckerbetrieb, Webseite Dachdecker erstellen lassen, Webdesign Dachdecker, Dachdecker Internetseite | Website für Dachdecker: Vertrauen von oben | Clearwebdesign (59) | 149 |
| `/website-fuer-fliesenleger/` | Website für Fliesenleger | Homepage Fliesenleger, Webseite Fliesenleger erstellen lassen, Webdesign Fliesenleger, Fliesenleger Internetseite | Website für Fliesenleger: Präzision zeigen | Clearwebdesign (59) | 154 |
| `/website-fuer-garten-und-landschaftsbau/` | Website für Garten- und Landschaftsbau | Homepage Gartenbau, Webseite Galabau erstellen lassen, Webdesign Gärtner, Gartenbau Internetseite | Website für Garten- und Landschaftsbau | Clearwebdesign (55) | 149 |
| `/website-fuer-gebaeudereinigung/` | Website für Gebäudereinigung | Homepage Reinigungsfirma, Webseite Reinigungsservice erstellen lassen, Webdesign Gebäudereiniger, Reinigungsfirma Internetseite | Website für Gebäudereinigung & Reinigungsfirmen | Clearwebdesign (64) | 148 |
| `/website-fuer-entruempelung/` | Website für Entrümpelung | brauche Website Entrümpelung, Homepage Entrümpelungsfirma, Webseite Haushaltsauflösung erstellen lassen, Webdesign Entrümpelung | Website für Entrümpelung & Haushaltsauflösung | Clearwebdesign (62) | 151 |
| `/website-fuer-umzugsunternehmen/` | Website für Umzugsunternehmen | Homepage Umzugsfirma, Webseite Umzugsunternehmen erstellen lassen, Webdesign Umzug, Umzugsfirma Internetseite | Website für Umzugsunternehmen: Angebote einfach | Clearwebdesign (64) | 153 |
| `/website-fuer-hausmeisterservice/` | Website für Hausmeisterservice | Homepage Hausmeisterdienst, Webseite Hausmeister erstellen lassen, Webdesign Hausmeisterservice, Hausmeisterservice Internetseite | Website für Hausmeisterservice & Objektbetreuung | Clearwebdesign (65) | 158 |
| `/website-fuer-schluesseldienst/` | Website für Schlüsseldienst | Homepage Schlüsseldienst, Webseite Schlüsseldienst erstellen lassen, Webdesign Schlüsseldienst, Schlüsselnotdienst Internetseite | Website für Schlüsseldienste: seriös | Clearwebdesign (53) | 154 |
| `/website-fuer-autowerkstatt/` | Website für Autowerkstatt | Homepage Kfz-Werkstatt, Webseite Autowerkstatt erstellen lassen, Webdesign Kfz-Betrieb, Werkstatt Internetseite | Website für Autowerkstätten & Kfz-Betriebe | Clearwebdesign (59) | 153 |
| `/website-fuer-fahrzeugaufbereitung/` | Website für Fahrzeugaufbereitung | Homepage Autoaufbereitung, Webseite Car Detailing erstellen lassen, Webdesign Fahrzeugpflege, Autoaufbereitung Internetseite | Website für Fahrzeugaufbereitung & Detailing | Clearwebdesign (61) | 151 |
| `/website-fuer-friseur/` | Website für Friseur | Homepage für Friseur, Webseite Friseursalon erstellen lassen, Webdesign Friseur, Friseursalon Internetseite | Website für Friseure: Salon online zeigen | Clearwebdesign (58) | 155 |
| `/website-fuer-kosmetikstudio/` | Website für Kosmetikstudio | Homepage Kosmetikstudio, Webseite Kosmetikerin erstellen lassen, Webdesign Kosmetik, Beautysalon Internetseite | Website für Kosmetikstudios: Ruhe & Vertrauen | Clearwebdesign (62) | 157 |
| `/website-fuer-restaurant/` | Website für Restaurant | Homepage Restaurant, Webseite Restaurant erstellen lassen, Webdesign Gastronomie, Restaurant Internetseite | Website für Restaurants: Karte & Tisch | Clearwebdesign (55) | 154 |
| `/website-fuer-cafe-und-baeckerei/` | Website für Café | Homepage Bäckerei, Webseite Café erstellen lassen, Webdesign Bäckerei, Konditorei Internetseite | Website für Cafés & Bäckereien: duftend online | Clearwebdesign (63) | 150 |
| `/website-fuer-fotograf/` | Website für Fotografen | Homepage Fotograf, Webseite Fotograf erstellen lassen, Webdesign Fotografie, Portfolio Website Fotograf | Website für Fotografen: Portfolio, das bucht | Clearwebdesign (61) | 152 |
| `/website-fuer-immobilienmakler/` | Website für Immobilienmakler | Homepage Makler, Webseite Immobilienmakler erstellen lassen, Webdesign Immobilien, Maklerbüro Internetseite | Website für Immobilienmakler: Verkäufer gewinnen | Clearwebdesign (65) | 155 |
| `/website-fuer-fitnessstudio-und-personal-trainer/` | Website für Fitnessstudio | Homepage Personal Trainer, Webseite Fitnessstudio erstellen lassen, Webdesign Fitness, Personal Trainer Internetseite | Website für Fitnessstudios & Personal Trainer | Clearwebdesign (62) | 154 |

Nicht indexiert (bewusst `noindex`): `/404.html`, `/agb/`, `/kontakt/danke/`, `/kontakt/fehler/`, `/widerruf/`, `/en/contact/error/`, `/en/contact/thank-you/`.

Branchenseiten: 20 aktiv, höchste Ähnlichkeit zweier Branchenseiten 2.5 % (Grenze 30 %).
<!-- TABELLE-ENDE -->

## 4. Technik (umgesetzt)

- Eine H1 je Seite, logische H2/H3, Breadcrumbs sichtbar + `BreadcrumbList`.
- `canonical` auf jeder Seite (zeigt auf die echte Domain, sobald `DOMAIN` gesetzt ist).
- JSON-LD: `ProfessionalService` (Adresse erst nach Bestätigung des Impressums), `WebSite`, `WebPage`/`CollectionPage`/`AboutPage`/`ContactPage`,
  `FAQPage` (exakt wie sichtbar, automatisch aus denselben Daten), `Service` je Leistungs- und Branchenseite (mit `Offer`/`minPrice` erst wenn
  `PREISE_BESTAETIGT=true`), `Article` je Ratgeber (Autor, Datum, Aktualisierung). **Kein** `aggregateRating`, **kein** `Review`.
- `sitemap.xml` nur mit indexierbaren Seiten + `lastmod`; `robots.txt` je nach Go-live-Status; `llms.txt`.
- Open Graph + Twitter-Card mit eigenem Bild je Seite (1200×630).
- Saubere URLs mit Schrägstrich, 301 in einem Schritt (http→https, www→ohne www, fehlender Slash), eigene 404, keine Weiterleitungsketten.
- Ladezeit: keine Fremdressourcen, lokale Schriften, WebP/JPG, feste Bildmaße, CSS/JS versioniert + lange Cache-Zeiten.
  Lighthouse mobil (Testkopie mit Go-live): Performance 98–99, Barrierefreiheit 100, Best Practices 100, SEO 100.

## 5. Nach dem Livegang (Checkliste – nicht im Code umsetzbar)

1. **Google Search Console** einrichten (Domain-Property), Inhaberschaft per DNS bestätigen.
2. **Bing Webmaster Tools** einrichten (Import aus der Search Console ist möglich).
3. `https://[DOMAIN]/sitemap.xml` in beiden Tools einreichen.
4. Indexierung der Hauptseiten anstoßen: Startseite, `/preise/`, `/website-erstellen-lassen/`, `/leistungen/`, `/branchen/`.
5. **Unternehmensprofil bei Google** anlegen bzw. prüfen (nur mit zulässiger Adresse; Name, Telefon, Website identisch zur Website).
6. **Echte Bewertungen sammeln** (z. B. im Google-Unternehmensprofil) – niemals kaufen oder erfinden.
7. **Backlinks natürlich aufbauen:**
   - Footer-Link „Website von Clearwebdesign Studio“ auf Kundenseiten **nur mit Zustimmung** der Kunden und mit wechselnden, natürlichen Linktexten.
   - Einträge in seriösen Branchenverzeichnissen, Gastbeiträge, Partner, Netzwerke.
8. **Regelmäßig Inhalte ergänzen:** neue Ratgeberbeiträge, weitere Branchenseiten (nur mit eigenem Inhalt, der Build prüft die Ähnlichkeit).
9. **Monatlich auswerten:** Search Console → Leistung (Suchanfragen, Klicks, Position). Titles/Descriptions von Seiten mit vielen Impressionen,
   aber wenigen Klicks nachschärfen.
10. HSTS erst aktivieren, wenn HTTPS auf allen Adressen zuverlässig läuft (Zeile in `.htaccess` ist vorbereitet).
