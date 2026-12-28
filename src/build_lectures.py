#!/usr/bin/env python3
"""Build public/data/lectures.json: the Talks module's shared list, from the master sheet's tab "Lectures to Learn"
(Ramsey, Dec 22 2026; the tab became a list of resources of every kind the same day: recordings, web pages, books, PDFs).

Run from the repo root:  python3 src/build_lectures.py     (after build_kbtabs.py)
Every word is the sheet's. A talk is found by its ID (L001 …); the order of the rows is the order the list opens in.
The sheet's "Module" decides the tab (Faith, Great Thinkers, Health, Other) and its "Resource type" decides how the talk
is shown: a YouTube video plays in the app's player; a website, web article, e-book or PDF is a card that opens the
publisher's page (and its file, when the sheet gives one).
A row is left out, and named when this runs, when
  - it is a video and the sheet says YouTube will not play it inside another page, or it has no video id;
  - it is not a video and has no https address;
  - its listing scope is not "Shared catalog" (a member's own talk lives on their profile, and a member's talk an admin
    made public comes from the server, never from this file);
  - its words name what the app never draws on (the BANNED list in build_kb.py: Ramsey's rule, "never mindfulness", no
    Buddhism). The sheet is not changed; the row waits there for Ramsey.
"Subcategory" (the chips above each list, and the admin page's choices) and "Audience" (Muslim, Christian, Jewish or
Universal: which faith a talk is first for) were added to the sheet on Dec 23 2026, and "Book day" (Day 0 to Day 10, or blank) after them; a row without a
subcategory takes its Category, and one without an audience is for everyone.
A playlist or a podcast (Resource type "YouTube playlist" or "Podcast show", Dec 23 2026) is one talk whose episodes the app reads
from its publisher's feed. The sheet's Content Schema says when: such a row is built only when every Creator ID on it has
"Auto feed allowed" = Yes in the tab Influencer Review; otherwise it is left out and named when this runs.
The virtue numbers, disease IDs, chambers and verses of each row are checked against the app's own lists.
The sheet's review columns are kept beside each talk, and its "Mapping basis" is shown on every talk's page: the links
to verses, virtues and diseases are the Entrusted team's, not the speaker's or the author's.
"""
import json, os, re
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
T = json.load(open(os.path.join(HERE, "content/kb/knowledge_base_tabs.json"), encoding="utf-8"))
QV = {(v[0], v[1]) for v in json.load(open(os.path.join(ROOT, "public/data/quran.json"), encoding="utf-8"))["verses"]}
VN = {int(r[0]) for r in T["Virtues"][1:] if r and r[0].strip().isdigit()}
DN = {r[1] for r in T["The Forty Diseases"][1:] if len(r) > 1 and re.match(r"D\d\d$", r[1])}
clean = lambda s: re.sub(r"[ \t]+", " ", str(s or "")).strip()
semi = lambda s: [clean(x) for x in str(s or "").split(";") if x.strip()]
MOD = {"Faith": "faith", "Great Thinkers": "thinkers", "Mind": "thinkers", "Health": "health", "Body": "health", "Other": "other"}   # Dec 24 2026: the tabs read Mind and Body; the sheet may say either
KIND = {"YouTube video": "yt", "Website": "site", "Web article": "article", "E-book": "ebook", "PDF document": "pdf",
        # kinds the feed can name and filter by, for rows added later (Ramsey, Dec 23 2026: "a reel, a podcast, a document")
        "YouTube playlist": "feed", "Podcast show": "feed", "Social video": "reel", "Social post": "post", "YouTube Short": "yt", "Podcast": "podcast", "Podcast episode": "podcast", "Audio podcast": "podcast", "Reel": "reel", "Short video": "reel", "Document": "doc",
        "App": "site", "Mobile app": "site", "Web app": "site",   # Ramsey, Dec 24 2026, 4 pm: "app links are also a file type… the Lose It app… a prayer app": it opens on its own page or store; the feed names it App
        "Book": "ebook",   # Astra, Dec 25 2026: a book on its publisher's page
        "Literary text": "article"}   # Astra, Dec 24 2026: a poem or a letter on its publisher's page; it opens there, like any article
