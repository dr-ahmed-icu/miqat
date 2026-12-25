/* ميقات — boot: theme, routing, ticking, service worker. */
(function () {
  'use strict';
  var A = window.App;


  /* a sky full of stars at night */
  (function () {
    var svg = document.getElementById('stars');
    if (!svg) return;
    var w = window.innerWidth, h = window.innerHeight, out = '', seed = 20261225;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    for (var i = 0; i < 90; i++) {
      var x = rnd() * w, y = rnd() * h * 0.8, r = 0.4 + rnd() * 1.1, o = 0.25 + rnd() * 0.75;
      out += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + r.toFixed(2) + '" opacity="' + o.toFixed(2) + '"/>';
    }
    svg.setAttribute('width', w); svg.setAttribute('height', h); svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h);
    svg.innerHTML = out;
  })();

  /* theme first, before anything paints */
  try { A.themeNow(); } catch (e) { }

  function routeFromHash() {
    var h = (location.hash || '').replace('#', '').trim();
    var known = ['home', 'times', 'qibla', 'quran', 'calendar', 'settings'];
    A.show(known.indexOf(h) >= 0 ? h : 'home');
  }

  document.querySelectorAll('.tab').forEach(function (b) {
    b.addEventListener('click', function () { A.go(b.dataset.go); });
  });
  document.getElementById('btn-settings').addEventListener('click', function () { A.go('settings'); });
  document.getElementById('btn-locate').addEventListener('click', function () {
    if (!navigator.geolocation) { A.toast('الجهاز مش بيدعم تحديد الموقع'); return; }
    var btn = this;
    btn.classList.add('spin');
    navigator.geolocation.getCurrentPosition(function (pos) {
      btn.classList.remove('spin');
      var tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Africa/Cairo';
      A.state.city = { name: 'موقعي الحالي', lat: pos.coords.latitude, lng: pos.coords.longitude, tz: tz };
      A.state.gps = true; A.save(); A.themeNow(); A.scheduleNotifications(); A.reload();
      A.toast('المواقيت اتحسبت على موقعك');
    }, function () {
      btn.classList.remove('spin');
      A.toast('مقدرتش أجيب الموقع — افتح الإعدادات واختار مدينتك');
    }, { timeout: 12000, maximumAge: 600000 });
  });

  document.getElementById('sheet-wrap').addEventListener('click', function (e) {
    if (e.target.hasAttribute('data-close-sheet')) A.closeSheet();
  });

  window.addEventListener('hashchange', routeFromHash);
  window.addEventListener('popstate', routeFromHash);

  /* one-second tick for countdowns */
  setInterval(function () {
    if (A.views._tick) { try { A.views._tick(); } catch (e) { } }
  }, 1000);

  /* the sky changes: refresh palette every minute, reschedule notifications */
  setInterval(function () {
    A.themeNow();
    A.scheduleNotifications();
  }, 60000);

  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') {
      A.themeNow();
      A.scheduleNotifications();
      if (A.current() === 'home') A.reload();
    }
  });

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    window.__installPrompt = e;
  });

  routeFromHash();
  A.scheduleNotifications();

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', function () {
      /* versioned so a stale CDN copy of sw.js can't pin an old cache */
      navigator.serviceWorker.register('sw.js?v=' + (window.MIQAT_VERSION || '1')).catch(function () { });
    });
  }
})();
