# Dec 21 (evening): the reminders, on the server. The daily summary by email and the rules around it.
# Needs Postgres, mock4.mjs on 8794, and server.js on 8791 started with
#   RESEND_API_KEY=test REMINDER_FROM="Entrusted <hello@example.com>" RESEND_API_URL=http://127.0.0.1:8794/emails
#   REMINDER_TICK_KEY=tick REMINDERS_OFF=1 SITE_URL=https://app.example
# Run from test/e2e:  python3 reminders_api.py
import json, sys, urllib.request, urllib.error
B = "http://127.0.0.1:8791"; M = "http://127.0.0.1:8794"; OK = []; BAD = []
def call(url, method="GET", body=None, headers=None):
    r = urllib.request.Request(url, method=method, data=json.dumps(body).encode() if body is not None else None, headers={"content-type": "application/json", **(headers or {})})
    try: x = urllib.request.urlopen(r, timeout=20); return x.status, json.loads(x.read().decode() or "{}")
    except urllib.error.HTTPError as e: return e.code, json.loads(e.read().decode() or "{}") if e.headers.get("content-type", "").startswith("application/json") else {}
api = lambda user, method, path, body=None: call(B + path, method, body, {"x-dev-user": user})
tick = lambda now, key="tick": call(B + "/api/reminders/tick", "POST", {"now": now}, {"x-tick-key": key})
mail = lambda: call(M + "/_emails")[1]
def check(what, ok, detail=""):
    (OK if ok else BAD).append(what); print(("  ok   " if ok else "  FAIL ") + what + (f"  [{detail}]" if detail and not ok else ""))
LOC = {"lat": 42.31, "lng": -83.48, "name": "Canton", "admin1": "Michigan", "country": "United States", "cc": "US", "tz": "America/Detroit"}
U, V, W = "remind-a@example.com", "remind-b@example.com", "remind-c@example.com"
STORY = {"at": 1, "name": "Ramsey", "items": [{"k": "tasks", "t": "Open tasks", "lines": ["Call Dad", "Send the <i>contract</i>"], "more": 0, "go": "chat"},
    {"k": "virtue", "t": "A virtue to continue", "lines": ["Gratitude (Shukr)", "I receive what I am given with thanks."], "go": "virtue-4"}, {"k": "journal", "t": "x", "lines": ["private words"], "go": "chat"}]}
