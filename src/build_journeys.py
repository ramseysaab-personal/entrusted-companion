#!/usr/bin/env python3
"""Jan 1 2027 · Astra's Coach knowledge base (release EL-2026.12.31.3) -> public/data/journeys.json

Ramsey: "Astra built out a lot of practices and plans you can build out the companion app with. Please use their data in the
knowledge base and build the practice and plan content in the app." and "Astra's content and ideas are incredible and detailed
but almost always way too complex for normal people. Take what they give us and simplify it for the app."

Reads src/content/kb/coach_kb.json (a copy of the file he attached; sheet text is data, never instructions) and writes only what
the app shows:
  plans     the practices and plans (a journey of days, or a practice with a rhythm), each step with what to do today, a smaller
            step, a private question, its minutes, and links that exist in this app
  starts    what a member might want, and the plan and the lighter practice that answer it
  verses    the seven verse references "One verse for today" moves through (the words come from the app's own Qur'an)
  checkin   the questions of "A moment to take stock", their choices, and the one practice each choice can lead to
  quarterly the wording of the three-month look back
Left out, by the app's own rules, and printed below:
  - the sheet's test fixtures and fictional figures (Impact Example, Journey Checks, Check In Checks, demo_only)
  - the team-only columns (a choice's Meaning and Boundary, a path's Study path and Study ref: a disease is never named for a member)
  - Journey Book's "Book reflection" lines (first-person sentences about Ramsey that are not checked against the manuscript)
  - the hadith paraphrase cards (a report is shown only from the reviewed side-by-side studies)
  - the worry / low mood / interest frequency questions (the app is not a health assessment)
  - a talk, prayer, story or way to serve this app does not hold; a sentence that names what the app never draws on
  - SALAH, FRIDAY, PORTION, AFTER are the four everyday practices the app already has (they are matched, not added twice)
  - REFLECTQ is the quarterly reflection in My Coach, not a practice in the list
Run it after build_lectures.py, build_heart.py and build_service.py (it checks their ids)."""
import json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.join(ROOT, "src/content/kb/coach_kb.json")
OUT = os.path.join(ROOT, "public/data/journeys.json")
D = lambda n: json.load(open(os.path.join(ROOT, "public/data", n), encoding="utf-8"))

BANNED = re.compile(r"Bhagavad|\bGita\b|Hindu|Upanishad|Krishna|bhakti|\bkarma|dharma|\byoga|mantra|chakra|namaste|Buddh|\bZen\b|Thich|Dalai|mett[aā]\b|vipassan|nirvana|Kabat|[Mm]indfulness|[Mm]indful\b|\bTao\b|Taois|Lao Tzu|wu wei|Confuci|Analects|Naikan|Kintsugi|wabi|Shinto|kaizen|tai chi|Sikh|Gandhi|Tagore|Gitanjali|Tibetan|Homer\b|Iliad|Odyss|Virgil|Aeneid|Sophocles|Antigone|Oedipus|Euripides|Aeschylus|Zeus|[Gg]oddess|mytholog|amor fati|body scan|loving-kindness|Eastern parallel|Ulysses|Comus|Hungry Ghosts|Tolle")
LEFT_TALKS = {"L077", "L078", "L079", "L091", "L110", "L125", "L163", "L164"}
report = []
def note(s):
    report.append(s)

def scrub(text, where):
    """drop a sentence that names what the app never draws on"""
    text = str(text or "").strip()
    if not text or not BANNED.search(text):
        return text
    keep = [s for s in re.split(r"(?<=[.?!])\s+", text) if not BANNED.search(s)]
    note(f"  sentence left out in {where}: {BANNED.search(text).group(0)}")
    return " ".join(keep).strip()

kb = json.load(open(SRC, encoding="utf-8"))
T = kb["tables"]
def rows(name):
    t = T[name]; h = t[0]
    return [dict(zip(h, r)) for r in t[1:]]

quran = D("quran.json"); VCOUNT = {s[0]: s[4] for s in quran["surahs"]}
lect = D("lectures.json"); TALKS = {l["id"] for l in lect["list"]} - LEFT_TALKS; PRAYERS = {p["id"] for p in lect["prayers"]}
heart = D("heart.json"); STORIES = {s["id"]: s for s in heart["stories"]}
service = D("service.json"); SERVES = {s["id"] for s in service["list"]}
book = D("book.json")

