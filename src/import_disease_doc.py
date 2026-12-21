#!/usr/bin/env python3
"""Copy "The Forty Diseases of the Heart" (the study edition, a Google Doc) into src/content/disease_lessons.json.

Usage:  python3 src/import_disease_doc.py path/to/The_Forty_Diseases_of_the_Heart.md
The file is the Google Doc downloaded as Markdown (File → Download → Markdown). It is never kept in this repository.
Every word is copied as written. Marks kept in the text:
  **bold**, *italic*, [20:14](https://quran.com/20/14) a verse, [Bukhārī 6407](https://sunnah.com/…) a report,
  [3 · God-Consciousness and Remembrance](virtue:3) a virtue lesson (the Doc's link to the virtues document is
  turned into the virtue's number, which is what the app opens).
After this:  python3 src/build_diseases.py
"""
import json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, "content/disease_lessons.json")
MS = open(sys.argv[1], encoding="utf-8").read().split("\n")

def clean(t):
    t = re.sub(r"\[(\d{1,2}) · ([^\]]+)\]\(https://docs\.google\.com/document/[^)]*\)", r"[\1 · \2](virtue:\1)", t)       # a virtue lesson
    t = re.sub(r"\[The Forty Entrusted Virtues\]\(https://docs\.google\.com/document/[^)]*\)", "[The Forty Entrusted Virtues](go:virtues)", t)
    t = re.sub(r"\[God-Given Dignity, virtue 18\]\(https://docs\.google\.com/document/[^)]*\)", "[God-Given Dignity, virtue 18](virtue:18)", t)
    assert "docs.google.com" not in t, t[:200]
    return re.sub(r"[ \t]+", " ", t.replace("\\!", "!").replace("\\.", ".")).strip()

def block(a, b): return [clean(l) for l in MS[a:b] if l.strip()]
def find(prefix, start=0):
    for i in range(start, len(MS)):
        if MS[i].startswith(prefix): return i
    raise SystemExit("not found: " + prefix)

title = re.sub(r"[#*]", "", MS[find("# **The Forty Diseases")]).strip()
sub = re.sub(r"^#+\s*", "", MS[find("## ", 1)]).strip()
b4 = find("# **Before the Forty**"); how = find("# **How to read a lesson**"); f1 = find("# **Family One"); days = find("# **Forty Lessons in Forty Days**")
edition = next(l.strip() for l in MS[:b4] if "Study edition" in l)
out = {"about": "Word for word from the Google Doc 'The Forty Diseases of the Heart' (study edition). Marks: **bold**, *italic*, [20:14](https://quran.com/20/14), [report](https://sunnah.com/…), [3 · Name](virtue:3).",
       "title": title, "sub": sub, "edition": re.sub(r"\s+", " ", edition), "before": block(b4 + 1, how), "how": block(how + 1, f1), "families": [], "lessons": []}

heads = [i for i in range(f1, days) if re.match(r"^# \*\*Family ", MS[i]) or re.match(r"^## \*\*\d+", MS[i])] + [days]
LAB = [("god", "What God makes clear."), ("life", "A life that shows it."), ("counterfeit", "The counterfeit."), ("opposite", "The opposite."), ("wisdom", "Wider wisdom."), ("practice", "The practice."), ("question", "The question.")]
fam = None
for a, b in zip(heads, heads[1:]):
    h = MS[a]
    m = re.match(r"^# \*\*Family (\w+) · (.+?)\*\*", h)
    if m:
        fam = {"n": len(out["families"]) + 1, "name": m.group(2).strip(), "intro": block(a + 1, b)}; out["families"].append(fam); continue
    m = re.match(r"^## \*\*(\d+)\s+·\s+(.+?)\s+—\s+(.+?)\s+·\s+(D\d\d)\*\*", h)
    assert m, h
    ls = block(a + 1, b); L = {"id": m.group(4), "no": int(m.group(1)), "ar": m.group(2).strip(), "en": m.group(3).strip(), "family": fam["name"]}
    assert ls[0].startswith("*“") and ls[0].endswith("”*"), ls[0]
    L["voice"] = ls[0].strip("*")
    rest = ls[1:]; assert len(rest) == 7, (L["id"], len(rest))
    for (k, lab), p in zip(LAB, rest):
        assert p.startswith("**" + lab + "**"), (L["id"], k, p[:60])
        L[k] = p[len(lab) + 4:].strip()
    # "The opposite" ends with the virtue lessons it opens: keep the sentence and the list apart
    vs = re.findall(r"\[(\d{1,2}) · [^\]]+\]\(virtue:\d+\)", L["opposite"]); assert vs, L["id"]
    cut = L["opposite"].index("[" + vs[0] + " · ")
    L["virtues"] = [int(v) for v in vs]; L["opposite"] = L["opposite"][:cut].strip()
    assert "(virtue:" not in L["opposite"], L["id"]
    out["lessons"].append(L)
end = find("## All praise belongs to God", days)
d = block(days + 1, end)
r5 = [p for p in d if re.match(r"^\*\*(Recognize|Receive|Respond|Release|Return)\.\*\*", p)]
i0 = d.index(r5[0]); i1 = d.index(r5[-1])
assert len(r5) == 5 and d[-1].startswith("*My Lord"), (len(r5), d[-1][:30])
out["days"] = {"title": "Forty Lessons in Forty Days", "intro": d[:i0], "r5": [[re.match(r"^\*\*(\w+)\.\*\*", p).group(1), re.sub(r"^\*\*\w+\.\*\*\s*", "", p)] for p in r5], "after": d[i1 + 1:-1], "prayer": d[-1].strip("*")}
out["close"] = re.sub(r"^#+\s*", "", MS[end]).strip()
assert len(out["lessons"]) == 40 and len(out["families"]) == 5 and sorted(l["id"] for l in out["lessons"]) == ["D%02d" % i for i in range(1, 41)]
assert [l["no"] for l in out["lessons"]] == list(range(1, 41))
json.dump(out, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(len(out["lessons"]), "lessons in", len(out["families"]), "families →", OUT)
for f in out["families"]: print(" ", f["n"], f["name"], sum(1 for l in out["lessons"] if l["family"] == f["name"]))
