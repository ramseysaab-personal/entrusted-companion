# Jan 1 2027 (a small push after the round): the admins' "Check the services" on /admin.html, and the reader collecting a job.
# On the server: a member is refused; the status says which switches the running app sees and never holds a key; the reading service is
# asked for one link and what came back is told (words, a job collected, the service's own refusal with the key struck out, too few words,
# a kind that is not sent); YouTube is asked with the key (a playlist's count, a project that has not enabled the API); a test email from
# the summary's sender and one from the feedback sender (refused by the mail service in its own words); a test notification without keys;
# and a member's talk read through a job. In the page, at both widths: the eight lines, each test from its button, nothing wider than the screen.
# Needs mock4.mjs and the Talks server started as:
#   /tmp/srv3.sh RESEND_API_KEY=re_test_secret_9999 "REMINDER_FROM=Entrusted <hello@example.com>" RESEND_API_URL=http://127.0.0.1:8794/emails \
#     FEEDBACK_EMAIL=team@example.com YOUTUBE_API_KEY=AIzaTESTKEY12345 YT_API_URL=http://127.0.0.1:8794/ytapi READER_JOB_EVERY_MS=200
# Run from test/e2e: python3 shot80.py [phone|desk]
import asyncio, json, os, re, sys, urllib.request, urllib.error
_d = os.path.dirname(os.path.abspath(__file__)); src = open(os.path.join(_d, "shot70.py"), encoding="utf-8").read()
exec(src[:src.index("\nasync def run(")], globals())  # shot70.py's helpers and data (and shot67.py's under it)
SECRETS = ("re_test_secret_9999", "AIzaTESTKEY12345", "testreader")
YT = "https://www.youtube.com/watch?v="
def apix(user, method, path, body=None):
    r = urllib.request.Request(B + path, method=method, data=json.dumps(body).encode() if body is not None else None, headers={"x-dev-user": user, "content-type": "application/json"})
    try: return json.loads(urllib.request.urlopen(r, timeout=60).read().decode() or "{}")
    except urllib.error.HTTPError as e:
        try: return {"_status": e.code, **json.loads(e.read().decode() or "{}")}
        except Exception: return {"_status": e.code}
mock = lambda path: json.load(urllib.request.urlopen("http://127.0.0.1:8794" + path))
clean = lambda o: not any(k in json.dumps(o) for k in SECRETS)