# who a talk is first for (Dec 23 2026: "filtered out by religion… universal be the general"). Never Sunni or Shia: the lists name no tradition.
AUD = {"muslim": "muslim", "christian": "christian", "jewish": "jewish", "universal": "all", "general": "all", "": "all"}
def aud_of(v):
    """Who a talk is first for. The first 150 rows say Muslim, Christian, Jewish or Universal; Astra's rows of Dec 24 2026 describe
    the readers instead ("Universal; adults and older teens", "Adults; facilitated discussion"): those are for everyone unless a faith is named first."""
    v = clean(v).lower(); head = v.split(";")[0].strip()
    return AUD[head] if head in AUD else next((AUD[k] for k in ("muslim", "christian", "jewish") if head.startswith(k)), "all")
BANNED = re.compile(re.search(r'BANNED = re\.compile\(r"(.+)"\)', open(os.path.join(HERE, "build_kb.py"), encoding="utf-8").read()).group(1))
num = lambda s: int(float(s)) if re.match(r"^\d+(\.\d+)?$", str(s or "").strip()) else 0
web = lambda u: u if re.match(r"^https://[^\s\"<>]+$", u) else ""
# which creators' feeds may refresh by themselves for everyone (Influencer Review, column "Auto feed allowed")
IR = T.get("Influencer Review") or [[]]
AUTO = {clean(r[0]) for r in IR[1:] if "Auto feed allowed" in IR[0] and len(r) > IR[0].index("Auto feed allowed") and clean(r[IR[0].index("Auto feed allowed")]).lower() in ("yes", "true")} if IR and IR[0] else set()
def feed_of(u):
    """the same rule as feedOf in lectures/feeds.js: a playlist on YouTube, a show on Apple Podcasts or Spotify, or a feed's own address"""
    m = re.match(r"^https://(?:www\.|m\.|music\.)?youtube\.com/playlist/?\?(?:.*&)?list=([A-Za-z0-9_-]{12,64})", u)
    if m: return {"type": "ytpl", "id": m.group(1)}
    m = re.match(r"^https://podcasts\.apple\.com/(?:([a-z]{2})/)?.*?/id(\d{5,12})(?:[/?]|$)", u)
    if m and "?i=" not in u and "&i=" not in u: return {"type": "apple", "id": m.group(2), "cc": m.group(1) or "us"}
    m = re.match(r"^https://open\.spotify\.com/(?:intl-[a-z]{2}/)?(show|episode|playlist)/([A-Za-z0-9]{10,40})(?:[/?]|$)", u)
    if m: return {"type": "spotify", "id": m.group(2), "what": m.group(1)}
    return {"type": "rss", "url": u} if re.search(r"(\.xml|\.rss|/feed/?|/rss/?)(\?|$)", u) else None
# ---- Content Filters (Astra's release EL-2026.12.25, read Dec 25 2026): one row per talk and per prayer, joined by its content key
# ("talk:L195", "prayer:pl-D009"). It carries where the item's sources come from ("Source tradition": shia, sunni, shared_quran,
# muslim_shared, editorial, general, other_tradition, unclassified; shown to members as Shia Sources and Sunni Sources), the people it is
# about (Figure IDs, from the tab Faith Figures), its topics, and how it may be offered ("Access mode": standard; opt_in, shown only to a
# member who chose to see such topics; explicit_only, never listed or suggested, opened only when a member asks for it by name, with its notice).
CF = T.get("Content Filters") or [[]]
FILT = {}
if CF and CF[0]:
    _h = [clean(x) for x in CF[0]]
    for _r in CF[1:]:
        _d = dict(zip(_h, _r + [""] * (len(_h) - len(_r)))); _k = clean(_d.get("Content key"))
        _rs = clean(_d.get("Review state")).lower()
        # Dec 27 2026 (EL-2026.12.27.1): the 22 new recordings are "needs_review". Ramsey asked for them as entries now ("Create new entries
        # of talks and things from the KB Astra added"), as he did on Dec 23 for rows still under review: they are built, marked rv, and their
        # page says nobody on the team has watched them through yet. Nothing announces them (the follow rules: an import tells nobody).
        # Dec 27 2026, afternoon (EL-2026.12.27.6): the 68 Substack readings are "pending"; he asked for them ("Let's make sure they are added"), so they are built the same way, marked rv.
        if not _k or _rs not in ("approved", "needs_review", "pending"): continue
        _tr = clean(_d.get("Source tradition")).lower(); _acc = clean(_d.get("Access mode")).lower() or "standard"
        assert _tr in ("shia", "sunni", "shared_quran", "muslim_shared", "editorial", "general", "other_tradition", "unclassified", "christian", "other_faith", "non_religious") and _acc in ("standard", "opt_in", "explicit_only"), (_k, _tr, _acc)
        FILT[_k] = {"tr": _tr, "figs": semi(_d.get("Figure IDs")), "topics": semi(_d.get("Topic tags")), "acc": _acc, "cnote": clean(_d.get("Content note")), "alias": [clean(a) for a in str(_d.get("Search aliases") or "").split(",") if a.strip()], "group": clean(_d.get("Study group")), "rv": _rs != "approved", "fg": clean(_d.get("Faith group")), "mod": clean(_d.get("Module")).lower()}
