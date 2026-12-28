# Dec 21 (evening): the Sound Heart closing both lists and its expanded page; the eleven new recordings, their chapters and
# the revised day guides; Shaping the heart on every day and "For the heart" in every Qur'an study guide; the Seven Truths
# recording and the arrows on top of a truth; the Entrusted Closing Prayer in Prayers; the Quran.com question in the
# Qur'an module; the Profile's new order; Reminders.
# Needs Postgres (5433), mock3.mjs (8793), mock4.mjs (8794) and server.js on 8791 started with ADMIN_EMAILS=admin@example.com
#   RESEND_API_KEY=test REMINDER_FROM="Entrusted <hello@example.com>" RESEND_API_URL=http://127.0.0.1:8794/emails REMINDERS_OFF=1
#   QF_CLIENT_ID=testid QF_CLIENT_SECRET=testsecret QF_AUTH_URL=http://127.0.0.1:8793 QF_API_URL=http://127.0.0.1:8793
# Run from test/e2e:  python3 shot53.py   Pictures go to ./shots.
import subprocess
import asyncio, json, os, re, sys, urllib.request
from playwright.async_api import async_playwright
B = "http://127.0.0.1:8791"; OK = []; BAD = []
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DIS = json.load(open(ROOT + "/public/data/diseases.json", encoding="utf-8"))
def api(user, method, path, body=None):
    r = urllib.request.Request(B + path, method=method, data=json.dumps(body).encode() if body is not None else None, headers={"x-dev-user": user, "content-type": "application/json"})
    return json.loads(urllib.request.urlopen(r, timeout=20).read().decode() or "{}")
def check(name, what, ok, detail=""):
    (OK if ok else BAD).append(f"{name} {what}"); print(("  ok   " if ok else "  FAIL ") + f"{name} {what}" + (f"  [{detail}]" if detail and not ok else ""))
