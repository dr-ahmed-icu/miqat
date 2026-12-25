/* Miqat — prayer time calculation (device-side astronomy, no network).
   Based on the standard PrayTimes algorithm (Hamid Zarrabi-Zadeh), reimplemented. */
(function (global) {
  'use strict';
  var DEG = Math.PI / 180;
  function sin(d) { return Math.sin(d * DEG); }
  function cos(d) { return Math.cos(d * DEG); }
  function tan(d) { return Math.tan(d * DEG); }
  function asin(x) { return Math.asin(x) / DEG; }
  function acos(x) { return Math.acos(x) / DEG; }
  function atan2(y, x) { return Math.atan2(y, x) / DEG; }
  function acot(x) { return Math.atan(1 / x) / DEG; }
  function fixAngle(a) { return ((a % 360) + 360) % 360; }
  function fixHour(h) { return ((h % 24) + 24) % 24; }

  var METHODS = {
    egypt:   { id: 'egypt',   name: 'الهيئة المصرية العامة للمساحة', fajr: 19.5, isha: 17.5, asr: 1 },
    umm:     { id: 'umm',     name: 'أم القرى — مكة المكرمة',          fajr: 18.5, isha: 90,   asr: 1, ishaInterval: true },
    mwl:     { id: 'mwl',     name: 'رابطة العالم الإسلامي',          fajr: 18,   isha: 17,   asr: 1 },
    isna:    { id: 'isna',    name: 'أمريكا الشمالية (ISNA)',         fajr: 15,   isha: 15,   asr: 1 },
    karachi: { id: 'karachi', name: 'جامعة العلوم الإسلامية بكراتشي', fajr: 18,   isha: 18,   asr: 1 },
    dubai:   { id: 'dubai',   name: 'الإمارات العربية المتحدة',       fajr: 18.2, isha: 18.2, asr: 1 }
  };

  function julian(y, m, d) {
    if (m <= 2) { y -= 1; m += 12; }
    var A = Math.floor(y / 100);
    var B = 2 - A + Math.floor(A / 4);
    return Math.floor(365.25 * (y + 4716)) + Math.floor(30.6001 * (m + 1)) + d + B - 1524.5;
  }

  function sunPosition(jd) {
    var D = jd - 2451545.0;
    var g = fixAngle(357.529 + 0.98560028 * D);
    var q = fixAngle(280.459 + 0.98564736 * D);
    var L = fixAngle(q + 1.915 * sin(g) + 0.020 * sin(2 * g));
    var e = 23.439 - 0.00000036 * D;
    var RA = atan2(cos(e) * sin(L), cos(L)) / 15;
    var eqt = q / 15 - fixHour(RA);
    var decl = asin(sin(e) * sin(L));
    return { decl: decl, eqt: eqt };
  }

  /* Returns prayer times as UTC hours (0..24+) for the local calendar date given.
     o = { lat, lng, y, m, d, offsetHours (local timezone offset east of UTC), method } */
  function compute(o) {
    var method = typeof o.method === 'string' ? METHODS[o.method] : (o.method || METHODS.egypt);
    if (!method) method = METHODS.egypt;
    var lat = o.lat, lng = o.lng;
    var jdBase = julian(o.y, o.m, o.d) - lng / (15 * 24);

    function noon(time) {
      var sp = sunPosition(jdBase + (time || 0) / 24);
      return fixHour(12 - sp.eqt) - lng / 15; /* UTC hours */
    }
    function angleTime(angle, direction, guess) {
      var t = guess || 12;
      var out = null;
      for (var i = 0; i < 3; i++) {
        var sp = sunPosition(jdBase + t / 24);
        var c = (-sin(angle) - sin(sp.decl) * sin(lat)) / (cos(sp.decl) * cos(lat));
        if (c > 1 || c < -1) { out = null; break; }
        out = noon(t) + (direction === 'ccw' ? -1 : 1) * acos(c) / 15;
        t = out;
      }
      return out;
    }

    var noonUTC = noon(12);
    var fajr = angleTime(method.fajr, 'ccw', 6);
    var sunrise = angleTime(0.833, 'ccw', 6);
    var sunset = angleTime(0.833, 'cw', 18);
    var maghrib = sunset;
    var isha = method.ishaInterval ? maghrib + method.isha / 60 : angleTime(method.isha, 'cw', 18);
    var asrAngle = -acot(method.asr + tan(Math.abs(lat - sunPosition(jdBase).decl)));
    var asr = angleTime(asrAngle, 'cw', 15);

    /* High-latitude fallback: if a twilight angle never reaches the horizon,
       split the night in sevenths instead of returning nothing. */
    if (fajr == null || isha == null) {
      var night = fixHour(sunrise + 24 - sunset);
      if (fajr == null) fajr = sunrise - night / 7;
      if (isha == null) isha = sunset + night / 7;
    }

    return {
      fajr: fajr, sunrise: sunrise, dhuhr: noonUTC, asr: asr,
      maghrib: maghrib, isha: isha, method: method
    };
  }

  /* Convert a UTC hour (possibly out of 0..24 range) plus local calendar date into a Date instant. */
  function toInstant(y, m, d, utcHours) {
    return new Date(Date.UTC(y, m - 1, d, 0, 0, 0) + utcHours * 3600000);
  }


  /* Solar altitude/azimuth for a moment in time — drives the sky palette. */
  function solar(lat, lng, when) {
    var n = when.getTime() / 86400000 + 2440587.5 - 2451545.0;
    var L = fixAngle(280.460 + 0.9856474 * n);
    var g = fixAngle(357.528 + 0.9856003 * n);
    var lambda = fixAngle(L + 1.915 * sin(g) + 0.020 * sin(2 * g));
    var eps = 23.439 - 0.0000004 * n;
    var ra = atan2(cos(eps) * sin(lambda), cos(lambda));
    var dec = asin(sin(eps) * sin(lambda));
    var gmst = 18.697374558 + 24.06570982441908 * n;
    var lst = fixHour(gmst + lng / 15);
    var H = fixAngle(lst * 15 - ra);
    var alt = asin(sin(lat) * sin(dec) + cos(lat) * cos(dec) * cos(H));
    var az = fixAngle(atan2(sin(H), cos(H) * sin(lat) - tan(dec) * cos(lat)) + 180);
    return { alt: alt, az: az, dec: dec };
  }

  var api = { METHODS: METHODS, compute: compute, toInstant: toInstant, sunPosition: sunPosition, solar: solar };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.MiqatPrayer = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
