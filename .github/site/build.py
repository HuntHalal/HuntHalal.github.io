"""Rebuilds the hunthalal.com town pages, food pages, sitemap and home page numbers from the live Hunt Halal database.

Runs by itself every week on GitHub (.github/workflows/refresh-website.yml). It uses the website's public,
read-only key: no secret keys. If anything looks wrong it stops and the website stays as it is.
Test with a saved list: python .github/site/build.py places-export.json
"""
import collections as C
import datetime
import glob
import html
import json
import math
import os
import re
import sys
import urllib.request

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))  # the website folder
LIVE = OUT = ROOT
NOW = datetime.date.today()
TODAY = NOW.isoformat()
MONTH = NOW.strftime('%B %Y')
MAX_PER_SECTION = 40
NEW_PAGE_MIN = 10
API = 'https://fwqowkefvxrsqvrsxewt.supabase.co/rest/v1/places'
KEY = 'sb_publishable_wgtCWCi-61nVFGvC1xKs_Q_fmbfm0BQ'
COLS = ('id,name,category,cuisines,town,area,postcode_district,latitude,longitude,rating,review_count,evidence,'
        'is_demo,street_address,halal_scope,halal_basis')

def fetch_places():
    rows = []
    while True:
        req = urllib.request.Request(f'{API}?select={COLS}&order=id&limit=1000&offset={len(rows)}', headers={'apikey': KEY})
        with urllib.request.urlopen(req, timeout=60) as r:
            page = json.load(r)
        rows += page
        if len(page) < 1000:
            return rows

raw = json.load(open(sys.argv[1], encoding='utf-8')) if len(sys.argv) > 1 else fetch_places()
places = [p for p in raw if not p.get('is_demo') and p.get('name')]
for p in places:
    p['town'] = p.get('town') or ''
    p['area'] = p.get('area') or ''
# Safety check: never publish a half-empty website
before = len(json.load(open(os.path.join(ROOT, 'places.json'), encoding='utf-8')))
if len(places) < before * 0.9:
    sys.exit(f'STOPPED: only {len(places)} places came back, but the website has {before}. Nothing was changed.')

OLD = {}  # every page as it was, to spot what really changed
for f in glob.glob(os.path.join(ROOT, 'halal-food', '*.html')) + [os.path.join(ROOT, 'index.html')]:
    OLD[os.path.relpath(f, ROOT).replace(os.sep, '/')] = open(f, encoding='utf-8').read()
TOTAL = len(places)

def slug(s):
    return re.sub(r'-+', '-', re.sub(r'[^a-z0-9]+', '-', s.lower().replace('&', 'and'))).strip('-')

e = lambda s: html.escape(str(s or ''), quote=True)
fmt = lambda n: f'{n:,}'

# ---------- Which towns get a page ----------
# Places say their real town (Batley, Smethwick...). Some pages cover a few neighbouring towns, so those places stay on them.
PAGE_OF = {t: main for main, towns in {
    'Huddersfield': ['Batley', 'Dewsbury', 'Mirfield', 'Liversedge', 'Heckmondwike', 'Holmfirth', 'Cleckheaton'],
    'West Bromwich': ['Smethwick', 'Oldbury', 'Rowley Regis', 'Cradley Heath', 'Wednesbury', 'Tipton'],
    'Halifax': ['Brighouse', 'Elland', 'Sowerby Bridge', 'Hebden Bridge', 'Todmorden'],
    'Ashton-under-Lyne': ['Denton', 'Audenshaw', 'Droylsden', 'Hyde', 'Stalybridge', 'Dukinfield'],
    'Nelson': ['Colne', 'Barnoldswick'], 'Blackburn': ['Darwen'], 'Brighton': ['Hove'], 'Bournemouth': ['Poole', 'Christchurch'],
}.items() for t in towns}
by_town = C.defaultdict(list)
for p in places:
    by_town[PAGE_OF.get(p['town'], p['town'])].append(p)

ALIAS = {'accrington-hyndburn': 'Accrington', 'nelson-pendle': 'Nelson', 'halifax-calderdale': 'Halifax',
         'huddersfield-dewsbury-batley': 'Huddersfield', 'west-bromwich-smethwick': 'West Bromwich',
         'ashton-under-lyne-tameside': 'Ashton-under-Lyne', 'brighton-hove': 'Brighton', 'bournemouth-poole': 'Bournemouth'}
pages = {}  # slug -> (display name, db town)
for f in glob.glob(os.path.join(LIVE, 'halal-food', '*.html')):
    s = os.path.basename(f)[:-5]
    t = open(f, encoding='utf-8').read()
    if s == 'index' or 'Moved | Hunt Halal' in t[:400] or '<h1>Halal food in ' not in t:
        continue
    name = html.unescape(re.search(r'<h1>Halal food in (.*?)</h1>', t).group(1))
    dbt = ALIAS.get(s) or next((x for x in by_town if slug(x) == s), None)
    if not by_town.get(dbt):
        print('No places left for', s, '- page left as it was')
        continue
    pages[s] = (name, dbt)
