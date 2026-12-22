#!/usr/bin/env python3
"""What the app holds that the master knowledge base does not yet: as a workbook Astra can copy tabs from.

  python3 src/export_master.py <out.xlsx>

Tabs: Read me · Sound Heart expanded · Sound Heart united · Sound Heart lessons · Day Guide · Companion Recordings · Study guide rule.
Everything comes from the repo's own content files, so the workbook always says what the app shows.
"""
import json, os, re, sys
from openpyxl import Workbook
from openpyxl.styles import Font, Alignment, PatternFill
HERE = os.path.dirname(os.path.abspath(__file__)); K = os.path.join(HERE, "content") + "/"
L = lambda f: json.load(open(K + f, encoding="utf-8"))
SH, DH, DAYS, REC = L("sound_heart.json"), L("day_hearts.json")["days"], L("reading_days.json")["days"], L("recordings.json")
ROOT = os.path.dirname(HERE)
VIRT = {v["n"]: v["en"] for v in json.load(open(ROOT + "/public/data/virtues.json", encoding="utf-8"))}
DIS = {d["id"]: d["en"] for d in json.load(open(ROOT + "/public/data/diseases.json", encoding="utf-8"))["list"]}
plain = lambda t: re.sub(r"\*+", "", t)
refs = lambda t: ", ".join(dict.fromkeys(m.group(0) for m in re.finditer(r"\d{1,3}:\d{1,3}(?:[–-]\d{1,3})?", t)))

def sound_rows():
    R = [["Section", "Order", "Arabic", "Transliteration", "English / heading", "Text", "Verses"]]
    for i, p in enumerate(SH["def"], 1): R.append(["Definition", i, "", "", "", plain(p), refs(p)])
    for i, p in enumerate(SH["why"]["paras"], 1): h, x = re.match(r"\*\*(.+?)\*\*\s*(.*)$", p).groups(); R.append([SH["why"]["title"], i, "", "", h, plain(x), refs(x)])
    for i, t in enumerate(SH["sound_terms"]["terms"], 1): R.append([SH["sound_terms"]["title"], i, t["ar"], t["tr"], t["en"], t["x"], ", ".join(t["r"])])
    for i, p in enumerate(SH["opposite"]["paras"], 1): R.append([SH["opposite"]["title"], i, "", "", "", plain(p), refs(p)])
    for i, t in enumerate(SH["opposite"]["terms"], 1): R.append([SH["opposite"]["terms_title"], i, t["ar"], t["tr"], t["en"], t["x"], ", ".join(t["r"])])
    R.append([SH["how"]["title"], 0, "", "", "Introduction", SH["how"]["intro"], ", ".join(SH["how"]["verses"])])
    for i, s in enumerate(SH["how"]["steps"], 1): R.append([SH["how"]["title"], i, "", "", s["t"], s["x"], refs(s["x"])])
    R.append([SH["how"]["title"], len(SH["how"]["steps"]) + 1, "", "", "Close", SH["how"]["close"], ""])
    for i, p in enumerate(SH["not"]["paras"], 1): m = re.match(r"\*\*(.+?)\*\*\s*(.*)$", p); R.append([SH["not"]["title"], i, "", "", m.group(1) if m else "", plain(m.group(2) if m else p), refs(p)])
    R.append([SH["heal"]["title"], 0, "", "", "Introduction", SH["heal"]["intro"], ", ".join(SH["heal"]["verses"])])
    for i, s in enumerate(SH["heal"]["steps"], 1): R.append([SH["heal"]["title"], i, "", "", s["t"], s["x"], refs(s["x"])])
    for i, p in enumerate(SH["heal"]["prayers"], 1): R.append([SH["heal"]["prayers_title"], i, "", "", p["t"], "", p["r"]])
    return R
