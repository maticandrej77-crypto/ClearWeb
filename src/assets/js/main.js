/* Clearwebdesign Studio – Interaktionen
 * Ohne externe Bibliotheken, ohne Tracking, ohne Datenübertragung an Dritte.
 * Die Seite funktioniert vollständig auch ohne JavaScript.
 */
(function () {
  'use strict';
  var doc = document.documentElement;
  doc.classList.add('js');
  var body = document.body;
  var weniger = false; // Animationen immer an (auch bei „Bewegung reduzieren“)
  var zaehle = function (name, daten) { try { if (window.umami && typeof window.umami.track === 'function') window.umami.track(name, daten); } catch (e) {} };
  var feinerZeiger = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  var TX = {};
  try { TX = JSON.parse(document.getElementById('cw-texte').textContent) || {}; } catch (e) {}
  var tx = function (k, d) { return TX[k] !== undefined ? TX[k] : d; };
  var $ = function (s, k) { return (k || document).querySelector(s); };
  var $$ = function (s, k) { return Array.prototype.slice.call((k || document).querySelectorAll(s)); };

  /* ---------- Kopfzeile & Scroll-Fortschritt ---------- */
  var kopf = $('[data-kopf]');
  var balken = $('.fortschritt span');
  var tick = false;
  function aufScroll() {
    var y = window.scrollY || 0;
    if (kopf) kopf.classList.toggle('ist-gescrollt', y > 8);
    if (balken) {
      var h = doc.scrollHeight - window.innerHeight;
      balken.style.setProperty('--s', h > 0 ? Math.min(1, y / h).toFixed(4) : 0);
    }
    parallax();
    tick = false;
  }
  window.addEventListener('scroll', function () { if (!tick) { tick = true; requestAnimationFrame(aufScroll); } }, { passive: true });

  /* ---------- Mobiles Menü ---------- */
  var menueKnopf = $('[data-menue]');
  var nav = $('[data-nav]');
  if (menueKnopf && nav && kopf) {
    menueKnopf.setAttribute('role', 'button');
    var text = $('[data-menue-text]', menueKnopf);
    var setze = function (offen) {
      kopf.classList.toggle('ist-offen', offen);
      menueKnopf.setAttribute('aria-expanded', String(offen));
      if (text) text.textContent = offen ? tx('menue_zu', 'Schließen') : tx('menue_auf', 'Menü');
      body.style.overflow = offen ? 'hidden' : '';
      if (offen) { var erster = $('a', nav); if (erster) erster.focus(); }
    };
    menueKnopf.addEventListener('click', function (e) { e.preventDefault(); setze(!kopf.classList.contains('ist-offen')); });
    menueKnopf.addEventListener('keydown', function (e) { if (e.key === ' ') { e.preventDefault(); menueKnopf.click(); } });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && kopf.classList.contains('ist-offen')) { setze(false); menueKnopf.focus(); } });
    $$('a', nav).forEach(function (a) { a.addEventListener('click', function () { setze(false); }); });
    window.addEventListener('resize', function () { if (window.innerWidth >= 1100 && kopf.classList.contains('ist-offen')) setze(false); });
  }

  /* ---------- Text-Reveal (Wörter einzeln) ---------- */
  $$('.text-reveal').forEach(function (el) {
    if (weniger) { el.classList.add('ist-da'); return; }
    var i = 0;
    (function zerlege(knoten) {
      Array.prototype.slice.call(knoten.childNodes).forEach(function (n) {
        if (n.nodeType === 3) {
          var frag = document.createDocumentFragment();
          n.textContent.split(/(\s+)/).forEach(function (teil) {
            if (!teil) return;
            if (/^\s+$/.test(teil)) { frag.appendChild(document.createTextNode(teil)); return; }
            var s = document.createElement('span');
            s.className = 'wort'; s.style.setProperty('--w', i++); s.textContent = teil;
            frag.appendChild(s);
          });
          n.parentNode.replaceChild(frag, n);
        } else if (n.nodeType === 1 && n.tagName !== 'BR') { zerlege(n); }
      });
    })(el);
    requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.add('ist-da'); }); });
  });

  /* ---------- Scroll-Reveals ---------- */
  var reveals = $$('.reveal');
  if ('IntersectionObserver' in window && !weniger) {
    var io = new IntersectionObserver(function (eintraege) {
      eintraege.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('ist-da'); io.unobserve(e.target); } });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
    reveals.forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < window.innerHeight && r.bottom > 0) el.classList.add('ist-da');
      else io.observe(el);
    });
  } else { reveals.forEach(function (el) { el.classList.add('ist-da'); }); }

  /* ---------- Zahlen zählen hoch (z. B. 50+, 100 %) ---------- */
  var zaehler = $$('[data-zaehlen]');
  if (zaehler.length && 'IntersectionObserver' in window && !weniger) {
    var zio = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (!e.isIntersecting) return;
        zio.unobserve(e.target);
        var el = e.target, original = el.textContent, m = original.match(/^(\d+)(.*)$/);
        if (!m) return;
        var ziel = parseInt(m[1], 10), rest = m[2], start = null;
        var schritt = function (ts) {
          if (!start) start = ts;
          var f = Math.min(1, (ts - start) / 1400), w = 1 - Math.pow(1 - f, 3);
          el.textContent = Math.round(ziel * w) + rest;
          if (f < 1) requestAnimationFrame(schritt); else el.textContent = original;
        };
        requestAnimationFrame(schritt);
      });
    }, { threshold: 0.6 });
    zaehler.forEach(function (z) { zio.observe(z); });
  }

  /* ---------- Ablauf-Linie wächst beim Scrollen ---------- */
  var ablauf = $$('.ablauf li');

  /* ---------- Parallax-Mockup ---------- */
  var parallaxEls = weniger ? [] : $$('[data-parallax] [data-tiefe]');
  function parallax() {
    if (parallaxEls.length) {
      var y = window.scrollY || 0;
      if (y < window.innerHeight * 1.5) {
        parallaxEls.forEach(function (el) { el.style.setProperty('--py', (y * parseFloat(el.getAttribute('data-tiefe'))).toFixed(1) + 'px'); });
      }
    }
    if (ablauf.length && !weniger) {
      ablauf.forEach(function (li) {
        var r = li.getBoundingClientRect();
        var f = Math.max(0, Math.min(1, (window.innerHeight * 0.85 - r.top) / (r.height + 120)));
        li.style.setProperty('--fortschritt', f.toFixed(3));
      });
    }
  }
  aufScroll();

  /* ---------- Desktop-Effekte: Tilt, Spotlight, Magnet ---------- */
  if (feinerZeiger && !weniger) {
    $$('.tilt').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        el.style.setProperty('--ry', (x * 6).toFixed(2) + 'deg');
        el.style.setProperty('--rx', (-y * 6).toFixed(2) + 'deg');
      });
      el.addEventListener('pointerleave', function () { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); });
    });
    $$('.spot').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        el.style.setProperty('--sx', (e.clientX - r.left) + 'px');
        el.style.setProperty('--sy', (e.clientY - r.top) + 'px');
      });
    });
    $$('.magnet').forEach(function (el) {
      el.addEventListener('pointermove', function (e) {
        var r = el.getBoundingClientRect();
        el.style.setProperty('--mx', ((e.clientX - r.left - r.width / 2) * 0.18).toFixed(1) + 'px');
        el.style.setProperty('--my', ((e.clientY - r.top - r.height / 2) * 0.28).toFixed(1) + 'px');
      });
      el.addEventListener('pointerleave', function () { el.style.setProperty('--mx', '0px'); el.style.setProperty('--my', '0px'); });
    });
  }

  /* ---------- Paket-Finder ---------- */
  $$('[data-finder]').forEach(function (finder) {
    var form = $('[data-finder-form]', finder);
    var fragen = $$('[data-schritt]', finder);
    var weiter = $('[data-finder-weiter]', finder);
    var zurueck = $('[data-finder-zurueck]', finder);
    var zaehler = $('[data-finder-zaehler]', finder);
    var balkenF = $('[data-finder-balken]', finder);
    var ergebnis = $('[data-finder-ergebnis]', finder);
    var daten = JSON.parse($('[data-finder-daten]', finder).textContent);
    var schritt = 0;
    function zeige(n) {
      schritt = n;
      fragen.forEach(function (f, i) { f.classList.toggle('ist-aktiv', i === n); });
      ergebnis.hidden = true;
      weiter.hidden = false;
      zurueck.hidden = n === 0;
      weiter.lastChild.previousSibling && (weiter.firstChild.textContent = n === fragen.length - 1 ? tx('finder_zeigen', 'Empfehlung zeigen') + ' ' : tx('finder_weiter', 'Weiter') + ' ');
      zaehler.textContent = tx('finder_frage', 'Frage') + ' ' + (n + 1) + ' ' + tx('von', 'von') + ' ' + fragen.length;
      balkenF.style.setProperty('--f', ((n + 1) / (fragen.length + 1)).toFixed(3));
    }
    function wert(name) { var x = $('input[name="' + name + '"]:checked', form); return x ? x.value : ''; }
    function empfehlung() {
      var ki = wert('ki'), seiten = wert('seiten'), bedarf = wert('bedarf');
      var paket = 'website';
      if (ki === 'ja') paket = 'ki';
      else if (seiten === 'eine' && bedarf !== 'relaunch') paket = 'onepage';
      var texte = tx('finder_texte', null) || {
        onepage: 'Eine kompakte One-Page-Website passt gut, wenn Ihre Inhalte übersichtlich sind und Kunden Sie schnell erreichen sollen. Wenn Sie später wachsen, lässt sie sich erweitern.',
        website: 'Mit mehreren Leistungen oder viel Inhalt lohnt sich die Website mit unbegrenzt vielen Seiten: Jede Leistung bekommt ihre eigene Seite und kann so besser gefunden werden.',
        ki: 'Sie möchten KI-Funktionen nutzen. Das Paket Website + KI-Systeme verbindet Ihre Website mit einem Chatbot, der häufige Fragen beantwortet und Anfragen vorsortiert.'
      };
      if (bedarf === 'werbung' && paket !== 'ki') texte[paket] += ' ' + tx('finder_werbung', 'Für Werbeanzeigen planen wir die Seite gezielt als Landingpage.');
      var labels = tx('finder_labels', null) || { bedarf: { neu: 'Erste eigene Website', relaunch: 'Neue Website statt alter', werbung: 'Seite für Werbung', unsicher: 'Noch unsicher' }, seiten: { eine: 'Kompakt', einige: 'Mehrere Leistungen', viele: 'Viel Inhalt' }, ki: { ja: 'KI gewünscht', spaeter: 'KI vielleicht später', nein: 'Keine KI' }, zeit: { sofort: 'Start so schnell wie möglich', monat: 'Start in den nächsten Wochen', offen: 'Zeitpunkt offen' } };
      var info = ['bedarf', 'seiten', 'ki', 'zeit'].map(function (k) { return labels[k][wert(k)]; }).filter(Boolean).join(', ');
      $('[data-ergebnis-name]', finder).textContent = daten[paket].name;
      $('[data-ergebnis-preis]', finder).textContent = daten[paket].preis;
      $('[data-ergebnis-text]', finder).textContent = texte[paket];
      var link = $('[data-ergebnis-link]', finder);
      var basis = link.getAttribute('href').split('?')[0];
      link.setAttribute('href', basis + '?paket=' + paket + '&info=' + encodeURIComponent(tx('finder_info', 'Paket-Finder') + ': ' + info));
      fragen.forEach(function (f) { f.classList.remove('ist-aktiv'); });
      weiter.hidden = true; zurueck.hidden = false;
      zaehler.textContent = tx('finder_empfehlung', 'Ihre Empfehlung');
      balkenF.style.setProperty('--f', 1);
      ergebnis.hidden = false;
      ergebnis.focus({ preventScroll: true });
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var aktiv = fragen[schritt];
      if (!aktiv) return;
      if (!$('input:checked', aktiv)) { var erstes = $('input', aktiv); if (erstes) erstes.focus(); aktiv.animate && aktiv.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(0)' }], { duration: 300 }); return; }
      if (schritt < fragen.length - 1) zeige(schritt + 1); else empfehlung();
    });
    fragen.forEach(function (f, i) {
      $$('input', f).forEach(function (inp) {
        inp.addEventListener('change', function () { setTimeout(function () { if (schritt === i) { if (i < fragen.length - 1) zeige(i + 1); else empfehlung(); } }, weniger ? 0 : 260); });
      });
    });
    zurueck.addEventListener('click', function () { if (!ergebnis.hidden) zeige(fragen.length - 1); else if (schritt > 0) zeige(schritt - 1); });
    $('[data-finder-neu]', finder).addEventListener('click', function () { form.reset(); zeige(0); var erstes = $('input', fragen[0]); if (erstes) erstes.focus(); });
    $$('input', form).forEach(function (i) { i.removeAttribute('required'); });
    zeige(0);
  });

  /* ---------- Chatbot-Demo (regelbasiert, nur im Browser, keine Datenübertragung) ---------- */
  $$('[data-chatdemo]').forEach(function (demo) {
    var verlauf = $('[data-chat-verlauf]', demo);
    var zeit = function () { var d = new Date(); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); };
    var blase = function (art, html, text) {
      var m = document.createElement('div');
      m.className = 'msg msg--' + art;
      var inhalt = document.createElement(art === 'ich' ? 'p' : 'div');
      if (text) inhalt.textContent = text; else inhalt.innerHTML = html;
      m.appendChild(inhalt);
      var t = document.createElement('time'); t.textContent = zeit(); m.appendChild(t);
      verlauf.appendChild(m);
      verlauf.scrollTop = verlauf.scrollHeight;
      return m;
    };
    var antworten = function (frageText, antwortHtml) {
      blase('ich', null, frageText);
      var tippt = document.createElement('div'); tippt.className = 'msg msg--tippt'; tippt.setAttribute('aria-label', tx('chat_tippt', 'Assistent schreibt')); tippt.innerHTML = '<i></i><i></i><i></i>';
      verlauf.appendChild(tippt); verlauf.scrollTop = verlauf.scrollHeight;
      setTimeout(function () { tippt.remove(); blase('bot', antwortHtml); }, weniger ? 50 : 950);
    };
    $$('[data-frage]', demo).forEach(function (knopf) {
      knopf.addEventListener('click', function () {
        knopf.disabled = true;
        antworten(knopf.textContent.trim(), knopf.closest('.chatdemo__paar').querySelector('dd').innerHTML);
      });
    });
    verlauf.addEventListener('click', function (e) {
      var k = e.target.closest('[data-folge]'); if (!k || k.disabled) return;
      var dd = $('dd[data-antwort="' + k.getAttribute('data-folge') + '"]', demo); if (!dd) return;
      $$('[data-folge]', k.parentNode).forEach(function (x) { x.disabled = true; });
      k.classList.add('ist-gewaehlt');
      antworten(k.textContent.trim(), dd.innerHTML);
    });
  });

  /* ---------- Bewertungen: Laufband + Lightbox (Tastatur & Wischen) ---------- */
  var alleLinks = $$('.galerie__link');
  if (alleLinks.length) {
    var bilder = [];
    alleLinks.forEach(function (a) {
      var i = parseInt(a.getAttribute('data-index'), 10);
      var img = $('img', a);
      if (!bilder[i] && img && img.alt) bilder[i] = { src: a.getAttribute('data-gross'), alt: img.alt };
    });
    bilder = bilder.filter(Boolean);
    var lb = document.createElement('div');
    lb.className = 'lightbox'; lb.hidden = true;
    lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true'); lb.setAttribute('aria-label', tx('lb_titel', 'Screenshot-Ansicht'));
    lb.innerHTML = '<button type="button" class="lightbox__vor" aria-label="' + tx('lb_vor', 'Vorheriges Bild') + '"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><img class="lightbox__bild" alt=""><button type="button" class="lightbox__nach" aria-label="' + tx('lb_nach', 'Nächstes Bild') + '"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button><button type="button" class="lightbox__zu" aria-label="' + tx('menue_zu', 'Schließen') + '"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button><p class="lightbox__zaehler" aria-live="polite"></p>';
    body.appendChild(lb);
    var bild = $('.lightbox__bild', lb), zaehlerLb = $('.lightbox__zaehler', lb);
    var aktuell = 0, zuletzt = null;
    var oeffne = function (i) {
      aktuell = (i + bilder.length) % bilder.length;
      bild.src = bilder[aktuell].src; bild.alt = bilder[aktuell].alt;
      zaehlerLb.textContent = tx('lb_bild', 'Bild') + ' ' + (aktuell + 1) + ' ' + tx('von', 'von') + ' ' + bilder.length;
      if (lb.hidden) { zuletzt = document.activeElement; lb.hidden = false; body.style.overflow = 'hidden'; $('.lightbox__zu', lb).focus(); }
    };
    var schliesse = function () { lb.hidden = true; body.style.overflow = ''; if (zuletzt) zuletzt.focus(); };
    alleLinks.forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); oeffne(parseInt(a.getAttribute('data-index'), 10)); }); });
    $('.lightbox__vor', lb).addEventListener('click', function () { oeffne(aktuell - 1); });
    $('.lightbox__nach', lb).addEventListener('click', function () { oeffne(aktuell + 1); });
    $('.lightbox__zu', lb).addEventListener('click', schliesse);
    lb.addEventListener('click', function (e) { if (e.target === lb) schliesse(); });
    document.addEventListener('keydown', function (e) {
      if (lb.hidden) return;
      if (e.key === 'Escape') schliesse();
      else if (e.key === 'ArrowLeft') oeffne(aktuell - 1);
      else if (e.key === 'ArrowRight') oeffne(aktuell + 1);
      else if (e.key === 'Tab') {
        var f = $$('button', lb), erstes = f[0], letztes = f[f.length - 1];
        if (e.shiftKey && document.activeElement === erstes) { e.preventDefault(); letztes.focus(); }
        else if (!e.shiftKey && document.activeElement === letztes) { e.preventDefault(); erstes.focus(); }
      }
    });
    var startX = null;
    lb.addEventListener('touchstart', function (e) { startX = e.touches[0].clientX; }, { passive: true });
    lb.addEventListener('touchend', function (e) {
      if (startX === null) return;
      var dx = e.changedTouches[0].clientX - startX;
      if (Math.abs(dx) > 45) oeffne(aktuell + (dx < 0 ? 1 : -1));
      startX = null;
    });
    // Laufband läuft immer weiter (kein Anhalten bei Berührung)
  }

  /* ---------- Leistungs-Auswahl (aufklappbar) ---------- */
  $$('[data-auswahl]').forEach(function (aw) {
    var zahl = $('[data-auswahl-zahl]', aw), info = $('[data-auswahl-info]', aw);
    var stand = info ? info.textContent : '';
    var aktualisiere = function () {
      var an = $$('input:checked', aw).map(function (i) { return i.closest('.wahl').querySelector('span').childNodes[0].textContent.trim(); });
      zahl.hidden = an.length === 0; zahl.textContent = an.length;
      if (info) info.textContent = an.length ? an.join(' · ') : stand;
    };
    $$('input', aw).forEach(function (i) { i.addEventListener('change', aktualisiere); });
    aw.aktualisiere = aktualisiere;
  });

  /* ---------- Formulare (Kontakt, Website-Check, Kurzanfrage) ---------- */
  var params = new URLSearchParams(window.location.search);
  var waLink = ($('.handyleiste__wa') || { href: 'https://wa.me/4917662524849' }).href;
  var telLink = ($('.handyleiste a') || { href: 'tel:+4917662524849' }).href;
  var alternativen = ' <a href="' + waLink + '" rel="noopener">WhatsApp</a> · <a href="' + telLink + '">' + tx('anrufen', 'Anrufen') + '</a>';
  var tokenGeholt = null;
  var holeToken = function (formular) {
    var feld = $('[data-token]', formular);
    if (!feld) return;
    if (!tokenGeholt) {
      tokenGeholt = fetch(formular.getAttribute('action') + '?token=1', { credentials: 'same-origin', headers: { 'Accept': 'application/json' } })
        .then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; });
    }
    tokenGeholt.then(function (d) { if (d && d.token) feld.value = d.token; });
  };
  // Formspree: lesbare Feldnamen, Betreff und gewählte Leistungen als Text
  var fuerFormspree = function (formular, roh) {
    var namen = { name: 'Name', telefon: 'Telefon', branche: 'Branche', nachricht: 'Nachricht', website_url: 'Website', quelle: 'Quelle', datenschutz: 'Datenschutz bestätigt' };
    var aus = new FormData();
    var gewaehlt = $$('input[name="leistungen[]"]', formular).filter(function (i) { return i.type === 'hidden' || i.checked; }).map(function (i) {
      if (i.type === 'hidden') return i.value === 'check' ? 'Website-Check' : i.value;
      var sp = i.closest('.wahl').querySelector('span'); return sp.childNodes[0].textContent.trim();
    });
    var seite = document.documentElement.lang === 'en' ? 'EN' : 'DE';
    var web = (roh.get('website_url') || '').toString().trim();
    var betreff = gewaehlt.indexOf('Website-Check') > -1 && web ? 'Website-Check: ' + web : 'Neue Anfrage über die Website: ' + (gewaehlt.join(', ') || 'Allgemein');
    aus.append('_subject', betreff.slice(0, 150));
    aus.append('email', (roh.get('email') || '').toString());
    aus.append('Leistungen', gewaehlt.join(', ') || 'Nicht angegeben');
    roh.forEach(function (v, k) {
      if (k === 'email' || k === 'token' || k === 'kurzform' || k === 'sprache' || k === 'leistungen[]') return;
      if (k === '_gotcha') { aus.append('_gotcha', v); return; }
      if (v === '' || v === null) return;
      aus.append(namen[k] || k, v);
    });
    aus.append('Sprache der Seite', seite);
    aus.append('Seite', location.pathname);
    return aus;
  };

  $$('[data-formular]').forEach(function (formular) {
    var formspree = formular.getAttribute('data-formspree') === 'true';
    var demo = !formspree && (formular.getAttribute('data-demo') === 'true' || body.getAttribute('data-demo') === 'true');
    var status = $('[data-status]', formular);
    var senden = $('[data-senden]', formular);
    if (!demo && !formspree) holeToken(formular);

    if (formular.hasAttribute('data-hauptformular')) {
      var aw = $('[data-auswahl]', formular);
      if (params.get('paket')) {
        var chip = $('input[name="leistungen[]"][value="' + params.get('paket').replace(/[^a-z-]/g, '') + '"]', formular);
        if (chip) { chip.checked = true; if (aw) aw.open = true; }
      }
      if (aw && aw.aktualisiere) aw.aktualisiere();
      var br = $('[name="branche"]', formular), na = $('[name="nachricht"]', formular);
      if (params.get('branche') && br) br.value = params.get('branche').slice(0, 100);
      if (params.get('info') && na) na.value = params.get('info').slice(0, 600) + '\n\n';
      if (params.get('fehler') && status) { status.className = 'formular__status ist-fehler'; status.innerHTML = tx('f_eingaben', '<strong>Bitte prüfen Sie Ihre Eingaben.</strong> Pflichtfelder fehlen oder sind ungültig. Alternativ erreichen Sie mich direkt:') + alternativen; }
    }

    var gueltig = function (f) {
      var v = (f.value || '').trim();
      if (f.type === 'checkbox') return f.checked;
      if (f.type === 'email') return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
      if (f.name === 'website_url') return (!f.required && !v) || /^(https?:\/\/)?[^\s\/$.?#]+\.[^\s]{2,}$/i.test(v);
      var min = parseInt(f.getAttribute('minlength') || (f.required ? '1' : '0'), 10);
      return v.length >= min;
    };
    var felder = $$('input[required], textarea[required], input[name="website_url"]', formular);
    var pruefe = function () {
      var ok = true, erstes = null;
      felder.forEach(function (f) {
        var gut = gueltig(f);
        var feld = f.closest('.feld'); if (feld) feld.classList.toggle('hat-fehler', !gut);
        f.setAttribute('aria-invalid', String(!gut));
        if (!gut && !erstes) erstes = f;
        ok = ok && gut;
      });
      if (erstes) erstes.focus();
      return ok;
    };
    felder.forEach(function (f) {
      f.addEventListener(f.type === 'checkbox' ? 'change' : 'input', function () { var feld = f.closest('.feld'); if (feld && feld.classList.contains('hat-fehler') && gueltig(f)) { feld.classList.remove('hat-fehler'); f.setAttribute('aria-invalid', 'false'); } });
    });
    var zeigeStatus = function (art, html) {
      status.className = 'formular__status ' + (art === 'ok' ? 'ist-ok' : 'ist-fehler');
      status.innerHTML = html;
      status.focus({ preventScroll: false });
    };
    formular.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!pruefe()) { zeigeStatus('fehler', tx('f_felder', 'Bitte prüfen Sie die markierten Felder.')); return; }
      if (demo) { zeigeStatus('fehler', tx('f_demo', '<strong>Vorschau:</strong> Die Anfrage wird hier nicht versendet. Bitte schreiben Sie mir direkt:') + alternativen); return; }
      senden.disabled = true;
      var label = $('span', senden); var alt = label.textContent; label.textContent = tx('f_sendet', 'Wird gesendet …');
      var daten = new FormData(formular);
      if (formspree) daten = fuerFormspree(formular, daten);
      fetch(formular.getAttribute('action'), { method: 'POST', body: daten, headers: { 'Accept': 'application/json' }, credentials: formspree ? 'omit' : 'same-origin' })
        .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { if (formspree) return { ok: r.ok && !(d && d.errors) }; return d; }); })
        .then(function (d) {
          if (d && d.ok) {
            formular.reset();
            $$('[data-auswahl]', formular).forEach(function (x) { if (x.aktualisiere) x.aktualisiere(); });
            zaehle('Anfrage', { formular: (($('[name="quelle"]', formular) || {}).value || 'Formular') });
            zeigeStatus('ok', tx('f_ok', '<strong>Danke, Ihre Anfrage ist angekommen.</strong> Ich melde mich so schnell wie möglich persönlich – Ihren kostenlosen Entwurf bekommen Sie in 1–2 Tagen.'));
            try { localStorage.setItem('cw-kurz', 'gesendet'); } catch (x) {}
          } else {
            zeigeStatus('fehler', tx('f_fehler', '<strong>Das hat leider nicht geklappt.</strong> Bitte schreiben Sie mir direkt:') + alternativen);
          }
        })
        .catch(function () { zeigeStatus('fehler', tx('f_fehler', '<strong>Das hat leider nicht geklappt.</strong> Bitte schreiben Sie mir direkt:') + alternativen); })
        .then(function () { senden.disabled = false; label.textContent = alt; });
    });
  });

  /* ---------- Klicks auf WhatsApp, Telefon und E-Mail zählen (Umami, falls geladen) ---------- */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]'); if (!a) return;
    var h = a.getAttribute('href') || '';
    if (/^https:\/\/wa\.me\//.test(h)) zaehle('WhatsApp-Klick');
    else if (/^tel:/.test(h)) zaehle('Anruf-Klick');
    else if (/^mailto:/.test(h)) zaehle('E-Mail-Klick');
  });

  /* ---------- Anrufe pausiert: Klick auf Telefon-Links zeigt Hinweis auf WhatsApp ---------- */
  var anrufHinweis = $('[data-anruf-hinweis]');
  if (anrufHinweis && body.getAttribute('data-anruf-pause') === 'true') {
    var anrufZurueck = null;
    var anrufZu = function () { anrufHinweis.hidden = true; if (anrufZurueck) anrufZurueck.focus(); };
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href^="tel:"]'); if (!a) return;
      e.preventDefault(); anrufZurueck = a; anrufHinweis.hidden = false;
      var w = $('a[href^="https://wa.me/"]', anrufHinweis); if (w) w.focus();
    });
    $$('[data-anruf-zu]', anrufHinweis).forEach(function (b) { b.addEventListener('click', anrufZu); });
    anrufHinweis.addEventListener('click', function (e) { if (e.target === anrufHinweis) anrufZu(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !anrufHinweis.hidden) anrufZu(); });
  }

  /* ---------- Kurzanfrage-Fenster ----------
     Erscheint nur bei jedem 5. Seitenaufruf, frühestens nach 12 Sekunden und erst,
     wenn ein Stück der Seite gelesen (gescrollt) wurde. Nach dem Absenden nie wieder. */
  var KURZ_JEDES = 5, KURZ_SEKUNDEN = 12, KURZ_SCROLL = 0.25;
  var kurz = $('[data-kurzanfrage]');
  if (kurz) {
    var darf = !/\/(kontakt|impressum|datenschutz|agb|widerruf|contact|legal-notice|privacy|statistik-test|nicht-zaehlen)\//.test(location.pathname);
    var aufrufe = 0;
    try {
      aufrufe = (parseInt(localStorage.getItem('cw-aufrufe') || '0', 10) || 0) + 1;
      localStorage.setItem('cw-aufrufe', String(aufrufe));
      if (localStorage.getItem('cw-kurz') === 'gesendet') darf = false;
    } catch (e) { aufrufe = 0; }
    if (aufrufe % KURZ_JEDES !== 0) darf = false;
    // Zum Testen: Adresse mit ?kurz=1 öffnen → Fenster erscheint nach 2 Sekunden, ohne die Regeln oben
    var testModus = /[?&]kurz=1(&|$)/.test(location.search);
    if (testModus) darf = true;
    var vorher = null, wiederholung = null;
    var zeigeKurz = function () {
      if (!darf || !kurz.hidden) return;
      var banner = $('[data-consent-banner]');
      var blockiert = (banner && !banner.hidden) || ($('.lightbox') && !$('.lightbox').hidden) || ($('[data-anruf-hinweis]') && !$('[data-anruf-hinweis]').hidden);
      if (blockiert) {
        // Cookie-Hinweis oder Bildansicht ist offen: später erneut versuchen statt das Fenster ganz zu verlieren
        if (!wiederholung) wiederholung = setInterval(function () { var b = $('[data-consent-banner]'); if (!(b && !b.hidden) && !($('.lightbox') && !$('.lightbox').hidden)) { clearInterval(wiederholung); wiederholung = null; setTimeout(zeigeKurz, 1500); } }, 1000);
        return;
      }
      darf = false;
      vorher = document.activeElement;
      kurz.hidden = false; body.style.overflow = 'hidden';
      setTimeout(function () { var n = $('input[name="name"]', kurz); if (n) n.focus(); }, 50);
    };
    var schliesseKurz = function () { kurz.hidden = true; body.style.overflow = ''; if (vorher) vorher.focus(); };
    $$('[data-kurz-zu]', kurz).forEach(function (b) { b.addEventListener('click', schliesseKurz); });
    kurz.addEventListener('click', function (e) { if (e.target === kurz) schliesseKurz(); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !kurz.hidden) schliesseKurz(); });
    if (testModus) setTimeout(zeigeKurz, 2000);
    else if (darf) {
      var zeitUm = false, gelesen = false;
      var pruefeKurz = function () { if (zeitUm && gelesen) zeigeKurz(); };
      setTimeout(function () { zeitUm = true; pruefeKurz(); }, KURZ_SEKUNDEN * 1000);
      var beimScrollen = function () {
        var hoehe = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        if (window.scrollY / hoehe >= KURZ_SCROLL || window.scrollY > window.innerHeight * 1.2) { gelesen = true; window.removeEventListener('scroll', beimScrollen); pruefeKurz(); }
      };
      window.addEventListener('scroll', beimScrollen, { passive: true });
    }
    window.cwKurzanfrage = zeigeKurz;
  }

  /* ---------- Besucherstatistik: jedes Gerät einmalig als „Neues Gerät“ zählen (nur mit Statistik-Einwilligung) ---------- */
  var geraetZaehlen = function () {
    try {
      var c = JSON.parse(localStorage.getItem('cw-consent') || 'null');
      if (!c || !c.statistik) { localStorage.removeItem('cw-geraet-gezaehlt'); return; }
      if (localStorage.getItem('umami.disabled') || localStorage.getItem('cw-geraet-gezaehlt')) return;
      if (!(window.umami && typeof window.umami.track === 'function')) return;
      window.umami.track('Neues Gerät');
      localStorage.setItem('cw-geraet-gezaehlt', new Date().toISOString().slice(0, 10));
    } catch (e) { /* ohne Speicher keine Zählung */ }
  };
  window.addEventListener('load', function () { setTimeout(geraetZaehlen, 1500); setTimeout(geraetZaehlen, 6000); });
  document.addEventListener('cw:consent', function () { setTimeout(geraetZaehlen, 300); });

  /* ---------- Eigene Besuche nicht zählen (/nicht-zaehlen/) ---------- */
  var nz = $('[data-nicht-zaehlen]');
  if (nz) {
    var nzStatus = $('[data-nz-status]', nz);
    var nzZeige = function () {
      var aus = false; try { aus = !!localStorage.getItem('umami.disabled'); } catch (e) { nzStatus.textContent = '❌ Dieser Browser erlaubt keine Speicherung (privater Modus?). Bitte im normalen Browserfenster öffnen.'; return; }
      nzStatus.innerHTML = aus ? '✅ <strong>Dieses Gerät wird nicht gezählt.</strong> Ihre Besuche erscheinen nicht mehr in der Statistik.' : '⚠️ <strong>Dieses Gerät wird gerade mitgezählt.</strong>';
    };
    nz.addEventListener('click', function (e) {
      var k = e.target.closest('[data-nz]'); if (!k) return;
      try { if (k.getAttribute('data-nz') === 'aus') localStorage.setItem('umami.disabled', '1'); else localStorage.removeItem('umami.disabled'); } catch (x) {}
      nzZeige();
    });
    nzZeige();
  }

  /* ---------- Prüfseite für die Besucherstatistik (/statistik-test/) ---------- */
  var stTest = $('[data-statistik-test]');
  if (stTest) {
    var stZeilen = [];
    var stZeige = function () { stTest.innerHTML = stZeilen.map(function (z) { return '<li><strong>' + (z[0] ? '✅' : '❌') + '</strong> ' + z[1] + '</li>'; }).join(''); };
    var stCsp = [];
    document.addEventListener('securitypolicyviolation', function (e) { stCsp.push(e.violatedDirective + ' → ' + e.blockedURI); });
    var stSkript = document.querySelector('script[data-website-id]');
    stZeilen.push([!!stSkript, stSkript ? 'Statistik-Code ist auf der Seite eingebaut.' : 'Statistik-Code fehlt auf der Seite (alte Dateien auf dem Server?).']);
    stZeige();
    setTimeout(function () {
      stZeilen.push([!!(window.umami && window.umami.track), (window.umami && window.umami.track) ? 'Statistik-Skript wurde geladen.' : 'Statistik-Skript wurde NICHT geladen – meist blockiert durch Werbeblocker, privates DNS (z. B. AdGuard) oder die Sicherheitseinstellungen (.htaccess).']);
      var stLs = false; try { stLs = !!localStorage.getItem('umami.disabled'); } catch (e) {}
      if (stLs) stZeilen.push([false, 'In diesem Browser ist die Statistik abgeschaltet (umami.disabled).']);
      stZeige();
      if (!stSkript) return;
      var stZiel = (stSkript.getAttribute('data-host-url') || stSkript.src.split('/').slice(0, -1).join('/')).replace(/\/$/, '') + '/api/send';
      fetch(stZiel, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ type: 'event', payload: { website: stSkript.getAttribute('data-website-id'), hostname: location.hostname, url: location.pathname, title: document.title, language: navigator.language, screen: screen.width + 'x' + screen.height, name: 'Statistik-Test' } }) })
        .then(function (r) { return r.text().then(function (t) { stZeilen.push([r.ok, 'Verbindung zu Umami: Antwort ' + r.status + (t ? ' (' + t.slice(0, 80).replace(/</g, '&lt;') + ')' : '') + (r.ok ? ' – Daten kommen an. In Umami unter „Events“ steht jetzt „Statistik-Test“.' : '')]); }); })
        .catch(function (e) { stZeilen.push([false, 'Verbindung zu Umami blockiert: ' + String(e && e.message || e).replace(/</g, '&lt;') + ' (Werbeblocker, privates DNS oder Sicherheitseinstellungen).']); })
        .then(function () { if (stCsp.length) stZeilen.push([false, 'Von den Sicherheitseinstellungen blockiert: ' + stCsp.join(', ').replace(/</g, '&lt;')]); stZeilen.push([true, 'Gerät: ' + navigator.userAgent.replace(/</g, '&lt;')]); stZeige(); });
    }, 6000);
  }

  /* ---------- Hell/Dunkel-Umschalter ---------- */
  var themaKnopf = $('[data-thema-knopf]');
  if (themaKnopf) {
    var setzeThema = function (hell) {
      if (hell) doc.setAttribute('data-theme', 'hell'); else doc.removeAttribute('data-theme');
      themaKnopf.setAttribute('aria-label', hell ? tx('thema_dunkel', 'Dunkle Ansicht einschalten') : tx('thema_hell', 'Helle Ansicht einschalten'));
      themaKnopf.setAttribute('aria-pressed', String(hell));
      try { localStorage.setItem('cw-thema', hell ? 'hell' : 'dunkel'); } catch (e) {}
    };
    themaKnopf.setAttribute('aria-pressed', String(doc.getAttribute('data-theme') === 'hell'));
    themaKnopf.addEventListener('click', function () { setzeThema(doc.getAttribute('data-theme') !== 'hell'); });
  }

  /* ---------- Mauszeiger-Leuchten (nur Desktop) ---------- */
  if (feinerZeiger && !weniger) {
    var licht = document.createElement('div');
    licht.className = 'maus-licht'; licht.setAttribute('aria-hidden', 'true');
    body.appendChild(licht);
    var lx = 0, ly = 0, lr = false;
    window.addEventListener('pointermove', function (e) {
      lx = e.clientX; ly = e.clientY;
      if (!lr) { lr = true; requestAnimationFrame(function () { licht.style.transform = 'translate3d(' + (lx - 300) + 'px,' + (ly - 300) + 'px,0)'; licht.classList.add('ist-an'); lr = false; }); }
    }, { passive: true });
    document.addEventListener('mouseleave', function () { licht.classList.remove('ist-an'); });
  }

  /* ---------- Überschriften bauen sich Buchstabe für Buchstabe auf ---------- */
  if ('IntersectionObserver' in window && !weniger) {
    var tippenH = $$('.abschnitt-kopf h2, .cta-ende h2, .start-anfrage h2, .prose > h2');
    tippenH.forEach(function (h) {
      if (h.getAttribute('data-zeichen')) return;
      h.setAttribute('data-zeichen', '1');
      h.setAttribute('aria-label', h.textContent.replace(/\s+/g, ' ').trim());
      var n = 0;
      (function zerlege(knoten) {
        Array.prototype.slice.call(knoten.childNodes).forEach(function (k) {
          if (k.nodeType === 3) {
            var frag = document.createDocumentFragment();
            k.textContent.split(/(\s+)/).forEach(function (wort) {
              if (!wort) return;
              if (/^\s+$/.test(wort)) { frag.appendChild(document.createTextNode(' ')); return; }
              var w = document.createElement('span'); w.className = 'z-wort'; w.setAttribute('aria-hidden', 'true');
              Array.prototype.forEach.call(wort, function (c) { var z = document.createElement('span'); z.className = 'z'; z.style.setProperty('--z', n++); z.textContent = c; w.appendChild(z); });
              frag.appendChild(w);
            });
            k.parentNode.replaceChild(frag, k);
          } else if (k.nodeType === 1 && k.classList.contains('verlauf-text')) {
            k.classList.add('z-block'); k.style.setProperty('--z', n); n += 6; k.setAttribute('aria-hidden', 'true');
          } else if (k.nodeType === 1) { zerlege(k); }
        });
      })(h);
      h.style.setProperty('--zn', n);
    });
    var hio = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('z-da'); e.target.classList.remove('z-warten'); hio.unobserve(e.target); } }); }, { threshold: 0.3 });
    tippenH.forEach(function (h) {
      var r = h.getBoundingClientRect();
      if (r.top < window.innerHeight && r.bottom > 0) h.classList.add('z-da'); else { h.classList.add('z-warten'); hio.observe(h); }
    });
  }

  /* ---------- 3D-Handy im Hero: dreht sich beim Scrollen, wechselt Beispielseiten ---------- */
  var handy = $('[data-handy3d]');
  if (handy && !weniger) {
    var screens = $$('[data-screen]', handy);
    var basis = 0, ziel = 0, angezeigt = -1, laeuft = false, letzteAktivitaet = Date.now();
    var zeichne = function () {
      basis += (ziel - basis) * 0.08;
      var winkel = basis + Math.min(window.scrollY, 1400) * 0.45;
      var idx = Math.floor((winkel + 90) / 180);
      var sichtbar = ((winkel + 90) % 180 + 180) % 180 - 90;
      handy.style.setProperty('--dreh', sichtbar.toFixed(2) + 'deg');
      var s = ((idx % screens.length) + screens.length) % screens.length;
      if (s !== angezeigt) { screens.forEach(function (x, i) { x.classList.toggle('ist-aktiv', i === s); }); angezeigt = s; }
      if (Math.abs(ziel - basis) > 0.2) requestAnimationFrame(zeichne); else laeuft = false;
    };
    var starte = function () { if (!laeuft) { laeuft = true; requestAnimationFrame(zeichne); } };
    window.addEventListener('scroll', function () { letzteAktivitaet = Date.now(); starte(); }, { passive: true });
    setInterval(function () {
      if (document.hidden || window.scrollY > window.innerHeight * 1.2) return;
      if (Date.now() - letzteAktivitaet > 2500) { ziel += 180; starte(); }
    }, 4200);
    starte();
  }

  /* ---------- Seitenübergang mit Logo ---------- */
  if (!weniger) {
    var wechsel = document.createElement('div');
    wechsel.className = 'wechsel'; wechsel.setAttribute('aria-hidden', 'true');
    var logoQuelle = $('.logo__zeichen');
    wechsel.innerHTML = '<span class="wechsel__ring"></span>' + (logoQuelle ? '<img src="' + logoQuelle.getAttribute('src') + '" alt="" width="72" height="72">' : '');
    body.appendChild(wechsel);
    document.addEventListener('click', function (e) {
      var a = e.target.closest('a[href]');
      if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (a.target && a.target !== '_self' || a.hasAttribute('download') || a.closest('.galerie__link')) return;
      var url = new URL(a.href, location.href);
      if (url.origin !== location.origin || !/^https?:$/.test(url.protocol)) return;
      if (url.pathname === location.pathname && url.search === location.search) return;
      if (/\.(jpg|png|webp|pdf|zip)$/i.test(url.pathname)) return;
      e.preventDefault();
      wechsel.classList.add('ist-aktiv');
      setTimeout(function () { location.href = url.href; }, 280);
    });
    window.addEventListener('pageshow', function () { wechsel.classList.remove('ist-aktiv'); });
  }

  /* ---------- Sprache: Englisch nur nach eigener Wahl ----------
     Wer von außen (Google, Link, Lesezeichen) mit deutschem Browser auf einer englischen Seite landet, kommt auf die deutsche Seite.
     Englisch bleibt, wenn man es selbst über den DE|EN-Schalter gewählt hat (gilt für den aktuellen Besuch). */
  $$('.sprache a[hreflang]').forEach(function (a) {
    a.addEventListener('click', function () { try { sessionStorage.setItem('cw-sprache-wahl', a.getAttribute('hreflang')); } catch (e) {} });
  });
  if (doc.classList.contains('cw-umleitung')) {
    var deLink = document.querySelector('.kopf .sprache a[hreflang="de"]');
    if (deLink) location.replace(deLink.href); else doc.classList.remove('cw-umleitung');
  }

  /* ---------- Consent-Modul (nur aktiv, wenn CONSENT_AKTIV=true) ---------- */
  if (body.getAttribute('data-consent') === 'true') {
    var banner = $('[data-consent-banner]');
    var version = body.getAttribute('data-consent-version') || '1';
    var lies = function () { try { var x = JSON.parse(localStorage.getItem('cw-consent') || 'null'); return x && x.version === version ? x : null; } catch (e) { return null; } };
    var schreibe = function (wahl) {
      var d = { version: version, datum: new Date().toISOString(), statistik: !!wahl.statistik, medien: !!wahl.medien };
      try { localStorage.setItem('cw-consent', JSON.stringify(d)); } catch (e) { /* ohne Speicher: Banner erscheint wieder */ }
      banner.hidden = true;
      document.dispatchEvent(new CustomEvent('cw:consent', { detail: d }));
    };
    if (banner) {
      var optionen = $('[data-consent-optionen]', banner);
      if (!lies()) banner.hidden = false;
      banner.addEventListener('click', function (e) {
        var k = e.target.closest('[data-consent]'); if (!k) return;
        var art = k.getAttribute('data-consent');
        if (art === 'alle') schreibe({ statistik: true, medien: true });
        else if (art === 'notwendig') schreibe({});
        else if (art === 'einstellungen') { optionen.hidden = false; $('[data-consent="speichern"]', banner).hidden = false; k.hidden = true; }
        else if (art === 'speichern') schreibe({ statistik: optionen.elements.statistik.checked, medien: optionen.elements.medien.checked });
      });
      $$('[data-consent-oeffnen]').forEach(function (b) { b.addEventListener('click', function () { var d = lies() || {}; optionen.elements.statistik.checked = !!d.statistik; optionen.elements.medien.checked = !!d.medien; banner.hidden = false; }); });
    }
  }
})();
