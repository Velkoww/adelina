// Сглобява dist/ – само публичните файлове на сайта. Статиите идват от базата (D1) през Worker-а.
// Пуска се автоматично от wrangler при deploy ("build" в wrangler.jsonc).
import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = path.join(ROOT, 'dist');

// Какво НЕ отива в публичния сайт
const SKIP = new Set(['.git', '.github', 'node_modules', 'dist', 'scripts', '_templates', 'src', 'migrations',
  'admin', 'docs', 'wrangler.jsonc', '.wrangler', '.dev.vars', 'package.json', 'package-lock.json', '.gitignore',
  'README.md', 'CLAUDE.md', '.assetsignore']);

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
for (const name of fs.readdirSync(ROOT)) {
  if (SKIP.has(name) || name.startsWith('.')) continue;
  fs.cpSync(path.join(ROOT, name), path.join(OUT, name), { recursive: true });
}
// Панелът – на скрития адрес
fs.cpSync(path.join(ROOT, 'admin'), path.join(OUT, 'admin1311'), { recursive: true });
// Статичните копия на статиите в statii/<адрес>/ са само за стария адрес в Pages – тук статиите идват от базата
for (const d of fs.readdirSync(path.join(OUT, 'statii'), { withFileTypes: true })) {
  if (d.isDirectory()) fs.rmSync(path.join(OUT, 'statii', d.name), { recursive: true, force: true });
}
console.log('Готово: dist/');

// Discover the two primary fonts before CSS parsing. Keep each page's language subset.
for (const name of fs.readdirSync(OUT, {recursive:true})) {
  if (!name.endsWith('.html') || name.startsWith('admin1311')) continue;
  const file = path.join(OUT,name);
  const page = fs.readFileSync(file,'utf8');
  const subset = /<html[^>]+lang="en"/.test(page) ? 'latin' : 'cyrillic';
  const hints = ['manrope','lora'].map(font =>
    `<link rel="preload" href="/assets/fonts/${font}-${subset}-wght-normal.woff2" as="font" type="font/woff2" crossorigin>`
  ).join('\n');
  if (page.includes('/assets/fonts.css')) fs.writeFileSync(file,page.replace('</title>', '</title>\n'+hints));
}

// A branch preview must not compete with the public domain.
const branch = process.env.WORKERS_CI_BRANCH || process.env.CF_PAGES_BRANCH;
if (process.env.SITE_PREVIEW === '1' || (branch && branch !== 'main')) {
  for (const name of fs.readdirSync(OUT, {recursive:true})) {
    if (!name.endsWith('.html')) continue;
    const file = path.join(OUT, name);
    const page = fs.readFileSync(file, 'utf8');
    if (!page.includes('name="robots"')) fs.writeFileSync(file, page.replace('</head>', '<meta name="robots" content="noindex, nofollow">\n</head>'));
  }
}
