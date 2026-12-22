#!/usr/bin/env python3
"""Build src/content/surahs_return.json from the master sheet's tab "Surahs to Return To" (Ramsey, Dec 22 2026:
"I want to use the content there for summaries and to manage the content").

Run from the repo root:  python3 src/build_surahs.py     (after build_kbtabs.py and build_kb.py)
Every word is the sheet's. Each row becomes one entry, found by its surah numbers ("18", "62-63", "112-114").
APP says which rows show in the Prayers module and where:
  new    an entry of its own in "Prayers, Surahs and Passages to listen to" (#pl-s18 …), in the order Ramsey gave
  on     the row's words are added to an entry that was already there (Sūrat ar-Raḥmān, al-Mulk, …)
A row in neither list (Yūsuf and Yā-Sīn on Dec 22) stays in the file and is not shown yet. The recitation video of
each surah is the one its Qur'an study guide already plays (public/data/kb.json), so the two always agree.
"""
import json, os, re
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
T = json.load(open(os.path.join(HERE, "content/kb/knowledge_base_tabs.json"), encoding="utf-8"))
KB = json.load(open(os.path.join(ROOT, "public/data/kb.json"), encoding="utf-8"))
STUDY = {x["surah"]: x for x in KB["study"]}
QV = {(v[0], v[1]) for v in json.load(open(os.path.join(ROOT, "public/data/quran.json"), encoding="utf-8"))["verses"]}
VN = {int(r[0]) for r in T["Virtues"][1:] if r and r[0].strip().isdigit()}
NEW = ["18", "62-63", "94", "93", "102", "103", "56"]          # Ramsey's list and order, Dec 22 2026
ON = {"55": ["rahman"], "67": ["D006"], "2": ["D002", "D007"], "1": ["opening"], "112-114": ["opening"]}
AR = {"62-63": "الجمعة · المنافقون"}
clean = lambda s: re.sub(r"[ \t]+", " ", str(s or "")).strip()
lines = lambda s: [clean(x) for x in str(s or "").split("\n") if x.strip()]
h, *rs = T["Surahs to Return To"]
out = []
for r in rs:
    if not any(c.strip() for c in r): continue
    r = dict(zip(h, r + [""] * (len(h) - len(r))))
    m = re.match(r"^(.+?)\s*\((\d+)(?:[–-](\d+))?\)$", clean(r["Surah / reading"])); assert m, r["Surah / reading"]
    a, b = int(m.group(2)), int(m.group(3) or m.group(2)); key = f"{a}-{b}" if b != a else str(a)
    name = re.sub(r":\s*daily passages$", "", m.group(1)).strip()
    refs = []
    for u in lines(r["Focus verse links"]):
        q = re.match(r"^https://quran\.com/(\d+)/(\d+)(?:-(\d+))?$", u); assert q, u
        su, x, y = int(q.group(1)), int(q.group(2)), int(q.group(3) or q.group(2)); assert (su, x) in QV and (su, y) in QV, u
        refs.append(f"{su}:{x}" + (f"–{y}" if y != x else ""))
    vs = [int(x) for x in re.findall(r"\d+", r["Virtue IDs"])]; assert vs and set(vs) <= VN, key
    surahs = list(range(a, b + 1))
    vids = [{"surah": n, "yt": STUDY[n]["yt"], "t": STUDY[n].get("t") or 0, "name": STUDY[n]["name"]} for n in surahs if n in STUDY and STUDY[n].get("yt")]
    out.append({"key": key, "id": "s" + key, "name": name, "full": clean(r["Surah / reading"]), "surahs": surahs,
                "ar": AR.get(key) or " · ".join(STUDY[n]["ar"] for n in surahs if n in STUDY),
                "when": clean(r["Return when…"]), "why": clean(r["Why it matters"]), "rhythm": clean(r["Rhythm and use"]), "keyv": clean(r["Key verses"]), "refs": refs,
                "virtues": vs, "act": clean(r["Entrusted reflection / action"]), "basis": clean(r["Basis of recommendation"]), "evidence": clean(r["Evidence and tradition notes"]),
                "sources": [u for u in lines(r["Recitation evidence links"]) if u.startswith("http")], "vids": vids,
                "show": "new" if key in NEW else "on" if key in ON else "", "on": ON.get(key, [])})
by = {x["key"]: x for x in out}
assert all(k in by and by[k]["vids"] for k in NEW), [k for k in NEW if k not in by or not by[k]["vids"]]
for k in ON: assert k in by, k
out.sort(key=lambda x: (NEW.index(x["key"]) if x["key"] in NEW else 99))
BANNED = re.compile(re.search(r'BANNED = re\.compile\(r"(.+)"\)', open(os.path.join(HERE, "build_kb.py"), encoding="utf-8").read()).group(1))
hits = sorted(set(m.group(0) for m in BANNED.finditer(json.dumps(out, ensure_ascii=False))))
if hits: raise SystemExit("Stopped: these references are not allowed in the app: " + ", ".join(hits))
P = os.path.join(HERE, "content/surahs_return.json")
json.dump(out, open(P, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(f"{len(out)} readings: {sum(x['show'] == 'new' for x in out)} new entries, {sum(x['show'] == 'on' for x in out)} added to entries already there, {sum(not x['show'] for x in out)} not shown yet ({', '.join(x['full'] for x in out if not x['show'])})")
