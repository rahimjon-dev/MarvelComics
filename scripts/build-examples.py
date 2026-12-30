#!/usr/bin/env python3
"""Builds public/dict/ex: example sentences for the words of the dictionary.

Usage: python3 scripts/build-examples.py SRC [TATOEBA]
  SRC      the folder used by build-dict.py (OpenRussian gives the Russian word forms)
  TATOEBA  a folder with eng_sentences.tsv, rus_sentences.tsv, uzb_sentences.tsv and
           eng-rus_links.tsv, eng-uzb_links.tsv from downloads.tatoeba.org/exports/per_language
Run build-dict.py first. A sentence is taken for a word only if it also holds one of the
word's translations: that way "right" gets no sentence about the right hand under "correct".
A Russian word with no such sentence takes one that holds a form no other word has, an
English one a hand-written sentence.
Output: ex/<lang>/<first letter>.json = { word: [[english, russian, uzbek, word as it stands there], ...] }
"""
import csv, hashlib, json, os, re, sys
from collections import defaultdict

HERE = os.path.dirname(os.path.abspath(__file__))
DICT = os.path.join(HERE, '..', 'public', 'dict')
SRC = sys.argv[1]
TATOEBA = sys.argv[2] if len(sys.argv) > 2 else None
LANGS = ('en', 'ru', 'uz')
OTHERS = {'ru': ('en', 'uz'), 'en': ('ru', 'uz'), 'uz': ('en', 'ru')}
PER_WORD = 3
# The Uzbek o‘ and g‘ become one letter each: "ot" is a horse, "o‘t" is grass.
def norm(s):
    s = re.sub("([og])[‘’ʻʼ`´]", lambda m: 'öğ'['og'.index(m[1])], s.strip().lower().replace('ё', 'е'))
    return re.sub("[‘’ʻʼ'`´-]", '', s)
WORD = re.compile("[^\\W\\d_]+(?:[‘’ʻʼ'`´-][^\\W\\d_]+|[‘’ʻʼ`´])*")
tokens = lambda s: [norm(w) for w in WORD.findall(s)]

# ------------------------------------------------------------- forms of a word
IRREGULAR = '''be am is are was were been being|have has had|do does did done|go goes went gone|come came|say said
speak spoke spoken|know knew known|think thought|see saw seen|hear heard|write wrote written|eat ate eaten|drink drank drunk
sleep slept|give gave given|take took taken|buy bought|sell sold|find found|forget forgot forgotten|pay paid|sing sang sung
bring brought|show shown|run ran|sit sat|begin began begun|mean meant|leave left|keep kept|tell told|feel felt|meet met
catch caught|build built|spend spent|grow grew grown|hide hid hidden|fly flew flown|swim swam swum|teach taught|draw drew drawn
win won|make made|break broke broken|blow blew blown|wear wore worn|understand understood|stand stood|lose lost|send sent
drive drove driven|throw threw thrown|rise rose risen|fall fell fallen|steal stole stolen|choose chose chosen|fight fought
get got|shine shone|shoot shot|tear tore torn|forbid forbade forbidden|freeze froze frozen|lend lent|seek sought|bend bent
hold held|lead led|sew sewn|child children|man men|woman women|foot feet|tooth teeth|person people|mouse mice|good better best
repel repelled repelling|unravel unravelled unravelling unraveled
bad worse worst|knife knives|life lives|wife wives|leaf leaves|half halves|shelf shelves|wolf wolves|thief thieves|this these|that those'''
IRREG = {row.split()[0]: row.split()[1:] for part in IRREGULAR.split('\n') for row in part.split('|')}

def en_forms(w):
    forms = {w, w + 's', *IRREG.get(w, [])}
    if len(w) < 3:
        return forms
    if w.endswith('e'):
        forms |= {w + 'd', w[:-1] + 'ing', w + 'r', w + 'st'}
    elif w.endswith('y') and w[-2] not in 'aeiou':
        forms |= {w[:-1] + x for x in ('ies', 'ied', 'ier', 'iest')} | {w + 'ing'}
    else:
        forms |= {w + 'es', w + 'ed', w + 'ing'}
        if len(w) <= 6 and w[-1] in 'bdgmnprt' and w[-2] in 'aeiou' and w[-3] not in 'aeiou':
            forms |= {w + w[-1] + 'ed', w + w[-1] + 'ing', w + w[-1] + 'er'}
    return forms