LOC = {"lat": 42.31, "lng": -83.48, "name": "Canton Township", "admin1": "Michigan", "country": "United States", "cc": "US", "tz": "America/Detroit", "mode": "manual", "at": 1}
async def run(b, name, vp):
    user = f"{name}53@example.com"; prof = lambda: api(user, "GET", "/api/docs/profile/me").get("data", {})
    base = {"persona": {"v": 1, "done": 1, "name": "Ramsey", "faith": "muslim"}, "ack": {"v": 1}, "loc": LOC, "pview": "grid"}
    api(user, "PUT", "/api/docs/profile/me", {"data": base})
    for d in api(user, "GET", "/api/docs/entries")["docs"]: api(user, "DELETE", "/api/docs/entries/" + d["id"])
    ctx = await b.new_context(viewport=vp, device_scale_factor=2 if vp["width"] < 500 else 1); pg = await ctx.new_page()
    await pg.add_init_script(f"try{{localStorage.setItem('entrusted-dev-user','{user}')}}catch(e){{}}")
    errs = []; pg.on("pageerror", lambda e: errs.append(str(e)[:300])); J = lambda js: pg.evaluate(js)
    async def go(h, w=1100): await pg.evaluate(f"location.hash='{h}'"); await pg.wait_for_timeout(w)
    async def shot(n, full=False, sel=None):
        if sel: await pg.locator(sel).first.screenshot(path=f"shots/w_{n}_{name}.png")
        else: await pg.screenshot(path=f"shots/w_{n}_{name}.png", full_page=full)
    async def wide(where): check(name, f"no sideways scroll on {where}", not await J("document.documentElement.scrollWidth>innerWidth+1"))
    async def reload(h): await pg.goto(B + f"/?r={h.replace(':','')}#{h}"); await pg.wait_for_timeout(4200)
    async def seed(data, h): await pg.goto("about:blank"); await pg.wait_for_timeout(400); api(user, "PUT", "/api/docs/profile/me", {"data": data}); await reload(h)
    T = "(s=>s?s.innerText.replace(/\\n+/g,' / '):'')"; V = T + "(document.querySelector('#view'))"
    Q = lambda sel: T + f"(document.querySelector('{sel}'))"
    phone = vp["width"] < 500

    REC = json.load(open(ROOT + "/src/content/recordings.json", encoding="utf-8")); DAYS = json.load(open(ROOT + "/src/content/reading_days.json", encoding="utf-8"))["days"]
    def sql(qs): return subprocess.run(["psql", "-h", "127.0.0.1", "-p", os.environ.get("PGPORT", "5433"), "-U", "ec", "-d", "ectest", "-Atc", qs], capture_output=True, text=True, env={**os.environ, "PGPASSWORD": "ec"}).stdout.strip()
    await reload("virtues")
    # 1 the Sound Heart: last on both lists, no buttons to the lists in its top section, the Qur'an throughout
    order = await J("[...document.querySelectorAll('#view > *')].map(e=>e.id||e.tagName)"); check(name, "1.1 the Sound Heart sits at the top of the Virtues list, just before Family 1 (since the afternoon of Dec 22)", order.index("v-recent") + 1 == order.index("sound-card") and "COLLECTION 1" in (await J(T + "(document.querySelector('#sound-card').nextElementSibling)")).upper() and await J("document.querySelector('#sound-line').innerText") == "Forty virtues to form the heart. One heart being formed before God.", str(order))
    await go("#diseases", 2500); order = await J("[...document.querySelectorAll('#view > *')].map(e=>e.id||e.tagName)"); check(name, "1.1 and of the Diseases list: just before its first family", order.index("sound-card") + 1 == order.index("d-fam-1") and order.index("d-recent") < order.index("sound-card"), str(order))
    t = await J(Q("#sound-card")); check(name, "1.1 its card says where it leads and names the diseased heart", "WHERE ALL FORTY LEAD" in t.upper() and "The opposite of a sound heart is a diseased heart" in t and "Forty diseases of the heart to heal. One heart being formed before God." in t and "Forty virtues" not in t, t); await wide("the Diseases list")
    await pg.click("#sound-card"); await pg.wait_for_timeout(3000); check(name, "1.1 the card opens the Sound Heart", await J("location.hash") == "#sound-heart")
    check(name, "1.2 the top section has no buttons to the two lists", await J("!document.querySelector('#sh-top a.btn, #sh-top button.btn') && !document.querySelector('.rd-side a[href=\"#virtues\"], .rd-side a[href=\"#diseases\"]')"))
    t = await J(Q("#sh-top")); check(name, "1.4 it opens with what a sound heart is, and names its opposite as the diseased heart", "A sound heart is a whole heart" in t and "It is a heart that keeps turning back" in t and "Its opposite: the diseased heart." in t and "WATCH FOR THE COUNTERFEIT" in t.upper(), t[:300])
    ids = await J("[...document.querySelectorAll('.rd-main > article')].map(a=>a.id)"); check(name, "1.4 the page teaches in order: why, the sound heart, its opposite, how a heart is tainted, what it is not, how it is healed", ids[:5] == ["sh-united", "sh-voices", "sh-chambers", "sh-move", "sh-lessons"] and ids[5:13] == ["sh-why", "sh-sound", "sh-opp", "sh-dis", "sh-how", "sh-not", "sh-heal", "sh-life"], str(ids))   # since the afternoon of Dec 22 the united heart and the twelve lessons come first
    t = await J(Q("#sh-why")); check(name, "1.4 why a sound heart matters, in seven reasons", all(x in t for x in ["It is what I bring back.", "It is where I answer to God.", "It is where faith arrives, or does not.", "It is how I see.", "It is formed by what I do next.", "It is whole, and that is where rest is.", "It is God’s work, and I have a part."]), t[:200])
    n1 = await J("document.querySelectorAll('#sh-sound .shterm').length"); n2 = await J("document.querySelectorAll('#sh-dis .shterm').length"); check(name, "1.3 the Qur'an's words for a sound heart (12) and for a diseased heart (13), each in Arabic with its verses", n1 == 12 and n2 == 13 and await J("[...document.querySelectorAll('.shterm')].every(t=>t.querySelector('[lang=ar]').innerText.trim().length>2 && t.querySelectorAll('.chip[data-act=verse]').length>=1)"), f"{n1} {n2}")
    t = await J(Q("#sh-dis")); check(name, "1.3 disease, the stain, hardness, swerving, heedlessness, the seal", all(x in t for x in ["Disease", "maraḍ", "The stain", "rān", "Hardness", "Swerving", "Heedlessness", "Coverings and locks", "Blindness of heart", "Hypocrisy", "Rancor", "The seal"]), t[:200])
    t = await J(Q("#sh-opp")); check(name, "1.3 the opposite of the sound heart is the diseased heart, in the Qur'an's own phrase, with care", "The opposite of a sound heart is a diseased heart." in t and "In their hearts is disease" in t and "is not evidence of a diseased heart" in t, t[:300])
    t = await J(Q("#sh-how")); n = await J("document.querySelectorAll('#sh-how .rstep').length"); check(name, "1.3 how a heart becomes tainted: nine steps, each a response, each with its verse", n == 9 and "It begins with what I earn".upper() in t.upper() and "83:14" in t and "61:5" in t and "9:77" in t and "57:16" in t and "the first step is always a response" in t, f"{n} {t[:200]}")
    t = await J(Q("#sh-not")); check(name, "1.3 what a diseased heart is not", "A troubled heart is not a diseased heart." in t and "2:260" in t and "this app never tells anyone which disease they have" in t and "a doctor or therapist is part of faithful care" in t, t[:200])
    t = await J(Q("#sh-heal")); n = await J("document.querySelectorAll('#sh-heal .rstep').length"); check(name, "1.4 how a heart is healed: seven steps and four prayers from the Qur'an", n == 7 and "Begin now".upper() in t.upper() and "For a heart that does not swerve" in t and "Mūsā’s prayer for an opened chest" in t, f"{n}")
    nq = await J("document.querySelectorAll('.rd-main blockquote.dvq').length"); filled = await J("[...document.querySelectorAll('.rd-main blockquote.dvq q')].filter(q=>q.innerText.trim().length>20).length"); check(name, "1.3 the verses themselves are on the page, from the Qur'an in the app", nq >= 10 and filled == nq, f"{filled}/{nq}")
    refs = await J("document.querySelectorAll('.rd-main [data-act=verse]').length"); check(name, "1.3 and every reference opens the Qur'an", refs > 110, str(refs)); await wide("the Sound Heart"); await shot("sound_heart", full=True)
    await pg.click("#sh-dis .shterm:nth-of-type(2) .chip[data-act=verse]"); await pg.wait_for_timeout(2500); check(name, "1.3 the stain's verse opens the reader at 83:14, where the two tafsir links are", await J("location.hash") == "#surah-83" and await J("!!document.querySelector('#v-83-14 a.tfl[data-t=sunni]') && !!document.querySelector('#v-83-14 a.tfl[data-t=shia]')"))
    await go("#search", 1200); await pg.fill("#s-q", "sound heart"); await pg.press("#s-q", "Enter"); await pg.wait_for_timeout(2500); check(name, "1 Search still finds the Sound Heart", await J("!!document.querySelector('#view a.res[href=\"#sound-heart\"]')"))

    # 2-4, 8 the eleven days: the new recordings, their chapters, the revised guides, and Shaping the heart
    await go("#book", 1500); rows = await J("[...document.querySelectorAll('#view a.day')].map(a=>a.innerText.replace(/\\n+/g,' | '))"); check(name, "2 eleven days, each with its new length", len(rows) == 11 and "Listen 18:05" in rows[0] and "Listen 44:54" in rows[7] and "Listen 27:31" in rows[10], str(rows))
    vids = {}
    for d in DAYS:
        await go(f"#day-{d['day']}", 1500); t = await J(V)
        seg = await J("[...document.querySelectorAll('.chlist .chrow')].map(b=>b.dataset.t+'|'+b.querySelector('.cht').innerText+'|'+b.querySelector('.chl').innerText)")
        want = [f"{sum(int(x)*60**i for i,x in enumerate(reversed(s['start'].split(':'))))}|{s['title']}|{s['length']}" for s in d["segments"]]
        h = await J(Q("#day-heart")); nv = await J("document.querySelectorAll('#day-heart a[href^=\"#virtue-\"]').length"); nd = await J("document.querySelectorAll('#day-heart a.pcard[href^=\"#disease-\"]').length")
        okg = d["before_you_begin"] in t and all(l["title"] in t for l in d["lessons"]) and all(q in t for q in d["questions"]) and d["practice"][:60] in t and d["prompt"] in t
        check(name, f"3/4 Day {d['day']}: its chapters and times, its revised guide and its companion prompt", seg == want and okg, f"{seg[:2]} {want[:2]} guide={okg}")
        check(name, f"8 Day {d['day']}: Shaping the heart, with virtues to practice, patterns to watch for and questions to ponder", f"Shaping the heart · Day {d['day']}".upper() in h.upper() and nv >= 3 and nd >= 3 and "Patterns to watch for in myself".upper() in h.upper() and "Ponder".upper() in h.upper() and "Toward a sound heart." in h and "never a label for anyone" in h, f"{nv} {nd} {h[:120]}")
        await pg.click(".chlist .chrow:last-child"); await pg.wait_for_timeout(900); src = await J("(document.querySelector('#lp-host iframe')||{}).src||''"); vids[d["day"]] = src
        if d["day"] in (0, 7, 10): await wide(f"Day {d['day']}")
    check(name, "3 every day plays its own new recording, from the chapter that was tapped", all(f"/embed/{d['video']}?" in vids[d["day"]] and f"start={sum(int(x)*60**i for i,x in enumerate(reversed(d['segments'][-1]['start'].split(':'))))}" in vids[d["day"]] for d in DAYS), str({k: v[30:75] for k, v in vids.items()}))
    check(name, "3 none of the old recordings is left in the app", await J("!/JtGx3W1f_NM|dapuFSnXCHE|4mxoj5svo1c|tsuXzFhjCWI/.test(document.documentElement.innerHTML)"))
    await go("#day-7", 1500); await pg.click("#day-prompt"); await pg.wait_for_timeout(900); check(name, "4 the day's prompt opens a new entry with those words", await J("location.hash") == "#write" and "Help me connect this pull with a virtue and a remembrance" in await J("document.body.innerText"))
    await go("#day-7", 1500); await pg.click("#day-heart a[href='#disease-D02']"); await pg.wait_for_timeout(1500); check(name, "8 a pattern named for the day opens its lesson", await J("location.hash") == "#disease-D02")
    await go("#day-6", 1500); check(name, "4 Day 6's practice leads to Community", await J("!!document.querySelector('#day-practice a[href=\"#community-find\"]') && !!document.querySelector('#day-practice a[href=\"#community-give\"]')"))
    await go("#day-10", 1500); t = await J(Q("#day-after")); check(name, "4 after the ten days: the Seven Truths recording and the Closing Prayer", "Revisit the Seven Truths and Declaration" in t and await J("!!document.querySelector('#day-after a[href=\"#truths-listen\"]') && !!document.querySelector('#day-after a[href=\"#pl-closing\"]')"), t); await shot("day10_after", sel="#day-after")
    await go("#day-7", 1800); await shot("day7_heart", sel="#day-heart")
    await go("#sound-heart", 2500); bk = await J("[...document.querySelectorAll('#sh-book a.pcard')].map(a=>a.innerText.replace(/\\n+/g,' | '))"); check(name, "3 the book's chapters on the Sound Heart page carry the new times", any("Day 6, 36:55" in x for x in bk) and any("Day 7, 05:23" in x for x in bk) and any("Day 4, 04:00" in x for x in bk), str(bk))
    await go("#tasbih", 1500); check(name, "3 the Tasbih story still plays from Chapter 26 of Day 7, at its new time", await J("!!document.querySelector('[data-act=listen-at][data-d=\"7\"][data-t=\"2007\"]')"), await J("[...document.querySelectorAll('[data-act=listen-at]')].map(b=>b.dataset.d+':'+b.dataset.t).join(',')"))
    # 8 the Qur'an study guide: a virtue and its diseases to ponder
    await go("#study-1", 2500); t = await J(Q("#study-diseases")); check(name, "8 a study guide teaches its virtue and the diseases beside it", "For the heart · a virtue and its diseases to ponder".upper() in t.upper() and "The virtue this passage practices".upper() in t.upper() and "God-Centeredness" in t and "What stands against it".upper() in t.upper() and "The divided heart" in t and "What can pass for it".upper() in t.upper() and "Ponder as you read".upper() in t.upper() and "A surah does not diagnose anyone" in t, t[:300]); await shot("study_heart", sel="#study-diseases")
    await go("#study-20", 2500); t = await J(Q("#study-diseases")); check(name, "8 and still names the lessons that open a verse of the surah", "Lessons that open a verse of this surah".upper() in t.upper() and "Its lesson opens Qur’an 20:" in t, t[:200]); await wide("a study guide")
    n = await J("fetch('data/kb.json').then(r=>r.json()).then(k=>k.study.filter(s=>s.virtue).length+'/'+k.study.length)"); check(name, "8 every surah study has a study virtue to ponder", n.split("/")[0] == n.split("/")[1], n)

    # 5, 6 the Seven Truths: arrows on top, and the recording
    await go("#truths", 1500); t = await J(Q("#truths-rec")); check(name, "6 the Seven Truths page has an entry for the recording", "The Seven Truths and Declaration" in t and "14:39" in t and await J("(c=>c.nextElementSibling.innerText.includes('The Seven Universal Truths of Entrusted Living'))(document.querySelector('#truths-rec'))"), t)
    await pg.click("#truths-rec"); await pg.wait_for_timeout(1500); t = await J(V); ch = await J("[...document.querySelectorAll('.chlist .chrow .cht')].map(x=>x.innerText)")
    check(name, "6 its page: what it is, its ten chapters, and the reflection questions", await J("location.hash") == "#truths-listen" and REC["truths"]["about"][0] in t and ch == [c["title"] for c in REC["truths"]["chapters"]] and all(q in t for q in REC["truths"]["questions"]), str(ch)); await wide("the Seven Truths recording")
    await pg.click("#rec-play"); await pg.wait_for_timeout(1200); src = await J("(document.querySelector('#lp-host iframe')||{}).src||''"); check(name, "6 Listen plays it inside the app, on the same player as the audiobook", "/embed/dUIp0bNmq_U?" in src and await J("!!document.querySelector('.vidbox a[href*=\"youtube.com/watch?v=dUIp0bNmq_U\"]')"), src); await shot("truths_listen")
    await pg.click(".chlist .chrow:nth-child(6)"); await pg.wait_for_timeout(1200); src = await J("(document.querySelector('#lp-host iframe')||{}).src||''"); check(name, "6 a chapter plays from its own time, and is marked as playing", "start=528" in src and "Truth 3" in await J("document.querySelector('.chlist .chrow.on .cht').innerText"), src)
    await go("#truth-5", 1500); first = await J("(n=>n&&n.nextElementSibling&&n.nextElementSibling.matches('article')&&n.getBoundingClientRect().top<260?'truthnav':'no')(document.querySelector('#view > .truthnav'))"); nav = await J("[...document.querySelectorAll('#view .truthnav')].length"); check(name, "5 a truth has its back and next arrows on top as well as at the end", "truthnav" in first and nav == 1 and (await J("[...document.querySelectorAll('#view > .row a')].map(a=>a.getAttribute('href')).join(',')")).count("#truth-4") == 2, f"{first} {nav}")
    await pg.click("#view > .truthnav a[href='#truth-6']"); await pg.wait_for_timeout(1000); check(name, "5 the top arrow goes to the next truth", await J("location.hash") == "#truth-6"); await go("#truth-1", 1000); check(name, "5 the first truth's top arrow leads back to the seven", await J("document.querySelector('#view > .truthnav a').getAttribute('href')") == "#truths")
    await go("#truth-5", 1200); await pg.click("#truth-listen"); await pg.wait_for_timeout(1500); src = await J("(document.querySelector('#lp-host iframe')||{}).src||''"); check(name, "6 a truth can be heard from its own place in the Declaration", await J("location.hash") == "#truths-listen" and "start=646" in src and "Truth 5" in await J("document.querySelector('.chlist .chrow.on .cht').innerText"), src)
    await shot("truth_top") if False else None
    # 7 the Entrusted Closing Prayer, last in Prayers and passages to listen to
    await go("#remember", 2500); rows = await J("[...document.querySelectorAll('#pr-list article[data-pr^=\"pl-\"]')].map(a=>'#'+a.dataset.pr+'|'+a.querySelector('.ttitle').innerText+' | '+((a.querySelector('.tsum')||{}).innerText||''))")
    check(name, "7 the Closing Prayer is the last of the prayers to listen to, after Duʿāʾ Kumayl", rows[-1].startswith("#pl-closing|The Entrusted Closing Prayer") and any("Kumayl" in r for r in rows[:-1]) and "written by Ramsey Saab, the author of Entrusted" in rows[-1] and "to bring us closer to Him" in rows[-1], str(rows[-2:]))
    await pg.click("#pr-list article[data-pr='pl-closing'] .ttitle"); await pg.wait_for_timeout(1500); t = await J(V); ch = await J("[...document.querySelectorAll('.chlist .chrow .cht')].map(x=>x.innerText)")
    check(name, "7 its page says who wrote it and why, and that it does not replace daily prayer", "This prayer was written by Ramsey Saab, the author of Entrusted, to close the book." in t and "It gathers the lessons of the book into words spoken to God" in t and "to draw closer to Him" in t and "It accompanies daily prayer and does not replace it." in t, t[:300])
    check(name, "7 its twelve chapters, and the prayer's own words to read along", ch == [c["title"] for c in REC["prayer"]["chapters"]] and "O God. I begin in Your name. Bismillāh." in t and "Free us from the courtroom we built around our worth." in t and "let us come to You with sound hearts." in t and "And to You we return." in t and "Āmīn." in t, str(ch)); await wide("the Closing Prayer")
    await pg.click("#cp-text button[data-t='73']"); await pg.wait_for_timeout(1200); src = await J("(document.querySelector('#lp-host iframe')||{}).src||''"); check(name, "7 a part of the prayer plays from its own time", "/embed/ZT0SbTz-3Iw?" in src and "start=73" in src and "Gather our hearts" in await J("document.querySelector('.chlist .chrow.on .cht').innerText"), src); await shot("closing_prayer")
    check(name, "7 it can be pinned, saved and shared like the other prayers", await J("!!document.querySelector('.markrow [data-r=pl-closing]')") and "Was this helpful?" in await J("document.body.innerText"))
    # 6 who opened and played them is recorded for the admin page
    await J("window.dispatchEvent(new Event('pagehide'))"); await pg.wait_for_timeout(1500)
    rowsA = sql(f"SELECT kind||'|'||ref||'|'||plays||'|'||opens FROM app_activity a JOIN app_users u ON u.id=a.user_id WHERE u.email='{user}' AND day=current_date AND (ref LIKE 'rec-%' OR ref IN ('truths-listen','pl-closing')) ORDER BY ref").split("\n")
    check(name, "6 opening and playing both recordings is kept for the admin page, by recording and by chapter", any(r.startswith("video|rec-truths|") and int(r.split("|")[2]) >= 3 for r in rowsA) and any(r.startswith("video|rec-truths-c05|") for r in rowsA) and any(r.startswith("video|rec-prayer|") for r in rowsA) and any(r.startswith("truth|truths-listen|") for r in rowsA) and any(r.startswith("prayer|pl-closing|") for r in rowsA), str(rowsA))
    check(name, "6 and on the member's own profile", set((prof().get("rec") or {}).keys()) == {"truths", "prayer"}, str(prof().get("rec")))

    # 10 the Qur'an module asks about Quran.com
    for h in ("quran", "quran-read", "quran-my"):
        await go("#" + h, 2500); t = await J(Q("#qid-ask")); check(name, f"10 #{h} asks about Quran.com, with the approved words and button", "Take your Quran everywhere you go" in t and "Sync your journey across Entrusted Companion, Quran.com, and other connected apps." in t and "reading days, bookmarks" in t and await J("(b=>!!b&&b.innerText.trim()==='Sign in with Quran ID')(document.querySelector('#qid-ask [data-act=qid-connect]'))") and "everything" not in t.lower(), t)
    check(name, "10 it sits under the tabs, before the page's own content", await J("(v=>v[0].matches('nav.seg')&&v.indexOf(document.querySelector('#qid-ask'))>0&&v.indexOf(document.querySelector('#qid-ask'))<=3)([...document.querySelectorAll('#view > *')])"), await J("[...document.querySelectorAll('#view > *')].slice(0,5).map(e=>e.id||e.className||e.tagName).join(' | ')")); await wide("the Qur'an page"); await shot("qid_ask", sel="#qid-ask")
    await pg.click("#qid-ask [data-act=qid-ask-no]"); await pg.wait_for_timeout(1200); check(name, "10 Not now puts it away, and it stays away", await J("!document.querySelector('#qid-ask')") and "no" in (prof().get("qidAsk") or {}))
    await go("#quran", 1500); check(name, "10 it does not ask again", await J("!document.querySelector('#qid-ask')")); await go("#profile", 1500); check(name, "10 the Profile still offers the sign-in", "Sign in with Quran ID" in await J(V))

    # 12 the Profile's order, 11 reminders
    kicks = await J("[...document.querySelectorAll('#view > .card .kick, #view > section .kick, #view > a .kick')].map(k=>k.innerText.trim().toUpperCase())")
    want = ["ABOUT YOU", "WHO AM I?", "YOUR ENTRUSTED IDENTITY AND PURPOSE", "LOCATION AND PRAYER", "MY PRIMARY CENTER", "QURAN.COM"]
    tabs = await J("[...document.querySelectorAll('#view nav.seg a')].map(a=>a.innerText.trim()+'>'+a.getAttribute('href'))")
    pos = [kicks.index(k) if k in kicks else -1 for k in want]; check(name, "12 About you, then Who am I, then the Entrusted identity, then the rest; Reminders is a tab of the Profile (Dec 25; the tabs are My Page, Streaks, Reminders, Me since Dec 27 night)", all(p >= 0 for p in pos) and pos == sorted(pos) and "REMINDERS" not in kicks and tabs == ["My Page>#my-page", "Streaks>#streaks", "Reminders>#reminders", "Me>#profile"], f"{kicks} {tabs}")
    check(name, "11 Reminders are off until the member turns them on", "remind" not in prof(), str(prof().get("remind"))); await shot("profile", full=True)
    await go("#coach", 2500); st = await J(Q("#rm-story")); check(name, "11 today's summary is gathered on the device: a virtue, a verse, the book (on the Coach tab since Dec 25)", "A VIRTUE TO" in st.upper() and "Qur’an " in st and "PICK UP THE BOOK" in st.upper(), st[-300:])
    await pg.click("#view nav.seg a[href='#reminders']"); await pg.wait_for_timeout(2500); t = await J(V)
    check(name, "11 the page: a daily summary, what it carries, the daily prayers, and nothing is on", await J("location.hash") == "#reminders" and await J("['#rm-daily','#rm-also','#rm-prayers'].every(s=>!!document.querySelector(s))") and await J("[...document.querySelectorAll('#view [role=switch][data-act=rm-daily], #view [role=switch][data-act=rm-prayers]')].every(s=>s.getAttribute('aria-checked')==='false')") and "Reminders are an invitation, not a measure." in t, t[:200])
    await pg.click("[data-act=rm-daily]"); await pg.wait_for_timeout(1500); p = prof().get("remind") or {}
    check(name, "11 turning the summary on keeps the choice, with a time and the member's time zone", p.get("daily", {}).get("on") is True and p["daily"]["time"] == "07:30" and p["daily"]["email"] is True and p["daily"]["push"] is False and p.get("tz") == "America/Detroit" and p["prayers"]["on"] is False, str(p))
    t = await J(Q("#rm-daily")); check(name, "11 it asks for the time and how to send it, and says where the email goes", await J("!!document.querySelector('#rm-time')") and "By email" in t and f"Sent to {user}." in t and "As a notification on this device" in t and "Show the wording of my tasks, intentions and practices in the email" in t, t)
    await pg.fill("#rm-time", "06:15"); await pg.dispatch_event("#rm-time", "change"); await pg.wait_for_timeout(1200); check(name, "11 the time can be changed", (prof().get("remind") or {}).get("daily", {}).get("time") == "06:15")
    sent = sql(f"SELECT (story->'items'->0->>'k')||'|'||jsonb_array_length(story->'items') FROM app_remind r JOIN app_users u ON u.id=r.user_id WHERE u.email='{user}'"); check(name, "11 the newest summary is left with the server", sent.split("|")[0] in ("recs", "tasks", "intentions", "virtue") and int(sent.split("|")[1]) >= 2, sent)
    await pg.click("#rm-test"); await pg.wait_for_timeout(2500); m = await J(Q("#rm-msg")); box = json.loads(urllib.request.urlopen("http://127.0.0.1:8794/_emails").read().decode())
    mine = [x for x in box if x["to"] == [user]]; check(name, "11 Send me one now emails the member their summary", f"Sent to {user}." in m and len(mine) >= 1 and "Salam, " in mine[-1]["text"] and "A VIRTUE TO" in mine[-1]["text"] and "#reminders" in mine[-1]["text"], m + " " + (mine[-1]["text"][:200] if mine else ""))
    await pg.click("[data-act=rm-push]"); await pg.wait_for_timeout(1500); m = await J(Q("#rm-msg")); check(name, "11 a notification that cannot be set up says why, and the choice stays off", "not set up on this copy of the app yet" in m and (prof().get("remind") or {})["daily"]["push"] is False, m)
    await pg.click("[data-act=rm-prayers]"); await pg.wait_for_timeout(1800); t = await J(Q("#rm-prayers")); p = (prof().get("remind") or {}).get("prayers", {})
    check(name, "11 prayer reminders: the five prayers with today's times, each can be chosen", p.get("on") is True and all(p["which"][k] for k in ("fajr", "dhuhr", "asr", "maghrib", "isha")) and all(x in t for x in ("Fajr", "Dhuhr", "Asr", "Maghrib", "Isha")) and t.count("Today at") == 5 and "A short call when the app is open" in t, t[:300])
    await pg.click("[data-act=rm-which][data-v=dhuhr]"); await pg.wait_for_timeout(1200); p = (prof().get("remind") or {})["prayers"]; check(name, "11 one prayer can be turned off", p["which"]["dhuhr"] is False and p["which"]["fajr"] is True); await wide("Reminders"); await shot("reminders", full=True)
    await go("#profile", 1500); check(name, "11 the Profile tab has no Reminders card any more: it is a tab (Dec 25)", not await J("!!document.querySelector('#remind-card')"))
    await go("#reminders", 1500); await pg.click("[data-act=rm-daily]"); await pg.wait_for_timeout(1200); await pg.click("[data-act=rm-prayers]"); await pg.wait_for_timeout(1200); p = prof().get("remind") or {}; check(name, "11 both can be turned off again", p["daily"]["on"] is False and p["prayers"]["on"] is False)

    # Dec 21 (late): tabs first, the Search button, swipe to delete, Entrusted recommendations, the Companion and the diseases
    import datetime, time
    now = int(time.time() * 1000); ymd = datetime.date.today().isoformat()
    await pg.goto("about:blank"); await pg.wait_for_timeout(400)
    api(user, "PUT", "/api/docs/entries/late1", {"data": {"id": "late1", "created": now - 3600e3, "text": "I keep needing my boss to notice my work.", "title": "Needing to be noticed", "kind": "journal", "status": "ready", "ack": "ok", "themes": ["work", "self-awareness"], "chamber": "validation", "virtueN": 18,
        "thread": [{"role": "assistant", "content": "That sounds tiring. Your worth was given before the work.\n\n[[virtue:18]]", "t": now - 3500e3}], "tasks": [{"text": "LATETASK call Dad", "done": False}, {"text": "LATETASK two", "done": False}]}})
    api(user, "PUT", "/api/docs/entries/late2", {"data": {"id": "late2", "created": now - 2 * 86400e3, "text": "Grateful for a quiet evening.", "title": "A quiet evening", "kind": "journal", "status": "ready", "ack": "ok", "themes": ["gratitude", "work"], "virtueN": 4, "thread": []}})
    api(user, "PUT", "/api/docs/intentions/li1", {"data": {"id": "li1", "created": now - 5000, "entryId": "late1", "kind": "Act", "text": "LATEINT thank one coworker", "due": ymd, "status": "open"}})
    pr = prof(); pr.pop("recHide", None); pr["qfHide"] = True; api(user, "PUT", "/api/docs/profile/me", {"data": pr}); await reload("chat")
    t = await J(Q("#home-recs")); check(name, "L5 Home has Entrusted Coaching (named Entrusted recommendations until Dec 22), drawn from the last entries", "ENTRUSTED COACHING" in t.upper() and "WHERE YOU ARE" in t.upper() and "Your last 2 reflections turned most to work" in t and "They touched most on God-Given Dignity" in t and "The pull you named: validation." in t, t[:400])
    check(name, "L5 one way to return to God today, from the pull and the virtue", "ONE WAY TO RETURN TO GOD TODAY" in t.upper() and "When the pull of validation comes, say Ḥasbiyallāh once and mean it. Then practice God-Given Dignity in one small act." in t, t[200:600])
    acts = await J("[...document.querySelectorAll('#home-recs [data-rk]')].map(a=>a.dataset.rk+'>'+(a.getAttribute('href')||'write'))"); acts = [x for x in acts if not x.startswith("pick>")]; check(name, "L5 its entries open the action: write, the virtue, remembrance, prayer (after the places to pick up, Dec 22)", [x for x in acts if not x.startswith("talk>")] == ["journal>write", "virtue>#virtue-18", "dhikr>#tasbih", "prayer>#remember"] and [x for x in acts if x.startswith("talk>#lecture-L")] == acts[2:3], str(acts))   # a talk for the same virtue follows it (Dec 23)
    check(name, "L5 it says what it is: a reflection, not a verdict, and names no disease", "not a verdict on your heart" in t and await J("!document.querySelector('#home-recs a[href^=\"#disease-\"]')") and await J("(c=>c.previousElementSibling.classList.contains('composer'))(document.querySelector('#home-recs'))")); await wide("Home with the recommendations"); await shot("home_recs", full=True)
    await pg.click("#home-recs [data-rk=journal]"); await pg.wait_for_timeout(900); check(name, "L5 Write about it opens a new entry with the virtue's question", await J("location.hash") == "#write" and len(await J("document.querySelector('#w-text') ? (document.querySelector('#w-text').value + document.body.innerText) : ''")) > 0 and "dignity" in (await J("document.body.innerText")).lower())
    await go("#chat", 1200); await pg.click("#home-recs [data-rk=virtue]"); await pg.wait_for_timeout(1200); check(name, "L5 Reflect on the virtue opens it", await J("location.hash") == "#virtue-18")
    await go("#coach", 2500); t = await J(V); check(name, "L5a the Coach tab holds Today's Insights and Activities, with the recommendations in full", "TODAY’S INSIGHTS AND ACTIVITIES" in t.upper() and "TODAY’S SUMMARY" not in t.upper() and await J("document.querySelectorAll('#rm-recs [data-rk]').length") >= 5 and "Study " in await J(Q("#rm-recs")), t[:200])
    await go("#reminders", 2500)
    await pg.click("[data-act=rm-daily]"); await pg.wait_for_timeout(2500); st = sql(f"SELECT story->'items'->0->>'k', story->'items'->0->'lines'->>1 FROM app_remind r JOIN app_users u ON u.id=r.user_id WHERE u.email='{user}'")
    check(name, "L5 the daily message leads with the recommendations", st.startswith("recs|When the pull of validation comes"), st); await pg.click("[data-act=rm-daily]"); await pg.wait_for_timeout(900)
    await go("#chat", 1200); await pg.click("[data-act=rec-hide]"); await pg.wait_for_timeout(1200); check(name, "L5 Hide today puts the card away for the day", await J("!document.querySelector('#home-recs')") and prof().get("recHide") == ymd)
    # 4 swipe to delete a task and an intention on Home
    n = await J("[document.querySelectorAll('.swp[data-kind=task]').length, document.querySelectorAll('.swp[data-kind=int]').length]"); check(name, "L4 Home tasks and intentions can be swiped", n == [2, 1], str(n))
    await J("""(()=>{const row=document.querySelector('.swp[data-kind=task] .swp-row');const r=row.getBoundingClientRect();const mk=(type,x)=>{const t=new Touch({identifier:1,target:row,clientX:x,clientY:r.top+10});row.dispatchEvent(new TouchEvent(type,{bubbles:true,cancelable:true,touches:type==='touchend'?[]:[t],changedTouches:[t]}))};mk('touchstart',r.right-20);mk('touchmove',r.right-60);mk('touchmove',r.right-130);mk('touchend',r.right-130)})()"""); await pg.wait_for_timeout(500)
    check(name, "L4 swiping a task left opens Delete", await J("document.querySelector('.swp[data-kind=task]').classList.contains('open')")); await shot("swipe_task")
    await J("document.querySelector('.swp[data-kind=task] .swp-del').click()"); await pg.wait_for_timeout(300); check(name, "L4 the first tap asks again", "Tap again" in await J("document.querySelector('.swp[data-kind=task] .swp-del').innerText") and len(api(user, "GET", "/api/docs/entries/late1")["data"]["tasks"]) == 2)
    await J("document.querySelector('.swp[data-kind=task] .swp-del').click()"); await pg.wait_for_timeout(1200); tk = [x["text"] for x in api(user, "GET", "/api/docs/entries/late1")["data"]["tasks"]]; check(name, "L4 the second deletes that task only", tk == ["LATETASK two"] and "LATETASK call Dad" not in await J(V), str(tk))
    await J("(b=>{b.click();b.click()})(document.querySelector('.swp[data-kind=int] .swp-del'))"); await pg.wait_for_timeout(1500); check(name, "L4 an intention is deleted the same way", "LATEINT" not in await J(V) and not [d for d in api(user, "GET", "/api/docs/intentions")["docs"] if d["id"] == "li1"])
    # 2, 3 the tabs first; 1 the Search button
    await go("#surah-2", 2500); await go("#quran", 1500); o = await J("[...document.querySelectorAll('#view > *')].slice(0,3).map(e=>e.id||e.tagName)"); check(name, "L2 the Qur'an tabs are first, then their one line, above Continue Reading", o[0] == "NAV" and o[1] == "seg-sub" and o[2] == "q-continue", str(o))
    for h in ("quran-read", "quran-my"):
        await go("#" + h, 1500); o = await J("[...document.querySelectorAll('#view > *')].slice(0,3).map(e=>e.id||e.tagName)"); check(name, f"L2 and on #{h}", o == ["NAV", "seg-sub", "q-continue"], str(o))
    await go("#book", 1500); o = await J("[...document.querySelectorAll('#view > *')].slice(0,4).map(e=>e.id||e.tagName)"); check(name, "L3 the Entrusted tabs are first, then their one line and its sentence, above Pick up where you left off", o == ["NAV", "seg-sub", "seg-note", "b-continue"], str(o)); await shot("book_tabs")
    await go("#truths", 1200); o = await J("[...document.querySelectorAll('#view > *')].slice(0,4).map(e=>e.id||e.tagName)"); check(name, "L3 and on the Seven Truths", o == ["NAV", "seg-sub", "seg-note", "b-continue"], str(o))
    for h, box in (("quran", "#q-filter"), ("quran-read", "#q-filter2")):
        await go("#" + h, 1500); n0 = await J("document.querySelectorAll('#view .qs, #view a.day, #view .surah, #view [href^=\"#study-\"], #view [href^=\"#surah-\"]').length")
        check(name, f"L1 #{h}: a Search button to the right of the box", await J(f"(f=>!!f&&f.querySelector('input')===document.querySelector('{box}')&&f.querySelector('button').innerText.trim()==='Search'&&f.querySelector('button').getBoundingClientRect().left>=f.querySelector('input').getBoundingClientRect().right-1&&Math.abs(f.querySelector('button').getBoundingClientRect().top-f.querySelector('input').getBoundingClientRect().top)<4)(document.querySelector('form.qsearch'))"))
        await pg.fill(box, "mercy"); await pg.wait_for_timeout(1200); check(name, f"L1 #{h}: typing does not search", await J("!document.querySelector('#q-hits')") and await J("document.querySelectorAll('#view .qs, #view a.day, #view .surah, #view [href^=\"#study-\"], #view [href^=\"#surah-\"]').length") == n0 and await J(f"document.querySelector('{box}').value") == "mercy")
        await pg.click("form.qsearch button"); await pg.wait_for_timeout(2500); check(name, f"L1 #{h}: Search does", await J("!!document.querySelector('#q-hits')") and "mercy" in (await J(Q("#q-hits"))).lower(), (await J(V))[:200])
        await pg.fill(box, "3:159"); await pg.press(box, "Enter"); await pg.wait_for_timeout(1500); check(name, f"L1 #{h}: so does Enter", "3:159" in await J(Q("#q-hits")))
        await pg.fill(box, ""); await pg.wait_for_timeout(1200); check(name, f"L1 #{h}: emptying the box brings the list back", await J("!document.querySelector('#q-hits')"))
    await wide("the Qur'an page with the Search button"); await shot("quran_search")
    # 6 a reply that names a virtue offers what stands against it, for the member to open
    await go("#entry-late1", 2000); c = await J("[...document.querySelectorAll('#view .chips a.chip')].map(a=>a.innerText.trim()+'>'+a.getAttribute('href'))"); check(name, "L6 a reply's virtue chip has a companion: What stands against it", "Virtue 18 · God-Given Dignity>#virtue-18" in c and "What stands against it>#virtue-18" in c, str(c))
    await pg.click("a.chip[data-act=vdis]"); await pg.wait_for_timeout(2500); check(name, "L6 it opens the virtue at its related diseases of the heart", await J("location.hash") == "#virtue-18" and await J("(c=>!!c&&c.getBoundingClientRect().top<innerHeight*0.6)(document.querySelector('#v-diseases'))"))
    cp = await J("window.__ec.corpus()"); check(name, "L6 the Companion still never assigns a disease: it may ask, and offers a lesson only once the person recognizes it", "never tell someone they have a disease of the heart" in cp and "one question about what they chose or did" in cp and "a statement that the pattern is theirs is not" in cp)
    check(name, "no page errors", not errs, str(errs[:3]))
    await ctx.close()

async def main():
    os.makedirs("shots", exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for name, vp in (("phone", {"width": 390, "height": 844}), ("desktop", {"width": 1440, "height": 900})):
            print(name); await run(b, name, vp)
        await b.close()
    print(f"\n{len(OK)} passed, {len(BAD)} failed"); [print("  FAILED:", x) for x in BAD]
    sys.exit(1 if BAD else 0)
asyncio.run(main())
