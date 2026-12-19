#!/usr/bin/env python3
"""Build src/content/appendix_pages.json: the Visuals, Frameworks and Sources pages of the Appendix.

Usage:  python3 src/build_appendix.py path/to/manuscript.md src/content/appendix_pages.json
The first file is the manuscript exported from Google Docs as .docx and turned into Markdown with
  pandoc manuscript.docx -t gfm --wrap=none -o manuscript.md
It is never kept in this repository. The text of each page ("body") is copied from it word for word.
What is written inside each picture ("words") is typed in this file, from the pictures themselves, so it can be
read on a phone and found by search: when a picture changes in the book, change its words here too.
The pictures are saved by hand into public/appendix/ (<id>.webp, about 1500 px wide, and t-<id>.webp, 200 x 160).
After running this, run  python3 src/build.py  (it stops if a page names anything the app never draws on).
"""
import json, re, sys

MS = open(sys.argv[1], encoding="utf-8").read().split("\n")
OUT = sys.argv[2]

def clean(t):
    t = t.replace('<span dir="rtl">ﷺ</span>', "ﷺ").replace("<u>", "").replace("</u>", "")
    t = re.sub(r"\[([^\]]+)\]\(#chapter-(\d+)[^)]*\)", r"[\1](ch:\2)", t)          # a chapter of the book
    t = re.sub(r"\[(\d{1,3}:\d{1,3}(?:[–-]\d{1,3})?)\]\(https?://[^)]*quran\.com[^)]*\)", lambda m: f"[{m.group(1)}](v:{m.group(1)})", t)  # a verse
    t = t.replace("\\|", "|").replace("\\!", "!")
    t = re.sub(r" \(\*(\d{4})\)", r"* (\1)", t)   # "*The Obstacle Is the Way (*2014)" in the export
    return re.sub(r"\s+", " ", t).strip()

def find(prefix, start=0):
    for i in range(start, len(MS)):
        if MS[i].startswith(prefix): return i
    raise SystemExit("not found: " + prefix)

def paras(a, b):
    """paragraphs, quotes, lists and pipe tables between two line numbers"""
    out, i = [], a
    while i < b:
        l = MS[i].rstrip()
        if not l.strip() or l.startswith("#") or l.startswith("<img") or re.match(r"^</?(table|colgroup|col|thead|tbody|tr|th|p)\b", l.strip()): i += 1; continue
        if l.startswith("|"):
            rows = []
            while i < b and MS[i].startswith("|"):
                if not re.match(r"^\|[-| ]+\|$", MS[i]): rows.append([clean(c).replace("**", "") for c in MS[i].strip().strip("|").split("|")])
                i += 1
            out.append({"table": {"head": rows[0], "rows": rows[1:]}}); continue
        if l.startswith(">"):
            q = []
            while i < b and MS[i].startswith(">"):
                t = clean(MS[i].lstrip("> ")).strip("*")
                if t: q.append(t)
                i += 1
            out.append({"quote": q}); continue
        if l.startswith("- "):
            items = []
            while i < b and (MS[i].startswith("- ") or (not MS[i].strip() and i + 1 < b and MS[i + 1].startswith("- "))):
                if MS[i].strip(): items.append(clean(MS[i][2:]))
                i += 1
            out.append({"list": items}); continue
        out.append({"p": clean(l)}); i += 1
    return out

V = find("## Visuals and Charts"); F = find("## Frameworks", V); G = find("## Glossary of Terms", F)
N = find("## A Note on Sources and Traditions", G); NI = find("### The Islamic sources I draw from", N); NO = find("### Other writers and voices", NI); END = find("# 10 Day Reading and Listening Guide", NO)
h = lambda t, s=V: find("### " + t, s)

pages = []
def page(**k): pages.append(k)
IMG = lambda name, w, hh, alt: {"img": name + ".webp", "iw": w, "ih": hh, "alt": alt}