RU = defaultdict(set)
for name in ('nouns', 'verbs', 'adjectives'):
    with open(os.path.join(SRC, 'Badestrand_russian-dictionary', name + '.csv'), encoding='utf8', newline='') as f:
        for row in csv.DictReader(f, delimiter='\t'):
            bare = norm(row['bare'])
            for key, value in row.items():
                if key and re.match(r'(sg|pl|decl|short|past|presfut|imperative|comparative)', key) and key not in ('sg_only', 'pl_only'):
                    RU[bare] |= {norm(v) for v in re.split(r'[,;/]\s*', value or '') if v.strip()}

NOUN = r'(lar)?(im|ing|i|si|imiz|ingiz|m|ng|miz|ngiz|lari)?(ni|ning|ga|ka|qa|da|dan|dagi|dek|gacha)?(man|san|miz|siz|mi|dir|cha|gina|roq)?'
VERB = r'(ma|may|il|in|ol|sh)?(a|y|di|ti|gan|kan|qan|ayap|yap|ib|b|ay|ar|r|ish|sh|sa|sin|gin|ing|ng|moq|gani|guncha|ayotgan|yotgan|digan|ydigan|adigan)?(man|san|miz|siz|ti|di|m|ng|k|lar|dir|i|ni|ga|da|dan|chi|chi|imiz|im|ingiz|ingni|imni|ini|lari|ing|gani|cha|kan|mi)*'

def uz_pattern(w):
    if w.endswith('moq') and len(w) > 4:
        return re.compile(re.escape(w[:-3]) + VERB)
    stems = {w}
    if len(w) > 3 and w[-1] in 'kq':
        stems.add(w[:-1] + 'g')
    if len(w) > 4 and w[-2] in 'iu' and w[-3] not in 'aeiou' and w[-4] in 'aeiou' and w[-1] in 'lnrmz':
        stems.add(w[:-2] + w[-1])
    return re.compile('(' + '|'.join(map(re.escape, stems)) + ')' + NOUN)

# ------------------------------------------------------------------- sentences
rows = []  # (hand-written?, [en, ru, uz])
with open(os.path.join(HERE, 'sentences.txt'), encoding='utf8') as f:
    rows += [(True, line.strip().split(' | ')) for line in f if line.strip() and line[0] != '#']

def rude_words():
    text = open(os.path.join(HERE, 'build-dict.py'), encoding='utf8').read()
    scope = {'re': re}
    exec(text[text.index('RUDE'):text.index('def rude')], scope)
    return scope['RUDE']

