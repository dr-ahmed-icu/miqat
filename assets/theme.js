/* ميقات — sky theme. The palette follows the real sun at the chosen place right now. */
(function () {
  'use strict';

  var P = {
    night: {
      bg1: '#050a15', bg2: '#0b1426', text: '#e9eefb', muted: '#8b9bb8',
      line: 'rgba(255,255,255,.10)', surface: 'rgba(255,255,255,.055)', surface2: 'rgba(255,255,255,.09)',
      accent: '#93b4f2', accent2: '#cddbf9', glow: 'rgba(120,160,240,.20)', dark: true
    },
    predawn: {
      bg1: '#1b2438', bg2: '#3a4a63', text: '#eef3fa', muted: '#b3c0d2',
      line: 'rgba(255,255,255,.13)', surface: 'rgba(255,255,255,.07)', surface2: 'rgba(255,255,255,.11)',
      accent: '#f3c99a', accent2: '#ffe3bd', glow: 'rgba(243,201,154,.20)', dark: true
    },
    dawn: {
      bg1: '#4b5b73', bg2: '#8b9db4', text: '#f6f9fd', muted: '#d6dfea',
      line: 'rgba(255,255,255,.20)', surface: 'rgba(255,255,255,.12)', surface2: 'rgba(255,255,255,.17)',
      accent: '#ffe0b0', accent2: '#fff2da', glow: 'rgba(255,224,176,.26)', dark: true
    },
    sunrise: {
      bg1: '#d58a5d', bg2: '#f7c79b', text: '#2a1a10', muted: '#6b4a33',
      line: 'rgba(60,30,10,.14)', surface: 'rgba(255,255,255,.40)', surface2: 'rgba(255,255,255,.55)',
      accent: '#8f3f12', accent2: '#5d2708', glow: 'rgba(255,190,130,.45)', dark: false
    },
    day: {
      bg1: '#dfeaf4', bg2: '#ffffff', text: '#0f1d2b', muted: '#5a6b7d',
      line: 'rgba(15,35,60,.10)', surface: 'rgba(255,255,255,.78)', surface2: 'rgba(255,255,255,.95)',
      accent: '#1f6fb2', accent2: '#0d4d86', glow: 'rgba(120,180,240,.35)', dark: false
    },
    sunset: {
      bg1: '#e08a4a', bg2: '#f9c98f', text: '#2b1a0d', muted: '#6d4728',
      line: 'rgba(70,35,10,.14)', surface: 'rgba(255,255,255,.38)', surface2: 'rgba(255,255,255,.54)',
      accent: '#9c3d12', accent2: '#6d2807', glow: 'rgba(255,170,100,.45)', dark: false
    },
    dusk: {
      bg1: '#2a2447', bg2: '#5b4468', text: '#f7eefb', muted: '#c9b9d6',
      line: 'rgba(255,255,255,.14)', surface: 'rgba(255,255,255,.08)', surface2: 'rgba(255,255,255,.12)',
      accent: '#ffcf9b', accent2: '#ffe6c7', glow: 'rgba(255,207,155,.22)', dark: true
    },
    twilight: {
      bg1: '#0d1226', bg2: '#232a48', text: '#eef0fb', muted: '#a5adc9',
      line: 'rgba(255,255,255,.11)', surface: 'rgba(255,255,255,.06)', surface2: 'rgba(255,255,255,.10)',
      accent: '#b9a4ea', accent2: '#d8ccf6', glow: 'rgba(150,130,220,.20)', dark: true
    }
  };

  var STOPS = [
    { max: -13, key: 'night' },
    { max: -6, key: 'twilight' },
    { max: -1.5, key: 'dusk' },
    { max: 3, key: 'dawn' },
    { max: 9, key: 'sunrise' },
    { max: 32, key: 'day' },
    { max: 90, key: 'day' }
  ];

  function pick(alt, rising) {
    if (alt >= 32) return 'day';
    if (alt >= 9) return rising ? 'dawn' : 'sunset';           /* bright but low sun */
    if (alt >= 3) return rising ? 'sunrise' : 'sunset';
    if (alt >= -1.5) return rising ? 'dawn' : 'sunset';
    if (alt >= -6) return rising ? 'predawn' : 'dusk';
    if (alt >= -13) return 'twilight';
    return 'night';
  }

  function apply(theme, phase) {
    var r = document.documentElement;
    r.style.setProperty('--bg1', theme.bg1);
    r.style.setProperty('--bg2', theme.bg2);
    r.style.setProperty('--text', theme.text);
    r.style.setProperty('--muted', theme.muted);
    r.style.setProperty('--line', theme.line);
    r.style.setProperty('--surface', theme.surface);
    r.style.setProperty('--surface2', theme.surface2);
    r.style.setProperty('--accent', theme.accent);
    r.style.setProperty('--accent2', theme.accent2);
    r.style.setProperty('--glow', theme.glow);
    r.setAttribute('data-tone', theme.dark ? 'dark' : 'light');
    r.setAttribute('data-phase', phase);
    var meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', theme.bg1);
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