# ---------------- Visuals: the appendix's "Visuals and Charts" ----------------
A = "Appendix · Visuals and Charts"
page(id="trust", sec="visuals", frm=A, title="What Is the Trust?", pic="The Trust · The Trusts · Entrusted Living",
     sum="The Trust, the trusts, and Entrusted Living: one responsibility, what God has placed in my care, and how I carry both.",
     body=paras(h("What Is the Trust?") + 1, h("What Is Mine to Carry")) + [IMG("trust", 1449, 2048, "The Trust, the trusts and Entrusted Living, drawn as three boxes one under another. The words are written out below.")],
     words=[{"p": "*one responsibility, many entrusted domains, one faithful way of carrying them*"},
            {"h": "The Trust"}, {"p": "*My God-given moral agency*"}, {"list": ["to know", "to intend", "to choose", "to act", "to restrain", "to repent", "to return"]},
            {"p": "*Our capacities differ and can change. God knows what each person can carry.*"},
            {"h": "The trusts"}, {"p": "*what God has placed in my care*"}, {"list": ["Body", "Time", "Mind & Abilities", "Relationships", "Wealth", "Work", "Influence", "Opportunities & Circumstances", "The Earth"]},
            {"p": "*These differ from person to person. Each is carried within the capacity God gives.*"},
            {"h": "Entrusted Living"}, {"p": "*How I carry both*"}, {"list": ["Honest intention", "Faithful character", "Sincere effort", "Released outcomes"]},
            {"p": "I answer for how I carry what belongs to God."},
            {"quote": ["Life is a trust, not a verdict.", "The Trust is my responsibility before God.", "The trusts are what He places in my hands.", "Entrusted Living is how I carry both."]}])

page(id="ledger", sec="visuals", frm=A, title="What Is Mine to Carry and What Belongs to God", pic="The Trust Ledger",
     sum="The Trust Ledger: what was placed in my hands, and what never was.",
     body=[IMG("ledger", 1500, 1337, "The Trust Ledger: two columns, Mine to Carry and Not Mine to Author. The words are written out below.")],
     words=[{"p": "*What was placed in my hands — and what never was*"},
            {"h": "Mine to carry"}, {"p": "*I am responsible for every line in this column.*"},
            {"pairs": [["My intention", "Why I am doing this, and for whom"], ["My effort", "The honest, full, unglamorous attempt"], ["My character", "Who I am becoming while I do it"], ["My attention", "Where this hour actually goes"], ["The people in my care", "How I treat them, not who they become"], ["This moment", "The only place a faithful response can be made"]]},
            {"h": "Not mine to author"}, {"p": "*I cannot guarantee these outcomes. I remain responsible for my choices and their effects.*"},
            {"pairs": [["The outcome", "Whether any of it works"], ["Other people’s choices", "What they do with what I gave them"], ["The result", "The number, the ruling, the response"], ["Recognition", "Whether anyone ever knows it was me"], ["The hour of my death", "When the trust is called back"], ["The reach of what I plant", "Which season it fruits, and for whom"]]},
            {"quote": ["Almost everything that has ever cost me sleep lives in the right-hand column.", "Draw your own before you read further. Ten minutes. It will embarrass you."]},
            {"p": "**Man will have nothing but what he strives for** (53:39)."}, {"p": "**To God belongs the command, before and after** (30:4)."}])

page(id="unproving", sec="visuals", frm=A, title="Unproving Mindset and the Growth Mindset", pic="The Unproving Mindset",
     sum="The fixed and growth mindsets beside the proving and unproving mindsets: what changes when worth is no longer the thing being tested.",
     body=[IMG("unproving", 1191, 1321, "The Unproving Mindset: Dweck’s fixed and growth mindsets above, the proving and unproving mindsets below. The words are written out below.")],
     words=[{"p": "*what changes when worth is no longer the thing being tested*"},
            {"h": "Dweck on developing ability"},
            {"table": {"head": ["Fixed mindset", "Growth mindset"], "rows": [["*my ability is what it is*", "*my ability can develop*"], ["Avoids challenge", "Seeks challenge"], ["Effort means I lack talent", "Effort is how I grow"], ["Feedback threatens me", "Feedback makes me better"]]}},
            {"p": "*Dweck’s work helps me understand how ability develops. Entrusted Living asks what I am asking achievement to prove about my worth.*"},
            {"h": "Entrusted Living on receiving worth"},
            {"table": {"head": ["", "Proving mindset", "Unproving mindset"], "rows": [["", "rests in fear", "rests in gratitude"], ["The question", "What will this prove about me?", "What has God entrusted me to do?"], ["The outcome", "a verdict on my worth", "information, and His to author"], ["A failure", "threatens who I am", "teaches; it cannot rewrite me"], ["So I", "hide mistakes, avoid hard feedback", "own mistakes, seek correction"], ["And rest", "must be earned — later, never now", "is already permitted"]]}},
            {"quote": ["A growth mindset says my ability can develop.", "An unproving mindset says my worth was never the thing being developed."]},
            {"p": "*I still strive with everything I have. I simply no longer need the result to tell me that I am enough.*"}])