def united_rows():
    """'A sound heart is a united heart' (Dec 22 2026): Claude's draft from Chapters 24, 25, 26 and 31. The chamber rows on the page are the master's own tabs and are not repeated here."""
    U = L("sound_heart_united.json"); R = [["Section", "Order", "Heading", "Text", "Verses", "Opens in the app"]]
    R.append([U["title"], 0, "Lead", plain(U["lead"]), ", ".join(U["verses"]), ""])
    n = 0
    for key in ("paras", "after", "whole"):
        for p in U[key]: n += 1; h, x = re.match(r"\*\*(.+?)\*\*\s*(.*)$", p).groups(); R.append([U["title"], n, h, plain(x), refs(x), ""])
    for i, pic in enumerate(U["pics"], 1): R.append(["Pictures", i, f"Chapter {pic['ch']}", pic["cap"], "", "#ap-" + pic["id"]])
    R.append([U["voices"]["title"], 0, "Introduction", U["voices"]["intro"], "", ""]); R.append([U["voices"]["title"], 1, "Close", U["voices"]["close"], "", ""])
    R.append([U["move"]["title"], 0, "Introduction", plain(U["move"]["intro"]), "", ""])
    for i, st in enumerate(U["move"]["steps"], 1): R.append([U["move"]["title"], i, st["t"], st["x"], refs(st["x"]), ", ".join("#" + l[0] for l in st["links"])])
    for i, q in enumerate(U["ask"]["qs"], 1): R.append([U["ask"]["title"], i, "", q, "", ""])
    return R
def lesson_rows():
    """The twelve lessons as the app shows them (the document Ramsey supplied on Dec 22 2026, after the importer's two rules)."""
    S = L("sound_heart_lessons.json"); R = [["Lesson ID", "Order", "Lesson title", "Kind", "Text"]]; tx = lambda t: re.sub(r"⟦([^|⟧]+)\|([^⟧]+)⟧", r"\1 <\2>", plain(t))
    for x in S["lessons"]:
        n = 0
        for b in x["blocks"]:
            n += 1
            if "p" in b or "h" in b or "prayer" in b: k = next(iter(b)); R.append([x["id"], n, x["title"], {"p": "Paragraph", "h": "Heading", "prayer": "Prayer"}[k], tx(b[k])])
            elif "ol" in b: R.append([x["id"], n, x["title"], "Numbered steps", "\n".join(f"{i}. {tx(t)}" for i, t in enumerate(b["ol"], 1))])
            elif "table" in b: R.append([x["id"], n, x["title"], "Table", "\n".join(" | ".join(tx(c) for c in r) for r in [b["table"]["head"]] + b["table"]["rows"])])
            elif "pairs" in b: R.append([x["id"], n, x["title"], "Table (diseases, virtues, response)", "\n".join(f"{', '.join(d + ' ' + DIS[d] for d in r['dis'])}{' (' + r['note'] + ')' if r['note'] else ''} | {', '.join(str(v) + ' ' + VIRT[v] for v in r['virtues'])} | {tx(r['response'])}" for r in b["pairs"])])
        if x["practice"]: R.append([x["id"], n + 1, x["title"], "Practice", tx(x["practice"])])
    return R
def day_rows():
    R = [["Day", "Title", "Video ID", "Length", "Chapters (start · title)", "Before you begin", "Carry these lessons", "Hold this verse", "Ask yourself", "Practice today", "Companion prompt",
          "Shaping the heart: lead", "Virtues to practice (# name: line)", "Patterns to watch for (ID name: line)", "Ponder", "Toward a sound heart"]]
    for d in DAYS:
        h = DH[str(d["day"])]
        R.append([d["day"], d["title"], d["video"], d["listen"], "\n".join(f"{s['start']} · {s['title']}" for s in d["segments"]), d["before_you_begin"], "\n".join(f"{l['title']}. {l['text']}" for l in d["lessons"]),
                  (d["verse_text"] + " " + d["verse_ref"]).strip(), "\n".join(d["questions"]), d["practice"] + (" After the ten days: " + d["after"] if d.get("after") else ""), d["prompt"], h["lead"],
                  "\n".join(f"{n} {VIRT[n]}: {t}" for n, t in h["virtues"]), "\n".join(f"{i} {DIS[i]}: {t}" for i, t in h["diseases"]), "\n".join(h["ponder"]), h["sound"]])
    return R
def rec_rows():
    R = [["Recording", "Where in the app", "Video ID", "Length", "Chapters (start · length · title)", "About", "Reflection questions"]]
    for k, where in (("truths", "Entrusted → Seven Truths → Listen (#truths-listen); each truth's page plays its own chapter"), ("prayer", "Prayers → Prayers and passages to listen to, last, after Duʿāʾ Kumayl (#pl-closing); the prayer's words are shown to read along")):
        r = REC[k]; R.append([r["title"], where, r["video"], r["length"], "\n".join(f"{c['start']} · {c['length']} · {c['title']}" for c in r["chapters"]), "\n".join(r["about"]), "\n".join(r["questions"])])
    return R
