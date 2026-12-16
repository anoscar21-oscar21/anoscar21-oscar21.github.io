/* 에이티지게차솔리드 — static site script (no dependencies) */
(function () {
  'use strict';

  /* ---------- mobile menu ---------- */
  var menuBtn = document.querySelector('.menu-btn');
  var gnb = document.querySelector('.gnb');
  if (menuBtn && gnb) {
    menuBtn.addEventListener('click', function () {
      var open = gnb.classList.toggle('is-open');
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  }

  /* ---------- hero slider ---------- */
  var heroStage = document.querySelector('.hero-stage');
  if (heroStage) {
    var slides = Array.prototype.slice.call(heroStage.querySelectorAll('.hero-slide'));
    var dotsBox = document.querySelector('.hero-dots');
    var cur = 0, timer = null, INTERVAL = 5000;
    var dots = [];
    if (dotsBox) {
      slides.forEach(function (_, i) {
        var b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('aria-label', (i + 1) + '번 배너');
        b.addEventListener('click', function () { go(i, true); });
        dotsBox.appendChild(b);
        dots.push(b);
      });
    }
    function show(i) {
      slides.forEach(function (s, k) { s.classList.toggle('is-active', k === i); });
      dots.forEach(function (d, k) { d.classList.toggle('is-active', k === i); });
      cur = i;
    }
    function go(i, manual) {
      show((i + slides.length) % slides.length);
      if (manual) restart();
    }
    function start() { stop(); timer = setInterval(function () { show((cur + 1) % slides.length); }, INTERVAL); }
    function stop() { if (timer) clearInterval(timer); timer = null; }
    function restart() { stop(); start(); }
    var prevBtn = heroStage.querySelector('.hero-nav.prev');
    var nextBtn = heroStage.querySelector('.hero-nav.next');
    if (prevBtn) prevBtn.addEventListener('click', function () { go(cur - 1, true); });
    if (nextBtn) nextBtn.addEventListener('click', function () { go(cur + 1, true); });
    if (slides.length > 1) {
      show(0); start();
      heroStage.addEventListener('mouseenter', stop);
      heroStage.addEventListener('mouseleave', start);
      heroStage.addEventListener('focusin', stop);
      heroStage.addEventListener('focusout', start);
    }
  }

  /* ---------- lightbox ---------- */
  var lb = document.getElementById('lightbox');
  if (lb) {
    var lbImg = lb.querySelector('.lightbox-stage img');
    var lbStage = lb.querySelector('.lightbox-stage');
    var lbTitle = lb.querySelector('.lb-title');
    var lbCount = lb.querySelector('.lb-count');
    var items = [], idx = 0, zoomed = false;

    function paint() {
      var it = items[idx];
      if (!it) return;
      lbImg.src = it.src;
      lbImg.alt = it.title || '';
      lbTitle.textContent = it.title || '';
      lbCount.textContent = items.length > 1 ? (idx + 1) + ' / ' + items.length : '';
      var hasNav = items.length > 1;
      lb.querySelector('.lightbox-nav.prev').style.display = hasNav ? '' : 'none';
      lb.querySelector('.lightbox-nav.next').style.display = hasNav ? '' : 'none';
      zoomed = false; lbStage.classList.remove('zoomed'); lbStage.scrollTop = 0; lbStage.scrollLeft = 0;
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

    lb.querySelector('.lb-close').addEventListener('click', close);
    lb.querySelector('.lightbox-nav.prev').addEventListener('click', function () { step(-1); });
    lb.querySelector('.lightbox-nav.next').addEventListener('click', function () { step(1); });
    lb.querySelector('.lb-zoom').addEventListener('click', function () {
      zoomed = !zoomed;
      lbStage.classList.toggle('zoomed', zoomed);
    });
    lbImg.addEventListener('click', function () {
      zoomed = !zoomed;
      lbStage.classList.toggle('zoomed', zoomed);
    });
    lb.addEventListener('click', function (e) { if (e.target === lb || e.target === lbStage) close(); });
    document.addEventListener('keydown', function (e) {
      if (!lb.classList.contains('is-open')) return;
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') step(-1);
      if (e.key === 'ArrowRight') step(1);
    });

    /* single chart images */
    Array.prototype.forEach.call(document.querySelectorAll('.js-zoom'), function (el) {
      el.addEventListener('click', function () {
        open([{ src: el.getAttribute('data-src') || el.currentSrc || el.src, title: el.getAttribute('data-title') || el.alt || '' }], 0);
      });
    });

    /* photo galleries: container[data-gallery] = JSON [{src,title}] */
    Array.prototype.forEach.call(document.querySelectorAll('[data-gallery]'), function (box) {
      var list = [];
      try { list = JSON.parse(box.getAttribute('data-gallery')); } catch (e) { list = []; }
      if (!list.length) return;
      Array.prototype.forEach.call(box.querySelectorAll('button[data-idx]'), function (btn) {
        btn.addEventListener('click', function () { open(list, parseInt(btn.getAttribute('data-idx'), 10) || 0); });
      });
    });
  }

  /* ---------- cases board ---------- */
  var board = document.getElementById('caseBoard');
  if (board && window.ATS_CASES) {
    var PER = 12;
    var all = window.ATS_CASES;
    var textMap = window.ATS_CASE_TEXT || null;
    var textSrc = board.getAttribute('data-text-src');
    var tbody = board.querySelector('tbody');
    var pager = document.getElementById('casePager');
    var countEl = document.getElementById('caseCount');
    var form = document.getElementById('caseSearch');
    var selType = form ? form.querySelector('select') : null;
    var inpQ = form ? form.querySelector('input[type=search]') : null;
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
        if (state.type === 'title') return row.title.toLowerCase().indexOf(q) !== -1;
        var t = (row.title + ' ' + ((textMap && textMap[row.num]) || '')).toLowerCase();
        if (state.type === 'content') return ((textMap && textMap[row.num]) || '').toLowerCase().indexOf(q) !== -1;
        return t.indexOf(q) !== -1;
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
        html += '<td class="hit-col">' + esc(r.views) + '</td>';
        html += '</tr>';
      });
      if (!slice.length) html = '<tr><td colspan="4" class="empty">검색 결과가 없습니다.</td></tr>';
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
        if (p > 1) html += link(1, '« 맨앞', 'nav');
        if (p > 1) html += link(p - 1, '‹ 이전', 'nav');
        var block = Math.floor((p - 1) / 10);
        var from = block * 10 + 1, to = Math.min(pages, block * 10 + 10);
        for (var i = from; i <= to; i++) {
          html += (i === p) ? '<b>' + i + '</b>' : link(i, String(i));
        }
        if (p < pages) html += link(p + 1, '다음 ›', 'nav');
        if (p < pages) html += link(pages, '맨끝 »', 'nav');
      }
      pager.innerHTML = html;
      Array.prototype.forEach.call(pager.querySelectorAll('a[data-page]'), function (a) {
        a.addEventListener('click', function (e) {
          e.preventDefault();
          state.page = parseInt(a.getAttribute('data-page'), 10) || 1;
          render();
          var top = board.getBoundingClientRect().top + window.pageYOffset - 90;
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
        if (state.q && (state.type === 'all' || state.type === 'content')) {
          loadText(render); return;
        }
        render();
      });
    }
    readUrl();
    if (state.q && (state.type === 'all' || state.type === 'content')) loadText(render); else render();
  }
})();