mz = h("The Mīzān and the Heart Behind the Deed")
page(id="mizan", sec="visuals", frm=A, title="The Mīzān and the Heart Behind the Deed", pic="The Mīzān",
     sum="The scale: the same deed weighed two ways, by the intention behind it.",
     body=[IMG("mizan", 1500, 1683, "The Mīzān: a scale holding the same deed twice, one given for the Face of God and one given to be seen by people. The words are written out below.")] + [{"note": b["p"].strip("*")} for b in paras(mz + 1, h("Prophetic Patterns"))],
     words=[{"p": "*the same deed, weighed two ways*"}, {"p": "**“We place the scales of justice for the Day of Resurrection, so no soul will be treated unjustly at all”** (21:47)."},
            {"table": {"head": ["The same deed", "The same deed"], "rows": [["*$1,000 given in charity*", "*$1,000 given in charity*"], ["for the Face of God", "to be seen by people"], ["**Heavy**", "**Sincerity at risk**"], ["sincerity is weight · God-consciousness is weight · love is weight", "Only God knows the full intention and weight of this deed."]]}},
            {"quote": ["Deeds and intentions matter.", "Their full weight is known to God."]},
            {"h": "And intention is weighed on its own"},
            {"pairs": [["Intended + done", "the deed and the heart behind it: carries weight"], ["Intended, never done", "the good you meant and could not do: carries weight"], ["Mixed or unclear intention", "I examine my motives and remain responsible for my actions."]]},
            {"p": "*Actions are by intentions, and every person will have only what he intended. Not even the weight of a mustard seed is lost.*"}])

# the three-column table is an HTML table in the export; it is typed here from the manuscript's own cells
pp = h("Prophetic Patterns of the Pulls of the Heart"); pl = h("Performance Living Compared")
tail = [b for b in paras(pp + 1, pl) if "p" in b and (b["p"].startswith("The question I carry") or b["p"].startswith("In the Bible"))]
assert len(tail) == 2, tail
page(id="patterns", sec="visuals", frm=A, title="Prophetic Patterns of the Pulls of the Heart", pic="",
     sum="The four pulls of the heart (desire, wealth, power, validation) and the peoples and prophets whose stories show each one.",
     body=[{"table": {"head": ["Chamber", "People and prophet", "What the story shows"], "rows": [
            ["Desire — \"I want it\"", "Lūṭ (Lot) and his people", "When desire is enthroned above every limit, it consumes even the dignity of the guest at your own door."],
            ["Wealth — \"I need enough to be secure\"", "Shuʿayb and the people of Madyan; Qārūn", "Shuʿayb called his people away from cheating in weights and measures. Qārūn credited his wealth to his own knowledge. Both stories ask what happens when provision displaces the Provider."],
            ["Power — \"I need control to be safe\"", "Pharaoh; The people of ʿĀd", "Pharaoh trusted a power that could not save him. The people of ʿĀd asked, **who is greater than us in power?** (41:15)."],
            ["Validation — \"I need them to approve of me\"", "Ibrāhīm (Abraham) among his people", "He resisted his people’s idols and was thrown into the fire (21:68–69). Their approval could not decide whom he worshipped."]]}}] + tail, words=[])
for r in pages[-1]["body"][0]["table"]["rows"]:
    for cell in r:
        hay = re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", " ".join(MS[pp:pl])))
        for part in re.split(r"; | \(", cell.replace("**", "")): assert re.sub(r"\s+", " ", part)[:36] in hay, (cell, part)