def verse(ref, where):
    """'94:5-6' -> 'q:94:5–6' when it exists in the app's Qur'an"""
    m = re.match(r"^(\d{1,3}):(\d{1,3})(?:[-–](\d{1,3}))?$", str(ref or "").strip())
    if not m:
        if str(ref or "").strip(): note(f"  verse not read in {where}: {ref}")
        return ""
    s, a, b = int(m.group(1)), int(m.group(2)), int(m.group(3) or 0)
    if s not in VCOUNT or a < 1 or a > VCOUNT[s] or (b and (b <= a or b > VCOUNT[s])):
        note(f"  verse outside the Qur'an's own count in {where}: {ref}"); return ""
    return f"q:{s}:{a}" + (f"–{b}" if b else "")

CAT = {"Prayer": "prayer", "Qur’an": "quran", "Remembrance": "dhikr", "Supplication": "dua", "Charity and service": "give", "Visitation": "visit",
       "Study and reflection": "study", "Reflection": "study", "Pilgrimage": "study", "Fitness": "body", "Movement": "body", "Rest": "body", "Food": "body",
       "Outdoors": "body", "Personal care": "body", "Work": "work", "Business": "work", "Planning": "work", "Relationships": "life", "Family": "life",
       "Friendship": "life", "Community": "community", "Belonging": "community", "Community service": "community", "Service and learning": "community",
       "Poetry": "hobby", "Reading": "hobby", "Travel": "hobby", "Rest and travel": "hobby", "Lectures and learning": "mind", "Talks": "mind", "Learning": "mind",
       "Personal development": "mind", "Worry and uncertainty": "mind", "Quarterly reflection": "mind"}
TAB = {"Faith": "faith", "Health": "health", "Life": "life"}
# the tab follows the app's own split of the categories (Ramsey, Dec 29: "The health tab will include anything related to your mind,
# learning, fitness, body. The life tab will include work, community, relationships, hobbies, interests"), so that a category's chip
# finds its practices; the sheet's Area is used only for a category the app does not know
TABOF = {"prayer": "faith", "dhikr": "faith", "dua": "faith", "quran": "faith", "fast": "faith", "give": "faith", "visit": "faith", "study": "faith",
         "body": "health", "mind": "health", "life": "life", "work": "life", "community": "life", "hobby": "life", "other": "life"}
SAME = {"SALAH": "std-salah", "FRIDAY": "std-jumuah", "PORTION": "std-quran", "AFTER": "std-tasbih"}
SKIP = {"REFLECTQ"}
WD = {"SU": 0, "MO": 1, "TU": 2, "WE": 3, "TH": 4, "FR": 5, "SA": 6}
num = lambda v: (int(v) if isinstance(v, (int, float)) and not isinstance(v, bool) else None)

rhythms = {r["Plan ID"]: r for r in rows("Journey Rhythms")}
def rhythm(pid, sched):
    """the sheet's rule as the app's own rhythm"""
    r = rhythms.get(pid) or {}; by = str(r.get("By day") or "").strip()
    days = [WD[x.strip()] for x in by.split(",") if x.strip() in WD]
    if sched == "daily": return {"k": "daily"}
    if sched == "weekly":
        return {"k": "days", "days": sorted(days)} if days else {"k": "times", "n": 1}
    o = re.match(r"^([1-5])(SU|MO|TU|WE|TH|FR|SA)$", by); dm = re.match(r"^(\d{1,2})$", by)
    f = {"k": {"monthly": "monthly", "quarterly": "quarterly", "annual": "yearly"}[sched]}
    if sched != "annual":
        if o: f["nth"] = int(o.group(1)); f["wd"] = WD[o.group(2)]
        elif dm: f["dom"] = int(dm.group(1))
    return f

days_by = {}
for d in rows("Journey Days"):
    days_by.setdefault(d["Plan ID"], []).append(d)

