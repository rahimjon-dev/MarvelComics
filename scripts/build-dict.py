#!/usr/bin/env python3
"""Builds public/dict/*.json (en, ru, uz headwords) from open dictionaries.

  python3 -I scripts/build-dict.py <sources-dir>

<sources-dir> holds clones of:
  Badestrand_russian-dictionary  github.com/Badestrand/russian-dictionary            CC BY-SA 4.0
  guz                            github.com/DavronJamoliddinov/german-uzbek-dictionary CC BY-SA 4.0
  cefr                           the two csv files of github.com/openlanguageprofiles/olp-en-cefrj
  uz-en.tsv                      Uzbek file of github.com/Vuizur/Wiktionary-Dictionaries CC BY-SA 3.0

Russian-English comes straight from OpenRussian. Uzbek is joined through the
English gloss and the German translation of the same sense; a pair confirmed by
both routes ranks first. One file per first letter, so a search loads one file.
"""
import collections, csv, json, os, re, sys

SRC = sys.argv[1]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'public', 'dict')
MAX = 5

# Hand-checked corrections for very frequent words that the sources get wrong.
FIX_RU = {
    'стать': ('v', ['become', 'begin', 'stand'], ['bo‘lmoq', 'boshlamoq', 'turmoq']),
    'тут': ('o', ['here', 'now'], ['shu yerda', 'bu yerda']),
    'есть': ('v', ['eat', 'there is', 'there are'], ['yemoq', 'ovqatlanmoq', 'bor']),
    'российский': ('a', ['Russian'], ['Rossiyaga oid']),
    'который': ('o', ['which', 'that', 'who'], ['qaysi', 'qaysiki']),
    'сказать': ('v', ['say', 'tell', 'speak'], ['aytmoq', 'demoq']),
    'самый': ('a', ['the most', 'the very'], ['eng', 'aynan']),
    'тот': ('a', ['that', 'the other'], ['o‘sha', 'anavi']),
    'такой': ('a', ['such', 'so', 'that sort of'], ['bunday', 'shunday']),
    'какой': ('a', ['which', 'what', 'what kind of'], ['qanday', 'qaysi']),
    'дело': ('n', ['business', 'matter', 'case'], ['ish', 'masala']),
    'голова': ('n', ['head', 'mind', 'chief'], ['bosh', 'rahbar']),
    'лицо': ('n', ['face', 'person'], ['yuz', 'shaxs']),
    'животный': ('a', ['animal', 'bestial'], ['hayvoniy']),
    'привет': ('o', ['hello', 'hi', 'greetings'], ['salom']),
    'здравствуйте': ('o', ['hello', 'how do you do'], ['assalomu alaykum', 'salom']),
    'спасибо': ('o', ['thank you', 'thanks'], ['rahmat']),
    'пожалуйста': ('o', ['please', 'you’re welcome'], ['iltimos', 'marhamat']),
}
BAD_UZ = re.compile('artikl|qo‘ng‘iz qurti|organning')
csv.field_size_limit(10**9)

# Swear words, slurs and porn terms: the app is for schoolchildren too. A phrase goes
# when it holds one of these whole words ("eshitmoq" is to hear). Words with an everyday meaning stay ("cock" is a rooster).
RUDE = set('''
asshole arsehole bastard bitch bitchy bumfuck crap cum cunt dildo fag faggot motherfucker motherfucking negress
negro negroes nigger porno pornstar pornocracy pussy retard slut slutty twat wanker whore whorehouse
блядь говно дерьмо жид жидовский жопа залупа негр негритос негритёнок негритянка негритянский ниггер онанист
пердеть пиздеть потаскуха сиська ссать сука титька трах трахать ублюдок херня херовина хрень хреновый хуй шлюха
bo‘q fohishalarcha haromi negr pornokratiya qanjiq sikmoq itvachcha
'''.split())

def rude(s):
    words = re.findall('[^\\W\\d_]+(?:[‘’][^\\W\\d_]*)*', s.lower())
    return any(w in RUDE or re.fullmatch('.*fuck.*|(bull|horse|cow|bird)?shit(ty|head|hole|house|storm)?', w) for w in words)

def polite(items):
    """Drops rude headwords and translations, and words left with no translation."""
    out = []
    for word, pos, a, b, *more in items:
        a, b = ('; '.join(x for x in t.split('; ') if not rude(x)) for t in (a, b))
        if not rude(word) and (a or b):
            out.append([word, pos, a, b, *more])
    return out

