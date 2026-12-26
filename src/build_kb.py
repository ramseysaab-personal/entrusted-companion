# Builds public/data/kb.json and refreshes public/data/virtues.json from the knowledge base snapshots
# in src/content/kb/ (exported from the "Forty Entrusted Virtues — Knowledge Base" and the
# "Guided Remembrance" workbooks). Run from the repo root:  python3 src/build_kb.py
import json, os, re
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
KB = os.path.join(HERE, "content/kb/"); OUT = os.path.join(ROOT, "public/data/")
T = json.load(open(KB + "knowledge_base_tabs.json"))
clean = lambda s: re.sub(r"[ \t]+", " ", str(s or "")).strip()
ids = lambda s: re.findall(r"[CQR]\d{2,3}", str(s or ""))

def rows(tab):
    h, *rs = T[tab]; return [dict(zip(h, r + [""] * (len(h) - len(r)))) for r in rs if any(c.strip() for c in r)]

# --- virtues (keep the expanded readings and the chapter passages already built) ---
V = {v["n"]: v for v in json.load(open(OUT + "virtues.json"))}
KEYS = ["n", "ar", "en", "fam", "def", "quran", "verses", "hadith", "life", "counterfeit", "opposite", "mstatus", "mloc", "bible", "stories", "classics", "franklin", "christian", "psych", "regulate", "ipsych", "chamber", "truths", "surface", "reframe", "responses", "practice", "question"]
virtues = []
for r in T["Virtues"][1:]:
    if not r or not r[0].strip().isdigit(): continue
    n = int(r[0]); v = {}
    for i, k in enumerate(KEYS): v[k] = n if k == "n" else clean(r[i]) if i < len(r) else ""
    v["chats"] = ids(r[28]) if len(r) > 28 else []; v["chats2"] = ids(r[29]) if len(r) > 29 else []; v["quotes"] = ids(r[30]) if len(r) > 30 else []
    virtues.append(v)
# Ramsey's edits made in the app's own files win over the sheet snapshot.
OV = json.load(open(os.path.join(os.path.dirname(__file__), "content", "virtue_overrides.json")))
for v in virtues:
    v.update(OV.get(str(v["n"]), {}))
# The lessons a reader studies (src/content/lessons.json, a copy of the "Lessons" tab) win over both.
plain = lambda t: re.sub(r"\{\{|\}\}|\[\[|\]\]|\*", "", t)
LS = {l["n"]: l for l in json.load(open(os.path.join(os.path.dirname(__file__), "content", "lessons.json")))}
for v in virtues:
    l = LS.get(v["n"])
    if not l: continue
    v.update({"ar": l["ar"], "en": l["en"], "fam": l["family"], "def": l["def"], "counterfeit": plain(l["counterfeit"]), "opposite": plain(l["opposite"]),
              "practice": plain(l["practice"]), "question": l["question"], "life": plain(l["life"][0])})
    v["lesson"] = {"god": l["god"] if isinstance(l["god"], list) else [l["god"]], "life": l["life"], "mine": l.get("mine"), "line": l.get("line", ""),
                   "wisdom": l["wisdom"], "book": l.get("book", []), "more": l.get("more", [])}   # "more": the rest of a definition that runs past its first paragraph