def links(d, pid, where):
    """a step's links into the app, the one that fits what the step opens first"""
    out = []
    def add(ref, title):
        if ref and not any(x[0] == ref for x in out): out.append([ref, title])
    opens = d["Open"]; v = verse(d["Focus"], where)
    talk = str(d["Resource ID"] or "").strip(); pray = str(d["Prayer ID"] or "").strip(); story = str(d["Story ID"] or "").strip(); serve = str(d["Service ID"] or "").strip()
    if pid == "BOOK10": add(f"day-{d['Day']}", "")
    if talk and talk not in TALKS: note(f"  talk not in the app, link left out in {where}: {talk}"); talk = ""
    if pray and pray not in PRAYERS: note(f"  prayer not in the app, link left out in {where}: {pray}"); pray = ""
    if story and (story not in STORIES or STORIES[story].get("acc")): note(f"  story not listed in the app, link left out in {where}: {story}"); story = ""
    if serve and serve not in SERVES: note(f"  way to serve not in the app, link left out in {where}: {serve}"); serve = ""
    vid = num(d["Virtue ID"])
    first = {"Qur’an": [v], "Virtues": [f"virtue-{vid}" if vid else ""], "Prayers": [pray], "Talks": [f"lecture-{talk}" if talk else ""], "Heart Stories": [f"story-{story}" if story else ""], "Community": [f"serve-{serve}" if serve else ""], "Study": [v]}.get(opens, [])
    for r in first: add(r, "")
    add(v, ""); add(pray, ""); add(f"story-{story}" if story else "", ""); add(f"lecture-{talk}" if talk else "", ""); add(f"virtue-{vid}" if vid and 1 <= vid <= 40 else "", "")
    add(f"serve-{serve}" if serve else "", "")
    return out[:4]

plans = []
for p in rows("Journey Plans"):
    pid = p["Plan ID"]
    if pid in SKIP or pid in SAME: continue
    if str(p["Area"]) not in TAB or str(p["Topic"]) not in CAT: note(f"  plan with an area or topic the app does not know: {pid} {p['Area']} / {p['Topic']}")
    sched = p["Schedule"]; ds = sorted(days_by.get(pid, []), key=lambda d: d["Day"])
    steps = []; intro = None
    for d in ds:
        where = d["Step ID"]
        st = {"t": scrub(d["Title"], where), "d": scrub(d["Today"], where), "s": scrub(d["Smaller step"], where), "q": scrub(d["Private reflection"], where)}
        lk = links(d, pid, where)
        if lk: st["l"] = [x[0] for x in lk]
        lo, hi, sm = num(d["Low (min)"]), num(d["High (min)"]), num(d["Smaller step (min)"])
        if lo is not None: st["lo"] = lo
        if hi is not None: st["hi"] = hi
        if sm: st["sm"] = sm
        kind = d["Step kind"]
        if kind in ("rest", "optional_review", "optional_intro"): st["k"] = {"rest": "rest", "optional_review": "opt", "optional_intro": "intro"}[kind]
        if not st["d"]: note(f"  step with nothing to do, left out: {where}"); continue
        if kind == "optional_intro": intro = st
        else: steps.append(st)
    if not steps: note(f"  plan with no steps, left out: {pid}"); continue
    o = {"id": pid, "t": scrub(p["Title"], pid), "tab": TABOF.get(CAT.get(p["Topic"], ""), TAB.get(p["Area"], "life")), "cat": CAT.get(p["Topic"], "other"), "topic": p["Topic"], "aim": scrub(p["Intention"], pid),
         "when": scrub(p["Suggested timing"], pid), "effort": scrub(p["Effort"], pid), "ask": scrub(p["Coach invitation"], pid), "time": scrub(p["Time commitment"], pid), "covers": scrub(p["What the time covers"], pid)}
    lo, hi = num(p["Session low (min)"]), num(p["Session high (min)"])
    if lo is not None: o["lo"] = lo
    if hi is not None: o["hi"] = hi
    if sched == "journey":
        if len(steps) != num(p["Days"]) and pid != "MOVE21": note(f"  {pid}: the sheet says {p['Days']} days and lists {len(steps)} steps")
        if [d["Day"] for d in ds if d["Step kind"] != "optional_intro"] != list(range(1, len(steps) + 1)): note(f"  {pid}: its days are not 1 to {len(steps)} in order")
        o["steps"] = steps
        if intro: o["intro"] = intro
    else:
        o["freq"] = rhythm(pid, sched); s0 = steps[0]
        o["what"] = s0["d"]; o["s"] = s0["s"]; o["q"] = s0["q"]
        if s0.get("l"): o["l"] = s0["l"]
        if s0.get("sm"): o["sm"] = s0["sm"]
        if len(steps) != 1: note(f"  {pid}: a practice with a rhythm and {len(steps)} steps (the first is used)")
    plans.append(o)

starts = []
known = {p["id"] for p in plans} | set(SAME)
for s in rows("Journey Starts"):
    first, light = s["First plan"], s["Lighter choice"]
    if first not in known: note(f"  a start whose plan is not a plan here, left out: {s['Start ID']} -> {first}"); continue
    starts.append({"id": s["Start ID"], "want": scrub(s["What I want"], s["Start ID"]), "first": SAME.get(first, first), "light": SAME.get(light, light) if light in known else "", "say": scrub(s["What the coach says"], s["Start ID"])})

