/* aT지게차솔리드 — 새 사이트 스크립트 (의존성 없음) */
(function () {
  'use strict';

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  /* ---------------------------------------------------------- 누적 조회수 카운터
     2026-12-18: 옛 atsolid.com 작업사례 229건 조회수 합계(BASE)에서 이어서 올라가게.
     abacus(https://jasoncameron.dev/abacus/) — CORS *, 무료, 키 발급 없음.
     · 사이트 전체(site-views): 모든 페이지를 열 때 1회 → 메인 '누적 조회수' = BASE + 값
     · 작업사례별(case-{num}): 상세 페이지를 열 때 1회 → '조회' = 그 글 기존 조회수 + 값
       (목록 페이지는 API를 229번 부르지 않고, 저장된 기본값 또는 이 브라우저에서 마지막에 본 값을 씀)
     · 실패/차단(광고 차단기·오프라인): 서버가 그린 숫자를 그대로 둔다 */
  var COUNTER_NS = document.body.getAttribute('data-counter-ns') || 'atsolid';
  var COUNTER_TOTAL = document.body.getAttribute('data-counter-total') || 'site-views';
  var COUNTER_API = 'https://abacus.jasoncameron.dev';
  var COUNTER_STORE = 'atsolid.view.';

  function fmtNum(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

  function counterHit(key, done) {
    try {
      var ctrl = (typeof AbortController === 'function') ? new AbortController() : null;
      var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 5000) : null;
      fetch(COUNTER_API + '/hit/' + COUNTER_NS + '/' + key, {
        method: 'GET', cache: 'no-store', signal: ctrl ? ctrl.signal : undefined,
        headers: { 'Accept': 'application/json' }
      }).then(function (r) {
        if (timer) clearTimeout(timer);
        if (!r.ok) throw new Error('http ' + r.status);
        return r.json();
      }).then(function (data) {
        var val = parseInt(data && data.value, 10);
        if (isNaN(val)) return;
        done(val);
      }).catch(function () { if (timer) clearTimeout(timer); /* 서버 숫자 그대로 */ });
    } catch (e) { /* fetch 미지원 브라우저 — 서버 숫자 그대로 */ }
  }

  /* 사이트 전체 — 메인 통계 칸이 있을 때만 그리지만, 세는 건 모든 페이지에서 한다 */
  var viewEl = $('.js-view-count');
  counterHit(COUNTER_TOTAL, function (val) {
    if (!viewEl) return;
    var base = parseInt(viewEl.getAttribute('data-base'), 10) || 0;
    if (base + val > 0) viewEl.textContent = fmtNum(base + val);
  });

  /* 작업사례 상세 — 그 글 조회수 1 증가 */
  var caseEl = $('.js-case-views');
  if (caseEl) {
    var caseNum = caseEl.getAttribute('data-num');
    var caseBase = parseInt(caseEl.getAttribute('data-base'), 10) || 0;
    counterHit('case-' + caseNum, function (val) {
      var num = caseBase + val;
      caseEl.textContent = fmtNum(num);
      try { localStorage.setItem(COUNTER_STORE + caseNum, String(num)); } catch (e) {}
    });
  }

  /* 목록에서 쓸 마지막으로 본 조회수 (네트워크 호출 없이 localStorage만) */
  function cachedViews(num, fallback) {
    try {
      var v = parseInt(localStorage.getItem(COUNTER_STORE + num), 10);
      if (!isNaN(v) && v > 0) return fmtNum(v);
    } catch (e) {}
    return fallback;
  }

  /* ---------------------------------------------------------- sticky header */
  var mast = $('.mast');
  if (mast) {
    var onScroll = function () {
      mast.classList.toggle('is-scrolled', window.pageYOffset > 12);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* ---------------------------------------------------------- mobile drawer */
  var menuBtn = $('.menu-btn');
  var nav = $('#gnb');
  var shade = $('.nav-shade');
  function setMenu(open) {
    if (!nav) return;
    nav.classList.toggle('is-open', open);
    if (shade) shade.classList.toggle('is-on', open);
    if (menuBtn) {
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      menuBtn.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
    }
    document.body.style.overflow = open ? 'hidden' : '';
  }
  if (menuBtn && nav) {
    menuBtn.addEventListener('click', function () { setMenu(!nav.classList.contains('is-open')); });
    if (shade) shade.addEventListener('click', function () { setMenu(false); });
    $$('.nav a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
    var closeBtn = $('.nav-close');
    if (closeBtn) closeBtn.addEventListener('click', function () { setMenu(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) setMenu(false);
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 1060 && nav.classList.contains('is-open')) setMenu(false);
    });
  }

  /* ---------------------------------------------------------- hero slider */
  var stage = $('.hero-stage');
  if (stage) {
    var slides = $$('.hero-slide', stage);
    var dotsBox = $('.hero-dots', stage);
    var cur = 0, timer = null, INTERVAL = 6000, dots = [];

    if (dotsBox) {
      slides.forEach(function (_, i) {
        var b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('aria-label', (i + 1) + '번 배너 보기');
        b.addEventListener('click', function () { go(i, true); });
        dotsBox.appendChild(b);
        dots.push(b);
      });
    }
    function show(i) {
      slides.forEach(function (s, k) {
        s.classList.toggle('is-active', k === i);
        s.setAttribute('aria-hidden', k === i ? 'false' : 'true');
      });
      dots.forEach(function (d, k) { d.classList.toggle('is-active', k === i); });
      cur = i;
    }
    function go(i, manual) {
      show((i + slides.length) % slides.length);
      if (manual) restart();
    }
    function start() { stop(); if (slides.length > 1) timer = setInterval(function () { show((cur + 1) % slides.length); }, INTERVAL); }
    function stop() { if (timer) clearInterval(timer); timer = null; }
    function restart() { stop(); start(); }

    $$('.hero-nav', stage).forEach(function (btn) {
      btn.addEventListener('click', function () {
        go(cur + (btn.classList.contains('prev') ? -1 : 1), true);
      });
    });
    show(0);
    start();
    stage.addEventListener('mouseenter', stop);
    stage.addEventListener('mouseleave', start);
    stage.addEventListener('focusin', stop);
    stage.addEventListener('focusout', start);
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) stop(); else start();
    });

    /* touch swipe */
    var sx = 0, sy = 0;
    stage.addEventListener('touchstart', function (e) {
      sx = e.touches[0].clientX; sy = e.touches[0].clientY;
    }, { passive: true });
    stage.addEventListener('touchend', function (e) {
      var dx = e.changedTouches[0].clientX - sx;
      var dy = e.changedTouches[0].clientY - sy;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) go(cur + (dx < 0 ? 1 : -1), true);
    }, { passive: true });
  }

  /* ---------------------------------------------------------- copy buttons */
  $$('[data-copy]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var val = btn.getAttribute('data-copy');
      var done = function () {
        var old = btn.innerHTML;
        btn.innerHTML = '<span class="copy-msg">복사됨</span>';
        setTimeout(function () { btn.innerHTML = old; }, 1600);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(val).then(done, done);
      } else {
        var ta = document.createElement('textarea');
        ta.value = val; document.body.appendChild(ta); ta.select();
        try { document.execCommand('copy'); } catch (err) {}
        document.body.removeChild(ta); done();
      }
    });
  });

  /* ---------------------------------------------------------- lightbox */
  var lb = $('#lightbox');
  if (lb) {
    var lbImg = $('.lightbox-stage img', lb);
    var lbStage = $('.lightbox-stage', lb);
    var lbTitle = $('.lb-title', lb);
    var lbCount = $('.lb-count', lb);
    var items = [], idx = 0, zoomed = false;

    function paint() {
      var it = items[idx];
      if (!it) return;
      lbImg.src = it.src;
      lbImg.alt = it.title || '';
      lbTitle.textContent = it.title || '';
      lbCount.textContent = items.length > 1 ? (idx + 1) + ' / ' + items.length : '';
      var multi = items.length > 1;
      $$('.lightbox-nav', lb).forEach(function (n) { n.style.display = multi ? '' : 'none'; });
      zoomed = false;
      lbStage.classList.remove('zoomed');
      lbStage.scrollTop = 0; lbStage.scrollLeft = 0;
    }
    function open(list, startIdx) {
      items = list; idx = startIdx || 0;
      lb.classList.add('is-open');
      document.body.style.overflow = 'hidden';
      paint();
    }
    function close() {
      lb.classList.remove('is-open');
      lbImg.removeAttribute('src');
      document.body.style.overflow = '';
    }
    function step(d) {
      if (items.length < 2) return;
      idx = (idx + d + items.length) % items.length;
      paint();
    }
    window.ATSLightbox = { open: open, close: close };

    $('.lb-close', lb).addEventListener('click', close);
    $('.lightbox-nav.prev', lb).addEventListener('click', function () { step(-1); });
    $('.lightbox-nav.next', lb).addEventListener('click', function () { step(1); });
    $('.lb-zoom', lb).addEventListener('click', function () {
      zoomed = !zoomed; lbStage.classList.toggle('zoomed', zoomed);
    });
    lbImg.addEventListener('click', function () {
      zoomed = !zoomed; lbStage.classList.toggle('zoomed', zoomed);
    });
    lb.addEventListener('click', function (e) { if (e.target === lb || e.target === lbStage) close(); });
    document.addEventListener('keydown', function (e) {
      if (!lb.classList.contains('is-open')) return;
      if (e.key === 'Escape') close();
      else if (e.key === 'ArrowLeft') step(-1);
      else if (e.key === 'ArrowRight') step(1);
    });

    $$('.js-zoom').forEach(function (el) {
      el.addEventListener('click', function () {
        open([{ src: el.getAttribute('data-src') || el.currentSrc || el.src, title: el.getAttribute('data-title') || el.alt || '' }], 0);
      });
    });

    $$('[data-gallery]').forEach(function (box) {
      var list = [];
      try { list = JSON.parse(box.getAttribute('data-gallery')); } catch (e) { list = []; }
      if (!list.length) return;
      $$('button[data-idx]', box).forEach(function (btn) {
        btn.addEventListener('click', function () {
          open(list, parseInt(btn.getAttribute('data-idx'), 10) || 0);
        });
      });
    });
  }

  /* ---------------------------------------------------------- cases board */
  var board = $('#caseBoard');
  if (board && window.ATS_CASES) {
    var PER = 12;
    var all = window.ATS_CASES;
    var textMap = window.ATS_CASE_TEXT || null;
    var textSrc = board.getAttribute('data-text-src');
    var tbody = $('tbody', board);
    var pager = $('#casePager');
    var countEl = $('#caseCount');
    var form = $('#caseSearch');
    var selType = form ? $('select', form) : null;
    var inpQ = form ? $('input[type=search]', form) : null;
    var state = { q: '', type: 'all', page: 1 };

    function esc(s) {
      return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
    }
    function readUrl() {
      var p = new URLSearchParams(location.search);
      state.q = (p.get('q') || '').trim();
      state.type = p.get('type') || 'all';
      state.page = Math.max(1, parseInt(p.get('page') || '1', 10) || 1);
      if (selType) selType.value = state.type;
      if (inpQ) inpQ.value = state.q;
    }
    function writeUrl() {
      var p = new URLSearchParams();
      if (state.q) { p.set('q', state.q); p.set('type', state.type); }
      if (state.page > 1) p.set('page', String(state.page));
      var qs = p.toString();
      history.replaceState(null, '', location.pathname + (qs ? '?' + qs : ''));
    }
    function loadText(cb) {
      if (textMap) { cb(); return; }
      var s = document.createElement('script');
      s.src = textSrc;
      s.onload = function () { textMap = window.ATS_CASE_TEXT || {}; cb(); };
      s.onerror = function () { textMap = {}; cb(); };
      document.head.appendChild(s);
    }
    function filtered() {
      if (!state.q) return all.slice();
      var q = state.q.toLowerCase();
      return all.filter(function (row) {
        var text = (textMap && textMap[row.num]) || '';
        if (state.type === 'title') return row.title.toLowerCase().indexOf(q) !== -1;
        if (state.type === 'content') return text.toLowerCase().indexOf(q) !== -1;
        return (row.title + ' ' + text).toLowerCase().indexOf(q) !== -1;
      });
    }
    function render() {
      var rows = filtered();
      var pages = Math.max(1, Math.ceil(rows.length / PER));
      if (state.page > pages) state.page = pages;
      var start = (state.page - 1) * PER;
      var slice = rows.slice(start, start + PER);
      var html = '';
      slice.forEach(function (r) {
        html += '<tr class="' + (r.notice ? 'is-notice' : '') + '">';
        html += '<td>' + (r.notice ? '<span class="badge">공지</span>' : esc(r.no)) + '</td>';
        html += '<td class="subject"><a href="' + r.num + '.html">' + esc(r.title) + '</a>' + (r.photos ? '<span class="ph">사진</span>' : '') + '</td>';
        html += '<td class="date-col">' + esc(r.date) + '</td>';
        html += '<td class="hit-col">' + esc(cachedViews(r.num, r.views)) + '</td>';
        html += '</tr>';
      });
      if (!slice.length) html = '<tr><td colspan="4" class="empty">검색 결과가 없습니다. 다른 검색어로 찾아보세요.</td></tr>';
      tbody.innerHTML = html;
      if (countEl) countEl.innerHTML = '전체 <b>' + rows.length + '</b>건';
      renderPager(pages);
      writeUrl();
    }
    function renderPager(pages) {
      if (!pager) return;
      var p = state.page, html = '';
      function link(n, label, cls) {
        return '<a href="#" class="' + (cls || '') + '" data-page="' + n + '">' + label + '</a>';
      }
      if (pages > 1) {
        if (p > 1) html += link(1, '«', 'nav');
        if (p > 1) html += link(p - 1, '‹ 이전', 'nav');
        var block = Math.floor((p - 1) / 10);
        var from = block * 10 + 1, to = Math.min(pages, block * 10 + 10);
        for (var i = from; i <= to; i++) html += (i === p) ? '<b>' + i + '</b>' : link(i, String(i));
        if (p < pages) html += link(p + 1, '다음 ›', 'nav');
        if (p < pages) html += link(pages, '»', 'nav');
      }
      pager.innerHTML = html;
      $$('a[data-page]', pager).forEach(function (a) {
        a.addEventListener('click', function (e) {
          e.preventDefault();
          state.page = parseInt(a.getAttribute('data-page'), 10) || 1;
          render();
          var top = board.getBoundingClientRect().top + window.pageYOffset - 110;
          window.scrollTo({ top: top, behavior: 'smooth' });
        });
      });
    }
    if (form) {
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        state.q = (inpQ ? inpQ.value : '').trim();
        state.type = selType ? selType.value : 'all';
        state.page = 1;
        if (state.q && (state.type === 'all' || state.type === 'content')) { loadText(render); return; }
        render();
      });
    }
    readUrl();
    if (state.q && (state.type === 'all' || state.type === 'content')) loadText(render); else render();
  }

  /* ---------------------------------------------------------- 2027 새해 인사 팝업 (#newYear2027Popup)
     2027-01-02: 메인 첫 방문 시 자동 표시. 한국시간(KST, +09:00) 기준
       2027-01-01 00:00:00 ~ 2027-02-11 23:59:59 에만 열리고, 2027-02-12 00:00:00 부터는 열리지 않는다.
     '오늘 하루 보지 않기'는 다음 날 0시(KST)까지 localStorage에 기억.
     × · 닫기 · 바깥 어두운 배경 클릭 · Esc 로 닫힌다. */
  var nyPop = $('#newYear2027Popup');
  if (nyPop) {
    var NY_START = Date.parse('2027-01-01T00:00:00+09:00');
    var NY_END = Date.parse('2027-02-11T23:59:59+09:00');
    var NY_KEY = 'atsolid.newYear2027.hideUntil';
    var nyNow = (new Date()).getTime();
    var nyHideUntil = 0;
    try { nyHideUntil = parseInt(localStorage.getItem(NY_KEY) || '0', 10) || 0; } catch (e) {}
    if (nyNow >= NY_START && nyNow <= NY_END && nyHideUntil <= nyNow) {
      nyPop.hidden = false;
      document.documentElement.classList.add('ny-pop-open');
      var closeNyPop = function (rememberToday) {
        nyPop.hidden = true;
        document.documentElement.classList.remove('ny-pop-open');
        if (rememberToday) {
          try {
            // 한국시간 다음 날 0시까지 숨김 (기기 시간대와 무관하게 KST 자정 계산)
            var kst = new Date(nyNow + 9 * 3600 * 1000);
            var until = Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth(), kst.getUTCDate() + 1) - 9 * 3600 * 1000;
            localStorage.setItem(NY_KEY, String(until));
          } catch (e) {}
        }
      };
      $$('[data-ny-close]', nyPop).forEach(function (b) {
        b.addEventListener('click', function () { closeNyPop(false); });
      });
      var nyToday = $('[data-ny-today]', nyPop);
      if (nyToday) nyToday.addEventListener('click', function () { closeNyPop(true); });
      nyPop.addEventListener('click', function (e) {
        if (e.target === nyPop) closeNyPop(false);
      });
      document.addEventListener('keydown', function (e) {
        if (!nyPop.hidden && e.key === 'Escape') closeNyPop(false);
      });
    } else {
      nyPop.hidden = true;
    }
  }

})();