# "Go deeper" on a virtue page: one lesson a line, each with a link, in six parts.
#   Torah, Psalms and Gospel: read from the "Bible & Torah" cell of the Virtues tab (one passage a line, "Reference — lesson").
#   Classics, Christian voices, modern psychology, Islamic psychology: the "Go deeper" tab (one row a lesson; the sheet builds the link from the Wikipedia title).
#   The Seven Truths: the "Seven Truths" cell of the Virtues tab; these open inside the app.
# "Virtue connections": where a virtue is lived inside the app (a heading, a few paragraphs, one or two buttons).
REF = re.compile(r"^((?:Torah · )?(?:[123] )?[A-Z][A-Za-z]+(?: of [A-Z][a-z]+)? \d+(?::\d+(?:[–-]\d+)?)?(?:, \d+(?:[–-]\d+)?)*(?:; \d+:\d+(?:[–-]\d+)?)*(?: and (?:(?:[123] )?[A-Z][a-z]+ )?\d+:\d+(?:[–-]\d+)?)*)\s*(.*)$")
def bible_lessons(cell):
    """The 'Bible & Torah' cell of the Virtues tab, as [reference, lesson, link] rows. Lines that name no passage are left out."""
    out = []
    for ln in cell.split("\n"):
        parts = [ln] if " — " in ln else re.split(r"(?<=[.?!])\s+(?=(?:Torah · )?(?:[123] )?[A-Z][a-z]+ \d)", ln)
        for p in parts:
            p = re.sub(r"\s*\([^()]*\)\.?\s*$", "", p.strip())  # a closing aside in brackets is a note for the agent, not part of the lesson
            if not p: continue
            ref, sep, txt = p.partition(" — ")
            if not sep:
                m = REF.match(p.rstrip("."))
                if not m: continue
                ref, txt = m.group(1), m.group(2)
            ref = ref.strip().rstrip("."); txt = txt.strip()
            if not REF.match(ref): continue
            if txt:
                txt = txt[0].upper() + txt[1:]
                if txt[-1] not in ".?!”’)": txt += "."
            else: txt = "Read the passage."
            q = re.split(r"[,;]| and ", ref.replace("Torah · ", ""))[0].replace("–", "-").replace(" ", "+")
            out.append([ref, txt, "https://www.biblegateway.com/passage/?search=" + q + "&version=WEB"])
    return out
def truth_lessons(cell):
    out = []
    for ln in cell.split("\n"):
        m = re.match(r"^\s*(\d)\.\s*(.+?)\s*$", ln)
        if m:
            t = m.group(2); out.append(["Truth " + m.group(1), t if t[-1] in ".?!" else t + ".", "#truth-" + m.group(1)])
    return out
DEEP = ["Harvard Classics and Western thinkers", "Christian voices", "Modern psychology", "Islamic psychology"]
WIKI = lambda t: "https://en.wikipedia.org/wiki/Special:Search?go=Go&search=" + t.replace(" ", "+")
GD = rows("Go deeper") if "Go deeper" in T else []
assert all(r["Section"].strip() in DEEP for r in GD), "Go deeper: a Section is not one of " + ", ".join(DEEP)
VROW = {r["#"].strip(): r for r in rows("Virtues")}
for v in virtues:
    vr = VROW.get(str(v["n"]), {}); groups = []
    b = [[clean(a), clean(x), l, "Bible Gateway"] for a, x, l in bible_lessons(vr.get("Bible & Torah") or "")]
    if b: groups.append(["Torah, Psalms and Gospel", b])
    for k in DEEP:
        g = []
        for r in GD:
            if r["Virtue #"].strip() != str(v["n"]) or r["Section"].strip() != k: continue
            link = clean(r.get("Link")) or WIKI(clean(r["Wikipedia title"]))   # a blank Link falls back to the Wikipedia title
            g.append([clean(r["Who or what"]), clean(r["The lesson"]), link, "YouTube" if "youtu" in link else "Wikipedia" if "wikipedia.org" in link else "the web"])
        if g: groups.append([k, g])
    t = [[a, clean(x), l, "In the app"] for a, x, l in truth_lessons(vr.get("Seven Truths") or "")]
    if t: groups.append(["The Seven Truths", t])
    v["deep"] = groups
    c = next((r for r in (rows("Virtue connections") if "Virtue connections" in T else []) if r["Virtue #"].strip() == str(v["n"])), None)
    if c: v["connect"] = {"h": clean(c["Heading"]), "x": [clean(p) for p in c["Text (one paragraph per line)"].split("\n") if p.strip()], "label": clean(c["Button label"]), "to": clean(c["Button opens"]),
                          "label2": clean(c["Second link label"]), "to2": clean(c["Second link opens"])}
json.dump(virtues, open(OUT + "virtues.json", "w"), ensure_ascii=False, separators=(",", ":"))

# --- situation map ---
sit = []
for r in rows("Situation map"):
    if not r["Chat ID"].startswith("C"): continue
    num = lambda x: int(x) if str(x).strip().isdigit() else None
    sit.append({"id": r["Chat ID"], "w": clean(r["In the person’s words"]), "v": num(r["Primary virtue #"]), "v2": num(r["Supporting virtue #"]),
        "how": clean(r["How the response practices the virtue"]), "rem": clean(r["Remembrance or response"]), "anchor": clean(r["Qur’anic anchor"]),
        "r5": clean(r["5R movement"]), "pri": clean(r["Response priority"]), "reply": clean(r["Shareable chat reply"]), "next": clean(r["Optional follow-up"]),
        "rec": (ids(r["Related recording"]) or [""])[0], "area": clean(r["Area of life"]), "feel": clean(r["Feelings"]), "ch": clean(r["Book connection · Dec 5 beta"]), "label": clean(r["Everyday virtue label"])})

