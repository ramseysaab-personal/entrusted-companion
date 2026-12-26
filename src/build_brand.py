#!/usr/bin/env python3
"""Suggested artwork and volunteer links for profiles → public/data/brand.json (Dec 26 2026; Astra's release EL-2026.12.26.3).

Reads two tables:
  - the master's tab "Profile Branding" (people, organizations and channels, keyed by their follow ID) from
    src/content/kb/knowledge_base_tabs.json;
  - the directory workbook's tab "Center Branding" (keyed by Center ID), kept by build_centers.py as
    src/content/kb/center_branding.json; and, as an older fallback, the Logo URL column of the master's tab "Religious Centers".

What it writes is a list of CANDIDATES, not of pictures to show. The Claude Import Guide (rows 69 to 77): "Opened alone does not grant
publication rights… Use approved artwork only." The app shows a candidate to members only after an Entrusted admin approved it for that
profile (kept in the app's database, never in the sheet), or shows the picture the profile's own manager uploaded.
A picture is listed only when the sheet's check says the file itself Opened and its address is https. Colors are suggestions too.
A row is left out, and printed, when its ID is not a center in the directory or a follow target the app knows.

Run from the repo root, after build_centers.py and build_follow.py:  python3 src/build_brand.py
"""
import json, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
KB = os.path.join(ROOT, "src", "content", "kb")
OUT = os.path.join(ROOT, "public", "data", "brand.json")

def text(v, n=200): return re.sub(r"\s+", " ", str(v if v is not None else "")).strip()[:n]
def url(v):
    s = text(v, 600)
    return s if re.match(r"^https://[^\s/]+\.[^\s]+$", s) else ""
def color(v):
    s = text(v, 9)
    return s.upper() if re.match(r"^#[0-9A-Fa-f]{6}$", s) else ""

def rows_of(rows):
    if not rows: return []
    H = [text(h, 80) for h in rows[0]]
    return [{H[i]: (r[i] if i < len(r) else "") for i in range(len(H))} for r in rows[1:] if r and text(r[0])]

def entry(d):
    e = {}
    if text(d.get("Image check")).lower() == "opened" and url(d.get("Portrait or logo URL")): e["logo"] = url(d.get("Portrait or logo URL"))
    if text(d.get("Banner check")).lower() == "opened" and url(d.get("Banner URL")): e["banner"] = url(d.get("Banner URL"))
    if color(d.get("Primary color")): e["c1"] = color(d.get("Primary color"))
    if color(d.get("Secondary color")): e["c2"] = color(d.get("Secondary color"))
    if text(d.get("Credit and context"), 300): e["note"] = text(d.get("Credit and context"), 300)
    if text(d.get("Profile source"), 300) and url(d.get("Profile source")): e["src"] = url(d.get("Profile source"))
    if url(d.get("Volunteer URL")): e["vol"] = url(d.get("Volunteer URL")); e["volLabel"] = text(d.get("Action label"), 40) or "Get involved"
    return e

def main():
    tabs = json.load(open(os.path.join(KB, "knowledge_base_tabs.json"), encoding="utf-8"))
    centers = {r[0] for r in json.load(open(os.path.join(ROOT, "public", "data", "centers.json"), encoding="utf-8"))["rows"]}
    fol = json.load(open(os.path.join(ROOT, "public", "data", "follow.json"), encoding="utf-8"))
    known = set()
    for v in fol.values():
        if isinstance(v, list): known |= {x.get("id") for x in v if isinstance(x, dict) and x.get("id")}
        elif isinstance(v, dict): known |= set(v.keys())
    who, cen, left = {}, {}, []
    for d in rows_of(tabs.get("Profile Branding")):
        pid = text(d.get("Profile ID"), 40); e = entry(d)
        if pid not in known: left.append((pid, "not a person, organization or channel the app lists")); continue
        if e: who[pid] = e
    cb_path = os.path.join(KB, "center_branding.json")
    for d in rows_of(json.load(open(cb_path, encoding="utf-8")) if os.path.exists(cb_path) else []):
        cid = text(d.get("Profile ID"), 60); e = entry(d)
        if cid not in centers: left.append((cid, "not in the directory")); continue
        if e: cen[cid] = e
    for d in rows_of(tabs.get("Religious Centers")):  # the older single column: a fallback candidate, reviewed like the rest
        cid = text(d.get("Center ID"), 60); u = url(d.get("Logo URL"))
        if u and cid in centers and "logo" not in cen.get(cid, {}): cen.setdefault(cid, {})["logo"] = u; cen[cid]["old"] = 1
    with open(OUT, "w", encoding="utf-8") as f: json.dump({"v": 1, "who": who, "centers": cen}, f, ensure_ascii=False, separators=(",", ":"))
    pics = lambda m: (sum(1 for e in m.values() if e.get("logo")), sum(1 for e in m.values() if e.get("banner")))
    print(f"brand.json: {len(who)} people, organizations and channels ({pics(who)[0]} portraits or logos, {pics(who)[1]} banners, {sum(1 for e in who.values() if e.get('vol'))} volunteer links); "
          f"{len(cen)} centers ({pics(cen)[0]} logos, {pics(cen)[1]} banners). All are candidates until an Entrusted admin approves them.")
    for pid, why in left: print("  left out:", pid, "·", why)

if __name__ == "__main__": main()
