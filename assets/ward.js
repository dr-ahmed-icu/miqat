/* ميقات — ختمتي: a daily ward (ورد) for the Quran reading, kept on the device. */
(function () {
  'use strict';
  var A = window.App;
  if (!A) return;
  var esc = A.esc;

  var TOTAL = 604;               /* pages in the Madinah mushaf this app ships */
  var PLANS = [4, 10, 20, 40];   /* pages a day: a quarter juz, half, a juz, two */

  function pad(n) { return n < 10 ? '0' + n : '' + n; }
  function ar(n) { return String(n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[+d]; }); }
  function todayISO() { var t = A.todayIn(A.state.city.tz); return t.y + '-' + pad(t.m) + '-' + pad(t.d); }

  function w() {
    var s = A.state;
    if (!s.ward || typeof s.ward !== 'object') s.ward = {};
    var x = s.ward;
    if (typeof x.on !== 'boolean') x.on = false;
    if (!(x.cursor >= 1)) x.cursor = 1;
    if (!(x.perDay > 0)) x.perDay = 20;
    if (!Array.isArray(x.todayPages)) x.todayPages = [];
    if (x.today !== todayISO()) { x.today = todayISO(); x.todayPages = []; }
    return x;
  }

  function pageInfo(p) {
    if (window.MiqatQuran && window.MiqatQuran.pageInfo) {
      try { return window.MiqatQuran.pageInfo(p); } catch (e) { return null; }
    }
    return null;
  }

  function summary() {
    var x = w();
    var page = Math.min(Math.max(1, x.cursor), TOTAL + 1);
    var pagesLeft = Math.max(0, TOTAL - (page - 1));
    var perDay = x.perDay;
    var daysLeft = pagesLeft ? Math.ceil(pagesLeft / perDay) : 0;
    var ft = A.zonedParts(new Date(Date.now() + daysLeft * 86400000), A.state.city.tz);
    var at = page <= TOTAL ? page : TOTAL;
    return {
      on: x.on, page: page, at: at, pagesLeft: pagesLeft, pagesRead: page - 1,
      todayRead: x.todayPages.length, todayTarget: perDay,
      todayLeft: Math.max(0, perDay - x.todayPages.length),
      done: pagesLeft === 0, daysLeft: daysLeft, finish: ft,
      perDay: perDay, info: pageInfo(at)
    };
  }

  /* every page he reads in order moves the ward one page forward */
  function markPage(p) {
    var x = w();
    if (!x.on || x.cursor > TOTAL) return false;
    if (p !== x.cursor) return false;
    x.cursor = p + 1;
    if (x.todayPages.indexOf(p) < 0) x.todayPages.push(p);
    A.save();
    return true;
  }

  function setCursor(p) {
    var x = w();
    p = Math.round(Number(p));
    if (!isFinite(p)) return;
    x.cursor = Math.min(Math.max(1, p), TOTAL + 1);
    A.save();
  }

  function start(perDay) {
    var x = w();
    x.on = true;
    x.start = todayISO();
    x.cursor = 1;
    x.perDay = perDay || 20;
    x.today = todayISO();
    x.todayPages = [];
    A.save();
  }

  function stop() { var x = w(); x.on = false; A.save(); }

  function ring(pct) {
    var r = 26, c = 2 * Math.PI * r;
    var dash = (c * Math.max(0, Math.min(1, pct))).toFixed(1);
    return '<svg class="ward-ring" viewBox="0 0 64 64" aria-hidden="true">' +
      '<circle class="wr-bg" cx="32" cy="32" r="' + r + '"/>' +
      '<circle class="wr-fg" cx="32" cy="32" r="' + r + '" stroke-dasharray="' + dash + ' ' + (c - dash).toFixed(1) + '"/>' +
      '</svg>';
  }

  function where(s) {
    if (s.done) return 'خلصت الختمة';
    var i = s.info;
    if (!i) return 'صفحة ' + ar(s.at) + ' من ' + ar(TOTAL);
    return 'صفحة ' + ar(s.at) + ' · ' + esc(i.surah) + ' · الجزء ' + ar(i.juz);
  }

  /* ---------------- the home card ---------------- */
  function card() {
    var x = w();
    if (!x.on) {
      return '<div class="card ward-invite">' +
        '<div class="ward-invite-row">' +
        '<div><div class="ward-title">ختمتي</div>' +
        '<div class="hint">ورد يومي من المصحف: يقولك إنت فين، وفاضل كام صفحة.</div></div>' +
        '<button class="ward-cta" data-ward-open="1">ابدأ</button>' +
        '</div></div>';
    }
    var s = summary();
    var pct = s.todayTarget ? s.todayRead / s.todayTarget : 0;
    return '<div class="card ward-card" data-ward-open="1">' +
      '<div class="card-title">ختمتي<span class="small">' + (s.done ? 'تمام' : 'فاضل ' + ar(s.pagesLeft) + ' صفحة') + '</span></div>' +
      '<div class="ward-body">' +
      '<div class="ward-gauge">' + ring(pct) +
      '<div class="ward-gauge-num">' + ar(s.todayRead) + '<small>/' + ar(s.todayTarget) + '</small></div></div>' +
      '<div class="ward-main">' +
      '<div class="ward-line">' + (s.done ? 'بارك الله فيك، ختمت المصحف' :
        (s.todayLeft ? 'فاضل ' + ar(s.todayLeft) + ' صفحة النهاردة' : 'خلصت ورد النهاردة ✓')) + '</div>' +
      '<div class="ward-sub">' + where(s) + '</div>' +
      '</div></div></div>';
  }

  function bindHome(root) {
    root.querySelectorAll('[data-ward-open]').forEach(function (n) {
      n.addEventListener('click', function () { sheet(); });
    });
  }

  /* ---------------- the quran list strip ---------------- */
  function strip() {
    var x = w();
    if (!x.on) return '';
    var s = summary();
    return '<div class="ward-strip" data-ward-open="1">' +
      '<div class="ws-t">ختمتي</div>' +
      '<div class="ws-p">' + where(s) + '</div>' +
      '<div class="ws-r">' + ar(s.todayRead) + ' / ' + ar(s.todayTarget) + '</div>' +
      '</div>';
  }

  function bindStrip(root) {
    root.querySelectorAll('[data-ward-open]').forEach(function (n) {
      n.addEventListener('click', function () { sheet(); });
    });
  }

  /* ---------------- the sheet ---------------- */
  function sheet() {
    var x = w();
    var s = summary();
    var html = '';

    if (!x.on) {
      html += '<h3>ختمتي</h3><div class="sub">ورد يومي من المصحف، وكل حاجة محفوظة على الموبايل</div>';
      html += '<div class="hint" style="margin-bottom:14px">اختار وردك اليومي، والتطبيق يوريك إنت في صفحة كام، وفاضل كام صفحة، وإمتى تخلص لو مشيت على الورد.</div>';
      PLANS.forEach(function (p) {
        var days = Math.ceil(TOTAL / p);
        html += '<div class="opt" data-plan="' + p + '"><div><div class="t">' + ar(p) + ' صفحة كل يوم</div>' +
          '<div class="s">' + (p === 20 ? 'جزء في اليوم · ' : p === 40 ? 'جزئين في اليوم · ' : '') + 'الختمة في ' + ar(days) + ' يوم</div></div><div>›</div></div>';
      });
      A.openSheet(html);
      document.querySelectorAll('#sheet [data-plan]').forEach(function (n) {
        n.addEventListener('click', function () {
          start(+n.dataset.plan);
          A.closeSheet();
          A.toast('ابدأنا الختمة، وردك ' + ar(+n.dataset.plan) + ' صفحة في اليوم');
          A.reload();
        });
      });
      return;
    }

    var pct = s.todayTarget ? Math.min(1, s.todayRead / s.todayTarget) : 0;
    html += '<h3>ختمتي</h3><div class="sub">' + (s.done ? 'خلصت الختمة' : 'فاضل ' + ar(s.pagesLeft) + ' صفحة · ' + where(s)) + '</div>';

    html += '<div class="ward-sheet-top">' + ring(pct) +
      '<div><div class="ward-sheet-num">' + ar(s.todayRead) + ' من ' + ar(s.todayTarget) + '</div>' +
      '<div class="ward-sheet-lbl">' + (s.todayLeft ? 'فاضل ' + ar(s.todayLeft) + ' صفحة النهاردة' : 'خلصت ورد النهاردة ✓') + '</div></div></div>';

    html += '<div class="ward-step">' +
      '<button data-step="+1" aria-label="صفحة بعد">+</button>' +
      '<div><div class="ward-step-p">صفحة ' + ar(s.page) + '</div><div class="ward-step-s">إنت هنا</div></div>' +
      '<button data-step="-1" aria-label="صفحة قبل">−</button></div>';

    html += '<div class="opt" data-act="open"><div class="t">افتح الصفحة اللي وقفت عندها</div><div>›</div></div>';
    html += '<div class="ward-jump"><input id="ward-page" type="number" min="1" max="604" inputmode="numeric" placeholder="أنا وقفت عند صفحة…"><button data-act="setpage">حدد</button></div>';

    html += '<div class="ward-plans"><div class="ward-plans-lbl">الورد اليومي</div><div class="ward-chips">';
    PLANS.forEach(function (p) {
      html += '<button class="ward-chip' + (p === s.perDay ? ' on' : '') + '" data-perday="' + p + '">' + ar(p) + '</button>';
    });
    html += '</div></div>';

    html += '<div class="hint" style="margin:10px 0 14px">' +
      (s.done ? 'المصحف كامل مقروء. تقدر تبدأ ختمة جديدة من تحت.' :
        'لو مشيت على ' + ar(s.perDay) + ' صفحة في اليوم، تخلص في ' + ar(s.daysLeft) + ' يوم، حوالي ' + ar(s.finish.d) + ' ' + monthName(s.finish.m) + '.') +
      '</div>';

    html += '<div class="opt" data-act="restart"><div class="t">' + (s.done ? 'ختمة جديدة' : 'ابدأ ختمة جديدة من الأول') + '</div><div>↻</div></div>';
    html += '<div class="opt" data-act="off"><div class="t">اقفل ختمتي</div><div>×</div></div>';

    A.openSheet(html);

    document.querySelectorAll('#sheet [data-step]').forEach(function (n) {
      n.addEventListener('click', function () {
        setCursor(w().cursor + (+n.dataset.step));
        sheet();
      });
    });
    document.querySelectorAll('#sheet [data-perday]').forEach(function (n) {
      n.addEventListener('click', function () { w().perDay = +n.dataset.perday; A.save(); sheet(); A.reload(); });
    });
    document.querySelectorAll('#sheet [data-act]').forEach(function (n) {
      n.addEventListener('click', function () {
        var act = n.dataset.act;
        if (act === 'open') {
          A.closeSheet();
          if (window.MiqatQuran && window.MiqatQuran.openPage) window.MiqatQuran.openPage(summary().at);
        }
        if (act === 'setpage') {
          var inp = document.getElementById('ward-page');
          var v = inp ? inp.value : '';
          if (v) { setCursor(v); A.closeSheet(); A.toast('تمام، إنت عند صفحة ' + ar(summary().page)); A.reload(); }
        }
        if (act === 'restart') {
          start(w().perDay); A.closeSheet(); A.toast('ختمة جديدة من أول المصحف'); A.reload();
        }
        if (act === 'off') { stop(); A.closeSheet(); A.reload(); }
      });
    });
  }

  function monthName(m) {
    return ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'][m - 1];
  }

  window.MiqatWard = {
    summary: summary, markPage: markPage, setCursor: setCursor, start: start, stop: stop,
    card: card, bindHome: bindHome, strip: strip, bindStrip: bindStrip, sheet: sheet,
    TOTAL: TOTAL
  };
})();
