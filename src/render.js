// Генериране на HTML за статиите (страница, картичка, списъци, sitemap).
import { Marked } from 'marked';
import TPL from '../_templates/statiya.html';

// Цветове на корицата (картичката) – стойностите съвпадат с дизайна на сайта
// Стойностите са CSS токени в assets/site.css (--cv-<ключ>-bg / --cv-<ключ>-dot)
export const COLORS = { roza: 1, slivova: 1, zlatna: 1, tamna: 1 };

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
  const ck = COLORS[p.color] ? p.color : 'roza';
  const url = `/statii/${p.slug}/`;
  const excerpt = p.excerpt || p.description || '';
  // Целият ред е един линк (заглавието се разтяга върху реда с ::after) – една спирка с Tab
  const topic = p.tema ? `<span class="tp">${esc(p.tema)}</span>` : '';
  const img = p.image ? `<div class="cv"><img decoding="async" src="${esc(p.image)}" alt="${esc(p.image_alt)}" loading="lazy"></div>` : '';
  return `<article class="ar c-${ck}">${img}<div class="am">${topic}<span>${readtime(p)} мин четене</span></div><div class="ab"><h3><a href="${url}">${esc(p.title)}</a></h3><p>${esc(excerpt)}</p></div><div class="journal-foot"><small>Аделина Станева, психолог</small><span>Прочетете статията →</span></div></article>`;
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
    ? `<nav class="toc" aria-label="Съдържание"><details><summary>Съдържание</summary><ol>${toc.map(t => `<li><a href="#${t.id}">${t.text}</a></li>`).join('')}</ol></details></nav>\n    `
    : '';
  return { html, tocHtml };
}

const serializeSchema = data => JSON.stringify(data).replace(/</g, '\\u003c');
const fill = (tpl, vars) => tpl.replace(/\{\{([A-Z_]+)\}\}/g, (m, k) => (k in vars ? vars[k] : m));

// Тема на статията → подстраница на услуга (вътрешна връзка в края на статията)
const SERVICES = [
  [/първа среща|първа консултация/i, '/uslugi/#kak', 'Как протича работата с психолог'],
  [/лични граници|асертивност/i, '/uslugi/lichni-granitsi/', 'Асертивност и лични граници'],
  [/депресив/i, '/uslugi/depresivni-sastoyaniya/', 'Депресивни състояния'],
  [/методи|кпт|когнитив/i, '/uslugi/', 'С какво помагам'],
  [/онлайн/i, '/uslugi/online/', 'Онлайн психолог'],
  [/тревож|паник|панич/i, '/uslugi/trevozhnost/', 'Помощ при тревожност и паник атаки'],
  [/прегар|бърнаут|криз|стрес/i, '/uslugi/pregaryane/', 'Помощ при бърнаут и професионално прегаряне'],
  [/отношени|връзк|семейств|зависимост/i, '/uslugi/vzaimootnosheniya/', 'Помощ при проблеми във връзката и семейството'],
  [/самооцен|самочувств|несигурн|перфекцион/i, '/uslugi/samootsenka/', 'Самооценка и перфекционизъм: работа с психолог'],
  [/загуб|раздял|развод|скръб/i, '/uslugi/zaguba-razdyala/', 'Психологическа помощ при загуба и раздяла'],
  [/развити/i, '/uslugi/lichnostno-razvitie/', 'Личностно развитие с психолог'],
];
export function serviceFor(tema) {
  const hit = SERVICES.find(([re]) => re.test(tema || ''));
  return hit ? { url: hit[1], text: hit[2] } : { url: '/uslugi/', text: 'Психологическа помощ в София и онлайн' };
}

