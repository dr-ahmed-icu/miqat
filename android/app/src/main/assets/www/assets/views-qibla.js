/* ميقات — qibla view: bearing + live compass with a plain fallback. */
(function () {
  'use strict';
  var A = window.App;
  var esc = A.esc, el = A.el;
  var KAABA = { lat: 21.4225, lng: 39.8262 };

  function bearing(lat, lng) {
    var D = Math.PI / 180;
    var p1 = lat * D, p2 = KAABA.lat * D, dl = (KAABA.lng - lng) * D;
    var y = Math.sin(dl);
    var x = Math.cos(p1) * Math.tan(p2) - Math.sin(p1) * Math.cos(dl);
    return (Math.atan2(y, x) / D + 360) % 360;
  }
  function distance(lat, lng) {
    var R = 6371, D = Math.PI / 180;
    var dLat = (KAABA.lat - lat) * D, dLng = (KAABA.lng - lng) * D;
    var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat * D) * Math.cos(KAABA.lat * D) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
    return Math.round(2 * R * Math.asin(Math.sqrt(a)));
  }

  var compass = { heading: null, listening: false, started: false, stop: null };

  function dialSvg(qb) {
    var s = [];
    var C = 160, R = 138;
    s.push('<svg viewBox="0 0 320 320" aria-label="بوصلة القبلة">');
    s.push('<g id="q-dial">');
    s.push('<circle cx="160" cy="160" r="' + (R - 10) + '" fill="none" stroke="var(--line)" stroke-width="1"/>');
    for (var a = 0; a < 360; a += 5) {
      var major = a % 30 === 0;
      var len = major ? 12 : 6;
      var rad = (a - 90) * Math.PI / 180;
      var x1 = 160 + Math.cos(rad) * (R - 10), y1 = 160 + Math.sin(rad) * (R - 10);
      var x2 = 160 + Math.cos(rad) * (R - 10 - len), y2 = 160 + Math.sin(rad) * (R - 10 - len);
      s.push('<line x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) +
        '" stroke="var(--text)" stroke-opacity="' + (major ? .45 : .2) + '" stroke-width="' + (major ? 1.4 : .8) + '"/>');
    }
    /* cardinal words */
    var card = [['ش', 0], ['ق', 90], ['ج', 180], ['غ', 270]];
    var full = { 0: 'شمال', 90: 'شرق', 180: 'جنوب', 270: 'غرب' };
    card.forEach(function (c) {
      var rad = (c[1] - 90) * Math.PI / 180;
      var x = 160 + Math.cos(rad) * (R - 40), y = 160 + Math.sin(rad) * (R - 40);
      s.push('<text x="' + x.toFixed(1) + '" y="' + (y + 5).toFixed(1) + '" text-anchor="middle" font-family="Reem Kufi,sans-serif" font-size="15" fill="var(--text)" fill-opacity=".85">' + c[0] + '</text>');
      var x2 = 160 + Math.cos(rad) * (R - 58), y2 = 160 + Math.sin(rad) * (R - 58);
      s.push('<text x="' + x2.toFixed(1) + '" y="' + (y2 + 4).toFixed(1) + '" text-anchor="middle" font-size="9" fill="var(--muted)">' + full[c[1]] + '</text>');
    });

    /* qibla needle */
    var qrad = (qb - 90) * Math.PI / 180;
    var tipX = 160 + Math.cos(qrad) * 108, tipY = 160 + Math.sin(qrad) * 108;
    var leftX = 160 + Math.cos(qrad - Math.PI / 2) * 9, leftY = 160 + Math.sin(qrad - Math.PI / 2) * 9;
    var rightX = 160 + Math.cos(qrad + Math.PI / 2) * 9, rightY = 160 + Math.sin(qrad + Math.PI / 2) * 9;
    var baseX = 160 - Math.cos(qrad) * 14, baseY = 160 - Math.sin(qrad) * 14;
    s.push('<polygon points="' + tipX.toFixed(1) + ',' + tipY.toFixed(1) + ' ' + leftX.toFixed(1) + ',' + leftY.toFixed(1) + ' ' + baseX.toFixed(1) + ',' + baseY.toFixed(1) + ' ' + rightX.toFixed(1) + ',' + rightY.toFixed(1) + '" fill="var(--accent2)" fill-opacity=".92"/>');
    /* kaaba marker */
    var kx = 160 + Math.cos(qrad) * (R - 26), ky = 160 + Math.sin(qrad) * (R - 26);
    s.push('<g transform="translate(' + kx.toFixed(1) + ',' + ky.toFixed(1) + ')">');
    s.push('<rect x="-9" y="-9" width="18" height="18" rx="2.5" fill="var(--bg1)" stroke="var(--accent2)" stroke-width="1.3"/>');
    s.push('<rect x="-9" y="-3" width="18" height="3" fill="var(--accent2)" opacity=".85"/>');
    s.push('</g>');
    s.push('<circle cx="160" cy="160" r="7" fill="var(--accent2)" opacity=".9"/>');
    s.push('<circle cx="160" cy="160" r="16" fill="none" stroke="var(--accent2)" stroke-opacity=".35"/>');
    s.push('</g>');
    s.push('</svg>');
    return s.join('');
  }

  function startSensor(onChange) {
    if (compass.started) return;
    compass.started = true;
    function handler(e) {
      var h = null;
      if (typeof e.webkitCompassHeading === 'number' && !isNaN(e.webkitCompassHeading)) h = e.webkitCompassHeading;
      else if (e.absolute && typeof e.alpha === 'number') h = (360 - e.alpha) % 360;
      else if (typeof e.alpha === 'number' && e.type === 'deviceorientationabsolute') h = (360 - e.alpha) % 360;
      if (h == null) return;
      compass.heading = h;
      onChange(h);
    }
    window.addEventListener('deviceorientationabsolute', handler, true);
    window.addEventListener('deviceorientation', handler, true);
    compass.stop = function () {
      window.removeEventListener('deviceorientationabsolute', handler, true);
      window.removeEventListener('deviceorientation', handler, true);
      compass.started = false;
    };
  }

  function requestPermission() {
    return new Promise(function (resolve) {
      if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
        DeviceOrientationEvent.requestPermission().then(function (r) { resolve(r === 'granted'); }).catch(function () { resolve(false); });
      } else resolve(true);
    });
  }

  A.views.qibla = function () {
    var box = el('div');
    var city = A.state.city;
    var qb = bearing(city.lat, city.lng);
    var dist = distance(city.lat, city.lng);

    box.innerHTML =
      '<div class="card">' +
      '<div class="card-title">اتجاه القبلة<span class="small">' + esc(city.name) + '</span></div>' +
      '<div class="compass-wrap" id="compass">' + dialSvg(qb) + '</div>' +
      '<div class="qibla-read"><div class="qibla-deg">' + Math.round(qb) + '<span>°</span></div>' +
      '<div class="qibla-cap">من الشمال الحقيقي نحو الكعبة</div>' +
      '<div class="qibla-status" id="q-status">البوصلة بتشتغل لما تسمح للمتصفح بالوصول للحساس</div></div>' +
      '</div>' +
      '<div class="card flush"><div class="rows">' +
      '<div class="row"><div class="row-main"><div class="row-name">المسافة للكعبة</div></div><div class="row-time">' + dist + ' كم</div></div>' +
      '<div class="row"><div class="row-main"><div class="row-name">إحداثيات المكان</div><div class="row-note">' + city.lat.toFixed(4) + '° , ' + city.lng.toFixed(4) + '°</div></div></div>' +
      '</div></div>' +
      '<div class="card"><div class="hint">لو البوصلة بتلف غلط أو ثابتة، حرّك الموبايل على شكل ٨ مرة واحدة. الرقم اللي فوق ( ' + Math.round(qb) + '° ) صح في كل الحالات، وهو اللي تستخدمه لو الحساس مش متاح.</div></div>';

    var status = box.querySelector('#q-status');
    var dial = box.querySelector('#q-dial');

    function rotate(h) {
      if (dial) dial.setAttribute('transform', 'rotate(' + (-h).toFixed(1) + ' 160 160)');
      if (status) {
        status.className = 'qibla-status ok';
        status.textContent = 'البوصلة شغالة · اتجاه الموبايل ' + Math.round(h) + '°';
      }
    }

    requestPermission().then(function (ok) {
      if (!ok) {
        status.className = 'qibla-status warn';
        status.textContent = 'المتصفح رفض الوصول للحساس. استخدم الرقم ' + Math.round(qb) + '° من الشمال.';
        return;
      }
      startSensor(rotate);
      setTimeout(function () {
        if (compass.heading == null && status && status.className.indexOf('warn') < 0) {
          status.className = 'qibla-status warn';
          status.textContent = 'مفيش حساس اتجاه متاح على الجهاز. استخدم الرقم ' + Math.round(qb) + '° من الشمال.';
        }
      }, 1600);
    });

    A.views._qiblaStop = function () { if (compass.stop) compass.stop(); };
    A.views._tick = null;
    return box;
  };
})();
