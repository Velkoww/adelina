# Генерира английските страници в en/ като огледало на българските, с речника в scripts/en_dict.py.
# Пускане:  python3 scripts/make-en.py
# Спира с грешка и нищо не записва, ако за някой български текст няма превод.
# Статиите (/statii/) са само на български, затова връзките към тях отпадат.
import re, sys, os, json
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
from en_dict import TR
from en_tools import TOOLS
ROOT = os.path.dirname(HERE)
SITE = 'https://adelinastaneva.com'
URLMAP = {
    '/': '/en/', '/uslugi/': '/en/services/', '/za-men/': '/en/about/', '/tseni/': '/en/prices/', '/kontakt/': '/en/contact/',
    '/poveritelnost/': '/en/privacy/', '/biskvitki/': '/en/cookies/', '/vaprosnik/': '/en/questionnaire/', '/instrumenti/': '/en/tools/',
    '/uslugi/trevozhnost/': '/en/services/anxiety/', '/uslugi/depresivni-sastoyaniya/': '/en/services/low-mood/',
    '/uslugi/vzaimootnosheniya/': '/en/services/relationships/', '/uslugi/samootsenka/': '/en/services/self-esteem/',
    '/uslugi/lichni-granitsi/': '/en/services/assertiveness/', '/uslugi/pregaryane/': '/en/services/burnout/',
    '/uslugi/zaguba-razdyala/': '/en/services/loss/', '/uslugi/lichnostno-razvitie/': '/en/services/personal-growth/',
    '/uslugi/online/': '/en/services/online/', '/uslugi/psihiatrichno-lechenie/': '/en/services/psychiatric-treatment/'}
IDS = {'metodi': 'methods', 'perfektsionizam': 'perfectionism', 'kak': 'how', 'temi': 'topics'}
CYR = re.compile('[А-Яа-я]')

def convert(src, bg, en):
    words = {**TR, **TOOLS} if bg == '/instrumenti/' else TR
    missing = set()
    def tr(t):
        k = t.strip()
        if not CYR.search(k): return t
        if k not in words:
            missing.add(k); return t
        return t.replace(k, words[k])
    def link(h):
        path, tail = re.match(r'([^?#]*)(.*)', h).groups()
        for b, e in IDS.items(): tail = re.sub(rf'#{b}$', '#' + e, tail)
        return URLMAP.get(path, path) + tail
    s = open(os.path.join(ROOT, src), encoding='utf-8').read()
    # статиите са само на български
    s = re.sub(r'\n<section class="band blog[\s\S]*?</section>', '', s)
    s = re.sub(r'<(li|p)>\s*<a [^>]*?href="/statii/[^"]*"[^>]*>[^<]*</a>\s*</\1>', '', s)
    s = re.sub(r'[ \t]*<a [^>]*?href="/statii/"[^>]*>[^<]*</a>\n?', '', s)
    s = re.sub(r'<a href="/statii/[^"]*">[^<]*</a> · ', '', s)
    assert 'href="/statii/' not in s, src
    # език и адреси
    s = s.replace('<html lang="bg">', '<html lang="en">').replace('content="bg_BG"', 'content="en_GB"')
    s = s.replace('"inLanguage":"bg"', '"inLanguage":"en"')
    s = re.sub(r'<!-- ДЕМО:.*?-->', '<!-- DEMO: remove noindex at launch -->', s)
    s = re.sub(r'<!--(?:(?!-->)[\s\S])*?[А-Яа-я](?:(?!-->)[\s\S])*?-->\n?', '', s)
    s = re.sub(r'<link rel="alternate" hreflang=[^>]*>\n?', '', s)
    s = re.sub(r'\bid="([^"]*)"', lambda m: f'id="{IDS.get(m[1], m[1])}"', s)
    s = re.sub(r'(<a [^>]*?href=")([/#][^"]*)"', lambda m: f'{m[1]}{link(m[2])}"', s)
    if bg != '/404.html':
        if bg == '/':
            s = re.sub(rf'(<link rel="canonical" href="|<meta property="og:url" content="){SITE}/"', rf'\1{SITE}/en/"', s)
        else:
            s = re.sub(rf'"{SITE}{bg}(#[^"]*)?"', lambda m: f'"{SITE}{en}{m[1] or ""}"', s)
        s = re.sub(rf'"item":"{SITE}(/[^"]*)"', lambda m: f'"item":"{SITE}{URLMAP.get(m[1], m[1])}"', s)
        alt = ''.join(f'<link rel="alternate" hreflang="{l}" href="{SITE}{u}">\n' for l, u in (('bg', bg), ('en', en), ('x-default', bg)))
        s = s.replace('<link rel="icon"', alt + '<link rel="icon"', 1)
    # скриптове: структурирани данни и низовете на „Инструменти“
    keep = []
    def script(m):
        t = m[0]
        if 'application/ld+json' in m[1]:
            t = m[1] + re.sub(r'"([^"]*)"', lambda q: '"' + tr(q[1]) + '"', m[2]) + '</script>'
            t = t.replace('"alternateName":"Adelina Staneva"', '"alternateName":"Аделина Станева"')
            json.loads(re.search(r'>([\s\S]*)</script>', t)[1])
        elif CYR.search(m[2]):
            for k in sorted(words, key=len, reverse=True): t = t.replace(k, words[k])
            t = t.replace('bg-BG', 'en-GB')
            if CYR.search(t): missing.update(re.findall(r'[^\n]*[А-Яа-я][^\n]*', t))
        keep.append(t); return f'\0{len(keep) - 1}\0'
    s = re.sub(r'(<script[^>]*>)([\s\S]*?)</script>', script, s)
    # атрибути и текст
    s = re.sub(r'(\s(?:content|alt|title|data-[a-z-]+|aria-label|placeholder|value)=")([^"]*)"', lambda m: m[1] + tr(m[2]) + '"', s)
    s = re.sub(r'>([^<>]+)<', lambda m: '>' + tr(m[1]) + '<', s)
    s = s.replace('088 507 0842', '+359 88 507 0842').replace('+359 +359', '+359')
    s = re.sub(r'(<div class="rl" id="rl")', '<p class="rtr">Reviews translated from Bulgarian.</p>\n    \\1', s, count=1)
    left = re.findall(r'[^<>"\n]*[А-Яа-я„][^<>"\n]*', s)
    s = re.sub('\0(\\d+)\0', lambda m: keep[int(m[1])], s)
    return s, missing | set(left)

out, bad = {}, 0
for bg, en in {**URLMAP, '/404.html': '/en/404.html'}.items():
    f = lambda u: (u if u.endswith('.html') else u + 'index.html').lstrip('/')
    out[f(en)], miss = convert(f(bg), bg, en)
    for x in sorted(miss): bad += 1; print(f'{f(bg)}: липсва превод: {x.strip()[:160]}')
if bad: sys.exit(1)
for path, html in out.items():
    os.makedirs(os.path.dirname(os.path.join(ROOT, path)), exist_ok=True)
    open(os.path.join(ROOT, path), 'w', encoding='utf-8').write(html)
print(len(out), 'английски страници записани')
