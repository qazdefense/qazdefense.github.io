(function () {
  'use strict';

  // Шапка: компактнее после прокрутки
  var header = document.querySelector('[data-header]');
  if (header) {
    var onScroll = function () { header.classList.toggle('is-scrolled', window.scrollY > 8); };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  // Мобильное меню
  var burger = document.querySelector('[data-burger]');
  var nav = document.getElementById('nav');
  if (burger && nav) {
    burger.addEventListener('click', function () {
      var open = burger.getAttribute('aria-expanded') !== 'true';
      burger.setAttribute('aria-expanded', String(open));
      nav.classList.toggle('is-open', open);
      document.body.style.overflow = open ? 'hidden' : '';
    });
  }

  // Плавный пересчёт чисел в панели владельца. Итоговое значение уже стоит в HTML.
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  function countUp(panel) {
    if (!panel || reduce) return;
    panel.querySelectorAll('[data-count]').forEach(function (el) {
      var target = parseFloat(el.getAttribute('data-count'));
      var dec = Number(el.getAttribute('data-decimals') || 0);
      var fmt = function (n) { return n.toLocaleString('ru-RU', { minimumFractionDigits: dec, maximumFractionDigits: dec }); };
      var start = null;
      var step = function (t) {
        if (start === null) start = t;
        var p = Math.min((t - start) / 700, 1);
        el.textContent = fmt(target * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(step);
        else el.textContent = fmt(target);
      };
      requestAnimationFrame(step);
    });
  }

  // Вкладки (направления, отрасли, панель владельца)
  document.querySelectorAll('[data-tabs]').forEach(function (root) {
    var tabs = Array.prototype.slice.call(root.querySelectorAll('[role="tab"]'));
    var select = function (tab, focus, quiet) {
      tabs.forEach(function (t) {
        var on = t === tab;
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
        document.getElementById(t.getAttribute('aria-controls')).hidden = !on;
      });
      if (focus) tab.focus();
      countUp(document.getElementById(tab.getAttribute('aria-controls')));
      if (!quiet && tab.scrollIntoView && window.matchMedia('(max-width: 960px)').matches) {
        tab.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'smooth' });
      }
    };
    tabs.forEach(function (tab, i) {
      tab.addEventListener('click', function (e) { select(tab, false, !e.isTrusted); });
      tab.addEventListener('keydown', function (e) {
        var next = null;
        if (e.key === 'ArrowDown' || e.key === 'ArrowRight') next = tabs[(i + 1) % tabs.length];
        if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') next = tabs[(i - 1 + tabs.length) % tabs.length];
        if (e.key === 'Home') next = tabs[0];
        if (e.key === 'End') next = tabs[tabs.length - 1];
        if (next) { e.preventDefault(); select(next, true); }
      });
    });
  });

  // Переходы между разделами главной: боковая навигация и стрелка «дальше» в каждом слайде
  var slides = Array.prototype.slice.call(document.querySelectorAll('[data-slide]'));
  var snav = document.querySelector('[data-slide-nav]');
  if (slides.length > 1 && snav) {
    var dotsBox = snav.querySelector('.sn-dots');
    var current = 0;
    var go = function (i) {
      i = Math.max(0, Math.min(slides.length - 1, i));
      var top = i === 0 ? 0 : slides[i].getBoundingClientRect().top + window.scrollY - 64;
      window.scrollTo({ top: top, behavior: reduce ? 'auto' : 'smooth' });
    };
    var dots = slides.map(function (s, i) {
      var name = s.getAttribute('data-slide');
      var li = document.createElement('li');
      var b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', name);
      var label = document.createElement('span');
      label.className = 'sn-label';
      label.textContent = name;
      b.appendChild(label);
      b.addEventListener('click', function () { go(i); });
      li.appendChild(b);
      dotsBox.appendChild(li);
      if (i < slides.length - 1) {
        var nextName = slides[i + 1].getAttribute('data-slide');
        var next = document.createElement('button');
        next.type = 'button';
        next.className = 'slide-next';
        next.setAttribute('aria-label', 'Перейти к разделу «' + nextName + '»');
        next.title = nextName;
        next.innerHTML = '<span></span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
        next.querySelector('span').textContent = nextName;
        next.addEventListener('click', function () { go(i + 1); });
        s.appendChild(next);
      }
      return b;
    });
    var prevBtn = snav.querySelector('[data-dir="-1"]');
    var nextBtn = snav.querySelector('[data-dir="1"]');
    prevBtn.addEventListener('click', function () { go(current - 1); });
    nextBtn.addEventListener('click', function () { go(current + 1); });
    var footer = document.querySelector('.site-footer');
    var update = function () {
      var mid = window.innerHeight * 0.45;
      var idx = 0;
      slides.forEach(function (s, i) { if (s.getBoundingClientRect().top <= mid) idx = i; });
      current = idx;
      dots.forEach(function (d, i) {
        d.classList.toggle('is-active', i === idx);
        if (i === idx) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current');
      });
      prevBtn.disabled = idx === 0;
      nextBtn.disabled = idx === slides.length - 1;
      snav.classList.toggle('on-light', slides[idx].getAttribute('data-tone') === 'light');
      snav.classList.toggle('is-hidden', Boolean(footer) && footer.getBoundingClientRect().top < window.innerHeight * 0.6);
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
  }

  // Первый экран: лента «Сейчас в работе», автопереключение панели владельца и потоки данных по сетке
  var feedList = document.querySelector('[data-feed] .feed-list');
  if (feedList && !reduce) {
    var shownMax = 4;
    setInterval(function () {
      if (document.hidden) return;
      var items = feedList.children;
      var next = null;
      for (var k = 0; k < items.length; k++) if (items[k].hidden) { next = items[k]; break; }
      if (!next) return;
      feedList.insertBefore(next, feedList.firstElementChild);
      next.hidden = false;
      next.classList.remove('is-new'); void next.offsetWidth; next.classList.add('is-new');
      var vis = Array.prototype.filter.call(feedList.children, function (li) { return !li.hidden; });
      vis.slice(shownMax).forEach(function (li) { li.hidden = true; li.classList.remove('is-new'); feedList.appendChild(li); });
    }, 2800);
  }

  var heroDash = document.querySelector('.s-hero [data-tabs]');
  if (heroDash && !reduce) {
    var htabs = Array.prototype.slice.call(heroDash.querySelectorAll('[role="tab"]'));
    var TAB_MS = 5200, stopped = false, timer = null;
    heroDash.style.setProperty('--tab-ms', TAB_MS + 'ms');
    var arm = function () {
      htabs.forEach(function (t) { t.classList.toggle('is-auto', !stopped && t.getAttribute('aria-selected') === 'true'); });
      clearTimeout(timer);
      if (stopped) return;
      timer = setTimeout(function () {
        if (document.hidden) { arm(); return; }
        var i = htabs.findIndex(function (t) { return t.getAttribute('aria-selected') === 'true'; });
        htabs[(i + 1) % htabs.length].click();
      }, TAB_MS);
    };
    htabs.forEach(function (t) {
      t.addEventListener('click', function (e) { if (e.isTrusted) stopped = true; arm(); });
      t.addEventListener('keydown', function () { stopped = true; arm(); });
    });
    arm();
  }

  var flow = document.querySelector('[data-hero-flow]');
  if (flow && flow.getContext) {
    var ctx = flow.getContext('2d'), CELL = 56, W = 0, H = 0, dpr = 1, packets = [], running = true, last = 0;
    var size = function () {
      var r = flow.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = r.width; H = r.height;
      flow.width = Math.round(W * dpr); flow.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    // Пакет данных бежит по линии сетки к панели справа и гаснет
    var spawn = function () {
      var horiz = Math.random() < 0.65;
      var p = { horiz: horiz, t: 0, speed: 90 + Math.random() * 110, len: 70 + Math.random() * 90, gold: Math.random() < 0.18 };
      if (horiz) { p.y = Math.round((H * (0.1 + Math.random() * 0.8)) / CELL) * CELL; p.x = -p.len; p.dir = 1; }
      else { p.x = Math.round((W * (0.45 + Math.random() * 0.5)) / CELL) * CELL; p.dir = Math.random() < 0.5 ? 1 : -1; p.y = p.dir > 0 ? -p.len : H + p.len; }
      packets.push(p);
    };
    var drawGrid = function () {
      ctx.clearRect(0, 0, W, H);
      ctx.lineWidth = 1;
      var g = ctx.createRadialGradient(W * 0.7, H * 0.45, 0, W * 0.7, H * 0.45, Math.max(W, H) * 0.7);
      g.addColorStop(0, 'rgba(122,162,255,0.13)'); g.addColorStop(1, 'rgba(122,162,255,0.02)');
      ctx.strokeStyle = g;
      ctx.beginPath();
      for (var x = 0.5; x < W; x += CELL) { ctx.moveTo(x, 0); ctx.lineTo(x, H); }
      for (var y = 0.5; y < H; y += CELL) { ctx.moveTo(0, y); ctx.lineTo(W, y); }
      ctx.stroke();
    };
    var frame = function (now) {
      if (!running) return;
      var dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
      drawGrid();
      if (packets.length < (W < 700 ? 5 : 11) && Math.random() < 0.06) spawn();
      packets = packets.filter(function (p) {
        p.t += dt;
        var d = p.speed * dt * p.dir;
        if (p.horiz) p.x += d; else p.y += d;
        var x2 = p.horiz ? p.x - p.len * p.dir : p.x, y2 = p.horiz ? p.y : p.y - p.len * p.dir;
        var grad = ctx.createLinearGradient(x2, y2, p.x, p.y);
        var c = p.gold ? '255,201,60' : '127,176,255';
        grad.addColorStop(0, 'rgba(' + c + ',0)'); grad.addColorStop(1, 'rgba(' + c + ',0.9)');
        ctx.strokeStyle = grad; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(x2 + 0.5, y2 + 0.5); ctx.lineTo(p.x + 0.5, p.y + 0.5); ctx.stroke();
        ctx.fillStyle = 'rgba(' + c + ',1)';
        ctx.beginPath(); ctx.arc(p.x + 0.5, p.y + 0.5, 1.8, 0, Math.PI * 2); ctx.fill();
        return p.horiz ? p.x - p.len < W : (p.dir > 0 ? p.y - p.len < H : p.y + p.len > 0);
      });
      requestAnimationFrame(frame);
    };
    size();
    window.addEventListener('resize', size);
    if (reduce) { drawGrid(); }
    else {
      for (var s0 = 0; s0 < 6; s0++) { spawn(); packets[s0].horiz ? (packets[s0].x = Math.random() * W) : (packets[s0].y = Math.random() * H); }
      requestAnimationFrame(frame);
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (es) {
          var vis = es[0].isIntersecting;
          if (vis && !running) { running = true; last = 0; requestAnimationFrame(frame); }
          running = vis;
        }).observe(flow);
      }
      document.addEventListener('visibilitychange', function () { if (!document.hidden && running) { last = 0; } });
    }
  }

  // Просмотр картинок кейса
  document.querySelectorAll('[data-gallery] a').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault();
      var box = document.createElement('div');
      box.className = 'lightbox';
      box.setAttribute('role', 'dialog');
      box.setAttribute('aria-label', 'Просмотр изображения');
      var img = document.createElement('img');
      img.src = a.getAttribute('href');
      img.alt = '';
      box.appendChild(img);
      var close = function () { box.remove(); document.removeEventListener('keydown', onKey); };
      var onKey = function (ev) { if (ev.key === 'Escape') close(); };
      box.addEventListener('click', close);
      document.addEventListener('keydown', onKey);
      document.body.appendChild(box);
    });
  });
})();