# Dec 27 2026, Ramsey: the source switches are "General Muslim, Sunni, Shia, Christian, Other Faiths, Non-Religious… update the virtue KB
# file to accommodate that". Content Filters has a column "Faith group" (Claude added it that day, one of those six names per row). An
# empty cell is read by this rule, which is also how the column was first filled: a school's sources are that school; what Muslims share,
# and anything unmarked in Faith or among the prayers, is General Muslim; "general" outside Faith is Non-Religious. fg is one letter.
FG = {"general muslim": "g", "sunni": "s", "shia": "h", "christian": "c", "other faiths": "o", "non-religious": "n",
      "sunni + shia": "sh"}   # Astra, EL-2026.12.27.6: material that sets both schools side by side needs both switches on (srcKeep reads every letter)
def faith_group(tr, faithish, cell=""):
    if cell: assert cell.lower() in FG, ("Faith group", cell); return FG[cell.lower()]
    if tr in ("sunni", "shia"): return "s" if tr == "sunni" else "h"
    if tr in ("shared_quran", "muslim_shared"): return "g"
    if tr == "christian": return "c"
    if tr in ("other_tradition", "other_faith"): return "o"
    if tr == "non_religious": return "n"
    return "g" if faithish else "n"
def filt_into(x, key):
    f = FILT.get(key)
    if not f:
        x["fg"] = faith_group("", key.startswith("prayer:") or x.get("mod") == "faith"); return
    x["tr"] = f["tr"]; x["fg"] = faith_group(f["tr"], key.startswith("prayer:") or x.get("mod") == "faith", f["fg"])
    if f["rv"]: x["rv"] = 1
    if f["figs"]: x["figs"] = f["figs"]
    if f["topics"]: x["topics"] = f["topics"]
    if f["acc"] != "standard": x["acc"] = f["acc"]
    if f["cnote"]: x["cnote"] = f["cnote"]
    if f["alias"]: x["alias"] = f["alias"]
# ---- Substack readings (Astra's release EL-2026.12.27.6; Ramsey, Dec 27 2026: "include Substack as part of the URL posts and part of the
# channel entry fields. I have Astra build out some Substack entries in the KB. Let's make sure they are added"). The tab Substack Readings
# extends a row of Lectures to Learn by its Resource ID: the question to bring to the Companion, the talk to watch next (an ID of this same
# list, a thematic pairing of the Entrusted team's, never the writer's), two further readings, and how much of the post is open to read.
SR = T.get("Substack Readings") or [[]]; SUBR = {}
if SR and SR[0]:
    _h = [clean(x) for x in SR[0]]
    for _r in SR[1:]:
        _d = dict(zip(_h, [clean(c) for c in _r] + [""] * (len(_h) - len(_r))))
        if re.match(r"L\d{3}$", _d.get("Resource ID", "")): SUBR[_d["Resource ID"]] = _d