def tsv(path):
    return open(os.path.join(SRC, path), encoding='utf8', newline='')

def clean(s):
    s = re.sub(r'\([^)]*\)|\[[^\]]*\]', ' ', s or '')
    s = re.sub(r'\s+', ' ', s).strip(' .!?*/-–—…:"\'“”')
    return s

def fix_uz(s):
    s = re.sub('[‘’ʻʼ`´\']', '’', s)
    return re.sub('([oOgG])’', '\\1‘', s)

def split(s, sep=r'[;,]'):
    out = []
    for part in re.split(sep, re.sub(r'\([^)]*\)|\[[^\]]*\]', ' ', s or '')):
        part = clean(part)
        if part and part not in out:
            out.append(part)
    return out

def unique(items):
    seen = {}
    for x in items:
        seen.setdefault(x.lower(), x)
    return list(seen.values())

def en_key(s):
    s = clean(s).lower()
    return re.sub(r'^(to|a|an|the) (?=\w)', '', s)

def good(s, words=3):
    return 0 < len(s) <= 40 and len(s.split()) <= words and not re.search(r'[<>=|_\d#]', s)

# ---------------------------------------------------------------- Uzbek senses
en_uz = collections.defaultdict(collections.Counter)   # (english, pos) -> uz
de_uz = collections.defaultdict(collections.Counter)   # german -> uz
en_rank = {}                                           # english -> frequency rank
POS = {'noun': 'n', 'verb': 'v', 'adj': 'a', 'adjective': 'a', 'name': 'n', 'proper noun': 'n', 'phrase': 'o'}

for line in tsv('guz/data/words.jsonl'):
    w = json.loads(line)
    pos = POS.get(w['pos'], 'o')
    rank = w.get('frequency_rank') or 60000
    full = w['entry_type'] == 'full'
    for i, s in enumerate(w['senses']):
        if 'haqoratli' in json.dumps(s, ensure_ascii=False):
            continue
        uz = [fix_uz(u) for u in split(s.get('uz'))]
        alt = [fix_uz(u) for u in split(s.get('uz_alt'))]
        gloss = [en_key(g) for g in split(s.get('gloss_en'))]
        # "great (organ)": a narrow sense, not the everyday meaning.
        narrow = 0.4 if '(' in (s.get('gloss_en') or '') and not full else 1
        for j, u in enumerate(uz + alt):
            if not good(u, 4) or BAD_UZ.search(u) or u.startswith('-') or u.endswith('-'):
                continue
            weight = (3 if full else 1) * (1.0 if j == 0 else 0.6 if j < len(uz) else 0.4) / (1 + 0.5 * i)
            de_uz[w['lemma'].lower()][u] += weight
            for k, g in enumerate(gloss):
                if good(g):
                    en_uz[g, pos][u] += weight * narrow / (1 + 0.4 * k)
        for g in gloss[:1]:
            if good(g) and i == 0:
                en_rank[g] = min(rank, en_rank.get(g, 10**6))

for row in csv.reader(tsv('uz-en.tsv'), delimiter='\t', quoting=csv.QUOTE_NONE):
    if len(row) < 2:
        continue
    head = fix_uz(row[0].split('|')[0])
    if not re.fullmatch("[A-Za-z‘’ -]+", head) or not good(head):
        continue
    m = re.match(r'<i>(\w[\w ]*)</i>', row[1])
    pos = POS.get(m.group(1), 'o') if m else 'o'
    for i, li in enumerate(re.findall(r'<li>(.*?)</li>', row[1])[:4]):
        for g in split(re.sub('<[^>]+>', '', li)):
            if good(en_key(g)):
                en_uz[en_key(g), pos][head] += 2.5 / (1 + 0.5 * i)

# ------------------------------------------------------------- Russian headwords
ru = {}
rows = []
FILES = {'nouns': 'n', 'verbs': 'v', 'adjectives': 'a', 'others': 'o'}
for name, pos in FILES.items():
    # Files are ordered by frequency.
    for i, r in enumerate(csv.DictReader(tsv(f'Badestrand_russian-dictionary/{name}.csv'), delimiter='\t', quoting=csv.QUOTE_NONE)):
        rows.append((i * (1.0 if name != 'others' else 3.0), pos, r))
rows.sort(key=lambda x: x[0])