def server_part():
    name, admin, A = "api", "admin@example.com", "amina80@example.com"
    base = {"persona": {"v": 1, "done": 1, "name": "Amina", "faith": "muslim"}, "ack": {"v": 1}, "loc": LOC, "qfHide": 1, "qidAsk": {"no": 1}}
    for u in (admin, A): api(u, "PUT", "/api/docs/profile/me", {"data": base})
    check(name, "A a member is refused the status and every test", all(apix(A, m, p, {"url": YT + "rdrAAAAAAA1"}).get("_status") == 403 for m, p in (("GET", "/api/admin/services"), ("POST", "/api/admin/services/reader"), ("POST", "/api/admin/services/youtube"), ("POST", "/api/admin/services/email"), ("POST", "/api/admin/services/push"))))
    s = apix(admin, "GET", "/api/admin/services")
    check(name, "A the status: what is on", s.get("eval") is False and s.get("youtube") is True and s.get("captions") is True and s["reader"]["on"] is True and s["reader"]["kinds"] == ["youtube"] and s["reader"]["host"] == "127.0.0.1:8794" and s["reader"]["key"] is True and s["reader"]["slot"] is True, s)
    check(name, "A the status: the senders by name, the notification keys missing, the timer stopped for the tests", s["mail"] == {"key": True, "from": "hello@example.com", "feedbackTo": "team@example.com", "feedbackFrom": ""} and s["push"] == {"keys": False, "devices": 0} and s.get("timer") is False and s.get("me") == admin, s)
    check(name, "A the status never holds a key", clean(s), s)

    n0 = len(mock("/_reader")); r = apix(admin, "POST", "/api/admin/services/reader", {"url": YT + "rdrAAAAAAA1"}); asks = mock("/_reader")[n0:]
    check(name, "B the reader is asked once for the link, with the key, and the words are described", r.get("ok") is True and r.get("words", 0) >= 80 and r.get("kind") == "youtube" and r.get("job") is False and r.get("status") == 200 and len(asks) == 1 and asks[0]["u"] == YT + "rdrAAAAAAA1" and asks[0]["key"] == "Bearer testreader", (r, asks))
    check(name, "B only the first few words come back, never the whole text", 0 < len(r.get("sample", "")) <= 280 and "text" not in r and clean(r), r)
    r = apix(admin, "POST", "/api/admin/services/reader", {"url": YT + "rdrjobAAAA1"})
    check(name, "B a long recording handed back as a job is collected", r.get("ok") is True and r.get("job") is True and r.get("words", 0) >= 80 and "collected as a job" in r.get("sample", ""), r)
    r = apix(admin, "POST", "/api/admin/services/reader", {"url": YT + "rdrfailAAA1"})
    check(name, "B a refusal is told in the service's own words, with the key struck out", r.get("ok") is False and r.get("why") == "http" and r.get("status") == 402 and "Credits used up" in r.get("note", "") and "[key]" in r.get("note", "") and clean(r), r)
    r = apix(admin, "POST", "/api/admin/services/reader", {"url": YT + "rdrshortAA1"}); check(name, "B too few words is said as such", r.get("ok") is False and r.get("why") == "short" and r.get("words") == 6, r)
    r = apix(admin, "POST", "/api/admin/services/reader", {"url": YT + "walAAAAAAA1"}); check(name, "B a link the service has nothing for", r.get("ok") is False and r.get("why") == "http" and r.get("status") == 404, r)
    n1 = len(mock("/_reader")); r = apix(admin, "POST", "/api/admin/services/reader", {"url": "https://example.org/an-article"})
    check(name, "B a kind that is not switched on is not sent anywhere", r.get("ok") is False and r.get("why") == "kind" and r.get("kind") == "page" and r.get("kinds") == ["youtube"] and len(mock("/_reader")) == n1, r)
    check(name, "B something that is not a link is refused in words", apix(admin, "POST", "/api/admin/services/reader", {"url": "read my diary"}).get("_status") == 400)

    r = apix(admin, "POST", "/api/admin/services/youtube", {"url": "https://www.youtube.com/playlist?list=PLBIGaaaaaaaaaaaa"})
    check(name, "C YouTube answers for a playlist, with how many it holds", r.get("ok") is True and r.get("kind") == "playlist" and r.get("total") == 52 and r.get("title") == "API video 1" and clean(r), r)
    r = apix(admin, "POST", "/api/admin/services/youtube", {"url": "https://www.youtube.com/playlist?list=PLFORBIDaaaaaaaaa"})
    check(name, "C a key whose project has not enabled the API: YouTube's own words, the key struck out", r.get("ok") is False and r.get("why") == "http" and r.get("status") == 403 and r.get("reason") == "accessNotConfigured" and "has not been used" in r.get("note", "") and "[key]" in r.get("note", "") and clean(r), r)
    r = apix(admin, "POST", "/api/admin/services/youtube", {"url": YT + "capAAAAAAA1"}); check(name, "C a video link is asked about as a video", r.get("ok") is True and r.get("kind") == "video", r)
    check(name, "C a link that is not YouTube's is refused in words", apix(admin, "POST", "/api/admin/services/youtube", {"url": "https://example.org/x"}).get("_status") == 400)

    urllib.request.urlopen(urllib.request.Request("http://127.0.0.1:8794/_emails", method="DELETE")); r = apix(admin, "POST", "/api/admin/services/email", {"kind": "summary"}); box = mock("/_emails")
    check(name, "D a test email from the summary's sender, to the admin alone", r.get("ok") is True and r.get("to") == admin and r.get("from") == "hello@example.com" and len(box) == 1 and box[0]["to"] == [admin] and box[0]["from"] == "Entrusted <hello@example.com>" and "test" in box[0]["subject"].lower() and clean(r), (r, box))
    r = apix(admin, "POST", "/api/admin/services/email", {"kind": "feedback"})
    check(name, "D the feedback test from the mail service's test sender is refused, in the service's own words", r.get("ok") is False and r.get("why") == "http" and r.get("status") == 403 and "your own email address" in r.get("note", "") and r.get("to") == "team@example.com" and clean(r), r)
    r = apix(admin, "POST", "/api/admin/services/push", {}); check(name, "D a test notification without the keys says so", r.get("ok") is False and r.get("why") == "no_keys", r)

    # a member's talk whose captions cannot be read is read through the job, as the test form is
    st = lambda: apix(A, "POST", "/api/lectures/read", {"prompt": "Say in JSON what this is about. {{SOURCE}} Answer with {\"about\":\"...\"} only, in plain words please.", "vid": "rdrjobAAAA2", "title": "A long talk"})
    r = st(); check(name, "E a member's long talk is read through the job", (r.get("src") or {}).get("how") == "reader" and (r.get("src") or {}).get("words", 0) >= 80, r.get("src"))


