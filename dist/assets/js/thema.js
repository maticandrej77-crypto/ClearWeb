/* Hell/Dunkel: gespeicherte Wahl vor dem ersten Zeichnen anwenden (kein Aufblitzen). Nur lokale Speicherung im Browser. */
try { if (localStorage.getItem('cw-thema') === 'hell') document.documentElement.setAttribute('data-theme', 'hell'); } catch (e) {}
/* Englische Seite von außen aufgerufen (Google, Link, Lesezeichen), Englisch nicht selbst gewählt UND Browser auf Deutsch eingestellt
   → auf Deutsch umleiten. Besucher mit anderer Browsersprache (und Suchmaschinen) bleiben auf der englischen Seite.
   Die eigentliche Weiterleitung macht main.js (dort ist der Link zur deutschen Seite bekannt); hier wird nur ausgeblendet. */
try {
  var cwH = document.documentElement;
  if (/^en/i.test(cwH.lang)) {
    var cwWahl = sessionStorage.getItem('cw-sprache-wahl');
    var cwIntern = false;
    try { cwIntern = !!document.referrer && new URL(document.referrer).host === location.host; } catch (e) {}
    if (cwIntern && !cwWahl) { sessionStorage.setItem('cw-sprache-wahl', 'en'); cwWahl = 'en'; }
    var cwBrowserDe = /^de\b/i.test((navigator.languages && navigator.languages[0]) || navigator.language || '');
    if (cwBrowserDe && cwWahl !== 'en' && !/[?&]lang=en(&|$)/.test(location.search)) cwH.classList.add('cw-umleitung');
  }
} catch (e) {}