h, *rs = T["Lectures to Learn"]
out, skipped = [], []
for i, r in enumerate(rs):
    if not any(c.strip() for c in r): continue
    r = dict(zip(h, r + [""] * (len(h) - len(r)))); L = r["Resource ID"]; title = clean(r["Resource title"])
    assert re.match(r"L\d{3}$", L) and r["Module"] in MOD and r["Resource type"] in KIND, (L, r["Module"], r["Resource type"])
    kind = KIND[r["Resource type"]]; vid = clean(r["YouTube video ID"]); url = web(clean(r["Resource URL"])); why = ""
    if kind == "yt":
        why = "" if re.match(r"^[A-Za-z0-9_-]{11}$", vid) else "no video id"
        # a row the sheet has not tested yet (both cells blank, Open method "YouTube player") is shown: YouTube's own
        # player says so and links out if it cannot play here. A row the sheet marks as not playable is left out.
        emb = r["YouTube embed allowed"].strip().lower(); st = r["YouTube playback status"].strip().upper()
        # Dec 27 2026: the column became tick boxes in the sheet, so an untested row now exports "False" where it was blank. An unticked box
        # with no playback result (blank or Untested) is not a refusal; a refusal has a playback status that says so.
        if emb == "false" and st in ("", "UNTESTED"): emb = ""
        fresh = not emb and not st and clean(r.get("Open method", "")) == "YouTube player"
        # Dec 25 2026 (Astra's release): "A source link can be available while a player is untested". A row marked Untested is shown in
        # YouTube's own player, which says so and links out when a video cannot play inside another page; its page also links to YouTube.
        untested = st == "UNTESTED" and emb != "false"; fresh = fresh or untested
        if not why and emb != "true" and not fresh: why = "YouTube does not let it play inside another page"
        if not why and st != "OK" and not fresh: why = "playback status: " + r["YouTube playback status"]
    elif not url: why = "no https address"
    feed = feed_of(url) if kind == "feed" else None
    if kind == "feed" and not why:
        cids = semi(r.get("Creator IDs", ""))
        if not feed or not cids or not set(cids) <= AUTO:
            # its creator's feed may not refresh by itself for everyone: the playlist or the show is listed as a link that opens at its
            # source (Astra, Dec 25 2026: "Open playlists, books, articles, series and commentaries at the source"), never read as a feed
            kind = "site"; feed = None
    if not why and clean(r["Listing scope"]) != "Shared catalog": why = "listing scope: " + r["Listing scope"]
    # Astra's schema of Dec 23: a row whose Publication gate says Hold is not shown until its source has been verified
    if not why and clean(r.get("Publication gate", "")).lower().startswith("hold"): why = "publication gate: " + clean(r["Publication gate"])
    # a title the Entrusted team gave a clip that has none of its own is shown without the sheet's marker, and the page says whose title it is
    ed = bool(re.search(r"\((editorial title|publisher-linked)\)\s*$", title)); title = re.sub(r"\s*\((editorial title|publisher-linked)\)\s*$", "", title)
    if not why:
        bad = sorted(set(m.group(0) for m in BANNED.finditer(" ".join(v for k, v in r.items() if k != "YouTube video ID" and not (kind == "yt" and "URL" in k)))))
        if bad: why = "names what the app never draws on (" + ", ".join(bad) + ")"
    if why: skipped.append((L, title, why)); continue
    t = 0
    if kind == "yt":
        assert vid in r["YouTube URL"] and vid in r["Embed URL"], L
        m = re.search(r"[?&](?:t|start)=(\d+)", r["Embed URL"]) or re.search(r"[?&]t=(\d+)s?", r["YouTube URL"]); t = int(m.group(1)) if m else 0
    vs = [int(x) for x in re.findall(r"\d+", r["Virtue IDs"])]; ds = re.findall(r"D\d\d", r["Disease IDs"]); ch = re.findall(r"CH[1-4]|CENTER", r["Chamber IDs"])
    assert set(vs) <= VN and set(ds) <= DN and ((vs and ch) or MOD[r["Module"]] == "other"), L   # an "Other" row may leave the mappings blank: the sheet says so on purpose
    refs = []
    for x in semi(r["Qur’an references"]):
        q = re.match(r"^(\d{1,3}):(\d{1,3})(?:[–-](\d{1,3}))?$", x); assert q, (L, x)
        su, a, b = int(q.group(1)), int(q.group(2)), int(q.group(3) or q.group(2)); assert (su, a) in QV and (su, b) in QV, (L, x)
        refs.append(f"{su}:{a}" + (f"–{b}" if b != a else ""))
    secs = 0; native = clean(r.get("Native content type", "")); plat = clean(r.get("Platform", ""))
    if kind != "yt" and num(r["Duration seconds"]): secs = num(r["Duration seconds"])   # a reel whose length was observed
    day = re.match(r"^(?:Day )?(\d{1,2})$", clean(r.get("Book day", ""))); assert day or not clean(r.get("Book day", "")), (L, r.get("Book day"))
    if kind == "yt":
        hms = [int(float(x)) for x in r["Exact duration (hh:mm:ss)"].split(":")] if r["Exact duration (hh:mm:ss)"].strip() else [0, 0, 0]
        secs = num(r["Duration seconds"]) or hms[0] * 3600 + hms[1] * 60 + hms[2]   # 0 when the sheet has not measured it yet
    x = {"id": L, "n": len(out) + 1, "kind": kind, "title": title, "by": semi(r["Author / speaker / creator"]), "mod": MOD[r["Module"]], "cat": clean(r["Category"]), "sub": clean(r.get("Subcategory", "")) or clean(r["Category"]), "aud": aud_of(r.get("Audience", "")), "short": r["Resource type"] == "YouTube Short" or native == "YouTube Short", "plat": plat, "native": native, "ed": ed, "day": int(day.group(1)) if day else None, "format": clean(r["Format"]),
         "tags": [t for t in semi(r["Topic tags"]) if t != native and t != r["Resource type"]], "when": clean(r["When to choose"]), "sum": clean(r["Resource summary"]), "link": clean(r["Entrusted Living connection"]),
         "virtues": vs, "diseases": ds, "chambers": ch, "quran": refs, "practice": clean(r["Reflection / practice"]), "r5": semi(r["5Rs tags"]),
         "vid": vid if kind == "yt" else "", "t": t, "secs": secs, "views": num(r["YouTube views"]),
         "pub": clean(r["Publisher / source"]), "src": clean(r["Primary source URL"]), "lang": clean(r["Language"]),
         "note": clean(r["Use and interpretation notes"]), "basis": clean(r["Mapping basis"]), "review": clean(r["App review status"]), "checked": clean(r["Checked on"])}
    if r["Resource type"] in ("App", "Mobile app", "Web app"): x["app"] = 1
    if kind == "yt" and st == "UNTESTED": x["untested"] = 1
    if clean(r.get("Alignment assessment", "")).lower().startswith(("context required", "potential fit")): x["care"] = 1   # Dec 25: every row is Approved now; the sheet's own flag that a row needs its context keeps "A note before you begin" on it
    if kind == "site" and r["Resource type"] in ("YouTube playlist", "Podcast show"): x["series"] = "Playlist" if "playlist" in r["Resource type"] else "Podcast"
    filt_into(x, clean(r.get("Follow content key", "")) or "talk:" + L)
    cen = [c for c in semi(r.get("Mosque or center ID", "")) if re.match(r"^EL-[A-Z]{2}-[0-9a-f]+$", c)]   # Dec 25: the religious center a talk comes from (the directory's ID), for "From my mosque"
    if cen: x["centers"] = cen
    if kind != "yt":
        if feed: x["feed"] = feed
        f = web(clean(r["File URL"])); x.update({"url": url, "file": f if f != url else "", "fmt": clean(r["File format"]), "pages": num(r["Page count"]), "mins": num(r["Estimated reading minutes"]), "use": clean(r["Embedding / use status"])})
    sr = SUBR.get(L)
    if sr:
        ss = {"ask": sr.get("Ask the Companion", ""), "pair": sr.get("Related YouTube ID", ""), "more": [u for u in (web(sr.get("Further reading 1", "")), web(sr.get("Further reading 2", ""))) if u],
              "access": sr.get("Access", ""), "date": sr.get("Post date", "")[:10], "form": sr.get("Source form", ""), "scope": sr.get("Source scope", ""), "ch": sr.get("Channel ID", "")}
        x["ss"] = {k: v for k, v in ss.items() if v}
    sch = [c for c in semi(r.get("Substack channel IDs", "")) if re.match(r"SC\d{3}$", c)]
    if sch: x["sch"] = sch   # the Substack publications of this talk's publisher or speakers (their own pages; a link, never a credit)
    if clean(r.get("Follow notification policy", "")).lower() == "off": x["nf"] = 0   # never announced to followers (Follow schema, Dec 24 2026)
    out.append(x)
