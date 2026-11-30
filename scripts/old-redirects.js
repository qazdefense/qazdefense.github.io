// Программа «Базовод» переименована в «Домовой»: сайт переехал с /bazovod/ на /domovoy/.
// Для каждой страницы нового раздела кладет на старом месте страницу-перенаправление: старые ссылки и справка
// в уже установленных программах ведут туда. Запускать после help-build.js, перед публикацией.
//   node scripts/old-redirects.js
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..', 'public');
const pairs = [['domovoy', 'bazovod'], [path.join('solutions', 'domovoy'), path.join('solutions', 'bazovod')]];
let n = 0;

function walk(dir, rel, fn) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const r = path.join(rel, e.name);
    if (e.isDirectory()) walk(path.join(dir, e.name), r, fn);
    else if (e.name.endsWith('.html')) fn(r);
  }
}

for (const [neu, old] of pairs) {
  const from = path.join(root, neu);
  const to = path.join(root, old);
  fs.rmSync(to, { recursive: true, force: true });
  walk(from, '', (rel) => {
    const url = '/' + [neu, rel].join('/').split(path.sep).join('/').replace(/index\.html$/, '');
    const file = path.join(to, rel);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, `<!doctype html>
<html lang="ru"><head><meta charset="utf-8">
<title>Домовой</title>
<meta name="robots" content="noindex">
<link rel="canonical" href="https://qazdefense.github.io${url}">
<meta http-equiv="refresh" content="0; url=${url}">
<script>location.replace(${JSON.stringify(url)} + location.hash)</script>
</head><body><p>Программа «Базовод» теперь называется «Домовой». <a href="${url}">Перейти на новую страницу</a>.</p></body></html>
`);
    n++;
  });
}
console.log(`перенаправлений: ${n}`);
