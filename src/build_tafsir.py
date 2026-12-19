#!/usr/bin/env python3
"""Refresh the private copy of the Tafsir master that the server reads when no Google credentials are set.

    python3 src/build_tafsir.py <export>     an .xlsx download of the sheet, or its text export ("## Sheet name: …" sections of CSV)

Writes private_data/tafsir_master.json. That folder is never served and must never be copied under public/.
The server checks every row when it syncs (Admin → Sync Knowledge Bases); this script only carries the cells across as text.
"""
import csv, datetime, io, json, os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, "..", "private_data", "tafsir_master.json")
KEEP = ["Sources", "Commentary", "Surah Context", "Shared Ground", "Framework Links", "Framework", "Questions", "Reviews", "Virtue Directory", "Surahs", "Batch Review"]
SHEET = "1CdxT1fsPNsxacEp7k2BRwlW71sRuEXPZZ6m6V4LdwUk"

def from_text(path):
    parts = re.split(r"(?m)^## Sheet name: (.+)$", open(path, encoding="utf-8").read())
    return {parts[i].strip(): list(csv.reader(io.StringIO(parts[i + 1].lstrip("\n")))) for i in range(1, len(parts), 2)}
def cell(v):
    if v is None: return ""
    if isinstance(v, datetime.time): return f"{v.hour}:{v.minute}"          # a verse such as 3:15 that a spreadsheet took for a time
    if isinstance(v, datetime.datetime): return v.date().isoformat()
    if isinstance(v, float) and v.is_integer(): return str(int(v))
    return str(v)
def from_xlsx(path):
    from openpyxl import load_workbook
    wb = load_workbook(path, read_only=True, data_only=True)
    return {ws.title: [[cell(c) for c in row] for row in ws.iter_rows(values_only=True)] for ws in wb.worksheets}

def main():
    if len(sys.argv) != 2: sys.exit(__doc__)
    tabs = from_xlsx(sys.argv[1]) if sys.argv[1].lower().endswith(".xlsx") else from_text(sys.argv[1])
    missing = [k for k in KEEP if k not in tabs and k != "Batch Review"]
    if missing: sys.exit("These tabs are missing from the export: " + ", ".join(missing))
    index = len([r for r in tabs.get("Verse Index", [])[1:] if any(x.strip() for x in r)])
    out = {"meta": {"origin": f"Tafsir master, exported {datetime.date.today().isoformat()}", "sheet": SHEET, "verse_index_rows": index},
           "tabs": {k: [r for r in tabs[k] if any(str(x).strip() for x in r)] for k in KEEP if k in tabs}}
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    json.dump(out, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print(f"{os.path.relpath(OUT)}: " + ", ".join(f"{k} {len(v) - 1}" for k, v in out["tabs"].items()))
if __name__ == "__main__": main()
