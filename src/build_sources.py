#!/usr/bin/env python3
"""Build public/data/figures.json and public/data/hadith.json from the master sheet (Astra's release EL-2026.12.25.3, read Dec 25 2026).

Run from the repo root, after build_kbtabs.py and build_lectures.py:   python3 src/build_sources.py

figures.json  The people the talks, prayers and occasions are ABOUT (tabs "Faith Figures" and "Figure Studies"): prophets (P..), the
              Imams (I..), companions (C..) and members of the Prophet's household (F..). A figure is a subject, never a credit: nobody is
              followed and no notice is sent because a talk is about someone. Its own namespace: figure C01 is not creator C001.
              A study (36 of the 63) is kept only when its Review state is approved. The "further reading and differences" part of a study
              has its own access mode and is offered by choice.
hadith.json   "Hadith Concordance": each report cited in the book or the app, with the source it was cited from and a related source from
              the other tradition (Sunni Sources, Shia Sources), how they relate, and the limits of the comparison, in the sheet's own words.
              Only rows whose Use gate is approved are kept; a row marked redirect is only an old ID that points to a new one.
              "Hadith Uses": where each is cited (a virtue, a disease, a chapter of the book, an occasion, a rule of the calendar, a study…).
              The comparison is study material. It never says two chains are the same report, and the app never writes one of its own.
"""
import json, os, re
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
T = json.load(open(os.path.join(HERE, "content/kb/knowledge_base_tabs.json"), encoding="utf-8"))
clean = lambda s: re.sub(r"[ \t]+", " ", str(s or "")).strip()
semi = lambda s: [clean(x) for x in str(s or "").split(";") if x.strip() and clean(x).lower() != "none"]
web = lambda u: u if re.match(r"^https://[^\s\"<>]+$", clean(u)) else ""
nums = lambda s: [int(x) for x in re.findall(r"\d+", str(s or ""))]
def table(name):
    t = T.get(name) or [[]]
    if not t or not t[0]: return []
    h = [clean(x) for x in t[0]]
    return [dict(zip(h, [clean(c) if "\n" not in str(c) else str(c).strip() for c in r] + [""] * (len(h) - len(r)))) for r in t[1:] if r and clean(r[0])]
TR = ("shia", "sunni", "shared_quran", "muslim_shared", "editorial", "general", "other_tradition", "unclassified")
LEC = {x["id"] for x in json.load(open(os.path.join(ROOT, "public/data/lectures.json"), encoding="utf-8"))["list"]}
PRAY = {p["id"] for p in json.load(open(os.path.join(ROOT, "public/data/lectures.json"), encoding="utf-8")).get("prayers", [])}
VN = {int(r[0]) for r in T["Virtues"][1:] if r and r[0].strip().isdigit()}
DN = {r[1] for r in T["The Forty Diseases"][1:] if len(r) > 1 and re.match(r"D\d\d$", r[1])}

# ---- figures
# Dec 27 2026 (Astra's release EL-2026.12.27.1): QS.. are others the Qur'an speaks of (they replace the app's own Q01…Q07 of the night
# before, which the sheet took in), H.. are Muslim contributors through history.
ROLE = lambda fid: "quran" if fid.startswith("QS") else {"P": "prophet", "I": "imam", "C": "companion", "F": "household", "H": "history"}[fid[0]]
figs = []
for r in table("Faith Figures"):
    fid = r["Figure ID"]; assert re.match(r"^([PICFH]|QS)\d\d$", fid), fid
    figs.append({"id": fid, "kind": ROLE(fid), "name": r["Display name"], "ar": r.get("Arabic", ""), "alias": [clean(a) for a in r.get("Search aliases", "").split(",") if a.strip()],
                 "roles": semi(r.get("Roles")), "order": (nums(r.get("Imam order")) or [0])[0], "pass": r.get("Study passage", ""), "purl": web(r.get("Study URL")),
                 "virtues": [n for n in nums(r.get("Virtue IDs")) if n in VN], "diseases": [d for d in re.findall(r"D\d\d", r.get("Disease IDs", "")) if d in DN], "q": r.get("Study question", "")})
