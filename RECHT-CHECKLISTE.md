# Recht-Checkliste vor dem Livegang

> Diese Liste ist **keine Rechtsberatung**. Sie sammelt Punkte, die vor dem Livegang von Fachleuten (z. B. eRecht24, Anwältin/Anwalt,
> Steuerberatung, IHK/Handwerkskammer) geprüft werden sollten. Solange die Punkte offen sind, bleibt die Website per Go-live-Schutz
> für Suchmaschinen gesperrt.

## Gewerbe und Unternehmen
- [ ] **Gewerbestatus klären:** Das Gewerbe ist derzeit abgemeldet. Wo und wie wird angemeldet (Deutschland/Serbien)? Erst danach `GEWERBE_STATUS_BESTAETIGT: true`.
- [ ] Offizieller Firmenname und Rechtsform (`FIRMENNAME_OFFIZIELL`), Verhältnis zum Anzeigenamen „Clearwebdesign Studio“.
- [ ] Schreibweise des Namens: Andrej Matic oder Matić?
- [ ] Namens- und Markenrecht: Ist „Clearwebdesign“ / „ClearWeb“ frei nutzbar (Recherche DPMA/EUIPO, Firmennamen)?

## Impressum (§ 5 DDG)
- [ ] Ladungsfähige Anschrift mit **serbischer Adresse** (Goce Deceva 23, [PLZ] Banja Koviljaca) – PLZ ergänzen, Zulässigkeit/Zustellbarkeit prüfen.
- [ ] E-Mail + zweiter schneller Kontaktweg (Telefon/WhatsApp/Formular) – vorhanden.
- [ ] Steuernummer/USt-IdNr., falls vorhanden.
- [ ] Kleinunternehmerhinweis nur, wenn zutreffend.
- [ ] Aktueller Text zur Verbraucherstreitbeilegung (OS-Plattform-Hinweis ist seit 2025 entfallen – aktuellen Stand prüfen lassen).
- [ ] Danach `IMPRESSUM_BESTAETIGT: true`.

## Datenschutz (DSGVO)
- [ ] **Verantwortlicher außerhalb der EU:** Pflicht zur Benennung eines **Vertreters in der EU** nach Art. 27 DSGVO prüfen.
- [ ] Hosting bei IONOS: Auftragsverarbeitungsvertrag (AVV) abschließen; Speicherdauer der Server-Logfiles.
- [ ] E-Mail-Empfang über Gmail (Google): Drittlandübermittlung, Verträge, ggf. Wechsel auf ein Postfach der eigenen Domain erwägen.
- [ ] WhatsApp-Hinweis prüfen lassen; ebenso die Nutzung von WhatsApp Business für Kundenkommunikation.
- [ ] Sitzungs-Cookie beim Formular (Rate-Limit) – in der Datenschutzerklärung beschrieben, Formulierung prüfen.
- [ ] Cookie-Hinweis ist aktiv (gleichwertiges Ablehnen, keine vorausgewählten Haken, jederzeit änderbar). Wenn später Statistik oder externe Medien dazukommen: Dienste erst nach Einwilligung laden und Datenschutzerklärung ergänzen.

- [ ] **Umami Cloud (Besucherstatistik, cookiefrei, ohne Einwilligung):** Anbieter, Serverstandort und AVV prüfen und in der Datenschutzerklärung „Angabe folgt“ ersetzen. Prüfen lassen, ob die Nutzung ohne Einwilligung (Art. 6 Abs. 1 lit. f DSGVO / § 25 TDDDG) für diesen Fall zulässig ist – sonst `UMAMI_WEBSITE_ID` leeren oder an die Einwilligung koppeln.
- [ ] **Formspree (USA):** Auftragsverarbeitungsvertrag (DPA) von Formspree abschließen/prüfen, Grundlage der USA-Übermittlung klären und in der Datenschutzerklärung „Angabe folgt“ ersetzen.