_ids = {x["id"] for x in out}
for x in out:
    if x.get("ss", {}).get("pair") and x["ss"]["pair"] not in _ids: print("  pairing dropped:", x["id"], "→", x["ss"]["pair"]); del x["ss"]["pair"]
vids = [x["vid"] for x in out if x["vid"]]
assert len({x["id"] for x in out}) == len(out) and len(set(vids)) == len(vids)
# ---- Suggested now (Ramsey, Dec 23 2026, evening): "make me a new tab that makes it easy to shape the recommendations for specific
# entries with instructions on when to use them… Make sure it's associated to the correct category tab too."
# The sheet's tab "Talk Suggestions": one row offers one entry of Lectures to Learn at the top of its Talks tab. The app gets the
# entry's ID, the hours and days it fits, the virtues it is preferred for, its priority and the one line a member reads ("Why now").
# "When to use it" is the team's own instruction and is never sent to the app. "For whom" and "Need or situation" are carried for
# later and not acted on yet. A row is left out, and named here, when it is not active, names an entry the build did not keep,
# or names a tab its entry does not sit in.
SG = T.get("Talk Suggestions") or [[]]
TIMES = {"morning": "morning", "midday": "midday", "noon": "midday", "afternoon": "afternoon", "evening": "evening", "night": "night"}
DAYS = {"sun": 0, "mon": 1, "tue": 2, "wed": 3, "thu": 4, "fri": 5, "sat": 6}
TABMOD = {"faith": "faith", "great thinkers": "thinkers", "thinkers": "thinkers", "health": "health", "other": "other"}
parts = lambda v: [p.strip() for p in re.split(r"[;,/]", str(v or "")) if p.strip()]
suggest, sg_out = [], []
if SG and SG[0]:
    H = [clean(h) for h in SG[0]]; byid = {x["id"]: x for x in out}
    for raw in SG[1:]:
        r = {h: (clean(raw[i]) if i < len(raw) else "") for i, h in enumerate(H) if h}
        sid, lid = r.get("Suggestion ID", ""), r.get("Entry ID", "")
        if not sid and not lid: continue
        if r.get("Active", "Yes").lower() not in ("yes", "true", ""): sg_out.append((sid, lid, "not active")); continue
        x = byid.get(lid)
        if not x: sg_out.append((sid, lid, "its entry is not in the app (unknown ID, on hold, or left out by the build)")); continue
        tab = TABMOD.get(r.get("Category tab", "").lower())
        if tab != x["mod"]: sg_out.append((sid, lid, f"its Category tab says {r.get('Category tab') or 'nothing'}; the entry sits in {x['mod']}")); continue
        why = r.get("Why now", "")
        if not why: sg_out.append((sid, lid, "no Why now line")); continue
        if BANNED.search(why): sg_out.append((sid, lid, "its Why now names what the app never draws on")); continue
        times = sorted({TIMES[t.lower()] for t in parts(r.get("Time of day")) if t.lower() in TIMES})
        days = sorted({DAYS[d.lower()[:3]] for d in parts(r.get("Day")) if d.lower()[:3] in DAYS})
        vs = [int(v) for v in parts(r.get("Virtues")) if v.isdigit() and 1 <= int(v) <= 40]
        who = r.get("For whom", ""); who = "" if who.lower() in ("", "everyone", "all", "any") else who
        suggest.append({"id": sid or "TS" + lid, "l": lid, "mod": x["mod"], "times": times, "days": days, "virtues": vs, "pri": num(r.get("Priority")) or 9,
                        "why": why, **({"who": who} if who else {}), **({"need": r["Need or situation"]} if r.get("Need or situation") else {})})
    assert len({s["id"] for s in suggest}) == len(suggest), "two rows of Talk Suggestions share a Suggestion ID"
