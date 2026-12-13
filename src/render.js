// Генериране на HTML за статиите (страница, картичка, списъци, sitemap).
import { Marked } from 'marked';
import TPL from '../_templates/statiya.html';

// Цветове на корицата (картичката) – стойностите съвпадат с дизайна на сайта
export const COLORS = {
  roza:    ['#e4c6bf', '#c99a4a'],
  slivova: ['#563a59', '#e4c6bf'],
  zlatna:  ['#c99a4a', '#3d2740'],
  tamna:   ['#3d2740', '#c99a4a'],
};

export const esc = s => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const bgDate = iso => new Intl.DateTimeFormat('bg-BG', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
  .format(new Date(iso + 'T00:00:00Z')).replace(/\s*г\.?$/, '');

// Кирилица → латиница за адреса (slug)
const TR = { а:'a',б:'b',в:'v',г:'g',д:'d',е:'e',ж:'zh',з:'z',и:'i',й:'y',к:'k',л:'l',м:'m',н:'n',о:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ф:'f',х:'h',ц:'ts',ч:'ch',ш:'sh',щ:'sht',ъ:'a',ь:'y',ю:'yu',я:'ya' };
export const slugify = s => String(s).toLowerCase().split('').map(c => TR[c] ?? c).join('')
  .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);

export function readtime(p) {
  if (Number(p.readtime) > 0) return Math.round(Number(p.readtime));
  const words = String(p.body || '').replace(/[#>*_\-\[\]()`]/g, ' ').split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 180));
}

export function card(p) {
  const [bg, dot] = COLORS[p.color] || COLORS.roza;
  const url = `/statii/${p.slug}/`;
  const excerpt = p.excerpt || p.description || '';
  const cover = p.image
    ? `<div class="cv cv-img"><img src="${esc(p.image)}" alt="" loading="lazy"></div>`
    : `<div class="cv" style="background:${bg}"><span style="width:160px;height:160px;right:-30px;top:-50px;background:${dot};opacity:.55"></span><span style="width:90px;height:90px;left:24px;bottom:-30px;background:#fff;opacity:.25"></span></div>`;
  return `<article class="ar">${cover}<div class="bd"><div class="mt">Статия · ${readtime(p)} мин четене</div><h3><a href="${url}">${esc(p.title)}</a></h3><p>${esc(excerpt)}</p><a class="more" href="${url}" aria-label="Прочетете: ${esc(p.title)}">Прочетете статията →</a></div></article>`;
}

export function renderBody(md, site) {
  const toc = [];
  const marked = new Marked({ gfm: true, breaks: false });
  marked.use({
    renderer: {
      // Суров HTML в текста не се допуска – показва се като текст
      html({ text }) { return esc(text); },
      heading({ tokens, depth }) {
        const text = this.parser.parseInline(tokens);
        if (depth <= 2) {
          const id = `s${toc.length + 1}`;
          toc.push({ id, text });
          return `<h2 id="${id}">${text}</h2>`;
        }
        return `<h3>${text}</h3>`;
      },
      link({ href, title, tokens }) {
        const text = this.parser.parseInline(tokens);
        if (!/^(https?:|mailto:|tel:|\/|#)/i.test(href)) return text;
        const ext = /^https?:\/\//.test(href) && !href.startsWith(site);
        return `<a href="${esc(href)}"${title ? ` title="${esc(title)}"` : ''}${ext ? ' target="_blank" rel="noopener"' : ''}>${text}</a>`;
      },
      image({ href, title, text }) {
        if (!/^(https:|\/)/i.test(href)) return '';
        return `<img src="${esc(href)}" alt="${esc(text)}"${title ? ` title="${esc(title)}"` : ''} loading="lazy" class="art-img">`;
      },
    },
  });
  const html = marked.parse(String(md || ''));
  const tocHtml = toc.length >= 2
    ? `<nav class="toc" aria-label="Съдържание"><b>Съдържание</b><ol>${toc.map(t => `<li><a href="#${t.id}">${t.text}</a></li>`).join('')}</ol></nav>\n    `
    : '';
  return { html, tocHtml };
}

const fill = (tpl, vars) => tpl.replace(/\{\{([A-Z_]+)\}\}/g, (m, k) => (k in vars ? vars[k] : m));

export function articlePage(p, others, site) {
  const url = `${site}/statii/${p.slug}/`;
  const abs = u => (/^https?:\/\//.test(u) ? u : site + u);
  const { html, tocHtml } = renderBody(p.body, site);
  const ogImage = p.image ? abs(p.image) : `${site}/og-image.jpg`;
  const jsonld = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'BlogPosting', headline: p.title, description: p.description, inLanguage: 'bg',
        datePublished: p.date, dateModified: (p.updated_at || p.date).slice(0, 10), mainEntityOfPage: url, image: ogImage,
        author: { '@type': 'Person', name: 'Аделина Станева', jobTitle: 'Психолог', url: `${site}/za-men/` },
        publisher: { '@type': 'Person', name: 'Аделина Станева', url: `${site}/` } },
      { '@type': 'BreadcrumbList', itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Начало', item: `${site}/` },
        { '@type': 'ListItem', position: 2, name: 'Статии', item: `${site}/statii/` },
        { '@type': 'ListItem', position: 3, name: p.title, item: url } ] },
    ],
  };
  const more = others.slice(0, 3).map(card).join('');
  const page = fill(TPL, {
    TITLE: esc(p.title),
    SEO_TITLE: esc(p.seo_title || p.title),
    DESCRIPTION: esc(p.description || p.excerpt),
    URL: url,
    OG_IMAGE: esc(ogImage),
    JSONLD: JSON.stringify(jsonld).replace(/</g, '\\u003c'),
    LEAD: esc(p.lead),
    DATE_ISO: p.date,
    DATE_BG: bgDate(p.date),
    READTIME: String(readtime(p)),
    COVER: p.image ? `<div class="art-cover"><div class="wrap"><img src="${esc(p.image)}" alt="${esc(p.image_alt || '')}"></div></div>\n` : '',
    TOC: tocHtml,
    BODY: html.trim(),
    TEMA_QS: p.tema ? `?tema=${encodeURIComponent(p.tema)}` : '',
    MORE: more,
  });
  return more ? page : page.replace(/\n<section class="more"[\s\S]*?<\/section>/, '');
}

export function injectList(html, posts) {
  const list = posts.length ? posts.map(card).join('') : '<p class="lead">Скоро тук ще има статии.</p>';
  return html.replace(/<!-- STATII:START -->[\s\S]*?<!-- STATII:END -->/, `<!-- STATII:START -->${list}<!-- STATII:END -->`);
}

export function injectSitemap(xml, posts, site) {
  const sm = xml.replace(/\s*<url><loc>[^<]*\/statii\/[^<]+\/<\/loc>.*?<\/url>/g, '');
  const urls = posts.map(p => `\n  <url><loc>${site}/statii/${p.slug}/</loc><lastmod>${(p.updated_at || p.date).slice(0, 10)}</lastmod><priority>0.7</priority></url>`).join('');
  return sm.replace(/(<url><loc>[^<]*\/statii\/<\/loc>.*?<\/url>)/, `$1${urls}`);
}
