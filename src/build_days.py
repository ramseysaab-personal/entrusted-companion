#!/usr/bin/env python3
"""The ten-day guide, from the YouTube descriptions Ramsey wrote for each day's recording.

  python3 src/build_days.py

Reads src/content/youtube_days.txt (Day 0 to Day 10: chapter times, Before you begin, Carry these lessons,
Hold this verse, Ask yourself, Practice today) and writes src/content/reading_days.json in the shape the app
already uses. The video ids and lengths are those of the playlist on Dec 21 2026 (VIDEOS below): when a day is
re-recorded, change its id and length here, replace the text file, and run this again.
The "Optional companion app prompt" inside a day's practice becomes `prompt`, so the app can offer it as a button.
"""
import json, os, re
HERE = os.path.dirname(os.path.abspath(__file__))
VIDEOS = {0: ("JfGg1HoeeAQ", "18:05"), 1: ("ry9yIr47ZIo", "35:56"), 2: ("3_t96WHw_X8", "38:55"), 3: ("DwExyW7ZkiY", "39:03"),
          4: ("MpL74yb_Phk", "47:49"), 5: ("4-PBjTB5sWs", "45:14"), 6: ("8A8lVn2ZA8A", "46:54"), 7: ("klPCWGvdRUM", "44:54"),
          8: ("7mrU2ieyA2U", "33:10"), 9: ("5v1tvWB5ei0", "35:44"), 10: ("75Xvw_f8qgQ", "27:31")}
PLAYLIST = "PLH7XEj_KFqRc"
WHOLE = ["Pause. Bismillāh. WWPG.", "The past can teach me. It cannot obey me."]  # lesson titles that hold a full stop
secs = lambda t: sum(int(x) * 60 ** i for i, x in enumerate(reversed(t.split(":"))))
mmss = lambda s: f"{s // 60:02d}:{s % 60:02d}"

def parse(block):
    lines = [l.rstrip() for l in block.strip().split("\n")]
    m = re.match(r"DAY (\d+) — (.+)$", lines[0]); assert m, lines[0]
    day, title = int(m[1]), m[2].strip(); vid, total = VIDEOS[day]
    segs, i = [], 1
    while i < len(lines) and re.match(r"\d\d:\d\d ", lines[i]): segs.append((lines[i][:5], lines[i][6:].strip())); i += 1
    ends = [secs(s) for s, _ in segs[1:]] + [secs(total)]
    segments = [{"start": s, "length": mmss(e - secs(s)), "title": t} for (s, t), e in zip(segs, ends)]
    sec, cur = {}, None
    for l in lines[i:]:
        h = re.match(r"(Before you begin|Carry these lessons|Hold this verse|Hold these words|Ask yourself|Practice today):$", l)
        if h: cur = h[1]; sec[cur] = []; continue
        if l.startswith("After the ten days:"): sec["after"] = [l[len("After the ten days:"):].strip()]; cur = None; continue
        if cur and l.strip(): sec[cur].append(re.sub(r"^\*\s*", "", l.strip()))
    lessons = []
    for l in sec["Carry these lessons"]:
        whole = next((w for w in WHOLE if l.startswith(w + " ")), None)
        t, x = (whole, l[len(whole):]) if whole else l.split(". ", 1) if not l.startswith("“") else re.match(r"(“[^”]+”)\s*(.*)$", l).groups()
        lessons.append({"title": t.rstrip("."), "text": x.strip()})
    hold = (sec.get("Hold this verse") or sec.get("Hold these words"))[0]
    vm = re.match(r"(“.+”)\s+(Qur’an .+)$", hold)
    practice = " ".join(sec["Practice today"]); prompt = ""
    pm = re.search(r"\s*Optional companion app prompt: “([^”]+)”\s*", practice)
    if pm: prompt = pm[1]; practice = (practice[:pm.start()] + " " + practice[pm.end():]).strip()
    d = {"day": day, "title": title, "listen": total, "video": vid, "segments": segments, "before_you_begin": " ".join(sec["Before you begin"]),
         "lessons": lessons, "verse_text": vm[1] if vm else hold, "verse_ref": vm[2] if vm else "", "questions": sec["Ask yourself"], "practice": practice, "prompt": prompt}
    if sec.get("after"): d["after"] = sec["after"][0]
    return d

txt = open(os.path.join(HERE, "content/youtube_days.txt"), encoding="utf-8").read()
days = [parse(b) for b in re.split(r"\n=+\n", txt) if b.strip()]
assert [d["day"] for d in days] == list(range(11)), [d["day"] for d in days]
for d in days: assert sum(secs(s["length"]) for s in d["segments"]) == secs(d["listen"]) and all(secs(s["length"]) > 0 for s in d["segments"]), d["day"]
out = {"source": "Ramsey's YouTube descriptions for the Dec 21 2026 recordings (src/content/youtube_days.txt)", "playlist": PLAYLIST, "days": days}
json.dump(out, open(os.path.join(HERE, "content/reading_days.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print(len(days), "days;", sum(len(d["segments"]) for d in days), "parts;", sum(len(d["lessons"]) for d in days), "lessons;", sum(1 for d in days if d["prompt"]), "prompts")
