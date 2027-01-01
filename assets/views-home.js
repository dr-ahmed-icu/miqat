/* ميقات — home (sky + day arc) and prayer-times views. */
(function () {
  'use strict';
  var A = window.App;
  var esc = A.esc, el = A.el;

  var ARC = { cx: 195, cy: 176, rx: 176, ry: 132 };

  function pt(t) {
    var th = Math.PI * (1 - t);
    return { x: ARC.cx + ARC.rx * Math.cos(th), y: ARC.cy - ARC.ry * Math.sin(th) };
  }
  function tOf(hour) { return ((hour % 24) + 24) % 24 / 24; }
  function arcPath(t1, t2) {
    var a = pt(t1), b = pt(t2);
    var large = (t2 - t1) > 0.5 ? 1 : 0;
    return 'M' + a.x.toFixed(1) + ' ' + a.y.toFixed(1) +
      'A' + ARC.rx + ' ' + ARC.ry + ' 0 ' + large + ' 1 ' + b.x.toFixed(1) + ' ' + b.y.toFixed(1);
  }
  function out(t, d) {
    var p = pt(t);
    var dx = p.x - ARC.cx, dy = p.y - ARC.cy;
    var len = Math.sqrt(dx * dx + dy * dy) || 1;
    return { x: p.x + (dx / len) * d, y: p.y + (dy / len) * d };
  }
  function anchorFor(x) { return x < 78 ? 'start' : (x > 312 ? 'end' : 'middle'); }

  function buildArc(now) {
    var t = A.todayIn(A.state.city.tz);
    var times = A.dayTimes(t.y, t.m, t.d);
    var tz = A.state.city.tz;
    var tNow = tOf(A.decimalHour(now, tz));
    var tRise = tOf(A.decimalHour(times.sunrise.date, tz));
    var tSet = tOf(A.decimalHour(times.maghrib.date, tz));
    var next = A.nextPrayer(now);
    var sun = window.MiqatPrayer.solar(A.state.city.lat, A.state.city.lng, now);

    var s = [];
    s.push('<svg viewBox="0 0 390 208" role="img" aria-label="قوس اليوم">');
    s.push('<defs>');
    s.push('<linearGradient id="dayGrad" x1="0" y1="0" x2="1" y2="0">');
    s.push('<stop offset="0" stop-color="#ffd9a0" stop-opacity=".35"/>');
    s.push('<stop offset=".28" stop-color="#ffe9b8"/>');
    s.push('<stop offset=".5" stop-color="#fff6df"/>');
    s.push('<stop offset=".72" stop-color="#ffd7a0"/>');
    s.push('<stop offset="1" stop-color="#ff9e6a" stop-opacity=".35"/>');
    s.push('</linearGradient>');
    s.push('<radialGradient id="halo"><stop offset="0"/><stop offset="1"/></radialGradient>');
    s.push('</defs>');

    /* horizon glow */
    s.push('<ellipse cx="' + ARC.cx + '" cy="' + ARC.cy + '" rx="' + (ARC.rx + 10) + '" ry="16" fill="url(#halo)" opacity=".55"/>');
    s.push('<line class="horizon" x1="' + (ARC.cx - ARC.rx - 4) + '" y1="' + ARC.cy + '" x2="' + (ARC.cx + ARC.rx + 4) + '" y2="' + ARC.cy + '"/>');

    /* the day, the night, the light */
    s.push('<path class="arc-path" d="' + arcPath(0, 1) + '" fill="none" stroke-width="2"/>');
    s.push('<path class="arc-day" d="' + arcPath(tRise, tSet) + '" fill="none" stroke-width="5"/>');

    /* hours */
    [0, 6, 12, 18, 24].forEach(function (h) {
      var p = pt(tOf(h));
      s.push('<text class="arc-hour" x="' + p.x.toFixed(0) + '" y="' + (ARC.cy + 20) + '" text-anchor="middle">' + (h < 10 ? '0' + h : h) + '</text>');
    });

    /* prayer markers */
    var marks = [
      { k: 'fajr', nm: 'الفجر' }, { k: 'sunrise', nm: 'الشروق' }, { k: 'dhuhr', nm: 'الظهر' },
      { k: 'asr', nm: 'العصر' }, { k: 'maghrib', nm: 'المغرب' }, { k: 'isha', nm: 'العشاء' }
    ];
    marks.forEach(function (m, i) {
      var tp = tOf(A.decimalHour(times[m.k].date, tz));
      var p = pt(tp);
      var isNext = next.p.key === m.k;
      var lp = out(tp, i % 2 === 0 ? 20 : 38);
      s.push('<circle cx="' + p.x.toFixed(1) + '" cy="' + p.y.toFixed(1) + '" r="' + (isNext ? 3.4 : 2.2) + '" fill="var(--text)" opacity="' + (isNext ? .95 : .45) + '"/>');
      s.push('<text class="arc-name' + (isNext ? ' on' : '') + '" x="' + lp.x.toFixed(1) + '" y="' + lp.y.toFixed(1) + '" text-anchor="' + anchorFor(lp.x) + '">' + m.nm + '</text>');
      s.push('<text class="arc-time" x="' + lp.x.toFixed(1) + '" y="' + (lp.y + 11).toFixed(1) + '" text-anchor="' + anchorFor(lp.x) + '">' + A.fmtTime(times[m.k].date, tz) + '</text>');
    });

    /* the sun, where it actually is */
    var np = pt(tNow);
    s.push('<line class="now-line" x1="' + np.x.toFixed(1) + '" y1="' + np.y.toFixed(1) + '" x2="' + np.x.toFixed(1) + '" y2="' + ARC.cy + '"/>');
    if (sun.alt > -1) {
      var rr = 8 + Math.max(0, Math.min(1, sun.alt / 45)) * 3;
      s.push('<circle class="sun-halo" cx="' + np.x.toFixed(1) + '" cy="' + np.y.toFixed(1) + '" r="' + (rr * 3.1).toFixed(1) + '"/>');
      s.push('<circle class="sun-core" cx="' + np.x.toFixed(1) + '" cy="' + np.y.toFixed(1) + '" r="' + rr.toFixed(1) + '"/>');
    } else {
      s.push('<circle class="sun-halo" cx="' + np.x.toFixed(1) + '" cy="' + np.y.toFixed(1) + '" r="26"/>');
      s.push('<circle cx="' + np.x.toFixed(1) + '" cy="' + np.y.toFixed(1) + '" r="8" fill="var(--sun)" opacity=".9"/>');
      s.push('<circle cx="' + (np.x + 3.4).toFixed(1) + '" cy="' + (np.y - 1.6).toFixed(1) + '" r="7" fill="var(--sky-h)" opacity=".92"/>');
    }
    s.push('</svg>');
    return { svg: s.join(''), times: times, next: next, t: t };
  }

  function countdownText(ms) {
    if (ms < 0) ms = 0;
    var s = Math.floor(ms / 1000);
    var h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
    function p2(n) { return n < 10 ? '0' + n : '' + n; }
    return p2(h) + ':' + p2(m) + ':' + p2(sec);
  }

  function prayerRows(times, now, withToggle) {
    var next = A.nextPrayer(now);
    var html = '<div class="rows">';
    A.PRAYERS.forEach(function (p) {
      var d = times[p.key];
      var isNext = next.p.key === p.key;
      html += '<div class="row' + (isNext ? ' next' : '') + '">' +
        '<div class="row-icon">' + A.icon(p.icon) + '</div>' +
        '<div class="row-main"><div class="row-name">' + p.name +
        (isNext ? ' <span class="badge-next">التالية</span>' : '') + '</div>' +
        '<div class="row-note">' + (p.notPrayer ? 'وقت الشروق' : (d.date < now ? 'انتهى' : 'أذان')) + '</div></div>' +
        '<div class="row-time">' + A.fmtTime(d.date, A.state.city.tz) + '</div>' +
        (withToggle ? '<label class="switch"><input type="checkbox" data-toggle="' + p.key + '"' + (A.state.toggles[p.key] ? ' checked' : '') + '><span class="track"><span class="knob"></span></span></label>' : '') +
        '</div>';
    });
    html += '</div>';
    return html;
  }

  function bindToggles(root) {
    root.querySelectorAll('input[data-toggle]').forEach(function (inp) {
      inp.addEventListener('change', async function () {
        var k = inp.dataset.toggle;
        if (inp.checked && !A.state.notify) {
          var ok = await A.enableNotifications();
          if (!ok) { inp.checked = false; return; }
          A.state.notify = true;
        }
        A.state.toggles[k] = inp.checked;
        A.save();
        A.scheduleNotifications();
      });
    });
  }

  A.views.home = function () {
    var now = new Date();
    var box = el('div');
    var arc = buildArc(now);
    var t = arc.t;
    var hj = A.hijriFor(t.y, t.m, t.d);
    var city = A.state.city;
    var tz = city.tz;

    var strip = '<div class="strip">';
    A.PRAYERS.forEach(function (p) {
      var isNext = arc.next.p.key === p.key;
      strip += '<div class="strip-cell' + (isNext ? ' next' : '') + '"><div class="nm">' + p.name + '</div>' +
        '<div class="tm">' + A.fmtTime(arc.times[p.key].date, tz) + '</div></div>';
    });
    strip += '</div>';

    box.innerHTML =
      '<div class="chip-row">' +
      '<span class="chip"><span class="dot"></span>' + (hj ? hj.d + ' ' + hj.monthName + ' ' + hj.y + 'هـ' : '') + '</span>' +
      '<button class="chip" id="chip-city">' + esc(city.name) + ' ⌄</button>' +
      '</div>' +
      '<div class="hero">' +
      '<div class="hero-arc">' + arc.svg + '</div>' +
      '<div class="hero-next">' +
      '<div><div class="lbl">الصلاة القادمة</div><div class="nm">' + arc.next.p.name + '</div>' +
      '<div class="at">الأذان ' + A.fmtTime(arc.next.p.date, tz) + ' · ' + esc(city.name) + '</div></div>' +
      '<div class="hero-count" data-count="1">--:--:--<small>متبقي</small></div>' +
      '</div>' + strip + '</div>' +

      '<div class="section-head"><h2>مواقيت اليوم</h2><button class="link" data-goto="times">التفاصيل ›</button></div>' +
      '<div class="card flush">' + prayerRows(arc.times, now, false) + '</div>' +

      '<div class="card">' +
      '<div class="card-title">الليل</div>' +
      '<div class="rows">' +
      '<div class="row"><div class="row-main"><div class="row-name">منتصف الليل</div></div><div class="row-time">' + A.fmtTime(arc.times.midnight.date, tz) + '</div></div>' +
      '<div class="row"><div class="row-main"><div class="row-name">الثلث الأخير</div><div class="row-note">وقت الدعاء قبل الفجر</div></div><div class="row-time">' + A.fmtTime(arc.times.lastThird.date, tz) + '</div></div>' +
      '</div></div>' +

      (window.MiqatWard ? window.MiqatWard.card() : '') +

      '<div class="card"><div class="hint">المواقيت محسوبة فلكيًا على إحداثيات ' + esc(city.name) +
      ' بطريقة ' + esc(window.MiqatPrayer.METHODS[A.state.method].name) +
      '، مش من الجدول الرسمي، فممكن تفرق عن الجامع دقيقة أو دقيقتين.</div></div>';

    var countEl = box.querySelector('[data-count]');
    function tick() {
      var ms = arc.next.p.date - new Date();
      if (ms < 0) { A.reload(); return; }
      countEl.innerHTML = countdownText(ms) + '<small>متبقي</small>';
    }
    tick();
    A.views._tick = tick;

    box.querySelector('#chip-city').addEventListener('click', function () { A.go('settings'); });
    box.querySelector('[data-goto]').addEventListener('click', function () { A.go('times'); });
    bindToggles(box);
    if (window.MiqatWard) window.MiqatWard.bindHome(box);
    return box;
  };

  A.views.times = function () {
    var now = new Date();
    var box = el('div');
    var t = A.todayIn(A.state.city.tz);
    var times = A.dayTimes(t.y, t.m, t.d);
    var m = window.MiqatPrayer.METHODS[A.state.method];

    box.innerHTML =
      '<div class="card">' +
      '<div class="card-title">مواقيت اليوم<span class="small">' + A.fmtTime(now, A.state.city.tz) + '</span></div>' +
      '<div class="card-sub">' + esc(A.state.city.name) + ' · ' + esc(m.name) + '</div>' +
      prayerRows(times, now, true) +
      '</div>' +
      '<div class="card">' +
      '<div class="card-title">إشعارات الأذان</div>' +
      '<div class="card-sub">' + (window.MIQAT_NATIVE ? 'الإشعار بيوصل في وقته حتى لو التطبيق مقفول، وبيرجع بعد إعادة تشغيل الموبايل.' : 'الإشعار بيوصل وقت الأذان لو التطبيق مفتوح أو في الخلفية قريب. أندرويد بيوقف مؤقتات التطبيق لو قافله خالص.') + '</div>' +
      '<label class="row" style="border:0;padding-inline:0">' +
      '<div class="row-main"><div class="row-name">تشغيل الإشعارات</div><div class="row-note">' + (A.state.notify ? 'مفعّلة' : 'مقفولة') + '</div></div>' +
      '<span class="switch"><input type="checkbox" id="notify-master"' + (A.state.notify ? ' checked' : '') + '><span class="track"><span class="knob"></span></span></span>' +
      '</label></div>' +
      '<div class="card flush">' +
      '<div class="item" data-open="city"><div class="item-main"><div class="item-title">المدينة</div><div class="item-sub">' + esc(A.state.city.name) + '</div></div><div class="item-val">تغيير</div></div>' +
      '<div class="item" data-open="method"><div class="item-main"><div class="item-title">طريقة الحساب</div><div class="item-sub">' + esc(m.name) + '</div></div><div class="item-val">تغيير</div></div>' +
      '</div>';

    bindToggles(box);
    box.querySelector('#notify-master').addEventListener('change', async function (e) {
      if (e.target.checked) {
        var ok = await A.enableNotifications();
        if (!ok) { e.target.checked = false; return; }
        A.state.notify = true; A.save(); A.scheduleNotifications();
      } else {
        A.state.notify = false; A.save(); A.clearTimers();
      }
      A.reload();
    });
    box.querySelectorAll('[data-open]').forEach(function (n) {
      n.addEventListener('click', function () {
        if (n.dataset.open === 'city') window.MiqatViews.citySheet();
        else window.MiqatViews.methodSheet();
      });
    });
    A.views._tick = null;
    return box;
  };
})();
