/* Besucherstatistik mit Microsoft Clarity, lädt erst nach Einwilligung.
   Einbau: <script src="statistik.js" data-clarity="PROJEKT-ID" defer></script>
   Widerruf: beliebiges Element mit data-statistik-einstellungen.
   Ohne Projekt-ID passiert nichts, auch kein Banner. */
(function () {
  var ich = document.currentScript, ID = (ich.dataset.clarity || '').trim();
  var SCHLUESSEL = 'statistik-einwilligung', GILT_TAGE = 180;
  var knoepfe = document.querySelectorAll('[data-statistik-einstellungen]');
  if (!/^[a-z0-9]+$/i.test(ID)) return;

  function lesen() {
    try {
      var w = JSON.parse(localStorage.getItem(SCHLUESSEL));
      return w && Date.now() - w.zeit < GILT_TAGE * 864e5 ? w.wahl : null;
    } catch (e) { return null; }
  }
  function merken(wahl) {
    try { localStorage.setItem(SCHLUESSEL, JSON.stringify({ wahl: wahl, zeit: Date.now() })); } catch (e) {}
  }
  // Links mit persönlichen Schlüsseln (Terminabsage, Anmeldung) nie an Clarity geben
  function privat() { return /[?&#](absagen|t|token|code|access_token|refresh_token)=/.test(location.search + location.hash); }

  function starten() {
    if (window.clarity || privat()) return;
    window.clarity = function () { (window.clarity.q = window.clarity.q || []).push(arguments); };
    window.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'granted' });
    var s = document.createElement('script');
    s.async = true; s.src = 'https://www.clarity.ms/tag/' + ID;
    document.head.appendChild(s);
  }
  function stoppen() {
    if (!window.clarity) return;
    window.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'denied' });
    window.clarity('consent', false);
    setTimeout(function () { location.reload(); }, 300);
  }

  var kasten;
  function fragen(fokus) {
    if (kasten) return;
    var stil = document.createElement('style');
    stil.textContent =
      '.st-kasten{position:fixed;left:16px;bottom:16px;z-index:60;box-sizing:border-box;width:min(400px,calc(100vw - 32px));padding:20px;border-radius:16px;background:var(--st-flaeche,#fff);color:var(--st-text,#1d1d1f);box-shadow:0 16px 50px -12px rgba(0,0,0,.5);font:inherit;font-size:15px;line-height:1.5}' +
      '.st-kasten p{margin:0 0 14px;color:inherit}.st-kasten a{color:inherit}' +
      '.st-wahl{display:flex;gap:10px}.st-wahl button{flex:1;min-height:46px;border:0;border-radius:999px;background:var(--st-knopf,#1d1d1f);color:var(--st-knopftext,#fff);font:inherit;font-weight:600;cursor:pointer}' +
      '.st-wahl button:focus-visible{outline:3px solid currentColor;outline-offset:2px}';
    document.head.appendChild(stil);
    kasten = document.createElement('div');
    kasten.className = 'st-kasten';
    kasten.setAttribute('role', 'region');
    kasten.setAttribute('aria-label', 'Einwilligung Besucherstatistik');
    kasten.innerHTML = '<p>Dürfen wir mit Microsoft Clarity aufzeichnen, wie Sie diese Seite nutzen (Klicks, Scrollen, Mausbewegung)? Dabei werden Cookies gesetzt. Das ist freiwillig und jederzeit widerrufbar. <a></a></p>' +
      '<div class="st-wahl"><button type="button" data-wahl="nein">Ablehnen</button><button type="button" data-wahl="ja">Erlauben</button></div>';
    var link = kasten.querySelector('a');
    link.textContent = 'Datenschutz'; link.href = ich.dataset.datenschutz || 'datenschutz.html';
    kasten.addEventListener('click', function (e) {
      var wahl = e.target.dataset.wahl; if (!wahl) return;
      merken(wahl); kasten.remove(); kasten = null;
      wahl === 'ja' ? starten() : stoppen();
    });
    document.body.appendChild(kasten);
    if (fokus) kasten.querySelector('button').focus();
  }

  knoepfe.forEach(function (k) { k.hidden = false; k.addEventListener('click', function () { fragen(true); }); });
  var wahl = lesen();
  if (wahl === 'ja') starten(); else if (!wahl) fragen(false);
})();
