# Генерира подстраниците на услугите от scripts/services_data.py:
#   /uslugi/<slug>/index.html и /en/services/<slug>/index.html
# Шаблонът е съответната страница „С какво помагам“ (хедър, footer, скриптове).
# Пускане: python3 scripts/make-services.py
import json, os, re, sys
from html import escape
from urllib.parse import quote

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
sys.path.insert(0, HERE)
from services_data import SERVICES
from services_seo import SEO

SITE = 'https://adelinastaneva.com'
TXT = {
  'bg': {'home': 'Начало', 'parent': 'С какво помагам', 'parent_url': '/uslugi/', 'contact': '/kontakt/',
         'cta_h': 'Искате ли да поговорим?',
         'cta_p': 'Първата среща е разговор, в който се опознаваме и решаваме заедно как да продължим. 50 минути, на живо на Петте кьошета или онлайн.',
         'book': 'Запишете час', 'call': 'Обадете се', 'tel': '088 507 0842',
         'urgent': 'Ако мислите да си навредите или сте в непосредствена опасност, обадете се веднага на 112.',
         'all': 'Всички теми', 'faq': 'Често задавани въпроси', 'rel': 'Вижте още', 'prices': 'Цени и чести въпроси', 'prices_url': '/tseni/', 'lang': 'bg'},
  'en': {'home': 'Home', 'parent': 'How I help', 'parent_url': '/en/services/', 'contact': '/en/contact/',
         'cta_h': 'Would you like to talk?',
         'cta_p': 'The first session is a conversation to get to know each other and decide together how to continue. 50 minutes, in person at Pette Kyosheta or online.',
         'book': 'Book a session', 'call': 'Call', 'tel': '+359 88 507 0842',
         'urgent': 'If you are thinking of harming yourself or are in immediate danger, call 112 now.',
         'all': 'All topics', 'faq': 'Frequently asked questions', 'rel': 'See also', 'prices': 'Prices and FAQ', 'prices_url': '/en/prices/', 'lang': 'en'},
}

def body(blocks):
    out = []
    for kind, val in blocks:
        if kind == 'h': out.append(f'<h2>{escape(val)}</h2>')
        elif kind == 'h3': out.append(f'<h3>{escape(val)}</h3>')
        elif kind == 'links': out.append('<ul>' + ''.join(f'<li><a href="{u}">{escape(x)}</a></li>' for u, x in val) + '</ul>')
        elif kind == 'p': out.append(f'<p>{escape(val)}</p>')
        elif kind == 'ul': out.append('<ul>' + ''.join(f'<li>{escape(x)}</li>' for x in val) + '</ul>')
    return '\n      '.join(out)

