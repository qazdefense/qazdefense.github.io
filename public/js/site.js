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

  // Первый экран: разрозненные грани стекаются к знаку компании и выходят из него ровными рядами
  var art = document.querySelector('[data-hero-art]');
  if (art && art.getContext) {
    var cx2 = art.getContext('2d');
    // грани знака из /img/logo.svg, центр около (252, 255)
    var BLUE = '#1A5CF0', GOLD = '#FFC23E';
    var FACETS = [
      [BLUE, [52,172, 102,80, 398,80, 255,118, 125,152]],
      [BLUE, [52,172, 155,280, 303,430, 202,430]],
      [BLUE, [398,80, 453,172, 303,430, 345,285, 385,152]],
      [GOLD, [255,118, 398,80, 385,152]],
      [GOLD, [52,172, 125,152, 155,280]],
      [GOLD, [255,378, 345,285, 303,430]]
    ];
    var A = { W: 0, H: 0, cx: 0, cy: 0, k: 1, R: 0, mobile: false, bits: [], t: 0, glow: 0, last: 0, on: true };
    var layout = function () {
      var r = art.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
      A.W = r.width; A.H = r.height;
      art.width = Math.round(A.W * dpr); art.height = Math.round(A.H * dpr);
      cx2.setTransform(dpr, 0, 0, dpr, 0, 0);
      A.mobile = A.W < 980;
      var size = A.mobile ? Math.min(A.W * 0.5, A.H * 0.26) : Math.min(A.H * 0.46, A.W * 0.27);
      A.k = size / 370; A.R = size / 2;
      A.cx = A.mobile ? A.W * 0.62 : A.W * 0.72;
      A.cy = A.mobile ? A.H * 0.3 : A.H * 0.5;
      // грани рождаются правее текста, чтобы не идти по заголовку
      var copy = document.querySelector('.s-hero .hero-copy h1');
      var box = document.querySelector('.s-hero .hero-copy');
      A.left = A.mobile ? -10 : A.W * 0.3;
      A.text = null;
      if (box && !A.mobile) { var br = box.getBoundingClientRect(); A.text = { l: br.left - r.left - 30, r: br.right - r.left + 30, t: br.top - r.top - 40, b: br.bottom - r.top + 40 }; }
    };
    var rnd = function (a, b) { return a + Math.random() * (b - a); };
    var spawn = function (anywhere) {
      var x0 = A.left, x1 = Math.max(A.left + 40, A.cx - A.R * 1.1);
      var y0 = A.mobile ? A.H * 0.04 : A.H * 0.08, y1 = A.mobile ? A.H * 0.56 : A.H * 0.92;
      var tone = Math.random(), x, y, tries = 0;
      do { x = anywhere ? rnd(x0, x1) : rnd(x0, x0 + (x1 - x0) * 0.45); y = rnd(y0, y1); tries++; }
      while (A.text && tries < 30 && x > A.text.l && x < A.text.r && y > A.text.t && y < A.text.b);
      A.bits.push({
        x: x, y: y,
        vx: rnd(18, 46), vy: rnd(-14, 14), a: rnd(0, Math.PI * 2), va: rnd(-1.6, 1.6),
        r: rnd(3, 9), age: 0, c: tone < 0.16 ? '255,194,62' : tone < 0.6 ? '91,141,255' : '168,190,240',
        p: [rnd(0, 1), rnd(0, 1), rnd(0, 1)]
      });
    };
    var tri = function (x, y, r, a, p) {
      cx2.beginPath();
      for (var i = 0; i < 3; i++) {
        var ang = a + i * 2.094 + (p ? (p[i] - 0.5) * 0.9 : 0), rr = r * (p ? 0.7 + p[i] * 0.6 : 1);
        var px = x + Math.cos(ang) * rr, py = y + Math.sin(ang) * rr;
        i ? cx2.lineTo(px, py) : cx2.moveTo(px, py);
      }
      cx2.closePath(); cx2.fill();
    };
    var drawMark = function () {
      FACETS.forEach(function (f) {
        var pts = f[1];
        cx2.fillStyle = f[0];
        cx2.beginPath();
        for (var i = 0; i < pts.length; i += 2) {
          var x = A.cx + (pts[i] - 252) * A.k, y = A.cy + (pts[i + 1] - 255) * A.k;
          i ? cx2.lineTo(x, y) : cx2.moveTo(x, y);
        }
        cx2.closePath(); cx2.fill();
      });
      if (A.glow > 0.01) {
        // грань светлеет, когда в знак вошли новые части
        cx2.globalAlpha = Math.min(0.35, A.glow * 0.12);
        cx2.fillStyle = '#FFFFFF';
        var pts2 = FACETS[3][1];
        cx2.beginPath();
        for (var j = 0; j < pts2.length; j += 2) {
          var gx = A.cx + (pts2[j] - 252) * A.k, gy = A.cy + (pts2[j + 1] - 255) * A.k;
          j ? cx2.lineTo(gx, gy) : cx2.moveTo(gx, gy);
        }
        cx2.closePath(); cx2.fill();
        cx2.globalAlpha = 1;
      }
    };
    // ровные ряды справа от знака: одинаковые грани с одним шагом, как на конвейере
    var drawRows = function () {
      var lanes = A.mobile ? 3 : 5, gap = Math.max(26, A.R * 0.3), sp = 54, size = Math.max(4.5, A.R * 0.04);
      var x0 = A.cx + A.R * 0.98, laneGap = A.R * 0.2;
      for (var l = 0; l < lanes; l++) {
        var y = A.cy + (l - (lanes - 1) / 2) * laneGap;
        var off = (A.t * sp + l * gap * 0.5) % gap;
        cx2.fillStyle = l === (lanes - 1) / 2 ? GOLD : '#5B8DFF';
        for (var x = x0 + off; x < A.W + 10; x += gap) {
          var fade = Math.min(1, (A.W - x) / (A.W * 0.22), (x - x0) / (A.R * 0.35));
          cx2.globalAlpha = Math.max(0, fade) * 0.95;
          tri(x, y, size, 0, null);
        }
      }
      cx2.globalAlpha = 1;
    };
    var step = function (dt) {
      var want = A.mobile ? 34 : 70;
      while (A.bits.length < want) spawn(false);
      A.bits = A.bits.filter(function (b) {
        b.age += dt;
        var d = Math.max(0, Math.min(1, 1 - (A.cx - b.x) / (A.cx * 0.9)));
        b.vy += (A.cy - b.y) * 1.6 * d * d * dt;
        b.vy *= 1 - 0.6 * d * dt;
        b.vx += 26 * d * dt;
        b.x += b.vx * dt; b.y += b.vy * dt; b.a += b.va * dt * (1 - d * 0.7);
        var dx = b.x - A.cx, dy = b.y - A.cy;
        if (dx > -A.R * 0.95 && Math.abs(dy) < A.R * 0.8) { A.glow += 1; return false; }
        return b.x < A.W && b.y > -40 && b.y < A.H + 40;
      });
      A.glow *= Math.pow(0.04, dt);
    };
    var draw = function () {
      cx2.clearRect(0, 0, A.W, A.H);
      drawRows();
      A.bits.forEach(function (b) {
        var fadeIn = Math.min(1, b.age / 1.2);
        var near = Math.max(0, Math.min(1, (A.cx - A.R - b.x) / (A.R * 0.6)));
        cx2.globalAlpha = fadeIn * (0.45 + 0.45 * Math.min(1, b.age / 3)) * (0.25 + 0.75 * near);
        cx2.fillStyle = 'rgb(' + b.c + ')';
        tri(b.x, b.y, b.r, b.a, b.p);
      });
      cx2.globalAlpha = 1;
      drawMark();
    };
    var loop = function (now) {
      if (!A.on) return;
      var dt = Math.min(0.05, (now - (A.last || now)) / 1000); A.last = now;
      A.t += dt; step(dt); draw();
      requestAnimationFrame(loop);
    };
    layout();
    for (var n = 0; n < (A.mobile ? 34 : 70); n++) spawn(true);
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
