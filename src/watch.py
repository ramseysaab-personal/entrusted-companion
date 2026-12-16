import json, re, os
P = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'public/data/')
B = json.load(open(P + 'book.json')); V = json.load(open(P + 'virtues.json'))
def norm(x): return re.sub(r"[^a-z0-9 ]", "", x.lower().replace("’", "'").replace("'", ""))
chap = {}
for k in B:
    m = re.match(r"Chapter (\d+):", k['c'])
    if m: chap.setdefault(int(m.group(1)), []).append(k)
STOP = set("the a an of and to in is it that for with on as be by or not this are your you we our his her their from at but what who".split())
def paras(k): return [p.strip() for p in k['t'].split('\n') if len(p.strip()) > 60 and not p.strip().startswith(('|', '>'))]
def pick(chunks, terms, limit=2):
    best = []
    for k in chunks:
        for p in paras(k):
            w = set(norm(p).split()); sc = len(w & terms)
            if sc: best.append((sc, len(p) < 700, p))
    best.sort(key=lambda x: (-x[0], not x[1]))
    out = []
    for _, _, p in best:
        if p not in out: out.append(p)
        if len(out) >= limit: break
    return out
def trim(p, n=520):
    if len(p) <= n: return p
    cut = p[:n]; i = max(cut.rfind('. '), cut.rfind('? '), cut.rfind('! '))
    return (cut[:i+1] if i > 200 else cut.rsplit(' ', 1)[0]) + " …"
for v in V:
    terms = set(w for w in norm(" ".join([v['en'], v['def']])).split() if w not in STOP and len(w) > 3)
    watch, seen = [], set()
    for line in v['mloc'].split('\n'):
        m = re.match(r"\s*Ch(?:apter)?\.?\s*(\d{1,2})\b(.*)", line)
        if not m: continue
        n = int(m.group(1)); rest = m.group(2)
        if n in seen or n not in chap: continue
        seen.add(n)
        secs = re.findall(r"‘([^’]+)’", rest)
        chunks = [k for k in chap[n] if any(norm(s)[:30] and norm(s)[:30] in norm(k['s']) for s in secs)] if secs else []
        qs = pick(chunks, terms, 2) if chunks else []
        if not qs: qs = pick(chap[n], terms, 2)
        if not qs and chunks: qs = paras(chunks[0])[:1]
        sec = ", ".join(secs[:2]) if chunks else ""
        watch.append({"n": n, "sec": sec, "q": [trim(q) for q in qs]})
    for bk in reversed((v.get('lesson') or {}).get('book', [])):
        hit = next((x for x in watch if x['n'] == bk['ch']), None)
        if hit: watch.remove(hit); hit['q'] = [bk['line']] + [q for q in hit['q'] if bk['line'] not in q][:1]; watch.insert(0, hit)
        elif bk['ch'] in chap: watch.insert(0, {"n": bk['ch'], "sec": "", "q": [bk['line']]})
    v['watch'] = watch
json.dump(V, open(P + 'virtues.json', 'w'), ensure_ascii=False, separators=(',', ':'))
v = V[4]; print(v['en']); [print(w['n'], w['sec'], '|', w['q'][0][:160] if w['q'] else 'NONE') for w in v['watch']]
print(sum(1 for v in V for w in v['watch'] if not w['q']), 'empty of', sum(len(v['watch']) for v in V))
