# Генерира английските страници в en/ от българските с речника в scripts/en_dict.py.
# Пускане:  python3 scripts/make-en.py   (после проверете дали не са останали думи на кирилица)
import re, sys, os, urllib.parse
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE); from en_dict import TR
ROOT = os.path.dirname(HERE)
SITE = 'https://adelinastaneva.com'
PAGES = {'index.html': 'en/index.html', 'uslugi/index.html': 'en/services/index.html', 'za-men/index.html': 'en/about/index.html',
         'tseni/index.html': 'en/prices/index.html', 'kontakt/index.html': 'en/contact/index.html',
         'poveritelnost/index.html': 'en/privacy/index.html', 'biskvitki/index.html': 'en/cookies/index.html', '404.html': 'en/404.html'}
URLMAP = {'/': '/en/', '/uslugi/': '/en/services/', '/za-men/': '/en/about/', '/tseni/': '/en/prices/', '/kontakt/': '/en/contact/',
          '/poveritelnost/': '/en/privacy/', '/biskvitki/': '/en/cookies/',
          '/uslugi/trevozhnost/': '/en/services/anxiety/', '/uslugi/pregaryane/': '/en/services/burnout/',
          '/uslugi/vzaimootnosheniya/': '/en/services/relationships/', '/uslugi/samootsenka/': '/en/services/self-esteem/',
          '/uslugi/zaguba-razdyala/': '/en/services/loss/', '/uslugi/lichnostno-razvitie/': '/en/services/personal-growth/'}
def bgurl(f): return '/' if f == 'index.html' else '/404.html' if f == '404.html' else '/' + f.replace('index.html', '')
def tr(t):
    k = t.strip()
    if k in TR:
        lead = t[:len(t) - len(t.lstrip())]; trail = t[len(t.rstrip()):]
        return lead + TR[k] + trail
    return t
def maplink(h):
    path, _, q = h.partition('?')
    if path in URLMAP:
        if q.startswith('tema='):
            tema = urllib.parse.unquote(q[5:])
            q = 'tema=' + urllib.parse.quote(TR.get(tema, tema))
        return URLMAP[path] + ('?' + q if q else '')
    return h
for src, dst in PAGES.items():
    s = open(os.path.join(ROOT, src)).read()
    bg = bgurl(src); en = URLMAP.get(bg, '/en/404.html')
    # структура: без статии и инструменти
    s = re.sub(r'\n<section class="band blog[\s\S]*?</section>', '', s)
    s = re.sub(r'<nav[\s\S]*?</nav>', lambda m: re.sub(r'<a href="/(?:statii|instrumenti)/"[^>]*>[^<]*</a>\s*', '', m.group(0)), s)
    s = s.replace('<html lang="bg">', '<html lang="en">').replace('content="bg_BG"', 'content="en_GB"')
    s = s.replace('"inLanguage":"bg"', '"inLanguage":"en"')
    s = re.sub(r'<!-- ДЕМО:[^>]*-->\n?', '<!-- DEMO: remove noindex at launch -->\n', s)
    # адреси
    s = s.replace(f'{SITE}{bg}"', f'{SITE}{en}"')
    for b, e in sorted(URLMAP.items(), key=lambda x: -len(x[0])):
        s = s.replace(f'"{SITE}{b}"', f'"{SITE}{e}"')
    s = re.sub(r'href="(/[^"]*)"', lambda m: f'href="{maplink(m.group(1))}"', s)
    # hreflang
    s = re.sub(r'<link rel="alternate" hreflang=[^>]*>\n?', '', s)   # махни българския комплект, иначе се дублира
    alt = f'<link rel="alternate" hreflang="bg" href="{SITE}{bg}">\n<link rel="alternate" hreflang="en" href="{SITE}{en}">\n<link rel="alternate" hreflang="x-default" href="{SITE}{bg}">\n'
    if src != '404.html': s = s.replace('<link rel="icon"', alt + '<link rel="icon"', 1)
    # JSON-LD низове
    s = re.sub(r'(<script type="application/ld\+json">)(.*?)(</script>)',
               lambda m: m.group(1) + re.sub(r'"([^"]*)"', lambda q: '"' + tr(q.group(1)) + '"', m.group(2)) + m.group(3), s, flags=re.S)
    # атрибути и текст
    s = re.sub(r'(\s(?:content|alt|title|data-title|aria-label|placeholder|value)=")([^"]*)(")', lambda m: m.group(1) + tr(m.group(2)) + m.group(3), s)
    s = re.sub(r'>([^<>]+)<', lambda m: '>' + tr(m.group(1)) + '<', s)
    # телефон в международен вид в текста
    s = re.sub(r'>([^<]*?)088 507 0842', lambda m: '>' + m.group(1) + '+359 88 507 0842', s)
    s = s.replace('088 507 0842', '+359 88 507 0842')
    # бележка, че отзивите са преведени
    s = re.sub(r'(<div class="rl" id="rl")', '<p class="rtr">Reviews translated from Bulgarian.</p>\n    \\1', s, count=1)
    os.makedirs(os.path.dirname(os.path.join(ROOT, dst)), exist_ok=True)
    open(os.path.join(ROOT, dst), 'w').write(s)
    body = re.sub(r'<script[\s\S]*?</script>|<svg[\s\S]*?</svg>|<!--[\s\S]*?-->', '', s)
    left = sorted(set(x.strip() for x in re.findall(r'[^<>"]*[А-Яа-яЁё][^<>"]*', body) if x.strip()))
    ld = re.findall(r'[А-Яа-яЁё][^"]*', ''.join(re.findall(r'<script type="application/ld\+json">([\s\S]*?)</script>', s)))
    print(dst, 'left:', left[:8], 'jsonld:', ld[:5])
