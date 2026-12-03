<?php
/**
 * Clearwebdesign Studio – Kontaktformular
 * - Nimmt die Anfrage entgegen, prüft sie und sendet sie per mail() an die Firmenadresse.
 * - Speichert KEINE Anfragen und KEINE IP-Adressen auf dem Server.
 * - Rate-Limit über eine kurzlebige PHP-Sitzung (technisch notwendiges Sitzungs-Cookie, nur beim Absenden).
 * - Spam-Schutz: Honeypot-Feld + Zeitsperre (signiertes Zeit-Token).
 * Voraussetzung: PHP 8.1+, mail() mit Absenderadresse der eigenen Domain (IONOS).
 * Die Werte unten setzt build.js automatisch aus src/data/site.config.json.
 */
declare(strict_types=1);

const EMPFAENGER   = 'clearwebdesignstudio@gmail.com';
const ABSENDER     = 'noreply@clearwebstudio.de';
const GEHEIM       = 'a5257fc523eb0916361f72132d9d8968ee71dc7480727890';      // zufälliger Schlüssel nur für das Zeit-Token, kein Passwort
const MIN_SEKUNDEN = 4;                 // schneller kann ein Mensch das Formular nicht ausfüllen
const MAX_ALTER    = 7200;              // Token ist 2 Stunden gültig
const MAX_PRO_SITZUNG = 3;              // höchstens 3 Anfragen …
const FENSTER      = 600;               // … in 10 Minuten
const TEST_MODUS   = false;             // nur für lokale Tests: true schreibt die Mail in die Ausgabe statt sie zu senden

header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: same-origin');
header('Cache-Control: no-store');

$willJson = str_contains($_SERVER['HTTP_ACCEPT'] ?? '', 'application/json');

function antwort(bool $ok, string $meldung = '', int $code = 200): never {
    global $willJson;
    if ($willJson) {
        http_response_code($code);
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(['ok' => $ok, 'meldung' => $meldung], JSON_UNESCAPED_UNICODE);
        exit;
    }
    // Ohne JavaScript: Weiterleitung auf Bestätigungs- bzw. Fehlerseite (relativ, funktioniert auch im Unterordner)
    $en = ($_POST['sprache'] ?? '') === 'en';
    $ziel = $en
        ? ($ok ? 'en/contact/thank-you/' : ($code === 422 ? 'en/contact/?fehler=felder#formular' : 'en/contact/error/'))
        : ($ok ? 'kontakt/danke/' : ($code === 422 ? 'kontakt/?fehler=felder#formular' : 'kontakt/fehler/'));
    header('Location: ' . $ziel, true, 303);
    exit;
}

function token_neu(): string {
    $t = (string) time();
    return $t . '.' . hash_hmac('sha256', $t, GEHEIM);
}

function token_alter(string $token): ?int {
    if (!preg_match('/^(\d{9,11})\.([a-f0-9]{64})$/', $token, $m)) return null;
    if (!hash_equals(hash_hmac('sha256', $m[1], GEHEIM), $m[2])) return null;
    return time() - (int) $m[1];
}

function sauber(string $s, int $max): string {
    $s = str_replace("\0", '', $s);
    $s = preg_replace('/[^\P{C}\n\t]/u', '', $s) ?? '';  // Steuerzeichen entfernen (Zeilenumbrüche bleiben)
    return mb_substr(trim($s), 0, $max);
}

function einzeilig(string $s): string {
    return trim(preg_replace('/[\r\n\t]+/', ' ', $s) ?? '');
}

// ---------- Token abrufen (per JavaScript beim Laden der Kontaktseite) ----------
if ($_SERVER['REQUEST_METHOD'] === 'GET' && isset($_GET['token'])) {
    header('Content-Type: application/json; charset=utf-8');
    echo json_encode(['token' => token_neu()]);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Allow: POST');
    http_response_code(405);
    header('Content-Type: text/plain; charset=utf-8');
    echo 'Bitte nutzen Sie das Kontaktformular.';
    exit;
}

