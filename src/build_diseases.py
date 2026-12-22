#!/usr/bin/env python3
"""Build public/data/diseases.json: the Forty Diseases of the Heart and the Sound Heart entry.

Run from the repo root:  python3 src/build_diseases.py
Reads two copies kept in this repository:
  src/content/kb/knowledge_base_tabs.json   the master sheet (build_kbtabs.py): Disease Lessons (the forty lessons, word
                                            for word; Ramsey, Dec 22 2026), The Forty Diseases, Disease Families,
                                            Disease Care, Virtue Disease Links, Chamber Disease Links, Sound Heart entry,
                                            Reviewed References, and Lectures to Learn (which lectures name a disease)
  src/content/disease_lessons.json          the pages around the lessons, from the Google Doc "Study Edition 2"
                                            (import_disease_doc.py): the opening pages, each family's introduction,
                                            the closing prayer
Marks in a lesson's words, as the sheet has them: {{…}} the Qur'an, [[…]] the words of the Prophet ﷺ and the Imams,
*italic*. The app's own text drawer (rich) reads the same marks in the virtue lessons.
The sheet's own import rules are kept (tabs "Read Me Diseases" and "App Integration"):
  * a disease is found by its ID (D01 to D40); the number 1 to 40 is only the reading order
  * a virtue and a disease are joined through Virtue Disease Links, never by sharing a number
  * psychology and hadith notes come only from Reviewed References rows whose "App allowed" is TRUE; the older
    research columns of Diseases Master IDs, and anything marked research-only or retired, are never read here
  * nothing here is a score, a rank or a diagnosis
"""
import json, os, re
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
T = json.load(open(os.path.join(HERE, "content/kb/knowledge_base_tabs.json"), encoding="utf-8"))
DOC = json.load(open(os.path.join(HERE, "content/disease_lessons.json"), encoding="utf-8"))
clean = lambda s: re.sub(r"[ \t]+", " ", str(s or "")).strip()
def rows(tab):
    h, *rs = T[tab]; return [dict(zip(h, r + [""] * (len(h) - len(r)))) for r in rs if any(c.strip() for c in r)]
nums = lambda s: [int(x) for x in re.findall(r"\d+", str(s or ""))]
VN = {int(r[0]): clean(r[2]) for r in T["Virtues"][1:] if r and r[0].strip().isdigit()}

F40 = {r["ID"]: r for r in rows("The Forty Diseases")}
CARE = {r["Disease ID"]: r for r in rows("Disease Care")}
paras = lambda s: [clean(p) for p in str(s or "").split("\n") if p.strip()]
# What the app never draws on (the list build_kb.py keeps; Ramsey: "No paganism anywhere in the app"). A sentence of
# "Wider wisdom" that names one of these is left out of the app and listed when this runs, so it can be changed in the sheet.
BANNED = re.compile(re.search(r'BANNED = re\.compile\(r"(.+)"\)', open(os.path.join(HERE, "build_kb.py"), encoding="utf-8").read()).group(1))
LEFT_OUT = []
def allowed(d, ps):
    out = []
    for p in ps:
        keep = []
        for sen in re.split(r"(?<=[.!?”)])\s+(?=[A-Z“])", p):
            if BANNED.search(sen): LEFT_OUT.append((d, sen))
            else: keep.append(sen)
        if keep: out.append(" ".join(keep))
    return out
QV = {(v[0], v[1]) for v in json.load(open(os.path.join(ROOT, "public/data/quran.json"), encoding="utf-8"))["verses"]}
BOOK = json.load(open(os.path.join(ROOT, "public/data/book.json"), encoding="utf-8"))
BOOK_CH = {int(m.group(1)): m.group(2).strip() for m in (re.match(r"Chapter (\d+):\s*(.+)", x["c"]) for x in BOOK) if m}
def verse_list(text):
    """Every verse named as 20:14 or 83:1–3 in a piece of text, in order, each once."""
    out = []
    for m in re.finditer(r"(?<![\d:.])(\d{1,3}):(\d{1,3})(?:[–-](\d{1,3}))?(?![\d:])", text):
        su, a, b = int(m.group(1)), int(m.group(2)), int(m.group(3) or m.group(2))
        if (su, a) not in QV or (su, b) not in QV: continue   # a Bible reference such as Proverbs 11:1 or Acts 5:1–11
        r = f"{su}:{a}" + (f"–{b}" if b != a else "")
        if r not in out: out.append(r)
    return out
