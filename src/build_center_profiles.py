#!/usr/bin/env python3
"""What the master sheet says of the religious centers → public/data/center_profiles.json (Dec 25 2026, late).

Reads the tab "Religious Centers" from src/content/kb/knowledge_base_tabs.json (bring the sheet in first with build_kbtabs.py).
One row per center, found by its Center ID in the directory (public/data/centers.json). The app never guesses a center's
tradition: an empty Tradition cell means none is on record. A row is left out, and printed, when Active is No, when its ID
is not in the directory, or when a link is not an https address.

Run from the repo root:  python3 src/build_center_profiles.py
"""
import json, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TABS = os.path.join(ROOT, "src", "content", "kb", "knowledge_base_tabs.json")
OUT = os.path.join(ROOT, "public", "data", "center_profiles.json")
TRAD = {"sunni": "sunni", "shia": "shia", "shi'a": "shia", "shi‘a": "shia", "shiite": "shia", "other": "other"}
SOC = {"WhatsApp": "whatsapp", "Facebook": "facebook", "Instagram": "instagram", "YouTube": "youtube", "X": "x", "TikTok": "tiktok", "Telegram": "telegram"}

def text(v, n=200): return re.sub(r"\s+", " ", str(v if v is not None else "")).strip()[:n]
def url(v):
    s = text(v, 500)
    return s if re.match(r"^https://[^\s/]+\.[^\s]+$", s) else ""

def main():
    tabs = json.load(open(TABS, encoding="utf-8"))
    rows = tabs.get("Religious Centers") or []
    ids = {r[0] for r in json.load(open(os.path.join(ROOT, "public", "data", "centers.json"), encoding="utf-8"))["rows"]}
    out, left = {}, []
    if rows:
        H = [text(h, 80) for h in rows[0]]
        col = lambda name: next((i for i, h in enumerate(H) if h == name or h.startswith(name + " ")), -1)
        for r in rows[1:]:
            get = lambda name: (r[col(name)] if 0 <= col(name) < len(r) else "")
            cid = text(get("Center ID"), 60)
            if not cid: continue
            if text(get("Active"), 8).lower() == "no": left.append((cid, "Active = No")); continue
            if cid not in ids: left.append((cid, "not in the directory")); continue
            tr = TRAD.get(text(get("Tradition"), 20).lower(), "")
            if text(get("Tradition"), 20) and not tr: left.append((cid, "Tradition is not Sunni, Shia or Other: " + text(get("Tradition"), 20)))
            p = {}
            if tr: p["tr"] = tr
            for name, key in (("Logo URL", "logo"), ("Live stream", "live")):
                v = text(get(name), 500)
                if v and not url(v): left.append((cid, name + " is not an https link"))
                elif v: p[key] = v
            if text(get("Imam or leader"), 80): p["leader"] = text(get("Imam or leader"), 80)
            so = {}
            for name, key in SOC.items():
                v = text(get(name), 500)
                if v and not url(v): left.append((cid, name + " is not an https link"))
                elif v: so[key] = v
            if so: p["so"] = so
            if p: out[cid] = p
    with open(OUT, "w", encoding="utf-8") as f: json.dump({"v": 1, "centers": out}, f, ensure_ascii=False, separators=(",", ":"))
    print(f"{len(rows) - 1 if rows else 0} rows in the tab; {len(out)} centers with something on record ({sum(1 for p in out.values() if p.get('tr'))} with a tradition) → {os.path.relpath(OUT, ROOT)}")
    for cid, why in left: print("  left out or skipped:", cid, "·", why)

if __name__ == "__main__": main()