# Dec 26 2026 (night): people the Qur'an speaks of who are not in the sheet yet (Q..), Maryam moved beside them, and English names.
# src/content/figures_extra.json is Claude's draft for Ramsey and Astra; a row that reaches the sheet under the same name wins.
EXTRA = json.load(open(os.path.join(ROOT, "src/content/figures_extra.json"), encoding="utf-8"))
OLD = {}   # an ID the app used before the sheet had the person: a pin, a bookmark or a shared link made with it still opens
for x in EXTRA["figs"]:
    assert re.match(r"^Q\d\d$", x["id"]) and re.match(r"^\d+:\d+(-\d+)?$", x["pass"]), x
    same = next((f for f in figs if f["name"].lower() == x["name"].lower()), None)
    if same:
        OLD[x["id"]] = same["id"]
        if not same["roles"] or all(re.match(r"^Qur’anic (figure|group)", r_) for r_ in same["roles"]): same["roles"] = x.get("roles", []) or same["roles"]   # the line under the name says who they are, not only that the Qur'an names them
        continue
    ch, vs = x["pass"].split(":")
    figs.append({"id": x["id"], "kind": "quran", "name": x["name"], "ar": x.get("ar", ""), "alias": x.get("alias", []), "roles": x.get("roles", []), "order": 0,
                 "pass": x["pass"], "purl": f"https://quran.com/{ch}/{vs}", "virtues": [], "diseases": [], "q": ""})
for f in figs:
    if f["id"] in EXTRA["kind"]: f["kind"] = EXTRA["kind"][f["id"]]
    if EXTRA["en"].get(f["id"]): f["en"] = EXTRA["en"][f["id"]]
FID = {f["id"]: f for f in figs}; assert len(FID) == len(figs)
n_st = 0
for r in table("Figure Studies"):
    f = FID.get(r["Figure ID"])
    if not f: continue
    # Dec 27 2026, afternoon (EL-2026.12.27.5; Ramsey: "expand on all the pages to have a better life and setting intro… Display the complete
    # expanded biography in the Life and Setting section above Stories From This Life. Preserve paragraph breaks… Do not truncate or summarize").
    # Column D is every life's biography now (Lives of Faith column G repeats it, by Figure ID). It is shown for all 92, whole, with its
    # paragraphs. The rest of a study (what to look for, the further reading) still waits for the sheet's approval; rvl marks a biography
    # whose row is still in editorial review, and the page says so.
    life = re.sub(r"[ \t]+\n", "\n", str(r.get("Life and historical setting", "") or "")).strip()
    if life: f["life"] = re.sub(r"\n{3,}", "\n\n", life)
    if life and r.get("Review state", "").lower() != "approved": f["rvl"] = 1
    if r.get("Review state", "").lower() != "approved": continue
    tr = r.get("Profile tradition", "").lower() or "unclassified"; mtr = r.get("Further reading tradition", "").lower() or tr
    assert tr in TR and mtr in TR, (f["id"], tr, mtr)
    urls = [web(r.get(k)) for k in ("Reading URL", "Second reading URL", "Further source URL", "Comparison URL")]; rtr = [x.lower() for x in semi(r.get("Reading traditions"))]
    links = [{"u": u, "tr": (rtr[i] if i < len(rtr) and rtr[i] in TR else ""), "more": i >= 2} for i, u in enumerate(urls) if u]   # the last two belong to the further reading
    f["study"] = {"title": r.get("Study title", ""), "look": r.get("What to look for", ""), "more": r.get("Further reading and differences", ""),
                  "path": semi(r.get("Study path • event IDs")), "other": semi(r.get("Other event IDs")), "res": [x for x in semi(r.get("Resource IDs")) if x in LEC], "pray": [x for x in semi(r.get("Prayer IDs")) if x in PRAY],
                  "pass": r.get("Study passage", ""), "purl": web(r.get("Study URL")), "q": r.get("Study question", ""), "tr": tr, "mtr": mtr, "topics": semi(r.get("Topic tags")),
                  "acc": r.get("Access mode", "").lower() or "standard", "macc": r.get("Further reading access", "").lower() or "opt_in", "links": links, "mfigs": [x for x in semi(r.get("Further figure IDs")) if x in FID]}
    n_st += 1