# ---- Prayer entries (Ramsey, Dec 23 2026, 9:40 pm): "subcategorize all the prayer entries by religion too the same way we did the talks.
# You'll have to update the virtue master file if that's where the prayer entries are… create sort fields in the knowledge base as well."
# The sheet's tab "Prayer Entries" names every prayer entry the app holds by its ID (pl-…, word-…, pg-…) and says how it is listed:
# its category, who it is first for, its place as listed, whether it shows, whether it is in the spotlight. The entry's words stay
# where they are; only these few facts are read here.
PE = T.get("Prayer Entries") or [[]]
PCAT = lambda v: next((k for k, rx in (("guided", r"guided|meditat"), ("dhikr", r"dhikr|remembr|zikr"), ("surah", r"surah|qur"), ("dua", r"du.?a|supplic")) if re.search(rx, v, re.I)), "")
PAUD = lambda v: next((k for k, rx in (("muslim", r"muslim"), ("christian", r"christ"), ("jewish", r"jew"), ("all", r"every|all|universal")) if re.search(rx, v, re.I)), "")
yes = lambda v: str(v or "").strip().lower() in ("yes", "true", "1", "y")
# Prayer Media (Astra): the recordings matched to a prayer entry. Used when its mapping is "Catalog matched" or "Matched to app" and its review is Approved.
PM = T.get("Prayer Media") or [[]]; PMED = {}
if PM and PM[0]:
    _h = [clean(x) for x in PM[0]]
    for _r in PM[1:]:
        _d = dict(zip(_h, [clean(c) for c in _r] + [""] * (len(_h) - len(_r))))
        if _d.get("Mapping status") not in ("Catalog matched", "Matched to app") or _d.get("Media review status") != "Approved": continue
        _yt = _d.get("Platform post ID", "") if _d.get("Platform") == "YouTube" and re.match(r"^[A-Za-z0-9_-]{11}$", _d.get("Platform post ID", "")) else ""
        if _yt or web(_d.get("Resource URL", "")): PMED.setdefault(_d.get("Prayer Entry ID", ""), []).append({"id": _d.get("Media ID"), "yt": _yt, "t": num(_d.get("Start seconds")), "url": web(_d.get("Resource URL", "")), "label": _d.get("Recording / segment label", "")})
