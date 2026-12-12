"""Build public/data/prayer.json from the Prayer Knowledge Base (master: Ramsey's Google Sheet
"Entrusted Companion • Prayer Knowledge Base", 1fS9rBm1_lKzRUh9EDuYMaTVU0I1eQOfsh-R_qq9Gh1w,
exported to src/content/prayer_kb.md). J = Twelver Jaʿfari (Sistani). H = Sunni Hanafi."""
import csv, io, json, os, re
HERE = os.path.dirname(os.path.abspath(__file__))
SRC = os.path.join(HERE, "content", "prayer_kb.md")
OUT = os.path.join(HERE, "..", "public", "data", "prayer.json")

text = open(SRC, encoding="utf-8").read()
sheets = {}
for part in re.split(r"^## Sheet name: ", text, flags=re.M)[1:]:
    name, _, body = part.partition("\n")
    rows = list(csv.reader(io.StringIO(body.strip())))
    head, data = rows[0], [r for r in rows[1:] if any(c.strip() for c in r)]
    sheets[name.strip()] = [dict(zip(head, r)) for r in data]

# Checked Dec 12 2026 through YouTube's own lookup. Videos whose titles are in Russian are left out
# until someone confirms they are in English.
VIDEO_CHECK = {"kjtaHVfKfqU": "How to Pray in Islam: Step-by-Step Salah for New Muslims · 877-Why-Islam", 
    "s-wjVYxNxrw": "How to perform Wudhu (Ablution) according to Shia Islam · Imam Hussein TV 3",
    "lSmjLl9J0Mk": "How to Pray Fajr/Subh (Morning) Prayer · Noor Islamic Education",
    "ZRzuULyzKgM": "How to Pray Noon & Afternoon (Dhuhr/ʿAsr) Prayers · Noor Islamic Education",
    "Vg_IRxrpl0w": "How to Pray Maghrib Prayer · Noor Islamic Education",
    "lu3Muwd4SiE": "How to Pray ʿIsha Prayer · Noor Islamic Education",
    "VZ0U_xPTom0": "How to Make a Quick Sunna Wudu in the Hanafi School · SeekersGuidance",
    "0QzCnV09lyU": "How to perform prayer · Fajr · Sajda Media",
    "K0iRm8ykvCQ": "How to pray salah for women · Fajr · Sajda Media",
    "sdIAzgDaylc": "Muslim prayer · ʿAsr prayer · Sajda Media",
    "Y_Hw4tJcuA4": "How to pray · Maghrib prayer · Sajda Media",
}
HIDE = {"XJa9pM0JijE", "NqCYp0U8h7M", "90Lby46C2o8"}
PLAYLIST = "How to Pray Salat · Imam Hussein TV 3 (playlist)"

def yt(url):
    m = re.search(r"[?&]v=([A-Za-z0-9_-]{11})", url or ""); return m.group(1) if m else ""

# Add-ons chosen in the app beta, outside the master sheet. Move them into the sheet when it is next revised.
sheets["Sources"].append({"Source ID": "HVN", "Source title": "How to Pray in Islam: Step-by-Step Salah for New Muslims · 877-Why-Islam", "URL": "https://www.youtube.com/watch?v=kjtaHVfKfqU", "Publisher domain": "youtube.com", "Source type": "Video"})
sheets["Media"].append({"Media ID": "HVN", "Path": "H", "URL": "https://www.youtube.com/watch?v=kjtaHVfKfqU", "Title": "How to Pray in Islam: Step-by-Step Salah for New Muslims · 877-Why-Islam"})
for mod, o in (("H01", 7), ("H15", 13)):
    sheets["Cards"].append({"Module ID": mod, "Card ID": f"{mod}.N", "Order": str(o), "Type": "Resource", "Prompt": "For new Muslims  ·  every word on screen in Arabic and English", "Body": "https://www.youtube.com/watch?v=kjtaHVfKfqU", "Sources": "HVN"})
sources = {s["Source ID"]: {"t": s["Source title"].replace(" - YouTube", ""), "u": s["URL"], "d": s["Publisher domain"], "k": s["Source type"]} for s in sheets["Sources"]}
media = {}
for m in sheets["Media"]:
    v = yt(m["URL"])
    if v in HIDE: continue
    media[m["Media ID"]] = {"p": m["Path"], "t": VIDEO_CHECK.get(v, PLAYLIST if "playlist" in m["URL"] else m["Title"].replace(" - YouTube", "")), "u": m["URL"], "v": v}

cards = {}
for c in sheets["Cards"]:
    if c["Type"] == "Resource":
        v = yt(c["Body"])
        if v in HIDE: continue
        if v in VIDEO_CHECK: c["Prompt"] = c["Prompt"]  # label stays; the title is shown from media
    cards.setdefault(c["Module ID"], []).append({"id": c["Card ID"], "o": int(c["Order"] or 0), "type": c["Type"], "h": c["Prompt"].strip(), "b": c["Body"].strip(), "src": c["Sources"].split()})
for v in cards.values(): v.sort(key=lambda x: x["o"])

modules = []
for m in sheets["Modules"]:
    modules.append({"id": m["Module ID"], "p": m["Path"], "o": int(m["Order"]), "title": m["Title"], "q": m["Qur’an"], "day": int(m["Day"] or 0),
                    "heart": m["Heart reflection"], "src": m["Sources"].split(), "status": m["Status"], "cards": cards.get(m["Module ID"], [])})

out = {
    "about": {"J": "Twelver Shia · Jaʿfari, following Ayatollah al-Sistani", "H": "Sunni · Hanafi"},
    "modules": modules,
    "prayers": [{"id": p["Prayer ID"], "p": p["Path"], "name": p["Prayer"], "rounds": int(p["Rounds"]), "time": p["Local time guidance"], "niyyah": p["Intention example"], "media": p["Media ID"] if yt(p["Video URL"]) not in HIDE else ""} for p in sheets["Prayers"]],
    "rounds": [{"id": r["Round ID"], "prayer": r["Prayer ID"], "p": r["Path"], "n": int(r["Round"]), "stand": r["Standing"], "pre": r["Before bow"], "after": r["After pair"]} for r in sheets["Rounds"]],
    "calls": [{"p": c["Path"], "o": int(c["Order"]), "say": c["Say"], "mean": c["Meaning and use"], "adhan": int(c["Adhān count"] or 0), "iqamah": int(c["Iqāmah count"] or 0)} for c in sheets["Calls"]],
    "recite": {r["Line ID"]: {"p": r["Path"], "when": r["When"], "tr": r["Transliteration"], "en": r["English meaning"]} for r in sheets["Recitations"]},
    "media": media, "sources": sources,
    "map": [{"id": x["ID"], "day": int(x["Day"]), "reading": x["Reading"], "reflect": x["Reflection"], "area": x["App area"], "act": x["One action"]} for x in sheets["Manuscript Map"]],
    "protocol": [{"intent": x["User intent"], "mods": x["Module suffixes"].split(), "how": x["Suggested handling"]} for x in sheets["Agent Protocol"]],
}
json.dump(out, open(OUT, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
print(f"prayer.json: {len(modules)} modules, {sum(len(m['cards']) for m in modules)} cards, {len(media)} media, {len(sources)} sources, {os.path.getsize(OUT)//1024} KB")
