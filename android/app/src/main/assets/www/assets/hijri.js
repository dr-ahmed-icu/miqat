/* Miqat — Hijri (Umm al-Qura) conversion. Table loaded by data/hijri.js. */
(function (global) {
  'use strict';
  var D = global.MIQAT_HIJRI;
  var MONTHS = ['محرم', 'صفر', 'ربيع الأول', 'ربيع الآخر', 'جمادى الأولى', 'جمادى الآخرة',
    'رجب', 'شعبان', 'رمضان', 'شوال', 'ذو القعدة', 'ذو الحجة'];
  var WEEKDAYS = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
  var GREG_MONTHS = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو',
    'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];

  var cum = null;
  function table() {
    if (!cum) {
      cum = [D.baseMjdn];
      for (var i = 0; i < D.months.length; i++) cum.push(cum[cum.length - 1] + D.months[i]);
    }
    return cum;
  }

  function g2jdn(y, m, d) {
    var a = Math.floor((14 - m) / 12);
    var y2 = y + 4800 - a;
    var m2 = m + 12 * a - 3;
    return d + Math.floor((153 * m2 + 2) / 5) + 365 * y2 + Math.floor(y2 / 4) -
      Math.floor(y2 / 100) + Math.floor(y2 / 400) - 32045;
  }

  function jdn2g(jdn) {
    var a = jdn + 32044;
    var b = Math.floor((4 * a + 3) / 146097);
    var c = a - Math.floor(146097 * b / 4);
    var dd = Math.floor((4 * c + 3) / 1461);
    var e = c - Math.floor(1461 * dd / 4);
    var mm = Math.floor((5 * e + 2) / 153);
    return {
      y: 100 * b + dd - 4800 + Math.floor(mm / 10),
      m: mm + 3 - 12 * Math.floor(mm / 10),
      d: e - Math.floor((153 * mm + 2) / 5) + 1
    };
  }

  function toHijri(y, m, d) {
    var mjdn = g2jdn(y, m, d) - 2400000;
    var t = table();
    if (mjdn < t[0] || mjdn >= t[t.length - 1]) return null;
    var lo = 0, hi = t.length - 1;
    while (hi - lo > 1) {
      var mid = (lo + hi) >> 1;
      if (t[mid] <= mjdn) lo = mid; else hi = mid;
    }
    var totalMonths = lo + 1 + 16260;
    var cYears = Math.floor((totalMonths - 1) / 12);
    return {
      y: cYears + 1,
      m: totalMonths - 12 * cYears,
      d: mjdn - t[lo] + 1,
      monthName: MONTHS[totalMonths - 12 * cYears - 1],
      daysInMonth: t[lo + 1] - t[lo]
    };
  }

  function toGregorian(hy, hm, hd) {
    var t = table();
    var idx = (hy - D.startYear) * 12 + (hm - 1);
    if (idx < 0 || idx >= D.months.length) return null;
    var mjdn = t[idx] + hd - 1;
    return jdn2g(mjdn + 2400000);
  }

  function daysInHijriMonth(hy, hm) {
    var idx = (hy - D.startYear) * 12 + (hm - 1);
    if (idx < 0 || idx >= D.months.length) return 30;
    return D.months[idx];
  }

  var api = {
    MONTHS: MONTHS, WEEKDAYS: WEEKDAYS, GREG_MONTHS: GREG_MONTHS,
    toHijri: toHijri, toGregorian: toGregorian, daysInHijriMonth: daysInHijriMonth,
    g2jdn: g2jdn, jdn2g: jdn2g
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.MiqatHijri = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
