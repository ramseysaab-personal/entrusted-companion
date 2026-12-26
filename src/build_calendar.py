#!/usr/bin/env python3
"""Build public/data/calendar.json from the master sheet (Astra's release EL-2026.12.25.3, read Dec 25 2026).

Run from the repo root, after build_kbtabs.py, build_lectures.py and build_sources.py:   python3 src/build_calendar.py

What it holds, and the sheet's rules it keeps (the tab "Claude Import Guide", rows Calendar and Events):
  auth    the calendar authorities a member can choose: FCNA (a calculated North American calendar) and IMAM_DET (the Detroit reading
          of I.M.A.M.'s announcements). Choosing one never chooses what a member may read. DET_PREVIEW is a display-only scenario and is
          never an authority: its rows are left out and counted.
  months  each authority's Hijri months with their first civil day, length and status. Nothing is extended past what the sheet covers:
          outside its coverage the app shows no dated occasion and says so.
  days    civil day → Hijri day, for each authority, with the practice rules the sheet resolved for that day (the ones that open at the
          night before, and the daylight ones), its fast guard, and the Ramadan reading for it.
  events  the 133 occasions, word for word: what happened, why it matters, practices and customs, a reflection, notes on the date; the
          people, practices, prayers, talks and related occasions; where it comes from (its sources keep their order: the first is the
          basis for the date or the text). An occasion's tradition and access mode travel with it (standard, or by the member's choice).
  dates   every dated occurrence of an occasion for each authority, with its status and what it may be used for (check_rules: a practice
          may be offered if its own rule allows; read_only and study_only: nothing is scheduled).
  rules   the 115 practice rules (Islamic Calendar): what, for whom (its source tradition), when (window), its evidence and source, its
          visibility (standard, opt_in, explicit_only) and its reminder policy (user_opt_in, eligibility_check, never).
  plan    the thirty-day Ramadan reading.
Only rows whose review says approved are kept. An ID that points at something the app did not keep is dropped from that list and printed.
The app writes none of this text, promises no reward, and never infers whether someone should fast.
"""
import json, os, re, collections
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
T = json.load(open(os.path.join(HERE, "content/kb/knowledge_base_tabs.json"), encoding="utf-8"))
clean = lambda s: re.sub(r"[ \t]+", " ", str(s or "")).strip()
semi = lambda s: [clean(x) for x in str(s or "").split(";") if x.strip() and clean(x).lower() != "none"]
web = lambda u: u if re.match(r"^https://[^\s\"<>]+$", clean(u)) else ""
nums = lambda s: [int(x) for x in re.findall(r"\d+", str(s or ""))]
def table(name):
    t = T.get(name) or [[]]; h = [clean(x) for x in t[0]]
    return [dict(zip(h, [clean(c) if "\n" not in str(c) else str(c).strip() for c in r] + [""] * (len(h) - len(r)))) for r in t[1:] if r and clean(r[0])]
LECJ = json.load(open(os.path.join(ROOT, "public/data/lectures.json"), encoding="utf-8"))
LEC = {x["id"] for x in LECJ["list"]}; PRAY = {p["id"] for p in LECJ.get("prayers", [])}
FIG = {f["id"] for f in json.load(open(os.path.join(ROOT, "public/data/figures.json"), encoding="utf-8"))["figs"]}
VN = {int(r[0]) for r in T["Virtues"][1:] if r and r[0].strip().isdigit()}
DN = {r[1] for r in T["The Forty Diseases"][1:] if len(r) > 1 and re.match(r"D\d\d$", r[1])}
sys_path = os.path.join(HERE, "build_kb.py"); BANNED = None
m = re.search(r"^BANNED\s*=\s*(.+)$", open(sys_path, encoding="utf-8").read(), re.M)
if m:
    try: BANNED = eval(m.group(1), {"re": re})
    except Exception: BANNED = None
def banned(text):
    if BANNED is None: return False
    return bool(BANNED.search(text)) if hasattr(BANNED, "search") else any(re.search(r"\b" + re.escape(w) + r"\b", text, re.I) for w in BANNED)
TR = ("shia", "sunni", "shared_quran", "muslim_shared", "editorial", "general", "other_tradition", "unclassified")
dropped = collections.Counter(); left = []
def keep(ids, pool, what, owner):
    out = []
    for x in ids:
        if x in pool: out.append(x)
        else: dropped[what] += 1; left.append(f"{owner}: {what} {x}")
    return out
