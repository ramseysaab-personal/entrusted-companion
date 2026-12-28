#!/usr/bin/env python3
"""Build public/data/heart.json from the master sheet (Astra's releases EL-2026.12.27.1 and .2, read Dec 27 2026).

Run from the repo root, after build_kbtabs.py, build_kb.py, build_lectures.py and build_sources.py:   python3 src/build_heart.py

Nine tabs, word for word (the app writes none of this):
  Heart Study Guide     ten short orientation notes (SH01, CENTER, the method, the remembrance at the center…)
  Chamber Studies       the four chambers of the heart, one full study each (CH1…CH4)
  Heart Stories         126 story lessons, one moment of one life each (HS-<figure>-NN)
  Lives of Faith        92 people and groups: which stories are theirs, which chambers they open, their readings
  Heart Study Links     the same relationships by ID (checked here against Heart Stories; the story row wins and a difference is printed)
  Wisdom Bridges        eight themes: a passage, a Bible passage read alongside, a thinker's question, a psychology lens
  Faith Comparisons     ten optional comparisons of Islamic and Christian teaching on how character is formed
  Heart Study Media     which new recording belongs to which story (L344…L365)
  Heart Practice Paths  forty reader-chosen routes: a pattern, the virtues to practice, one story, one question, one care boundary

Rules kept (the tab "Claude Import Guide", rows 80 to 89, and Ramsey's standing rules):
  - Every ID must exist: a virtue 1…40, a disease D01…D40, a figure in Faith Figures, a situation in the Situation map. A row that
    names one that does not is stopped here, not shown half-linked.
  - A thinker the app never draws on (the BANNED list in build_kb.py) is left out of its bridge and printed; the rest of the bridge stays.
  - A psychology lens is kept only when its Reviewed References row has App allowed = TRUE.
  - A disease beside a story is a pattern for the READER to examine. No person in history is given one.
  - Everything here is marked editorial_review in the sheet: the app says on each page that it is a study still being reviewed.
"""
import json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
T = json.load(open(os.path.join(HERE, "content/kb/knowledge_base_tabs.json"), encoding="utf-8"))
clean = lambda s: re.sub(r"[ \t]+", " ", str(s or "")).strip()
semi = lambda s: [clean(x) for x in str(s or "").split(";") if x.strip() and clean(x).lower() != "none"]
web = lambda u: clean(u) if re.match(r"^https://[^\s\"<>]+$", clean(u)) else ""
nums = lambda s: [int(x) for x in re.findall(r"\d+", str(s or ""))]
def table(name):
    t = T.get(name) or [[]]; h = [clean(x) for x in t[0]]
    return [dict(zip(h, [clean(c) for c in r] + [""] * (len(h) - len(r)))) for r in t[1:] if r and clean(r[0])]
BANNED = re.compile(re.search(r'BANNED = re\.compile\(r"(.+?)"\)', open(os.path.join(HERE, "build_kb.py"), encoding="utf-8").read()).group(1))
VN = {int(r[0]) for r in T["Virtues"][1:] if r and r[0].strip().isdigit()}
DN = {r[1] for r in T["The Forty Diseases"][1:] if len(r) > 1 and re.match(r"D\d\d$", r[1])}
SIT = {r[0] for r in T["Situation map"][1:] if r and re.match(r"C\d{3}$", r[0])}
FIGS = {r[0] for r in T["Faith Figures"][1:] if r and r[0]}
LEC = {x["id"] for x in json.load(open(os.path.join(ROOT, "public/data/lectures.json"), encoding="utf-8"))["list"]}
RR = {r["Review ID"] for r in table("Reviewed References") if r.get("App allowed", "").lower() == "true"}
TR = ("shia", "sunni", "shared_quran", "muslim_shared", "editorial", "general", "other_tradition", "unclassified")
CH = ("CH1", "CH2", "CH3", "CH4")
qref = lambda s: clean(s).replace("–", "-")
def passage(s, where):
    s = qref(s); assert re.match(r"^\d{1,3}:\d{1,3}(-\d{1,3})?$", s), (where, s); return s
sit_id = lambda s: [("C%03d" % int(x)) for x in re.findall(r"\d+", str(s or ""))]
left = []

# ---- the guide
guide = {}
for r in table("Heart Study Guide"):
    guide[r["Section"]] = {"h": r["Heading"], "t": r["Study text"], "read": r["Read"], "u": web(r["Link"]) if "docs.google.com" not in r["Link"] else "", "next": semi(r["Open next"])}

