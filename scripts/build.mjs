// Сглобява сайта в папка dist/: копира статичните файлове и генерира статиите
// от content/statii/*.md (страница за всяка статия, списък, блок на началната страница, sitemap).
// Стартиране: npm run build   (Cloudflare Pages: build command "npm run build", output "dist")
import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { Marked } from 'marked';
import { PANEL } from '../lib/admin-auth.js';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const OUT = path.join(ROOT, 'dist');
const SITE = (process.env.SITE_URL || 'https://adelina-demo.pages.dev').replace(/\/$/, '');

// Какво НЕ се копира в публичния сайт
const SKIP = new Set(['.git', '.github', 'node_modules', 'dist', 'content', 'scripts', '_templates',
  'functions', 'lib', 'admin', 'docs', 'worker', 'wrangler.jsonc', '.wrangler', '.dev.vars', 'package.json', 'package-lock.json', '.gitignore', 'README.md', 'CLAUDE.md']);

// Цветове на корицата (картичката) – стойностите съвпадат с дизайна на сайта
const COLORS = {
  roza:    ['#e4c6bf', '#c99a4a'],
  slivova: ['#563a59', '#e4c6bf'],
  zlatna:  ['#c99a4a', '#3d2740'],
  tamna:   ['#3d2740', '#c99a4a'],
};

const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const isoDate = d => (d instanceof Date ? d.toISOString() : String(d)).slice(0, 10);
const bgDate = iso => new Intl.DateTimeFormat('bg-BG', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
  .format(new Date(iso + 'T00:00:00Z')).replace(/\s*г\.?$/, '');
const absUrl = u => (/^https?:\/\//.test(u) ? u : SITE + (u.startsWith('/') ? u : '/' + u));

// Кирилица → латиница за адреса (slug), ако статията няма зададен
const TR = { а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ж:'zh',з:'z',и:'i',й:'y',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'h',ц:'ts',ч:'ch',ш:'sh',щ:'sht',ъ:'a',ь:'y',ю:'yu',я:'ya' };
const slugify = s => String(s).toLowerCase().split('').map(c => TR[c] ?? c).join('')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);

/* ---------- 1. Копиране на статичните файлове ---------- */
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
for (const name of fs.readdirSync(ROOT)) {
  if (SKIP.has(name)) continue;
  fs.cpSync(path.join(ROOT, name), path.join(OUT, name), { recursive: true });
}
// Панелът за статии отива на скрития адрес (вход: functions/<адрес>/_middleware.js)
fs.cpSync(path.join(ROOT, 'admin'), path.join(OUT, PANEL.slice(1)), { recursive: true });
// Старите ръчно писани статии (ако има) се заменят от генерираните
for (const d of fs.readdirSync(path.join(OUT, 'statii'), { withFileTypes: true })) {
  if (d.isDirectory()) fs.rmSync(path.join(OUT, 'statii', d.name), { recursive: true, force: true });
}

/* ---------- 2. Четене на статиите ---------- */
const dir = path.join(ROOT, 'content', 'statii');
const posts = [];
for (const file of fs.existsSync(dir) ? fs.readdirSync(dir) : []) {
  if (!file.endsWith('.md')) continue;
  const { data, content } = matter(fs.readFileSync(path.join(dir, file), 'utf8'));
  if (data.draft === true) continue;                // черновите не се публикуват
  if (!data.title || !data.date) { console.warn(`Пропускам ${file}: липсва заглавие или дата`); continue; }
  const slug = slugify(data.slug || data.title) || file.replace(/\.md$/, '');
  const words = content.replace(/[#>*_\-\[\]()`]/g, ' ').split(/\s+/).filter(Boolean).length;
  posts.push({
    ...data, slug, content,
    date: isoDate(data.date),
    readtime: Number(data.readtime) > 0 ? Math.round(Number(data.readtime)) : Math.max(1, Math.ceil(words / 180)),
    description: data.description || data.excerpt || '',
    excerpt: data.excerpt || data.description || '',
    lead: data.lead || '',
    color: COLORS[data.color] ? data.color : 'roza',
  });
}
posts.sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title, 'bg'));
const seen = new Set();
for (const p of posts) { while (seen.has(p.slug)) p.slug += '-2'; seen.add(p.slug); }

/* ---------- 3. Помощни части ---------- */
function card(p) {
  const [bg, dot] = COLORS[p.color];
  const url = `/statii/${p.slug}/`;
  const cover = p.image
    ? `<div class="cv cv-img"><img src="${esc(p.image)}" alt="" loading="lazy"></div>`
    : `<div class="cv" style="background:${bg}"><span style="width:160px;height:160px;right:-30px;top:-50px;background:${dot};opacity:.55"></span><span style="width:90px;height:90px;left:24px;bottom:-30px;background:#fff;opacity:.25"></span></div>`;
  return `<article class="ar">${cover}<div class="bd"><div class="mt">Статия · ${p.readtime} мин четене</div><h3><a href="${url}">${esc(p.title)}</a></h3><p>${esc(p.excerpt)}</p><a class="more" href="${url}" aria-label="Прочетете: ${esc(p.title)}">Прочетете статията →</a></div></article>`;
}

function renderBody(md) {
  const toc = [];
  const marked = new Marked({ gfm: true, breaks: false });
  marked.use({
    renderer: {
      heading({ tokens, depth }) {
        const text = this.parser.parseInline(tokens);
        if (depth <= 2) {                     // заглавията от ниво 1–2 стават раздели със съдържание
          const id = `s${toc.length + 1}`;
          toc.push({ id, text });
          return `<h2 id="${id}">${text}</h2>`;
        }
        return `<h3>${text}</h3>`;
      },
      link({ href, title, tokens }) {
        const text = this.parser.parseInline(tokens);
        const ext = /^https?:\/\//.test(href) && !href.startsWith(SITE);
        return `<a href="${esc(href)}"${title ? ` title="${esc(title)}"` : ''}${ext ? ' target="_blank" rel="noopener"' : ''}>${text}</a>`;
      },
      image({ href, title, text }) {
        return `<img src="${esc(href)}" alt="${esc(text)}"${title ? ` title="${esc(title)}"` : ''} loading="lazy" class="art-img">`;
      },
    },
  });
  const html = marked.parse(md);
  const tocHtml = toc.length >= 2
    ? `<nav class="toc" aria-label="Съдържание"><b>Съдържание</b><ol>${toc.map(t => `<li><a href="#${t.id}">${t.text}</a></li>`).join('')}</ol></nav>\n    `
    : '';
  return { html, tocHtml };
}

const fill = (tpl, vars) => tpl.replace(/\{\{([A-Z_]+)\}\}/g, (m, k) => (k in vars ? vars[k] : m));

/* ---------- 4. Страници на статиите ---------- */
const tpl = fs.readFileSync(path.join(ROOT, '_templates', 'statiya.html'), 'utf8');
for (const p of posts) {
  const url = `${SITE}/statii/${p.slug}/`;
  const { html, tocHtml } = renderBody(p.content);
  const ogImage = p.image ? absUrl(p.image) : `${SITE}/og-image.jpg`;
  const jsonld = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'BlogPosting', headline: p.title, description: p.description, inLanguage: 'bg',
        datePublished: p.date, dateModified: p.date, mainEntityOfPage: url, image: ogImage,
        author: { '@type': 'Person', name: 'Аделина Станева', jobTitle: 'Психолог', url: `${SITE}/za-men/` },
        publisher: { '@type': 'Person', name: 'Аделина Станева', url: `${SITE}/` } },
      { '@type': 'BreadcrumbList', itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Начало', item: `${SITE}/` },
        { '@type': 'ListItem', position: 2, name: 'Статии', item: `${SITE}/statii/` },
        { '@type': 'ListItem', position: 3, name: p.title, item: url } ] },
    ],
  };
  const more = posts.filter(o => o !== p).slice(0, 3).map(card).join('');
  const page = fill(tpl, {
    TITLE: esc(p.title),
    SEO_TITLE: esc(p.seo_title || p.title),
    DESCRIPTION: esc(p.description),
    URL: url,
    OG_IMAGE: esc(ogImage),
    JSONLD: JSON.stringify(jsonld).replace(/</g, '\\u003c'),
    LEAD: esc(p.lead),
    DATE_ISO: p.date,
    DATE_BG: bgDate(p.date),
    READTIME: String(p.readtime),
    COVER: p.image ? `<div class="art-cover"><div class="wrap"><img src="${esc(p.image)}" alt="${esc(p.image_alt || '')}"></div></div>\n` : '',
    TOC: tocHtml,
    BODY: html.trim(),
    TEMA_QS: p.tema ? `?tema=${encodeURIComponent(p.tema)}` : '',
    MORE: more,
  });
  // Ако няма други статии, махаме секцията „Още статии“
  const out = more ? page : page.replace(/\n<section class="more"[\s\S]*?<\/section>/, '');
  fs.mkdirSync(path.join(OUT, 'statii', p.slug), { recursive: true });
  fs.writeFileSync(path.join(OUT, 'statii', p.slug, 'index.html'), out);
}