for rank, (_, pos, r) in enumerate(rows):
    word = r['bare'].strip()
    groups = [split(g, ',') for g in (r['translations_en'] or '').split(';')]
    en = [e for g in groups for e in g if good(e, 4) and re.search('[A-Za-z]', e)]
    en = [re.sub(r'^to (?=\w)', '', e) if pos == 'v' else e for e in en]
    en = list(dict.fromkeys(en))
    if not word or not en or not re.search('[а-яё]', word, re.I):
        continue
    by_en, by_de = collections.Counter(), collections.Counter()
    for i, e in enumerate(en[:6]):
        cand = en_uz.get((en_key(e), pos)) or {}
        top = max(cand.values(), default=1)
        for u, w in cand.items():
            by_en[u] += w / top / (1 + 0.4 * i)
    for i, d in enumerate(split(r['translations_de'])[:6]):
        cand = de_uz.get(re.sub('^(der|die|das|sich) ', '', d.lower())) or {}
        top = max(cand.values(), default=1)
        for u, w in cand.items():
            by_de[u] += w / top / (1 + 0.4 * i)
    score = {u: by_en[u] + by_de[u] + (2 if u in by_en and u in by_de else 0) for u in sorted({*by_en, *by_de})}
    uz = sorted(score, key=lambda u: -score[u])
    best = score[uz[0]] if uz else 0
    uz = unique(u for u in uz if score[u] >= best * 0.45)[:3]
    if word in FIX_RU:
        pos, en, uz = FIX_RU[word]
    accent = r['accented'].replace("'", '\u0301') if r['accented'].count("'") == 1 else ''
    if word in ru and word in FIX_RU:
        continue
    if word in ru:
        old = ru[word]
        old['en'] = list(dict.fromkeys(old['en'] + en))[:MAX]
        old['uz'] = list(dict.fromkeys(old['uz'] + uz))[:3]
    else:
        ru[word] = {'rank': rank, 'pos': pos, 'en': en[:MAX], 'uz': uz, 'accent': accent}

for word, (pos, en, uz) in FIX_RU.items():
    ru.setdefault(word, {'rank': 200, 'pos': pos, 'en': en, 'uz': uz, 'accent': ''})

# ------------------------------------------------- reverse: English and Uzbek
def reverse(lang):
    rev = collections.defaultdict(lambda: collections.defaultdict(collections.Counter))
    for word, e in ru.items():
        for i, t in enumerate(e[lang]):
            key = en_key(t) if lang == 'en' else t
            rev[key][e['pos']][word] += 1 / (1 + i) / (1 + e['rank'] / 4000)
    return rev

RU_OF_EN, RU_OF_UZ = reverse('en'), reverse('uz')
en_words, uz_words = {}, {}
pairs = collections.defaultdict(dict)
for (g, pos), c in en_uz.items():
    pairs[g][pos] = c

def top(counter, n, ratio=0.3):
    best = max(counter.values(), default=0)
    return [k for k, v in counter.most_common(n) if v >= best * ratio]

def merge(by_pos, order, n, ratio, weight=None):
    out = []
    for i, p in enumerate(order):
        # Another part of speech only if it is common too ("white" is not a grub).
        if i and weight and weight.get(p, 0) < 0.2 * weight[order[0]]:
            continue
        out += [x for x in top(by_pos.get(p, collections.Counter()), n, ratio) if x not in out]
    return unique(out)[:n]

for g in sorted({*RU_OF_EN, *pairs}):
    if not good(g) or not re.search('[a-z]', g):
        continue
    r = RU_OF_EN.get(g, {})
    totals = {p: max(r[p].values()) if p in r else 0 for p in sorted({*r, *pairs.get(g, {})})}
    order = sorted(totals, key=lambda p: -totals[p])
    best_ru = max((v for c in r.values() for v in c.values()), default=0)
    en_words[g] = {'pos': order[0], 'ru': merge(r, order, 4, 0.25), 'uz': merge(pairs.get(g, {}), order, 3, 0.35, totals),
                   'score': best_ru + 1 / (1 + en_rank.get(g, 10**5) / 2000)}

uz_en = collections.defaultdict(collections.Counter)
uz_pos = {}
for (g, pos), c in en_uz.items():
    for u, w in c.items():
        uz_en[u][g] += w / (1 + en_rank.get(g, 20000) / 8000)
        uz_pos.setdefault(u, collections.Counter())[pos] += w