## Verträge mit Kunden
- [ ] **AGB** sind ausformuliert (kostenloser Entwurf, Zahlung nach Abnahme, Nutzungsrechte, Haftung) – vor Verwendung anwaltlich prüfen lassen, v. a. wegen Sitz außerhalb der EU.
- [ ] **Widerrufsbelehrung** nach gesetzlichem Muster inkl. Muster-Formular ist eingebaut – prüfen lassen.
- [ ] Umfang und Kosten späterer Änderungen festlegen („Wir lassen Sie nicht allein“ ist bewusst als Haltung formuliert, nicht als Zusage).
- [ ] Wer registriert die Domain, auf wessen Namen? Wer ist Vertragspartner beim Hosting?

## Preise und Werbeaussagen
- [ ] **Preisangaben:** netto oder brutto? Gegenüber Verbrauchern sind Gesamtpreise inkl. USt. Pflicht (PAngV). Bei Kleinunternehmerregelung entsprechender Hinweis. → `PREISHINWEIS`, dann `PREISE_BESTAETIGT: true`.
- [ ] „Einmal bezahlen, kein Abo“ – stimmt das für alle Pakete? (Startseiten-H1)
- [ ] „Alles dabei“ beim 499-€-Paket – Inklusivliste bestätigen.
- [ ] Werbeaussagen: keine Garantien, kein „kostenlos“/„für immer“ ohne Bestätigung (auf der Website derzeit nur in verneinter/erklärender Form verwendet).

## Werbeaussagen (neu, vom Inhaber bestätigt – Nachweise bereithalten)
Nach dem Wettbewerbsrecht (UWG) müssen Werbeaussagen wahr und im Streitfall belegbar sein. Bitte Nachweise sammeln für:
- [ ] „50+ Projekte/Referenzen“ (Liste der Projekte)
- [ ] „100 % zufriedene Kunden“ (z. B. Kundenrückmeldungen; bei der ersten Beschwerde Aussage anpassen)
- [ ] „Mehrere Kunden auf Platz 1 bei Google“ (Screenshots mit Datum und Suchbegriff)
- [ ] „24/7 erreichbar“, „kostenloser Entwurf in 1–2 Tagen“, „Bezahlung erst bei Zufriedenheit“ – müssen im Alltag eingehalten werden
- [ ] „Seit Jahren“ – keine konkrete Jahreszahl genannt; falls gewünscht, ergänzen

## Bewertungen und Referenzen
- [ ] **Einwilligung** jedes Kunden zur Veröffentlichung seines WhatsApp-Screenshots dokumentieren → `BEWERTUNGEN_EINWILLIGUNG_BESTAETIGT: true`.
- [ ] Schwärzung geprüft: Auf den 8 gelieferten Screenshots sind keine Kundennamen, Telefonnummern oder Profilbilder zu sehen (nur der Name des Inhabers; in Bild 06 ist ein Link unkenntlich gemacht).
- [ ] Referenzen nur mit schriftlicher Erlaubnis (`"erlaubnis": true` in `referenzen.json`).
- [ ] Keine erfundenen oder gekauften Bewertungen, kein Bewertungs-Schema (ist umgesetzt).

## KI-Chatbots für Kunden
- [ ] Rolle klären: Wer ist Verantwortlicher, wer Auftragsverarbeiter (Kunde / Clearwebdesign / KI-Anbieter)?
- [ ] AVV mit KI-Anbietern, Serverstandort, Training mit Kundendaten ausschließen.
- [ ] Transparenzpflichten nach der KI-Verordnung (AI Act) für Chatbots prüfen.
- [ ] Haftung für falsche Chatbot-Antworten vertraglich regeln.

## Steuern
- [ ] Steuerliche Ansässigkeit (Serbien/Deutschland), Umsatzsteuer bei Leistungen an deutsche Kunden, Kleinunternehmerregelung – **mit Steuerberatung klären**.