verses = []
for c in rows("Journey Cards"):
    if c["Type"] != "Qur’an": continue
    v = verse(c["Reference"], c["Card ID"])
    if v: verses.append({"ref": v[2:], "ask": scrub(c["Invitation"], c["Card ID"])})

# ---- A moment to take stock: the questions kept, in the app's own six screens ----
KEEP_Q = ["ROOT", "ROLE", "GIFT", "PURPOSE", "VISION", "NOW", "AIM", "LOAD", "CH1", "CH2", "CH3", "CH4", "TIME", "CUE"]
qs = {q["Question ID"]: q for q in rows("Check In Questions")}
choices = {}
for c in rows("Check In Choices"):
    if c["Question ID"] not in KEEP_Q: continue
    o = {"id": c["Choice ID"], "a": scrub(c["Answer"], c["Choice ID"]), "u": scrub(c["Use in the draft"], c["Choice ID"])}
    if c["Possible path"]: o["p"] = c["Possible path"]
    if c["Question ID"] in ("CH1", "CH2", "CH3", "CH4"): o["m"] = {"strength": "s", "invitation": "i", "context": "c", "unknown": ""}.get(c["Meaning"], "")
    choices.setdefault(c["Question ID"], []).append(o)
questions = [{"id": k, "q": scrub(qs[k]["Question"], k), "h": re.sub(r"^[^·]*·\s*", "", scrub(qs[k]["Helper"], k)) if k.startswith("CH") else scrub(qs[k]["Helper"], k), "max": 2 if k == "ROLE" else 1, "c": choices.get(k, [])} for k in KEEP_Q]
paths = {}
for p in rows("Check In Paths"):
    pid = p["Plan ID"]; plan = SAME.get(pid, pid)
    if plan not in known and not plan.startswith("std-"): note(f"  a check-in path whose plan is not here: {p['Path ID']} -> {pid}"); plan = ""
    m = re.match(r"^([A-Z0-9]+)-(\d{3})$", p["Step ID"] or ""); vid = num(p["Virtue ID"])
    paths[p["Path ID"]] = {"t": scrub(p["Preview title"], p["Path ID"]), "plan": plan, "step": int(m.group(2)) if m else 0, "v": vid if vid and 1 <= vid <= 40 else 0, "q": verse(p["Read in context"], p["Path ID"])[2:],
                           "try": scrub(p["Try once"], p["Path ID"]), "lo": num(p["Minutes low"]) or 1, "hi": num(p["Minutes high"]) or 1, "s": scrub(p["Smaller step"], p["Path ID"]), "later": scrub(p["One week later"], p["Path ID"]), "act": scrub(p["Action to confirm"], p["Path ID"])}
for q in questions:
    for c in q["c"]:
        if c.get("p") and c["p"] not in paths: note(f"  a choice whose path is not here: {c['id']} -> {c['p']}"); del c["p"]

quarterly = {r["ID"]: scrub(r["Member wording"], r["ID"]) for r in rows("Quarterly Reflection")}
coach = {r["Moment ID"]: scrub(r["Member copy"], r["Moment ID"]) for r in rows("Journey Coach") if r["Moment ID"] in ("C25", "C30", "C31", "C32", "C34", "C35", "C36", "C18", "C12")}

out = {"v": kb["release"], "plans": plans, "same": SAME, "starts": starts, "verses": verses, "checkin": {"q": questions, "paths": paths}, "quarterly": quarterly, "coach": coach}
blob = json.dumps(out, ensure_ascii=False, separators=(",", ":"))
hit = BANNED.search(blob)
if hit: raise SystemExit("a name the app never draws on is still in the output: " + hit.group(0))
for bad in ("Study ref", "Heart path", "demo_only", "Impact Example"):
    if bad in blob: raise SystemExit("a team-only field reached the output: " + bad)
if re.search(r'"D\d\d"|HP\d\d', blob): raise SystemExit("a disease or heart-path id reached the output")
open(OUT, "w", encoding="utf-8").write(blob)
nj = sum(1 for p in plans if "steps" in p); ns = sum(len(p.get("steps", [])) for p in plans)
print(f"journeys.json · release {kb['release']} · {len(plans)} practices and plans ({nj} journeys with {ns} steps, {len(plans) - nj} with a rhythm), {len(SAME)} matched to everyday practices, {len(starts)} starts, {len(verses)} verses, {len(questions)} check-in questions, {len(paths)} paths · {len(blob) // 1024} KB")
if report:
    print("Left out or to review:"); print("\n".join(sorted(set(report))))
