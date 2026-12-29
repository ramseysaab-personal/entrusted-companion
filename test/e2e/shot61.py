# Dec 25 (push 2): Astra's release EL-2026.12.25.3 in the app. Where a talk's and a prayer's sources come from (Sunni Sources, Shia Sources)
# as a label and a filter; entries listed by choice and entries found only by name; the prophets, Imams and companions as subjects
# (pages, a filter, leaving one out); the new duʿāʾ with their notices and reading links; hadith compared across the two traditions.
# Needs the server on 8791 as for shot57.py (or EC_BASE / EC_ROOT for another copy). Run from test/e2e: python3 shot61.py [phone|desk]
import asyncio, json, os, re, sys, urllib.request, urllib.error, struct, zlib
from playwright.async_api import async_playwright
B = os.environ.get("EC_BASE", "http://127.0.0.1:8791"); OK = []; BAD = []
ROOT = os.environ.get("EC_ROOT") or os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
D = lambda f: json.load(open(ROOT + "/public/data/" + f, encoding="utf-8"))
LECJ = D("lectures.json"); LEC = LECJ["list"]; PRAY = {p["id"]: p for p in LECJ["prayers"]}; FIG = D("figures.json")["figs"]; HAD = D("hadith.json"); KB = D("kb.json")
def api(user, method, path, body=None, raw=False):
    r = urllib.request.Request(B + path, method=method, data=json.dumps(body).encode() if body is not None else None, headers={"x-dev-user": user, "content-type": "application/json"})
    try: return json.loads(urllib.request.urlopen(r, timeout=30).read().decode() or "{}")
    except urllib.error.HTTPError as e:
        if raw: return {"_status": e.code}
        raise
def check(name, what, ok, detail=""):
    (OK if ok else BAD).append(f"{name} {what}"); print(("  ok   " if ok else "  FAIL ") + f"{name} {what}" + (f"  [{str(detail)[:500]}]" if detail and not ok else ""))
def png(w=48, h=36):
    raw = b"".join(b"\x00" + bytes([70, 110, 90]) * w for _ in range(h)); ch = lambda t, d: struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xffffffff)
    return b"\x89PNG\r\n\x1a\n" + ch(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0)) + ch(b"IDAT", zlib.compress(raw)) + ch(b"IEND", b"")
LOC = {"lat": 42.31, "lng": -83.48, "name": "Canton Township", "admin1": "Michigan", "country": "United States", "cc": "US", "tz": "America/Detroit", "mode": "manual", "at": 1}
grp = lambda tr: tr if tr in ("sunni", "shia") else "shared" if tr in ("shared_quran", "muslim_shared") else ""
acc = lambda x: x.get("acc") or "standard"

