/* ميقات — Quran: index (surah / juz / bookmarks), search, and the mushaf page reader. */
(function () {
  'use strict';
  var A = window.App;
  var esc = A.esc, el = A.el;
  var Q = null, loading = null;
  var pageKeys = null;

  var qs = { mode: 'list', page: 1, tab: 'surah', q: '', focus: null };

  function ar(n) {
    return String(n).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[+d]; });
  }
  function norm(s) {
    return s.replace(/[\u064B-\u0652\u0670\u06D6-\u06ED\u0640\u06DF-\u06E8]/g, '')
      .replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627')
      .replace(/\u0649/g, '\u064A').replace(/\u0629/g, '\u0647');
  }

  function load() {
    if (Q) return Promise.resolve(Q);
    if (loading) return loading;
    loading = fetch('data/quran.json').then(function (r) { return r.json(); }).then(function (d) {
      Q = d;
      pageKeys = d.pages.map(function (p) { return p[0] * 1000 + p[1]; });
      d.surahs.forEach(function (s) { s._norm = null; });
      window.MiqatQuran = {
        pageInfo: function (p) {
          var pg = Math.min(Math.max(1, p), Q.pages.length);
          var v = versesOnPage(pg)[0];
          return { surah: Q.surahs[v.s - 1].name, s: v.s, a: v.a, juz: juzOfPage(pg) };
        },
        openPage: function (p) {
          qs.mode = 'reader';
          qs.page = Math.min(Math.max(1, p), Q.pages.length);
          A.state.lastPage = qs.page; A.save();
          A.go('quran');
        }
      };
      return Q;
    });
    return loading;
  }

  function pageOf(s, a) {
    var key = s * 1000 + a, lo = 0, hi = pageKeys.length - 1, ans = 0;
    while (lo <= hi) {
      var mid = (lo + hi) >> 1;
      if (pageKeys[mid] <= key) { ans = mid; lo = mid + 1; } else hi = mid - 1;
    }
    return ans + 1;
  }
  function juzOfPage(p) {
    var key = pageKeys[p - 1], j = 1;
    Q.juzs.forEach(function (jz) { if (jz.s * 1000 + jz.a <= key) j = jz.n; });
    return j;
  }
  function versesOnPage(p) {
    var out = [];
    var start = Q.pages[p - 1], end = p < Q.pages.length ? Q.pages[p] : null;
    var s = start[0], a = start[1];
    while (true) {
      if (end && s === end[0] && a === end[1]) break;
      var su = Q.surahs[s - 1];
      if (!su || a > su.ayahs.length) { s++; a = 1; if (s > 114) break; continue; }
      out.push({ s: s, a: a, text: su.ayahs[a - 1] });
      a++;
      if (a > su.ayahs.length) { s++; a = 1; }
      if (s > 114) break;
    }
    return out;
  }

  function isBookmarked(s, a) {
    return A.state.bookmarks.some(function (b) { return b[0] === s && b[1] === a; });
  }
  function toggleBookmark(s, a) {
    var i = -1;
    A.state.bookmarks.forEach(function (b, k) { if (b[0] === s && b[1] === a) i = k; });
    if (i >= 0) { A.state.bookmarks.splice(i, 1); A.toast('اتشالت من علاماتي'); }
    else { A.state.bookmarks.push([s, a]); A.toast('اتحفظت في علاماتي'); }
    A.save();
  }

  /* ---------------- list ---------------- */
  function listView() {
    var box = el('div');
    qs.tab = A.state.quranTab || 'surah';
    box.innerHTML =
      (window.MiqatWard ? window.MiqatWard.strip() : '') +
      '<div class="search-bar"><svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="6.4" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M16 16l4 4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>' +
      '<input id="q-search" placeholder="دوّر في المصحف أو باسم السورة" value="' + esc(qs.q) + '"></div>' +
      '<div class="segmented">' +
      ['surah|السور', 'juz|الأجزاء', 'mark|علاماتي'].map(function (t) {
        var p = t.split('|');
        return '<button data-tab="' + p[0] + '"' + (qs.tab === p[0] ? ' class="on"' : '') + '>' + p[1] + '</button>';
      }).join('') + '</div><div id="q-body"></div>';

    var body = box.querySelector('#q-body');
    var input = box.querySelector('#q-search');

    function renderBody() {
      if (qs.q.trim()) return renderSearch(body, qs.q.trim());
      if (qs.tab === 'surah') {
        var html = '<div class="card flush">';
        Q.surahs.forEach(function (s) {
          html += '<div class="surah-row" data-surah="' + s.n + '"><div class="surah-no">' + ar(s.n) + '</div>' +
            '<div class="surah-main"><div class="surah-name">' + esc(s.name) + '</div>' +
            '<div class="surah-meta">' + (s.rev === 'makkah' ? 'مكية' : 'مدنية') + ' · ' + ar(s.ayahs.length) + ' آية</div></div>' +
            '<div class="surah-go">›</div></div>';
        });
        html += '</div>';
        body.innerHTML = html;
        body.querySelectorAll('[data-surah]').forEach(function (r) {
          r.addEventListener('click', function () { openReader(pageOf(+r.dataset.surah, 1), 'page'); });
        });
      } else if (qs.tab === 'juz') {
        var h2 = '<div class="card flush">';
        Q.juzs.forEach(function (j) {
          var pg = pageOf(j.s, j.a);
          h2 += '<div class="surah-row" data-page="' + pg + '"><div class="surah-no">' + ar(j.n) + '</div>' +
            '<div class="surah-main"><div class="surah-name">الجزء ' + ar(j.n) + '</div>' +
            '<div class="surah-meta">يبدأ من ' + esc(Q.surahs[j.s - 1].name) + ' · آية ' + ar(j.a) + ' · صفحة ' + ar(pg) + '</div></div>' +
            '<div class="surah-go">›</div></div>';
        });
        h2 += '</div>';
        body.innerHTML = h2;
        body.querySelectorAll('[data-page]').forEach(function (r) {
          r.addEventListener('click', function () { openReader(+r.dataset.page, 'page'); });
        });
      } else {
        if (!A.state.bookmarks.length) {
          body.innerHTML = '<div class="card"><div class="hint">مفيش علامات لسه. دوس على أي آية في المصحف وهيترفع لك خيار تحفظها هنا.</div></div>';
          return;
        }
        var h3 = '<div class="card flush">';
        A.state.bookmarks.slice().reverse().forEach(function (b) {
          var su = Q.surahs[b[0] - 1];
          h3 += '<div class="surah-row" data-mark="' + b[0] + ':' + b[1] + '"><div class="surah-no">' + ar(b[0]) + '</div>' +
            '<div class="surah-main"><div class="surah-name">' + esc(su.name) + ' — آية ' + ar(b[1]) + '</div>' +
            '<div class="surah-meta">' + esc(su.ayahs[b[1] - 1].slice(0, 46)) + '…</div></div><div class="surah-go">›</div></div>';
        });
        h3 += '</div>';
        body.innerHTML = h3;
        body.querySelectorAll('[data-mark]').forEach(function (r) {
          r.addEventListener('click', function () {
            var p = r.dataset.mark.split(':').map(Number);
            openReader(pageOf(p[0], p[1]), 'page');
          });
        });
      }
    }

    function renderSearch(host, q) {
      var nq = norm(q);
      var hits = [];
      for (var i = 0; i < Q.surahs.length && hits.length < 80; i++) {
        var s = Q.surahs[i];
        if (norm(s.name).indexOf(nq) >= 0) { hits.push({ s: s.n, a: 0, name: true }); continue; }
        if (!s._norm) s._norm = s.ayahs.map(norm);
        for (var j = 0; j < s._norm.length && hits.length < 80; j++) {
          if (s._norm[j].indexOf(nq) >= 0) hits.push({ s: s.n, a: j + 1 });
        }
      }
      if (!hits.length) { host.innerHTML = '<div class="card"><div class="hint">مفيش نتائج لـ «' + esc(q) + '»</div></div>'; return; }
      var html = '<div class="card">';
      hits.forEach(function (h) {
        if (h.name) {
          html += '<div class="hit-verse" data-s="' + h.s + '" data-a="1"><div class="ref">سورة ' + esc(Q.surahs[h.s - 1].name) + '</div></div>';
        } else {
          html += '<div class="hit-verse" data-s="' + h.s + '" data-a="' + h.a + '"><div class="ref">' + esc(Q.surahs[h.s - 1].name) + ' · ' + ar(h.a) + '</div>' +
            '<div class="txt">' + esc(Q.surahs[h.s - 1].ayahs[h.a - 1]) + '</div></div>';
        }
      });
      html += '</div>';
      host.innerHTML = html;
      host.querySelectorAll('[data-s]').forEach(function (r) {
        r.addEventListener('click', function () { openReader(pageOf(+r.dataset.s, +r.dataset.a), 'page'); });
      });
    }

    input.addEventListener('input', function () {
      qs.q = input.value;
      clearTimeout(input._t);
      input._t = setTimeout(renderBody, 160);
    });
    box.querySelectorAll('[data-tab]').forEach(function (b) {
      b.addEventListener('click', function () {
        qs.tab = b.dataset.tab; qs.q = ''; A.state.quranTab = qs.tab; A.save();
        A.reload();
      });
    });
    document.body.classList.remove('reader');
    renderBody();
    if (window.MiqatWard) window.MiqatWard.bindStrip(box);
    A.setChrome(true);
    A.views._tick = null;
    return box;
  }

  /* ---------------- reader ---------------- */
  function pageHtml(p) {
    var vs = versesOnPage(p);
    var juz = juzOfPage(p);
    var mainSurah = Q.surahs[vs[0].s - 1];
    var html = '<div class="page-head"><span>الجزء ' + ar(juz) + '</span><span>سورة ' + esc(mainSurah.name) + '</span></div>';
    html += '<div class="page-body">';
    var lastS = 0;
    vs.forEach(function (v, vi) {
      if (v.s !== lastS) {
        var su = Q.surahs[v.s - 1];
        if (v.a === 1 && v.s !== 1) {
          if (vi > 0) html += '<span class="surah-band">سورة ' + esc(su.name) + '</span>';
          if (su.bism) html += '<span class="bism">بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ</span>';
        }
        lastS = v.s;
      }
      var mark = '<span class="ayah-mark">' + ar(v.a) + '</span>';
      html += '<span data-v="' + v.s + ':' + v.a + '">' + esc(v.text) + ' ' + mark + ' </span>';
    });
    html += '</div><div class="page-foot"><span class="page-no">' + ar(p) + '</span></div>';
    return html;
  }

  function openReader(p, anim) {
    qs.mode = 'reader';
    qs.page = Math.min(Math.max(1, p), Q.pages.length);
    A.state.lastPage = qs.page; A.save();
    A.reload();
    if (anim) {
      var pg = document.querySelector('.mushaf-page');
      if (pg) pg.classList.add(anim === 'prev' ? 'turn-prev' : 'turn-next');
    }
  }

  function readerView() {
    var box = el('div');
    box.className = 'mushaf-stage';
    var p = qs.page;
    var page = el('div', 'mushaf-page');
    page.innerHTML = pageHtml(p);
    if (window.MiqatWard) window.MiqatWard.markPage(p);
    box.appendChild(page);
    A.setChrome(false);
    document.body.classList.add('reader');
    A.views._tick = null;

    var startX = 0, startY = 0, moved = false, down = false;
    page.addEventListener('touchstart', function (e) {
      down = true; moved = false;
      startX = e.touches[0].clientX; startY = e.touches[0].clientY;
    }, { passive: true });
    page.addEventListener('touchmove', function (e) {
      if (!down) return;
      var dx = e.touches[0].clientX - startX, dy = e.touches[0].clientY - startY;
      if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy)) moved = true;
    }, { passive: true });
    page.addEventListener('touchend', function (e) {
      down = false;
      var t = e.changedTouches[0];
      var dx = t.clientX - startX, dy = t.clientY - startY;
      if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy)) {
        if (dx > 0) turn(1); else turn(-1);
        return;
      }
      if (Math.abs(dx) < 12 && Math.abs(dy) < 12) {
        var v = t.target.closest && t.target.closest('[data-v]');
        if (v) { verseSheet(v.dataset.v); return; }
        var head = t.target.closest && t.target.closest('.page-head');
        if (head) { indexSheet(); return; }
        var foot = t.target.closest && t.target.closest('.page-foot');
        if (foot) { indexSheet(); return; }
      }
    }, { passive: true });

    page.addEventListener('click', function (e) {
      if (e.detail === 0) return;
      if (e.pointerType === 'touch') return;
      var v = e.target.closest('[data-v]');
      if (v) verseSheet(v.dataset.v);
    });

    function turn(dir) {
      var np = qs.page + dir;
      if (np < 1 || np > Q.pages.length) { A.toast(dir > 0 ? 'آخر صفحة' : 'أول صفحة'); return; }
      qs.page = np; A.state.lastPage = np; A.save();
      if (window.MiqatWard) window.MiqatWard.markPage(np);
      var html = pageHtml(np);
      page.innerHTML = html;
      page.classList.remove('turn-next', 'turn-prev');
      void page.offsetWidth;
      page.classList.add(dir > 0 ? 'turn-next' : 'turn-prev');
      window.scrollTo(0, 0);
      if (!qs.hinted) { qs.hinted = true; }
    }
    box._turn = turn;

    /* keyboard for desktop checks */
    function key(e) {
      if (e.key === 'ArrowLeft') turn(1);
      if (e.key === 'ArrowRight') turn(-1);
    }
    if (A.views._keyCleanup) { A.views._keyCleanup(); A.views._keyCleanup = null; }
    document.addEventListener('keydown', key);
    A.views._keyCleanup = function () { document.removeEventListener('keydown', key); };

    var hint = el('div', 'mushaf-hint', 'اسحب الصفحة بإيدك — أو دوس على رقم الآية للعلامات');
    document.body.appendChild(hint);
    setTimeout(function () { hint.style.opacity = '0'; setTimeout(function () { hint.remove(); }, 600); }, 3200);
    return box;
  }

  function verseSheet(ref) {
    var p = ref.split(':').map(Number), s = p[0], a = p[1];
    var su = Q.surahs[s - 1];
    var on = isBookmarked(s, a);
    A.openSheet('<h3>سورة ' + esc(su.name) + ' · آية ' + ar(a) + '</h3>' +
      '<div class="sub">الجزء ' + ar(juzOfPage(pageOf(s, a))) + ' · صفحة ' + ar(pageOf(s, a)) + '</div>' +
      '<div class="hint" style="font-family:var(--quran);font-size:20px;line-height:1.9;margin-bottom:14px">' + esc(su.ayahs[a - 1]) + '</div>' +
      '<div class="opt" data-act="mark"><div class="t">' + (on ? 'شيل من علاماتي' : 'حفظ في علاماتي') + '</div><div>' + (on ? '✓' : '☆') + '</div></div>' +
      '<div class="opt" data-act="copy"><div class="t">نسخ الآية</div><div>⧉</div></div>' +
      '<div class="opt" data-act="surah"><div class="t">روح لأول السورة</div><div>›</div></div>');
    document.querySelectorAll('#sheet [data-act]').forEach(function (n) {
      n.addEventListener('click', function () {
        var act = n.dataset.act;
        A.closeSheet();
        if (act === 'mark') { toggleBookmark(s, a); A.reload(); }
        if (act === 'copy') {
          var txt = su.ayahs[a - 1] + ' — سورة ' + su.name + ' (' + a + ')';
          if (navigator.clipboard) navigator.clipboard.writeText(txt).then(function () { A.toast('اتنسخت'); });
        }
        if (act === 'surah') openReader(pageOf(s, 1), 'page');
      });
    });
  }

  function indexSheet() {
    var html = '<h3>المصحف</h3><div class="sub">صفحة ' + ar(qs.page) + ' من ' + ar(Q.pages.length) + ' · الجزء ' + ar(juzOfPage(qs.page)) + '</div>';
    html += '<div class="opt" data-idx="list"><div class="t">فهرس السور والأجزاء</div><div>›</div></div>';
    html += '<div class="opt" data-idx="first"><div class="t">الصفحة الأولى</div><div>١</div></div>';
    html += '<div class="opt" data-idx="lastread"><div class="t">آخر صفحة وقفت عندها</div><div>' + ar(A.state.lastPage) + '</div></div>';
    A.openSheet(html);
    document.querySelectorAll('#sheet [data-idx]').forEach(function (n) {
      n.addEventListener('click', function () {
        A.closeSheet();
        if (n.dataset.idx === 'list') { qs.mode = 'list'; A.reload(); }
        if (n.dataset.idx === 'first') openReader(1, 'prev');
        if (n.dataset.idx === 'lastread') openReader(A.state.lastPage, 'page');
      });
    });
  }

  A.views.quran = function () {
    var box = el('div');
    if (!Q) {
      box.innerHTML = '<div class="card"><div class="hint">بجهّز المصحف…</div></div>';
      load().then(function () { A.reload(); }).catch(function () {
        box.innerHTML = '<div class="card"><div class="hint">مقدرتش أفتح نص المصحف. جرّب تقفل التطبيق وتفتحه تاني.</div></div>';
      });
      return box;
    }
    if (qs.mode === 'reader') return readerView();
    return listView();
  };

  A.views._onShow = function (name) {
    if (name !== 'quran') {
      if (A.views._keyCleanup) { A.views._keyCleanup(); A.views._keyCleanup = null; }
      if (qs.mode === 'reader') { qs.mode = 'list'; }
      document.body.classList.remove('reader');
      A.setChrome(true);
    }
  };

  load().catch(function () { });
})();
