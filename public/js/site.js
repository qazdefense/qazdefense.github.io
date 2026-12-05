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

  // Первый экран: знак компании работает как пылесос. Разрозненные грани летят слева, сверху и снизу,
  // знак втягивает их всей площадью, справа из него выходит ровный поток.
  var art = document.querySelector('[data-hero-art]');
  if (art && art.getContext) {
    var g = art.getContext('2d');
    // грани знака из /img/logo.svg, центр около (252, 255); выход: правый угол (453, 172)
    var BLUE = '#1A5CF0', GOLD = '#FFC23E';
    var FACETS = [
      [BLUE, [52,172, 102,80, 398,80, 255,118, 125,152]],
      [BLUE, [52,172, 155,280, 303,430, 202,430]],
      [BLUE, [398,80, 453,172, 303,430, 345,285, 385,152]],
      [GOLD, [255,118, 398,80, 385,152]],
      [GOLD, [52,172, 125,152, 155,280]],
      [GOLD, [255,378, 345,285, 303,430]]
    ];
    var HULL = [52,172, 102,80, 398,80, 453,172, 303,430, 202,430];
    var A = { W: 0, H: 0, cx: 0, cy: 0, k: 1, R: 0, pk: 1, mobile: false, bits: [], t: 0, glow: 0, last: 0, on: true };
    var L = function (x, y) { var k = A.k * A.pk; return [A.cx + (x - 252) * k, A.cy + (y - 255) * k]; };
    var hull = function (sc) {
      var out = [];
      for (var i = 0; i < HULL.length; i += 2) out.push([A.cx + (HULL[i] - 252) * A.k * sc, A.cy + (HULL[i + 1] - 255) * A.k * sc]);
      return out;
    };
    var inside = function (x, y, pts) {
      var c = false;
      for (var i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        var xi = pts[i][0], yi = pts[i][1], xj = pts[j][0], yj = pts[j][1];
        if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
      }
      return c;
    };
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
      A.hull = hull(1); A.out = L(453, 172);
      var hd = document.querySelector('.site-header, header');
      A.top = hd ? Math.max(0, hd.getBoundingClientRect().bottom - r.top + 8) : 0;
      var box = document.querySelector('.s-hero .hero-copy');
      A.text = null;
      if (box) { var br = box.getBoundingClientRect(); A.text = { l: br.left - r.left - 16, r: br.right - r.left + 16, t: br.top - r.top - 16, b: br.bottom - r.top + 16 }; }
    };
    var rnd = function (a, b) { return a + Math.random() * (b - a); };
    var inText = function (x, y) { var t = A.text; return t && x > t.l && x < t.r && y > t.t && y < t.b; };
    // точка внутри знака, куда летит грань: по всей площади, а не в одну точку
    var aim = function () {
      var x, y, n = 0;
      do { x = A.cx + rnd(-1, 0.6) * A.R; y = A.cy + rnd(-0.9, 0.9) * A.R; n++; } while (n < 40 && !inside(x, y, A.hull));
      return [x, y];
    };
    var spawn = function (anywhere) {
      var x, y, tries = 0, xr = A.cx - A.R * 0.6;
      do {
        if (anywhere) { x = rnd(0, xr); y = rnd(0, A.mobile ? A.H * 0.55 : A.H); }
        else {
          var e = Math.random();
          // грани приходят слева: с левого края, сверху и снизу левее знака; справа только ровный поток
          if (e < 0.4) { x = -12; y = rnd(0, A.H); if (A.text && y > A.text.t - 40 && y < A.text.b + 40) y = Math.random() < 0.5 ? rnd(0, A.text.t - 40) : rnd(A.text.b + 40, A.H); }
          else if (e < 0.7) { x = rnd(0, xr); y = A.top + 4; }
          else if (!A.mobile) { x = rnd(0, xr); y = A.H + 12; }
          else { x = -12; y = rnd(0, A.H * 0.5); }
        }
        tries++;
      } while (tries < 30 && inText(x, y));
      var tone = Math.random(), tg = aim(), ang = Math.atan2(tg[1] - y, tg[0] - x);
      A.bits.push({
        x: x, y: y, tx: tg[0], ty: tg[1], vx: Math.cos(ang) * rnd(15, 40) + rnd(-15, 15), vy: Math.sin(ang) * rnd(15, 40) + rnd(-15, 15),
        a: rnd(0, Math.PI * 2), va: rnd(-1.8, 1.8), r: rnd(3.5, 9.5), age: 0, spin: Math.random() < 0.5 ? 1 : -1, gone: 0,
        c: tone < 0.22 ? '#FFC23E' : tone < 0.62 ? '#5B8DFF' : '#A8BEF0', p: [rnd(0, 1), rnd(0, 1), rnd(0, 1)]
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
    // втягивание всей площадью: контуры знака сжимаются к нему со стороны, откуда идут грани
    var drawPull = function () {
      // левые грани знака: уголок «<», который раз за разом стягивается к знаку
      g.lineJoin = 'round'; g.lineCap = 'round';
      for (var i = 0; i < 4; i++) {
        var ph = (A.t * 0.5 + i / 4) % 1, sc = 2.1 - 1.08 * ph, h = hull(sc);
        g.globalAlpha = Math.sin(Math.PI * ph) * 0.38 * ph + 0.02;
        g.strokeStyle = '#8FB0FF'; g.lineWidth = 1 + 2 * ph;
        g.beginPath(); g.moveTo(h[5][0], h[5][1]); g.lineTo(h[0][0], h[0][1]); g.lineTo(h[1][0], h[1][1]); g.stroke();
      }
      g.globalAlpha = 1;
    };
    var drawMark = function () {
      FACETS.forEach(function (f) { g.fillStyle = f[0]; poly(f[1]); });
      if (A.glow > 0.02) {
        // знак светлеет, когда втягивает грани
        g.globalAlpha = Math.min(0.4, A.glow * 0.025);
        g.fillStyle = '#FFFFFF'; FACETS.forEach(function (f) { if (f[0] === GOLD) poly(f[1]); });
        g.globalAlpha = 1;
      }
    };
    // ровный поток из правого угла: одинаковые грани с одним шагом, как на конвейере
    var drawRows = function () {
      var lanes = A.mobile ? 3 : 5, gap = Math.max(26, A.R * 0.3), sp = 60 + Math.min(40, A.glow * 3), size = Math.max(4.5, A.R * 0.042);
      var x0 = A.out[0] + 10, laneGap = Math.max(14, A.R * 0.15);
      A.flow = (A.flow || 0) + sp * (A.dt || 0);
      for (var l = 0; l < lanes; l++) {
        var y = A.out[1] + (l - (lanes - 1) / 2) * laneGap;
        var off = (A.flow + l * gap * 0.5) % gap;
        g.fillStyle = l === (lanes - 1) / 2 ? GOLD : '#5B8DFF';
        for (var x = x0 + off; x < A.W + 10; x += gap) {
          var f = Math.min(1, (A.W - x) / (A.W * 0.2), (x - x0) / (A.R * 0.3));
          g.globalAlpha = Math.max(0, f);
          tri(x, y, size, 0, null);
        }
      }
      g.globalAlpha = 1;
    };
    var step = function (dt) {
      A.dt = dt;
      var want = A.mobile ? 60 : 130;
      for (var q = 0; q < 2 && A.bits.length < want; q++) if (Math.random() < 0.35) spawn(false);
      A.bits = A.bits.filter(function (b) {
        b.age += dt;
        if (b.gone) { b.gone += dt; return b.gone < 0.12; }
        var dx = b.tx - b.x, dy = b.ty - b.y, d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
        // тяга растет к знаку: чем ближе, тем сильнее разгон
        var pull = 50 + 26000 / (d + 40);
        var zone = A.R * 1.8;
        var swirl = d < zone ? pull * 0.3 * Math.sin(Math.PI * Math.min(1, d / zone)) * b.spin : 0;
        b.vx += (ux * pull - uy * swirl) * dt;
        b.vy += (uy * pull + ux * swirl) * dt;
        var damp = 1 - Math.min(0.9, 0.5 * dt);
        b.vx *= damp; b.vy *= damp;
        // текст грани обтекают: отталкиваются от его краев и идут к знаку в обход
        var T = A.text, pad = 36;
        if (T && b.x > T.l - pad && b.x < T.r + pad && b.y > T.t - pad && b.y < T.b + pad) {
          var dl = b.x - (T.l - pad), dr = T.r + pad - b.x, dtp = b.y - (T.t - pad), db = T.b + pad - b.y, m = Math.min(dl, dr, dtp, db);
          var f = 2600 * (1 - Math.min(1, m / (pad * 2.5)));
          if (m === dl) b.vy += (dtp < db ? -f : f) * dt; else if (m === dr) b.vx += f * dt; else if (m === dtp) b.vy -= f * dt; else b.vy += f * dt;
        }
        // под меню грани не заходят
        if (b.y < A.top) b.vy += 2400 * Math.min(1, (A.top - b.y) / 40) * dt;
        var v = Math.hypot(b.vx, b.vy), vmax = 1100;
        if (v > vmax) { b.vx *= vmax / v; b.vy *= vmax / v; }
        b.x += b.vx * dt; b.y += b.vy * dt;
        b.a += b.va * dt * (1 + 4 * Math.max(0, 1 - d / zone));
        // коснулась знака: уходит внутрь, цвет до конца свой
        if (inside(b.x, b.y, A.hull) || d < 6) { b.gone = 0.001; A.glow += 1; A.got = (A.got || 0) + 1; return true; }
        if (b.age >= 60) { A.lost = (A.lost || 0) + 1; return false; }
        return true;
      });
      A.glow *= Math.pow(0.03, dt);
      // знак дышит в такт работе и чуть подается вперед, когда втягивает
      A.pk = 1 + 0.01 * Math.sin(A.t * 3) + Math.min(0.035, A.glow * 0.003);
      A.out = L(453, 172);
    };
    var draw = function () {
      g.clearRect(0, 0, A.W, A.H);
      drawRows();
      drawPull();
      A.bits.forEach(function (b) {
        var sp2 = Math.hypot(b.vx, b.vy), scale = b.gone ? 1 - b.gone / 0.12 : 1;
        // след растет с разгоном
        if (sp2 > 50 && !b.gone) {
          var len = Math.min(90, sp2 * 0.09);
          var grd = g.createLinearGradient(b.x, b.y, b.x - b.vx / sp2 * len, b.y - b.vy / sp2 * len);
          grd.addColorStop(0, b.c); grd.addColorStop(1, 'rgba(0,0,0,0)');
          g.globalAlpha = 0.55; g.strokeStyle = grd; g.lineWidth = Math.max(1, b.r * 0.35);
          g.beginPath(); g.moveTo(b.x, b.y); g.lineTo(b.x - b.vx / sp2 * len, b.y - b.vy / sp2 * len); g.stroke();
        }
        g.globalAlpha = Math.min(1, b.age / 0.6);
        g.fillStyle = b.c;
        tri(b.x, b.y, b.r * scale, b.a, b.p);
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
    A.bits.forEach(function (b) { b.age = 2; });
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