# --- famous quotes ---
quotes = []
for r in rows("Famous quotes"):
    if not r["Quote ID"].startswith("Q"): continue
    quotes.append({"id": r["Quote ID"], "q": clean(r["Quotation or excerpt"]), "by": clean(r["Speaker or author"]), "kind": clean(r["Kind of source"]), "work": clean(r["Work, location and edition"]),
        "url": clean(r["Source URL"]), "v": int(r["Virtue #"]) if r["Virtue #"].strip().isdigit() else None, "chat": clean(r["Example chat ID"]), "use": clean(r["When to use it"]), "more": str(r.get("Longer passage") or "").strip(),
        "learn": clean(r.get("Learn more link")), "about": clean(r.get("Learn more about")), "watch": clean(r.get("Watch or listen link"))})

# --- words of remembrance ---
h, *rs = T["Remembrance words"]
words = [{"w": clean(r[0]), "ar": clean(r[1]), "en": clean(r[2]), "type": clean(r[3]), "ref": clean(r[4]), "use": clean(r[5])} for r in rs if r and r[0].strip()]

# --- seven truths ---
truths = {}
for r in rows("Seven Truths"):
    tid = r["Truth ID"]; m = re.match(r"T0?(\d)", tid)
    if not m: continue
    n = int(m.group(1)); t = truths.setdefault(n, {"n": n, "truth": clean(r["Truth from the Declaration"]), "verse": clean(r["Declaration verse"]), "further": clean(r["Further Qur’anic reading"]),
        "ground": clean(r["How the passages ground the truth"]), "virtue": int(r["Core virtue #"]) if r["Core virtue #"].strip().isdigit() else None, "vname": clean(r["Core virtue"]),
        "vlist": re.findall(r"#(\d+)", r["Virtues in this situation"]), "rem": clean(r["Optional remembrance"]), "remen": clean(r["English sense"]),
        "quote": clean(r["Quote ID"]), "by": clean(r["Thinker or speaker"]), "q": clean(r["Quotation or excerpt"]), "qhelp": clean(r["How this voice can help"]),
        "bible": clean(r["Biblical parallel in the Declaration"]), "bnote": clean(r["Comparative reading"]), "intention": clean(r["Declaration intention"]), "cases": []})
    t["cases"].append({"id": clean(r["Chat ID"]), "w": clean(r["Listener’s words"]), "reply": clean(r["Companion reflection"]), "act": clean(r["One faithful action"])})
    for k in ("vlist",): t[k] = sorted(set(t[k] + re.findall(r"#(\d+)", r["Virtues in this situation"])), key=int)

# --- guided remembrance (recording plan + scripts) ---
plan = json.load(open(KB + "remembrance_plan.json")); scripts = json.load(open(KB + "remembrance_scripts.json"))
VN = {v["n"]: v["en"] for v in virtues}
recs = []
for r in plan:
    r = r + [""] * (14 - len(r))
    virtue, chapter, conn, body = r[6], r[7], r[8], r[9]
    if virtue.strip().isdigit():  # a few rows in the sheet are shifted one column: repair them
        virtue = VN.get(int(virtue), ""); body = conn; conn = ""; chapter = ""
    if "undefined" in chapter: chapter = ""
    passages = [clean(s[3]) for s in scripts if s and s[0] == r[0] and len(s) > 3 and s[3].strip()]
    recs.append({"id": r[0], "name": clean(r[1]), "sit": clean(r[2]), "when": clean(r[3]), "time": clean(r[4]), "dhikr": clean(r[5]), "virtue": clean(virtue),
        "ch": clean(chapter), "conn": clean(conn), "body": clean(body), "coll": clean(r[10]), "pri": clean(r[12]), "lines": passages})

