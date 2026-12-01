'use strict';
// Справка программы «Домовой» на сайте: страницы собираются из той же справки, что встроена в программу
// (src/Domovoy.App/wwwroot/help.js в репозитории программы «Домовой»), снимки берутся оттуда же.
//   node scripts/help-build.js [путь к репозиторию программы «Домовой»]   (по умолчанию ../domovoy рядом с этим репозиторием)
// Пишет public/domovoy/help/*.html, help/img/*.png и help/search.json. Запускать после каждого изменения справки.

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const bzv = path.resolve(process.argv[2] || path.join(root, '..', 'domovoy'));
const www = path.join(bzv, 'src', 'Domovoy.App', 'wwwroot');
const out = path.join(root, 'public', 'domovoy', 'help');

const ctx = {};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(www, 'help.js'), 'utf8') + '\n;this.BOOK = HELP_BOOK; this.PARTS = HELP_PARTS; this.INFO = typeof HELP_PART_INFO === "undefined" ? [] : HELP_PART_INFO; this.PICO = typeof HELP_PART_ICON === "undefined" ? [] : HELP_PART_ICON.map(k => ICO[k] || "");', ctx);
const BOOK = ctx.BOOK, PARTS = ctx.PARTS, INFO = ctx.INFO, PICO = ctx.PICO || [];
// значок раздела: разделы справки не идут по порядку, поэтому не номера
const pico = i => PICO[i] ? `<span class="hp-ico">${svg(PICO[i])}</span>` : '';
const ids = new Set(BOOK.map(a => a.id));

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const text = h => h.replace(/<figure[\s\S]*?<\/figure>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();

// Ссылки внутри справки программы (#help-id) становятся адресами страниц, снимки лежат рядом в img/
function body(a) {
  let h = a.html.replace(/href="#help-([\w-]+)"/g, (m, id) => {
    if (!ids.has(id)) throw new Error(`Статья ${a.id}: ссылка на неизвестную статью ${id}`);
    return `href="${id}.html"`;
  });
  h = h.replace(/src="help\/img\//g, 'src="img/');
  const left = h.match(/href="#[^"]*"/);
  if (left) throw new Error(`Статья ${a.id}: ссылка внутри программы ${left[0]} на сайте не работает`);
  return h;
}

// Для статей: первое предложение как описание страницы
const lead = a => { const t = text(a.html); const m = t.match(/^.{40,220}?[.!?](\s|$)/); return (m ? m[0] : t.slice(0, 200)).trim(); };

const ICON = {
  home: '<path d="M4 11.5 12 5l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5h-5v5H5a1 1 0 0 1-1-1z"/>',
  map: '<path d="M5 19c3-6 11-2 14-9"/><circle cx="5" cy="19" r="2"/><circle cx="19" cy="6" r="2"/>',
  book: '<path d="M5 4.5h9a3 3 0 0 1 3 3V20H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h9"/>',
  mail: '<path d="M4 6h16v12H4z"/><path d="M4 7l8 6 8-6"/>',
};
const svg = d => `<svg viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</g></svg>`;
const THEME_BTN = `<button type="button" id="theme" class="theme-btn" aria-label="Светлая или темная тема"><svg viewBox="0 0 24 24" aria-hidden="true"><g class="ic-sun"><circle cx="12" cy="12" r="4.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 2v2.5M12 19.5V22M4.2 4.2l1.8 1.8M18 18l1.8 1.8M2 12h2.5M19.5 12H22M4.2 19.8 6 18M18 6l1.8-1.8" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></g><path class="ic-moon" d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/></svg></button>`;

function page({ file, title, desc, head, main }) {
  return `<!doctype html>
<html lang="ru">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="theme-color" content="#1F5FD1">
<link rel="icon" href="../assets/mark.svg?v=3" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Onest:wght@400;500;600;700;800&display=swap">
<link rel="stylesheet" href="../assets/site.css?v=q4">
<link rel="stylesheet" href="../assets/help.css?v=${VER}">
<script>try{var t=localStorage.getItem("theme");if(t)document.documentElement.dataset.theme=t}catch(e){}</script>
</head>
<body class="help-page">

<div class="band rm-head hp-head">
  <header class="top">
    <div class="wrap">
      <a class="brand wordmark" href="../" aria-label="Домовой, на главную"><img src="../assets/mark-w.svg?v=3" alt="" width="30" height="30"><span>Домовой</span></a>
      <nav class="nav" aria-label="Разделы">
        <a class="opt" href="../">Главная</a>
        <a class="opt" href="./" aria-current="page">Справка</a>
        <a class="opt" href="../roadmap.html">Дорожная карта</a>
        <a class="opt qd-link" href="/">QazDefense</a>
        ${THEME_BTN}
      </nav>
    </div>
  </header>
  <div class="wrap">${head}</div>
</div>

${main}

<nav class="tabbar" aria-label="Разделы">
  <a href="../">${svg(ICON.home)}<span>Главная</span></a>
  <a href="./" aria-current="page">${svg(ICON.book)}<span>Справка</span></a>
  <a href="../roadmap.html">${svg(ICON.map)}<span>Карта</span></a>
  <a href="/contacts#form">${svg(ICON.mail)}<span>Заявка</span></a>
</nav>

<footer>
  <div class="wrap foot-grid">
    <nav class="foot-links" aria-label="Ссылки">
      <a class="foot-dl" href="https://github.com/qazdefense/domovoy-releases/releases/latest/download/Domovoy-Setup.exe"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3v12M7 10l5 5 5-5M5 21h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>Скачать</a>
      <a href="/domovoy/help/">Справка</a>
      <a href="/domovoy/roadmap.html">Дорожная карта</a>
      <a href="https://github.com/qazdefense/domovoy-releases/releases">Все выпуски</a>
      <a href="/contacts#form">Оставить заявку</a>
    </nav>
    <span class="foot-copy">© QazDefense 2026</span>
  </div>
</footer>

<div class="hp-zoom" id="zoom" hidden><button type="button" class="hp-zoom-x" aria-label="Закрыть">${svg('<path d="M6 6l12 12M18 6 6 18"/>')}</button><div class="hp-zoom-box"></div></div>
<button type="button" class="to-top" id="toTop" aria-label="Наверх"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
<script src="../assets/deck.js?v=2"></script>
<script src="../assets/help.js?v=${VER}"></script>
</body>
</html>
`;
}

const SEARCH = `<div class="hp-search" role="search">
  ${svg('<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/>')}
  <input type="search" id="hq" placeholder="Поиск по справке" autocomplete="off" aria-label="Поиск по справке" aria-controls="hres">
  <kbd>/</kbd>
  <div class="hp-res" id="hres" role="listbox" hidden></div>
</div>`;

function toc(cur) {
  return `<nav class="hp-toc" aria-label="Оглавление">
  <details class="hp-toc-box" open>
    <summary>Оглавление</summary>
    ${PARTS.map((p, i) => `<div class="hp-part${BOOK.some(a => a.part === i && a.id === cur) ? ' cur' : ''}"><p>${pico(i)}${esc(p)}</p><ul>${BOOK.filter(a => a.part === i).map(a =>
      `<li><a href="${a.id}.html"${a.id === cur ? ' aria-current="page"' : ''}>${esc(a.short || a.title)}</a></li>`).join('')}</ul></div>`).join('\n    ')}
  </details>
</nav>`;
}

const VER = Date.now().toString(36);
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(path.join(out, 'img'), { recursive: true });

// Снимки: только те, что встречаются в статьях
const used = new Set();
for (const a of BOOK) for (const m of a.html.matchAll(/src="help\/img\/([^"]+)"/g)) used.add(m[1]);
for (const f of used) fs.copyFileSync(path.join(www, 'help', 'img', f), path.join(out, 'img', f));

// Статьи
BOOK.forEach((a, i) => {
  const pv = BOOK[i - 1], nx = BOOK[i + 1];
  const arrow = d => `<span class="harr">${svg(d)}</span>`;
  const pn = `<nav class="hpn" aria-label="Соседние статьи">${pv ? `<a class="pv" href="${pv.id}.html">${arrow('<path d="M15 6l-6 6 6 6"/>')}<span class="ht"><small>Назад</small>${esc(pv.title)}</span></a>` : '<span></span>'}${nx ? `<a class="nx" href="${nx.id}.html"><span class="ht"><small>Дальше</small>${esc(nx.title)}</span>${arrow('<path d="M9 6l6 6-6 6"/>')}</a>` : ''}</nav>`;
  fs.writeFileSync(path.join(out, a.id + '.html'), page({
    title: `${a.title}: справка программы «Домовой»`,
    desc: lead(a),
    head: `<p class="hp-crumb"><a href="./">Справка</a><span aria-hidden="true">/</span>${esc(PARTS[a.part])}</p><h1>${esc(a.title)}</h1>`,
    main: `<main class="wrap hp-grid">
${toc(a.id)}
<div class="hp-main">
${SEARCH}
<div class="hp-prog" aria-hidden="true"><i></i></div>
<article class="hart">
${body(a)}
</article>
${pn}
</div>
</main>`,
  }));
});

// Оглавление справки
const STEPS = [ // порядок из статьи «Обновление до последнего релиза»
  ['Проверка', 'вход в базу, конфигурация на поддержке'],
  ['Загрузка', 'релизы и исправления с портала 1С:ИТС'],
  ['Блокировка', 'вход закрыт, сеансы завершены'],
  ['Копия', 'до любых изменений'],
  ['Тестирование', 'и исправление базы'],
  ['Релизы', 'по цепочке до последнего'],
  ['Обработчики', 'обновления в режиме 1С:Предприятия'],
  ['Исправления', 'патчи для новой версии'],
  ['Разблокировка', 'итог в отчете'],
];
const CHEV = '<svg class="hp-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const START = ['install', 'setup', 'bases'].map(id => BOOK.find(a => a.id === id)).filter(Boolean);
fs.writeFileSync(path.join(out, 'index.html'), page({
  title: 'Справка программы «Домовой»',
  desc: 'Руководство программы «Домовой»: установка, список баз, обновление, резервные копии, расписание, отчеты и разбор ошибок, со снимками экрана.',
  head: `<h1>Справка</h1><p>Руководство по программе «Домовой»: от установки до разбора ошибок. Та же справка встроена в программу, кнопка «?» в шапке.</p>`,
  main: `<main class="wrap hp-index">
${SEARCH}
<section class="hp-sec">
  <h2>С чего начать</h2>
  <ol class="hp-start">${START.map(a => `<li><a href="${a.id}.html"><b>${esc(a.title)}</b><span>${esc(lead(a))}</span></a></li>`).join('')}</ol>
</section>
<section class="hp-sec">
  <h2>Как проходит обновление базы</h2>
  <p class="hp-sub">Шаги по порядку. Какие из них выполнять, задается в «Запуске» и в задании расписания. Подробно в статье «<a href="update.html">Обновление до последнего релиза</a>».</p>
  <ol class="hp-flow">${STEPS.map(s => `<li><b>${s[0]}</b><span>${s[1]}</span></li>`).join('')}</ol>
</section>
<section class="hp-sec">
  <h2>Разделы справки</h2>
  <div class="hp-parts">${PARTS.map((p, i) => `<div class="hp-card"><div class="hp-ci"><h3>${pico(i)}${esc(p)}</h3>${INFO[i] ? `<p>${esc(INFO[i])}</p>` : ''}</div><ul>${BOOK.filter(a => a.part === i).map(a => `<li><a href="${a.id}.html"><span>${esc(a.title)}</span>${CHEV}</a></li>`).join('')}</ul></div>`).join('')}</div>
</section>
</main>`,
}));

// Поиск: заголовок, раздел и текст каждой статьи
fs.writeFileSync(path.join(out, 'search.json'), JSON.stringify(BOOK.map(a => ({ id: a.id, t: a.title, p: PARTS[a.part], x: text(a.html) }))));
console.log(`Справка: ${BOOK.length} статей, ${used.size} снимков, из ${path.relative(root, www)}`);