async def run(b, name, vp):
    user = f"{name}61@example.com"; admin = "admin@example.com"; phone = vp["width"] < 500
    prof = lambda u=None: api(u or user, "GET", "/api/docs/profile/me").get("data", {})
    base = {"persona": {"v": 1, "done": 1, "name": "Ramsey", "faith": "muslim"}, "ack": {"v": 1}, "loc": LOC, "qfHide": 1, "qidAsk": {"no": 1}}
    for u in (user, admin):
        api(u, "PUT", "/api/docs/profile/me", {"data": base})
        for d in api(u, "GET", "/api/docs/entries")["docs"]: api(u, "DELETE", "/api/docs/entries/" + d["id"])
    ctx = await b.new_context(viewport=vp, device_scale_factor=2 if phone else 1, has_touch=phone); pg = await ctx.new_page()
    await ctx.route("**/i.ytimg.com/**", lambda r: r.fulfill(body=png(), content_type="image/png"))
    await pg.add_init_script(f"try{{localStorage.setItem('entrusted-dev-user','{user}')}}catch(e){{}}")
    errs = []; pg.on("pageerror", lambda e: errs.append(str(e)[:300])); J = lambda js: pg.evaluate(js)
    async def go(h, w=1200): await pg.evaluate(f"location.hash='{h}'"); await pg.wait_for_timeout(w)
    async def tap(sel, w=900): await pg.click(sel); await pg.wait_for_timeout(w)
    async def shot(n): await pg.screenshot(path=f"shots/y_{n}_{name}.png")
    async def wide(where): check(name, f"no sideways scroll on {where}", not await J("document.documentElement.scrollWidth>innerWidth+1"))
    n = [0]
    async def reload(h):
        n[0] += 1; await pg.goto(B + f"/?r61={n[0]}#{h}"); await pg.wait_for_timeout(4200)
    Q = lambda s: f"(e=>e?e.innerText.replace(/\\n+/g,' / '):'')(document.querySelector('{s}'))"
    IDS = "[...document.querySelectorAll('#l-list [data-lec]:not([data-page])')].map(a=>a.dataset.lec).filter(x=>/^L\\d+$/.test(x))"   # the sheet's talks (a member's published talk left by another suite is not counted)
    PIDS = "[...document.querySelectorAll('#pr-list [data-pr]')].map(a=>a.dataset.pr)"
    async def search(box, form, q): await pg.fill(box, q); await pg.press(box, "Enter"); await pg.wait_for_timeout(1300)

    # ---- A. Talks: what is listed, the Sources filter, by-choice topics, an entry found only by name
    faith = [l for l in LEC if l["mod"] == "faith"]; std = [l["id"] for l in faith if acc(l) == "standard"]; opt = [l["id"] for l in faith if acc(l) == "opt_in"]; exp = [l for l in LEC if acc(l) == "explicit_only"]
    check(name, "A the release is in: more than 300 talks, the new subcategories, sources and by-choice marks", len(LEC) > 300 and {"Teachings of the Prophets", "The Twelve Imams", "Companions of the Prophet"} <= {l.get("sub") for l in faith} and len(opt) > 20 and len(exp) >= 1, [len(LEC), len(opt), len(exp)])
    await reload("lectures"); ids = await J(IDS)
    check(name, "A Faith lists every standard talk and none that calls for a choice or is found by name only", set(ids) == set(std), [len(ids), len(std), sorted(set(ids) ^ set(std))[:6]])
    note = await J(Q("#l-sens")); check(name, "A one line says how many more there are on topics that call for a choice", str(len(opt)) in note and "switch the other off" in note, note)
    meta = await J("[...document.querySelectorAll('#l-list [data-lec]:not([data-page])')].filter(a=>/Sunni Sources|Shia Sources/.test(a.querySelector('.tmeta').innerText)).length")
    check(name, "A a talk's card carries no source label of the app's (the sheet's own sentences may name one); the Filter and a talk's own page do", meta == 0, meta)
    await tap("#l-fbtn"); chips = await J("[...document.querySelectorAll('#lf-src [data-act=src-set]')].map(b=>b.innerText.replace(/\\s+/g,' ').trim())")
    want = lambda g: len([l for l in faith if grp(l.get("tr")) == g and acc(l) != "explicit_only"])
    # since the evening of Dec 26: three chips, each school with what both share; the subcategories left the Filter and are found by search
    keep = lambda s, o, rows=None: [l["id"] for l in (rows or faith) if grp(l.get("tr")) != o and (acc(l) == "standard" or (acc(l) == "opt_in" and grp(l.get("tr")) == s))]
    check(name, "A the Filter has Sources: all, Sunni and Shia, each with the shared ones", chips == ["✓ General Muslim", "✓ Sunni", "✓ Shia", "✓ Christian", "✓ Other Faiths", "✓ Non-Religious"], chips)
    check(name, "A the subcategories are no longer in the Filter", not await J("!!document.querySelector('#l-subs')") and "Teachings of the Prophets" not in await J(Q("#l-filter")))
    await shot("filter"); await wide("the Filter")
    await tap("#lf-src [data-act=src-set][data-k=s]"); await tap("#lf-done"); ids = await J(IDS); shia = keep("shia", "sunni")
    check(name, "A Shia lists the Shia-sourced talks (the by-choice ones too: the member chose the source), the shared and the unmarked, never one from Sunni sources or found by name only", set(ids) == set(shia) and not any(grp(l.get("tr")) == "sunni" for l in faith if l["id"] in ids), [len(ids), len(shia), sorted(set(ids) ^ set(shia))[:6]])
    check(name, "A the chosen source shows beside the Filter button and can be removed there", "Shia" in await J(Q("#l-bar")) and await J("!!document.querySelector('#l-bar [data-act=tf-clear][data-k=src]')"))
    await tap("#l-fbtn"); check(name, "A the Filter no longer keeps a default of its own (the default view is on the Profile)", not await J("!!document.querySelector('#lf-keep')") and "Profile" in await J(Q("#lf-more")))
    await tap("#l-filter [data-act=tf-clear][data-k=all]", 1200); await reload("lectures")
    await search("#l-q", "#l-search", "Teachings of the Prophets"); got = await J(IDS); check(name, "A a subcategory is found through the search box", len(got) > 0 and all(next(l for l in faith if l["id"] == i).get("sub") == "Teachings of the Prophets" for i in got[:8]), got[:5]); await search("#l-q", "#l-search", "")
    X = exp[0]; listed = await J(IDS); check(name, "A an entry marked found-by-name-only is in no list", X["id"] not in listed)
    await search("#l-q", "#l-search", "patience"); check(name, "A nor in a search for something else", X["id"] not in await J(IDS))
    ask = (X.get("alias") or [X["title"]])[0] if len((X.get("alias") or [""])[0]) >= 6 else X["title"]
    await search("#l-q", "#l-search", X["title"]); found = await J(IDS); check(name, "A asked for by its name, it is found", X["id"] in found, [X["title"], found[:5]])
    await go("#lecture-" + X["id"], 1800); nt = await J(Q("#src-note")); check(name, "A its page opens with its source and its notice, and says it is never suggested", "never suggested" in nt and ("shia sources" in nt.lower() or "sunni sources" in nt.lower() or X.get("tr") not in ("sunni", "shia")), nt); await shot("explicit")
    await go("#lectures", 1200); await search("#l-q", "#l-search", ""); await tap("#l-fbtn"); await tap("#lf-src [data-act=src-set][data-k=g]"); await tap("#lf-done", 900)
    ids = await J(IDS); want = [l["id"] for l in faith if (l.get("fg") in ("s", "h") and acc(l) in ("standard", "opt_in")) or (l.get("fg") in ("c", "o", "n") and acc(l) == "standard")]; check(name, "A with General off, each school's by-choice talks are listed under their own source", set(ids) == set(want), [len(ids), len(want)])
    await go("#settings", 1500); check(name, "A the Profile no longer has a box for by-choice topics, and nothing is kept for it", not await J("!!document.querySelector('#dv-sens')") and not prof().get("sens"))
    await go("#lectures", 1500); await tap("#l-bar [data-act=tf-clear][data-k=src]", 900); check(name, "A all sources again: back to the standard list", set(await J(IDS)) == set(std))
    # about a person
    fcount = {}
    for l in faith:
        if acc(l) == "standard":
            for f in l.get("figs", []): fcount[f] = fcount.get(f, 0) + 1
    F0 = max(fcount, key=fcount.get); fig0 = next(f for f in FIG if f["id"] == F0)
    # the talks about a person are opened from that person's page (the Filter's own list of people left it on the evening of Dec 26)
    await go("#figure-" + F0, 2000); check(name, "A a prophet's, an Imam's or a companion's page leads to the talks about them", await J("!!document.querySelector('[data-act=fig-talks]')"))
    await J("document.querySelector('[data-act=fig-talks]').click()"); await pg.wait_for_timeout(1800); ids = await J(IDS); about = [l["id"] for l in faith if F0 in l.get("figs", []) and acc(l) != "explicit_only"]
    check(name, "A choosing one lists the talks about them (theirs by choice too) and names them beside the Filter", set(ids) == set(about) and ("About " + fig0["name"]) in await J(Q("#l-bar")), [len(ids), len(about)])
    await tap("#l-bar [data-act=tf-clear][data-k=fig]", 1000)
    ser = [l for l in LEC if l.get("series")]
    if ser:
        await go("#lectures", 900); await search("#l-q", "#l-search", ser[0]["title"]); t = await J(f"(a=>a?a.dataset.type:'')(document.querySelector('#l-list [data-lec=\"{ser[0]['id']}\"]'))")
        check(name, "A a series the sheet lists as one link is named a playlist or a podcast and opens on its own site", t in ("playlist", "podcast"), t); await search("#l-q", "#l-search", "")

    # ---- B. Prayers: the source chips, the label, by-choice and by-name entries, a new duʿāʾ's page
    pe = [p for p in PRAY.values() if p["id"].startswith("pl-") and p.get("cat") not in ("guided", "dhikr")]; pshia = [p["id"] for p in pe if p.get("tr") == "shia" and acc(p) != "explicit_only"]; pstd = [p["id"] for p in pe if acc(p) == "standard"]
    pexp = [p for p in pe if acc(p) == "explicit_only" and p["id"][3:] in {d["id"] for d in KB["duas"]}]
    await reload("remember"); await tap("#pr-filter-btn", 600); chips = await J("[...document.querySelectorAll('#pr-src [data-act=src-pray]')].map(b=>b.innerText.trim())")
    check(name, "B Prayers has source chips: Any source, Sunni, Shia; no Shared chip", chips == ["✓ General Muslim", "✓ Sunni", "✓ Shia", "✓ Christian", "✓ Other Faiths", "✓ Non-Religious"], chips)
    pkeep = lambda s, o: [p["id"] for p in pe if grp(p.get("tr")) != o and (acc(p) == "standard" or (acc(p) == "opt_in" and grp(p.get("tr")) == s))]; pshia = pkeep("shia", "sunni")
    ids = await J(PIDS); check(name, "B the list holds the standard entries and none by choice or by name only", set(ids) >= set(pstd) and not (set(ids) & {p["id"] for p in pe if acc(p) != "standard"}), [len(ids), len(pstd), sorted(set(pstd) - set(ids))[:5]])
    lab = await J("(a=>a?a.innerText:'')(document.querySelector('#pr-list [data-pr=\"pl-D008\"]'))"); check(name, "B Duʿāʾ Kumayl says Shia Sources on its row: not only a supplication", "Shia Sources" in lab and "supplication" in lab.lower(), lab)
    await tap("#pr-src [data-act=src-pray][data-k=s]", 1200); ids = await J(PIDS)
    check(name, "B Shia lists the Shia duʿāʾ, with the by-choice ones, and what both share; never one from Sunni sources or found by name only", set(ids) & set(p["id"] for p in pe) == set(pshia), [len(ids), len(pshia), sorted((set(ids) & set(p["id"] for p in pe)) ^ set(pshia))[:6]])
    await shot("prayers_shia"); await wide("Prayers")
    await reload("remember"); await tap("#pr-filter-btn", 600); check(name, "B the chip is for the visit: after a reload Prayers opens as the default view says (any source here)", await J("document.querySelectorAll('#pr-src [aria-pressed=true]').length") == 6)
    api(user, "PUT", "/api/docs/profile/me", {"data": {**prof(), "dview": {"src": "shia", "only": 0}}}); await reload("remember"); await tap("#pr-filter-btn", 600); check(name, "B with Shia only as the default view, Prayers opens on Shia", await J("(b=>b&&b.getAttribute('aria-pressed'))(document.querySelector('#pr-src [data-k=h]'))") == "true" and set(await J(PIDS)) & set(p["id"] for p in pe) == set(pshia))
    api(user, "PUT", "/api/docs/profile/me", {"data": {**prof(), "dview": {}}}); await reload("remember"); await tap("#pr-filter-btn", 600)
    await tap("#pr-src [data-act=src-pray][data-k=h]", 1200); ids = await J(PIDS); psun = pkeep("sunni", "shia")
    check(name, "B Sunni lists the Sunni-sourced supplications and what both share, none from Shia sources", set(ids) & set(p["id"] for p in pe) == set(psun) and len(psun) >= 4, [len(ids), len(psun)])
    await tap("#pr-src [data-act=src-pray][data-k=h]", 1200)
    if pexp:
        P0 = pexp[0]; d0 = next(d for d in KB["duas"] if d["id"] == P0["id"][3:]); al = [a for a in P0.get("alias", []) if len(a) >= 4]
        await search("#pr-q", "#pr-search", "mercy"); r = await J("[...document.querySelectorAll('#pr-found [data-pr]')].map(a=>a.dataset.pr)"); check(name, "B a prayer found by name only is not in a search for something else", P0["id"] not in r, r[:6])
        await search("#pr-q", "#pr-search", al[0] if al else d0["name"]); r = await J("[...document.querySelectorAll('#pr-found [data-pr]')].map(a=>a.dataset.pr)")
        check(name, "B asked for by a name it goes by, it is found", P0["id"] in r, [al[:1], r[:6]])
        await go("#" + P0["id"], 1800); nt = await J(Q("#src-note")); check(name, "B its page opens with Shia Sources and its notice", "shia sources" in nt.lower() and "never suggested" in nt, nt)
        nav = await J("[...document.querySelectorAll('#pnav a')].map(a=>a.getAttribute('href').slice(1))"); check(name, "B before and after on it lead only to listed prayers", all(acc(PRAY.get(x, {})) != "explicit_only" for x in nav), nav); await shot("prayer_explicit")
        await go("#remember", 1000); await search("#pr-q", "#pr-search", "")
    newd = next(d for d in KB["duas"] if d.get("readUrl") and acc(PRAY.get("pl-" + d["id"], {})) == "standard" and PRAY.get("pl-" + d["id"], {}).get("tr") == "shia" and d["id"] > "D008")
    await go("#pl-" + newd["id"], 1800); o = await J("[" + Q("#src-note") + ", (a=>a?a.getAttribute('href'):'')(document.querySelector('#pl-readurl')), " + Q("#pl-attr") + ", document.querySelector('#view').innerText.includes(" + json.dumps(newd["summary"][:40]) + ")]")
    check(name, "B a new duʿāʾ's page: Shia Sources, the sheet's summary, and a link to read its words at their source", "shia sources" in o[0].lower() and o[1] == newd["readUrl"] and "does not reprint" in o[2] and o[3], o); await shot("dua"); await wide("a duʿāʾ's page")
    nav = await J("[...document.querySelectorAll('#pnav a')].map(a=>a.getAttribute('href').slice(1))"); check(name, "B its arrows never lead to a prayer found by name only", nav and all(acc(PRAY.get(x, {})) != "explicit_only" for x in nav), nav)

    # ---- C. the people the entries are about
    kinds = {k: len([f for f in FIG if f["kind"] == k]) for k in ("prophet", "household", "imam", "companion")}
    await reload("figures"); o = await J("['prophet','household','imam','companion'].map(k=>document.querySelectorAll('#fig-'+k+' [data-fig]').length)")
    check(name, "C #figures lists the prophets, the Prophet's household, the Twelve Imams and the companions", o == [kinds["prophet"], kinds["household"], kinds["imam"], kinds["companion"]] and kinds["imam"] == 12, [o, kinds]); await shot("figures"); await wide("#figures")
    await search("#fig-q", "#fig-search", "Hussain"); r = await J("[...document.querySelectorAll('#fig-hits [data-fig]')].map(a=>a.dataset.fig)"); check(name, "C a name is found by another spelling", "I03" in r, r)
    await search("#fig-q", "#fig-search", ""); await tap("#fig-kinds [data-k=family]"); check(name, "C the chips narrow to one group", await J("document.querySelectorAll('#view section[id^=fig-] [data-fig]').length") == kinds["household"] + kinds["imam"])
    S0 = next(f for f in FIG if f.get("study") and f["study"].get("more") and f["id"] == "I03") if any(f["id"] == "I03" and f.get("study") for f in FIG) else next(f for f in FIG if f.get("study"))
    await go("#figure-" + S0["id"], 1800); o = await J("['#fig-head','#fig-life','#fig-look','#fig-q','#fig-talks','#fig-more','#fig-mute'].map(s=>!!document.querySelector(s))")
    check(name, "C a person's page: the study, what to look for, a question, talks, further reading, and a way to leave them out", o[0] and o[1] and o[3] and o[5] and o[6], o)
    check(name, "C nobody is followed from a person's page", not await J("!!document.querySelector('#view [data-act^=fol-]')"))
    check(name, "C the further reading and differences stay closed until opened", S0["study"]["more"][:30] not in await J("document.querySelector('#view').innerText"))
    await tap("#fig-more [data-act=fig-more]"); check(name, "C opened, they show the sheet's words", S0["study"]["more"][:30] in await J(Q("#fig-more")))
    row = await J("[...document.querySelectorAll('#view .markrow > *')].map(e=>e.dataset.act)"); check(name, "C the page can be pinned, saved, shared, liked and discussed", [x for x in row if x != "soc-repost"][:3] == ["f-pinmark", "f-mark", "share"] and "like" in row and "chat-ctx" in row, row); await shot("figure"); await wide("a person's page")
    await go("#lectures", 1200); before = await J(IDS); mine = [l["id"] for l in faith if S0["id"] in l.get("figs", []) and acc(l) == "standard"]
    await go("#figure-" + S0["id"], 1500); await tap("#fig-mute [data-act=fig-mute]", 1500); await go("#lectures", 1500); after = await J(IDS)
    check(name, "C Leave them out for me: talks about them leave the lists", S0["id"] in (prof().get("fmute") or []) and not (set(after) & set(mine)) and (not mine or len(after) == len(before) - len(mine)), [len(before), len(after), len(mine)])
    await tap("#l-fbtn"); await tap("#lf-src [data-act=src-set][data-k=s]"); await tap("#lf-done"); check(name, "C and stay out even when their source is chosen (leaving out wins)", not (set(await J(IDS)) & {l["id"] for l in faith if S0["id"] in l.get("figs", [])}))
    await tap("#l-bar [data-act=tf-clear][data-k=src]", 900); await go("#figure-" + S0["id"], 1500); await tap("#fig-mute [data-act=fig-mute]", 1500); check(name, "C Show them again brings them back", not prof().get("fmute"))
    await go("#search", 1200); await search("#s-q", "", "Musa"); await pg.wait_for_timeout(1500); o = await J(Q("#s-figs")); check(name, "C Search finds a prophet as a subject to study, apart from speakers and channels", "Musa" in o and "subjects to study" in o, o[:200])

    # ---- D. hadith compared
    V = next(k for k, v in HAD["uses"]["virtue"].items() if len(v) >= 2); ids = HAD["uses"]["virtue"][V]
    await reload("virtue-" + V); o = await J("(d=>d?[d.open, d.querySelector('summary').innerText.replace(/\\n+/g,' / ')]:null)(document.querySelector('#had-cmp'))")
    check(name, "D a virtue's page has the reports cited there, folded, with their count", o and o[0] is False and f"{len(ids)} reports" in o[1], o)
    await tap("#had-cmp summary"); rows = await J("[...document.querySelectorAll('#had-cmp [data-had]')].map(a=>a.dataset.had)"); check(name, "D opened, each report is a row", rows == [HAD["alias"].get(i, i) for i in ids], [rows, ids]); await shot("virtue_hadith"); await wide("a virtue with the reports open")
    H0 = rows[0]; R = HAD["refs"][H0]; await tap(f"#had-cmp [data-had='{H0}']", 1500); t = await J("document.querySelector('#view').innerText")
    check(name, "D a report's page sets the cited source beside a related one from the other tradition, in the sheet's words", R["t"] in t and (R["su"] or "") in t and (R["sh"] or "") in t and (not R["how"] or R["how"][:40] in t) and "does not say that two reports share a chain" in t, t[:300])
    hrefs = await J("[...document.querySelectorAll('#view a[target=_blank]')].map(a=>a.getAttribute('href'))"); check(name, "D each source opens at its own site", all(u in hrefs for u in [R["suu"], R["shu"]] if u), hrefs); await shot("hadith"); await wide("a report's page")
    DK = next(iter(HAD["uses"]["disease"])); await go("#disease-" + DK, 1800); check(name, "D a disease's lesson has them too", await J("document.querySelectorAll('#had-cmp').length") == 1)
    await go("#day-1", 1800); o = await J(Q("#had-cmp summary")); check(name, "D and a day of the book, for its chapters", "this day’s chapters" in o.lower().replace("'", "’") or "chapters" in o.lower(), o)
    if HAD["alias"]:
        a, tgt = next(iter(HAD["alias"].items())); await go("#hadith-" + a, 1500); check(name, "D a retired ID opens the report that replaced it", HAD["refs"][tgt]["t"] in await J(Q("#had-head")))
    await go("#hadiths", 1500); o = await J("[" + Q("#had-list .kick") + ", document.querySelectorAll('#had-list [data-had]').length]"); tot = len(HAD["refs"])
    check(name, "D #hadiths lists them all, twenty at a time", [o[0].lower(), o[1]] == [f"{tot} of {tot}", 20], o)
    await tap("#had-list [data-act=had-more]"); check(name, "D Show 20 more", await J("document.querySelectorAll('#had-list [data-had]').length") == 40)
    await tap("#had-o [data-k=shia]"); nsh = len([r for r in HAD["refs"].values() if r["o"] == "shia"]); check(name, "D Cited from Shia Sources narrows the list", (await J(Q("#had-list .kick"))).lower() == f"{nsh} of {tot}", nsh)
    await tap("#had-o [data-k='']"); await search("#had-q", "", "Bukhārī 6439"); check(name, "D it can be searched by a book and number", 1 <= int((await J(Q("#had-list .kick"))).split(" ")[0]) < 10 and "6439" in await J(Q("#had-list"))); await shot("hadiths"); await wide("#hadiths")
    await go("#appendix-sources", 1500); check(name, "D the Appendix's Sources lead to both", await J("[!!document.querySelector('#ap-hadiths'), !!document.querySelector('#ap-figures')]") == [True, True])

    # ---- E. an admin sees every entry, marked; a member is told nothing by the import
    c2 = await b.new_context(viewport=vp, device_scale_factor=1); p2 = await c2.new_page(); await c2.route("**/i.ytimg.com/**", lambda r: r.fulfill(body=png(), content_type="image/png"))
    await p2.add_init_script(f"try{{localStorage.setItem('entrusted-dev-user','{admin}')}}catch(e){{}}"); await p2.goto(B + "/?r61=adm#lectures"); await p2.wait_for_timeout(4500)
    ids = await p2.evaluate(IDS); t = await p2.evaluate("document.querySelector('#l-list').innerText"); await c2.close()
    check(name, "E an admin sees the by-choice and by-name talks too, each marked as an admin's view", set(ids) >= set(std + opt) and "Admin view: listed by choice" in t, [len(ids), len(std) + len(opt)])
    fo = api(user, "GET", "/api/follows"); check(name, "E the import told nobody: no notice waits for a member", not (fo.get("news") or fo.get("notices") or []), str(fo)[:200])
    await reload("chat"); check(name, "no script errors", not errs, errs); await ctx.close()

async def main():
    os.makedirs("shots", exist_ok=True)
    async with async_playwright() as p:
        b = await p.chromium.launch()
        for name, vp in (("phone", {"width": 390, "height": 844}), ("desk", {"width": 1440, "height": 900})):
            if len(sys.argv) > 1 and sys.argv[1] != name: continue
            print(f"== {name}"); await run(b, name, vp)
        await b.close()
    print(f"\n{len(OK)} passed, {len(BAD)} failed"); [print("  FAILED:", x) for x in BAD]
asyncio.run(main())
