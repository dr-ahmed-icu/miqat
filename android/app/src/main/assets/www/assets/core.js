/* ميقات — core: state, time zones, prayer days, hijri, ui, routing. */
(function () {
  'use strict';
  var KEY = 'miqat.v1';

  var CITIES = [
    { name: 'المحلة الكبرى', lat: 30.9706, lng: 31.1669, tz: 'Africa/Cairo' },
    { name: 'القاهرة', lat: 30.0444, lng: 31.2357, tz: 'Africa/Cairo' },
    { name: 'الإسكندرية', lat: 31.2001, lng: 29.9187, tz: 'Africa/Cairo' },
    { name: 'طنطا', lat: 30.7885, lng: 31.0019, tz: 'Africa/Cairo' },
    { name: 'المنصورة', lat: 31.0409, lng: 31.3785, tz: 'Africa/Cairo' },
    { name: 'دمياط', lat: 31.4165, lng: 31.8133, tz: 'Africa/Cairo' },
    { name: 'كفر الشيخ', lat: 31.1107, lng: 30.9388, tz: 'Africa/Cairo' },
    { name: 'الزقازيق', lat: 30.5877, lng: 31.5020, tz: 'Africa/Cairo' },
    { name: 'بنها', lat: 30.4667, lng: 31.1833, tz: 'Africa/Cairo' },
    { name: 'شبين الكوم', lat: 30.5586, lng: 31.0090, tz: 'Africa/Cairo' },
    { name: 'دمنهور', lat: 31.0341, lng: 30.4682, tz: 'Africa/Cairo' },
    { name: 'الجيزة', lat: 30.0131, lng: 31.2089, tz: 'Africa/Cairo' },
    { name: 'الفيوم', lat: 29.3084, lng: 30.8428, tz: 'Africa/Cairo' },
    { name: 'بني سويف', lat: 29.0661, lng: 31.0994, tz: 'Africa/Cairo' },
    { name: 'المنيا', lat: 28.1099, lng: 30.7503, tz: 'Africa/Cairo' },
    { name: 'أسيوط', lat: 27.1809, lng: 31.1837, tz: 'Africa/Cairo' },
    { name: 'سوهاج', lat: 26.5591, lng: 31.6957, tz: 'Africa/Cairo' },
    { name: 'قنا', lat: 26.1551, lng: 32.7160, tz: 'Africa/Cairo' },
    { name: 'الأقصر', lat: 25.6872, lng: 32.6396, tz: 'Africa/Cairo' },
    { name: 'أسوان', lat: 24.0889, lng: 32.8998, tz: 'Africa/Cairo' },
    { name: 'الغردقة', lat: 27.2579, lng: 33.8116, tz: 'Africa/Cairo' },
    { name: 'شرم الشيخ', lat: 27.9158, lng: 34.3299, tz: 'Africa/Cairo' },
    { name: 'مرسى مطروح', lat: 31.3543, lng: 27.2373, tz: 'Africa/Cairo' },
    { name: 'العريش', lat: 31.1316, lng: 33.7984, tz: 'Africa/Cairo' },
    { name: 'مكة المكرمة', lat: 21.4225, lng: 39.8262, tz: 'Asia/Riyadh' },
    { name: 'المدينة المنورة', lat: 24.4672, lng: 39.6111, tz: 'Asia/Riyadh' },
    { name: 'الرياض', lat: 24.7136, lng: 46.6753, tz: 'Asia/Riyadh' },
    { name: 'جدة', lat: 21.4858, lng: 39.1925, tz: 'Asia/Riyadh' },
    { name: 'دبي', lat: 25.2048, lng: 55.2708, tz: 'Asia/Dubai' },
    { name: 'أبوظبي', lat: 24.4539, lng: 54.3773, tz: 'Asia/Dubai' },
    { name: 'الدوحة', lat: 25.2854, lng: 51.5310, tz: 'Asia/Qatar' },
    { name: 'الكويت', lat: 29.3759, lng: 47.9774, tz: 'Asia/Kuwait' },
    { name: 'المنامة', lat: 26.2285, lng: 50.5860, tz: 'Asia/Bahrain' },
    { name: 'عمّان', lat: 31.9539, lng: 35.9106, tz: 'Asia/Amman' },
    { name: 'القدس', lat: 31.7683, lng: 35.2137, tz: 'Asia/Jerusalem' },
    { name: 'بيروت', lat: 33.8938, lng: 35.5018, tz: 'Asia/Beirut' },
    { name: 'بغداد', lat: 33.3152, lng: 44.3661, tz: 'Asia/Baghdad' },
    { name: 'إستانبول', lat: 41.0082, lng: 28.9784, tz: 'Europe/Istanbul' },
    { name: 'لندن', lat: 51.5072, lng: -0.1276, tz: 'Europe/London' },
    { name: 'برلين', lat: 52.5200, lng: 13.4050, tz: 'Europe/Berlin' },
    { name: 'باريس', lat: 48.8566, lng: 2.3522, tz: 'Europe/Paris' },
    { name: 'نيويورك', lat: 40.7128, lng: -74.0060, tz: 'America/New_York' },
    { name: 'تورونتو', lat: 43.6532, lng: -79.3832, tz: 'America/Toronto' }
  ];

  var PRAYERS = [
    { key: 'fajr', name: 'الفجر', icon: 'dawn' },
    { key: 'sunrise', name: 'الشروق', icon: 'sunrise', notPrayer: true },
    { key: 'dhuhr', name: 'الظهر', icon: 'sun' },
    { key: 'asr', name: 'العصر', icon: 'sunLow' },
    { key: 'maghrib', name: 'المغرب', icon: 'sunset' },
    { key: 'isha', name: 'العشاء', icon: 'moon' }
  ];

  var DEFAULTS = {
    city: CITIES[0], gps: false, method: 'egypt',
    toggles: { fajr: true, sunrise: false, dhuhr: true, asr: true, maghrib: true, isha: true },
    notify: false, hijriAdjust: 0,
    bookmarks: [], lastPage: 1, quranTab: 'surah',
    ward: { on: false, start: null, perDay: 20, cursor: 1, today: null, todayPages: [] }
  };

  var state = load();
  function load() {
    var s = {};
    try { s = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (e) { s = {}; }
    var out = JSON.parse(JSON.stringify(DEFAULTS));
    Object.keys(s || {}).forEach(function (k) { if (s[k] !== undefined && s[k] !== null) out[k] = s[k]; });
    out.toggles = Object.assign({}, DEFAULTS.toggles, s.toggles || {});
    return out;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { } }

  function tzOffsetMinutes(date, tz) {
    var dtf = new Intl.DateTimeFormat('en-US', { timeZone: tz, hour12: false, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' });
    var p = {}; dtf.formatToParts(date).forEach(function (x) { p[x.type] = x.value; });
    var asUTC = Date.UTC(+p.year, +p.month - 1, +p.day, (+p.hour) % 24, +p.minute, +p.second);
    return (asUTC - date.getTime()) / 60000;
  }
  function zonedParts(date, tz) {
    var dtf = new Intl.DateTimeFormat('en-US', { timeZone: tz, hour12: false, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' });
    var p = {}; dtf.formatToParts(date).forEach(function (x) { p[x.type] = x.value; });
    return { y: +p.year, m: +p.month, d: +p.day, h: (+p.hour) % 24, mi: +p.minute };
  }
  function offsetFor(y, m, d, tz) {
    var guess = new Date(Date.UTC(y, m - 1, d, 12));
    var o = tzOffsetMinutes(guess, tz);
    return tzOffsetMinutes(new Date(Date.UTC(y, m - 1, d, 12) - o * 60000), tz) / 60;
  }
  function fmtTime(date, tz) {
    return new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', hour12: false }).format(date);
  }
  function decimalHour(date, tz) {
    var p = zonedParts(date, tz);
    return p.h + p.mi / 60;
  }
  function todayIn(tz) { return zonedParts(new Date(), tz); }

  function dayTimes(y, m, d) {
    var city = state.city;
    var off = offsetFor(y, m, d, city.tz);
    var calc = window.MiqatPrayer.compute({ lat: city.lat, lng: city.lng, y: y, m: m, d: d, offsetHours: off, method: state.method });
    var out = {};
    PRAYERS.forEach(function (p) {
      out[p.key] = { key: p.key, name: p.name, notPrayer: !!p.notPrayer, icon: p.icon, date: window.MiqatPrayer.toInstant(y, m, d, calc[p.key]) };
    });
    var nextCalc = window.MiqatPrayer.compute({ lat: city.lat, lng: city.lng, y: y, m: m, d: d + 1, offsetHours: off, method: state.method });
    var nextFajr = window.MiqatPrayer.toInstant(y, m, d + 1, nextCalc.fajr);
    var night = nextFajr - out.maghrib.date;
    out.midnight = { key: 'midnight', name: 'منتصف الليل', date: new Date(out.maghrib.date.getTime() + night / 2) };
    out.lastThird = { key: 'lastThird', name: 'الثلث الأخير', date: new Date(out.maghrib.date.getTime() + (night * 2) / 3) };
    return out;
  }

  var PRAYER_KEYS = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];
  function nextPrayer(now) {
    var t = todayIn(state.city.tz);
    var today = dayTimes(t.y, t.m, t.d);
    for (var i = 0; i < PRAYER_KEYS.length; i++) {
      if (today[PRAYER_KEYS[i]].date > now) return { p: today[PRAYER_KEYS[i]], times: today };
    }
    var t2 = zonedParts(new Date(now.getTime() + 86400000), state.city.tz);
    var tomorrow = dayTimes(t2.y, t2.m, t2.d);
    return { p: tomorrow.fajr, times: tomorrow };
  }

  function hijriFor(y, m, d) {
    var h = window.MiqatHijri.toHijri(y, m, d);
    if (!h || !state.hijriAdjust) return h;
    var g = window.MiqatHijri.toGregorian(h.y, h.m, h.d + state.hijriAdjust);
    return g ? window.MiqatHijri.toHijri(g.y, g.m, g.d) : h;
  }

  function el(tag, cls, html) { var n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  var toastTimer = null;
  function toast(msg) {
    var t = document.getElementById('toast');
    t.textContent = msg; t.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.hidden = true; }, 2600);
  }
  function openSheet(html, cls) {
    document.getElementById('sheet').className = 'sheet' + (cls ? ' ' + cls : '');
    document.getElementById('sheet').innerHTML = html;
    document.getElementById('sheet-wrap').hidden = false;
  }
  function closeSheet() { document.getElementById('sheet-wrap').hidden = true; }

  var ICONS = {
    dawn: '<path d="M3 17.5h18M6.4 17.5a5.6 5.6 0 0 1 11.2 0" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><path d="M12 5.2v2.2M5.6 8.1l1.5 1.5M18.4 8.1l-1.5 1.5" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>',
    sunrise: '<path d="M3 18h18" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><circle cx="12" cy="14" r="3.4" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M12 3.4v3M4.6 7.4l2 2M19.4 7.4l-2 2" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>',
    sun: '<circle cx="12" cy="12" r="4.2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M12 2.6v2.4M12 19v2.4M2.6 12h2.4M19 12h2.4M5.2 5.2l1.7 1.7M17.1 17.1l1.7 1.7M18.8 5.2l-1.7 1.7M6.9 17.1l-1.7 1.7" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>',
    sunLow: '<circle cx="12" cy="15" r="3.6" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M3 19.5h18M12 4.5v2.2M5.4 8.2l1.6 1.6M18.6 8.2l-1.6 1.6" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/>',
    sunset: '<path d="M3 18h18" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/><path d="M8 18a4 4 0 0 1 8 0" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M12 3.6v5.2M9.6 6.4 12 4l2.4 2.4" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/>',
    moon: '<path d="M20 14.4A8.4 8.4 0 1 1 9.6 4a6.8 6.8 0 0 0 10.4 10.4z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>'
  };
  function icon(name) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + (ICONS[name] || '') + '</svg>'; }

  var views = {};
  var current = 'home';
  function go(name) {
    if (location.hash !== '#' + name) history.pushState(null, '', '#' + name);
    show(name);
  }
  function show(name) {
    if (!views[name]) name = 'home';
    current = name;
    document.querySelectorAll('.view').forEach(function (v) { v.classList.toggle('active', v.dataset.view === name); });
    document.querySelectorAll('.tab').forEach(function (b) { b.classList.toggle('active', b.dataset.go === name); });
    var host = document.getElementById('view-' + name);
    if (host) { host.innerHTML = ''; host.appendChild(views[name]()); }
    window.scrollTo(0, 0);
    if (views._onShow) views._onShow(name);
  }
  function setChrome(showBar) {
    document.querySelector('.topbar').classList.toggle('hidden', !showBar);
  }

  var timers = [];
  function clearTimers() { timers.forEach(clearTimeout); timers = []; }
  async function enableNotifications() {
    if (!('Notification' in window)) { toast('المتصفح ده مش بيدعم الإشعارات'); return false; }
    if (Notification.permission === 'granted') return true;
    if (Notification.permission === 'denied') { toast('الإشعارات مرفوضة من إعدادات المتصفح'); return false; }
    return (await Notification.requestPermission()) === 'granted';
  }
  function scheduleNotifications() {
    clearTimers();
    if (!state.notify || !('Notification' in window) || Notification.permission !== 'granted') return;
    var now = new Date();
    var t = todayIn(state.city.tz);
    var sets = [dayTimes(t.y, t.m, t.d)];
    var t2 = zonedParts(new Date(now.getTime() + 86400000), state.city.tz);
    sets.push(dayTimes(t2.y, t2.m, t2.d));
    sets.forEach(function (set) {
      PRAYERS.forEach(function (p) {
        if (!state.toggles[p.key]) return;
        var delta = set[p.key].date - now;
        if (delta > 0 && delta < 20 * 3600000) {
          timers.push(setTimeout(function () { fire(p.name, set[p.key].date); }, delta));
        }
      });
    });
  }
  function fire(name, at) {
    var body = 'حان الآن وقت أذان ' + name + ' — ' + fmtTime(at, state.city.tz);
    try {
      if (navigator.serviceWorker && navigator.serviceWorker.ready) {
        navigator.serviceWorker.ready.then(function (reg) {
          reg.showNotification('ميقات — ' + name, { body: body, icon: 'icons/icon-192.png', badge: 'icons/icon-192.png', tag: 'miqat-' + name });
        });
      } else { new Notification('ميقات — ' + name, { body: body }); }
    } catch (e) { }
  }

  function themeNow() { return window.MiqatTheme.refresh(state.city.lat, state.city.lng); }

  window.App = {
    CITIES: CITIES, PRAYERS: PRAYERS, PRAYER_KEYS: PRAYER_KEYS, state: state, save: save, views: views,
    el: el, esc: esc, toast: toast, openSheet: openSheet, closeSheet: closeSheet, icon: icon,
    go: go, show: show, current: function () { return current; }, setChrome: setChrome,
    dayTimes: dayTimes, nextPrayer: nextPrayer, hijriFor: hijriFor, todayIn: todayIn, zonedParts: zonedParts,
    offsetFor: offsetFor, fmtTime: fmtTime, decimalHour: decimalHour, tzOffsetMinutes: tzOffsetMinutes,
    enableNotifications: enableNotifications, scheduleNotifications: scheduleNotifications, clearTimers: clearTimers,
    themeNow: themeNow, reload: function () { show(current); }
  };
})();