existing = set(pages)
used = {v[1] for v in pages.values()}
for t, lst in by_town.items():
    if t and t not in used and len(lst) >= NEW_PAGE_MIN:
        name = t.replace(' and ', ' & ')
        pages[slug(name)] = (name, t)
new_pages = sorted(set(pages) - existing)

# ---------- Labels ----------
CAT_ORDER = ['restaurant', 'fast_food', 'cafe', 'dessert', 'food_truck', 'butcher']
CAT_ONE = {'restaurant': 'restaurant', 'fast_food': 'takeaway', 'cafe': 'café', 'dessert': 'dessert spot', 'food_truck': 'food truck', 'butcher': 'halal butcher'}
CAT_MANY = {'restaurant': 'restaurants', 'fast_food': 'takeaways', 'cafe': 'cafés', 'dessert': 'dessert spots', 'food_truck': 'food trucks', 'butcher': 'halal butchers'}
CAT_STAT = {'restaurant': 'Restaurants', 'fast_food': 'Takeaways', 'cafe': 'Cafés', 'dessert': 'Dessert spots', 'food_truck': 'Food trucks', 'butcher': 'Halal butchers'}
CAT_H3 = {'restaurant': 'Restaurants in {t}', 'fast_food': 'Takeaways and fast food in {t}', 'cafe': 'Cafés in {t}',
          'dessert': 'Dessert spots in {t}', 'food_truck': 'Food trucks in {t}', 'butcher': 'Halal butchers in {t}'}
CAT_TAG = {'restaurant': ('Restaurant', '#D7263D'), 'fast_food': ('Takeaway', '#A85A12'), 'cafe': ('Café', '#8B5E3C'),
           'dessert': ('Dessert', '#B0397A'), 'food_truck': ('Food truck', '#2F6FB0'), 'butcher': ('Butcher', '#7A0A12')}
BASIS = {'chain': 'Halal chain', 'name': 'Name says halal', 'listed': 'Listed as halal', 'tagged': 'Tagged halal'}
EVIDENCE = {'certified': 'Certified', 'owner_confirmed': 'Owner confirmed', 'community': 'Community reported'}

def fit_title(title, short):
    """Google shows about 60 characters of a title."""
    return title if len(title) <= 60 else short

def fit_desc(parts):
    """Google shows about 155 characters of a description: drop optional parts until it fits."""
    for i in range(len(parts), 0, -1):
        d = ' '.join(p for p in parts[:i] if p)
        if len(d) <= 155:
            return d
    return parts[0][:152].rstrip() + '...'

def count_phrase(n, cat):
    return f"{fmt(n)} {CAT_ONE[cat] if n == 1 else CAT_MANY[cat]}"

def join(items):
    items = list(items)
    return items[0] if len(items) == 1 else ', '.join(items[:-1]) + ' and ' + items[-1]

def rank(p):
    ev = {'certified': 0, 'owner_confirmed': 1, 'community': 2}.get(p.get('evidence'), 3)
    return (ev, -(p.get('review_count') or 0), -float(p.get('rating') or 0), 0 if p.get('halal_scope') == 'full' else 1, p['name'].lower())

def card(p):
    tag, colour = CAT_TAG.get(p['category'], CAT_TAG['restaurant'])
    meta = [f'<span style="color:{colour};font-weight:600">{tag}</span>']
    if p['town'] in PAGE_OF:
        meta.append(e(p['town']))
    if p.get('area') and p['area'] != p['town']:
        meta.append(e(p['area']))
    if p.get('cuisines'):
        meta.append(e(', '.join(p['cuisines'][:3])))
    pills = []
    if p.get('evidence') in EVIDENCE:
        pills.append(f'<span class="pill ok">{EVIDENCE[p["evidence"]]}</span>')
    elif p.get('halal_basis') in BASIS:
        pills.append(f'<span class="pill">{BASIS[p["halal_basis"]]}</span>')
    else:
        pills.append('<span class="pill">Added by our community</span>')
    if p.get('halal_scope') == 'full':
        pills.append('<span class="pill">Fully halal</span>')
    elif p.get('halal_scope') == 'options':
        pills.append('<span class="pill">Only some items halal</span>')
    if p.get('review_count') and float(p.get('rating') or 0) > 0:
        pills.append(f'<span class="pill">★ {float(p["rating"]):.1f} ({p["review_count"]})</span>')
    a = re.sub(r'(,\s*([A-Z0-9]{2,4} ?[0-9][A-Z]{2}))(,\s*\2)+$', r'\1', (p.get('street_address') or '').strip())
    addr = f'<div class="addr">{e(a)}</div>' if a else ''
    return f'<li class="card"><h4>{e(p["name"])}</h4><div class="meta">{" · ".join(meta)}</div>{addr}{"".join(pills)}</li>'