for u in sorted({*uz_en, *RU_OF_UZ}):
    if not good(u) or not re.fullmatch("[A-Za-z‘’ -]+", u):
        continue
    r = RU_OF_UZ.get(u, {})
    order = sorted(r, key=lambda p: -max(r[p].values()))
    pos = uz_pos[u].most_common(1)[0][0] if u in uz_pos else order[0]
    uz_words[u] = {'pos': pos, 'ru': merge(r, order, 4, 0.3), 'en': top(uz_en.get(u, collections.Counter()), 4, 0.3),
                   'score': max((v for c in r.values() for v in c.values()), default=0) + 0.01 * sum(uz_en[u].values())}

# ---------------------------------------------------------------------- output
def norm(s):
    return re.sub("[‘’'-]", '', s.lower().replace('ё', 'е'))

def write(lang, items):
    """items: [word, pos, t1, t2, extra?] ordered by frequency."""
    shards = collections.defaultdict(list)
    for it in items:
        key = norm(it[0])[:1]
        if key.isalpha():
            shards[key].append(it)
    d = os.path.join(OUT, lang)
    os.makedirs(d, exist_ok=True)
    for f in os.listdir(d):
        os.remove(os.path.join(d, f))
    for key, lst in shards.items():
        with open(os.path.join(d, f'{ord(key):x}.json'), 'w', encoding='utf8') as f:
            json.dump(lst, f, ensure_ascii=False, separators=(',', ':'))
    return sum(map(len, shards.values()))

ru_items = [[w, e['pos'], '; '.join(e['en']), '; '.join(e['uz'])] + ([e['accent']] if e['accent'] else []) for w, e in ru.items()]
en_sorted = sorted(en_words.items(), key=lambda x: -x[1]['score'])
en_items = [[w, e['pos'], '; '.join(e['ru']), '; '.join(e['uz'])] for w, e in en_sorted]
uz_sorted = sorted(uz_words.items(), key=lambda x: -x[1]['score'])
uz_items = [[w, e['pos'], '; '.join(e['en']), '; '.join(e['ru'])] for w, e in uz_sorted]

# ------------------------------------------------- hand-written core words
# Their translations go first in the dictionary, and they open the learning lists.
def read_core():
    pos, rows = 'o', []
    with open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'core-words.txt'), encoding='utf8') as f:
        for line in f:
            line = line.strip()
            if line.startswith('['):
                pos = line[1]
            elif line and line[0] != '#':
                rows.append((pos, *[[x.strip() for x in part.split(';')] for part in line.split(' = ')]))
    return rows

def core_items(rows, lang):
    """[word, pos, first translations, second translations] per headword, in learning order."""
    at = {'en': 1, 'ru': 2, 'uz': 3}
    first, second = [at[l] for l in {'ru': ('en', 'uz'), 'en': ('ru', 'uz'), 'uz': ('en', 'ru')}[lang]]
    out = {}
    for row in rows:
        for n, word in enumerate(row[at[lang]]):
            if word.startswith('-'):
                continue
            item = out.setdefault(word, [word, row[0], [], [], n])
            item[2] += row[first]
            item[3] += row[second]
            item[4] = min(item[4], n)
    return [[w, p, unique(a), unique(b)] for w, p, a, b, _ in sorted(out.values(), key=lambda x: x[4])]

def apply_core(items, core, keep):
    """Put core translations first and keep at most `keep` in total."""
    index = {it[0]: it for it in items}
    new = []
    for word, pos, a, b in core:
        it = index.get(word)
        if not it:
            new.append([word, pos, '; '.join(a), '; '.join(b)])
            continue
        old_a, old_b = ([x for x in it[k].split('; ') if x] for k in (2, 3))
        it[1] = pos
        it[2] = '; '.join(unique(a + old_a)[:max(keep, len(a))])
        it[3] = '; '.join(unique(b + old_b)[:max(keep, len(b))])
    return new + items

# ---------------------------------------------------------------- CEFR levels
# English levels come from the CEFR-J (A1-B2) and Octanove (C1-C2) lists. No open
# list exists for Russian and Uzbek, so their words take the level of the English
# word they translate. Only words whose three translations confirm each other are
# used: a quiz must not teach a wrong pair.
LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']
LEVEL_POS = {'noun': 'n', 'verb': 'v', 'adjective': 'a'}
# A rarer Russian synonym is harder than the English word it translates.
RU_RANKS, RARE = [1500, 3500, 7000, 13000, 20000], 25000
# Not for a quiz: rude words, and words the sources mix up with a country's name.
SKIP = {'turkey', 'china', 'sex', 'sexual', 'sexy', 'rape', 'suicide', 'whore', 'damn', 'hell', 'naked', 'nude', 'erotic', 'porn', 'pornography', 'prostitute', 'breast'}

