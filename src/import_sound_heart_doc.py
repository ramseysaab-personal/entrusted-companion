#!/usr/bin/env python3
"""Bring "The Sound Heart: Learning to live faithfully before God" into the app (Ramsey, Dec 22 2026).

"Let's expand on the sound heart entry of entrusted. I love it. Here's some more content from ChatGPT if it's helpful."

Usage:  python3 src/import_sound_heart_doc.py <the document as Markdown>      (e.g. `markitdown the.docx > sh.md`)
Writes src/content/sound_heart_lessons.json: the opening, the twelve lessons and the source notes, word for word.
The document itself is never committed. Run src/build_diseases.py afterwards: it checks every verse against the app's
Qur'an and puts the lessons on the Sound Heart page.

What this script changes, and prints when it does:
  - A link to quran.com becomes the verse itself in brackets, "(22:46)", which the app opens in its own reader.
  - Any other link is kept as ⟦words|address⟧, only for the sites named in HOSTS below; the page draws it as a link out.
  - A paragraph that summarizes what a tafsir says is left out (Ramsey's rule of Dec 21: the app shows no summary of a
    tafsir of its own while he builds the Tafsir database; the verse's own two tafsir links do that work).
  - In lesson 5's table a disease is named by its ID and a virtue by its number, each checked against the app's lists. A
    virtue stays beside a disease only where the master sheet's Virtue Disease Links tie the two (the sheet's rule: a virtue
    and a disease are never paired any other way); one that is not tied is left out of that row and printed.
  - Anything on the BANNED list in build_kb.py stops the run.
The appendix of the document ("content ready for the Sound Heart entry") proposes lesson IDs and copy for the master
sheet; only its short description is used here. The lessons are numbered SH01-L01 … L12 as it proposes.
"""
import json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
T = json.load(open(os.path.join(HERE, "content/kb/knowledge_base_tabs.json"), encoding="utf-8"))
BANNED = re.compile(re.search(r'BANNED = re\.compile\(r"(.+)"\)', open(os.path.join(HERE, "build_kb.py"), encoding="utf-8").read()).group(1))
HOSTS = {"sunnah.com", "al-islam.org", "iocdf.org"}
h, *rs = T["Lessons"]; VNAME = {int(r[0]): r[2] for r in rs if r and r[0].strip().isdigit()}; VFAM = {int(r[0]): r[3] for r in rs if r and r[0].strip().isdigit()}
DNAME = {r[1]: r[2] for r in T["The Forty Diseases"][1:] if len(r) > 2 and re.match(r"D\d\d$", r[1])}
h2, *ls = T["Virtue Disease Links"]; TIED = {(r[1], int(r[2])) for r in ls if len(r) > 2 and r[2].strip().isdigit()}
md = open(sys.argv[1], encoding="utf-8").read().replace("\r", "")
dropped = []

def inline(t):
    t = t.replace("\\_", "_").replace("\\*", "*")
    def link(m):
        words, url = m.group(1), m.group(2)
        if "/tafsirs/" in url or "almizan.org" in url: return words      # a link into a tafsir: its paragraph is left out below
        q = re.match(r"https://quran\.com/", url)
        if q:
            ref = re.sub(r"^Qur’an\s+", "", words).strip(); assert re.match(r"^\d{1,3}:\d{1,3}(–\d{1,3})?$", ref), (words, url)
            return f"({ref})"
        host = re.sub(r"^www\.|^supplications\.", "", re.match(r"https://([^/]+)", url).group(1))
        if host == "docs.google.com": return words      # the master sheet's own address is not for members
        assert host in HOSTS, ("a link to a site not on the list", url)
        return f"⟦{words}|{url}⟧"
    t = re.sub(r"\[([^\]]+)\]\((https://[^)\s]+)\)", link, t)
    t = re.sub(r"\)\s*;\s*\(", "; ", t)            # "(17:70); (49:13)" reads as one bracket … but each must stay its own reference for the app
    t = re.sub(r"\((\d{1,3}:\d{1,3}(?:–\d{1,3})?); (\d{1,3}:\d{1,3}(?:–\d{1,3})?)(?:; (\d{1,3}:\d{1,3}(?:–\d{1,3})?))?(?:; (\d{1,3}:\d{1,3}(?:–\d{1,3})?))?\)", lambda m: " ".join(f"({x})" for x in m.groups() if x), t)
    return re.sub(r"[ \t]+", " ", t).strip()

def cells(line): return [inline(c.strip()) for c in line.strip().strip("|").split("|")]
unbold = lambda s: re.sub(r"^\*\*(.+)\*\*$", r"\1", s.strip())

lines = md.split("\n"); i = 0
def blocks_until(stop):
    """paragraphs, tables and numbered lists up to the next line for which stop(line) is true"""
    global i; out = []
    while i < len(lines) and not stop(lines[i]):
        ln = lines[i]
        if not ln.strip(): i += 1; continue
        if ln.startswith("|"):
            rows = []
            while i < len(lines) and lines[i].startswith("|"): rows.append(lines[i]); i += 1
            head = [unbold(c) for c in cells(rows[0])]; body = [cells(r) for r in rows[2:]]
            out.append({"table": {"head": head, "rows": body}}); continue
        if re.match(r"^\d+\.\s", ln):
            items = []
            while i < len(lines) and re.match(r"^\d+\.\s", lines[i]): items.append(inline(re.sub(r"^\d+\.\s+", "", lines[i]))); i += 1
            out.append({"ol": items}); continue
        out.append({"p": inline(ln)}); i += 1
    return out

