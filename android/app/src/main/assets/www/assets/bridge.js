/* ميقات — bridge to the Android build. In a browser every branch here is inert. */
(function () {
  'use strict';
  var A = window.App;
  if (!A) return;

  var native = typeof window.MiqatAndroid !== 'undefined';
  window.MIQAT_NATIVE = native;
  if (!native) return;

  /* assets are local in the app: no service worker to go stale */
  try {
    if (navigator.serviceWorker) navigator.serviceWorker.register = function () { return Promise.resolve(); };
  } catch (e) { }

  function schedule() {
    var s = A.state;
    var now = Date.now();
    var out = [];
    for (var d = 0; d < 30; d++) {
      var dt = new Date(now + d * 86400000);
      var p = A.zonedParts(dt, s.city.tz);
      var times = A.dayTimes(p.y, p.m, p.d);
      for (var i = 0; i < A.PRAYERS.length; i++) {
        var pr = A.PRAYERS[i];
        if (pr.notPrayer) continue;
        if (!s.toggles[pr.key]) continue;
        var at = times[pr.key].date.getTime();
        if (at <= now) continue;
        out.push({ key: pr.key, name: pr.name, at: at, id: Math.floor(at / 60000) % 900000 });
      }
    }
    try { window.MiqatAndroid.setSchedule(JSON.stringify(out)); } catch (e) { }
  }

  /* the web version schedules timers in the page; the app hands the times to Android */
  var webSchedule = A.scheduleNotifications;
  A.scheduleNotifications = function () {
    if (window.MiqatAndroid) { schedule(); return; }
    return webSchedule.apply(null, arguments);
  };

  var webEnable = A.enableNotifications;
  A.enableNotifications = function () {
    try {
      window.MiqatAndroid.requestNotifications();
      A.state.notify = true; A.save();
      schedule();
      return Promise.resolve(true);
    } catch (e) {
      return webEnable.apply(null, arguments);
    }
  };

  function boot() {
    try {
      if (!window.MiqatAndroid.notificationsAllowed()) window.MiqatAndroid.requestNotifications();
    } catch (e) { }
    schedule();
    try {
      if (!window.MiqatAndroid.exactAlarmsAllowed() && !localStorage.getItem('miqat.exactAsked')) {
        localStorage.setItem('miqat.exactAsked', '1');
        A.toast('فعّل «المنبهات والتذكيرات» عشان الإشعار ييجي في وقته');
        window.MiqatAndroid.openExactAlarmSettings();
      }
    } catch (e) { }
  }

  if (document.readyState === 'complete') setTimeout(boot, 400);
  else window.addEventListener('load', function () { setTimeout(boot, 400); });
})();