def read_levels():
    out = {}
    for name in ('cefrj-vocabulary-profile-1.5.csv', 'octanove-vocabulary-profile-c1c2-1.0.csv'):
        for row in csv.DictReader(tsv(f'cefr/{name}')):
            pos = LEVEL_POS.get(row['pos'])
            for word in row['headword'].split('/'):
                word = word.strip().lower()
                if pos and re.fullmatch('[a-z]{2,}', word) and word not in SKIP:
                    out.setdefault((word, pos), LEVELS.index(row['CEFR']))
    return out

def level_lists(rows):
    level = read_levels()
    triples = []   # (level, score, pos, en, ru, uz)
    for pos, ens, rus, uzs in rows:
        if not uzs[0].startswith('-') and ens[0] not in ('that', 'like', 'god'):
            triples.append((min(level.get((ens[0], pos), 0), 2), 100, pos, ens[0], rus[0], uzs[0]))
    fixed = {(p, w) for _, _, p, *words in triples for w in words}
    for r_word, e in ru.items():
        if ' ' in r_word or len(r_word) < 3 or not e['uz'] or e['rank'] > RARE:
            continue
        for i, t in enumerate(e['en'][:3]):
            g = en_key(t)
            if (g, e['pos']) not in level or (e['pos'], g) in fixed or (e['pos'], r_word) in fixed:
                continue
            cand = en_uz.get((g, e['pos']), {})
            best = max(cand.values(), default=0)
            for j, u in enumerate(e['uz']):
                if cand.get(u, 0) >= max(best * 0.4, 0.01) and re.fullmatch("[A-Za-z‘’ ]+", u) and u.lower() != g and (e['pos'], u) not in fixed:
                    score = 1 / (1 + i) / (1 + 0.5 * j) * cand[u] / best / (1 + e['rank'] / 6000)
                    triples.append((level[g, e['pos']], score, e['pos'], g, r_word, u))
    triples.sort(key=lambda x: -x[1])
    out = {}
    for lang, at, others in (('en', 3, (4, 5)), ('ru', 4, (3, 5)), ('uz', 5, (3, 4))):
        words = {}
        for t in triples:
            it = words.get(t[at])
            if not it:
                it = words[t[at]] = {'level': t[0], 'pos': t[2], 'score': t[1], 'tr': ([], [])}
            if it['pos'] == t[2] and t[1] >= it['score'] * 0.5:
                for k, o in enumerate(others):
                    if t[o] not in it['tr'][k] and len(it['tr'][k]) < 2:
                        it['tr'][k].append(t[o])
        lists = [[] for _ in LEVELS]
        for w, it in words.items():
            item = [w, it['pos'], '; '.join(it['tr'][0]), '; '.join(it['tr'][1])]
            if lang == 'ru' and ru.get(w, {}).get('accent'):
                item.append(ru[w]['accent'])
            hard = sum(ru[w]['rank'] > x for x in RU_RANKS) if lang == 'ru' and w in ru and it['score'] < 100 else 0
            lists[max(it['level'], hard)].append(item)
        out[lang] = lists
    return out

if __name__ == '__main__':
    rows = read_core()
    core = {l: core_items(rows, l) for l in ('ru', 'en', 'uz')}
    ru_items = apply_core(ru_items, core['ru'], 3)
    en_items = apply_core(en_items, core['en'], 3)
    uz_items = apply_core(uz_items, core['uz'], 3)
    ru_items, en_items, uz_items = map(polite, (ru_items, en_items, uz_items))
    n = {'ru': write('ru', ru_items), 'en': write('en', en_items), 'uz': write('uz', uz_items)}
    for lang, lists in level_lists(rows).items():
        os.makedirs(os.path.join(OUT, 'levels'), exist_ok=True)
        for name, items in zip(LEVELS, lists):
            with open(os.path.join(OUT, 'levels', f'{lang}-{name.lower()}.json'), 'w', encoding='utf8') as f:
                json.dump(items, f, ensure_ascii=False, separators=(',', ':'))
        print(lang, [f'{n} {len(i)}' for n, i in zip(LEVELS, lists)])
    with open(os.path.join(OUT, 'stats.json'), 'w') as f:
        json.dump(n, f)
    print(n, 'ru+uz:', sum(bool(i[3]) for i in ru_items), 'en+uz:', sum(bool(i[3]) for i in en_items), 'en+ru:', sum(bool(i[2]) for i in en_items))
