#!/usr/bin/env python3
"""Build public/data/follow.json: the people, organizations and channels a member can find and follow (Follow schema v1.0, Dec 24 2026).

Read from the master sheet's tabs, by header name (src/content/kb/knowledge_base_tabs.json, written by build_kbtabs.py):
  Influencer Review   the identities (C-IDs): Entity type, Canonical display name, Search aliases, Follow enabled, Profile state
  Source Channels     the platform accounts (SC-IDs)
  Content Credits     who is in which talk or prayer recording, and in what role (CR-IDs)
  Prayer Media        one record per prayer entry + recording (PM-IDs)

The sheet's own rules (tabs Follow Implementation and Follow Schema) are kept here:
  - only a credit that is Verified or Catalog mapped AND has Follow match = Yes can match a follow; the others are counted and left out;
  - a hidden, merged or follow-disabled identity is not offered;
  - a credit that names an identity or a talk the app does not hold is reported and left out, never guessed;
  - a channel's "Associated Creator IDs" are for finding it, never a credit: nobody is assumed to be in every upload;
  - a prayer recording joins a follow only when its mapping is "Matched to app" and its review "Approved" (none is, on Dec 24).
Run after build_lectures.py (it reads lectures.json to know which talks the app shows)."""
import json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__)); PUB = os.path.join(HERE, "..", "public", "data")
T = json.load(open(os.path.join(HERE, "content", "kb", "knowledge_base_tabs.json"), encoding="utf-8"))
LEC = json.load(open(os.path.join(PUB, "lectures.json"), encoding="utf-8"))
clean = lambda v: re.sub(r"\s+", " ", str(v if v is not None else "")).strip()
semi = lambda v: [x for x in (clean(p) for p in str(v or "").split(";")) if x]
def rows(tab):
    r = T.get(tab) or []
    if not r: return []
    h = [clean(x) for x in r[0]]
    return [{h[i]: (row[i] if i < len(row) else "") for i in range(len(h)) if h[i]} for row in r[1:] if row and clean(row[0])]
yes = lambda v: clean(v).lower() in ("yes", "true", "y")
web = lambda u: clean(u) if re.match(r"https?://", clean(u)) else ""
report = []

who = []
for r in rows("Influencer Review"):
    cid = clean(r["Creator ID"])
    if not re.match(r"C\d{3}$", cid): report.append(f"identity skipped (bad ID): {cid}"); continue
    state = clean(r.get("Profile state", "Active")) or "Active"; merged = clean(r.get("Merged into Creator ID", ""))
    if state != "Active" or merged: report.append(f"{cid} not offered ({state}{', merged into ' + merged if merged else ''})"); continue
    name = clean(r.get("Canonical display name", "")) or clean(r["Creator / organization"]); legacy = clean(r["Creator / organization"])
    al = semi(r.get("Search aliases", "")); al += [legacy] if legacy and legacy != name and legacy not in al else []
    who.append({"id": cid, "type": "org" if clean(r.get("Entity type", "")).lower().startswith("org") else "person", "name": name, "aliases": al,
                "role": clean(r.get("Expertise / source role", ""))[:300], "topics": clean(r.get("Useful topics", ""))[:300], "site": web(r.get("Official site / discovery hub", "")),
                "yt": web(r.get("YouTube channel", "")), "follow": yes(r.get("Follow enabled", "Yes"))})
WID = {w["id"] for w in who}

chan = []
for r in rows("Source Channels"):
    sid = clean(r["Channel ID"])
    if not re.match(r"SC\d{3}$", sid): report.append(f"channel skipped (bad ID): {sid}"); continue
    assoc = [c for c in semi(r.get("Associated Creator IDs", "")) if c in WID]; pub = clean(r.get("Publisher Creator ID", ""))
    chan.append({"id": sid, "name": clean(r["Channel / account name"]), "plat": clean(r.get("Platform", "")), "url": web(r.get("Channel / profile URL", "")), "pid": clean(r.get("Platform channel ID", "")),
                 "who": assoc, "pub": pub if pub in WID else "", "status": clean(r.get("Identity status", "")), "follow": yes(r.get("Follow enabled", "Yes"))})
SID = {c["id"] for c in chan}

