#!/usr/bin/env python3
"""Build public/data/lectures.json: the Lectures module's shared list, from the master sheet's tab "Lectures to Learn"
(Ramsey, Dec 22 2026).

Run from the repo root:  python3 src/build_lectures.py     (after build_kbtabs.py)
Every word is the sheet's. A lecture is found by its ID (L001 …); the order of the rows is the order the list opens in.
A row is left out, and named when this runs, when the sheet says YouTube will not play it inside another page, when it
has no video id, or when its listing scope is not "Shared catalog" (a member's own lecture lives on their profile, and a
member's lecture an admin made public comes from the server, never from this file).
The virtue numbers, disease IDs, chambers and verses of each row are checked against the app's own lists.
The sheet's review columns are kept beside each lecture ("Source-screened; full viewing pending"), and its "Mapping basis"
is shown on every lecture's page: the links to verses, virtues and diseases are the Entrusted team's, not the speaker's.
"""
import json, os, re
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
T = json.load(open(os.path.join(HERE, "content/kb/knowledge_base_tabs.json"), encoding="utf-8"))
QV = {(v[0], v[1]) for v in json.load(open(os.path.join(ROOT, "public/data/quran.json"), encoding="utf-8"))["verses"]}
VN = {int(r[0]) for r in T["Virtues"][1:] if r and r[0].strip().isdigit()}
DN = {r[1] for r in T["The Forty Diseases"][1:] if len(r) > 1 and re.match(r"D\d\d$", r[1])}
clean = lambda s: re.sub(r"[ \t]+", " ", str(s or "")).strip()
semi = lambda s: [clean(x) for x in str(s or "").split(";") if x.strip()]
MOD = {"Faith": "faith", "Great Thinkers": "thinkers"}
h, *rs = T["Lectures to Learn"]
out, skipped = [], []
for i, r in enumerate(rs):
    if not any(c.strip() for c in r): continue
    r = dict(zip(h, r + [""] * (len(h) - len(r)))); L = r["Lecture ID"]
    assert re.match(r"L\d{3}$", L) and r["Module"] in MOD, (L, r["Module"])
    vid = clean(r["YouTube video ID"])
    why = "" if re.match(r"^[A-Za-z0-9_-]{11}$", vid) else "no video id"
    if not why and r["YouTube embed allowed"].strip().lower() != "true": why = "YouTube does not let it play inside another page"
    if not why and r["YouTube playback status"].strip().upper() != "OK": why = "playback status: " + r["YouTube playback status"]
    if not why and clean(r["Listing scope"]) != "Shared catalog": why = "listing scope: " + r["Listing scope"]
    if why: skipped.append((L, r["Talk title"], why)); continue
    assert vid in r["YouTube URL"] and vid in r["Embed URL"], L
    m = re.search(r"[?&](?:t|start)=(\d+)", r["Embed URL"]) or re.search(r"[?&]t=(\d+)s?", r["YouTube URL"])
    vs = [int(x) for x in re.findall(r"\d+", r["Virtue IDs"])]; ds = re.findall(r"D\d\d", r["Disease IDs"]); ch = re.findall(r"CH[1-4]|CENTER", r["Chamber IDs"])
    assert vs and set(vs) <= VN and set(ds) <= DN and ch, L
    refs = []
    for x in semi(r["Qur’an references"]):
        q = re.match(r"^(\d{1,3}):(\d{1,3})(?:[–-](\d{1,3}))?$", x); assert q, (L, x)
        su, a, b = int(q.group(1)), int(q.group(2)), int(q.group(3) or q.group(2)); assert (su, a) in QV and (su, b) in QV, (L, x)
        refs.append(f"{su}:{a}" + (f"–{b}" if b != a else ""))
    hh, mm, ss = (int(x) for x in r["Exact duration (hh:mm:ss)"].split(":"))
    secs = int(float(r["Duration seconds"] or 0)) or hh * 3600 + mm * 60 + ss
    out.append({"id": L, "n": len(out) + 1, "title": clean(r["Talk title"]), "by": semi(r["Speaker(s)"]), "mod": MOD[r["Module"]], "cat": clean(r["Category"]), "format": clean(r["Format"]),
                "tags": semi(r["Topic tags"]), "when": clean(r["When to choose"]), "sum": clean(r["Talk summary"]), "link": clean(r["Entrusted Living connection"]),
                "virtues": vs, "diseases": ds, "chambers": ch, "quran": refs, "practice": clean(r["Reflection / practice"]), "r5": semi(r["5Rs tags"]),
                "vid": vid, "t": int(m.group(1)) if m else 0, "secs": secs, "views": int(float(r["YouTube views"] or 0)),
                "pub": clean(r["Publisher / source"]), "src": clean(r["Primary source URL"]), "lang": clean(r["Language"]),
                "note": clean(r["Use and interpretation notes"]), "basis": clean(r["Mapping basis"]), "review": clean(r["App review status"]), "checked": clean(r["Checked on"])})
assert len({x["id"] for x in out}) == len(out) and len({x["vid"] for x in out}) == len(out)
data = {"about": "From the master sheet's tab 'Lectures to Learn', word for word (src/build_lectures.py).", "checked": max((x["checked"] for x in out), default=""), "list": out}
BANNED = re.compile(re.search(r'BANNED = re\.compile\(r"(.+)"\)', open(os.path.join(HERE, "build_kb.py"), encoding="utf-8").read()).group(1))
hits = sorted(set(m.group(0) for m in BANNED.finditer(json.dumps([{k: v for k, v in x.items() if k not in ("vid", "src")} for x in out], ensure_ascii=False))))
if hits: raise SystemExit("Stopped: these references are not allowed in the app: " + ", ".join(hits))
P = os.path.join(ROOT, "public/data/lectures.json")
json.dump(data, open(P, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
for s in skipped: print("  left out:", *s)
print(f"{len(out)} lectures ({sum(x['mod'] == 'faith' for x in out)} Faith, {sum(x['mod'] == 'thinkers' for x in out)} Great Thinkers), {sum(x['secs'] for x in out) // 3600} hours, lectures.json {os.path.getsize(P):,} bytes")
