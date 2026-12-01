# Farben

Die Farben wurden per Pixelanalyse aus dem gelieferten Logo gemessen (`python3 tools/bilder-vorbereiten.py` gibt die Messwerte aus).
Laut Briefing gelten nach Lieferung des Logos **nur die Logofarben plus Abstufungen**. Die vorläufige Palette aus dem Briefing
(#0B1020 / #F6F7FB / #22D3EE / #7C5CFF) wird deshalb nicht mehr verwendet; insbesondere das Violett kommt im Logo nicht vor und entfällt.

Alle Farben stehen als CSS-Variablen ganz oben in `src/assets/css/style.css` (`:root`). Eine Farbe dort ändern → überall geändert.

| Variable | Hex | Herkunft / Verwendung |
|---|---|---|
| `--blau` | `#0080FC` | Hauptblau des Logo-Zeichens (häufigster Farbwert) – Akzente, Verläufe |
| `--blau-hell` | `#2E9BFF` | Abstufung – Verlaufsmitte, Buttons |
| `--blau-text` | `#0062C4` | Abstufung für Text/Links auf hellem Grund (Kontrast ≥ 4,5:1 auf Weiß) |
| `--himmel` | `#00A0F8` | Blau des Schriftzugs „AGENCY“ im Logo – Untertitel „AI Systems“, Kicker |
| `--cyan` | `#12E6F8` | Lichtkante/Glanz des Logo-Zeichens – Hervorhebungen, Fokusrahmen auf Dunkel |
| `--welle` | `#1E4FAF` | Wellen-Blau im Logo-Hintergrund – Mesh-Hintergründe |
| `--nacht-900` | `#070B18` | Grundton dunkel (Logo-Hintergrund, unten) |
| `--nacht-700` | `#171C37` | Logo-Hintergrund oben – Kartenverläufe |
| `--nacht-950` | `#04060E` | tiefste Fläche (Fußzeile, Laufband) |
| `--papier` | `#F4F7FC` | helle Inhaltsflächen (Abstufung, leicht bläulich) |
| `--tinte` | `#0A1020` | Überschriften auf hell |
| `--tinte-2` | `#3A4560` | Fließtext auf hell |
| `--text-dunkel` | `#C9D3E6` | Fließtext auf dunkel |
| `--text-dunkel-2` | `#93A1BC` | Nebentext auf dunkel |

Verlauf (Buttons, Badges): `linear-gradient(115deg, #12E6F8, #2E9BFF, #0080FC)` mit dunkler Schrift `#04101F`.

## Kontraste (WCAG AA)

- Fließtext `#C9D3E6` auf `#070B18`: ca. 12,8 : 1 ✓
- Nebentext `#93A1BC` auf `#070B18`: ca. 7 : 1 ✓
- Fließtext `#3A4560` auf `#F4F7FC`: ca. 8,6 : 1 ✓
- Link `#0062C4` auf Weiß: ca. 5,8 : 1 ✓
- Button-Text `#04101F` auf `#0080FC` (dunkelste Verlaufsstelle): ca. 5 : 1 ✓
- Lighthouse-Barrierefreiheit: 100 auf allen geprüften Seiten.

## Logo

- `src/assets/logo-quelle/` – Originaldateien des Inhabers (werden nicht veröffentlicht).
- `src/assets/img/logo-zeichen-*.png/.webp` – freigestelltes „C“-Zeichen (transparent, für hellen und dunklen Grund geeignet).
- Favicon (`favicon.ico`, `favicon-32.png`), `apple-touch-icon.png`, `icon-192/512.png` – Zeichen auf Nachtblau.
- `og-image.jpg` + `src/assets/og/*.jpg` – Vorschaubilder 1200×630.

**Hinweis:** Das gelieferte Logo trägt den Schriftzug „ClearWeb AGENCY“, die Firma heißt laut Briefing aber „Clearwebdesign Studio“.
Deshalb wird nur das Bildzeichen aus dem Logo verwendet; der Name steht als gestalteter Schriftzug daneben (Sora, „Studio“ in Cyan,
„AI SYSTEMS“ als Untertitel). Siehe OFFENE-FRAGEN.md.