export function articlePage(p, others, site) {
  const url = `${site}/statii/${p.slug}/`;
  const abs = u => (/^https?:\/\//.test(u) ? u : site + u);
  const { html, tocHtml } = renderBody(p.body, site);
  const ogImage = p.image ? abs(p.image) : `${site}/og-image.jpg`;
  const imageAlt = p.image ? p.image_alt : 'Аделина Станева – психолог в София';
  const baseTitle = p.seo_title || p.title;
  const seoTitle = /Аделина Станева$/.test(baseTitle) ? baseTitle : baseTitle + ' | Аделина Станева';
  const description = p.description || p.excerpt || p.lead || p.title;
  const jsonld = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'BlogPosting', headline: p.title, alternativeHeadline: p.lead || undefined, url, '@id': url + '#article', articleSection: p.tema || undefined, description, inLanguage: 'bg',
        datePublished: p.date, dateModified: (p.updated_at || p.date).slice(0, 10), mainEntityOfPage: url, isPartOf: { '@id': `${site}/#site` }, image: ogImage,
        author: { '@type': 'Person', '@id': `${site}/#adelina`, name: 'Аделина Станева', jobTitle: 'Психолог', image: site + '/portrait.webp', url: `${site}/za-men/` },
        publisher: { '@id': `${site}/#adelina` } },
      { '@type': 'BreadcrumbList', itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Начало', item: `${site}/` },
        { '@type': 'ListItem', position: 2, name: 'Статии', item: `${site}/statii/` },
        { '@type': 'ListItem', position: 3, name: p.title, item: url } ] },
    ],
  };
  const more = [...others].sort((a,b)=>Number(b.tema===p.tema)-Number(a.tema===p.tema)).slice(0, 3).map(card).join('');
  const page = fill(TPL, {
    TITLE: esc(p.title),
    SEO_TITLE: esc(seoTitle),
    DESCRIPTION: esc(description),
    URL: url,
    OG_IMAGE: esc(ogImage),
    OG_IMAGE_META: [
      ...(!p.image ? ['<meta property="og:image:width" content="1200">', '<meta property="og:image:height" content="630">', '<meta property="og:image:type" content="image/jpeg">'] : []),
      ...(imageAlt ? [`<meta property="og:image:alt" content="${esc(imageAlt)}">`] : []),
    ].join('\n'),
    TWITTER_IMAGE_ALT: imageAlt ? `<meta name="twitter:image:alt" content="${esc(imageAlt)}">` : '',
    JSONLD: serializeSchema(jsonld),
    LEAD: esc(p.lead),
    DATE_ISO: p.date,
    DATE_BG: bgDate(p.date),
    READTIME: String(readtime(p)),
    COVER: p.image ? `<div class="art-cover"><div class="wrap"><img decoding="async" fetchpriority="high" src="${esc(p.image)}" alt="${esc(p.image_alt || '')}"></div></div>\n` : '',
    TOC: tocHtml,
    BODY: html.trim() + '<nav class="utilities" aria-label="Съседни статии">' + (p.neighbors || []).map((item,i)=>item ? `<a class="utility" href="/statii/${encodeURIComponent(item.slug)}/">${i ? 'Предишна' : 'Следваща'} · ${esc(item.title)}</a>` : '').join('') + '</nav>',
    TEMA_QS: p.tema ? `?tema=${encodeURIComponent(p.tema)}` : '',
    SERVICE_URL: serviceFor(p.tema).url,
    SERVICE_TEXT: esc(serviceFor(p.tema).text),
    MORE: more,
  });
  return more ? page : page.replace(/\n<section class="more"[\s\S]*?<\/section>/, '');
}

export function injectList(html, posts) {
  const list = posts.length ? posts.map(card).join('') : '<p class="lead">Скоро тук ще има статии.</p>';
  const updated = html.replace(/<!-- STATII:START -->[\s\S]*?<!-- STATII:END -->/, () => `<!-- STATII:START -->${list}<!-- STATII:END -->`);
  // The article index is backed by D1. Never leave removed/draft posts in its JSON-LD.
  return updated.replace(/(<script type="application\/ld\+json">)([\s\S]*?)(<\/script>)/g, (original, open, raw, close) => {
    const data = JSON.parse(raw);
    const collection = data['@graph']?.find(n => n['@type'] === 'CollectionPage');
    if (!collection) return original;
    const origin = new URL(collection.url).origin;
    collection.hasPart = posts.map(p => ({
      '@type': 'BlogPosting', '@id': `${origin}/statii/${p.slug}/#article`,
      headline: p.title, url: `${origin}/statii/${p.slug}/`,
    }));
    return open + serializeSchema(data) + close;
  });
}

export function injectSitemap(xml, posts, site) {
  const sm = xml.replace(/\s*<url><loc>[^<]*\/statii\/[^<]+\/<\/loc>.*?<\/url>/g, '');
  const urls = posts.map(p => `\n  <url><loc>${site}/statii/${p.slug}/</loc><lastmod>${(p.updated_at || p.date).slice(0, 10)}</lastmod><priority>0.7</priority></url>`).join('');
  return sm.replace(/(<url><loc>[^<]*\/statii\/<\/loc>.*?<\/url>)/, `$1${urls}`);
}