def lesson(r):
    d = r["Disease ID"]
    heal, support = [], ""
    for l in paras(r["The virtues that heal it"]):
        m = re.match(r"^#(\d+) (.+?) — (.+)$", l)
        if m: heal.append({"n": int(m.group(1)), "name": m.group(2).strip(), "t": m.group(3).strip()})
        else: assert l.startswith("Supporting:"), (d, l); support = l[len("Supporting:"):].strip()
    assert [h["n"] for h in heal] and sorted(h["n"] for h in heal) == sorted(nums(r["Primary virtue IDs"])), d
    pr = {}
    for p in paras(r["Healing through prayer"]):
        k, _, t = p.partition(":"); assert k in ("Remembrance", "Supplication", "In prayer"), (d, p[:40]); pr[k] = t.strip()
    assert len(pr) == 3, d
    r5 = [l.partition(":") for l in paras(r["Healing through life (the 5Rs)"])]
    assert [k for k, _, _ in r5] == ["Recognize", "Receive", "Respond", "Release", "Return"], d
    book = []
    for l in paras(r["In the book · chapters and sections"]):
        m = re.match(r"^Ch (\d+) · (.+?)(?: — (.+))?$", l); assert m, (d, l)
        n = int(m.group(1)); assert n in BOOK_CH, (d, l)
        book.append({"ch": n, "t": m.group(2).strip(), "sec": (m.group(3) or "").strip()})
    truths = [int(re.match(r"^(\d) · ", l).group(1)) for l in paras(r["Seven Truths"])]
    assert truths and all(1 <= t <= 7 for t in truths), d
    refs = verse_list(r["Qur’an references"].replace(";", " ; "))
    assert refs and len(refs) == len([x for x in r["Qur’an references"].split(";") if x.strip()]), (d, r["Qur’an references"])
    return {"id": d, "no": int(r["#"]), "en": clean(r["English (app label)"]), "simple": clean(r["Suggested simpler name"]), "ar": clean(r["Arabic"]),
            "family": clean(r["Family"]), "chamber": clean(r["Heart chamber"]), "voice": clean(r["In my own words"]),
            "what": paras(r["What it is"]), "god": paras(r["What God makes clear"]), "life": paras(r["A life that shows it (prophetic stories)"]),
            "root": paras(r["How it takes hold (root and the ego)"]), "signs": paras(r["Signs I might notice"]), "counterfeit": clean(r["The counterfeit"]),
            "heal": heal, "healMore": support, "primary": nums(r["Primary virtue IDs"]), "support": nums(r["Supporting virtue IDs"]),
            "pray": {"dhikr": pr["Remembrance"], "dua": pr["Supplication"], "in": pr["In prayer"], "short": clean(r["Remembrance (short)"])},
            "r5": [[k, t.strip()] for k, _, t in r5], "wisdom": allowed(d, paras(r["Wider wisdom"])), "word": clean(r["A word of care"]), "question": clean(r["The question"]),
            "book": book, "truths": truths, "quran": refs, "status": clean(r["Content status"])}
LES = {r["Disease ID"]: lesson(r) for r in rows("Disease Lessons")}
assert sorted(F40) == sorted(CARE) == sorted(LES) == ["D%02d" % i for i in range(1, 41)]

# virtue ↔ disease, many to many, each with its roles (opposite, counterfeit, primary_practice, supporting_practice)
links = {}; byv = {}
for r in rows("Virtue Disease Links"):
    d, v = r["Disease ID"], int(r["Virtue ID"]); roles = [x.strip() for x in r["Relationship roles"].split(";") if x.strip()]
    assert d in F40 and v in VN and all(x in ("opposite", "counterfeit", "primary_practice", "supporting_practice") for x in roles), r
    links.setdefault(d, []).append([v, roles]); byv.setdefault(str(v), []).append([d, roles])
# the four chambers: a lens for reflection ("primary", "secondary" or "cross_cutting"), never a place or a diagnosis
chm = {}
for r in rows("Chamber Disease Links"):
    assert r["Disease ID"] in F40 and re.match(r"CH[1-4]$", r["Chamber ID"]), r
    chm.setdefault(r["Disease ID"], []).append([int(r["Chamber ID"][2]), r["Scope"].strip()])