prayers = []
if PE and PE[0]:
    H = [clean(h) for h in PE[0]]
    for raw in PE[1:]:
        r = {h: (clean(raw[i]) if i < len(raw) else "") for i, h in enumerate(H) if h}
        pid = r.get("Entry ID", "")
        if not re.match(r"^(pl|pg|word)-[\w-]{1,60}$", pid): continue
        e = {"id": pid}
        if PCAT(r.get("Category", "")): e["cat"] = PCAT(r["Category"])
        if PAUD(r.get("Audience", "")): e["aud"] = PAUD(r["Audience"])
        o = num(r.get("Order"))
        if o: e["ord"] = o
        if r.get("Show", "") and not yes(r["Show"]): e["hide"] = True
        if yes(r.get("Spotlight")): e["spot"] = True
        if r.get("Notes"): e["note"] = r["Notes"]
        if PMED.get(pid): e["media"] = PMED[pid]
        filt_into(e, r.get("Follow entry key") or "prayer:" + pid)
        cen = [c for c in semi(r.get("Mosque or center ID", "")) if re.match(r"^EL-[A-Z]{2}-[0-9a-f]+$", c)]
        if cen: e["centers"] = cen
        prayers.append(e)
    assert len({e["id"] for e in prayers}) == len(prayers), "two rows of Prayer Entries share an Entry ID"
# ---- live streams: the sheet's tab "Live Streams" (Dec 24 2026). Each active row is a talk with a schedule (its "live"), listed in its tab.
# A YouTube video plays inside the app; a channel's live address with its channel ID plays whatever that channel is streaming; anything else opens on its site.
live = []
DOW = {"sunday": 0, "monday": 1, "tuesday": 2, "wednesday": 3, "thursday": 4, "friday": 5, "saturday": 6}
def hhmm(v):
    if hasattr(v, "hour"): return f"{v.hour:02d}:{v.minute:02d}"
    s = clean(v)
    if re.fullmatch(r"0?\.\d+", s): t = round(float(s) * 1440); return f"{t // 60:02d}:{t % 60:02d}"
    m = re.match(r"(\d{1,2}):(\d{2})(?::\d{2})?\s*(am|pm)?$", s, re.I)
    if not m: return ""
    h = int(m.group(1)) % 12 + (12 if (m.group(3) or "").lower() == "pm" else 0) if m.group(3) else int(m.group(1))
    return f"{h:02d}:{m.group(2)}" if h < 24 else ""
