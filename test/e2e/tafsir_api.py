# Explore the Qur'an: the server's gates, with made-up records (nothing here is real tafsir).
# Part A (flags on, a made-up snapshot): review, release, withdrawal, failed sync, draft leakage.
# Part B (every flag off, the real master): nothing is served to anyone.
# It starts and stops its own server on 8795; it needs Postgres on 5433 (see CLAUDE.md, Testing).  Run from test/e2e:  python3 tafsir_api.py
import json, os, subprocess, sys, time, urllib.request, urllib.error
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", "..")); B = "http://127.0.0.1:8795"; SNAP = "/tmp/tafsir_fixture.json"; OK = []; BAD = []
def check(what, ok, detail=""):
    (OK if ok else BAD).append(what); print(("  ok   " if ok else "  FAIL ") + what + (f"  [{detail}]" if detail and not ok else ""))
def api(user, method, path, body=None):
    r = urllib.request.Request(B + path, method=method, data=json.dumps(body).encode() if body is not None else None, headers={"x-dev-user": user, "content-type": "application/json"})
    try: return 200, json.loads(urllib.request.urlopen(r, timeout=30).read().decode() or "{}")
    except urllib.error.HTTPError as e: return e.code, json.loads(e.read().decode() or "{}")
def snap(kind): return json.loads(subprocess.check_output(["node", os.path.join(ROOT, "test/tafsir/make_snapshot.mjs"), SNAP, kind]).decode())
def psql(sql, db="postgres"): return subprocess.run(["psql", "-h", "/tmp", "-p", "5433", "-U", "postgres", "-d", db, "-Atc", sql], capture_output=True, text=True).stdout.strip()
def server(db, extra):
    psql(f"DROP DATABASE IF EXISTS {db}"); psql(f"CREATE DATABASE {db} OWNER ec")
    env = {**os.environ, "DATABASE_URL": f"postgres://ec:ec@127.0.0.1:5433/{db}", "PORT": "8795", "DEV_AUTH": "1", "ADMIN_EMAILS": "admin@example.com", **extra}
    p = subprocess.Popen(["node", os.path.join(ROOT, "server.js")], env=env, stdout=open("/tmp/tafsir_api.log", "w"), stderr=subprocess.STDOUT)
    for _ in range(40):
        try: urllib.request.urlopen(B + "/api/tafsir/status", timeout=2); return p
        except Exception: time.sleep(0.5)
    raise SystemExit("the server did not start: see /tmp/tafsir_api.log")
A, M = "admin@example.com", "member@example.com"; REV = {"sunni": "sunni@example.com", "shia": "shia@example.com", "rights": "rights@example.com"}
V = "/api/explore/verse?key=2:255"
def member_sees(): return api(M, "GET", V)[1].get("pairs", [])