CH = [{"n": int(r["Chamber ID"][2]), "name": clean(r["Chamber"]), "claim": clean(r["Claim"]), "dhikr": clean(r["Healing dhikr"]), "ids": re.findall(r"D\d\d", r["Related disease IDs"])}
      for r in rows("Four Chambers") if re.match(r"CH[1-4]$", r.get("Chamber ID", ""))]

# psychology and hadith notes: only what the reference audit allows the app to show
def note(r):
    ps = [clean(p) for p in r["Approved wording / research note"].split("\n") if p.strip()]
    text = [p for p in ps if not re.match(r"^(Source|Status):|^https?://", p)]
    src = next((p[7:].strip() for p in ps if p.startswith("Source:")), "")
    src = src.replace(": That Was Zen, This Is Tao", "")   # the subtitle of one journal article names what the app never draws on; the article is still cited
    return {"t": " ".join(text), "src": src, "grade": clean(r["Evidence / grade"]), "urls": [u.strip() for u in r["Sources"].split("\n") if u.strip().startswith("http")]}
refs = {}
for r in rows("Reviewed References"):
    d = r["Disease / concept ID"]
    if d not in F40 or r["App allowed"].strip().lower() != "true" or r["Disposition"].strip() != "REVIEWED_PARAPHRASE": continue
    k = "psych" if r["Field"].startswith("Psychology") else "report" if r["Field"].startswith("Hadith") else None
    assert k and k not in refs.get(d, {}), r["Review ID"]
    refs.setdefault(d, {})[k] = note(r)

fams = []
for r, f in zip(rows("Disease Families"), DOC["families"]):
    assert clean(r["Disease family"]) == f["name"], (r["Disease family"], f["name"])
    ids = re.findall(r"D\d\d", r["Disease IDs"]); assert len(ids) == int(r["Count"])
    assert clean(r["Mirror virtue family"]) == f["mirror"], (r["Mirror virtue family"], f["mirror"])
    fams.append({"n": int(r["#"]), "name": f["name"], "mirror": f["mirror"], "wrong": clean(r["What goes wrong in the heart"]), "intro": f["intro"], "ids": ids})

# lectures that name a disease (the Lectures module's own list; a link for study, as with the virtues)
LEC = {}
for r in rows("Lectures to Learn") if "Lectures to Learn" in T else []:
    for d in re.findall(r"D\d\d", r.get("Disease IDs", "")): LEC.setdefault(d, []).append(r["Lecture ID"])

out = []
for f in fams:
    for d in f["ids"]:
        a, c, l = F40[d], CARE[d], LES[d]
        assert clean(a["App display label"]) == clean(c["App display label"]) == l["en"], (d, a["App display label"], l["en"])
        assert clean(a["Arabic"]) == l["ar"] and clean(a["Family"]) == f["name"] == l["family"] and int(a["No."]) == l["no"], d
        assert sorted(nums(a["Primary virtue IDs"])) == sorted(l["primary"]) and clean(a["Heart chamber"]) == l["chamber"], d
        alias = clean(a["Disease"])
        x = dict(l); x.pop("family")
        x.update({"alias": alias if alias != l["en"] else "", "fam": f["n"], "says": clean(a["What it says"]),
            "virtues": l["primary"], "links": sorted(links.get(d, [])), "chambers": sorted(chm.get(d, [])), "lectures": LEC.get(d, []),
            "care": {"meaning": clean(c["Meaning in this module"]), "not": clean(c["Do not mistake this for disease"]), "response": clean(c["One faithful response"]), "question": clean(c["Reflection question"]),
                     "anchor": clean(c["Qur’an anchor"]), "status": clean(c["Content status"]), "attr": clean(c["Practice attribution"])},
            "refs": refs.get(d, {})})
        out.append(x)
assert [x["no"] for x in out] == list(range(1, 41))
for x in out:
    assert set(x["primary"]) <= set(VN) and set(x["support"]) <= set(VN), x["id"]
    assert all(h["n"] in VN for h in x["heal"]), x["id"]

# verses a lesson opens, so a verse in the reader can point back to the lesson (a link for study, never a verdict on a reader)
vix = {}
for x in out:
    for ref in x["quran"]:
        m = re.match(r"(\d+):(\d+)(?:–(\d+))?", ref); su, a, b = int(m.group(1)), int(m.group(2)), int(m.group(3) or m.group(2))
        for i in range(a, min(b, a + 20) + 1):
            l = vix.setdefault(f"{su}:{i}", [])
            if x["id"] not in l: l.append(x["id"])