# Not for a school dictionary's example, in any form of the word.
GRIM = {
    'en': r"""fuck|same-?sex|shit|piss|sex|(half)?naked|nud(e|ist|ity)|erotic|porn|virgin|orgasm|masturbat|genital|peni(s|le)|vagina|breasts?$|boob|butt(ock)?s?$|ass(es)?$
        |tits?$|thighs?$|seduc|prostitut|rap(e|ed|ist)$|condom|pregnan|abortion|gay|lesbian|homosex|transgender|suicid|kill|murder|corpse|behead|stab|strangl|tortur|massacre|genocid
        |assassin|terror|gun(s|man|shot)?$|shoot|shot$|bomb|drug|heroin|cocaine|marijuana|cannabis|addict|alcohol|booze|drunk|vodka|whisk|beer|wine|smok|cigar|damn|hell$|dammit|bastard|crap|ninja
        |idiot|stupid|moron|dumb|jew|semit|muslim|islam|christ|jesus|allah|god(s)?$|bible|quran|koran|church|satan|devil|racis|sexis|nazi|hitler|putin|trump|biden|obama|zelensk|stalin|lenin$
        |ukrain|russia|israel|palestin|crimea|commun(ist|ism)|socialis|fascis|slave|toms?$|marys?$|hang(ed)?$|dead|die[sd]?$|dying|hate[sd]?$|blood|toilet|vomit|puke|fart|poop|turd""",
    'ru': r"""[её]б(а|л|н|у|ан)|(на|по|за|от|вы|до|при|у|съ|разъ)[её]б|.*(хуй|хуе|хуё|хуя|хуи|пизд)|бля(д|т|$)|херн|хрен|говн|дерьм|жоп|сра(т|л|н|ч)|ссат|сук(а|и|у|ин)$|трах|дроч|секс|порн|шлюх
        |прости?тут|изнасил|гей|геи|гом(о|ик)|лесбиян|убий|убит|убь|убив|убил|труп|наркот|пьян|водк|пив(о|а|ом|е|ка)$|вин(о|а|ом|е)$|бухл|бухат|кур(ю|ит|ят|ил|ени|ить|ишь|ите)|сигар|идиот|дурак|дура
        |дебил|туп(ой|ая|ые|ица)|еврей|жид|мусульм|украин|росси|путин|гитлер|наци(с|з)|голый|голая|голым|голо(й|го)$|сись|сиськ|грудь|задниц|самоубий|повеси|террор|бомб|контрацеп|черт$|чёрт$""",
}
GRIM = {lang: re.compile('(' + re.sub(r'\s+', '', p) + ')', re.I) for lang, p in GRIM.items()}
grim = lambda lang, words: any(GRIM[lang].match(w) for w in words)

if TATOEBA:
    read = lambda name: csv.reader(open(os.path.join(TATOEBA, name), encoding='utf8', newline=''), delimiter='\t', quoting=csv.QUOTE_NONE)
    RUDE = rude_words()
    eng = {}
    for i, _, text in read('eng_sentences.tsv'):
        n = len(text.split())
        t = tokens(text)
        if 3 <= n <= 9 and len(text) <= 60 and text[-1:] in '.!?' and text[0].isupper() and not grim('en', t) and not RUDE & set(t) and not re.search(r'["“”()\d]', text):
            eng[i] = text
    rus, uzb = ({i: text for i, _, text in read(n + '_sentences.tsv')} for n in ('rus', 'uzb'))
    pairs, uz_of = defaultdict(list), {}
    for a, b in read('eng-rus_links.tsv'):
        if a in eng and b in rus and len(rus[b]) <= 70 and not RUDE & set(tokens(rus[b])) and not grim('ru', tokens(rus[b])):
            pairs[a].append(rus[b])
    for a, b in read('eng-uzb_links.tsv'):
        if a in eng and b in uzb and re.search('[a-z]', uzb[b]) and not re.search('[а-я]', uzb[b], re.I):
            uz_of[a] = re.sub("([oOgG])['’ʻʼ`´]", '\\1‘', uzb[b])
    for a, texts in pairs.items():
        rows.append((False, [eng[a], min(texts, key=len), uz_of.get(a, '')]))
    print('tatoeba pairs:', len(rows))

# ------------------------------------------------------------------- matching
index = {l: defaultdict(set) for l in LANGS}
for n, (_, texts) in enumerate(rows):
    for lang, text in zip(LANGS, texts):
        for t in tokens(text):
            index[lang][t].add(n)
uz_by_start = defaultdict(list)
for t in index['uz']:
    uz_by_start[t[:2]].append(t)

cache = {}
def forms_of(lang, w):
    if lang == 'en':
        return en_forms(w)
    if lang == 'ru':
        return {w} | RU.get(w, set())
    p = uz_pattern(w)
    return {t for t in uz_by_start.get(w[:2], []) if p.fullmatch(t)}

def shown(lang, word, text):
    """The word as it stands in the sentence, for the app to make bold."""
    forms = set().union(*(forms_of(lang, w) for w in tokens(word)))
    return ' '.join(dict.fromkeys(w for w in WORD.findall(text) if norm(w) in forms))

def places(lang, phrase):
    """Numbers of the sentences that hold the word or phrase in any form."""
    key = (lang, phrase)
    if key in cache:
        return cache[key]
    found = None
    for w in tokens(phrase):
        hit = set().union(*(index[lang].get(x, ()) for x in forms_of(lang, w)))
        found = hit if found is None else found & hit
        if not found:
            break
    cache[key] = found or set()
    return cache[key]