async def run(b, name, vp):
    admin = "admin@example.com"; phone = vp["width"] < 500
    ctx = await b.new_context(viewport=vp, device_scale_factor=2 if phone else 1, has_touch=phone, timezone_id="America/Detroit"); pg = await ctx.new_page()
    async def outside(r): await r.abort()
    await ctx.route(re.compile(r"^https://"), outside); await pg.add_init_script(f"try{{localStorage.setItem('entrusted-dev-user','{admin}')}}catch(e){{}}")
    errs = []; pg.on("pageerror", lambda e: errs.append(str(e)[:300])); J = lambda js: pg.evaluate(js)
    await pg.goto(B + "/admin.html#all"); await pg.wait_for_selector("#svlist table", timeout=20000); await pg.wait_for_timeout(1200)
    await J("document.getElementById('services').scrollIntoView()"); await pg.wait_for_timeout(300)
    rows = await J("[...document.querySelectorAll('#svlist tr')].map(r=>[r.dataset.sv,r.dataset.on,r.querySelector('.tag').textContent])")
    check(name, "F nine lines, each On or Off as the server said", rows == [["eval", "0", "Off"], ["youtube", "1", "On"], ["captions", "1", "On"], ["reader", "1", "On"], ["mail", "1", "On"], ["feedback", "1", "On"], ["push", "0", "Off"], ["timer", "0", "Off"], ["whatsapp", "0", "Off"]], rows)
    txt = await J("document.getElementById('services').innerText")
    check(name, "F an Off line says which secret to add; the senders and the service's host are named", "EVAL_ON" in txt and "VAPID_PUBLIC_KEY" in txt and "hello@example.com" in txt and "team@example.com" in txt and "127.0.0.1:8794" in txt and "FEEDBACK_FROM" in txt, txt[:600])
    html = await J("document.documentElement.innerHTML"); check(name, "F no key is anywhere on the page", not any(k in html for k in SECRETS))
    check(name, "F the section sits above Evaluation, and its tests are shown", await J("(a=>a.indexOf('services')>-1&&a.indexOf('services')===a.indexOf('evalsec')-1)([...document.querySelectorAll('main>section')].map(s=>s.id))") and not await J("document.getElementById('svtests').hidden"))
    await pg.screenshot(path=f"shots/z_sv1_{name}.png")

    async def ask(box, btn, out, url=None, wait=6000):
        if url is not None: await pg.fill(box, url)
        await pg.click(btn); await pg.wait_for_function(f"(e=>e&&e.innerText.trim().length>0)(document.querySelector('{out}'))", timeout=wait + 20000); return await J(f"document.querySelector('{out}').innerText")
    t = await ask("#sv-rurl", "#sv-rgo", "#sv-rout", YT + "rdrAAAAAAA1")
    check(name, "G the reading test: it worked, with the words, the seconds and how it begins", t.startswith("It worked.") and re.search(r"\d+ words came back in \d+(\.\d)? seconds", t) and "It begins: “Patience is a trust" in t, t)
    t = await ask("#sv-rurl", "#sv-rgo", "#sv-rout", YT + "rdrjobAAAA3"); check(name, "G a job is collected and said so", t.startswith("It worked.") and "collected as a job" in t, t)
    t = await ask("#sv-rurl", "#sv-rgo", "#sv-rout", YT + "rdrfailAAA3"); check(name, "G a refusal: the status, what it usually means, the service's words", t.startswith("Not yet.") and "answered 402" in t and "credits" in t and "The service said: “Credits used up" in t and "testreader" not in t, t)
    t = await ask("#sv-rurl", "#sv-rgo", "#sv-rout", "https://example.org/an-article"); check(name, "G a page is not sent, and the page says which kinds are", t.startswith("Not yet.") and "READER_KINDS" in t and "youtube" in t, t)
    t = await ask("#sv-rurl", "#sv-rgo", "#sv-rout", "nothing"); check(name, "G not a link: said plainly", t.startswith("Not yet.") and "https://" in t, t)
    check(name, "G the button is ready again", await J("(b=>!b.disabled&&b.textContent==='Read it')(document.getElementById('sv-rgo'))"))
    t = await ask("#sv-yurl", "#sv-ygo", "#sv-yout", "https://www.youtube.com/playlist?list=PLBIGaaaaaaaaaaaa"); check(name, "H the YouTube key: the playlist and its count", t.startswith("It worked.") and "holds 52 videos" in t and "API video 1" in t, t)
    t = await ask("#sv-yurl", "#sv-ygo", "#sv-yout", "https://www.youtube.com/playlist?list=PLFORBIDaaaaaaaaa"); check(name, "H a refusal: 403, what it usually means, YouTube's words without the key", t.startswith("Not yet.") and "answered 403 (accessNotConfigured)" in t and "not enabled" in t and "YouTube said:" in t and "AIzaTESTKEY12345" not in t, t)
    t = await ask(None, "#sv-mail-sum", "#sv-mout"); check(name, "I the summary test email: accepted, from and to named", t.startswith("It worked.") and "hello@example.com" in t and admin in t, t)
    t = await ask(None, "#sv-mail-fb", "#sv-mout"); check(name, "I the feedback test: refused, why, and the mail service's words", t.startswith("Not yet.") and "answered 403" in t and "your own email address" in t, t)
    t = await ask(None, "#sv-push", "#sv-mout"); check(name, "I the notification test names the two secrets to add", t.startswith("Not yet.") and "VAPID_PUBLIC_KEY" in t and "VAPID_PRIVATE_KEY" in t, t)
    wide = await J("(s=>{const w=[];for(const e of s.querySelectorAll('*')){const r=e.getBoundingClientRect();if(r.width&&r.right>innerWidth+1)w.push(e.tagName+'#'+e.id+' '+Math.round(r.right))}return w.slice(0,5)})(document.getElementById('services'))")
    check(name, "J nothing in the section is wider than the screen", not wide, wide)
    await J("document.getElementById('sv-rurl').scrollIntoView()"); await pg.wait_for_timeout(300); await pg.screenshot(path=f"shots/z_sv2_{name}.png")
    check(name, "no page error", not errs, errs[:4])
    await ctx.close()


async def main():
    os.makedirs("shots", exist_ok=True); server_part()
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for name, vp in (("phone", {"width": 390, "height": 844}), ("desk", {"width": 1440, "height": 900})):
            if len(sys.argv) > 1 and sys.argv[1] != name: continue
            print(f"== {name}"); await run(b, name, vp)
        await b.close()
    print(f"\n{len(OK)} passed, {len(BAD)} failed"); [print("  FAILED:", x) for x in BAD]
asyncio.run(main())