// ---------- Rate-Limit (kurzlebige Sitzung, keine IP-Speicherung) ----------
ini_set('session.use_strict_mode', '1');
ini_set('session.gc_maxlifetime', (string) FENSTER);
session_name('cwkontakt');
session_set_cookie_params(['lifetime' => 0, 'path' => '/', 'secure' => !empty($_SERVER['HTTPS']), 'httponly' => true, 'samesite' => 'Strict']);
@session_start();
$jetzt = time();
$verlauf = array_values(array_filter($_SESSION['zeiten'] ?? [], fn($t) => is_int($t) && $t > $jetzt - FENSTER));
if (count($verlauf) >= MAX_PRO_SITZUNG) {
    antwort(false, 'Sie haben gerade schon mehrere Anfragen gesendet. Bitte versuchen Sie es in einigen Minuten erneut.', 429);
}

// ---------- Spam-Schutz ----------
if (trim((string) ($_POST['firmen_webadresse'] ?? '')) !== '') {
    antwort(true); // Bot: freundlich so tun, als wäre alles gut, aber nichts senden
}
$token = (string) ($_POST['token'] ?? '');
if ($token !== '') {
    $alter = token_alter($token);
    if ($alter === null || $alter > MAX_ALTER) antwort(false, 'Das Formular ist abgelaufen. Bitte laden Sie die Seite neu.', 400);
    if ($alter < MIN_SEKUNDEN) antwort(true); // zu schnell für einen Menschen
}

// ---------- Eingaben prüfen ----------
$name      = einzeilig(sauber((string) ($_POST['name'] ?? ''), 100));
$email     = einzeilig(sauber((string) ($_POST['email'] ?? ''), 160));
$telefon   = einzeilig(sauber((string) ($_POST['telefon'] ?? ''), 40));
$branche   = einzeilig(sauber((string) ($_POST['branche'] ?? ''), 100));
$nachricht = sauber((string) ($_POST['nachricht'] ?? ''), 5000);
$kurzform  = ($_POST['kurzform'] ?? '') === '1';
$quelle    = einzeilig(sauber((string) ($_POST['quelle'] ?? ''), 40));
$webseite  = einzeilig(sauber((string) ($_POST['website_url'] ?? ''), 200));
if ($webseite !== '' && !preg_match('~^https?://~i', $webseite)) $webseite = 'https://' . $webseite;
if ($kurzform && mb_strlen($nachricht) < 10) {
    $nachricht = 'Kurzanfrage über ' . ($quelle !== '' ? $quelle : 'die Website') . ': Bitte melden Sie sich wegen eines kostenlosen Entwurfs.';
}
$datenschutz = ($_POST['datenschutz'] ?? '') === 'ja';

$pakete = [
    'onepage' => 'One-Page-Website', 'website' => 'Website (unbegrenzte Seiten)', 'ki' => 'Website + KI-Systeme',
    'chatbot' => 'KI-Chatbot', 'ki-system' => 'KI-Automatisierung', 'portal' => 'Admin-/Login-Bereich',
    'rechner' => 'Rechner/Buchungssystem', 'shop' => 'Online-Shop', 'landingpage' => 'Landingpage',
    'relaunch' => 'Relaunch', 'seo' => 'Top-SEO', 'meta-ads' => 'Meta Ads', 'google-ads' => 'Google Ads',
    'google-profil' => 'Google-Unternehmensprofil einrichten/pflegen', 'check' => 'Website-Check',
    'frage' => 'Allgemeine Frage',
];
// Auswahl: mehrere Leistungen (leistungen[]) oder ein einzelnes Feld „paket“ (ältere Formulare)
$roh = $_POST['leistungen'] ?? ($_POST['paket'] ?? []);
if (!is_array($roh)) $roh = [$roh];
$gewaehlt = [];
foreach (array_slice($roh, 0, 20) as $wert) {
    $wert = (string) $wert;
    if ($wert === '') continue;
    if (!array_key_exists($wert, $pakete)) { $gewaehlt = null; break; }
    $gewaehlt[$wert] = $pakete[$wert];
}