# ---------- Shared page parts, taken from the live design ----------
tmpl = open(os.path.join(LIVE, 'halal-food', 'accrington-hyndburn.html'), encoding='utf-8').read()
STYLE = re.search(r'<style>.*?</style>', tmpl, re.S).group(0)
STYLE = STYLE.replace('.pill.nv{background:#EFEDF1;border-color:#EFEDF1}', '.pill.ok{background:#E8F5EC;border-color:#BFE3CA;color:#1E6B3A}')
HEADER = tmpl[tmpl.index('<body>'):tmpl.index('<section class="hero">')]
FOOTER = tmpl[tmpl.index('<footer>'):]
APP_STORE = 'https://apps.apple.com/gb/app/hunt-halal/id6842270275'
PLAY = 'https://play.google.com/store/apps/details?id=com.hunthalal.app&amp;referrer=utm_source%3Dhunthalal.com%26utm_medium%3Dwebsite%26utm_campaign%3Dtown-page'

def head(title, desc, url, ld):
    return f'''<!doctype html>
<html lang="en-GB">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data:; connect-src 'self' https://fwqowkefvxrsqvrsxewt.supabase.co; object-src 'none'; base-uri 'self'; form-action 'self'; upgrade-insecure-requests">
<meta name="referrer" content="strict-origin-when-cross-origin">
<meta name="apple-itunes-app" content="app-id=6842270275">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
<link rel="canonical" href="{url}">
<meta name="theme-color" content="#B5121F">
<link rel="icon" type="image/png" href="/favicon.png">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Hunt Halal">
<meta property="og:title" content="{e(title)}">
<meta property="og:description" content="{e(desc)}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="https://hunthalal.com/assets/share.png">
<meta name="twitter:card" content="summary_large_image">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;600;700;800&amp;display=swap" rel="stylesheet">
{STYLE}
<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>
</head>
'''

# Town centres, for "nearby towns"
centre = {}
for s, (name, t) in pages.items():
    lst = [p for p in by_town[t] if p.get('latitude') is not None and p.get('longitude') is not None]
    centre[s] = (sum(p['latitude'] for p in lst) / max(1, len(lst)), sum(p['longitude'] for p in lst) / max(1, len(lst)))
def dist(a, b):
    (la, lo), (lb, lob) = centre[a], centre[b]
    x = math.radians(lob - lo) * math.cos(math.radians((la + lb) / 2))
    return math.hypot(x, math.radians(lb - la)) * 6371
popular = sorted(pages, key=lambda s: -len(by_town[pages[s][1]]))

# ---------- Food-type pages, e.g. /halal-food/blackburn/pizza ----------
CUISINE_MIN = 8
CUISINE_SKIP = {'Halal Butcher', 'Coffee', 'Chai', 'Asian Groceries', 'Groceries'}
PROPER = {'Indian', 'Chinese', 'Pakistani', 'Portuguese', 'Turkish', 'Middle Eastern', 'Indo-Chinese', 'Asian Fusion', 'American',
          'African', 'Lebanese', 'Mediterranean', 'Thai', 'Afghan', 'Persian', 'Japanese', 'Asian', 'Korean', 'Italian', 'Mexican',
          'Bangladeshi', 'Nepalese', 'Somali', 'Arabic', 'Moroccan', 'Kurdish', 'Malaysian', 'Indonesian', 'Greek', 'Caribbean', 'Peri Peri'}
def food_words(c):
    """'Pizza' -> 'pizza', 'Indian' -> 'Indian food'."""
    if c == 'Peri Peri':
        return 'peri peri chicken'
    return f'{c} food' if c in PROPER else c.lower()
cuisine_pages = {}  # town slug -> {food slug: cuisine}
for s_ in pages:
    cnt = C.Counter(c for p in by_town[pages[s_][1]] for c in (p.get('cuisines') or []))
    for c, k in cnt.items():
        # A page that already exists stays until it drops below 5 places, so pages don't come and go
        had = 'Moved | Hunt Halal' not in OLD.get(f'halal-food/{s_}-{slug(c)}.html', 'Moved | Hunt Halal')
        if (k >= CUISINE_MIN or (had and k >= 5)) and c not in CUISINE_SKIP and slug(c) not in ('index',):
            cuisine_pages.setdefault(s_, {})[slug(c)] = c