# --- Qur'an study (114 surahs) and duʿāʾ / remembrance practices ---
study = []; duas = []
for r in rows("Qur’an Study"):
    sid = r["Study ID"]
    if not re.match(r"[SD]\d{3}", sid): continue
    nm = [x.strip() for x in str(r["Surah or practice"]).split("\n") if x.strip()]
    num = lambda x: int(x) if str(x).strip().isdigit() else None
    item = {"id": sid, "name": nm[0] if nm else "", "ar": nm[1] if len(nm) > 1 else "", "type": clean(r["Type"]), "surah": num(r["Surah # "] if "Surah # " in r else r["Surah #"]), "ayahs": num(r["Ayah count"]),
        "focus": clean(r["Focus verses"]), "read": clean(r["Read along"]), "readUrl": clean(r.get("Reading URL") or "") if sid[0] == "D" else "", "summary": clean(r["Key Topics & Summary"]), "lessons": clean(r["Key Lessons & Learnings"]),
        "thinkers": clean(r["Connection to Western Thinkers & Entrusted Living"]), "truth": clean(r["Seven Truths"]), "truthId": int(r["Truth ID"][1:]) if re.match(r"T\d+", r["Truth ID"] or "") else None,
        "virtue": num(r["Virtue #"]), "vname": clean(r["Study virtue"]).replace("\n", " · "), "practice": clean(r["Practice in context"]), "rem": clean(r["Optional remembrance"]),
        "rec": (ids(r["Recording ID"]) or [""])[0], "recName": clean(r.get("Guided remembrance") or r.get("Guided meditation")), "theme": clean(r["Entrusted Living • theme"]), "cites": clean(r["Book citations in this passage"]),
        "psych": clean(r["Psychology lens"]), "bible": clean(r["Bible • comparison"]), "shared": clean(r["Shared theme"]), "by": clean(r["Thinker or speaker"]), "q": clean(r["Quotation or excerpt"]),
        "quote": clean(r["Quote ID"]), "chat": clean(r["Chat ID"]), "r5": clean(r["5R movement"]), "yt": clean(r["YouTube video ID"]), "t": num(r["Start seconds"]) or 0, "listen": clean(r["Listen"]).replace("▶", "").strip()}
    (study if sid.startswith("S") else duas).append(item)

PSY = json.load(open(os.path.join(HERE, "content/psych_lens.json")))
for x in study + duas:
    if x["id"] in PSY: x["pdef"], x["pq"], x["pconn"] = PSY[x["id"]]
# --- verse index: what in the app connects to each verse ---
def refs_in(text):
    out = []
    for m in re.finditer(r"\b(\d{1,3}):(\d{1,3})(?:\s*[–-]\s*(\d{1,3}))?", str(text or "")):
        s_, a_, b_ = int(m.group(1)), int(m.group(2)), int(m.group(3) or m.group(2))
        if 1 <= s_ <= 114 and a_ >= 1 and b_ >= a_ and b_ - a_ <= 20: out += [f"{s_}:{i}" for i in range(a_, b_ + 1)]
    return out
vix = {}
def add(ref, k, v, cap=4):
    e = vix.setdefault(ref, {}); l = e.setdefault(k, [])
    if v not in l and len(l) < cap: l.append(v)
book = json.load(open(OUT + "book.json"))
for ch in book:
    m = re.match(r"Chapter (\d+):\s*(.*)", ch["c"])
    if not m: continue
    for ref in refs_in(ch["t"]): add(ref, "b", int(m.group(1)), 3)
for v in virtues:
    for ref in refs_in(v.get("quran", "") + " " + v.get("verses", "")): add(ref, "v", v["n"])
for x in sit:
    for ref in refs_in(x["anchor"]): add(ref, "s", x["id"], 3)
for t in truths.values():
    for ref in refs_in(t["verse"] + " " + t["further"]): add(ref, "t", t["n"])
for w in words:
    for ref in refs_in(w["ref"]): add(ref, "w", w["w"])
for r in recs:
    for ref in refs_in(r["dhikr"]): add(ref, "r", r["id"])
for x in study + duas:
    for ref in refs_in(x["focus"]): add(ref, "q", x["id"])

notes = json.load(open(os.path.join(HERE, "content/context_notes.json")))
for i, n in enumerate(notes):
    for r in n["refs"]:
        for ref in refs_in(r if "-" in r or "–" in r else r): add(ref, "c", i, 2)