$fehler = [];
if (mb_strlen($name) < 2) $fehler[] = 'name';
if (!filter_var($email, FILTER_VALIDATE_EMAIL) || preg_match('/[\r\n,;<>"]/', $email)) $fehler[] = 'email';
if (mb_strlen($nachricht) < 10) $fehler[] = 'nachricht';
if (!$datenschutz) $fehler[] = 'datenschutz';
if ($gewaehlt === null) $fehler[] = 'leistungen';
if ($webseite !== '' && (!filter_var($webseite, FILTER_VALIDATE_URL) || !preg_match('~^https?://[^\s/$.?#][^\s]*$~i', $webseite))) $fehler[] = 'website';
if ($telefon !== '' && !preg_match('/^[0-9 +()\/.\-]{4,40}$/', $telefon)) $fehler[] = 'telefon';
if ($fehler) {
    antwort(false, 'Bitte prüfen Sie Ihre Eingaben (' . implode(', ', $fehler) . ').', 422);
}

// ---------- E-Mail zusammenstellen ----------
$paketName = $gewaehlt ? implode(', ', $gewaehlt) : 'Nicht angegeben';
$betreff = 'Neue Anfrage über die Website: ' . $paketName;
if (isset($gewaehlt['check']) && $webseite !== '') $betreff = 'Website-Check: ' . (parse_url($webseite, PHP_URL_HOST) ?: $webseite);
$betreff = mb_substr($betreff, 0, 150);
$text = "Neue Anfrage über das Kontaktformular\n"
      . "=====================================\n\n"
      . "Name:     {$name}\n"
      . "E-Mail:   {$email}\n"
      . 'Telefon:  ' . ($telefon !== '' ? $telefon : '-') . "\n"
      . "Wunsch:   {$paketName}\n"
      . 'Branche:  ' . ($branche !== '' ? $branche : '-') . "\n"
      . 'Website:  ' . ($webseite !== '' ? $webseite . '  (zum Ansehen anklicken)' : '-') . "\n"
      . 'Quelle:   ' . ($quelle !== '' ? $quelle : 'Kontaktformular') . "\n"
      . 'Datum:    ' . date('d.m.Y H:i') . "\n\n"
      . "Nachricht:\n----------\n{$nachricht}\n\n"
      . "Datenschutzhinweise bestätigt: ja\n"
      . "(Antworten Sie direkt auf diese E-Mail, um dem Absender zu schreiben.)\n";

$header = [
    'From' => mb_encode_mimeheader('Website Clearwebdesign Studio', 'UTF-8', 'Q') . ' <' . ABSENDER . '>',
    'Reply-To' => $email,
    'MIME-Version' => '1.0',
    'Content-Type' => 'text/plain; charset=UTF-8',
    'Content-Transfer-Encoding' => '8bit',
    'X-Mailer' => 'Clearwebdesign-Kontakt',
];

$verlauf[] = $jetzt;
$_SESSION['zeiten'] = $verlauf;

if (TEST_MODUS || getenv('CW_TEST_MAIL')) {
    $ausgabe = getenv('CW_TEST_MAIL') ?: 'php://stderr';
    file_put_contents($ausgabe, json_encode(['an' => EMPFAENGER, 'betreff' => $betreff, 'header' => $header, 'text' => $text], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT) . "\n", FILE_APPEND);
    antwort(true);
}

$ok = @mail(EMPFAENGER, mb_encode_mimeheader($betreff, 'UTF-8', 'Q'), $text, $header, '-f' . ABSENDER);
if (!$ok) {
    antwort(false, 'Der E-Mail-Versand hat nicht funktioniert.', 500);
}
antwort(true);