media = []
for r in rows("Prayer Media"):
    mid = clean(r["Media ID"]); url = web(r.get("Resource URL", "")); pid = clean(r.get("Platform post ID", ""))
    ok = clean(r.get("Mapping status", "")).lower().startswith("matched") and clean(r.get("Media review status", "")).lower() == "approved"
    num = lambda v: int(float(v)) if clean(v).replace(".", "", 1).isdigit() else 0
    media.append({"id": mid, "entry": clean(r.get("Prayer Entry ID", "")), "label": clean(r.get("Recording / segment label", "")), "url": url, "vid": pid if re.match(r"[A-Za-z0-9_-]{11}$", pid) else "",
                  "start": num(r.get("Start seconds", 0)), "end": num(r.get("End seconds", 0)), "live": ok})
MID = {m["id"]: m for m in media}
TALKS = {l["id"] for l in LEC["list"]}

credits, pending, unk = {}, 0, 0
PRAY = {w["id"] for w in who if re.search(r"recit|qāri|qari\b|du.?ā|supplicat", w["role"], re.I)}
for r in rows("Content Credits"):
    ctype = clean(r["Content type"]).lower(); cid = clean(r["Content ID"]); tid = clean(r["Target ID"]); role = clean(r["Role"])
    if ctype != "talk" or re.search(r"recit", role, re.I): PRAY.add(tid)   # a way to list them under Prayers; not a credit, and never a match by itself
    known = (tid in WID) if clean(r["Target type"]).lower() == "creator" else (tid in SID)
    if not known: unk += 1; report.append(f"{clean(r['Credit ID'])}: {tid} is not an identity or channel the app offers"); continue
    if ctype == "talk" and cid not in TALKS: continue          # a talk the build left out (held, or it names what the app never draws on)
    if ctype != "talk" and cid not in MID: unk += 1; report.append(f"{clean(r['Credit ID'])}: no prayer media {cid}"); continue
    if clean(r["Credit status"]) not in ("Verified", "Catalog mapped") or not yes(r["Follow match"]): pending += 1; continue
    if ctype != "talk" and not MID[cid]["live"]: pending += 1; continue   # the recording itself is not yet matched to the app and approved
    credits.setdefault(cid, [])
    if [tid, role] not in credits[cid]: credits[cid].append([tid, role])

# ---- every speaker and every publisher a talk names has a page and can be followed (Ramsey, Dec 26 2026) ----
# "the publisher (source channel on YouTube), and speaker isn't clickable… Both should be clickable. And there should be a way for a user
#  to follow the publisher… I want the system to grow organically. So every source/channel and speaker/influencer".
# A talk's own Speaker and Publisher columns say who is in it and who published it. A name the sheet already has an identity or a channel
# for (its display name, an alias, a channel's name) uses that ID; any other name gets an identity of its own, N-<the name, normalized>,
# so the same name is the same page everywhere and stays the same from build to build. These credits are marked (a third item, 1) so the
# sheet's verified ones can still be told apart; both kinds match a follow. A name is never split, merged or guessed at: "A and B" stays
# one name unless the sheet lists them apart.
import unicodedata
def norm(v):
    t = unicodedata.normalize("NFD", str(v or "")); t = "".join(ch for ch in t if not (0x300 <= ord(ch) <= 0x36f or 0x64b <= ord(ch) <= 0x65f or ord(ch) == 0x670)).lower()
    t = re.sub(r"[ʿʾ’'`´]", "", t); t = re.sub(r"[أإآٱ]", "ا", t).replace("ى", "ي").replace("ة", "ه").replace("ـ", "")
    return re.sub(r"[^a-z0-9\u0600-\u06ff]+", " ", t).strip()
byname = {}
for w in who:
    if w["follow"]:
        for n in [w["name"]] + w["aliases"]: byname.setdefault(norm(n), w["id"])
for c in chan:
    if c["follow"]:
        for n in (c["name"], c["name"].split(" — ")[0]): byname.setdefault(norm(n), c["id"])
