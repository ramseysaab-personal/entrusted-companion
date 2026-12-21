#!/usr/bin/env python3
"""Build public/data/book.json: the book's text in short passages, for Search, "Ask the book Entrusted" and the
passages shown on a virtue page.

Usage: save the manuscript as MANUSCRIPT.md at the top of the repository (never commit it; .gitignore lists it),
       then run:  python3 src/build_book.py
MANUSCRIPT.md is the Google Doc downloaded as Markdown (File → Download → Markdown), the same file
build_dayrefs.py reads. Each passage is {"c": chapter or part, "s": section heading, "t": text of up to about
1,100 characters}. Chapters are named "Chapter N: Title" whatever day they are read on. Bold, italics, links and
pictures are taken out; tables are kept one row a line. After this: python3 src/build_dayrefs.py,
python3 src/build_kb.py, python3 src/watch.py, python3 src/build.py.
"""
import json, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MS = open(os.path.join(ROOT, "MANUSCRIPT.md"), encoding="utf-8").read().split("\n")
MAX = 1100

def plain(t):
    t = re.sub(r"!\[[^\]]*\]\[[^\]]*\]|!\[[^\]]*\]\([^)]*\)", "", t)          # pictures
    t = re.sub(r"\[([^\]]+)\]\((?:[^()]|\([^)]*\))*\)", r"\1", t)             # links keep their words
    t = re.sub(r"\s*\{#[^}]*\}", "", t)                                        # heading anchors
    t = re.sub(r"\*{1,3}", "", t)                                               # bold and italics
    t = re.sub(r"\\([!+=.\-#*_\[\]()|>~])", r"\1", t)                          # escapes
    return re.sub(r"[ \t]+", " ", t).strip()

out, c, s, buf = [], "Entrusted", "", []
def flush():
    global buf
    if buf: out.append({"c": c, "s": s, "t": "\n".join(buf)})
    buf = []
def add(line):
    if buf and sum(len(x) + 1 for x in buf) + len(line) > MAX: flush()
    while len(line) > MAX:                       # a very long paragraph is cut at a sentence end
        cut = max(line.rfind(". ", 0, MAX), line.rfind("? ", 0, MAX), line.rfind("! ", 0, MAX))
        cut = cut + 1 if cut > 200 else MAX
        buf.append(line[:cut].strip()); flush(); line = line[cut:].strip()
    if line: buf.append(line)

for raw in MS:
    if re.match(r"^\[image\d+\]:", raw): continue
    l = raw.rstrip()
    m = re.match(r"^(#{1,6})\s*(.*)$", l)
    if m:
        t = plain(m.group(2))
        if not t: continue
        flush()
        if len(m.group(1)) == 1:
            t = re.sub(r"^Day \d+ — (Chapter \d+:)", r"\1", t)
            c, s = t, ""
        else: s = t
        continue
    if re.match(r"^\|[\s:|-]+\|\s*$", l): continue                      # the rule under a table's first row
    if l.startswith("|"):
        add("| " + " | ".join(plain(x) for x in l.strip().strip("|").split("|")) + " |"); continue
    b = re.match(r"^\s*(?:[-*]|\d+\.)\s+(.*)$", l)
    t = plain(b.group(1) if b else l)
    if not t: continue
    add((" - " if b and buf else "- " if b else "") + t)
flush()
P = os.path.join(ROOT, "public/data/book.json")
json.dump(out, open(P, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
names = list(dict.fromkeys(x["c"] for x in out))
print(len(out), "passages,", len(names), "chapters and parts,", sum(len(x["t"]) for x in out), "characters →", P)