/* ---------- 5. Списък със статии и блок на началната страница ---------- */
const empty = '<p class="lead">Скоро тук ще има статии.</p>';
function inject(file, list) {
  const f = path.join(OUT, file);
  const h = fs.readFileSync(f, 'utf8');
  if (!h.includes('<!-- STATII:START -->')) throw new Error(`Липсва маркер STATII в ${file}`);
  fs.writeFileSync(f, h.replace(/<!-- STATII:START -->[\s\S]*?<!-- STATII:END -->/,
    `<!-- STATII:START -->${list.length ? list.map(card).join('') : empty}<!-- STATII:END -->`));
}
inject('statii/index.html', posts);
inject('index.html', posts.slice(0, 3));

/* ---------- 6. Sitemap ---------- */
const smFile = path.join(OUT, 'sitemap.xml');
if (fs.existsSync(smFile)) {
  let sm = fs.readFileSync(smFile, 'utf8')
    .replace(/\s*<url><loc>[^<]*\/statii\/[^<]+\/<\/loc>.*?<\/url>/g, '');
  const urls = posts.map(p => `\n  <url><loc>${SITE}/statii/${p.slug}/</loc><lastmod>${p.date}</lastmod><priority>0.7</priority></url>`).join('');
  sm = sm.replace(/(<url><loc>[^<]*\/statii\/<\/loc>.*?<\/url>)/, `$1${urls}`);
  fs.writeFileSync(smFile, sm);
}

// Файлове, които Worker-ът не бива да сервира публично (служебни за Pages)
fs.writeFileSync(path.join(OUT, '.assetsignore'), '_routes.json\n.assetsignore\n');

console.log(`Готово: ${posts.length} статии → dist/`);
