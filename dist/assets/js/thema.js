/* Hell/Dunkel: gespeicherte Wahl vor dem ersten Zeichnen anwenden (kein Aufblitzen). Nur lokale Speicherung im Browser. */
try { if (localStorage.getItem('cw-thema') === 'hell') document.documentElement.setAttribute('data-theme', 'hell'); } catch (e) {}