plain = lambda w: re.sub("[‘’'-]", '', w.lower().replace('ё', 'е'))[0]  # as in build-dict.py
# A form that belongs to one Russian word only shows that word, whatever the translator chose.
owners = defaultdict(set)
for w, forms in RU.items():
    for x in forms | {w}:
        owners[x].add(w)
def sure(lang, word):
    w = norm(word)
    if lang == 'en' and len(w) > 3:  # hand-written sentences only
        return {n for n in places('en', word) if rows[n][0]}
    if lang != 'ru' or len(tokens(word)) != 1:
        return set()
    own = {x for x in forms_of('ru', w) if len(x) > 2 and owners.get(x) == {w}}
    found = set().union(*(index['ru'].get(x, ()) for x in own))
    # A capital letter inside a sentence is a name: "Паша" is not "паша".
    name = lambda text: any(norm(t) in own and t[0].isupper() for t in WORD.findall(text)[1:])
    first = lambda text: norm(WORD.findall(text)[0]) in own
    named = {x for n in found for t in WORD.findall(rows[n][1][1])[1:] if t[0].isupper() for x in [norm(t)] if x in own}
    return {n for n in found if not name(rows[n][1][1]) and not (first(rows[n][1][1]) and named)}

used = defaultdict(int)
total = {}
for lang in LANGS:
    out_dir = os.path.join(DICT, 'ex', lang)
    os.makedirs(out_dir, exist_ok=True)
    for f in os.listdir(out_dir):
        os.remove(os.path.join(out_dir, f))
    count = 0
    for name in sorted(os.listdir(os.path.join(DICT, lang))):
        words = {}
        for row in json.load(open(os.path.join(DICT, lang, name), encoding='utf8')):
            word, trs = row[0], dict(zip(OTHERS[lang], row[2:4]))
            here = places(lang, word)
            if not here:
                continue
            score = defaultdict(int)
            for other, text in trs.items():
                for rank, tr in enumerate((text or '').split('; ')):
                    for n in here & places(other, tr) if tr else ():
                        score[n] += 3 if rank == 0 else 1
            if not score:
                score.update({n: 0 for n in sure(lang, word)})
            if not score:
                continue
            best = sorted(score, key=lambda n: (not rows[n][0], not rows[n][1][2], -score[n], used[n], abs(len(rows[n][1][0]) - 32)))[:PER_WORD]
            for n in best:
                used[n] += 1
            words.setdefault(word.lower(), [[*rows[n][1], shown(lang, word, rows[n][1][LANGS.index(lang)])] for n in best])
        count += len(words)
        if words:
            with open(os.path.join(out_dir, name), 'w', encoding='utf8') as f:
                json.dump(words, f, ensure_ascii=False, separators=(',', ':'))
    total[lang] = count
# Phones keep the files for a week; a new version in the address shows new sentences at once.
digest = hashlib.sha256()
for lang in LANGS:
    for name in sorted(os.listdir(os.path.join(DICT, 'ex', lang))):
        digest.update(open(os.path.join(DICT, 'ex', lang, name), 'rb').read())
with open(os.path.join(HERE, '..', 'src', 'examples-version.js'), 'w') as f:
    f.write(f"// Written by scripts/build-examples.py.\nexport default '{digest.hexdigest()[:8]}';\n")
print(total)
for lang in LANGS:
    miss = {}
    for level in ('a1', 'a2', 'b1', 'b2', 'c1', 'c2'):
        rows_ = json.load(open(os.path.join(DICT, 'levels', f'{lang}-{level}.json'), encoding='utf8'))
        have = 0
        for r in rows_:
            p = os.path.join(DICT, 'ex', lang, f'{ord(plain(r[0])):x}.json')
            if os.path.exists(p):
                cache.setdefault(p, None)
                if cache[p] is None:
                    cache[p] = json.load(open(p, encoding='utf8'))
                have += r[0].lower() in cache[p]
        miss[level] = f'{have}/{len(rows_)}'
    print(lang, miss)
