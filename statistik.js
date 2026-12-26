/* 1. Zähler ohne Cookies und ohne Kennung: Tagessummen, läuft bei allen Besuchern.
   2. Microsoft Clarity (Heatmap, Aufzeichnung), lädt erst nach Einwilligung.
   Einbau: <script src="statistik.js" data-seite="ladenkino" data-domain="mein-ladenkino.de" data-clarity="PROJEKT-ID" defer></script>
   Widerruf: beliebiges Element mit data-statistik-einstellungen.
   Ohne Projekt-ID passiert nichts, auch kein Banner. */
(function () {
  var ich = document.currentScript, ID = (ich.dataset.clarity || '').trim();
  var SCHLUESSEL = 'statistik-einwilligung', GILT_TAGE = 180;
  var knoepfe = document.querySelectorAll('[data-statistik-einstellungen]');

  function zaehlen(ereignis) {
    if (navigator.webdriver || location.hostname.replace(/^www\./, '') !== ich.dataset.domain) return;
    fetch('https://ymdbgqwxoiwxbrmpnnvg.supabase.co/rest/v1/rpc/zaehle_seite', {
      method: 'POST', keepalive: true, credentials: 'omit', referrerPolicy: 'no-referrer',
      headers: { 'Content-Type': 'application/json', apikey: 'sb_publishable_AtT0Etq91vOeB78s4nETLA_W9Yag2p7' },
      body: JSON.stringify({ p_seite: ich.dataset.seite, p_ereignis: ereignis })
    }).catch(function () {});
  }
  zaehlen('aufruf');
  if (document.referrer.indexOf(location.origin + '/') !== 0) zaehlen('besuch');
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]'); if (!a) return;
    var h = a.getAttribute('href');
    if (/^tel:/.test(h)) zaehlen('klick_anruf');
    else if (/wa\.me/.test(h)) zaehlen('klick_whatsapp');
    else if (h === '#termin') zaehlen('klick_termin');
  });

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
      '.st-kasten{position:fixed;left:16px;bottom:16px;z-index:60;box-sizing:border-box;width:min(380px,calc(100vw - 32px));padding:18px;border-radius:18px;background:var(--st-flaeche,#fff);color:var(--st-text,#1d1d1f);box-shadow:0 18px 50px -14px rgba(0,0,0,.5);font:inherit;font-size:14px;line-height:1.5;opacity:0;transform:translateY(20px);transition:opacity .25s ease,transform .25s ease;will-change:opacity,transform}' +
      '.st-kasten.st-da{opacity:1;transform:none;transition:opacity .5s ease,transform .7s cubic-bezier(.16,1,.3,1)}' +
      '.st-kasten p{margin:0 0 14px;color:inherit}.st-kasten a{color:inherit}' +
      '.st-wahl{display:flex;gap:10px}.st-wahl button{flex:1;min-height:46px;border:0;border-radius:999px;background:transparent;box-shadow:inset 0 0 0 1.5px currentColor;color:inherit;font:inherit;font-size:15px;font-weight:600;cursor:pointer}' +
      '.st-wahl button[data-wahl=ja]{background:var(--st-knopf,#1d1d1f);color:var(--st-knopftext,#fff);box-shadow:none}' +
      '.st-wahl button:focus-visible{outline:3px solid currentColor;outline-offset:2px}' +
      '@media (prefers-reduced-motion:reduce){.st-kasten,.st-kasten.st-da{transform:none;transition:none}}';
    document.head.appendChild(stil);
    kasten = document.createElement('div');
    kasten.className = 'st-kasten';
    kasten.setAttribute('role', 'region');
    kasten.setAttribute('aria-label', 'Einwilligung Besucherstatistik');
    kasten.innerHTML = '<p>Dürfen wir mit Microsoft Clarity aufzeichnen, wie Sie die Seite nutzen (Klicks, Scrollen)? Das setzt Cookies und ist jederzeit widerrufbar. <a></a></p>' +
      '<div class="st-wahl"><button type="button" data-wahl="nein">Ablehnen</button><button type="button" data-wahl="ja">Erlauben</button></div>';
    var link = kasten.querySelector('a');
    link.textContent = 'Datenschutz'; link.href = ich.dataset.datenschutz || 'datenschutz.html';
    kasten.addEventListener('click', function (e) {
      var wahl = e.target.dataset.wahl; if (!wahl) return;
      merken(wahl); zaehlen(wahl === 'ja' ? 'statistik_erlaubt' : 'statistik_abgelehnt');
      var weg = kasten; kasten = null; weg.inert = true; weg.classList.remove('st-da');
      setTimeout(function () { weg.remove(); }, 280);
      wahl === 'ja' ? starten() : stoppen();
    });
    document.body.appendChild(kasten);
    kasten.getBoundingClientRect(); kasten.classList.add('st-da');
    if (fokus) kasten.querySelector('button').focus();
  }

  knoepfe.forEach(function (k) { k.hidden = false; k.addEventListener('click', function () { fragen(true); }); });
  var wahl = lesen();
  if (wahl === 'ja') starten(); else if (!wahl) setTimeout(function () { fragen(false); }, 1200);
})();
