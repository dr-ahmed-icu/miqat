/* ميقات — sky theme. The palette is the real sky over the chosen place, right now. */
(function () {
  'use strict';

  var P = {
    night: {
      z: '#03060f', m: '#081226', h: '#12203a', glow: 'rgba(90,130,220,.10)',
      star: 1, sun: '#eaf1ff', sunGlow: 'rgba(200,220,255,.30)',
      text: '#eaf0fb', muted: '#8ea0bd', line: 'rgba(255,255,255,.11)',
      surface: 'rgba(255,255,255,.06)', surface2: 'rgba(255,255,255,.10)',
      accent: '#93b4f2', accent2: '#cfe0ff', dark: true
    },
    twilight: {
      z: '#070c22', m: '#1a1f42', h: '#3b3358', glow: 'rgba(255,140,100,.16)',
      star: .85, sun: '#ffd9c2', sunGlow: 'rgba(255,180,140,.26)',
      text: '#f0eefb', muted: '#a9a6c6', line: 'rgba(255,255,255,.12)',
      surface: 'rgba(255,255,255,.06)', surface2: 'rgba(255,255,255,.10)',
      accent: '#b9a4ea', accent2: '#d9ccf8', dark: true
    },
    predawn: {
      z: '#16203a', m: '#33445f', h: '#7d8ba1', glow: 'rgba(255,190,150,.34)',
      star: .35, sun: '#ffe3c4', sunGlow: 'rgba(255,205,170,.40)',
      text: '#f6f9fd', muted: '#c2cede', line: 'rgba(255,255,255,.18)',
      surface: 'rgba(255,255,255,.10)', surface2: 'rgba(255,255,255,.16)',
      accent: '#ffd9b0', accent2: '#ffe6c6', dark: true
    },
    dawn: {
      z: '#33506f', m: '#6f8ba9', h: '#d8b79f', glow: 'rgba(255,205,165,.55)',
      star: 0, sun: '#fff1d8', sunGlow: 'rgba(255,225,190,.55)',
      text: '#fbfdff', muted: '#dbe5ef', line: 'rgba(255,255,255,.22)',
      surface: 'rgba(255,255,255,.13)', surface2: 'rgba(255,255,255,.20)',
      accent: '#ffe0b0', accent2: '#ffe6c6', dark: true
    },
    sunrise: {
      z: '#5f86ae', m: '#b98f76', h: '#ffc98b', glow: 'rgba(255,165,85,.65)',
      star: 0, sun: '#fff6dd', sunGlow: 'rgba(255,235,200,.75)',
      text: '#20150c', muted: '#5c4030', line: 'rgba(40,20,8,.14)',
      surface: 'rgba(255,255,255,.30)', surface2: 'rgba(255,255,255,.46)',
      accent: '#8a3a10', accent2: '#8a3a10', dark: false
    },
    day: {
      z: '#7cb0dd', m: '#cfe2f0', h: '#f4f8fb', glow: 'rgba(255,255,255,.55)',
      star: 0, sun: '#fffef5', sunGlow: 'rgba(255,255,245,.75)',
      text: '#0c1a26', muted: '#54677a', line: 'rgba(12,30,50,.12)',
      surface: 'rgba(255,255,255,.55)', surface2: 'rgba(255,255,255,.72)',
      accent: '#145a94', accent2: '#145a94', dark: false
    },
    sunset: {
      z: '#46597f', m: '#a06a55', h: '#ffb06a', glow: 'rgba(255,130,50,.72)',
      star: 0, sun: '#ffe0b0', sunGlow: 'rgba(255,190,120,.75)',
      text: '#1e1208', muted: '#5b3a24', line: 'rgba(50,20,5,.15)',
      surface: 'rgba(255,255,255,.26)', surface2: 'rgba(255,255,255,.40)',
      accent: '#8e3208', accent2: '#8e3208', dark: false
    },
    dusk: {
      z: '#101433', m: '#2d2145', h: '#6d3f58', glow: 'rgba(255,120,90,.26)',
      star: .5, sun: '#ffcfa8', sunGlow: 'rgba(255,170,130,.40)',
      text: '#f8eef7', muted: '#bda9c2', line: 'rgba(255,255,255,.13)',
      surface: 'rgba(255,255,255,.07)', surface2: 'rgba(255,255,255,.12)',
      accent: '#ffcf9b', accent2: '#ffd7b0', dark: true
    }
  };

  function pick(alt, rising) {
    if (alt >= 32) return 'day';
    if (alt >= 9) return rising ? 'dawn' : 'sunset';
    if (alt >= 3) return rising ? 'sunrise' : 'sunset';
    if (alt >= -1.5) return rising ? 'dawn' : 'sunset';
    if (alt >= -6) return rising ? 'predawn' : 'dusk';
    if (alt >= -13) return 'twilight';
    return 'night';
  }

  function apply(t, phase) {
    var r = document.documentElement;
    r.style.setProperty('--sky-z', t.z);
    r.style.setProperty('--sky-m', t.m);
    r.style.setProperty('--sky-h', t.h);
    r.style.setProperty('--sky-glow', t.glow);
    r.style.setProperty('--star-op', String(t.star));
    r.style.setProperty('--sun', t.sun);
    r.style.setProperty('--sun-glow', t.sunGlow);
    r.style.setProperty('--text', t.text);
    r.style.setProperty('--muted', t.muted);
    r.style.setProperty('--line', t.line);
    r.style.setProperty('--surface', t.surface);
    r.style.setProperty('--surface2', t.surface2);
    r.style.setProperty('--accent', t.accent);
    r.style.setProperty('--accent2', t.accent2);
    r.setAttribute('data-tone', t.dark ? 'dark' : 'light');
    r.setAttribute('data-phase', phase);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', t.z);
  }

  function current(lat, lng) {
    var now = new Date();
    var a = window.MiqatPrayer.solar(lat, lng, now);
    var b = window.MiqatPrayer.solar(lat, lng, new Date(now.getTime() + 4 * 60000));
    var rising = b.alt > a.alt;
    var phase = pick(a.alt, rising);
    return { phase: phase, theme: P[phase], alt: a.alt, az: a.az, rising: rising };
  }

  function refresh(lat, lng) {
    var s = current(lat, lng);
    apply(s.theme, s.phase);
    return s;
  }

  window.MiqatTheme = { P: P, pick: pick, apply: apply, current: current, refresh: refresh };
})();