// Статическая версия (GitHub Pages): фильтр кейсов работает в браузере по параметрам адреса
(function () {
  'use strict';
  if (!document.body.hasAttribute('data-static')) return;
  var grid = document.querySelector('[data-case-grid]');
  if (!grid) return;
  var params = new URLSearchParams(location.search);
  var ind = params.get('industry') || '';
  var dir = params.get('direction') || '';
  var shown = 0;
  grid.querySelectorAll('.case-cell').forEach(function (cell) {
    var ok = (!ind || cell.getAttribute('data-industry') === ind) &&
             (!dir || (' ' + cell.getAttribute('data-dirs') + ' ').indexOf(' ' + dir + ' ') >= 0);
    cell.hidden = !ok;
    if (ok) shown++;
  });
  document.querySelectorAll('.filters .chip').forEach(function (chip) {
    var u = new URL(chip.href, location.href);
    var row = chip.closest('.filter-row');
    var isInd = row && row.querySelector('.filter-label').textContent.indexOf('Отрасль') === 0;
    var mine = isInd ? (u.searchParams.get('industry') || '') === ind : (u.searchParams.get('direction') || '') === dir;
    chip.classList.toggle('is-active', mine);
  });
  var count = document.querySelector('[data-case-count]');
  var empty = document.querySelector('[data-case-empty]');
  if (count) {
    var n = shown, m10 = n % 10, m100 = n % 100;
    var word = m10 === 1 && m100 !== 11 ? 'кейс' : (m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20) ? 'кейса' : 'кейсов');
    count.textContent = n + ' ' + word;
    count.hidden = n === 0;
  }
  if (empty) empty.hidden = shown !== 0;
})();