def page(lang, s):
    t = TXT[lang]
    tpl = open(os.path.join(ROOT, 'uslugi/index.html' if lang == 'bg' else 'en/services/index.html'), encoding='utf-8').read()
    slug, name, lead, desc = s[f'{lang}_slug'], s[f'{lang}_name'], s[f'{lang}_lead'], SEO[s['bg_slug']][lang]['desc']
    seo = SEO[s['bg_slug']][lang]
    by_slug = {x['bg_slug']: x for x in SERVICES}
    links = list(seo.get('articles', []))
    links += [(f"{t['parent_url']}{by_slug[r][lang + '_slug']}/", by_slug[r][lang + '_name']) for r in SEO[s['bg_slug']]['related']]
    links.append((t['prices_url'], t['prices']))
    blocks = [('p', seo['intro'])] + s[lang] + [('h', t['faq'])]
    for q, a in seo['faq']: blocks += [('h3', q), ('p', a)]
    blocks += [('h', t['rel']), ('links', links)]
    path = f"{t['parent_url']}{slug}/"
    bg_url, en_url = f"{SITE}/uslugi/{s['bg_slug']}/", f"{SITE}/en/services/{s['en_slug']}/"
    url = SITE + path
    title = seo['title']
    tema = quote(s[f'{lang}_name'])
    # <head>
    h = tpl
    h = re.sub(r'<title>.*?</title>', f'<title>{escape(title)}</title>', h, count=1, flags=re.S)
    for prop in ['name="description"', 'property="og:description"', 'name="twitter:description"']:
        h = re.sub(rf'<meta {prop} content="[^"]*">', f'<meta {prop} content="{escape(desc)}">', h, count=1)
    for prop in ['property="og:title"', 'name="twitter:title"']:
        h = re.sub(rf'<meta {prop} content="[^"]*">', f'<meta {prop} content="{escape(title)}">', h, count=1)
    h = re.sub(r'<meta property="og:url" content="[^"]*">', f'<meta property="og:url" content="{url}">', h, count=1)
    h = re.sub(r'<link rel="canonical" href="[^"]*">', f'<link rel="canonical" href="{url}">', h, count=1)
    h = re.sub(r'<link rel="alternate" hreflang="bg" href="[^"]*">', f'<link rel="alternate" hreflang="bg" href="{bg_url}">', h, count=1)
    h = re.sub(r'<link rel="alternate" hreflang="en" href="[^"]*">', f'<link rel="alternate" hreflang="en" href="{en_url}">', h, count=1)
    h = re.sub(r'<link rel="alternate" hreflang="x-default" href="[^"]*">', f'<link rel="alternate" hreflang="x-default" href="{bg_url}">', h, count=1)
    ld = {'@context': 'https://schema.org', '@graph': [
        {'@type': 'WebPage', 'url': url, 'name': title, 'description': desc, 'inLanguage': lang,
         'about': {'@id': f'{url}#usluga'}, 'mainEntity': {'@id': f'{url}#usluga'}, 'isPartOf': {'@id': f'{SITE}/#site'}, 'breadcrumb': {'@id': f'{url}#bc'}},
        {'@type': 'Service', '@id': f'{url}#usluga', 'name': name, 'description': lead,
         'serviceType': 'Психологическа консултация' if lang == 'bg' else 'Psychological counselling',
         'url': url,
         'provider': {'@type': 'MedicalBusiness', '@id': f'{SITE}/#kabinet', 'name': 'Аделина Станева – психолог' if lang == 'bg' else 'Adelina Staneva – psychologist', 'url': SITE + '/', 'telephone': '+359885070842'}, 'areaServed': 'София' if lang == 'bg' else 'Sofia',
         'offers': {'@type': 'Offer', 'price': '40', 'priceCurrency': 'EUR'}},
        {'@type': 'BreadcrumbList', '@id': f'{url}#bc', 'itemListElement': [
            {'@type': 'ListItem', 'position': 1, 'name': t['home'], 'item': SITE + ('/' if lang == 'bg' else '/en/')},
            {'@type': 'ListItem', 'position': 2, 'name': t['parent'], 'item': SITE + t['parent_url']},
            {'@type': 'ListItem', 'position': 3, 'name': name, 'item': url}]}]}
    h = re.sub(r'<script type="application/ld\+json">.*?</script>',
               '<script type="application/ld+json">' + json.dumps(ld, ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c') + '</script>', h, count=1, flags=re.S)
    # <main>
    home = '/' if lang == 'bg' else '/en/'
    main = f'''<main id="main">
<section class="page-head">
  <div class="wrap">
    <ol class="crumbs"><li><a href="{home}">{t['home']}</a></li><li><a href="{t['parent_url']}">{t['parent']}</a></li><li aria-current="page">{escape(name)}</li></ol>
    <h1>{escape(seo['h1'])}</h1>
    <p class="lead">{escape(lead)}</p>
  </div>
</section>

<section class="band svc-page">
  <div class="wrap">
    <div class="svc-text">
      {body(blocks)}
    </div>
    <aside class="svc-cta" aria-labelledby="svc-cta-h">
      <h2 id="svc-cta-h">{t['cta_h']}</h2>
      <p>{t['cta_p']}</p>
      <div class="svc-btns">
        <a class="btn primary" href="{t['contact']}?tema={tema}">{t['book']}</a>
        <a class="btn outline" href="tel:+359885070842">{t['call']}: {t['tel']}</a>
      </div>
      <p class="svc-urgent">{t['urgent']}</p>
    </aside>
    <p class="svc-back"><a href="{t['parent_url']}">{t['all']}</a></p>
  </div>
</section>
</main>'''
    h = re.sub(r'<main id="main">.*?</main>', lambda m: main, h, count=1, flags=re.S)
    return path, h

if __name__ == '__main__':
    for s in SERVICES:
        for lang in ('bg', 'en'):
            path, html = page(lang, s)
            d = os.path.join(ROOT, path.strip('/'))
            os.makedirs(d, exist_ok=True)
            open(os.path.join(d, 'index.html'), 'w', encoding='utf-8').write(html)
            print(path)