# ---------------- Part A ----------------
rel = snap("approved")
p = server("ectaf_a", {"TAFSIR_SNAPSHOT": SNAP, "TAFSIR_ADMIN_PREVIEW_ENABLED": "1", "TAFSIR_PUBLIC_ENABLED": "1", "TAFSIR_COMPANION_RETRIEVAL_ENABLED": "1", "TAFSIR_VIRTUE_LINKS_ENABLED": "1"})
try:
    c, s = api(A, "GET", "/api/admin/tafsir/status"); check("A1 the made-up snapshot was brought in at start", c == 200 and s["sync"]["ok"] and s["counts"]["commentary"] == 3 and s["counts"]["comparisons"] == 2, str(s.get("sync")))
    check("A1 the Reviews tab already names three approvers, and that alone clears nothing", s["counts"]["reviews"] == 3 and s["cleared"] == 0 and member_sees() == [])
    c, d = api(M, "GET", V + "&draft=1"); check("A2 a member asking for the draft gets no draft", c == 200 and d["draft"] is False and d["pairs"] == [])
    for path in ["/api/admin/tafsir/status", "/api/admin/tafsir/list", "/api/admin/tafsir/verse?key=2:255&sunni=X_SUNNI&shia=X_SHIA", "/api/admin/tafsir/audit"]:
        check(f"A2 a member is refused {path.split('?')[0]}", api(M, "GET", path)[0] == 403)
    check("A2 a member cannot sync, add a reviewer or withdraw", api(M, "POST", "/api/admin/tafsir/sync")[0] == 403 and api(M, "POST", "/api/admin/tafsir/reviewers", {"email": M, "role": "sunni"})[0] == 403 and api(M, "POST", "/api/admin/tafsir/withdraw", {"release": rel["release"]})[0] == 403)
    body = lambda dec="Approved", dig=None: {"verse": "2:255", "sunni": "X_SUNNI", "shia": "X_SHIA", "release": rel["release"], "digest": dig or rel["digest"], "decision": dec}
    check("A2 a member cannot decide a review", api(M, "POST", "/api/explore/review", body())[0] == 403)
    check("A3 the admin, holding no reviewer role, cannot approve", api(A, "POST", "/api/explore/review", body())[0] == 403)
    c, d = api(A, "GET", V + "&draft=1"); pr = d["pairs"][0]
    check("A3 the admin's preview is marked as a research draft and carries the release ID and digest", d["draft"] and d["label"] == "Research draft — awaiting scholarly review" and pr["release"] == rel["release"] and pr["digest"] == rel["digest"] and len(pr["blockers"]) == 3, str(pr.get("blockers")))
    check("A3 the same admin without the draft request gets only what members get", api(A, "GET", V)[1]["pairs"] == [])
    for role, who in REV.items(): api(A, "POST", "/api/admin/tafsir/reviewers", {"email": who, "role": role})
    check("A4 a role that is not sunni, shia or rights is refused", api(A, "POST", "/api/admin/tafsir/reviewers", {"email": "x@example.com", "role": "publisher"})[0] == 400)
    c, d = api(REV["sunni"], "POST", "/api/explore/review", body(dig="0" * 64)); check("A4 an approval of other content than what is stored is refused", c == 409 and d["error"] == "changed")
    c, d = api(REV["sunni"], "POST", "/api/explore/review", body()); check("A4 one approval is not enough", c == 200 and d["active"] is False and member_sees() == [])
    c, d = api(REV["shia"], "POST", "/api/explore/review", body()); check("A4 two approvals are not enough", c == 200 and d["active"] is False and member_sees() == [])
    c, d = api(REV["rights"], "POST", "/api/explore/review", body()); check("A4 the third approval releases this exact content", c == 200 and d["active"] is True and d["blockers"] == [])
    ps = member_sees(); raw = json.dumps(ps)
    check("A5 a member now sees this pair and only this pair", len(ps) == 1 and ps[0]["sunni"] == "X_SUNNI" and ps[0]["shia"] == "X_SHIA" and ps[0]["release"] == rel["release"], raw[:200])
    check("A5 what the member receives has no editor's notes, blockers or digest", "PRIVATE-NOTE" not in raw and "blockers" not in ps[0] and "digest" not in ps[0])
    pl = ps[0]["payload"]; check("A5 the difference and the shared heart teaching arrive together", pl["shared"]["heading"] == "Where the Interpretations Differ" and pl["shared"]["heartTeaching"] == "Trust steadies the heart." and pl["shared"]["difference"])
    check("A5 held framework codes are not in it; the virtue appears once", [g["type"] + g["code"] for g in pl["framework"]] == ["TRUTHT05", "VIRTUE7"], str([g["type"] + g["code"] for g in pl["framework"]]))
    check("A5 the introduction is part of the reviewed content, word for word", pl["intro"].startswith("We may come from different traditions") and pl["intro"].endswith("cultivate what brings us closer to God."))
    c, d = api(M, "GET", "/api/explore/surah?n=2"); check("A6 the chapter lists the released verse", d["verses"] == [255] and d["draft"] is False)
    c, d = api(M, "GET", "/api/explore/virtue?id=7"); check("A6 the virtue leads back to the same verse", [x["verse"] for x in d["verses"]] == ["2:255"])
    c, d = api(M, "GET", "/api/explore/virtue?id=28"); check("A6 a virtue with no released link lists nothing", d["verses"] == [])
    c, d = api(M, "GET", "/api/explore/blocks?keys=2:255,3:159"); kinds = sorted(set(b["kind"] for b in d["blocks"]))
    check("A6 the Companion is handed released blocks, each with its attribution", kinds == ["commentary", "comparison", "editorial_application", "heart_teaching", "practice"] and all(b["attribution"] and b["ref"].startswith(rel["release"]) for b in d["blocks"]), str(kinds))
    api(REV["shia"], "POST", "/api/explore/review", body("Changes requested")); check("A7 a reviewer's change of mind withdraws it at once", member_sees() == [] and psql("select publication_status from tafsir_releases", "ectaf_a") == "withdrawn")
    api(REV["shia"], "POST", "/api/explore/review", body()); check("A7 their renewed approval restores it", len(member_sees()) == 1)
    snap("edited"); c, d = api(A, "POST", "/api/admin/tafsir/sync"); check("A8 an edit in the sheet withdraws the release on the next sync", d["ok"] and d["withdrawn"] == 1 and d["counts"]["diff"]["changed"] >= 1 and member_sees() == [], str(d)[:200])
    c, d = api(A, "GET", V + "&draft=1"); check("A8 the edited content has a new release ID and digest and no approvals", d["pairs"][0]["release"] != rel["release"] and any("approval" in b for b in d["pairs"][0]["blockers"]))
    snap("approved"); api(A, "POST", "/api/admin/tafsir/sync"); c, d = api(A, "POST", "/api/admin/tafsir/sync"); check("A9 syncing twice changes nothing the second time", d["counts"]["diff"] == {"new": 0, "changed": 0, "deleted": 0})
    api(REV["rights"], "POST", "/api/explore/review", body()); check("A9 the content, back as approved, is served again once a reviewer confirms", len(member_sees()) == 1)
    snap("broken"); c, d = api(A, "POST", "/api/admin/tafsir/sync"); c2, s = api(A, "GET", "/api/admin/tafsir/status")
    check("A10 a sync that loses a tab is refused and what was stored stays", d["ok"] is False and "Commentary" in d["error"] and s["counts"]["commentary"] == 3 and psql("select count(*) from tafsir_commentary", "ectaf_a") == "3")
    check("A10 after a failed sync members are served nothing", member_sees() == [] and s["publicNow"] == 0 and api(M, "GET", "/api/explore/surah?n=2")[1]["verses"] == [])
    check("A10 the rest of the app answers as usual", api(M, "GET", "/api/me")[0] == 200 and api(M, "GET", "/api/explore/state")[0] == 200)
    snap("approved"); api(A, "POST", "/api/admin/tafsir/sync"); check("A11 a good sync brings it back", len(member_sees()) == 1)
    c, d = api(A, "POST", "/api/admin/tafsir/withdraw", {"release": rel["release"]}); check("A11 an admin can take a release down", c == 200 and member_sees() == [])
    api(REV["sunni"], "POST", "/api/explore/review", body()); check("A11 and it stays down: the same content cannot simply be approved back", member_sees() == [])
    api(A, "DELETE", "/api/admin/tafsir/reviewers/" + REV["rights"]); c, d = api(A, "GET", V + "&draft=1"); check("A12 an approval by someone who no longer holds the role stops counting", any("no longer holds" in b for b in d["pairs"][0]["blockers"]), str(d["pairs"][0]["blockers"]))
    c, d = api(A, "GET", "/api/admin/tafsir/audit"); acts = set(r["action"] for r in d["rows"]); check("A13 the audit log recorded the sync, the reviews and the withdrawals", {"sync", "sync_failed", "review", "release_active", "release_withdrawn", "reviewer_set", "reviewer_removed"} <= acts, str(acts))
    log = open("/tmp/tafsir_api.log").read(); check("A13 the server log holds none of the draft text", "PRIVATE-NOTE" not in log and "x_sunni1 x_sunni2" not in log)
