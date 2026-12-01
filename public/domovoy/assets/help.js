// Справка программы «Домовой» на сайте: поиск по статьям и крупный снимок по щелчку
(function () {
  "use strict";
  var q = document.getElementById("hq"), res = document.getElementById("hres"), data = null, pick = -1;

  function esc(s) { return s.replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  var YO = new RegExp(String.fromCharCode(1105), "g"), YE = String.fromCharCode(1077);
  function norm(s) { return s.toLowerCase().replace(YO, YE); }
  function mark(s, words) {
    var h = esc(s);
    words.forEach(function (w) { if (w) h = h.replace(new RegExp("(" + w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ")", "gi"), "<mark>$1</mark>"); });
    return h;
  }
  function snippet(x, words) {
    var n = norm(x), at = -1;
    words.some(function (w) { at = n.indexOf(w); return at >= 0; });
    if (at < 0) return x.slice(0, 140) + (x.length > 140 ? "…" : "");
    var a = Math.max(0, at - 50), b = Math.min(x.length, at + 110);
    return (a ? "…" : "") + x.slice(a, b) + (b < x.length ? "…" : "");
  }
  function show() {
    var v = norm(q.value.trim());
    if (!v) { res.hidden = true; pick = -1; return; }
    // Слово в любой форме: «копия», «копии», «копий» ищутся по общему началу
    var words = v.split(/\s+/).filter(Boolean).map(function (w) { return w.length > 4 ? w.slice(0, Math.max(4, w.length - 2)) : w; });
    var found = data.map(function (a) {
      var t = norm(a.t), x = norm(a.x), s = 0;
      for (var i = 0; i < words.length; i++) {
        var w = words[i];
        if (t.indexOf(w) >= 0) s += 10; else if (x.indexOf(w) >= 0) s += 1; else return null;
      }
      return { a: a, s: s };
    }).filter(Boolean).sort(function (p, r) { return r.s - p.s; }).slice(0, 8);
    pick = -1;
    res.innerHTML = found.length ? found.map(function (f) {
      return '<a role="option" href="' + f.a.id + '.html"><b>' + mark(f.a.t, words) + "</b><small>" + esc(f.a.p) + ": " + mark(snippet(f.a.x, words), words) + "</small></a>";
    }).join("") : '<div class="none">Ничего не нашлось. Попробуйте другое слово, например «копия» или «хранилище».</div>';
    res.hidden = false;
  }
  function move(d) {
    var items = res.querySelectorAll("a");
    if (!items.length) return;
    if (pick >= 0) items[pick].classList.remove("on");
    pick = (pick + d + items.length) % items.length;
    items[pick].classList.add("on");
    items[pick].scrollIntoView({ block: "nearest" });
  }
  if (q && res) {
    var load = function () {
      if (data) return Promise.resolve();
      return fetch("search.json").then(function (r) { return r.json(); }).then(function (d) { data = d; });
    };
    q.addEventListener("focus", load);
    q.addEventListener("input", function () { load().then(show); });
    q.addEventListener("keydown", function (e) {
      if (e.key === "ArrowDown") { e.preventDefault(); move(1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); move(-1); }
      else if (e.key === "Enter") { var a = res.querySelectorAll("a")[pick < 0 ? 0 : pick]; if (a) location.href = a.href; }
      else if (e.key === "Escape") { q.value = ""; res.hidden = true; q.blur(); }
    });
    document.addEventListener("click", function (e) { if (!e.target.closest(".hp-search")) res.hidden = true; });
    document.addEventListener("keydown", function (e) {
      if (e.key === "/" && !/INPUT|TEXTAREA/.test(document.activeElement.tagName)) { e.preventDefault(); q.focus(); }
    });
  }

  // Крупный снимок
  var zoom = document.getElementById("zoom");
  if (zoom) {
    var box = zoom.querySelector(".hp-zoom-box"), last = null;
    var close = function () { zoom.hidden = true; box.innerHTML = ""; document.body.style.overflow = ""; if (last) last.focus(); };
    document.querySelectorAll(".hart .hshot").forEach(function (s) {
      s.tabIndex = 0;
      s.setAttribute("role", "button");
      s.setAttribute("aria-label", "Открыть снимок крупно");
      var open = function () { last = s; box.innerHTML = ""; box.appendChild(s.cloneNode(true)); zoom.hidden = false; document.body.style.overflow = "hidden"; zoom.querySelector(".hp-zoom-x").focus(); };
      s.addEventListener("click", open);
      s.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
    });
    zoom.addEventListener("click", close);
    document.addEventListener("keydown", function (e) { if (e.key === "Escape" && !zoom.hidden) close(); });
  }

  // В узком окне оглавление свернуто
  var toc = document.querySelector(".hp-toc-box");
  if (toc && matchMedia("(max-width: 980px)").matches) toc.open = false;
})();

// Полоса чтения статьи: плавно заполняется по мере прокрутки
(function () {
  var bar = document.querySelector(".hp-prog i"); if (!bar) return;
  var art = document.querySelector(".hart");
  function set() {
    var r = art.getBoundingClientRect(), total = r.height - innerHeight * 0.6;
    var k = total > 0 ? Math.min(1, Math.max(0, -r.top / total)) : 1;
    bar.style.transform = "scaleX(" + k + ")";
  }
  addEventListener("scroll", set, { passive: true }); addEventListener("resize", set); set();
})();