def town_page(s):
    name, t = pages[s]
    lst = sorted(by_town[t], key=rank)
    n = len(lst)
    T = e(name)
    url = f'https://hunthalal.com/halal-food/{s}'
    cats = C.Counter(p['category'] for p in lst)
    present = [c for c in CAT_ORDER if cats[c]]
    breakdown = join(count_phrase(cats[c], c) for c in present)
    areas = [a for a, _ in C.Counter(p['area'] for p in lst if p.get('area') and p['area'] != t).most_common(4)]
    chains = [x for x, _ in C.Counter(p['name'] for p in lst if p.get('halal_basis') == 'chain').most_common(3)]
    cuis = [x for x, _ in C.Counter(c for p in lst for c in (p.get('cuisines') or [])).most_common(8)]
    confirmed = sum(1 for p in lst if p.get('evidence') in EVIDENCE)
    full = sum(1 for p in lst if p.get('halal_scope') == 'full')

    intro = f'{fmt(n)} halal places in {T}: {e(breakdown)}.'
    if areas:
        intro += f' The most listings are around {e(join(areas))}.'
    if chains:
        intro += f' Chains here include {e(join(chains))}.'
    top3 = sorted(present, key=lambda c: -cats[c])[:3]
    desc = fit_desc([f'Find {fmt(n)} halal places in {name}: {join(count_phrase(cats[c], c) for c in top3)}.',
                     'See how each one is known to be halal.',
                     f'Popular: {", ".join(cuis[:3])}.' if cuis else ''])
    title = fit_title(f'Halal Food in {name} ({fmt(n)} places) | Hunt Halal', f'Halal Food in {name} | Hunt Halal')

    how = ('Every listing shows how its halal status is known: confirmed by the business itself, reported by the Hunt Halal community, '
           'a known halal chain, or listed as halal in public map data.')
    if confirmed:
        how += f' {fmt(confirmed)} of the places here {"has" if confirmed == 1 else "have"} been confirmed by the business or the community.'
    how += ' Halal status can change, so always check with the business if it matters to you.'

    faqs = [
        (f'How many halal places are there in {name}?',
         f'Hunt Halal lists {fmt(n)} halal places in {name}: {breakdown}. New places are added as people suggest them.'),
        (f'How do I know a place in {name} is halal?', how + ' In the app every place shows its halal evidence and real reviews.'),
    ]
    if full:
        faqs.append((f'Are there fully halal places in {name}?',
                     f'Yes. {fmt(full)} of the places listed in {name} are fully halal. In the Hunt Halal app you can filter to show only fully halal places or places that serve no alcohol.'))
    if cats['butcher']:
        faqs.append((f'Where can I find a halal butcher in {name}?',
                     f'There {"is" if cats["butcher"] == 1 else "are"} {count_phrase(cats["butcher"], "butcher")} listed in {name}. See the halal butchers section on this page, or open the map in the Hunt Halal app.'))

    ld = {'@context': 'https://schema.org', '@graph': [
        {'@type': 'BreadcrumbList', 'itemListElement': [
            {'@type': 'ListItem', 'position': 1, 'name': 'Hunt Halal', 'item': 'https://hunthalal.com/'},
            {'@type': 'ListItem', 'position': 2, 'name': 'Halal food by town', 'item': 'https://hunthalal.com/halal-food/'},
            {'@type': 'ListItem', 'position': 3, 'name': f'Halal food in {name}', 'item': url}]},
        {'@type': 'FAQPage', 'mainEntity': [{'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': a}} for q, a in faqs]}]}

    stats = ''.join(f'<div class="stat"><b>{fmt(cats[c])}</b>{CAT_STAT[c]}</div>' for c in present)
    cp = cuisine_pages.get(s, {})
    chips = ''.join(f'<li><a href="/halal-food/{s}-{slug(c)}">Halal {e(food_words(c))}</a></li>' if slug(c) in cp else f'<li><span>{e(c)}</span></li>' for c in cuis[:8])
    chips += ''.join(f'<li><a href="/halal-food/{s}-{fs}">Halal {e(food_words(c))}</a></li>' for fs, c in cp.items() if c not in cuis[:8])
    sections = []
    for c in present:
        items = [p for p in lst if p['category'] == c]
        shown = items[:MAX_PER_SECTION]
        sec = f'<h3 id="{c}">{e(CAT_H3[c].format(t=name))} ({fmt(len(items))})</h3><ul class="grid">{"".join(card(p) for p in shown)}</ul>'
        if len(items) > len(shown):
            sec += f'<p><a href="/#download">See all {fmt(len(items))} {CAT_MANY[c]} in {T} in the Hunt Halal app</a> ({fmt(len(items) - len(shown))} more not shown here).</p>'
        sections.append(sec)
    near = sorted((x for x in pages if x != s), key=lambda x: dist(s, x))[:3]
    links = near + [x for x in popular if x != s and x not in near][:12 - len(near)]
    nearby = ''.join(f'<li><a href="/halal-food/{x}">Halal food in {e(pages[x][0])}</a></li>' for x in links)

    body = f'''{HEADER}<section class="hero"><div class="wrap">
<p class="crumbs"><a href="/">Hunt Halal</a> › <a href="/halal-food/">Halal food by town</a> › {T}</p>
<h1>Halal food in {T}</h1>
<p>{intro}</p>
<div class="stats">{stats}</div>
</div></section>
<main><div class="wrap">
<p class="note"><strong>How do we know?</strong> {e(how)} In the app, every place shows its halal evidence and real reviews.</p>
{f'<h2>Popular halal food in {T}</h2><ul class="chips">{chips}</ul>' if chips else ''}
<h2>Halal places in {T}</h2>
{"".join(sections)}
<div class="app"><div><h2>Find halal food near you in {T}</h2><p>Map, filters for fully halal or no alcohol, halal evidence badges and real reviews. Free on iPhone and Android.</p></div><div class="stores"><a class="cta" href="{APP_STORE}">Download on the App Store</a><a class="cta" href="{PLAY}">Get it on Google Play</a></div></div>
<section class="faq"><h2>Questions about halal food in {T}</h2>
{"".join(f'<details><summary>{e(q)}</summary><p>{e(a)}</p></details>' for q, a in faqs)}
</section>
<h2>Halal food in nearby and popular towns</h2>
<ul class="chips">{nearby}<li><a href="/halal-food/">All towns</a></li></ul>
<p style="font-size:13px;color:#6B6878;margin-top:28px">Know a halal place in {T} we've missed, or spotted a mistake? Email <a href="mailto:contact@hunthalal.com">contact@hunthalal.com</a> or use Add a spot in the app. Listings last updated {MONTH}.</p>
</div></main>
{FOOTER}'''
    return head(title, desc, url, ld) + body

