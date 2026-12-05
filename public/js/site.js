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

  // Первый экран: знак компании работает как пылесос. Разрозненные грани летят со всех сторон,
  // левый угол знака их втягивает, из правого угла выходят ровные ряды.
  var art = document.querySelector('[data-hero-art]');
  if (art && art.getContext) {
    var g = art.getContext('2d');
    // грани знака из /img/logo.svg, центр около (252, 255); вход: левый угол (52, 172), выход: правый (453, 172)
    var BLUE = '#1A5CF0', GOLD = '#FFC23E';
    var FACETS = [
      [BLUE, [52,172, 102,80, 398,80, 255,118, 125,152]],
      [BLUE, [52,172, 155,280, 303,430, 202,430]],
      [BLUE, [398,80, 453,172, 303,430, 345,285, 385,152]],
      [GOLD, [255,118, 398,80, 385,152]],
      [GOLD, [52,172, 125,152, 155,280]],
      [GOLD, [255,378, 345,285, 303,430]]
    ];
    var A = { W: 0, H: 0, cx: 0, cy: 0, k: 1, R: 0, mobile: false, bits: [], t: 0, glow: 0, last: 0, on: true, text: null };
    var L = function (x, y) { return [A.cx + (x - 252) * A.k, A.cy + (y - 255) * A.k]; };
    var layout = function () {
      var r = art.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
      A.W = r.width; A.H = r.height;
      art.width = Math.round(A.W * dpr); art.height = Math.round(A.H * dpr);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      A.mobile = A.W < 980;
      var size = A.mobile ? Math.min(A.W * 0.5, A.H * 0.26) : Math.min(A.H * 0.44, A.W * 0.26);
      A.k = size / 370; A.R = size / 2;
      A.cx = A.mobile ? A.W * 0.6 : A.W * 0.73;
      A.cy = A.mobile ? A.H * 0.28 : A.H * 0.5;
      A.mouth = L(52, 172); A.out = L(453, 172);
      var box = document.querySelector('.s-hero .hero-copy');
      A.text = null;
      if (box) { var br = box.getBoundingClientRect(); A.text = { l: br.left - r.left - 24, r: br.right - r.left + 24, t: br.top - r.top - 24, b: br.bottom - r.top + 24 }; }
    };
    var rnd = function (a, b) { return a + Math.random() * (b - a); };
    var inText = function (x, y) { var t = A.text; return t && x > t.l && x < t.r && y > t.t && y < t.b; };
    var spawn = function (anywhere) {
      var x, y, tries = 0;
      do {
        if (anywhere) { x = rnd(0, A.W * 0.92); y = rnd(0, A.H); }
        else {
          var e = Math.random();
          // со всех сторон: сверху и снизу по всей ширине, слева по всей высоте, справа выше и ниже рядов
          if (e < 0.32) { x = rnd(0, A.W); y = -12; }
          else if (e < 0.64) { x = rnd(0, A.W); y = A.H + 12; }
          else if (e < 0.86) { x = -12; y = rnd(0, A.H); }
          else { x = A.W + 12; y = Math.random() < 0.5 ? rnd(0, A.out[1] - A.R * 0.6) : rnd(A.out[1] + A.R * 0.6, A.H); }
        }
        tries++;
      } while (anywhere && tries < 30 && (inText(x, y) || Math.hypot(x - A.cx, y - A.cy) < A.R * 1.2));
      var tone = Math.random(), ang = Math.atan2(A.mouth[1] - y, A.mouth[0] - x);
      A.bits.push({
        x: x, y: y, vx: Math.cos(ang) * rnd(10, 30) + rnd(-12, 12), vy: Math.sin(ang) * rnd(10, 30) + rnd(-12, 12),
        a: rnd(0, Math.PI * 2), va: rnd(-1.8, 1.8), r: rnd(3, 9.5), age: 0, spin: Math.random() < 0.5 ? 1 : -1,
        c: tone < 0.16 ? '255,194,62' : tone < 0.6 ? '91,141,255' : '168,190,240', p: [rnd(0, 1), rnd(0, 1), rnd(0, 1)]
      });
    };
    var tri = function (x, y, r, a, p) {
      g.beginPath();
      for (var i = 0; i < 3; i++) {
        var ang = a + i * 2.094 + (p ? (p[i] - 0.5) * 0.9 : 0), rr = r * (p ? 0.7 + p[i] * 0.6 : 1);
        var px = x + Math.cos(ang) * rr, py = y + Math.sin(ang) * rr;
        i ? g.lineTo(px, py) : g.moveTo(px, py);
      }
      g.closePath(); g.fill();
    };
    var poly = function (pts) {
      g.beginPath();
      for (var i = 0; i < pts.length; i += 2) { var q = L(pts[i], pts[i + 1]); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }
      g.closePath(); g.fill();
    };
    var drawMark = function () {
      FACETS.forEach(function (f) { g.fillStyle = f[0]; poly(f[1]); });
      if (A.glow > 0.02) {
        // желтая грань у входа вспыхивает, когда знак втягивает грани
        g.globalAlpha = Math.min(0.55, A.glow * 0.09);
        g.fillStyle = '#FFFFFF'; poly(FACETS[4][1]);
        g.globalAlpha = 1;
      }
    };
    // ровные ряды из правого угла: одинаковые грани с одним шагом, как на конвейере
    var drawRows = function () {
      var lanes = A.mobile ? 3 : 5, gap = Math.max(26, A.R * 0.3), sp = 60, size = Math.max(4.5, A.R * 0.042);
      var x0 = A.out[0] + 10, laneGap = Math.max(14, A.R * 0.15);
      for (var l = 0; l < lanes; l++) {
        var y = A.out[1] + (l - (lanes - 1) / 2) * laneGap;
        var off = (A.t * sp + l * gap * 0.5) % gap;
        g.fillStyle = l === (lanes - 1) / 2 ? GOLD : '#5B8DFF';
        for (var x = x0 + off; x < A.W + 10; x += gap) {
          var f = Math.min(1, (A.W - x) / (A.W * 0.2), (x - x0) / (A.R * 0.3));
          g.globalAlpha = Math.max(0, f) * 0.95;
          tri(x, y, size, 0, null);
        }
      }
      g.globalAlpha = 1;
    };
    var step = function (dt) {
      var want = A.mobile ? 60 : 130;
      for (var q = 0; q < 2 && A.bits.length < want; q++) if (Math.random() < 0.35) spawn(false);
      var mx = A.mouth[0], my = A.mouth[1];
      A.bits = A.bits.filter(function (b) {
        b.age += dt;
        var dx = mx - b.x, dy = my - b.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
        // тяга растет к входу, рядом с ним грани закручиваются воронкой
        var pull = 70 + 9000 / (d + 60);
        // закрутка только на подлете; на последнем отрезке грань идет прямо в угол
        var zone = A.R * 1.4, cap = A.R * 0.45;
        var swirl = d < zone && d > cap ? pull * 0.35 * Math.sin(Math.PI * (d - cap) / (zone - cap)) * b.spin : 0;
        b.vx += (ux * pull - uy * swirl) * dt;
        b.vy += (uy * pull + ux * swirl) * dt;
        var damp = 1 - Math.min(0.9, 0.6 * dt);
        b.vx *= damp; b.vy *= damp;
        // знак обходят снаружи: внутрь попадают только через левый угол
        var ox = b.x - A.cx, oy = b.y - A.cy, od = Math.hypot(ox, oy) || 1;
        if (od < A.R * 1.25 && d > cap) {
          var push = 900 * (1 - od / (A.R * 1.25));
          b.vx += ox / od * push * dt; b.vy += oy / od * push * dt;
        }
        if (d < cap) {
          var want2 = 120 + 380 * (1 - d / cap), mix = Math.min(1, 6 * dt);
          b.vx += (ux * want2 - b.vx) * mix; b.vy += (uy * want2 - b.vy) * mix;
        }
        var v = Math.hypot(b.vx, b.vy), vmax = 520;
        if (v > vmax) { b.vx *= vmax / v; b.vy *= vmax / v; }
        b.x += b.vx * dt; b.y += b.vy * dt;
        b.a += b.va * dt * (1 + 3 * Math.max(0, 1 - d / A.R));
        b.d = d;
        if (d < Math.max(8, A.R * 0.05)) { A.glow += 1; A.got = (A.got || 0) + 1; return false; }
        // по дороге грани не теряются: каждая долетает до входа; предел только на случай зависшей орбиты
        if (b.age >= 60) { A.lost = (A.lost || 0) + 1; return false; }
        return true;
      });
      A.glow *= Math.pow(0.03, dt);
    };
    var draw = function () {
      g.clearRect(0, 0, A.W, A.H);
      drawRows();
      A.bits.forEach(function (b) {
        var near = Math.max(0, Math.min(1, b.d / (A.R * 0.7)));
        var a = Math.min(1, b.age / 1.2) * (0.35 + 0.6 * (1 - near * 0.5));
        if (inText(b.x, b.y)) a *= 0.22;
        // короткий след показывает, куда летит грань
        var sp2 = Math.hypot(b.vx, b.vy);
        if (sp2 > 60) {
          var len = Math.min(26, sp2 * 0.06);
          g.globalAlpha = a * 0.35; g.strokeStyle = 'rgb(' + b.c + ')'; g.lineWidth = Math.max(1, b.r * 0.25);
          g.beginPath(); g.moveTo(b.x, b.y); g.lineTo(b.x - b.vx / sp2 * len, b.y - b.vy / sp2 * len); g.stroke();
        }
        g.globalAlpha = a;
        g.fillStyle = 'rgb(' + b.c + ')';
        tri(b.x, b.y, b.r * (0.2 + 0.8 * near), b.a, b.p);
      });
      g.globalAlpha = 1;
      drawMark();
    };
    var loop = function (now) {
      if (!A.on) return;
      var dt = Math.min(0.05, (now - (A.last || now)) / 1000); A.last = now;
      A.t += dt; step(dt); draw();
      requestAnimationFrame(loop);
    };
    if (/debug-hero/.test(location.search)) window.__hero = A;
    layout();
    for (var n = 0; n < (A.mobile ? 60 : 130); n++) spawn(true);
    A.bits.forEach(function (b) { b.d = Math.hypot(A.mouth[0] - b.x, A.mouth[1] - b.y); b.age = 2; });
    window.addEventListener('resize', function () { layout(); if (reduce) draw(); });
    if (reduce) { A.t = 0.4; draw(); }
    else {
      requestAnimationFrame(loop);
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (es) {
          var vis = es[0].isIntersecting;
          if (vis && !A.on) { A.on = true; A.last = 0; requestAnimationFrame(loop); }
          A.on = vis;
        }).observe(art);
      }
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