page(id="performance", sec="visuals", frm=A, title="Performance Living Compared with Entrusted Living", pic="Life as Verdict · Life as Trust",
     sum="Life as verdict beside life as trust: the same life, read two entirely different ways.",
     body=[IMG("performance", 1500, 1136, "Life as Verdict and Life as Trust, compared line by line. The words are written out below.")] + paras(pl + 1, F),
     words=[{"p": "*the same life, read two entirely different ways*"},
            {"table": {"head": ["", "Performance Living · life as verdict", "Entrusted Living · life as trust"], "rows": [["Outcome", "What does this say about me?", "Information · consequence"], ["Failure", "Shame — a threat to who I am", "Learn · repair · return"], ["Success", "Temporary proof", "Gratitude"], ["Effort", "Proving", "Faithfulness"], ["Other people", "An audience", "Entrusted relationships"], ["The future", "An arrival I must reach", "Released to God"], ["Identity", "Constructed, and defended", "Received"], ["Peace", "Postponed", "A gift, as God wills"]]}},
            {"quote": ["I can stop asking circumstances to prove my worth,", "and still change what needs care."]},
            {"p": "*Two people can build the same company, raise the same children, give the same amount.* ***The action is identical. The center is not.***"}])

# ---------------- Visuals: the pictures inside the chapters ----------------
def sent(start_text, n=1):
    i = next(k for k, l in enumerate(MS) if l.startswith(start_text)); return [{"p": clean(MS[j])} for j in range(i, i + 40) if MS[j].strip() and not MS[j].startswith("<img")][:n]
c6 = next(l for l in MS if "The visual below sets the two rooms side by side" in l)
page(id="courtroom", sec="visuals", frm="Chapter 6 · The Classroom of Life", ch=6, title="The Courtroom and the Classroom", pic="The Courtroom · The Classroom",
     sum="Two rooms side by side: life as a verdict on me, with me at the center, and life as a trust from God, with God at the center.",
     body=[{"p": clean(re.sub(r"<img[^>]*>", "", c6))}, IMG("courtroom", 1500, 649, "The courtroom, with me at the center, and the classroom, with God at the center, and the turn between them. The words are written out below.")],
     words=[{"table": {"head": ["The courtroom", "The classroom"], "rows": [["*Life as a verdict on me*", "*Life as a trust from God*"], ["The arrival myth · Performance Living", "The Trust · Entrusted Living"], ["*Where I was trying to prove myself.*", "*The rest of this book is how you get here.*"], ["Prove · Perform · Control · Compare", "Receive · Respond · Release · Return"], ["**Me** at the center", "**God** at the center"], ["*Driven by fear and pride*", "*Drawn by gratitude, humility and love*"], ["Exhaustion. A divided heart. Peace postponed.", "Peace. A unified heart. Love, moving outward."]]}},
            {"h": "The turn begins here"},
            {"pairs": [["Recognize", "What is happening. What I am feeling. Who I have been trying to be."], ["Bismillah", "I begin in the name of God. Not in my own."]]},
            {"p": "*the heart turns*"}, {"p": "worth received · the trust accepted · outcomes released · return welcomed"}])

page(id="test", sec="visuals", frm="Chapter 11 · Why Does God Test Us?", ch=11, title="The Test Is Not the Verdict", pic="The Test Is Not the Verdict",
     sum="The test, the common mistake, and the verdict: life reveals, forms and confronts us; it does not finally judge us.",
     body=sent("The diagram that follows separates the three things") + [IMG("test", 1449, 2048, "The Test Is Not the Verdict: the test, the common mistake, and the verdict, one under another. The words are written out below.")],
     words=[{"p": "*Life reveals, forms, and confronts us. It does not finally judge us.*"},
            {"h": "The test"}, {"p": "*The conditions of life in which faithfulness is revealed.*"}, {"list": ["Abundance", "Restriction", "Ease", "Hardship", "Praise", "Criticism", "Success", "Failure", "Health & Illness"]},
            {"p": "*All of them are conditions inside the examination of life.*"},
            {"h": "The common mistake"}, {"p": "If I prosper, I think I am approved."}, {"p": "If I struggle, I think I am condemned."}, {"p": "***But conditions are not the final ruling.***"},
            {"h": "The verdict"}, {"p": "*God’s final judgment — not mine, not the world’s, not this moment’s.*"}, {"list": ["Intentions unveiled", "Deeds weighed", "Justice complete", "Mercy decisive"]},
            {"p": "*The verdict belongs to God alone.*"},
            {"quote": ["Abundance is not acquittal. Hardship is not condemnation.", "Life is the test.", "The verdict comes from God."]},
            {"p": "**When his Lord tests him and honours him... and when He tests him and restricts his provision** (89:15–16)."}])