LS = T.get("Live Streams") or [[]]; _lh = [clean(x) for x in LS[0]]
for r in [{_lh[i]: (row[i] if i < len(row) else "") for i in range(len(_lh)) if _lh[i]} for row in LS[1:] if row and clean(row[0])]:
    sid = clean(r.get("Stream ID", ""))
    if not re.match(r"LS\d{3}$", sid) or not yes(r.get("Active")): continue
    url = web(clean(r.get("Link", ""))); title = clean(r.get("Title", "")); mod = MOD.get(clean(r.get("Category tab", "")) or "Faith"); st = hhmm(r.get("Start time", "")); tz = clean(r.get("Time zone", "")) or "America/Detroit"
    weekly = not clean(r.get("Schedule", "")).lower().startswith("one"); dow = DOW.get(clean(r.get("Day of week", "")).lower()); date = clean(r.get("Date (one-time)", ""))[:10]
    if not (url and title and mod and st and (dow is not None if weekly else re.fullmatch(r"\d{4}-\d{2}-\d{2}", date))): print(f"  left out: {sid} (a live stream needs a link, a title, a tab, a start time, and a day or a date)"); continue
    yv = re.search(r"(?:youtu\.be/|[?&]v=|/live/|/embed/)([A-Za-z0-9_-]{11})(?:[?&#/]|$)", url); ch = re.search(r"youtube\.com/channel/(UC[A-Za-z0-9_-]{22})", url)
    try: mins = max(10, min(600, int(float(clean(r.get("Duration (minutes)", "")) or 60))))
    except ValueError: mins = 60
    h, m = int(st[:2]), st[3:]; clock = f"{h % 12 or 12}:{m} {'AM' if h < 12 else 'PM'}"; city = tz.split("/")[-1].replace("_", " ")
    when = (f"Live every {clean(r.get('Day of week'))} at {clock}" if weekly else f"Live on {date} at {clock}") + f" ({city} time)"
    lv = {"sched": "weekly" if weekly else "once", "dow": dow if weekly else None, "date": "" if weekly else date, "start": st, "mins": mins, "tz": tz, "ch": ch.group(1) if ch and not yv else "", "center": clean(r.get("Mosque or center ID", "")), "cname": clean(r.get("Mosque or center name", ""))}
    live.append({"id": sid, "n": 9000 + len(live), "kind": "yt" if yv else "site", "title": title, "by": semi(r.get("Speaker or host", "")), "mod": mod, "cat": "Live", "sub": "Live streams", "aud": aud_of(r.get("Audience", "")),
                 "short": False, "plat": "YouTube" if (yv or ch) else "Web", "native": "Live stream", "ed": False, "day": None, "format": "Live stream", "tags": ["live"], "when": when, "sum": clean(r.get("Notes", "")), "link": "",
                 "virtues": [], "diseases": [], "chambers": [], "quran": [], "practice": "", "r5": [], "vid": yv.group(1) if yv else "", "t": 0, "secs": 0, "views": 0, "pub": lv["cname"], "src": "", "url": "" if yv else url, "fmt": "",
                 "lang": "", "note": "", "basis": "", "review": "", "checked": "", "nf": 0, "live": lv, "cr": [c for c in semi(r.get("Creator IDs", "")) if re.match(r"C\d{3}$", c)]})
out += live
if live: print(f"{len(live)} live streams")
data = {"about": "From the master sheet's tab 'Lectures to Learn', word for word (src/build_lectures.py).", "checked": max((x["checked"] for x in out), default=""), "list": out, "suggest": suggest, "prayers": prayers}
P = os.path.join(ROOT, "public/data/lectures.json")
json.dump(data, open(P, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
for s in skipped: print("  left out:", *s)
for g in sg_out: print("  suggestion left out:", *g)
print(f"{len(prayers)} prayer entries with the sheet's word on how they are listed")
print(f"{len(suggest)} suggestions (" + ", ".join(f"{sum(g['mod'] == m for g in suggest)} {n}" for m, n in (("faith", "Faith"), ("thinkers", "Great Thinkers"), ("health", "Health"), ("other", "Other"))) + ")")
cnt = lambda m: sum(x["mod"] == m for x in out)
print(f"{len(out)} talks ({cnt('faith')} Faith, {cnt('thinkers')} Great Thinkers, {cnt('health')} Health, {cnt('other')} Other; {len(vids)} recordings, {len(out) - len(vids)} pages and files), {sum(x['secs'] for x in out) // 3600} hours of recordings, lectures.json {os.path.getsize(P):,} bytes")
