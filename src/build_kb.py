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
    n = int(r[0]); v = dict(V.get(n, {}))
    for i, k in enumerate(KEYS): v[k] = n if k == "n" else clean(r[i]) if i < len(r) else ""
    v["chats"] = ids(r[28]) if len(r) > 28 else []; v["chats2"] = ids(r[29]) if len(r) > 29 else []; v["quotes"] = ids(r[30]) if len(r) > 30 else []
    virtues.append(v)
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
        "url": clean(r["Source URL"]), "v": int(r["Virtue #"]) if r["Virtue #"].strip().isdigit() else None, "chat": clean(r["Example chat ID"]), "use": clean(r["When to use it"])})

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

kb = {"situations": sit, "quotes": quotes, "words": words, "truths": [truths[k] for k in sorted(truths)], "recordings": recs}
json.dump(kb, open(OUT + "kb.json", "w"), ensure_ascii=False, separators=(",", ":"))
print(f"{len(virtues)} virtues, {len(sit)} situations, {len(quotes)} quotes, {len(words)} words, {len(truths)} truths, {len(recs)} recordings ({sum(len(r['lines']) for r in recs)} passages), kb.json {os.path.getsize(OUT + 'kb.json'):,} bytes")