# ---- the eight bridges
bridges = {}
for r in table("Wisdom Bridges"):
    b = {"t": r["Study theme"], "q": passage(r["Qur’an"], r["Bridge ID"]), "prac": r["Remembrance and practice"], "fig": r["Example figure ID"], "bible": r["Bible"], "burl": web(r["Bible URL"]), "along": r["Read alongside"],
         "thinker": r["Thinker"], "tq": r["Question from the tradition"], "turl": web(r["Thinker source"]), "psy": r["Psychology lens"], "purl": web(r["Research URL"])}
    assert b["fig"] in FIGS, (r["Bridge ID"], b["fig"])
    m = BANNED.search(b["thinker"] + " " + b["tq"]) or re.search(r"Menci", b["thinker"])   # Mencius belongs with the Analects
    if m: left.append(f"{r['Bridge ID']}: the thinker ({b['thinker']}) names what the app never draws on ({m.group(0)}); the rest of the bridge is kept"); b["thinker"] = b["tq"] = b["turl"] = ""
    if r["Reviewed reference ID"] not in RR: left.append(f"{r['Bridge ID']}: its psychology lens rests on {r['Reviewed reference ID']}, which is not app-allowed; left out"); b["psy"] = b["purl"] = ""
    assert not BANNED.search(json.dumps(b, ensure_ascii=False)), r["Bridge ID"]
    bridges[r["Bridge ID"]] = b

# ---- the ten comparisons
cmps = {}
for r in table("Faith Comparisons"):
    sid = r["Subject ID"]; assert sid == "CENTER" or sid in FIGS, (r["Pair ID"], sid)
    cmps[r["Pair ID"]] = {"sub": sid, "t": r["Study title"], "q": passage(r["Qur’an"], r["Pair ID"]), "islam": r["Islamic teaching"], "bible": r["Bible"], "burl": web(r["Bible URL"]), "christian": r["Christian reading"], "practice": r["In practice"]}
    assert not BANNED.search(json.dumps(cmps[r["Pair ID"]], ensure_ascii=False)), r["Pair ID"]

# ---- the stories
links = {r["Story ID"]: r for r in table("Heart Study Links")}
media = {}
for r in table("Heart Study Media"):
    if r["Resource ID"] in LEC: media.setdefault(r["Anchor story"], []).append(r["Resource ID"])
    else: left.append(f"{r['Resource ID']}: not among the talks the app built; its story carries no recording")
stories, diff = [], 0
for r in table("Heart Stories"):
    sid = r["Story ID"]; fid = r["Figure ID"]; assert re.match(r"^HS-[A-Z]{1,2}\d\d-\d\d$", sid) and fid in FIGS and sid.split("-")[1] == fid, sid
    ch = r["Chamber ID"]; assert ch in CH, (sid, ch); tr = r["Source tradition"].lower(); acc = r["Access mode"].lower() or "standard"; assert tr in TR and acc in ("standard", "opt_in", "explicit_only"), (sid, tr, acc)
    vs = nums(r["Virtue IDs"]); assert vs and all(v in VN for v in vs), (sid, vs); d = r["Disease ID"]; assert d in DN, (sid, d); s = r["Situation ID"]; assert s in SIT, (sid, s); assert r["Bridge ID"] in bridges, (sid, r["Bridge ID"])
    ar, _, dh = r["Remembrance"].partition(" · ")
    lk = links.get(sid); assert lk, ("no row in Heart Study Links", sid)
    if (lk["Chamber ID"], lk["Disease ID"], lk["Situation ID"], lk["Bridge ID"], sorted(nums(lk["Virtue 1"] + " " + lk["Virtue 2"]))) != (ch, d, s, r["Bridge ID"], sorted(vs)): diff += 1; left.append(f"{sid}: Heart Study Links differs from Heart Stories; the story's own row is used")
    x = {"id": sid, "fig": fid, "name": r["Name"], "coll": r["Collection"], "t": r["Study title"], "story": r["The story"], "life": r["In my life"], "q": passage(r["Qur’an"], sid), "role": r["Passage role"], "src": r["Story source"], "surl": web(r["Source URL"]),
         "ch": ch, "v": vs, "d": d, "sit": s, "br": r["Bridge ID"], "day": (nums(r["Book day"]) or [None])[0], "chap": (nums(r["Chapter"]) or [None])[0], "tr": tr, "ar": ar, "dhikr": dh, "mean": r["Meaning"]}
    if acc != "standard": x["acc"] = acc
    if media.get(sid): x["res"] = media[sid]
    assert x["story"] and x["life"] and x["t"], sid
    m = BANNED.search(json.dumps(x, ensure_ascii=False))
    if m: left.append(f"{sid} ({x['name']} · {x['t']}): names what the app never draws on ({m.group(0)}); left out"); continue
    stories.append(x)
SID = {s["id"] for s in stories}