json.dump({"v": "EL-2026.12.27.5", "figs": figs, "old": OLD}, open(os.path.join(ROOT, "public/data/figures.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print(f"{len(figs)} figures ({sum(f['kind'] == 'prophet' for f in figs)} prophets, {sum(f['kind'] == 'imam' for f in figs)} Imams, {sum(f['kind'] == 'companion' for f in figs)} companions, {sum(f['kind'] == 'household' for f in figs)} of the household), {n_st} with a study; figures.json {os.path.getsize(os.path.join(ROOT, 'public/data/figures.json')):,} bytes")

# ---- hadith compared
REL = {"shared_theme", "close_motif", "ethics", "difference", "shared_image", "later_citation", "juristic", "devotional", "citation_issue", "no_match"}
refs, alias = {}, {}
rows = table("Hadith Concordance")
for r in rows:
    rid = r["Reference ID"]; gate = r.get("Use gate", "").lower()
    if gate == "redirect":
        tgt = next((x["Reference ID"] for x in rows if x.get("Use gate", "").lower() == "approved" and x.get("Cited locator") == r.get("Cited locator")), ""); assert tgt, ("a redirect with no target", rid); alias[rid] = tgt; continue
    if gate != "approved": continue
    o = {"sunni_source": "sunni", "shia_source": "shia"}.get(r.get("Origin", "").lower()); rel = r.get("Relationship", "").lower(); assert o and rel in REL, (rid, r.get("Origin"), rel)
    refs[rid] = {"t": r.get("Teaching", ""), "loc": r.get("Cited locator", ""), "o": o, "su": r.get("Sunni source", ""), "suu": web(r.get("Sunni URL")), "sh": r.get("Shia Sources", ""), "shu": web(r.get("Shia URL")), "rel": rel,
                 "ev": r.get("Evidence note", ""), "how": r.get("How they relate", ""), "lim": r.get("Limits and review", ""), "q": r.get("Qur’an lens", ""), "v": [n for n in nums(r.get("Virtue IDs")) if n in VN], "sup": web(r.get("Supplement URL"))}
uses = {"virtue": {}, "disease": {}, "chapter": {}, "event": {}, "rule": {}, "study": {}, "figure": {}, "talk": {}, "prayer": {}}
def put(kind, key, rid):
    rid = alias.get(rid, rid)
    if rid in refs and rid not in uses[kind].setdefault(str(key), []): uses[kind][str(key)].append(rid)
lost = 0
for u in table("Hadith Uses"):
    loc = u.get("Location", ""); rec = u.get("Chapter or record", ""); rid = u.get("Reference ID", ""); tab = re.sub(r"(!.*| ¶.*)$", "", loc)
    if alias.get(rid, rid) not in refs: lost += 1; continue
    if tab == "Book": m = re.match(r"^Ch (\d+)$", rec); m and put("chapter", int(m.group(1)), rid)
    elif tab in ("Virtues", "Lessons", "Go deeper", "Virtue connections"): rec.isdigit() and put("virtue", int(rec), rid)
    elif tab in ("Disease Lessons", "Diseases Master IDs"): re.match(r"^D\d\d$", rec) and put("disease", rec, rid)
    elif tab in ("Reviewed References", "Source Register"): m = re.search(r"D\d\d", rec); m and put("disease", m.group(0), rid)
    elif tab == "Islamic Events": put("event", rec, rid)
    elif tab == "Islamic Calendar": put("rule", rec, rid)
    elif tab == "Qur’an Study": put("study", rec, rid)
    elif tab == "Figure Studies": put("figure", rec, rid)
    elif tab == "Lectures to Learn": put("talk", rec, rid)
    elif tab == "Content Filters": m = re.match(r"^prayer:(.+)$", rec); m and put("prayer", m.group(1), rid)
json.dump({"v": "EL-2026.12.25.3", "refs": refs, "alias": alias, "uses": uses}, open(os.path.join(ROOT, "public/data/hadith.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print(f"{len(refs)} reports compared ({sum(r['o'] == 'sunni' for r in refs.values())} cited from Sunni Sources, {sum(r['o'] == 'shia' for r in refs.values())} from Shia Sources), {len(alias)} old IDs redirected; cited on {len(uses['virtue'])} virtues, {len(uses['disease'])} diseases, {len(uses['chapter'])} chapters, {len(uses['event'])} occasions, {len(uses['rule'])} calendar rules; {lost} uses of a record that is not kept; hadith.json {os.path.getsize(os.path.join(ROOT, 'public/data/hadith.json')):,} bytes")
