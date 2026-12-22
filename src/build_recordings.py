#!/usr/bin/env python3
"""The two companion recordings: the Seven Truths and Declaration, and the Closing Prayer.

  python3 src/build_recordings.py

Reads src/content/youtube_companion.txt (Ramsey's YouTube descriptions: the chapter times and what each recording is)
and, when MANUSCRIPT.md is at the top of the repo, the Closing Prayer's own words from the book, so a listener can
read along. Writes src/content/recordings.json. Without MANUSCRIPT.md the prayer's words already in that file are kept.
The video ids and lengths are those of the playlist on Dec 21 2026.
"""
import json, os, re
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
OUT = os.path.join(HERE, "content/recordings.json")
VID = {"truths": ("dUIp0bNmq_U", "14:39"), "prayer": ("ZT0SbTz-3Iw", "06:54")}
secs = lambda t: sum(int(x) * 60 ** i for i, x in enumerate(reversed(t.split(":"))))
mmss = lambda s: f"{s // 60:02d}:{s % 60:02d}"
old = json.load(open(OUT, encoding="utf-8")) if os.path.exists(OUT) else {}

def block(b, key):
    lines = [l.rstrip() for l in b.strip().split("\n")]; vid, total = VID[key]
    ch, i = [], 1
    while i < len(lines) and re.match(r"\d\d:\d\d ", lines[i]): ch.append((lines[i][:5], lines[i][6:].strip())); i += 1
    ends = [secs(s) for s, _ in ch[1:]] + [secs(total)]
    rest = [l for l in lines[i:] if l.strip()]
    q = [re.sub(r"^\*\s*", "", l) for l in rest if l.startswith("*")]
    return {"title": lines[0].strip(), "video": vid, "length": total, "chapters": [{"start": s, "length": mmss(e - secs(s)), "title": t} for (s, t), e in zip(ch, ends)],
            "about": [l for l in rest if not l.startswith("*") and l != "Reflection:"], "questions": q}

a, b = [x for x in re.split(r"\n=+\n", open(os.path.join(HERE, "content/youtube_companion.txt"), encoding="utf-8").read()) if x.strip()]
rec = {"truths": block(a, "truths"), "prayer": block(b, "prayer")}
# which truth a chapter of the first recording speaks of ("06:54 Truth 1: God is the center, not me")
for c in rec["truths"]["chapters"]:
    m = re.match(r"Truth (\d): ", c["title"])
    if m: c["truth"] = int(m.group(1))

MS = os.path.join(ROOT, "MANUSCRIPT.md")
if os.path.exists(MS):
    t = open(MS, encoding="utf-8").read(); i = t.index("# **Closing Prayer**"); j = t.index("\n# ", i + 10); body = t[i:j]
    k = body.index("## ***My Prayer to Live Entrusted to God***")
    intro = [re.sub(r"[*\\]", "", p).strip() for p in re.split(r"\n\s*\n", body[:k])[1:] if p.strip()]
    sections = [{"title": "My Prayer to Live Entrusted to God", "lines": []}]
    for p in re.split(r"\n\s*\n", body[k:].split("\n", 1)[1]):
        p = p.strip()
        if not p: continue
        h = re.fullmatch(r"\*\*\*([^*\n]+)\*\*\*", p)
        if h and len(p) < 60 and not p.endswith(".***"): sections.append({"title": h.group(1).strip(), "lines": []}); continue
        if sections[-1]["lines"]: sections[-1]["lines"].append("")
        for l in p.split("\n"):
            l = l.strip(); bold = l.startswith("***") or "**" in l
            sections[-1]["lines"].append(re.sub(r"\*+", "", l).replace("\\", "").strip())
    rec["prayer"]["intro"] = intro; rec["prayer"]["sections"] = sections
else:
    rec["prayer"]["intro"] = (old.get("prayer") or {}).get("intro", []); rec["prayer"]["sections"] = (old.get("prayer") or {}).get("sections", [])
# the chapters of the prayer recording after its introduction are its sections, in order
ch = rec["prayer"]["chapters"][1:]; sec = rec["prayer"]["sections"]
assert not sec or [c["title"] for c in ch] == [s["title"] for s in sec], ([c["title"] for c in ch], [s["title"] for s in sec])
for c, s in zip(ch, sec): s["start"] = c["start"]
json.dump(rec, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print({k: (v["length"], len(v["chapters"]), "chapters") for k, v in rec.items()}, "| prayer sections:", len(sec), "lines:", sum(len(s["lines"]) for s in sec))