// каталог решений: поиск и подсветка раздела в навигации
(function () {
  var input = document.querySelector('[data-cat-search]');
  if (!input) return;
  var items = Array.prototype.slice.call(document.querySelectorAll('[data-cat-item]'));
  var groups = Array.prototype.slice.call(document.querySelectorAll('[data-cat-group]'));
  var empty = document.querySelector('[data-cat-empty]');
  input.addEventListener('input', function () {
    var q = input.value.trim().toLowerCase();
    items.forEach(function (li) { li.hidden = q && li.dataset.text.indexOf(q) === -1; });
    var any = false;
    groups.forEach(function (g) {
      var vis = g.querySelectorAll('[data-cat-item]:not([hidden])').length > 0;
      g.hidden = !vis; if (vis) any = true;
    });
    empty.hidden = any;
  });
  var links = Array.prototype.slice.call(document.querySelectorAll('.cat-nav a'));
  if (!('IntersectionObserver' in window)) return;
  var io = new IntersectionObserver(function (entries) {
    entries.forEach(function (e) {
      if (!e.isIntersecting) return;
      links.forEach(function (a) { a.classList.toggle('is-active', a.getAttribute('href') === '#' + e.target.id); });
    });
  }, { rootMargin: '-140px 0px -60% 0px' });
  groups.forEach(function (g) { io.observe(g); });
})();