SKIP = {"", "various", "unknown", "anonymous", "multiple", "multiple speakers", "various speakers", "n a", "na", "none"}
# a prophet, an Imam or a companion is a subject, never a credit (the Dec 25 rule): a talk that names one as its author gives him no page here
try: FIG = {norm(n) for g in json.load(open(os.path.join(PUB, "figures.json"), encoding="utf-8"))["figs"] for n in [g.get("name", "")] + list(g.get("alias") or [])}
except Exception: FIG = set()
FIGX = re.compile(r"\b(zayn al abidin|ibn abi talib|al sadiq|al baqir|al kazim|al rida|al jawad|al hadi|al askari|al mahdi)\b")
TITLE = r"^((dr|sh|shaykh|sheikh|shaikh|ustadh|ustadha|mufti|prof|professor|imam|sayyid|sayed|mawlana|maulana|allamah|mr|mrs|ms)\.?\s+)+"
ORG = re.compile(r"\b(institute|association|office|organization|foundation|center|centre|school|service|court|team|clinic|university|college|productions|media|tv|stuttgart)\b", re.I)
def base(name):
    n = re.sub(r"\s*\([^)]*\)", "", clean(name)); n = re.split(r"\s+[—–]\s+", n)[0]     # "Hank Green — on Aristotle", "Al-Islam.org — hosted recording"
    if " | " in n: n = n.split(" | ")[-1]                                              # the same name in two scripts: the Latin one is shown
    n = re.sub(r",\s+presenting\s+.*$", "", n)                                         # "Plato, presenting Socrates"
    return clean(re.sub(r"\s+(editorial team|contributors|staff)$", "", n, flags=re.I))
def parts(v, people=False):
    out = []
    for p in re.split(r"\s*;\s*|\s+/\s+", str(v or "")):
        b = base(p)
        if not b: continue
        # "Mufti Menk and Dr. Omar Suleiman": several people named together are each their own page, but only when every piece reads as a
        # person's name (a title, or two words or more), so "National Heart, Lung, and Blood Institute" stays one name
        bits = [clean(x) for x in re.split(r",\s+(?:and\s+)?|\s+and\s+", b)] if people else [b]
        ok = len(bits) > 1 and not ORG.search(b) and all(re.match(TITLE, x.lower() + " ") or len(x.split()) >= 2 for x in bits)
        out += bits if ok else [b]
    return out
listed = 0
def ident(name, kind):
    global listed
    k = norm(name)
    if k in SKIP or len(k) < 2 or len(k) > 70 or re.match(r"(english )?(translation|translated|edited|adapted|compiled)\b", k) or re.search(r"\bedition$", k): return ""
    if re.match(r"[A-Za-z ]{3,24}:\s", clean(name)): return ""       # "reader: …", "interviewer: …": a part in one recording, not someone to follow
    k2 = re.sub(TITLE, "", k)                                         # "Dr. Dan Siegel" and "Dan Siegel" are one page
    if not ORG.search(name) and (k in FIG or k2 in FIG or FIGX.search(k)): return ""
    if k in byname: return byname[k]
    if k2 in byname: byname[k] = byname[k2]; return byname[k2]
    if len(k2) < 2: return ""
    # the ID travels in addresses, so it is plain letters, digits and dashes: any other letter is written as its code point
    nid = ("N-" + re.sub(r"[^a-z0-9-]", lambda m: format(ord(m.group()), "x"), k2.replace(" ", "-")))[:80]; byname[k] = byname[k2] = nid; listed += 1
    who.append({"id": nid, "type": "org" if kind == "person" and ORG.search(name) else kind, "name": clean(name), "aliases": [], "role": "", "topics": "", "site": "", "yt": "", "follow": True, "listed": 1})
    return nid
added = 0
for l in LEC["list"]:
    have = {c[0] for c in credits.get(l["id"], [])}
    for name in [x for b in (l.get("by") or []) for x in parts(b, True)]:
        t = ident(name, "person")
        if t and t not in have: credits.setdefault(l["id"], []).append([t, "Source channel" if t.startswith("SC") else "Speaker", 1]); have.add(t); added += 1
    for name in parts(l.get("pub", "")):
        t = ident(name, "org")
        if t and t not in have: credits.setdefault(l["id"], []).append([t, "Source channel" if t.startswith("SC") else "Publisher", 1]); have.add(t); added += 1
print(f"{listed} names given a page of their own, {added} credits from the talks' own Speaker and Publisher columns")

for t in who + chan:
    if t["id"] in PRAY: t["pray"] = 1
out = {"v": "1.1", "who": who, "chan": chan, "credits": credits, "media": [m for m in media if m["live"]], "pending": pending}
json.dump(out, open(os.path.join(PUB, "follow.json"), "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
for line in report[:40]: print("  " + line)
n_t = sum(1 for k in credits if k in TALKS)
print(f"{len(who)} identities ({sum(w['type'] == 'person' for w in who)} people, {sum(w['type'] == 'org' for w in who)} organizations), {len(chan)} channels, "
      f"{sum(len(v) for v in credits.values())} credits on {n_t} talks and {len(credits) - n_t} prayer recordings; {pending} credits wait for verification, {unk} left out; follow.json {os.path.getsize(os.path.join(PUB, 'follow.json')):,} bytes")