page(id="pattern", sec="visuals", frm="Chapter 24 · The Heart Needs Alignment", ch=24, title="The Pattern Beneath My Performance", pic="The Pattern Beneath My Performance",
     sum="What we feel on the surface, the divided heart beneath it, and realignment: the center returned to God.",
     body=sent("My symptoms were real: anxiety, depression") + [IMG("pattern", 1500, 739, "The Pattern Beneath My Performance, in three steps: what we feel, the divided heart, and realignment. The words are written out below.")],
     words=[{"p": "*How I came to understand the pulls within my own heart*"},
            {"h": "1 · What we feel"}, {"p": "*the surface we usually try to treat*"}, {"list": ["anxiety", "depression", "avoidance", "overworking", "can’t rest", "comparison", "shame", "need for control"]},
            {"p": "*This helped me understand my own suffering. It is not a diagnosis of yours.*"},
            {"h": "2 · A pattern I recognized in my life"}, {"p": "*a heart pulled among competing centers*"},
            {"pairs": [["Desire", "“I need to have it”"], ["Validation", "“I need their approval”"], ["Wealth", "“I need it to feel safe”"], ["Power", "“I need to control it”"]]},
            {"p": "**The divided heart**, *lived out as Performance Living:* ***“I must prove I am enough.”***"},
            {"h": "3 · Realignment"}, {"p": "*the center returned to God*"}, {"p": "**One center**: *the same four goods, each in its place beneath God*"},
            {"quote": ["Re-center the heart on God, and what we feel often begins to change with it, as God wills."]}])

page(id="chambers", sec="visuals", frm="Chapter 25 · Four Chambers, One Center", ch=25, title="Four Chambers, One Center", pic="",
     sum="The four chambers of the heart (desire, wealth, validation, power) around one center, God, with the outward and inward pulls.",
     body=[IMG("chambers", 1500, 1909, "A heart with four chambers, desire, wealth, validation and power, around one center: God. The words are written out below.")] + sent("The picture holds those four pulls around one center", 5),
     words=[{"p": "**God** · *one center*"},
            {"pairs": [["Desire", "“I want it.”"], ["Wealth", "“I need enough to be secure.”"], ["Validation", "“I need them to approve.”"], ["Power", "“I need control to be safe.”"]]},
            {"pairs": [["Outward", "fear · pride · arrogance · anger · retribution. *The chambers pull away from the center. The heart divides.*"], ["Inward", "gratitude · humility · forgiveness · mercy · love. *The chambers return to the center. The heart is unified.*"]]},
            {"quote": ["Who has the right to occupy the center?"]},
            {"p": "Not one of the four is evil. Each is a real good that God created and a life genuinely needs."}, {"p": "The problem is never the chamber. It is the direction of the pull."}])

page(id="equation", sec="visuals", frm="Chapter 27 · The Equation for Inner Peace", ch=27, title="The Equation for Inner Peace", pic="The Equation for Inner Peace",
     sum="Honest effort + surrendered outcomes + welcomed return = the unified heart, with inner peace and love as the fruit God grants.",
     body=[IMG("equation", 1500, 1425, "The Equation for Inner Peace: honest effort plus surrendered outcomes plus welcomed return equals the unified heart. The words are written out below.")] + sent("The equation begins above the three boxes"),
     words=[{"p": "*Living unproving — out of the courtroom, into the classroom*"},
            {"table": {"head": ["The courtroom", "The classroom"], "rows": [["**A self-constructed identity**", "**A received identity — your true self**"], ["*the performer*", "*God’s honored and entrusted servant*"], ["*proving · defend · await a verdict*", "*unproving · respond · learn · return*"]]}},
            {"p": "*leave: move authorship to God*"},
            {"h": "Inside the classroom of life"}, {"p": "*my part · God’s part · God’s mercy*"},
            {"table": {"head": ["Taqwā · Respond", "Tawakkul · Release", "Tawbah · Return"], "rows": [["**Honest Effort**", "**Surrendered Outcomes**", "**Welcomed Return**"], ["*within the capacity I am given*", "*what I cannot command*", "*whenever I drift*"], ["Tie the camel. Offer honest effort.", "Do what is yours. Entrust the outcome to God.", "Turn back to God. Repent and repair what you can."], ["***Care for the trust.***", "***Release control, not responsibility.***", "***Begin again in His mercy.***"]]}},
            {"h": "Tawḥīd · One center"}, {"p": "**The Unified Heart** · *one center · God*"}, {"p": "***In His name. Carry the trust. Release the rest. Return.***"},
            {"pairs": [["Inner Peace", "*the inward fruit*"], ["Love", "*the outward fruit*"]]},
            {"p": "*as God wills — the fruit is granted, never engineered*"},
            {"quote": ["Life is a trust, not a verdict. The classroom forms the soul. The verdict belongs to God."]}])

