#!/usr/bin/env python3
"""Build public/data/centers.json, the directory of mosques, Islamic centers and schools the app searches.

The source of truth is the Google Sheet "Entrusted Companion | Mosques, Islamic Centers and Schools" (tab "Directory").
Usage: download the sheet as .xlsx, then run   python3 src/build_centers.py path/to/the.xlsx
Needs openpyxl (pip install openpyxl). The .xlsx is not kept in this repository; only the fields the app shows are.
"""
import json, os, sys, datetime
import openpyxl

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "public", "data", "centers.json")
TYPES = ["Mosque", "Islamic center", "Prayer space", "Private school", "School", "Higher education", "Organization"]

def url(v):
    v = str(v or "").strip()
    return v if v.lower().startswith(("http://", "https://")) and " " not in v and len(v) < 300 else ""

def email(v):
    """an address from a column named Email, Email address or Contact email, when the sheet has one"""
    v = str(v or "").strip()
    return v if 5 < len(v) < 120 and v.count("@") == 1 and " " not in v and "." in v.split("@")[1] else ""

SOC = {"Facebook": "facebook", "Instagram": "instagram", "YouTube": "youtube", "X": "x", "LinkedIn": "linkedin", "TikTok": "tiktok"}
def https(v):
    """a link the app will open: https only, as the Claude Import Guide asks for the volunteer and social links"""
    v = str(v or "").strip()
    return v if v.lower().startswith("https://") and " " not in v and len(v) < 300 else ""
def person(v):
    v = " ".join(str(v or "").split())[:80]
    return "" if v.lower() in ("none", "n/a", "unknown", "-") else v

def text(v, n=160):
    return " ".join(str(v if v is not None else "").split())[:n]

def num(v):
    try: return round(float(v), 5)
    except (TypeError, ValueError): return None

def main(path):
    wb = openpyxl.load_workbook(path, read_only=True, data_only=True)
    rows = list(wb["Directory"].iter_rows(values_only=True))
    hi = next(i for i, r in enumerate(rows) if r and r[0] == "Name")
    H = [str(h) for h in rows[hi]]
    out, seen, trad = [], set(), {}
    for r in rows[hi + 1:]:
        d = dict(zip(H, r))
        name, cid = text(d.get("Name"), 140), text(d.get("Center ID"), 40)
        if not name or not cid or cid in seen: continue
        seen.add(cid)
        t = text(d.get("Type"), 40)
        if t not in TYPES: TYPES.append(t)
        alt = text(d.get("Other listed names"), 200)
        out.append([cid, name, "" if alt.lower() == name.lower() else alt, text(d.get("City or locality"), 80), text(d.get("Region"), 60), text(d.get("Country"), 4).upper(),
                    TYPES.index(t), num(d.get("Latitude")), num(d.get("Longitude")), text(d.get("Street"), 120), text(d.get("Listed postal code"), 16),
                    url(d.get("Homepage")), text(d.get("Phone"), 24), url(d.get("Donation page • check")), url(d.get("Events or calendar")), email(d.get("Email") or d.get("Email address") or d.get("Contact email")),
                    https(d.get("Volunteer URL")), {k: https(d.get(h)) for h, k in SOC.items() if https(d.get(h))} or 0, person(d.get("Imam or sheikh")) or person(d.get("Key leader"))])
        if d.get("Tradition"): trad[text(d.get("Affiliation evidence"), 60) or "no evidence given"] = trad.get(text(d.get("Affiliation evidence"), 60) or "no evidence given", 0) + 1
    data = {"v": 1, "at": datetime.date.today().isoformat(), "types": TYPES,
            "cols": ["id", "name", "alt", "city", "region", "cc", "type", "lat", "lng", "street", "postal", "web", "phone", "donate", "events", "email", "vol", "so", "lead"], "rows": out}
    with open(OUT, "w", encoding="utf-8") as f: json.dump(data, f, ensure_ascii=False, separators=(",", ":"))
    print(f"{len(out)} centers → {os.path.relpath(OUT)} ({os.path.getsize(OUT):,} bytes); {sum(1 for r in out if r[16])} volunteer links, {sum(1 for r in out if r[17])} with social links, {sum(1 for r in out if r[18])} with a leader named")
    # The directory's Tradition column is NOT read: the app never guesses a center's tradition, and most of these cells rest on the listing's name.
    if trad: print("  Tradition cells in the directory (not used by the app), by their evidence:", dict(sorted(trad.items(), key=lambda kv: -kv[1])))
    # The Center Branding tab is kept for src/build_brand.py (the .xlsx itself is not kept in the repository)
    if "Center Branding" in wb.sheetnames:
        cb = [[("" if c is None else str(c).strip()) for c in r] for r in wb["Center Branding"].iter_rows(values_only=True) if r and any(c is not None for c in r)]
        with open(os.path.join(HERE, "content", "kb", "center_branding.json"), "w", encoding="utf-8") as f: json.dump(cb, f, ensure_ascii=False, indent=1)
        print(f"  Center Branding: {len(cb) - 1} rows → src/content/kb/center_branding.json")

if __name__ == "__main__":
    if len(sys.argv) != 2: sys.exit(__doc__)
    main(sys.argv[1])