is_h1 = lambda l: l.startswith("# ")
# the opening: the title lines, then the paragraphs before lesson 1
while not lines[i].strip(): i += 1
title = lines[i].strip(); i += 1
head = [b["p"] for b in blocks_until(is_h1)]
sub, credit = head[0], head[1:3]; intro = head[3:]
lessons = []
while i < len(lines) and re.match(r"^# \d+\. ", lines[i]):
    m = re.match(r"^# (\d+)\. (.+)$", lines[i]); i += 1; n = int(m.group(1)); bl = blocks_until(lambda l: l.startswith("# "))
    L = {"id": f"SH01-L{n:02d}", "n": n, "title": inline(m.group(2)), "blocks": [], "practice": ""}
    for b in bl:
        p = b.get("p", "")
        if p.startswith("**Practice:**"): L["practice"] = p[len("**Practice:**"):].strip(); continue
        if p and re.search(r"Ibn Kathir|Al-Mizan|al-Mīzān|Tabataba", p) and re.search(r"comment|explains|emphasi", p, re.I):
            dropped.append((n, p)); continue
        if p and re.match(r"^\*\*[^*]+\*\*$", p): b = {"h": unbold(p)} if len(p) < 90 else {"prayer": unbold(p)}
        if "table" in b and n == 5:
            rows = []
            for pat, vir, resp in b["table"]["rows"]:
                ds = re.findall(r"D\d\d", pat); vs = [int(x) for x in re.findall(r"(?:^|;\s*)(\d{1,2}) ", vir)]
                assert ds and vs and all(d in DNAME for d in ds) and all(v in VNAME for v in vs), (pat, vir)
                keep = [v for v in vs if any((d, v) in TIED for d in ds)]
                for v in vs:
                    if v not in keep: print(f"  lesson 5: virtue {v} {VNAME[v]} is not tied to {', '.join(ds)} in Virtue Disease Links; left out of that row")
                note = re.sub(r"^(?:D\d\d [^;,]+?)(?:; D\d\d [^;,]+?)*", "", pat).strip(" ,;")   # words after the names, such as "when it governs harmful conduct"
                rows.append({"dis": ds, "note": note, "virtues": keep, "response": resp})
            b = {"pairs": rows}
        if "table" in b and n == 4:
            for row in b["table"]["rows"]:
                fm = re.match(r"^(.+), virtues (\d+)–(\d+)$", row[0]); assert fm, row[0]
                assert all(VFAM[v] == fm.group(1) for v in range(int(fm.group(2)), int(fm.group(3)) + 1)), ("family", row[0])
        L["blocks"].append(b)
    lessons.append(L)
assert [l["n"] for l in lessons] == list(range(1, 13)), [l["n"] for l in lessons]
close = []
if lessons[-1]["blocks"] and lessons[-1]["blocks"][-1].get("p", "").startswith("The aim is"): close.append(lessons[-1]["blocks"].pop()["p"])   # the document's last paragraph closes the whole teaching, not lesson 12
# the appendix: only the short description and the notes on sources
rest = "\n".join(lines[i:])
short = inline(re.search(r"## Short description\n+(.+)", rest).group(1))
src = [inline(p) for p in re.search(r"## Source and interpretation notes\n+([\s\S]+)$", rest).group(1).split("\n") if p.strip()]
src = [p for p in src if "Virtue Master knowledge base" not in p]
out = {"note": "From the document 'The Sound Heart: Learning to live faithfully before God' that Ramsey supplied on Dec 22 2026 (drafted with ChatGPT), word for word, by src/import_sound_heart_doc.py. A teaching draft for Ramsey and Astra to review. Its hadith and supplication references are as the document gives them and have not been checked here.",
       "title": title, "sub": sub, "short": short, "intro": intro, "lessons": lessons, "close": close, "sources": src}
text = json.dumps(out, ensure_ascii=False)
bad = sorted(set(m.group(0) for m in BANNED.finditer(text)))
if bad: raise SystemExit("Stopped: the document names what the app never draws on: " + ", ".join(bad))
assert "](" not in text and "\\_" not in text, "a link or an escape was left as Markdown"
P = os.path.join(HERE, "content/sound_heart_lessons.json")
json.dump(out, open(P, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
for n, p in dropped: print(f"  left out of lesson {n} (a summary of tafsir; the verse's own tafsir links stand in its place): {p[:150]}…")
print(f"{len(lessons)} lessons, {sum(len(l['blocks']) for l in lessons)} blocks, {len(re.findall(r'⟦', text))} links out, {len(set(re.findall(r'\((\d{1,3}:\d{1,3}(?:–\d{1,3})?)\)', text)))} verses named, sound_heart_lessons.json {os.path.getsize(P):,} bytes")
