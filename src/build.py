# Builds public/index.html from src/template.html + src/views.js + the content files.
# Run from the repo root:  python3 src/build.py
import json, re, os
HERE = os.path.dirname(os.path.abspath(__file__)); ROOT = os.path.dirname(HERE)
K = os.path.join(HERE, "content") + "/"
def js(o): return json.dumps(o, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
days = json.load(open(K + "reading_days.json"))["days"]
truths = json.load(open(K + "truths.json"))["truths"]
care = json.load(open(K + "care.json"))
verses = [{"ref": v["ref"], "text": v["text"].replace("\\!", "!").replace("\\", "")} for v in json.load(open(K + "verses.json"))]
hadith = json.load(open(K + "hadith_v2.json"))
appendix = open(os.path.join(HERE, "appendix.txt")).read()
# Glossary entries ("Term — definition" lines between the Glossary heading and the Note on Sources)
glossary = []; _sec = _sub = ""; _on = False
for _ln in appendix.splitlines():
    _l = _ln.strip()
    if _l.startswith("## "): _on = "Glossary" in _l; continue
    if not _on: continue
    if _l.startswith("### "):
        _h = _l[4:].strip()
        if re.match(r"^[IVX]+\.", _h): _sec = re.sub(r"^[IVX]+\.\s*", "", _h).title().replace(" Of ", " of ").replace(" And ", " and "); _sub = ""
        else: _sub = _h
        continue
    _m = re.match(r"^(.{1,90}?) — (.+)$", _l)
    if _m: glossary.append({"t": _m.group(1).strip(), "d": _m.group(2).strip(), "g": _sec, "s": _sub})
# The appendix's Visuals, Frameworks and Sources pages. The same list of what the app never draws on (BANNED in
# build_kb.py) is checked here, so a page cannot carry one of those names into the app.
appx = json.load(open(K + "appendix_pages.json"))["pages"]
_banned = re.compile(re.search(r'BANNED = re\.compile\(r"(.+)"\)', open(os.path.join(HERE, "build_kb.py")).read()).group(1))
_hits = sorted(set(m.group(0) for m in _banned.finditer(json.dumps(appx, ensure_ascii=False))))
if _hits: raise SystemExit("appendix_pages.json names what the app never draws on: " + ", ".join(_hits))
book = json.load(open(os.path.join(ROOT, "public/data/book.json")))
ch = [c for c in book if c["c"].startswith("Chapter 25")]
chambers = "\n".join((f"[{c['s']}] " if c["s"] else "") + c["t"] for c in ch).replace("\\[image\\]", "")[:9000]
meds = [
 {"title": "God is Greater", "arabic": "اللّٰهُ أَكْبَرُ", "translit": "Allāhu akbar", "meaning": "God is greater", "when": "When you need courage, when you are afraid, or when you are struggling with your desires.",
  "script": "Name what feels biggest right now: the deadline, the fear, someone’s opinion, your own plan. Breathe in. As you breathe out, say: Allāhu akbar. God is greater than what I fear and greater than what I want. Let it take its true size before Him."},
 {"title": "Return", "arabic": "أَسْتَغْفِرُ اللّٰهَ وَأَتُوبُ إِلَيْهِ", "translit": "Astaghfirullāh wa atūbu ilayh", "meaning": "I seek God’s forgiveness and turn back to Him",
  "script": "Sit comfortably and let your shoulders drop. Breathe in slowly, and let the breath go. Bring to mind one place today where your heart drifted. You don’t need to fix it right now; simply turn back. With each breath out, say quietly: Astaghfirullāh wa atūbu ilayh. The door has not closed. Return is the practice."},
 {"title": "Gratitude", "arabic": "الْحَمْدُ لِلّٰهِ", "translit": "Al-ḥamdu lillāh", "meaning": "All praise and gratitude belong to God",
  "script": "Breathe in, and notice one thing in this day that you did not earn: a breath, a kindness, a meal, a person. Hold it for a moment. Look past the gift to the Giver. As you breathe out, say: Al-ḥamdu lillāh. Let a second gift come to mind, and a third. Gratitude before the result, not only after it turns out well."},
 {"title": "Enough", "arabic": "حَسْبُنَا اللّٰهُ وَنِعْمَ الْوَكِيلُ", "translit": "Ḥasbunallāhu wa niʿmal wakīl", "meaning": "God is sufficient for us, and He is the Disposer of affairs",
  "script": "Name the outcome you are carrying: the result, the decision, the person’s response. Place it in your open hands. The effort is yours. The outcome is God’s. Breathe in, and as you breathe out say: Ḥasbunallāhu wa niʿmal wakīl. Do the next faithful thing, and release the rest."},
 {"title": "Center", "arabic": "لَا إِلٰهَ إِلَّا اللّٰهُ", "translit": "Lā ilāha illā Allāh", "meaning": "There is no god but God",
  "script": "Notice what has been pulling at your heart today: wanting, securing, controlling, or performing. Each pull asks to sit at the center. Breathe in. As you breathe out, say: Lā ilāha illā Allāh. Nothing created can carry the weight of God. Let each pull return to its place, before Him."},
 {"title": "Wonder", "arabic": "سُبْحَانَ اللّٰهِ", "translit": "Subḥān Allāh", "meaning": "Glory be to God",
  "script": "Look at something near you: light on a wall, your own hand, the sky outside. It was made on purpose and not in vain. Breathe in slowly. As you breathe out, say: Subḥān Allāh. His wisdom is larger than my understanding, and I don’t need to understand everything to trust Him."},
 {"title": "Bismillāh pause", "arabic": "بِسْمِ اللّٰهِ", "translit": "Bismillāh", "meaning": "In the name of God",
  "script": "Before the meeting, the workout, the hard conversation, or the result you may not want, stop for one breath. Remember whom you serve. Say: Bismillāh. I begin in His name, not mine. Then ask: what would please God here? Step forward with that."},
 {"title": "Knowledge", "arabic": "سُبْحَانَكَ لَا عِلْمَ لَنَا إِلَّا مَا عَلَّمْتَنَا", "translit": "Subḥānaka lā ʿilma lanā illā mā ʿallamtanā", "meaning": "Glory be to You; we have no knowledge except what You have taught us",
  "script": "", "when": "When what you know begins to feel like your own.", "ref": "2:32"},
 {"title": "Ever-Living", "arabic": "يَا حَيُّ يَا قَيُّومُ", "translit": "Yā Ḥayyu, yā Qayyūm", "meaning": "O Ever-Living, O Sustainer of all",
  "script": "", "when": "To gather your heart before the One who sustains everything.", "ref": "2:255"},
 {"title": "Majesty and Honor", "arabic": "يَا ذَا الْجَلَالِ وَالْإِكْرَامِ", "translit": "Yā Dhā al-Jalāl wa-l-Ikrām", "meaning": "O Possessor of Majesty and Honor",
  "script": "", "when": "When you are reaching for honor from people. Majesty and honor are His.", "ref": "55:27"},
 {"title": "In sujūd", "arabic": "سُبْحَانَ رَبِّيَ الْأَعْلَى وَبِحَمْدِهِ", "translit": "Subḥāna rabbiyal-aʿlā wa biḥamdih", "meaning": "Glory be to my Lord, the Most High, and praise be to Him",
  "script": "", "when": "With your forehead on the ground in prayer.", "ref": ""},
]
data = "\n".join(f'<script type="application/json" id="{i}">{js(o)}</script>' for i, o in
                 [("d-days", days), ("d-truths", truths), ("d-hadith", hadith), ("d-verses", verses), ("d-care", care), ("d-chambers", chambers), ("d-meds", meds), ("d-appendix", appendix), ("d-glossary", glossary), ("d-appx", appx), ("d-rec", json.load(open(K + "recordings.json"))), ("d-surahs", json.load(open(K + "surahs_return.json")))])
_adhan = open(os.path.join(HERE, "vendor/adhan.umd.min.js")).read().replace("</script", "<\\/script")
data = data + '\n<script>/* adhan 4.4.6, MIT License, github.com/batoulapps/adhan-js */\n' + _adhan + '\n</script>'
_tpl = open(os.path.join(HERE, "template.html")).read()
_w = re.search(r"var APP_WORDS = \{(.*?)\n\};", open(os.path.join(HERE, "views_trust.js"), encoding="utf-8").read(), re.S)
if _w and "--preview" not in __import__("sys").argv:
    import json as _json
    _d = {m.group(1): _json.loads('"' + m.group(2) + '"') for m in re.finditer(r'^\s*(\w+): "((?:[^"\\]|\\.)*)",?\s*$', _w.group(1), re.M)}
    _json.dump(_d, open(os.path.join(HERE, "..", "public", "data", "app_words.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
_r = re.search(r"const RULES = `(.*?)`;\n", _tpl, re.S)
if _r and "--preview" not in __import__("sys").argv: open(os.path.join(HERE, "..", "public", "data", "companion_rules.txt"), "w", encoding="utf-8").write(_r.group(1).replace("\\`", "`") + "\n")
t = _tpl.replace("<!--__DATA__-->", data).replace("/*__VIEWS__*/", open(os.path.join(HERE, "views.js")).read() + "\n" + open(os.path.join(HERE, "views_profile.js")).read() + "\n" + open(os.path.join(HERE, "views_kb.js")).read() + "\n" + open(os.path.join(HERE, "views_quran.js")).read() + "\n" + open(os.path.join(HERE, "views_watch.js")).read() + "\n" + open(os.path.join(HERE, "views_share.js")).read() + "\n" + open(os.path.join(HERE, "views_identity.js")).read() + "\n" + open(os.path.join(HERE, "views_trust.js")).read() + "\n" + open(os.path.join(HERE, "views_actions.js")).read() + "\n" + open(os.path.join(HERE, "views_prayer.js")).read() + "\n" + open(os.path.join(HERE, "views_refresh.js")).read() + "\n" + open(os.path.join(HERE, "views_listen.js")).read() + "\n" + open(os.path.join(HERE, "views_journal.js")).read() + "\n" + open(os.path.join(HERE, "views_desktop.js")).read() + "\n" + open(os.path.join(HERE, "views_notes.js")).read() + "\n" + open(os.path.join(HERE, "views_track.js")).read() + "\n" + open(os.path.join(HERE, "views_search.js")).read() + "\n" + open(os.path.join(HERE, "views_photos.js")).read() + "\n" + open(os.path.join(HERE, "views_folders.js")).read() + "\n" + open(os.path.join(HERE, "views_refs.js")).read() + "\n" + open(os.path.join(HERE, "views_tafsir.js")).read() + "\n" + open(os.path.join(HERE, "views_community.js")).read() + "\n" + open(os.path.join(HERE, "views_quranid.js")).read() + "\n" + open(os.path.join(HERE, "views_appendix.js")).read() + "\n" + open(os.path.join(HERE, "views_centers.js")).read() + "\n" + open(os.path.join(HERE, "views_myquran.js")).read() + "\n" + open(os.path.join(HERE, "views_streaks.js")).read() + "\n" + open(os.path.join(HERE, "views_tasbih.js")).read() + "\n" + open(os.path.join(HERE, "views_diseases.js")).read() + "\n" + open(os.path.join(HERE, "views_bookplace.js")).read() + "\n" + open(os.path.join(HERE, "views_recordings.js")).read() + "\n" + open(os.path.join(HERE, "views_remind.js")).read() + "\n" + open(os.path.join(HERE, "views_hide.js")).read() + "\n" + open(os.path.join(HERE, "views_lectures.js")).read() + "\n" + open(os.path.join(HERE, "views_talkfeed.js")).read() + "\n" + open(os.path.join(HERE, "views_prayers.js")).read() + "\n" + open(os.path.join(HERE, "views_entrylinks.js")).read() + "\n" + open(os.path.join(HERE, "views_follow.js")).read() + "\n" + open(os.path.join(HERE, "views_nav.js")).read() + "\n" + open(os.path.join(HERE, "views_sources.js")).read() + "\n" + open(os.path.join(HERE, "views_calendar.js")).read() + "\n" + re.sub(r"(?m)^export ", "", open(os.path.join(HERE, "..", "community", "recur.js")).read()) + "\n" + open(os.path.join(HERE, "views_events.js")).read() + "\n" + open(os.path.join(HERE, "views_practices.js")).read() + "\n" + open(os.path.join(HERE, "views_cfollow.js")).read().replace("/*SOC_FILES*/[]", json.dumps(sorted(f[:-4] for f in (os.listdir(os.path.join(ROOT, "public", "social")) if os.path.isdir(os.path.join(ROOT, "public", "social")) else []) if f.endswith(".svg")))) + "\n" + open(os.path.join(HERE, "views_brand.js")).read() + "\n" + open(os.path.join(HERE, "views_notify.js")).read() + "\n" + open(os.path.join(HERE, "views_dview.js")).read() + "\n" + open(os.path.join(HERE, "views_rights.js")).read() + "\n" + open(os.path.join(HERE, "views_heart.js")).read() + "\n" + open(os.path.join(HERE, "views_cong.js")).read() + "\n" + open(os.path.join(HERE, "views_social.js")).read() + "\n" + open(os.path.join(HERE, "views_mypage.js")).read() + "\n" + open(os.path.join(HERE, "views_dm.js")).read() + "\n" + open(os.path.join(HERE, "views_feed.js")).read() + "\n" + open(os.path.join(HERE, "views_gather.js")).read() + "\n" + open(os.path.join(HERE, "views_alerts.js")).read() + "\n" + open(os.path.join(HERE, "views_members.js")).read() + "\n" + open(os.path.join(HERE, "views_devote.js")).read() + "\n" + open(os.path.join(HERE, "views_serving.js")).read() + "\n" + open(os.path.join(HERE, "views_tidy.js")).read() + "\n" + open(os.path.join(HERE, "views_worship.js")).read() + "\n" + open(os.path.join(HERE, "views_shelves.js")).read() + "\n" + open(os.path.join(HERE, "views_hub.js")).read() + "\n" + open(os.path.join(HERE, "views_skills.js")).read() + "\n" + open(os.path.join(HERE, "views_commons.js")).read() + "\n" + open(os.path.join(HERE, "views_coach.js")).read() + "\n" + open(os.path.join(HERE, "views_home.js")).read() + "\n" + open(os.path.join(HERE, "views_flow.js")).read() + "\n" + open(os.path.join(HERE, "views_centerset.js")).read() + "\n" + open(os.path.join(HERE, "views_plans.js")).read() + "\n" + open(os.path.join(HERE, "views_welcome.js")).read() + "\n" + open(os.path.join(HERE, "views_journeys.js")).read() + "\n" + open(os.path.join(HERE, "views_stock.js")).read() + "\n" + open(os.path.join(HERE, "views_whatsapp.js")).read() + "\n" + open(os.path.join(HERE, "views_tools.js")).read() + "\n" + open(os.path.join(HERE, "views_tour.js")).read() + "\n" + open(os.path.join(HERE, "views_media.js")).read()).replace("/*__PERSONA__*/", open(os.path.join(HERE, "persona.js")).read()).replace("/*__KB__*/", open(os.path.join(HERE, "kb.js")).read())
import sys
# The published address, for link previews in texts and chats (set SITE_URL when the app moves to its own domain).
SITE_URL = os.environ.get("SITE_URL", "https://entrustedliving.replit.app").rstrip("/")
if "--preview" in sys.argv:
    # Preview build for the Claude-hosted copy: no server layer (the host supplies storage, sign-in and AI).
    out = sys.argv[sys.argv.index("--preview") + 1]
    open(out, "w").write(t)
else:
    # The Replit build loads its server config and platform layer before the app script.
    # Each build carries an id; the app compares it with public/version.json to offer an update.
    import hashlib
    plat = open(os.path.join(ROOT, "public/platform.js")).read()
    plat_v = hashlib.sha1(plat.encode()).hexdigest()[:10]
    build_id = hashlib.sha1((t + plat).encode()).hexdigest()[:12]
    json.dump({"id": build_id}, open(os.path.join(ROOT, "public/version.json"), "w"))
    i = t.rindex("<script>"); t = t[:i] + f'<script>window.BUILD_ID="{build_id}";</script>\n<script src="config.js"></script>\n<script src="platform.js?v={plat_v}"></script>\n' + t[i:]
    # Home-screen install: app name, icon and full-screen launch on iPhone and Android.
    t = t.replace("<title>Entrusted Companion</title>", """<title>Entrusted Companion</title>
<link rel="manifest" href="/manifest.webmanifest">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32.png">
<meta name="theme-color" content="#F6F5EE">
<meta name="mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-title" content="Entrusted">
<meta name="apple-mobile-web-app-status-bar-style" content="default">
<meta name="description" content="A God-centered AI life companion, rooted in the Qur’an. Talk and journal, study the Qur’an, pray, learn from talks, and organize your life around God.">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Entrusted Companion">
<meta property="og:title" content="Entrusted Companion">
<meta property="og:description" content="A God-centered AI life companion, rooted in the Qur’an. Talk and journal, study the Qur’an, pray, learn from talks, and organize your life around God.">
<meta property="og:url" content="SITE_URL/">
<meta property="og:image" content="SITE_URL/og-image.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="The Entrusted olive-tree compass beside the words Entrusted Companion">
<meta name="twitter:card" content="summary_large_image">""".replace("SITE_URL", SITE_URL), 1)
    open(os.path.join(ROOT, "public/index.html"), "w").write(t)
print(len(t), "bytes;", len(hadith), "hadith;", len(verses), "verses;", "14:7" in {v["ref"] for v in verses})