iso = lambda s: s if re.match(r"^\d{4}-\d\d-\d\d$", s or "") else ""

# ---- the practice rules
rules = []
for r in table("Islamic Calendar"):
    if r.get("Review status", "").lower() != "approved": dropped["rule not approved"] += 1; continue
    rid = r["Rule ID"]; assert re.match(r"^CAL\d{3}$", rid), rid
    tr = r.get("Tradition", "").lower(); assert tr in TR, (rid, tr)
    vis = r.get("Visibility", "").lower() or "standard"; pol = r.get("Reminder policy", "").lower() or "never"; assert vis in ("standard", "opt_in", "explicit_only") and pol in ("user_opt_in", "eligibility_check", "never"), (rid, vis, pol)
    text = " ".join([r.get("Event / practice", ""), r.get("Reminder copy", "")])
    if banned(text): dropped["rule left out by the app's own rule"] += 1; left.append(f"{rid}: names what the app never draws on"); continue
    pr = r.get("Prayer entry ID", "")
    rules.append({"id": rid, "t": r["Event / practice"], "tr": tr, "ms": r.get("Month set", "*"), "ds": r.get("Day selector", "*"), "wd": r.get("ISO weekday", "*"), "win": r.get("Window", ""), "act": r.get("Action", ""),
                  "pr": pr if pr in PRAY else "", "study": r.get("Study ID", ""), "q": r.get("Qur’an focus", ""), "copy": r.get("Reminder copy", ""), "ev": r.get("Evidence type", ""), "src": r.get("Source / authority", ""),
                  "u": web(r.get("Timing source URL")), "u2": web(r.get("Further source URL")), "figs": keep(semi(r.get("Figure IDs")), FIG, "figure", rid), "topics": semi(r.get("Topic tags")), "vis": vis, "pol": pol})
    if pr and pr not in PRAY: dropped["prayer"] += 1; left.append(f"{rid}: prayer {pr}")
RID = {r["id"] for r in rules}
# ---- months and days
auth = {"FCNA": {"name": "FCNA · Fiqh Council of North America", "short": "FCNA", "note": "A calculated calendar for North America.", "u": "https://fiqhcouncil.org/calendar/"},
        "IMAM_DET": {"name": "I.M.A.M. · as announced for Detroit", "short": "I.M.A.M. (Detroit)", "note": "The Detroit reading of I.M.A.M.’s moon-sighting announcements. Each month is added once it is announced.", "u": ""}}
months = []
for r in table("Calendar Months"):
    a = r["Authority ID"]
    if a not in auth: dropped["month of a preview"] += 1; continue
    months.append({"k": r["Month key"], "a": a, "y": int(r["AH year"]), "m": int(r["Month no"]), "name": r["Hijri month"], "d1": iso(r["Gregorian day 1"]), "len": (nums(r.get("Length")) or [0])[0], "st": r.get("Authority status", ""), "for": r.get("Applies to", ""), "u": web(r.get("Source URL")), "note": r.get("Basis and limitations", ""), "asof": r.get("As of", "")})
    if not auth[a]["u"] and web(r.get("Source URL")): auth[a]["u"] = web(r.get("Source URL"))
days = {a: {} for a in auth}; rr = lambda s: [int(x[3:]) for x in semi(s) if x in RID]
for r in table("Calendar Days"):
    a = r["Authority ID"]
    if a not in auth: dropped["day of a preview"] += 1; continue
    g = iso(r["Gregorian day"]); assert g, r["Day key"]
    plan = [x for x in semi(r.get("Ramadan reading keys") or r.get("Reading plan key") or r.get("Ramadan plan key") or "") if re.match(r"^J\d\d$", x)]
    days[a][g] = [int(r["AH year"]), int(r["Month no"]), int(r["Day no"]), rr(r.get("Rule IDs at opening night")), rr(r.get("Rule IDs on daylight date")), r.get("Fast prompt guard", ""), r.get("Date status", "")] + ([plan] if plan else [])
for a in auth:
    ks = sorted(days[a]); auth[a]["from"] = ks[0]; auth[a]["to"] = ks[-1]
