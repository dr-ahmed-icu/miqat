/* ميقات — calendar, settings and the shared sheets. */
(function () {
  'use strict';
  var A = window.App;
  var esc = A.esc, el = A.el;
  var H = window.MiqatHijri;

  /* ---------------- sheets ---------------- */
  function citySheet() {
    var html = '<h3>المدينة</h3><div class="sub">المواقيت تُحسب على إحداثيات المدينة المختارة</div>';
    html += '<div class="opt" data-gps="1"><div><div class="t">موقعي الحالي (GPS)</div><div class="s">يستخدم موقع الموبايل مرة واحدة</div></div><div>◎</div></div>';
    A.CITIES.forEach(function (c, i) {
      var on = (c.name === A.state.city.name && Math.abs(c.lat - A.state.city.lat) < 1e-6) ? ' on' : '';
      html += '<div class="opt' + on + '" data-city="' + i + '"><div><div class="t">' + esc(c.name) + '</div><div class="s">' + c.lat.toFixed(3) + ' , ' + c.lng.toFixed(3) + '</div></div>' +
        (on ? '<div>✓</div>' : '') + '</div>';
    });
    A.openSheet(html);
    document.querySelectorAll('#sheet [data-city]').forEach(function (n) {
      n.addEventListener('click', function () {
        A.state.city = A.CITIES[+n.dataset.city];
        A.state.gps = false;
        A.save(); A.closeSheet(); A.themeNow(); A.scheduleNotifications(); A.reload();
        A.toast('المدينة: ' + A.state.city.name);
      });
    });
    document.querySelector('#sheet [data-gps]').addEventListener('click', function () {
      if (!navigator.geolocation) { A.toast('الجهاز مش بيدعم تحديد الموقع'); return; }
      A.toast('بحدد موقعك…');
      navigator.geolocation.getCurrentPosition(function (pos) {
        var tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Africa/Cairo';
        A.state.city = { name: 'موقعي الحالي', lat: pos.coords.latitude, lng: pos.coords.longitude, tz: tz };
        A.state.gps = true;
        A.save(); A.closeSheet(); A.themeNow(); A.scheduleNotifications(); A.reload();
        A.toast('تم تحديد موقعك');
      }, function () { A.toast('مقدرتش أجيب الموقع، اختار مدينة من القائمة'); }, { timeout: 12000, maximumAge: 600000 });
    });
  }

  function methodSheet() {
    var html = '<h3>طريقة الحساب</h3><div class="sub">الفرق بين الطرق في زوايا الفجر والعشاء</div>';
    Object.keys(window.MiqatPrayer.METHODS).forEach(function (k) {
      var m = window.MiqatPrayer.METHODS[k];
      var on = A.state.method === k ? ' on' : '';
      html += '<div class="opt' + on + '" data-method="' + k + '"><div><div class="t">' + esc(m.name) + '</div>' +
        '<div class="s">الفجر ' + m.fajr + '° · العشاء ' + (m.ishaInterval ? m.isha + ' دقيقة بعد المغرب' : m.isha + '°') + '</div></div>' +
        (on ? '<div>✓</div>' : '') + '</div>';
    });
    A.openSheet(html);
    document.querySelectorAll('#sheet [data-method]').forEach(function (n) {
      n.addEventListener('click', function () {
        A.state.method = n.dataset.method;
        A.save(); A.closeSheet(); A.scheduleNotifications(); A.reload();
      });
    });
  }

  window.MiqatViews = { citySheet: citySheet, methodSheet: methodSheet };

  /* ---------------- calendar ---------------- */
  var calMonth = null; /* {y,m} */

  function buildMonth(box) {
    var now = new Date();
    var t = A.todayIn(A.state.city.tz);
    if (!calMonth) calMonth = { y: t.y, m: t.m };
    var y = calMonth.y, m = calMonth.m;
    var first = new Date(Date.UTC(y, m - 1, 1));
    var startDow = first.getUTCDay();
    var daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
    var hFirst = A.hijriFor(y, m, 1);
    var hLast = A.hijriFor(y, m, daysInMonth);
    var hijriSpan = hFirst && hLast
      ? (hFirst.monthName + (hFirst.y !== hLast.y ? ' ' + hFirst.y : '') + ' — ' + hLast.monthName + ' ' + hLast.y)
      : '';

    var html = '<div class="card">' +
      '<div class="cal-head">' +
      '<button class="icon-btn" data-mv="-1" aria-label="الشهر السابق"><svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button>' +
      '<div><div class="cal-title">' + H.GREG_MONTHS[m - 1] + ' ' + y + '</div><div class="cal-sub">' + esc(hijriSpan) + '</div></div>' +
      '<button class="icon-btn" data-mv="1" aria-label="الشهر التالي"><svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button>' +
      '</div><div class="cal-grid">';
    ['أحد', 'إثنين', 'ثلاثاء', 'أربعاء', 'خميس', 'جمعة', 'سبت'].forEach(function (d) {
      html += '<div class="cal-dow">' + d + '</div>';
    });
    for (var i = 0; i < startDow; i++) html += '<div class="cal-cell empty"></div>';
    for (var d = 1; d <= daysInMonth; d++) {
      var h = A.hijriFor(y, m, d);
      var dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
      var isToday = (y === t.y && m === t.m && d === t.d);
      html += '<div class="cal-cell' + (isToday ? ' today' : '') + (dow === 5 ? ' fri' : '') + '" data-day="' + d + '">' +
        '<div class="g">' + d + '</div>' + (h ? '<div class="h">' + h.d + '</div>' : '') + '</div>';
    }
    html += '</div></div>';
    box.innerHTML = html;

    box.querySelectorAll('[data-mv]').forEach(function (b) {
      b.addEventListener('click', function () {
        var mv = +b.dataset.mv;
        var nm = calMonth.m + mv, ny = calMonth.y;
        if (nm < 1) { nm = 12; ny--; } if (nm > 12) { nm = 1; ny++; }
        calMonth = { y: ny, m: nm };
        buildMonth(box);
      });
    });
    box.querySelectorAll('[data-day]').forEach(function (c) {
      c.addEventListener('click', function () { daySheet(y, m, +c.dataset.day); });
    });
  }

  function daySheet(y, m, d) {
    var h = A.hijriFor(y, m, d);
    var times = A.dayTimes(y, m, d);
    var dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
    var html = '<h3>' + H.WEEKDAYS[dow] + ' ' + d + ' ' + H.GREG_MONTHS[m - 1] + ' ' + y + '</h3>' +
      '<div class="sub">' + (h ? h.d + ' ' + h.monthName + ' ' + h.y + 'هـ' : '') + '</div><div class="rows">';
    A.PRAYERS.forEach(function (p) {
      html += '<div class="row"><div class="row-icon">' + A.icon(p.icon) + '</div><div class="row-main"><div class="row-name">' + p.name + '</div></div>' +
        '<div class="row-time">' + A.fmtTime(times[p.key].date, A.state.city.tz) + '</div></div>';
    });
    html += '</div><div class="hint" style="margin-top:10px">محسوبة على ' + esc(A.state.city.name) + ' — طريقة ' + esc(window.MiqatPrayer.METHODS[A.state.method].name) + '</div>';
    A.openSheet(html);
  }

  A.views.calendar = function () {
    var box = el('div');
    var t = A.todayIn(A.state.city.tz);
    var h = A.hijriFor(t.y, t.m, t.d);
    var dow = new Date(Date.UTC(t.y, t.m - 1, t.d)).getUTCDay();

    var head = el('div');
    head.className = 'card';
    head.innerHTML = '<div class="today-card">' +
      '<div class="today-ring"><div><div class="n">' + (h ? h.d : t.d) + '</div><div class="t">' + (h ? h.monthName : '') + '</div></div></div>' +
      '<div class="today-date"><div class="today-dow">' + H.WEEKDAYS[dow] + '</div>' +
      '<div class="today-h">' + (h ? h.d + ' ' + h.monthName + ' ' + h.y + 'هـ' : '') + '</div>' +
      '<div class="today-g">' + t.d + ' ' + H.GREG_MONTHS[t.m - 1] + ' ' + t.y + 'م</div></div></div>';
    box.appendChild(head);

    var grid = el('div');
    box.appendChild(grid);
    buildMonth(grid);

    box.appendChild(el('div', 'card', '<div class="hint">التقويم الهجري هنا على حساب أم القرى. لو دار الإفتاء عندكم أعلنت الشهر يوم مختلف، تقدر تظبطه من الإعدادات (± يوم).</div>'));
    A.views._tick = null;
    return box;
  };

  /* ---------------- settings ---------------- */
  function wardSub() {
    if (!window.MiqatWard) return 'ورد القرآن';
    var s = window.MiqatWard.summary();
    if (!s.on) return 'مقفولة، ابدأ ورد يومي';
    return s.done ? 'ختمت المصحف' : 'صفحة ' + s.page + ' · فاضل ' + s.pagesLeft + ' صفحة';
  }

  A.views.settings = function () {
    var box = el('div');
    var m = window.MiqatPrayer.METHODS[A.state.method];
    box.innerHTML =
      '<div class="card flush">' +
      '<div class="item" data-open="city"><div class="item-main"><div class="item-title">المدينة</div><div class="item-sub">' + esc(A.state.city.name) + '</div></div><div class="item-val">تغيير</div></div>' +
      '<div class="item" data-open="method"><div class="item-main"><div class="item-title">طريقة الحساب</div><div class="item-sub">' + esc(m.name) + '</div></div><div class="item-val">تغيير</div></div>' +
      '<div class="item" data-ward="1"><div class="item-main"><div class="item-title">ختمتي</div><div class="item-sub">' + wardSub() + '</div></div><div class="item-val">›</div></div>' +
      '<div class="item" data-adjust="1"><div class="item-main"><div class="item-title">تعديل التاريخ الهجري</div><div class="item-sub">لو دار الإفتاء أعلنت الشهر يوم مختلف</div></div><div class="item-val">' + (A.state.hijriAdjust > 0 ? '+' : '') + A.state.hijriAdjust + ' يوم</div></div>' +
      '<div class="item" data-notify="1"><div class="item-main"><div class="item-title">إشعارات الأذان</div><div class="item-sub">' + (A.state.notify ? 'مفعّلة' : 'مقفولة') + '</div></div><div class="item-val">' + (A.state.notify ? 'قفل' : 'تشغيل') + '</div></div>' +
      '</div>' +
      '<div class="card flush"><div class="item" id="install-item" style="display:none"><div class="item-main"><div class="item-title">تثبيت التطبيق على الشاشة</div><div class="item-sub">يفتح أوفلاين زي أي تطبيق</div></div><div class="item-val">تثبيت</div></div>' +
      '<div class="item" data-about="1"><div class="item-main"><div class="item-title">عن التطبيق ومصادره</div></div><div class="item-val">›</div></div>' +
      '</div>' +
      '<div class="card"><div class="hint">كل حاجة في التطبيق محسوبة أو محفوظة على الموبايل: المواقيت بالحساب الفلكي، القبلة بالإحداثيات، المصحف نص كامل محفوظ على الجهاز. مفيش أي بيانات بتطلع من التطبيق ومفيش سيرفر.</div></div>';

    box.querySelectorAll('[data-open]').forEach(function (n) {
      n.addEventListener('click', function () { n.dataset.open === 'city' ? citySheet() : methodSheet(); });
    });
    box.querySelector('[data-ward]').addEventListener('click', function () {
      if (window.MiqatWard) window.MiqatWard.sheet();
    });
    box.querySelector('[data-adjust]').addEventListener('click', function () {
      var html = '<h3>تعديل التاريخ الهجري</h3><div class="sub">التقويم على حساب أم القرى — زوّد أو نقّص يوم لو الإعلان المحلي مختلف</div>';
      [-2, -1, 0, 1, 2].forEach(function (v) {
        html += '<div class="opt' + (A.state.hijriAdjust === v ? ' on' : '') + '" data-adj="' + v + '"><div class="t">' + (v > 0 ? '+' : '') + v + ' يوم</div>' + (A.state.hijriAdjust === v ? '<div>✓</div>' : '') + '</div>';
      });
      A.openSheet(html);
      document.querySelectorAll('#sheet [data-adj]').forEach(function (x) {
        x.addEventListener('click', function () {
          A.state.hijriAdjust = +x.dataset.adj; A.save(); A.closeSheet(); A.reload();
        });
      });
    });
    box.querySelector('[data-notify]').addEventListener('click', async function () {
      if (!A.state.notify) {
        var ok = await A.enableNotifications();
        if (!ok) return;
        A.state.notify = true; A.save(); A.scheduleNotifications(); A.toast('الإشعارات اتفعّلت');
      } else { A.state.notify = false; A.save(); A.clearTimers(); A.toast('الإشعارات اتقفلت'); }
      A.reload();
    });
    box.querySelector('[data-about]').addEventListener('click', function () {
      A.openSheet('<h3>عن ميقات</h3><div class="sub">نسخة ' + (window.MIQAT_VERSION || '1.3.0') + '</div>' +
        '<div class="hint">' +
        '<p><b>المواقيت:</b> حساب فلكي على الجهاز بطريقة الهيئة المصرية العامة للمساحة (زوايا 19.5° و17.5°)، ومقارن بمراجع منشورة. مش من الجدول الرسمي، فممكن تفرق دقيقة أو دقيقتين عن الجامع.</p>' +
        '<p><b>التقويم الهجري:</b> جدول أم القرى.</p>' +
        '<p><b>نص المصحف:</b> Tanzil Quran Text (Uthmani 1.1) — مشروع تنزيل، tanzil.net — رخصة CC BY 3.0، والنص ما اتغيّرش. تقسيم الصفحات 604 صفحة والأجزاء 30 جزء من مصحف المدينة المتداول.</p>' +
        '<p><b>صوت الأذان:</b> تسجيل بصوت Aaqib Azeez من Wikimedia Commons، رخصة CC0 1.0 — ملك عام، يجوز توزيعه داخل التطبيق.</p>' +
        '<p><b>الخط:</b> Amiri وReem Kufi (رخصة OFL).</p>' +
        '<p>التطبيق بيشتغل بالكامل أوفلاين بعد أول فتحة. مفيش تحليلات ولا تتبع ولا إرسال بيانات.</p>' +
        '<p><a href="privacy.html" style="color:inherit;text-decoration:underline">سياسة الخصوصية</a></p>' +
        '</div>');
    });
    var deferred = window.__installPrompt;
    if (deferred) {
      var item = box.querySelector('#install-item');
      item.style.display = '';
      item.addEventListener('click', function () {
        deferred.prompt();
        deferred.userChoice.then(function () { item.style.display = 'none'; });
      });
    }
    A.views._tick = null;
    return box;
  };
})();