page(id="seven-truths", sec="visuals", frm="Appendix · The Entrusted Living Declaration", title="The Seven Truths", pic="The Seven Truths of Entrusted Living", go="truths",
     sum="The Seven Truths of Entrusted Living on one page, each beside its verse of al-Fātiḥah.",
     body=[IMG("seven-truths", 1246, 2048, "The Seven Truths of Entrusted Living on one page, each with its verse of al-Fātiḥah. They are written out on the Seven Truths page.")], words=[])

# ---------------- Frameworks ----------------
B = "Appendix · Frameworks"
f1 = h("The Whole Book in One Movement", F); f2 = h("Write Your Entrusted Purpose Statement", F); f3 = h("The Five Stages of Awakening to Reality", F)
page(id="movement", sec="frameworks", frm=B, title="The Whole Book in One Movement", sum="The journey of the book in ten steps, from a self-constructed identity to sharing what is entrusted as love.", body=paras(f1 + 1, f2), words=[])
page(id="purpose", sec="frameworks", frm=B, title="Write Your Entrusted Purpose Statement", sum="Three lines that name my orientation, my practice and my present responsibilities, and the questions for writing your own.", go="purpose", body=paras(f2 + 1, f3 - 1), words=[])
page(id="stages", sec="frameworks", frm=B, title="The Five Stages of Awakening to Reality", sum="Five stages, from self-centered striving to God-centered peace and love.", body=paras(f3 + 1, G), words=[])

# ---------------- Sources ----------------
C = "Appendix · A Note on Sources and Traditions"
page(id="sources-note", sec="sources", frm=C, title="A Note on Sources and Traditions", sum="How the book holds the Qur’an, the Torah and the Gospel, and people of other faiths.", body=paras(N + 1, NI), words=[])
page(id="sources-islamic", sec="sources", frm=C, title="The Islamic sources I draw from", sum="The Qur’an, the hadith collections, Nahj al-Balāgha and the other collections the book quotes.", body=paras(NI + 1, NO), words=[])
voices = paras(NO + 1, END)
LEFT_OUT = ("Yoga Mantras", "Meditation and Mindfulness")   # titles that name what the app never draws on; they stay in the book
for b in voices:
    if "list" in b:
        n = len(b["list"]); b["list"] = [x for x in b["list"] if not any(w in x for w in LEFT_OUT)]; assert n - len(b["list"]) == 2
page(id="sources-voices", sec="sources", frm=C, title="Other writers and voices", sum="The psychologists, philosophers, pastors and others the book learns from: witnesses, not the source.", body=voices, words=[])

for p in pages:
    assert p["body"], p["id"]
    for b in p["body"] + p["words"]:
        s = json.dumps(b, ensure_ascii=False)
        assert "<" not in s and "pm/media" not in s, (p["id"], s[:200])
json.dump({"about": "The Visuals, Frameworks and Sources of the book's appendix, and the pictures inside its chapters. 'body' is the manuscript's own text; 'words' writes out what is inside each picture so it can be read on a phone and searched. Marks: **bold**, *italic*, [text](https://…), [Chapter 13](ch:13), [5:8](v:5:8); verse numbers in brackets such as (41:15) open the verse.",
           "pages": pages}, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(len(pages), "pages →", OUT)
for p in pages: print(" ", p["sec"], p["id"], len(p["body"]), len(p["words"]))