def food_page(s, fs):
    name, t = pages[s]
    c = cuisine_pages[s][fs]
    fw = food_words(c)
    lst = sorted((p for p in by_town[t] if c in (p.get('cuisines') or [])), key=rank)
    n = len(lst)
    T = e(name)
    url = f'https://hunthalal.com/halal-food/{s}-{fs}'
    cats = C.Counter(p['category'] for p in lst)
    present = [k for k in CAT_ORDER if cats[k]]
    breakdown = join(count_phrase(cats[k], k) for k in present)
    full = sum(1 for p in lst if p.get('halal_scope') == 'full')
    some = sum(1 for p in lst if p.get('halal_scope') == 'options')
    confirmed = sum(1 for p in lst if p.get('evidence') in EVIDENCE)
    areas = [a for a, _ in C.Counter(p['area'] for p in lst if p.get('area') and p['area'] != t).most_common(3)]
    top = [p['name'] for p in lst[:3]]

    title = fit_title(f'Halal {fw.title() if fw.islower() else fw} in {name} ({fmt(n)} places) | Hunt Halal',
                      f'Halal {fw.title() if fw.islower() else fw} in {name} | Hunt Halal')
    desc = fit_desc([f'Find {fmt(n)} places for halal {fw} in {name}: {breakdown}.', 'See how each one is known to be halal.',
                     'Free app for iPhone and Android.'])
    intro = f'{fmt(n)} places in {T} for halal {e(fw)}: {e(breakdown)}.'
    if areas:
        intro += f' Most are around {e(join(areas))}.'
    how = ('Every listing shows how its halal status is known: confirmed by the business itself, reported by the Hunt Halal community, '
           'a known halal chain, or listed as halal in public map data. Halal status can change, so always check with the business if it matters to you.')
    faqs = [(f'Where can I get halal {fw} in {name}?',
             f'Hunt Halal lists {fmt(n)} places for halal {fw} in {name}, including {join(top)}. Open the Hunt Halal app to see them on a map, with opening hours and reviews.')]
    scope = []
    if full:
        scope.append(f'{fmt(full)} {"is" if full == 1 else "are"} fully halal')
    if some:
        scope.append(f'at {fmt(some)} only some items are halal')
    if scope:
        faqs.append((f'Is everything halal at these places?',
                     f'Not always. Of the {fmt(n)} places here, {join(scope)}. Each listing says which, and in the app you can filter to fully halal places or places that serve no alcohol.'))
    faqs.append((f'How do I know these places in {name} are halal?',
                 how + (f' {fmt(confirmed)} of them {"has" if confirmed == 1 else "have"} been confirmed by the business or the community.' if confirmed else '')))
    ld = {'@context': 'https://schema.org', '@graph': [
        {'@type': 'BreadcrumbList', 'itemListElement': [
            {'@type': 'ListItem', 'position': 1, 'name': 'Hunt Halal', 'item': 'https://hunthalal.com/'},
            {'@type': 'ListItem', 'position': 2, 'name': 'Halal food by town', 'item': 'https://hunthalal.com/halal-food/'},
            {'@type': 'ListItem', 'position': 3, 'name': f'Halal food in {name}', 'item': f'https://hunthalal.com/halal-food/{s}'},
            {'@type': 'ListItem', 'position': 4, 'name': f'Halal {fw} in {name}', 'item': url}]},
        {'@type': 'FAQPage', 'mainEntity': [{'@type': 'Question', 'name': q, 'acceptedAnswer': {'@type': 'Answer', 'text': a}} for q, a in faqs]}]}
    stats = ''.join(f'<div class="stat"><b>{fmt(cats[k])}</b>{CAT_STAT[k]}</div>' for k in present)
    shown = lst[:60]
    more = (f'<p><a href="/#download">See all {fmt(n)} in the Hunt Halal app</a> ({fmt(n - len(shown))} more not shown here).</p>'
            if n > len(shown) else '')
    others = ''.join(f'<li><a href="/halal-food/{s}-{x}">Halal {e(food_words(cuisine_pages[s][x]))}</a></li>' for x in cuisine_pages[s] if x != fs)
    elsewhere = sorted((x for x in cuisine_pages if x != s and fs in cuisine_pages[x]), key=lambda x: dist(s, x))[:8]
    else_html = ''.join(f'<li><a href="/halal-food/{x}-{fs}">Halal {e(fw)} in {e(pages[x][0])}</a></li>' for x in elsewhere)
    body = f'''{HEADER}<section class="hero"><div class="wrap">
<p class="crumbs"><a href="/">Hunt Halal</a> › <a href="/halal-food/">Halal food by town</a> › <a href="/halal-food/{s}">{T}</a> › Halal {e(fw)}</p>
<h1>Halal {e(fw)} in {T}</h1>
<p>{intro}</p>
<div class="stats">{stats}</div>
</div></section>
<main><div class="wrap">
<p class="note"><strong>How do we know?</strong> {e(how)}</p>
<h2>Places for halal {e(fw)} in {T}</h2>
<ul class="grid">{"".join(card(p) for p in shown)}</ul>
{more}
<div class="app"><div><h2>Find halal {e(fw)} near you</h2><p>Map, filters for fully halal or no alcohol, halal evidence badges and real reviews. Free on iPhone and Android.</p></div><div class="stores"><a class="cta" href="{APP_STORE}">Download on the App Store</a><a class="cta" href="{PLAY}">Get it on Google Play</a></div></div>
<section class="faq"><h2>Questions about halal {e(fw)} in {T}</h2>
{"".join(f'<details><summary>{e(q)}</summary><p>{e(a)}</p></details>' for q, a in faqs)}
</section>
<h2>More halal food in {T}</h2>
<ul class="chips"><li><a href="/halal-food/{s}">All halal food in {T}</a></li>{others}</ul>
{f'<h2>Halal {e(fw)} in other towns</h2><ul class="chips">{else_html}</ul>' if else_html else ''}
<p style="font-size:13px;color:#6B6878;margin-top:28px">Know a place for halal {e(fw)} in {T} we've missed, or spotted a mistake? Email <a href="mailto:contact@hunthalal.com">contact@hunthalal.com</a> or use Add a spot in the app. Listings last updated {MONTH}.</p>
</div></main>
{FOOTER}'''
    return head(title, desc, url, ld) + body