finally: p.terminate(); p.wait()

# ---------------- Part B ----------------
p = server("ectaf_b", {})
try:
    c, s = api(A, "GET", "/api/explore/state"); check("B1 every flag is off unless it is set", s["public"] is False and s["preview"] is False and s["virtueLinks"] is False and s["companion"] is False)
    for who in (A, M):
        check(f"B2 {who.split('@')[0]}: no verse, chapter, virtue or Companion content", api(who, "GET", "/api/explore/verse?key=3:159&draft=1")[1]["pairs"] == [] and api(who, "GET", "/api/explore/surah?n=3&draft=1")[1]["verses"] == [] and api(who, "GET", "/api/explore/virtue?id=7&draft=1")[1]["verses"] == [] and api(who, "GET", "/api/explore/blocks?keys=3:159")[1]["blocks"] == [])
    check("B2 no one can decide a review while the preview is off", api(A, "POST", "/api/explore/review", {"verse": "3:159"})[0] == 403)
    for u in ["/private_data/tafsir_master.json", "/tafsir/core.js", "/tafsir/server.js", "/src/content/kb/knowledge_base_tabs.json"]:
        try: code = urllib.request.urlopen(B + u, timeout=5).status
        except urllib.error.HTTPError as e: code = e.code
        check(f"B3 {u} is not served", code == 404, str(code))
    c, d = api(A, "POST", "/api/admin/tafsir/sync"); check("B4 the admin can still bring the real master into private staging", d["ok"] and d["counts"]["verses"] == 517 and d["counts"]["commentary"] == 1034 and d["counts"]["comparisons"] == 517 and d["counts"]["links"] == 1980 and d["counts"]["context"] == 228 and d["counts"]["openQuestions"] == 146, str(d)[:300])
    c, s = api(A, "GET", "/api/admin/tafsir/status"); check("B4 none of the real research is cleared for members", s["cleared"] == 0 and s["publicNow"] == 0 and api(M, "GET", "/api/explore/verse?key=3:159")[1]["pairs"] == [])
finally: p.terminate(); p.wait()
print(f"\n{len(OK)} passed, {len(BAD)} failed"); sys.exit(1 if BAD else 0)
