#!/usr/bin/env python3
"""Ways to serve → public/data/service.json (Dec 26 2026; Astra's releases EL-2026.12.26.1 to .3).

Reads the master's tabs "Community Service" (one row per way to serve) and "Event Service Links" (which Islamic occasion invites which
way to serve) from src/content/kb/knowledge_base_tabs.json. The Claude Import Guide's rules (rows 58 to 66, 78):
  - a row is shown only with Active = Yes and Review state = approved, and an https Action URL;
  - Center ID joins the directory; a row whose center is not in the directory is left out and printed;
  - these are undated ways to serve. Nothing here is an event, and the app never makes one from a row;
  - a link to an occasion needs Active = Yes and both ends present. An occasion's own gates (tradition, by choice, by name) are the
    app's to apply when it shows the link.
Every word is the sheet's.

Run from the repo root, after build_centers.py and build_calendar.py:  python3 src/build_service.py
"""
import json, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TABS = os.path.join(ROOT, "src", "content", "kb", "knowledge_base_tabs.json")
OUT = os.path.join(ROOT, "public", "data", "service.json")

def text(v, n=400): return re.sub(r"\s+", " ", str(v if v is not None else "")).strip()[:n]
def url(v):
    s = text(v, 600)
    return s if re.match(r"^https://[^\s/]+\.[^\s]+$", s) else ""
def rows_of(rows):
    if not rows: return []
    H = [text(h, 80) for h in rows[0]]
    return [{H[i]: (r[i] if i < len(r) else "") for i in range(len(H))} for r in rows[1:] if r and text(r[0])]

def main():
    tabs = json.load(open(TABS, encoding="utf-8"))
    centers = {r[0] for r in json.load(open(os.path.join(ROOT, "public", "data", "centers.json"), encoding="utf-8"))["rows"]}
    cal = json.load(open(os.path.join(ROOT, "public", "data", "calendar.json"), encoding="utf-8"))
    occ = set(re.findall(r'"(EV\d{4})"', json.dumps(cal)))
    out, left = [], []
    for d in rows_of(tabs.get("Community Service")):
        sid = text(d.get("Service ID"), 12)
        if text(d.get("Active"), 6).lower() != "yes" or text(d.get("Review state"), 20).lower() != "approved": left.append((sid, "not Active = Yes and approved")); continue
        u = url(d.get("Action URL"))
        if not u: left.append((sid, "its Action URL is not an https link")); continue
        cid = text(d.get("Center ID"), 60)
        if cid and cid not in centers: left.append((sid, "its center is not in the directory: " + cid)); continue
        vs = [int(x) for x in re.findall(r"\d+", text(d.get("Virtue IDs"), 60)) if 1 <= int(x) <= 40]
        out.append({k: v for k, v in {"id": sid, "name": text(d.get("Way to serve"), 140), "center": text(d.get("Center name"), 140), "cid": cid, "give": text(d.get("Contribution"), 20), "cause": text(d.get("Cause"), 30),
            "first": text(d.get("First step"), 500), "confirm": text(d.get("What to confirm"), 400), "label": text(d.get("Action label"), 40) or "Open", "url": u, "reach": text(d.get("Reach"), 20),
            "city": text(d.get("City"), 80), "cc": text(d.get("Country"), 4), "timing": text(d.get("Timing"), 80), "partner": text(d.get("Program or partner"), 140), "v": vs, "cat": text(d.get("Event category"), 40)}.items() if v})
    ids = {s["id"] for s in out}
    links, seen, n = {}, set(), 0
    for d in rows_of(tabs.get("Event Service Links")):
        ev, sid = text(d.get("Event ID"), 8), text(d.get("Service ID"), 12)
        if text(d.get("Active"), 6).lower() != "yes" or (ev, sid) in seen: continue
        if ev not in occ or sid not in ids: left.append((ev + "→" + sid, "one end is not shown by the app")); continue
        seen.add((ev, sid)); n += 1
        links.setdefault(ev, []).append({"s": sid, "inv": text(d.get("Invitation"), 400), "kind": text(d.get("Connection"), 30)})
    with open(OUT, "w", encoding="utf-8") as f: json.dump({"v": 1, "list": out, "links": links}, f, ensure_ascii=False, separators=(",", ":"))
    print(f"service.json: {len(out)} ways to serve at {len({s.get('cid') for s in out if s.get('cid')})} centers ({sum(1 for s in out if s.get('cat'))} tagged for an event category); {n} links to {len(links)} occasions.")
    for sid, why in left: print("  left out:", sid, "·", why)

if __name__ == "__main__": main()