os.makedirs(os.path.join(OUT, 'halal-food'), exist_ok=True)
n_food = 0
for s_, foods in cuisine_pages.items():
    for fs in foods:
        assert f'{s_}-{fs}' not in pages, f'{s_}-{fs} clashes with a town page'
        open(os.path.join(OUT, 'halal-food', f'{s_}-{fs}.html'), 'w', encoding='utf-8').write(food_page(s_, fs))
        n_food += 1
for s in pages:
    open(os.path.join(OUT, 'halal-food', f'{s}.html'), 'w', encoding='utf-8').write(town_page(s))

# Food pages with too few places now send visitors to the town page
for path, old in OLD.items():
    m = re.match(r'halal-food/(.+)\.html$', path)
    if not m or 'Moved | Hunt Halal' in old[:400] or m.group(1) == 'index' or m.group(1) in pages:
        continue
    s_ = next((x for x in sorted(pages, key=len, reverse=True) if m.group(1).startswith(x + '-')), None)
    if s_ and m.group(1)[len(s_) + 1:] not in cuisine_pages.get(s_, {}):
        u = f'/halal-food/{s_}'
        open(os.path.join(OUT, path), 'w', encoding='utf-8').write(
            f'<!DOCTYPE html><html lang="en-GB"><head><meta charset="utf-8"><title>Moved | Hunt Halal</title><link rel="canonical" href="https://hunthalal.com{u}">'
            f'<meta name="robots" content="noindex, follow"><meta http-equiv="refresh" content="0; url={u}"><script>location.replace("{u}"+location.hash)</script></head>'
            f'<body><p>This page has moved to <a href="{u}">https://hunthalal.com{u}</a>.</p></body></html>\n')
        print('Too few places now, sent to the town page:', m.group(1))

# ---------- Town index ----------
idx = open(os.path.join(LIVE, 'halal-food', 'index.html'), encoding='utf-8').read()
listed = sum(len(by_town[t]) for _, t in pages.values())
idx = re.sub(r'in \d+ UK towns and cities, with [\d,]+ places listed', f'in {len(pages)} UK towns and cities, with {fmt(listed)} places listed', idx)
big = ''.join(f'<li><a href="/halal-food/{s}">{e(pages[s][0])} ({fmt(len(by_town[pages[s][1]]))})</a></li>' for s in popular[:16])
idx = re.sub(r'(<h2>Biggest halal food scenes</h2>\s*<ul class="chips">).*?(</ul>)', lambda m: m.group(1) + big + m.group(2), idx, flags=re.S)
groups = C.defaultdict(list)
for s in sorted(pages, key=lambda x: pages[x][0].lower()):
    groups[pages[s][0][0].upper()].append(s)
