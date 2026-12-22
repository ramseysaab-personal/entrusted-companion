#!/usr/bin/env python3
"""Copy the pages around the forty lessons from "The Forty Diseases of the Heart — Study Edition 2" (a Google Doc,
December 22 2026) into src/content/disease_lessons.json.

Usage:  python3 src/import_disease_doc.py path/to/The_Forty_Diseases_of_the_Heart.md
The file is the Google Doc downloaded as Markdown (File → Download → Markdown). It is never kept in this repository.

What comes from where (Ramsey, Dec 22 2026: "I added the Disease lessons tab in the master virtue knowledge base file"):
  * the forty lessons themselves are read from the master sheet's tab "Disease Lessons" by build_diseases.py
    (the Doc says the same words are in that tab; the tab is the one Ramsey and Astra edit)
  * this script keeps only what the tab does not hold: the opening pages (Before the Forty, How the heart heals,
    How to read a lesson), each family's introduction, and the closing prayer
Every word is copied as written. Marks kept: **bold** (the Doc sets Qur'an quotations in bold), *italic*, and
[[…]] round the words of the Prophet ﷺ in the closing prayer (bold green in the Doc; Markdown cannot say green).
The Doc's last page, "For the editor: check before publishing", is not copied into the app; README lists it.
After this:  python3 src/build_diseases.py
"""
import json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, "content/disease_lessons.json")
MS = [l.rstrip() for l in open(sys.argv[1], encoding="utf-8").read().split("\n")]

def clean(t):
    t = re.sub(r"\\([.!\-#*_()\[\]])", r"\1", t)
    assert "docs.google.com" not in t, t[:200]
    return re.sub(r"[ \t]+", " ", t).strip()
def find(text, start=0):
    for i in range(start, len(MS)):
        if MS[i].strip() == text: return i
    raise SystemExit("not found: " + text)
def block(a, b): return [clean(l) for l in MS[a:b] if l.strip() and l.strip() != "• • •"]

title = clean(MS[0]).strip("*")
sub = next(clean(l) for l in MS[1:8] if l.strip() and not l.startswith("*"))
edition = next(clean(l) for l in MS[:12] if l.startswith("Study edition"))
b4 = find("**Before the Forty**"); heals = find("**How the heart heals**"); how = find("**How to read a lesson**"); five = find("**The five families**")
fam_at = [i for i, l in enumerate(MS) if re.match(r"^\*\*Family (One|Two|Three|Four|Five) · .+\*\*$", l)]
les_at = [i for i, l in enumerate(MS) if re.match(r"^\*\*\d+ · D\d\d · ", l)]
close = find("**A closing prayer**"); editor = find("**For the editor: check before publishing**")
assert len(fam_at) == 5 and len(les_at) == 40 and b4 < heals < how < five < fam_at[0] < close < editor

fams = []
for a in fam_at:
    name = re.match(r"^\*\*Family \w+ · (.+)\*\*$", MS[a]).group(1).strip()
    nxt = next(i for i in les_at if i > a); ls = block(a + 1, nxt)
    m = re.match(r"^\*Mirrors the virtue family: (.+)\*$", ls[0]); assert m, ls[0]
    fams.append({"n": len(fams) + 1, "name": name, "mirror": m.group(1).strip(), "intro": ls[1:]})
    assert fams[-1]["intro"], name

prayer = block(close + 1, editor)
prayer = [re.sub(r"\*\*(“.+?”)\*\*", r"[[\1]]", p) if p.startswith("The Prophet ﷺ") else p for p in prayer]
assert prayer[-1].strip("*") == "All praise belongs to God, Lord of the worlds.", prayer[-1]

out = {"about": "The pages around the forty lessons, word for word from the Google Doc 'The Forty Diseases of the Heart — Study Edition 2' (Dec 22 2026). The lessons are in the master sheet's tab 'Disease Lessons'. Marks: **bold**, *italic*, [[words of the Prophet]].",
       "title": title, "sub": sub, "edition": edition,
       "before": block(b4 + 1, heals), "heals": block(heals + 1, how), "how": [re.sub(r"^•\s*", "", p) for p in block(how + 1, five)],
       "families": fams, "prayer": prayer[:-1], "close": prayer[-1].strip("*"),
       "editor": block(editor + 1, len(MS))}
json.dump(out, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(f"{len(out['before'])} + {len(out['heals'])} + {len(out['how'])} opening paragraphs, {len(fams)} families, a closing prayer of {len(out['prayer'])} paragraphs → {OUT}")