# ---- the occasions
events = []; n_no = 0
for r in table("Islamic Events"):
    if r.get("Review state", "").lower() != "approved": n_no += 1; continue
    eid = r["Event ID"]; assert re.match(r"^EV\d{4}$", eid), eid
    tr = r.get("Observance tradition", "").lower(); assert tr in TR, (eid, tr)
    acc = r.get("Access mode", "").lower() or "standard"; assert acc in ("standard", "opt_in", "explicit_only"), (eid, acc)
    body = " ".join(r.get(k, "") for k in ("Event", "What happened", "Why it matters", "Practices and customs", "Reflect and respond"))
    if banned(body): dropped["occasion left out by the app's own rule"] += 1; left.append(f"{eid}: names what the app never draws on"); continue
    events.append({"id": eid, "t": r["Event"], "hij": r.get("Hijri timing", ""), "tr": tr, "type": r.get("Type", ""), "what": r.get("What happened", ""), "why": r.get("Why it matters", ""), "prac": r.get("Practices and customs", ""),
                   "ref": r.get("Reflect and respond", ""), "note": r.get("Date and interpretation notes", ""), "figs": keep(semi(r.get("Figure IDs")), FIG, "figure", eid), "rules": keep(semi(r.get("Practice rule IDs")), RID, "rule", eid),
                   "pray": keep(semi(r.get("Related prayer IDs")), PRAY, "prayer", eid), "talks": keep(semi(r.get("Talks on this subject")), LEC, "talk", eid), "more": keep(semi(r.get("Related resources")), LEC, "talk", eid),
                   "rel": semi(r.get("Related event IDs")), "q": r.get("Qur’an focus", ""), "v": [n for n in nums(r.get("Virtue IDs")) if n in VN], "d": [d for d in re.findall(r"D\d\d", r.get("Disease IDs", "")) if d in DN],
                   "src": [u for u in (web(r.get("Basis URL")), web(r.get("Read further URL")), web(r.get("Additional source URL"))) if u], "mo": r.get("Month no", ""), "sel": r.get("Day selector", ""), "scope": r.get("Time scope", ""),
                   "var": r.get("Variant group", ""), "topics": semi(r.get("Topic tags")), "acc": acc})
EID = {e["id"] for e in events}
for e in events: e["rel"] = [x for x in e["rel"] if x in EID]
# ---- the dated occurrences
dates = []
for r in table("Event Dates"):
    a = r["Authority ID"]
    if a not in auth: dropped["date of a preview (display-only, never an authority)"] += 1; continue
    if r.get("Review state", "").lower() != "approved" or r["Event ID"] not in EID: dropped["date not kept"] += 1; continue
    f, o, l = iso(r["First civil day"]), iso(r.get("Opens at sunset on")), iso(r["Last civil day"]); assert f and l and f <= l, r["Occurrence ID"]
    dates.append([r["Event ID"], a, f, l, o, r.get("Hijri timing", ""), r.get("Time scope", ""), r.get("Date status", ""), r.get("Use", ""), r.get("Coverage note", "")])
dates.sort(key=lambda d: (d[2], d[0]))
plan = [{"k": r["Plan key"], "juz": int(r["Juz"]), "d30": nums(r.get("Day • 30")), "d29": nums(r.get("Day • 29")), "from": r.get("First verse", ""), "to": r.get("Last verse", ""), "focus": r.get("Focus verse", ""), "u": web(r.get("Read and listen")), "q": r.get("Reflection for the day", ""),
         "study": r.get("Study ID", ""), "v": (nums(r.get("Virtue ID")) or [0])[0]} for r in table("Ramadan Reading")]
out = {"v": "EL-2026.12.25.3", "auth": auth, "months": months, "days": days, "events": events, "dates": dates, "rules": rules, "plan": plan}
p = os.path.join(ROOT, "public/data/calendar.json"); json.dump(out, open(p, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print(f"{len(events)} occasions ({sum(e['acc'] == 'opt_in' for e in events)} by choice), {len(dates)} dated occurrences ({sum(d[1] == 'FCNA' for d in dates)} FCNA, {sum(d[1] == 'IMAM_DET' for d in dates)} I.M.A.M. Detroit), {len(rules)} practice rules, "
      f"{len(months)} months, {sum(len(v) for v in days.values())} days (FCNA {auth['FCNA']['from']} to {auth['FCNA']['to']}; I.M.A.M. Detroit {auth['IMAM_DET']['from']} to {auth['IMAM_DET']['to']}), {len(plan)} days of Ramadan reading; calendar.json {os.path.getsize(p):,} bytes")
if n_no: print(f"  {n_no} occasions not approved, not kept")
for k, n in sorted(dropped.items()): print(f"  left out: {n} × {k}")
for x in left[:40]: print("   ", x)