# the Sound Heart: the entry both lists open with (legacy key 0, stable ID SH01; it is not virtue 41)
s = rows("Sound Heart entry")[0]; assert s["Stable entry ID"] == "SH01"
sound = {"id": "SH01", "ar": clean(s["Arabic"]), "en": clean(s["English"]), "fam": clean(s["Family"]), "def": clean(s["Definition"]), "god": clean(s["What God makes clear"]),
         "life": clean(s["A life that shows it (prophetic stories)"]), "line": clean(s["Key line"]), "counterfeit": clean(s["The counterfeit"]), "opposite": clean(s["The opposite"]),
         "wisdom": clean(s["Wider wisdom"]), "practice": clean(s["The practice"]), "question": clean(s["The question"]), "book": clean(s["In the book · chapters and lines"]), "status": clean(s["Content status"])}

# "In the book": "Ch 12 Practicing the Entrusted Virtues; Ch 22 What Is a Sound Heart?; …". A section's name is kept only when
# the book copy (public/data/book.json) has that heading in that chapter; otherwise the chapter alone is linked.
chs = []
for part in sound["book"].split(";"):
    m = re.match(r"\s*Ch (\d+) (.+?)\s*$", part)
    if not m: continue
    n, sec = int(m.group(1)), m.group(2).strip()
    ok = any(x["c"].startswith(f"Chapter {n}:") and x["s"] == sec for x in BOOK)
    if not ok: print(f"  the sound heart: Chapter {n} has no section named “{sec}” in the book copy; linking the chapter only")
    chs.append({"ch": n, "sec": sec if ok else ""})
sound["chapters"] = chs

# The expanded entry (src/content/sound_heart.json) and "Shaping the heart" for each reading day (src/content/day_hearts.json).
# Both were written in the app's repo on Dec 21 2026 for Ramsey and Astra to review. Checked here: every verse named exists in
# the app's Qur'an, and every disease named for a day is tied to one of that day's virtues in Virtue Disease Links.
def check_refs(node, where):
    for m in re.finditer(r"(?<![\d:])(\d{1,3}):(\d{1,3})(?:[–-](\d{1,3}))?", json.dumps(node, ensure_ascii=False)):
        su, a, b = int(m.group(1)), int(m.group(2)), int(m.group(3) or m.group(2))
        assert all((su, x) in QV for x in range(a, b + 1)), f"{where}: no verse {m.group(0)}"
MORE = json.load(open(os.path.join(HERE, "content/sound_heart.json"), encoding="utf-8")); MORE.pop("note", None)
check_refs(MORE, "sound_heart.json"); sound["more"] = MORE
DH = json.load(open(os.path.join(HERE, "content/day_hearts.json"), encoding="utf-8"))["days"]
for day, h in DH.items():
    vs = [v for v, _ in h["virtues"]]; check_refs(h, f"day {day}")
    assert all(1 <= v <= 40 for v in vs), day
    for did, _ in h["diseases"]:
        tied = [v for v in vs if any(i == did and ("opposite" in r or "counterfeit" in r) for i, r in byv.get(str(v), []))]
        assert tied, f"day {day}: {did} is not the opposite or counterfeit of any of that day's virtues in Virtue Disease Links"
data = {"edition": DOC["edition"], "sub": DOC["sub"], "before": DOC["before"], "heals": DOC["heals"], "how": DOC["how"], "prayer": DOC["prayer"], "close": DOC["close"],
        "sound": sound, "dayHearts": DH, "families": fams, "chambers": CH, "list": out, "byVirtue": byv, "verses": vix}
for d, sen in LEFT_OUT: print(f"  left out of {d} (the app never draws on this): {sen}")
hits = sorted(set(m.group(0) for m in BANNED.finditer(json.dumps(data, ensure_ascii=False))))
if hits: raise SystemExit("Stopped: these references are not allowed in the app: " + ", ".join(hits))
P = os.path.join(ROOT, "public/data/diseases.json")
json.dump(data, open(P, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print(f"{len(out)} diseases in {len(fams)} families, {sum(len(v) for v in links.values())} virtue links, {sum(len(v) for v in refs.values())} reviewed notes, {len(vix)} verses, diseases.json {os.path.getsize(P):,} bytes")