fold_ = lambda s: re.sub(r"[^a-z ]", "", str(s or "").lower().replace("&", "and")).strip()
# --- the virtues each surah forms: the study virtue first, then virtues anchored in its verses ---
from collections import Counter
for x in study:
    c = Counter()
    for ref, e in vix.items():
        if int(ref.split(":")[0]) != x["surah"]: continue
        for n in e.get("v", []): c[n] += 2
        for sid in e.get("s", []):
            s_ = next((y for y in sit if y["id"] == sid), None)
            if s_ and s_["v"]: c[s_["v"]] += 1
    if x["virtue"]: c[x["virtue"]] += 100
    byname = {fold_(v["en"]): v["n"] for v in virtues}
    pn = byname.get(fold_(x["practice"]))
    if pn: c[pn] += 8                                   # "practice in context" names a virtue
    s_ = next((y for y in sit if y["id"] == x["chat"]), None)
    if s_: c[s_["v"]] += 6; c[s_["v2"]] += 3             # its real-life moment
    q_ = next((y for y in quotes if y["id"] == x["quote"]), None)
    if q_ and q_["v"]: c[q_["v"]] += 4                  # its quotation
    r_ = next((y for y in recs if y["id"] == x["rec"]), None)
    if r_ and fold_(r_["virtue"].split("•")[0]) in byname: c[byname[fold_(r_["virtue"].split("•")[0])]] += 3
    t_ = truths.get(x["truthId"])
    if t_ and t_["virtue"]: c[t_["virtue"]] += 2         # the truth's core virtue
    c.pop(None, None)
    x["virtues"] = [n for n, _ in c.most_common(5)]
# The guided remembrance scripts are being rewritten by the author. Until he says so, none of them is shipped:
# the app shows no entry, no link and no Companion suggestion for them. Set this to True to bring them back.
SHOW_RECORDINGS = False
if not SHOW_RECORDINGS:
    for _x in sit: _x["rec"] = ""
    for _x in study: _x["rec"] = ""; _x["recName"] = ""
    for _x in duas: _x["rec"] = ""
    for _x in vix.values() if isinstance(vix, dict) else []:
        if isinstance(_x, dict) and "r" in _x: _x["r"] = []
kb = {"situations": sit, "quotes": quotes, "words": words, "truths": [truths[k] for k in sorted(truths)], "recordings": [] if not SHOW_RECORDINGS else recs, "study": study, "duas": duas, "vindex": vix, "notes": notes}
# --- guard: nothing from Eastern, pagan or mythological traditions may reach the app (Ramsey, Dec 2026) ---
BANNED = re.compile(r"Bhagavad|\bGita\b|Hindu|Upanishad|Krishna|bhakti|\bkarma|dharma|\byoga|mantra|chakra|namaste|Buddh|\bZen\b|Thich|Dalai|mett[aā]\b|vipassan|nirvana|Kabat|[Mm]indfulness|\bTao\b|Taois|Lao Tzu|wu wei|Confuci|Analects|Naikan|Kintsugi|wabi|Shinto|kaizen|tai chi|Sikh|Gandhi|Tagore|Tibetan|Homer\b|Iliad|Odyss|Virgil|Aeneid|Sophocles|Antigone|Oedipus|Euripides|Aeschylus|Zeus|[Gg]oddess|mytholog|amor fati|body scan|loving-kindness|Eastern parallel|Ulysses|Comus|Hungry Ghosts|Tolle")
_blob = json.dumps(virtues, ensure_ascii=False) + json.dumps(kb, ensure_ascii=False)
_hits = sorted(set(m.group(0) for m in BANNED.finditer(_blob)))
if _hits: raise SystemExit("Stopped: these references are not allowed in the app: " + ", ".join(_hits))
json.dump(kb, open(OUT + "kb.json", "w"), ensure_ascii=False, separators=(",", ":"))
print(f"{len(study)} surah studies, {len(duas)} duas, {len(vix)} indexed verses, {len(virtues)} virtues, {len(sit)} situations, {len(quotes)} quotes, {len(words)} words, {len(truths)} truths, {len(recs)} recordings ({sum(len(r['lines']) for r in recs)} passages), kb.json {os.path.getsize(OUT + 'kb.json'):,} bytes")