README = [["Entrusted Companion: content added in the app on the evening of December 21, 2026, for the master knowledge base"], [""],
 ["Sound Heart expanded", "The Sound Heart entry (SH01), expanded at Ramsey's request: a fuller definition, why a sound heart matters, the Qur’an’s words for a sound heart and for a diseased heart, how a heart becomes tainted, what a diseased heart is not, how a heart is healed, and four prayers from the Qur’an. Drafted by Claude for review. Every verse was checked against the Qur’an text in the app (Saheeh International). No hadith is cited."],
 ["Day Guide", "Day 0 to Day 10: the new recordings and chapter times, Ramsey's revised guide (from his YouTube descriptions of Dec 21), and, new, Shaping the heart for each day. Columns L to P were drafted by Claude for review. Every disease named for a day is the opposite or the counterfeit of one of that day's virtues in Virtue Disease Links."],
 ["Companion Recordings", "The Seven Truths and Declaration, and the Entrusted Closing Prayer: where each sits in the app, and its chapters."],
 ["Study guide rule", "How every Qur’an study guide now teaches its virtue and the diseases beside it. It adds no new wording: it is built from columns the master already has."], [""],
 ["Status", "Columns marked as drafted by Claude are an editorial draft, not reviewed content. Suggested Content status for the master: “Draft for review, Dec 21 2026”."],
 ["IDs", "No ID was added or changed. Virtues keep 1 to 40, diseases D01 to D40, the Sound Heart SH01."]]
RULE = [["Part of the block", "Where it comes from in the master", "What the app shows"],
 ["The virtue this passage practices", "Qur’an Study → Study virtue; Lessons → English, Arabic, Definition", "The virtue's name and definition, linking to its lesson"],
 ["What stands against it", "Virtue Disease Links, role opposite; The Forty Diseases → What it says", "Up to three diseases, each with its voice line, linking to its lesson"],
 ["What can pass for it", "Virtue Disease Links, role counterfeit; The Forty Diseases → What it says", "Up to two diseases, each with its voice line"],
 ["Ponder as you read", "Virtues → the virtue's question; the first opposite disease's lesson question", "Two questions, each with a Write button that opens a new entry"],
 ["Lessons that open a verse of this surah", "Disease lessons whose Qur’an anchor or cited verses fall in the surah", "Those lessons, with the verse"],
 ["The caution", "App Integration → Qur’an Study", "“A link for study. A surah does not diagnose anyone, and neither does this app.”"]]
def sheet(wb, name, rows, widths, first=False):
    ws = wb.active if first else wb.create_sheet(); ws.title = name
    for r in rows: ws.append(r)
    for row in ws.iter_rows():
        for c in row: c.font = Font(name="Arial", size=10, bold=(c.row == 1)); c.alignment = Alignment(wrap_text=True, vertical="top")
    for c in ws[1]: c.fill = PatternFill("solid", fgColor="E6E8D5")
    for i, w in enumerate(widths): ws.column_dimensions[chr(65 + i)].width = w
    ws.freeze_panes = "A2"; return ws
if __name__ == "__main__":
    wb = Workbook()
    sheet(wb, "Read me", README, [26, 120], True)
    sheet(wb, "Sound Heart expanded", sound_rows(), [30, 7, 20, 22, 30, 90, 24])
    sheet(wb, "Sound Heart united", united_rows(), [34, 7, 34, 100, 22, 30])
    sheet(wb, "Sound Heart lessons", lesson_rows(), [12, 7, 40, 22, 130])
    sheet(wb, "Day Guide", day_rows(), [5, 26, 14, 8, 40, 40, 70, 34, 44, 50, 44, 50, 60, 60, 44, 44])
    sheet(wb, "Companion Recordings", rec_rows(), [30, 50, 14, 8, 54, 70, 44])
    sheet(wb, "Study guide rule", RULE, [34, 60, 60])
    wb.save(sys.argv[1]); print(sys.argv[1], {ws.title: ws.max_row for ws in wb})
    if len(sys.argv) > 2: json.dump({"sound": sound_rows(), "days": [[r[0], r[1]] + r[11:] for r in day_rows()]}, open(sys.argv[2], "w", encoding="utf-8"), ensure_ascii=False)