# ---- the four chambers
chambers = []
for r in table("Chamber Studies"):
    cid = r["Chamber ID"]; assert cid in CH and r["Sound heart ID"] == "SH01", cid
    vs = nums(r["Virtue IDs"]); ds = re.findall(r"D\d\d", r["Disease IDs"]); sits = sit_id(r["Situation IDs"]); assert all(v in VN for v in vs) and all(d in DN for d in ds) and all(s in SIT for s in sits) and r["Bridge ID"] in bridges, cid
    chambers.append({"id": cid, "name": r["Chamber"], "claim": r["Inner claim"], "moment": r["A moment to recognize"], "gift": r["Gift and risk"], "q1": passage(r["Primary passage"], cid), "scene": r["Read the scene"],
                     "q2": passage(r["Second passage"], cid), "angle": r["A second angle"], "ar": r["Remembrance Arabic"], "dhikr": r["Remembrance"], "mean": r["Meaning"],
                     "r5": [r["Recognize"], r["Receive"], r["Respond"], r["Release"], r["Return"]], "prayer": r["Personal prayer · original"], "ask": r["Question"], "sits": sits, "v": vs, "d": ds, "br": r["Bridge ID"],
                     "day": (nums(r["Book day"]) or [None])[0], "chap": (nums(r["Book chapter"]) or [None])[0], "pday": (nums(r["Practice day"]) or [None])[0], "pchap": (nums(r["Practice chapter"]) or [None])[0], "pchapt": r["Practice chapter title"],
                     "stories": [s for s in semi(r["Story IDs"]) if s in SID]})
    assert not BANNED.search(json.dumps(chambers[-1], ensure_ascii=False)), cid
assert [c["id"] for c in chambers] == list(CH)

# ---- the lives: which stories, chambers, readings and comparison belong to each
lives = {}
for r in table("Lives of Faith"):
    fid = r["Figure ID"]; assert fid in FIGS, fid
    st = [s for s in semi(r["Story IDs"]) if s in SID]; cmp_ = r["Comparison ID"]; assert not cmp_ or cmp_ in cmps, (fid, cmp_)
    o = {"coll": r["Collection"], "disc": r["Roles or discipline"], "stories": st, "chs": [c for c in semi(r["Chamber IDs"]) if c in CH]}
    if r["Text origin"] not in ("First scene", "Figure Studies D") and r["Who they are"]: o["who"] = r["Who they are"]   # Dec 27, afternoon: column G now repeats Figure Studies D, which figures.json already carries as the life      # "First scene" repeats the first story (the import guide): not shown twice
    if cmp_: o["cmp"] = cmp_
    if r["Base access"].lower() != "standard": o["acc"] = r["Base access"].lower()
    urls = [u for u in (web(r["Reading URL"]), web(r["Second reading URL"])) if u]
    if urls: o["urls"] = urls
    new = [x for x in semi(r["New video IDs"]) if x in LEC]
    if new: o["new"] = new
    lives[fid] = o
for s in stories: assert s["id"] in lives[s["fig"]]["stories"], ("a story its own figure does not list", s["id"])

# ---- the forty practice paths
paths = []
for r in table("Heart Practice Paths"):
    d = r["Disease ID"]; vs = nums(r["Virtue IDs"]); assert d in DN and vs and all(v in VN for v in vs) and r["Chamber ID"] in CH, r["Practice ID"]
    if r["Story ID"] not in SID: left.append(f"{r['Practice ID']}: its story {r['Story ID']} is not kept; left out"); continue
    ar, _, dh = r["Remembrance"].partition(" · ")
    p = {"id": r["Practice ID"], "d": d, "v": vs, "story": r["Story ID"], "ch": r["Chamber ID"], "ask": r["A question for my own heart"], "care": r["Care boundary from Disease Care"], "q": passage(r["Qur’an"], r["Practice ID"]), "ar": ar, "dhikr": dh,
         "day": (nums(r["Book day"]) or [None])[0], "chap": (nums(r["Chapter"]) or [None])[0]}
    if r["Access mode"].lower() != "standard": p["acc"] = r["Access mode"].lower()
    assert not BANNED.search(json.dumps(p, ensure_ascii=False)), p["id"]; paths.append(p)

out = {"v": "EL-2026.12.27.2", "guide": guide, "chambers": chambers, "stories": stories, "lives": lives, "bridges": bridges, "cmps": cmps, "paths": paths, "yusuf": [s for s in ("HS-P11-01", "HS-P11-02", "HS-P11-03", "HS-P11-04") if s in SID]}
p = os.path.join(ROOT, "public/data/heart.json"); json.dump(out, open(p, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
for x in left: print("  note:", x)
vc = {v for s in stories for v in s["v"]} | {v for q in paths for v in q["v"]}; dc = {s["d"] for s in stories} | {q["d"] for q in paths}
print(f"{len(chambers)} chambers, {len(stories)} stories of {len({s['fig'] for s in stories})} lives ({sum(1 for s in stories if s.get('acc'))} offered by choice), {len(lives)} lives and groups, {len(bridges)} bridges, {len(cmps)} comparisons, {len(paths)} practice paths; "
      f"{len(vc)} of 40 virtues and {len(dc)} of 40 diseases reached; {sum(len(v) for v in media.values())} recordings tied to a story; heart.json {os.path.getsize(p):,} bytes")