call(M + "/_emails", "DELETE")
# what an earlier run marked as sent is forgotten first, so the check can be run again on the same day (the dates below are fixed)
import subprocess, os
subprocess.run(["psql", "-h", "127.0.0.1", "-p", os.environ.get("PGPORT", "5433"), "-U", "ec", "-d", "ectest", "-Atc", f"DELETE FROM app_remind WHERE user_id IN (SELECT id FROM app_users WHERE email IN ('{U}','{V}','{W}'))"], capture_output=True, env={**os.environ, "PGPASSWORD": "ec"})
for u in (U, V, W): api(u, "GET", "/api/me"); api(u, "PUT", "/api/docs/profile/me", {"data": {"persona": {"v": 1, "done": 1, "faith": "muslim"}, "loc": LOC}}); api(u, "DELETE", "/api/reminders/push", {})
s, st = api(U, "GET", "/api/reminders"); check("what is set up: email on, notifications off without keys, prayer times ready", s == 200 and st["email"] is True and st["push"] is False and st["vapid"] == "" and st["prayers"] is True and st["to"] == U and st["devices"] == 0, str(st))
check("nobody is reminded who did not ask", tick("2026-12-22T12:31:00Z")[1] == {"daily": 0, "prayers": 0, "plans": 0} and mail() == [])
# U asks for 7:30 in Detroit, by email; V asks for it and then turns it off; W asks for prayer times only
api(U, "PUT", "/api/docs/profile/me", {"data": {"persona": {"v": 1, "done": 1, "faith": "muslim"}, "loc": LOC, "remind": {"tz": "America/Detroit", "daily": {"on": True, "time": "07:30", "email": True, "push": False}, "prayers": {"on": False}}}})
api(V, "PUT", "/api/docs/profile/me", {"data": {"persona": {"v": 1, "done": 1}, "loc": LOC, "remind": {"tz": "America/Detroit", "daily": {"on": False, "time": "07:30"}}}})
api(W, "PUT", "/api/docs/profile/me", {"data": {"persona": {"v": 1, "done": 1}, "loc": LOC, "remind": {"tz": "America/Detroit", "daily": {"on": False}, "prayers": {"on": True, "which": {"fajr": True}}}}})
check("a story is kept, and one with no shape is refused", api(U, "POST", "/api/reminders/story", {"story": STORY})[0] == 200 and api(U, "POST", "/api/reminders/story", {"story": {"items": "no"}})[0] == 400)
check("before the time: nothing", tick("2026-12-22T12:29:00Z")[1]["daily"] == 0 and mail() == [])
s, r = tick("2026-12-22T12:30:00Z"); box = mail()
check("at the time: one email, to the member, from the sender in the secret", r["daily"] == 1 and len(box) == 1 and box[0]["to"] == [U] and box[0]["from"] == "Entrusted <hello@example.com>" and box[0]["auth"] == "Bearer test", json.dumps(box)[:300])
m = box[0] if box else {"subject": "", "text": "", "html": ""}
check("it says the day, greets by name and lists the open tasks and the virtue", m["subject"] == "Your day with Entrusted · Tuesday, December 22" and m["text"].startswith("Salam, Ramsey.") and "- Call Dad" in m["text"] and "Gratitude (Shukr)" in m["text"], m["text"][:300])
check("its links open the app at the right screen, and one leads to turning it off", "https://app.example/#virtue-4" in m["text"] and "https://app.example/#reminders" in m["text"] and 'href="https://app.example/#virtue-4"' in m["html"])
check("what a member typed is escaped, and a part the app does not know is left out", "Send the &lt;i&gt;contract&lt;/i&gt;" in m["html"] and "<i>contract</i>" not in m["html"] and "private words" not in m["text"] + m["html"])
check("it is information, not a verdict, with no word about losing a streak", "information, not a verdict" in m["text"] and "lose" not in m["text"].lower())
check("a minute later, and an hour later: not again", tick("2026-12-22T12:31:00Z")[1]["daily"] == 0 and tick("2026-12-22T13:40:00Z")[1]["daily"] == 0 and len(mail()) == 1)
check("the next day: again, once", tick("2026-12-23T12:45:00Z")[1]["daily"] == 1 and len(mail()) == 2 and mail()[1]["subject"].endswith("Wednesday, December 23"))
check("the one who turned it off, and the one who asked only for prayers, got nothing", all(x["to"] == [U] for x in mail()))
# the wording of tasks can be left out; a long absence is met with return, not blame
api(U, "PUT", "/api/docs/profile/me", {"data": {"persona": {"v": 1, "done": 1}, "loc": LOC, "remind": {"tz": "America/Detroit", "daily": {"on": True, "time": "07:30", "email": True, "detail": False}}}})
import datetime as _dt  # a week after today, whatever today is: the member's last visit is written at the real time, so a fixed date goes stale
tick((_dt.datetime.now(_dt.timezone.utc) + _dt.timedelta(days=8)).strftime("%Y-%m-%dT12:30:00Z")); m = mail()[-1]
check("with the wording off, the email only counts the tasks", "Call Dad" not in m["text"] + m["html"] and "2 waiting for you in the app." in m["text"], m["text"][:300])
check("after days away it says there is no arrival, only return", "There is no arrival, only return." in m["text"] and "days since you were last here" in m["text"], m["text"][:200])
# email turned off for the summary: nothing is sent by email
api(U, "PUT", "/api/docs/profile/me", {"data": {"persona": {"v": 1, "done": 1}, "loc": LOC, "remind": {"tz": "America/Detroit", "daily": {"on": True, "time": "07:30", "email": False, "push": False}}}})
n = len(mail()); check("with email turned off for the summary, no email goes", tick("2026-12-31T12:30:00Z")[1]["daily"] == 0 and len(mail()) == n)
# "Send me one now": to the member only, at most once a minute
api(U, "PUT", "/api/docs/profile/me", {"data": {"persona": {"v": 1, "done": 1}, "loc": LOC, "remind": {"tz": "America/Detroit", "daily": {"on": True, "time": "07:30", "email": True}}}})
s, r = api(U, "POST", "/api/reminders/test", {}); s2, r2 = api(U, "POST", "/api/reminders/test", {})
check("Send me one now sends it to the member, and a second ask must wait a minute", s == 200 and r["email"] is True and r["to"] == U and mail()[-1]["to"] == [U] and s2 == 429, f"{s} {r} {s2}")
# the door for an outside scheduler, and for a device
check("the scheduler's door needs its key", tick("2026-12-22T12:30:00Z", "wrong")[0] == 404 and call(B + "/api/reminders/tick", "POST", {})[0] == 404)
check("reminders need a signed-in member", call(B + "/api/reminders")[0] in (401, 403) and call(B + "/api/reminders/story", "POST", {"story": STORY})[0] in (401, 403))
bad = [{"sub": {"endpoint": "http://plain.example/x", "keys": {"p256dh": "a", "auth": "b"}}}, {"sub": {"endpoint": "https://push.example/x"}}, {}]
check("a device's address is kept only when it is whole and secure", all(api(W, "POST", "/api/reminders/push", b)[0] == 400 for b in bad) and api(W, "POST", "/api/reminders/push", {"sub": {"endpoint": "https://push.example/w1", "keys": {"p256dh": "a", "auth": "b"}, "extra": "dropped"}})[0] == 200 and api(W, "GET", "/api/reminders")[1]["devices"] == 1)
n = len(mail()); check("prayer times are never emailed, and without notification keys none is sent", tick("2026-12-22T11:45:00Z")[1]["prayers"] == 0 and len(mail()) == n)
check("a device can be forgotten", api(W, "DELETE", "/api/reminders/push", {"endpoint": "https://push.example/w1"})[0] == 200 and api(W, "GET", "/api/reminders")[1]["devices"] == 0)
print(f"\n{len(OK)} passed, {len(BAD)} failed"); [print("  FAILED:", b) for b in BAD]; sys.exit(1 if BAD else 0)