az = ''.join(f'<h3>{L}</h3><ul class="chips">' + ''.join(f'<li><a href="/halal-food/{s}">{e(pages[s][0])}</a></li>' for s in groups[L]) + '</ul>' for L in sorted(groups))
idx = re.sub(r'(<h2>All towns A to Z</h2>\s*).*?(<div class="app">)', lambda m: m.group(1) + az + '\n' + m.group(2), idx, flags=re.S)
n_towns = len({p['town'] for p in places if p['town']})
idx_desc = f'Find halal food near you in {len(pages)} UK towns and cities: {fmt(listed)} halal restaurants, takeaways and butchers, each showing how it is known to be halal.'
idx_desc = fit_desc([idx_desc])
idx = re.sub(r'(<meta (?:name="description"|property="og:description") content=")[^"]*(")', lambda m: m.group(1) + e(idx_desc) + m.group(2), idx)
if 'apple-itunes-app' not in idx:
    idx = idx.replace('<title>', '<meta name="apple-itunes-app" content="app-id=6842270275">\n<title>', 1)
idx = re.sub(r'covers \d+ towns across the UK', f'covers {n_towns} towns across the UK', idx)
idx = idx.replace('href="https://play.google.com/store/apps/details?id=com.hunthalal.app"', f'href="{PLAY}"')
open(os.path.join(OUT, 'halal-food', 'index.html'), 'w', encoding='utf-8').write(idx)

# ---------- Home page and its saved list ----------
CAT_I = {'fast_food': 0, 'restaurant': 1, 'food_truck': 2, 'dessert': 3, 'cafe': 4, 'butcher': 5}
BASIS_I = {'tagged': 0, 'name': 1, 'chain': 2, 'listed': 3}
EVID_I = {'certified': 4, 'owner_confirmed': 5, 'community': 6}
LABELS = ['Tagged halal', 'Name says halal', 'Halal chain', 'Listed as halal', 'Certified', 'Owner confirmed', 'Community reported', 'Added by our community']
def row(p):
    return [p['name'], CAT_I.get(p['category'], 1), p['town'], p['area'], (p['postcode_district'] or '').upper(), ', '.join(p.get('cuisines') or []),
            EVID_I.get(p.get('evidence')) or BASIS_I.get(p.get('halal_basis'), 7), p.get('street_address') or '']
rows = [row(p) for p in sorted(places, key=lambda p: str(p['id']))]
open(os.path.join(OUT, 'places.json'), 'w', encoding='utf-8').write(json.dumps(rows, ensure_ascii=False, separators=(',', ':')))

# Six places to show before anyone searches: well-evidenced, with an address, each from a different big town
seed = []
for s in popular:
    pick = next((p for p in sorted(by_town[pages[s][1]], key=rank) if p.get('evidence') in EVIDENCE and p.get('street_address')
                 and p['name'] not in [r[0] for r in seed]), None)
    if pick:
        seed.append(row(pick))
    if len(seed) == 6:
        break
