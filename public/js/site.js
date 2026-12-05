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

  // Первый экран: знак компании работает как пылесос. Грани идут слева (немного сверху и снизу),
  // плавно обтекают текст, у знака разгоняются, сжимаются и уходят в его левую сторону.
  // Справа из знака выходит ровный поток. Движение задано полем скоростей, поэтому грань не может
  // пролететь мимо: каждая идет по своей линии тока прямо в знак.
  var art = document.querySelector('[data-hero-art]');
  if (art && art.getContext) {
    var g = art.getContext('2d');
    var BLUE = '#1A5CF0', GOLD = '#FFC23E';
    // грани знака из /img/logo.svg, центр около (252, 255)
    var FACETS = [
      [BLUE, [52,172, 102,80, 398,80, 255,118, 125,152]],
      [BLUE, [52,172, 155,280, 303,430, 202,430]],
      [BLUE, [398,80, 453,172, 303,430, 345,285, 385,152]],
      [GOLD, [255,118, 398,80, 385,152]],
      [GOLD, [52,172, 125,152, 155,280]],
      [GOLD, [255,378, 345,285, 303,430]]
    ];
    // левая сторона знака, которая втягивает: верхний левый угол, левый угол, нижний угол
    var MOUTH = [[110, 84], [56, 172], [198, 424]];
    var A = { W: 0, H: 0, cx: 0, cy: 0, k: 1, R: 0, sq: 0, mobile: false, bits: [], t: 0, glow: 0, last: 0, on: true, top: 0 };
    var L = function (x, y, sc) { var k = A.k * (sc || 1); return [A.cx + (x - 252) * k, A.cy + (y - 255) * k]; };
    var rnd = function (a, b) { return a + Math.random() * (b - a); };
    var layout = function () {
      var r = art.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2);
      A.W = r.width; A.H = r.height;
      art.width = Math.round(A.W * dpr); art.height = Math.round(A.H * dpr);
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      A.mobile = A.W < 980;
      var size = A.mobile ? Math.min(A.W * 0.5, A.H * 0.26) : Math.min(A.H * 0.44, A.W * 0.26);
      A.k = size / 370; A.R = size / 2;
      A.cx = A.mobile ? A.W * 0.62 : A.W * 0.73;
      A.cy = A.mobile ? A.H * 0.28 : A.H * 0.5;
      A.out = L(453, 172);
      var hd = document.querySelector('.site-header');
      A.top = hd ? Math.max(0, hd.getBoundingClientRect().bottom - r.top + 10) : 0;
      // преграда только заголовок: каждая его строка, поток идет вплотную к тексту
      A.obs = [];
      var h1 = document.querySelector('.s-hero h1');
      var add = function (q, pad) { A.obs.push({ x: (q.left + q.right) / 2 - r.left, y: (q.top + q.bottom) / 2 - r.top, hw: (q.right - q.left) / 2 + pad, hh: (q.bottom - q.top) / 2 + pad }); };
      if (h1) {
        var rg = document.createRange(); rg.selectNodeContents(h1);
        var rs = Array.prototype.slice.call(rg.getClientRects()).filter(function (q) { return q.width > 20; });
        // строки одной высоты объединяем по вертикали
        var lines = [];
        rs.forEach(function (q) {
          var ln = lines.filter(function (z) { return Math.abs(z.top - q.top) < q.height * 0.5; })[0];
          if (ln) { ln.left = Math.min(ln.left, q.left); ln.right = Math.max(ln.right, q.right); ln.bottom = Math.max(ln.bottom, q.bottom); }
          else lines.push({ left: q.left, right: q.right, top: q.top, bottom: q.bottom });
        });
        lines.forEach(function (q) { add(q, 14); });
        // общий блок по самой короткой строке закрывает щели между строками слева
        if (lines.length > 1) add({ left: Math.min.apply(null, lines.map(function (q) { return q.left; })), right: Math.min.apply(null, lines.map(function (q) { return q.right; })),
          top: Math.min.apply(null, lines.map(function (q) { return q.top; })), bottom: Math.max.apply(null, lines.map(function (q) { return q.bottom; })) }, 14);
      }
      // кнопка не преграда: грани проходят за ней
      // середина текстового блока: выше нее обходят сверху, ниже снизу
      A.tcy = A.obs.length ? (Math.min.apply(null, A.obs.map(function (o) { return o.y - o.hh; })) + Math.max.apply(null, A.obs.map(function (o) { return o.y + o.hh; }))) / 2 : A.H / 2;
    };
    // точка на левой стороне знака по доле 0..1 сверху вниз
    var mouthAt = function (u) {
      var m = MOUTH, seg = u < 0.3 ? 0 : 1, f = seg ? (u - 0.3) / 0.7 : u / 0.3;
      return [m[seg][0] + (m[seg + 1][0] - m[seg][0]) * f, m[seg][1] + (m[seg + 1][1] - m[seg][1]) * f];
    };
    // расстояние до края скругленного прямоугольника (меньше нуля внутри)
    var sdf = function (o, x, y) {
      var rad = 18, qx = Math.abs(x - o.x) - o.hw + rad, qy = Math.abs(y - o.y) - o.hh + rad;
      return Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - rad;
    };
    var near = function (x, y) {
      var best = null, bd = 1e9;
      (A.obs || []).forEach(function (o) { var d = sdf(o, x, y); if (d < bd) { bd = d; best = o; } });
      return best ? { o: best, d: bd } : null;
    };
    var inOb = function (x, y) { var n = near(x, y); return n && n.d < 10; };
    var spawn = function (anywhere) {
      var x, y, n = 0, xr = A.cx - A.R * 1.3;
      do {
        var e = Math.random();
        if (anywhere) { x = rnd(0, xr); y = rnd(A.top, A.mobile ? A.H * 0.5 : A.H); }
        // в основном с левого края, немного сверху и снизу у левой части экрана
        else if (e < 0.7) { x = -10; y = rnd(A.top, A.mobile ? A.H * 0.5 : A.H); }
        else if (e < 0.85 || A.mobile) { x = rnd(0, A.W * 0.32); y = A.top - 4; }
        else { x = rnd(0, A.W * 0.32); y = A.H + 10; }
        n++;
      } while (n < 30 && inOb(x, y));
      // куда войдет: чем выше пришла грань, тем выше точка входа, поэтому линии не перехлестываются
      var yn = (y - A.top) / (A.H - A.top);
      var u = Math.max(0.04, Math.min(0.96, 0.45 + (yn - 0.5) * 0.75 + rnd(-0.14, 0.14)));
      var tone = Math.random();
      A.bits.push({ x: x, y: y, u: u, a: rnd(0, 6.28), va: rnd(-2, 2), r: rnd(4, 9.5), age: anywhere ? 2 : 0, p: [rnd(0, 1), rnd(0, 1), rnd(0, 1)],
        c: tone < 0.24 ? GOLD : tone < 0.64 ? '#5B8DFF' : '#A8BEF0', vx: 0, vy: 0, side: 0 });
    };
    // поле скоростей в точке: сток в знак плюс обтекание текста
    var field = function (b) {
      var tg = L.apply(null, mouthAt(b.u)); b.tx = tg[0]; b.ty = tg[1]; var dx = tg[0] - b.x, dy = tg[1] - b.y, d = Math.hypot(dx, dy) || 1;
      var sp = Math.min(650, 60 + 9000 / (d + 50));
      var vx = dx / d * sp, vy = dy / d * sp, nb = near(b.x, b.y), zone = 46;
      if (nb && nb.d < zone) {
        // нормаль к ближайшему краю
        var o = nb.o, e = 1.5;
        var nx = sdf(o, b.x + e, b.y) - sdf(o, b.x - e, b.y), ny = sdf(o, b.x, b.y + e) - sdf(o, b.x, b.y - e), nl = Math.hypot(nx, ny) || 1;
        nx /= nl; ny /= nl;
        var s = Math.max(0, Math.min(1, 1 - nb.d / zone)), vn = vx * nx + vy * ny;
        if (vn < 0) {
          // убираем движение в текст и пускаем вдоль края в ту сторону, куда ближе к знаку
          vx -= nx * vn * s; vy -= ny * vn * s;
          var tx = -ny, ty = nx, dot = (tx * dx + ty * dy) / d;
          // упершись в левый край, грань один раз выбирает: обойти сверху или снизу
          if (Math.abs(dot) < 0.5) { if (!b.side) b.side = b.y < A.tcy ? -1 : 1; if (ty * b.side < 0) { tx = -tx; ty = -ty; } }
          else if (dot < 0) { tx = -tx; ty = -ty; }
          // у самого края грань идет вдоль него, дальше от края поворачивает к знаку
          vx += (tx * sp - vx) * s; vy += (ty * sp - vy) * s;
        }
        if (nb.d < 0) { vx += nx * 300; vy += ny * 300; }
      }
      return [vx, vy, d];
    };
    var tri = function (r, a, p) {
      g.beginPath();
      for (var i = 0; i < 3; i++) {
        var ang = a + i * 2.094 + (p ? (p[i] - 0.5) * 0.9 : 0), rr = r * (p ? 0.7 + p[i] * 0.6 : 1);
        i ? g.lineTo(Math.cos(ang) * rr, Math.sin(ang) * rr) : g.moveTo(Math.cos(ang) * rr, Math.sin(ang) * rr);
      }
      g.closePath(); g.fill();
    };
    var poly = function (pts, sc) {
      g.beginPath();
      for (var i = 0; i < pts.length; i += 2) { var q = L(pts[i], pts[i + 1], sc); i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1]); }
      g.closePath(); g.fill();
    };
    // многоуворот в середине знака: водоворот из множества граней. Каждая идет по многоугольнику
    // в форме проема знака, который сужается к центру, поэтому получается многоугольная спираль.
    // Ближе к центру грани мельче и быстрее, в центре исчезают, а справа выходят ровные ряды.
    var HOLLOW = [[125,152],[255,118],[385,152],[345,285],[255,378],[155,280]], HC = [253, 236];
    var UT = (function () {
      var pts = HOLLOW.map(function (q) { return [q[0] - HC[0], q[1] - HC[1]]; }), len = [0], tot = 0;
      for (var i = 0; i < pts.length; i++) { var a = pts[i], b = pts[(i + 1) % pts.length]; tot += Math.hypot(b[0] - a[0], b[1] - a[1]); len.push(tot); }
      return { pts: pts, len: len, tot: tot };
    })();
    // точка на сужающемся многоугольнике: f доля пути по кругу, s размер от 1 (проем) до 0 (центр)
    var whirl = function (f, s) {
      var d = ((f % 1) + 1) % 1 * UT.tot, i = 0;
      while (i < UT.pts.length - 1 && UT.len[i + 1] < d) i++;
      var a = UT.pts[i], b = UT.pts[(i + 1) % UT.pts.length], k = (d - UT.len[i]) / ((UT.len[i + 1] - UT.len[i]) || 1);
      var p = L(HC[0] + (a[0] + (b[0] - a[0]) * k) * s, HC[1] + (a[1] + (b[1] - a[1]) * k) * s);
      return [p[0], p[1], Math.atan2(b[1] - a[1], b[0] - a[0])];
    };
    var S0 = 0.86, ARMS = 3;
    var swirlAdd = function (f, s, c, r) {
      (A.sw = A.sw || []).push({ f: f, s: s, c: c, r: r || rnd(0.75, 1.25), p: [rnd(0, 1), rnd(0, 1), rnd(0, 1)] });
    };
    var swirlSeed = function () {
      // грани идут рукавами: рукав задается начальной долей пути, спираль закручивает его сама
      var tone = Math.random(), arm = Math.floor(Math.random() * ARMS);
      swirlAdd(arm / ARMS + rnd(-0.05, 0.05) + (A.t || 0) * 0.02, S0, tone < 0.26 ? GOLD : tone < 0.8 ? '#5B8DFF' : '#A8BEF0');
    };
    var swirlStep = function (dt) {
      var want = A.mobile ? 140 : 280;
      A.sw = A.sw || [];
      if (A.sw.length < want) { var need = Math.min(4, want - A.sw.length); for (var i = 0; i < need; i++) if (Math.random() < 0.5) swirlSeed(); }
      A.sw = A.sw.filter(function (m) {
        m.s -= dt * 0.075 * (0.3 + m.s);
        m.f += dt * 0.09 / (m.s + 0.15);
        return m.s > 0.035;
      });
    };
    var drawSpin = function () {
      var base = Math.max(3, A.R * 0.04);
      (A.sw || []).forEach(function (m) {
        var q = whirl(m.f, m.s), t = m.s / S0;
        // хвост по ходу вращения
        var pv = whirl(m.f - 0.012 / (m.s + 0.2), m.s + 0.004);
        g.globalAlpha = 0.28 * Math.min(1, t * 3); g.strokeStyle = m.c; g.lineWidth = Math.max(1, base * 0.35 * (0.4 + t));
        g.beginPath(); g.moveTo(pv[0], pv[1]); g.lineTo(q[0], q[1]); g.stroke();
        g.globalAlpha = Math.min(1, t * 4); g.fillStyle = m.c;
        g.save(); g.translate(q[0], q[1]); g.rotate(q[2] - 0.35); g.scale(1.35, 0.8);
        tri(base * m.r * (0.35 + 0.75 * t), 0, m.p); g.restore();
      });
      // втянутые грани долетают до края водоворота своим цветом и уходят в него
      A.ins = (A.ins || []).filter(function (m) {
        m.k += (A.dt || 0) / 0.45;
        if (m.k >= 1) { if ((A.sw || []).length < (A.mobile ? 170 : 330)) swirlAdd(m.f, S0, m.c, 1.3); return false; }
        var q = whirl(m.f, S0), e = m.k * m.k * (3 - 2 * m.k), x = m.x + (q[0] - m.x) * e, y = m.y + (q[1] - m.y) * e;
        g.globalAlpha = 1; g.fillStyle = m.c;
        g.save(); g.translate(x, y); g.rotate(m.a + (q[2] - m.a) * e); tri(m.r + (base * 1.3 - m.r) * e, 0, m.p); g.restore();
        return true;
      });
      // сердцевина: маленький многоугольник, вспыхивает, когда знак глотает грани
      var core = Math.min(1, 0.55 + A.glow * 0.06 + Math.sin(A.t * 3) * 0.08);
      g.globalAlpha = core; g.fillStyle = GOLD; g.beginPath();
      UT.pts.forEach(function (o, i) { var p = L(HC[0] + o[0] * 0.07, HC[1] + o[1] * 0.07); i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]); });
      g.closePath(); g.fill();
      g.globalAlpha = 1;
    };
    var drawMark = function () {
      // знак сжимается, когда глотает грани, и пружинит обратно
      var sc = 1 - Math.min(0.06, A.sq * 0.012);
      FACETS.forEach(function (f) { g.fillStyle = f[0]; poly(f[1], sc); });
      if (A.glow > 0.02) {
        g.globalAlpha = Math.min(0.5, A.glow * 0.05);
        g.fillStyle = '#FFFFFF'; poly(FACETS[4][1], sc);
        g.globalAlpha = 1;
      }
    };
    var drawRows = function () {
      var lanes = 7, gap = Math.max(26, A.R * 0.3), size = Math.max(4.5, A.R * 0.042);
      A.flow = (A.flow || 0) + (40 + Math.min(30, A.glow * 2)) * (A.dt || 0);
      for (var l = 0; l < lanes; l++) {
        // ряды выходят из правой стороны знака (верх 100, низ 380 в координатах знака)
        var ly = 140 + (360 - 140) * l / (lanes - 1);
        var lx = ly < 172 ? 398 + (453 - 398) * (ly - 80) / 92 : 453 - (453 - 303) * (ly - 172) / 258;
        var p0 = L(lx, ly), y = p0[1], x0 = p0[0] + 12, off = (A.flow + l * gap * 0.37) % gap;
        g.fillStyle = l >= 2 && l <= 4 ? GOLD : '#5B8DFF';
        for (var x = x0 + off; x < A.W + 10; x += gap) {
          g.globalAlpha = Math.max(0, Math.min(1, (A.W - x) / (A.W * 0.2), (x - x0) / (A.R * 0.3)));
          g.save(); g.translate(x, y); tri(size, 0, null); g.restore();
        }
      }
      g.globalAlpha = 1;
    };
    var step = function (dt) {
      A.dt = dt;
      var want = A.mobile ? 55 : 120;
      for (var q = 0; q < 3 && A.bits.length < want; q++) if (Math.random() < 0.4) spawn(false);
      A.bits = A.bits.filter(function (b) {
        b.age += dt;
        var f = field(b);
        // скорость меняется плавно, но поле сильнее разгона: грань не уходит со своей линии
        var mix = f[2] < A.R * 0.6 ? 1 : Math.min(1, 10 * dt);
        b.vx += (f[0] - b.vx) * mix; b.vy += (f[1] - b.vy) * mix;
        var v = Math.hypot(b.vx, b.vy) || 1;
        // у знака грань идет прямо в точку входа и не может ее проскочить
        if (v * dt >= f[2]) { b.x = b.tx; b.y = b.ty; f[2] = 0; } else { b.x += b.vx * dt; b.y += b.vy * dt; }
        if (b.y < A.top) b.y += (A.top - b.y) * Math.min(1, 8 * dt);
        b.a += b.va * dt * Math.max(0.1, 1 - (1 - Math.min(1, f[2] / A.R)));
        b.d = f[2];
        if (f[2] < 3) { if ((A.ins || []).length < 24) { (A.ins = A.ins || []).push({ x: b.x, y: b.y, c: b.c, r: b.r, a: b.a, p: b.p, k: 0, f: 1 - b.u * 0.3 }); }
          A.glow += 1; A.sq += 1; A.got = (A.got || 0) + 1; return false; }
        if (b.age > 40) { A.lost = (A.lost || 0) + 1; return false; }
        return true;
      });
      swirlStep(dt);
      A.glow *= Math.pow(0.04, dt);
      A.sq *= Math.pow(0.002, dt);
    };
    var draw = function () {
      if (!A.trace) g.clearRect(0, 0, A.W, A.H);
      drawRows();
      var near = A.R * 0.9;
      A.bits.forEach(function (b) {
        var v = Math.hypot(b.vx, b.vy) || 1, dir = Math.atan2(b.vy, b.vx);
        // у знака грань вытягивается по ходу и сжимается: ее затягивает
        var c = b.d === undefined ? 1 : Math.max(0, Math.min(1, b.d / near));
        var len = 1 + (1 - c) * 1.8, thin = 0.25 + 0.75 * c;
        if (v > 90) {
          var tl = Math.min(80, v * 0.07);
          var grd = g.createLinearGradient(b.x, b.y, b.x - Math.cos(dir) * tl, b.y - Math.sin(dir) * tl);
          grd.addColorStop(0, b.c); grd.addColorStop(1, 'rgba(10,24,56,0)');
          g.globalAlpha = 0.6; g.strokeStyle = grd; g.lineWidth = Math.max(1, b.r * 0.4 * thin);
          g.beginPath(); g.moveTo(b.x, b.y); g.lineTo(b.x - Math.cos(dir) * tl, b.y - Math.sin(dir) * tl); g.stroke();
        }
        g.globalAlpha = Math.min(1, b.age / 0.5);
        g.fillStyle = b.c;
        g.save(); g.translate(b.x, b.y); g.rotate(dir); g.scale(len * (0.4 + 0.6 * c), thin);
        tri(b.r, b.a - dir, b.p); g.restore();
      });
      g.globalAlpha = 1;
      drawSpin();
      drawMark();
    };
    var loop = function (now) {
      if (!A.on) return;
      var dt = Math.min(0.05, (now - (A.last || now)) / 1000); A.last = now;
      A.t += dt; step(dt); draw();
      requestAnimationFrame(loop);
    };
    if (/debug-hero/.test(location.search)) { window.__hero = A; A.field = field; }
    layout();
    for (var n = 0; n < (A.mobile ? 55 : 120); n++) spawn(true);
    // водоворот сразу заполнен: грани на разной глубине
    for (var n2 = 0; n2 < (A.mobile ? 140 : 280); n2++) { swirlSeed(); var w = A.sw[A.sw.length - 1]; w.s = rnd(0.05, S0); w.f += Math.random(); }
    window.addEventListener('resize', function () { layout(); if (reduce) draw(); });
    if (reduce) { draw(); }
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
