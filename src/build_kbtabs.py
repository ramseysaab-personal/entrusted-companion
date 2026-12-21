#!/usr/bin/env python3
"""Refresh src/content/kb/knowledge_base_tabs.json from an export of the master Google Sheet
("Forty Entrusted Virtues — Knowledge Base", 1tp2_F2OlkICZKijB4bMP0DusdTeesH3KgPAjJEoXFFY).

Usage:  python3 src/build_kbtabs.py path/to/export.xlsx
        (File → Download → Microsoft Excel in Google Sheets, or the Drive connector's export.)
The export is never kept in this repository. Every tab is copied cell for cell, as text. Two tabs keep the names
build_kb.py has always read them under ("Four Chambers", "_virtue_ids"); the others keep the sheet's own names.
A cell the export turned into a date (the sheet holds "4, 29, 32") keeps the value already in the repo copy, and
is listed when this runs. After this:  python3 src/build_kb.py && python3 src/watch.py && python3 src/build_diseases.py
"""
import json, os, re, sys
import openpyxl

HERE = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(HERE, "content/kb/knowledge_base_tabs.json")
KEEP_NAME = {"Four Chambers ↔ Virtues": "Four Chambers"}
old = json.load(open(OUT, encoding="utf-8")) if os.path.exists(OUT) else {}
wb = openpyxl.load_workbook(sys.argv[1], data_only=True)
out, dates = {}, []
for ws in wb.worksheets:
    name = KEEP_NAME.get(ws.title, ws.title); rows = []; was = old.get(name, [])
    for i, r in enumerate(ws.iter_rows(values_only=True)):
        row = []
        for j, c in enumerate(r):
            if c is None: v = ""
            elif isinstance(c, float) and c == int(c): v = str(int(c))
            elif hasattr(c, "isoformat"):   # a date the export made up from text such as "4, 29, 32"
                v = was[i][j] if i < len(was) and j < len(was[i]) and was[i][j] else str(c); dates.append((name, i + 1, j + 1, v))
            else: v = str(c)
            row.append(v)
        while row and row[-1] == "": row.pop()
        rows.append(row)
    while rows and not rows[-1]: rows.pop()
    out[name] = rows
# build_kb.py reads this small marker to know the virtues carry their December 2026 numbers
out["_virtue_ids"] = old.get("_virtue_ids", [["v"], ["2"]])
json.dump(out, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(len(out), "tabs →", OUT)
for k, v in out.items(): print(f"  {k}: {len(v)} rows")
for d in dates: print("  kept as text (the export made it a date):", d)