butchers = sum(1 for p in places if p['category'] == 'butcher')
n_towns = len({p['town'] for p in places if p['town']})
SEED = {'total': TOTAL, 'places': TOTAL // 500 * 500, 'butchers': butchers // 100 * 100, 'towns': n_towns, 'rows': seed}
home = OLD['index.html']
home = re.sub(r'var SEED = \{.*?\};\n', lambda m: 'var SEED = ' + json.dumps(SEED, ensure_ascii=False).replace('<', '\\u003c') + ';\n', home, count=1)
rounded = f"{SEED['places']:,}+"
was = re.search(r'Find halal food near you: ([\d,]+\+) halal', home).group(1)
home = home.replace(was, rounded)
num = lambda label, value, page: re.sub(r'(letter-spacing: -1\.5px">)[\d,]+\+?(</div><div style="[^"]*">' + label + '</div>)', lambda m: m.group(1) + value + m.group(2), page)
home = num('halal butchers', f"{SEED['butchers']:,}+", home)
home = num('UK towns and cities', str(n_towns), home)
home = re.sub(r'A taste of [\d,]+ halal places', f'A taste of {fmt(TOTAL)} halal places', home)
home = re.sub(r'\+ [\d,]+ more across the UK', f'+ {fmt(TOTAL - 6)} more across the UK', home)
home = re.sub(r'All \d+ towns', f'All {len(pages)} towns', home)

# The same six places in the ready-made page, so they show straight away
CATS = [('Fast food', '#A85A12'), ('Restaurant', '#D7263D'), ('Food truck', '#1F6F91'), ('Desserts', '#B0356B'), ('Café', '#8B5E3C'), ('Butcher', '#7A0A12')]
def initials(name):
    w = [x for x in re.sub(r'[^A-Za-z0-9 ]+', ' ', name).split() if not re.fullmatch(r'(?i)the|ltd|limited|and|of|halal|restaurant|takeaway', x)] or [name]
    return ''.join(x[0].upper() for x in w[:2])
def home_card(r):
    label, colour = CATS[r[1]]
    where = f'{r[3]}, {r[2]}' if r[3] and r[3] != r[2] else r[2]
    addr = re.sub(r'(?i),?\s*(UK|United Kingdom)\s*$', '', r[7]).strip()
    if addr and not re.search(r'(?i)[A-Z]{1,2}\d[A-Z\d]?\s*\d[A-Z]{2}\s*$', addr) and r[4]:
        addr += ', ' + r[4]
    extra = (addr or r[4]) + (' · ' + r[5] if r[5] else '')
    pill = 'background: #E8F5EC; border: 1px solid #BFE3CA; color: #1E6B3A' if 4 <= r[6] <= 6 else 'background: #FAF8F6; border: 1px solid #ECE7E2; color: #57546A'
    return f'''
<div class="hh-card hh-fade" style="background: #FFFFFF; border: 1px solid #ECE7E2; border-radius: 20px; padding: 18px; display: flex; gap: 14px; align-items: flex-start">
<span aria-hidden="true" style="flex: 0 0 auto; width: 52px; height: 52px; border-radius: 50%; display: flex; align-items: center; justify-content: center; color: #FFFFFF; font-weight: 700; font-size: 17px; background: {colour}">{e(initials(r[0]))}</span>
<div style="display: flex; flex-direction: column; gap: 5px; min-width: 0">
<span style="font-size: 17px; font-weight: 700; line-height: 1.25">{e(r[0])}</span>
<span style="font-size: 14px; color: #57546A"><span style="font-weight: 600; color: {colour}">{label}</span> · {e(where)}</span>
<span style="font-size: 13px; color: #6B6878">{e(extra)}</span>
<span style="display: flex; gap: 6px; flex-wrap: wrap; margin-top: 4px">
<span style="font-weight: 600; font-size: 12px; padding: 4px 9px; border-radius: 7px; {pill}">{LABELS[r[6]]}</span>
</span>
</div>
</div>
'''
grid = '<div style="display: grid; grid-template-columns: repeat(auto-fill, minmax(330px, 1fr)); gap: 16px">\n'
a = home.index(grid, home.index('id="hh-results"')) + len(grid)
b = home.index('\n</div>\n<div style="margin-top: 16px; background: linear-gradient(120deg', a)
assert b < home.index('<template'), 'home page layout has changed'
home = home[:a] + ''.join(home_card(r) for r in seed) + home[b:]
open(os.path.join(OUT, 'index.html'), 'w', encoding='utf-8').write(home)

# ---------- The chat's list of town pages ----------
chat = open(os.path.join(LIVE, 'chat.js'), encoding='utf-8').read()
town_js = ',\n'.join(f'    {json.dumps(s)}: {json.dumps(pages[s][0], ensure_ascii=False)}' for s in sorted(pages))
chat, n_chat = re.subn(r'var TOWN_PAGES = \{.*?\n  \};', lambda m: 'var TOWN_PAGES = {\n' + town_js + '\n  };', chat, count=1, flags=re.S)
assert n_chat == 1, 'chat.js layout has changed'
open(os.path.join(OUT, 'chat.js'), 'w', encoding='utf-8').write(chat)

# ---------- Sitemap ----------
sm = open(os.path.join(LIVE, 'sitemap.xml'), encoding='utf-8').read()
was_on = dict(re.findall(r'<loc>https://hunthalal.com/(.*?)</loc><lastmod>(.*?)</lastmod>', sm))
locs = re.findall(r'<loc>https://hunthalal.com/(.*?)</loc>', sm)
urls = [u for u in locs if not u.startswith('halal-food/') or u == 'halal-food/' or u[11:] in pages]
urls += [f'halal-food/{s}' for s in popular if f'halal-food/{s}' not in urls]
food_urls = {f'halal-food/{a}-{b}' for a in cuisine_pages for b in cuisine_pages[a]}
urls = [u for u in urls if u not in food_urls]  # food pages are re-added below
urls += [f'halal-food/{s}-{fs}' for s in popular for fs in cuisine_pages.get(s, {})]
# The date only moves when a page's content really changed, because Google ignores dates that are always "today"
plain = lambda t: re.sub(r'Listings last updated [A-Za-z]+ \d{4}', '', t)
def lastmod(u):
    path = 'index.html' if u == '' else 'halal-food/index.html' if u == 'halal-food/' else u + '.html'
    f = os.path.join(OUT, path)
    if path in OLD and plain(open(f, encoding='utf-8').read()) == plain(OLD[path]) and u in was_on or path not in OLD and u in was_on:
        return was_on[u]
    return TODAY
pri = lambda u: '1.0' if u == '' else '0.9' if u == 'halal-food/' else '0.7' if u in food_urls else '0.8' if u.startswith('halal-food/') else '0.5'
sm = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + ''.join(
    f'<url><loc>https://hunthalal.com/{u}</loc><lastmod>{lastmod(u)}</lastmod><priority>{pri(u)}</priority></url>\n' for u in urls) + '</urlset>\n'
open(os.path.join(OUT, 'sitemap.xml'), 'w', encoding='utf-8').write(sm)

print(f'{n_food} food pages; {len(pages)} town pages ({len(new_pages)} new: {", ".join(new_pages)}); {TOTAL} places; {listed} on town pages; {n_towns} towns; {len(urls)} sitemap URLs; home page count {rounded}')
