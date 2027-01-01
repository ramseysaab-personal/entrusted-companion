/* ---- Clearing a search, everywhere (Dec 30 2026, night) ----
   "The searches through the app don't allow you to clear the search. Once you search and navigate the subtabs or whatever, it sticks.
   There needs to be a clear search link that comes up. It's not intuitive that you have to clear the box, and then click search button
   again… Check them all and include a slick way to clear the search results."
   Every search box gets a small X inside it while it holds anything, and, while a search is in force, one line under its bar that names
   the search and clears it. Both empty the box and run the box's own search again, so each page clears the way it always could. */
function sclrPaint() {
  document.querySelectorAll("#view form input[type=search]").forEach(i => {
    const f = i.form; if (!f) return;
    let b = f.querySelector(":scope > .sclr");
    if (!b) { b = document.createElement("button"); b.type = "button"; b.className = "sclr"; b.dataset.act = "sclear"; b.setAttribute("aria-label", "Clear the search"); b.innerHTML = svg("x", 15, 2.2); f.appendChild(b); f.classList.add("hasclr"); }
    b.hidden = !i.value;
    b.style.right = Math.max(6, f.clientWidth - (i.offsetLeft + i.offsetWidth) + 6) + "px"; b.style.top = (i.offsetTop + i.offsetHeight / 2) + "px";
    /* the line: only for a search that is in force (the value the page drew the box with) */
    const q = (i.getAttribute("value") || "").trim(), host = f.closest(".ubar") || f, nx = host.nextElementSibling;
    if (nx && nx.classList && nx.classList.contains("sclrline")) nx.remove();
    if (q && f.id !== "cfind-form") host.insertAdjacentHTML("afterend", `<p class="sclrline" data-for="${esc(i.id || "")}"><span class="sp">Showing what matches “${esc(q.length > 40 ? q.slice(0, 40) + "…" : q)}”</span><button type="button" class="mini" data-act="sclear-line">${svg("x", 12, 2.2)} Clear search</button></p>`);
  });
}
function sclrRun(f) {
  const i = f && f.querySelector("input[type=search]"); if (!i) return;
  const act = document.activeElement; if (act && act !== i && act.type === "search") act.blur(); /* another box holding the same search must not be put back as it was */
  i.value = ""; i.dispatchEvent(new Event("input", { bubbles: true }));
  /* a few older boxes search from their button or the Enter key, not from a submit */
  if (f.id === "cfind-form") { CF.q = ""; CF.n = 20; render(); return; }
  if (f.getAttribute("onsubmit")) { const go = f.querySelector("button[data-act]:not(.sclr)"); if (go) { go.click(); return; } }
  if (typeof f.requestSubmit === "function") f.requestSubmit(); else f.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
}
document.addEventListener("click", ev => {
  const b = ev.target.closest && ev.target.closest("[data-act=sclear],[data-act=sclear-line]"); if (!b) return; ev.preventDefault(); ev.stopPropagation();
  if (b.dataset.act === "sclear") return sclrRun(b.closest("form"));
  const line = b.closest(".sclrline"), host = line && line.previousElementSibling; sclrRun(host && (host.matches("form") ? host : host.querySelector("form")));
});
document.addEventListener("input", ev => { const i = ev.target; if (!i || i.type !== "search" || !i.form) return; const b = i.form.querySelector(":scope > .sclr"); if (b) b.hidden = !i.value; });
if (typeof wire === "function") { var _wireClr = wire; wire = function (r) { const out = _wireClr.apply(this, arguments); try { sclrPaint(); } catch (e) {} return out; }; }
window.addEventListener("resize", () => { try { sclrPaint(); } catch (e) {} });

/* ================= Home, with sub-tabs (Dec 30 2026, night) =================
   Ramsey: "Let's update the home page so that it [has] the sub-tabs just like the rest of the pages. This will not have the sub-modules
   on the top. It will look exactly as it is on the top… I like the AI Logo star in the chat box entry… Let's make this area tighter too…
   Remove the chips now under the 'What's on your mind and heart today?', Expand the text inside the box… Highlight one thing from the
   Entrusted Coach as a listing entry as a recommendation > Add a Pick up where you left off small thumbnail listing entry > Highlight
   one Special Occasion active or upcoming. Drill into > Then add the search box with the plus +, text box search, and search button.
   Then the sub-tabs… 1. Today - Plan your day… 2. Chats… 3. Intended - Practices, Prayers, Activities… Continue - Continue Learning…
   Directly under the search box, the subtab divider line, the subtitle of the subtab, filter chips/sorts, and then listing. Make sure
   the listing are in their own white rounded boxes with all the actions related."
   The order on the page is his: the greeting and the days in a row, the entry box, three highlights (the coach, pick up, an occasion),
   the bar, the sub-tabs, the sub-tab's line, chips, the listings. Nothing here counts or scores: Intended lists what a hand was raised
   for, never what was kept, and Continue is a way back in, never a list of what is unfinished. */
var HOME_SUB = [["chat", "Today"], ["home-chats", "Chats"], ["home-intended", "Intended"], ["home-continue", "Continue"]];
var HOME_SUBT = {
  today: ["Today · plan your day", "Your coach, the practices you planned for today, your tasks and your faithful actions."],
  chats: ["Chats · your reflections and chats", "Everything you wrote, asked and reflected on with your Companion."],
  intended: ["Intended · practices, prayers, activities", "What you raised your hand for. An intention is yours to hold and to let go: nothing counts what was kept."],
  cont: ["Continue · continue learning", "The last ten things you opened to learn, chat or reflect. A way back in, never a list of what is unfinished."]
};
var HOME_PH = { today: "Search all of Home", chats: "Search my reflections and chats", intended: "Search what I intend", cont: "Search what I opened" };
var HM = { qs: {}, f: {}, n: 30, polls: 0, sig: "", sf: "", sold: 0, sn: 30 };
var isHomeRoute = r => /^(chat|home-(chats|intended|continue))$/.test(r || "");
var hmTab = r => (r === "home-chats" ? "chats" : r === "home-intended" ? "intended" : r === "home-continue" ? "cont" : "today");
var hmQ = t => (t === "chats" ? HL.q : HM.qs[t]) || "";
var hmHas = (q, t) => { const ws = fold(q || "").split(/\s+/).filter(Boolean), h = fold(t || ""); return ws.every(w => h.includes(w)); };
var hmAgo = t => { const d = Math.floor((stDate(today()) - stDate(stYmd(t))) / 864e5); return d <= 0 ? "today" : d === 1 ? "yesterday" : d + " days ago"; };
/* what the lists rest on comes from several files: draw again when one of them has arrived */
function hmSig() { return [typeof CAL !== "undefined" && !!CAL, typeof LEC !== "undefined" && !!LEC, typeof EVS !== "undefined" && !!EVS.list, typeof PRX !== "undefined" && !!PRX.pub, typeof SV !== "undefined" && !!SV.d, typeof SVM !== "undefined" && !!SVM.list, typeof GRP !== "undefined" && !!GRP.list, typeof DIS !== "undefined" && !!DIS].map(x => (x ? 1 : 0)).join(""); }
function hmWatch() {
  HM.sig = hmSig(); if (HM.timer || HM.polls > 14) return;
  HM.timer = setTimeout(() => { HM.timer = 0; HM.polls++; if (!isHomeRoute(route())) return; if (hmSig() !== HM.sig) render(); else hmWatch(); }, 500);
}
window.addEventListener("hashchange", () => { HM.polls = 0; });

/* ---------- the three highlights, above the bar ---------- */
function hmRow(id, href, attrs, tile, kick, title, sub) {
  return `<a class="hmrow" id="${id}" href="${esc(href)}"${attrs || ""}><span class="hmtile" aria-hidden="true">${tile}</span><span class="sp" style="min-width:0"><span class="hmk">${kick}</span><span class="hmt">${esc(title)}</span>${sub ? `<span class="hmsub">${esc(sub)}</span>` : ""}</span>${svg("chev", 18)}</a>`;
}
function hmOccRow() {
  if (typeof CAL === "undefined" || typeof calLoad !== "function" || typeof occList !== "function") return ""; if (!CAL) { calLoad(); return ""; }
  const t = isoDay(); if (!calCovered(t)) return "";
  /* the member's own sources decide what is listed. Home is a front screen and leads with neither school: an occasion kept by Sunni or by Shia sources alone is put forward here only for a member who narrowed their sources to that school, or when an Entrusted admin put it in the spotlight */
  const mine = typeof dvSrc === "function" ? dvSrc() : "", f = { src: mine }, ok = e => { const c = typeof srcCode === "function" ? srcCode(typeof srcOf === "function" ? srcOf(e) : e.tr) : "g"; return (c !== "s" && c !== "h") || (typeof srcNarrow === "function" && srcNarrow(c, mine)); };
  const dated = occList(f).filter(o => o.x && !occRecurs(o.e) && o.x[3] >= t), spot = typeof EVS !== "undefined" && EVS && EVS.spot ? occGet(EVS.spot) : null;
  const so = spot && occShown(spot, f) ? dated.find(o => o.e.id === spot.id) : null, now = dated.find(o => o.x[2] <= t && ok(o.e)), up = dated.find(o => o.x[2] > t && ok(o.e)), o = so || now || up; if (!o) return "";
  const on = o.x[2] <= t, days = Math.round((Date.parse(o.x[2]) - Date.parse(t)) / 864e5);
  const when = on ? (o.x[2] === o.x[3] ? "today" : "now") : days === 1 ? "tomorrow" : "in " + days + " days";
  const d = isoDate(o.x[2]);
  return hmRow("hm-occ", "#occasion-" + o.e.id, ` data-occ="${esc(o.e.id)}"`, `<span class="hmdate"><b>${d.getDate()}</b><span>${d.toLocaleDateString(undefined, { month: "short" })}</span></span>`, "Special occasion · " + esc(when), o.e.t, [on && o.x[2] !== o.x[3] ? "Through " + calFmt(o.x[3], { weekday: "short", month: "short", day: "numeric" }) : calFmt(o.x[2], { weekday: "short", month: "short", day: "numeric" }), o.x[5]].filter(Boolean).join(" · "));
}
function hmHighlights() {
  if (!S.loaded || (typeof welcomeNeeded === "function" && welcomeNeeded())) return "";
  if (typeof DIS !== "undefined" && !DIS && typeof disLoad === "function") disLoad();
  if (typeof LEC !== "undefined" && !LEC && typeof lecLoad === "function") lecLoad();
  const r = entrustedRecs(), rows = [];
  rows.push(hmRow("hm-coach", r.care ? "#terms" : "#coach", "", svg("heart", 20), "Entrusted Coach · for today", r.idea, ""));
  const p = r.care ? null : pickUp()[0];
  if (p) { const m = /^lecture-(.+)$/.exec(p.r || ""), l = m && typeof lecById === "function" ? lecById(m[1]) : null, pic = l && typeof tfPic === "function" ? tfPic(l) : "";
    rows.push(hmRow("hm-pickup", p.href, p.attrs || "", pic ? `<img src="${esc(pic)}" alt="" loading="lazy">` : svg(p.icon, 20), "Pick up where you left off", p.title, p.kind + " · you were last here " + hmAgo(p.at))); }
  const o = hmOccRow(); if (o) rows.push(o);
  return `<div class="fcol" id="home-high" style="gap:8px">${rows.join("")}</div>`;
}

/* ---------- the plus: everything a member can add ---------- */
function hmPlusSheet() {
  const row = (attrs, ic, l, sub, tag) => `<${tag || "a"} class="chrow hmadd" ${attrs} style="text-decoration:none;text-align:left;background:none;border:0;width:100%;cursor:pointer;font:inherit;color:inherit"><span class="ldi" style="flex:none">${svg(ic, 18)}</span><span class="sp"><span class="cht" style="white-space:normal">${l}</span><span class="chm" style="white-space:normal">${sub}</span></span>${svg("chev", 18)}</${tag || "a"}>`;
  sheet("home-plus", `<div class="row" style="align-items:center"><h2 class="serif sp" style="font-size:22px;font-weight:500">Add</h2>${closeX("home-plus")}</div>
    ${row('href="#write" id="hp-chat"', "chat", "Add a chat, journal, question about anything", "A reflection, question, thought, or life situation you need help with")}
    ${row('data-act="tasks-new" id="hp-task"', "check", "Add new task or to do", "Plan your to-do list", "button")}
    ${row('data-act="f-step" data-k="gratitude" id="hp-grat"', "heart", "Add a gratitude reflection", "Write about the things you’re grateful for", "button")}
    ${row('data-act="f-step" data-k="aware" id="hp-aware"', "leaf", "Add a self-awareness reflection", "Notice what is true in you right now, without judging it", "button")}
    ${row('href="#lecture-add" id="hp-talk"', "lecture", "Add a talk", "A video, a podcast, a Substack post, a link or a file")}
    ${row('href="#prayer-add" id="hp-prayer"', "bulb", "Add a prayer", "A recitation, a supplication, a remembrance")}
    ${row('href="#practice-add" id="hp-practice"', "leaf", "Add a practice", "Something you keep, with your center or alone")}
    ${row('href="#event-add" id="hp-event"', "days", "Add an event", "A class, a gathering, a program")}
    ${row('href="#serve-add" id="hp-serve"', "hand", "Add a way to serve", "A standing way to give time or skill, a program or a campaign")}`);
}
document.addEventListener("click", ev => {
  const t = ev.target.closest && ev.target.closest("[data-act=home-add],#home-plus .hmadd,[data-act=hm-f],[data-act=hm-more],[data-act=hm-sf],[data-act=hm-ssort],[data-act=hm-smore]"); if (!t) return;
  if (t.dataset.act === "hm-sf") { ev.preventDefault(); HM.sf = t.dataset.k || ""; HM.sn = 30; render(); return; }
  if (t.dataset.act === "hm-ssort") { ev.preventDefault(); HM.sold = HM.sold ? 0 : 1; render(); return; }
  if (t.dataset.act === "hm-smore") { ev.preventDefault(); HM.sn += 30; render(); return; }
  if (t.dataset.act === "home-add") { ev.preventDefault(); hmPlusSheet(); return; }
  if (t.dataset.act === "hm-f") { ev.preventDefault(); HM.f[t.dataset.t] = t.dataset.k || ""; HM.n = 30; render(); return; }
  if (t.dataset.act === "hm-more") { ev.preventDefault(); HM.n += 30; render(); return; }
  setTimeout(() => { const s = document.getElementById("home-plus"); if (s) s.remove(); }, 0); /* a row of the sheet: its own action runs, and the sheet goes */
}, true);
document.addEventListener("submit", ev => {
  const f = ev.target; if (!f || f.id !== "home-search") return; ev.preventDefault();
  const t = hmTab(route()), v = ((document.getElementById("home-q") || {}).value || "").trim(); if (t === "chats") HL.q = v; else HM.qs[t] = v; HM.n = 30; HL.n = 30; if (t === "today") { HM.sf = ""; HM.sn = 30; } render();
});

/* ---------- pieces of the tabs ---------- */
var hmSec = (id, title, n, body, key) => `<section class="fbsec hmsec" id="${id}"${key ? ` data-hs="${key}"` : ""}><p class="kick">${title}${n ? " · " + n : ""}</p>${body}</section>`;
var hmHint = t => `<p class="muted small" style="margin:0 2px">${t}</p>`;
function hmChips(tab, list) {
  const cur = HM.f[tab] || "";
  return `<div class="chips" id="home-f" role="radiogroup" aria-label="What to show">${list.map(([k, l, n]) => `<button class="chip${cur === k ? " gold" : " out"}" role="radio" aria-checked="${cur === k}" data-act="hm-f" data-t="${tab}" data-k="${k}">${esc(l)}${n ? ` <span style="opacity:.7">${n}</span>` : ""}</button>`).join("")}</div>`;
}
/* the coaching card, with a practice beside its talk ("Recommend Talks, practices, etc") and its way on to My Coach */
var _homeRecsHm = homeRecs;
homeRecs = function () {
  let h = _homeRecsHm(); if (!h) return h;
  /* on Home the way back in is one of the three highlights above the bar: the card does not say it twice (My Coach keeps it) */
  if (isHomeRoute(route())) h = h.replace(/<div class="fcol" id="rec-pickup"[\s\S]*?<\/div>\s*(?=<p class="rk2")/, "");
  h = h.replace(/<a class="vref small sp" href="#coach">[^<]*<\/a>/, `<a class="vref small sp" id="home-recs-more" href="#coach">Open My Coach</a>`);
  const p = hmPracticePick();
  if (p && !/data-folded/.test(h.slice(0, 200))) h = h.replace(/<div class="row" style="align-items:center;margin-top:2px"><a class="vref small sp" id="home-recs-more"/, recRow({ k: "practice", icon: "leaf", title: "A practice to keep: " + p.name, sub: clip(p.aim || p.desc || p.what || "", 110) || "Practices", href: "#practice-" + p.id }) + `<div class="row" style="align-items:center;margin-top:2px"><a class="vref small sp" id="home-recs-more"`);
  return h;
};
/* one practice to put forward: what is due today under the calendar and not yet intended, otherwise the first everyday one not yet intended */
function hmPracticePick() {
  if (typeof prxAll !== "function") return null; const it = prxIntent(), hid = (S.profile && S.profile.prxhide) || {};
  let all; try { all = prxAll().filter(p => !it[p.id] && !hid[p.id] && !p.mine && !p.fast && (typeof prxShown !== "function" || prxShown(p, { src: typeof PRX !== "undefined" ? PRX.src : "" }))); } catch (e) { return null; }
  /* Home is a front screen: it leads with neither school. A Sunni-sourced or Shia-sourced practice is offered here only to a member who narrowed their own sources to that school */
  const mine = typeof dvSrc === "function" ? dvSrc() : "", ok = p => { const c = typeof srcCode === "function" ? srcCode(typeof srcOf === "function" ? srcOf(p) : p.tr) : "g"; return (c !== "s" && c !== "h") || (typeof srcNarrow === "function" && srcNarrow(c, mine)); };
  return all.find(p => p.rule && ok(p) && prxDue(p)) || all.find(p => p.std) || null;
}
function hmPrxToday() {
  if (typeof prxAll !== "function") return []; if (typeof PRX !== "undefined" && !PRX.pub && typeof prxLoad === "function" && window.APP_PLATFORM) prxLoad();
  const it = prxIntent(); let out = []; try { out = prxAll().filter(p => it[p.id] && prxDue(p)); } catch (e) {} return out;
}
function hmTodaySecs(f) {
  const ints = due(), prx = hmPrxToday(), coach = homeRecs(), tasks = homeTasks(), acts = homeActions(ints);
  const show = k => !f || f === k;
  return { prx, ints, html: `${show("coach") && coach ? `<div class="hmsec" data-hs="coach">${coach}</div>` : ""}
  ${show("prx") ? hmSec("home-prx", "Practices planned for today", prx.length, prx.length ? `<div class="dvfeed list" id="home-prxlist">${prx.map(p => prxRow(p)).join("")}</div>` : hmHint(`A practice you raised your hand for shows here on the days it is kept. <a class="vref" href="#practices">Look through the practices</a>.`), "prx") : ""}
  ${show("tasks") ? `<div class="hmsec" id="home-tasks" data-hs="tasks">${tasks || `<section class="card fcol" id="home-notasks" style="gap:6px"><div class="row" style="align-items:center"><p class="kick sp">My tasks</p><button class="mini" data-act="tasks-new">${svg("plus", 13)} New task</button></div><p class="muted small">Nothing to do is written down yet. Add a task with the plus above.</p></section>`}</div>` : ""}
  ${show("acts") ? `<div class="hmsec" data-hs="acts">${acts || `<section class="card fcol" id="home-noacts" style="gap:6px"><div class="row" style="align-items:center"><p class="kick sp">Today’s faithful actions</p><a class="ladd" href="#practices-actions">All my actions</a></div><p class="muted small">A faithful action is what you choose at the end of a reflection. None is waiting today.</p></section>`}</div>` : ""}` };
}
function hmToday(q) {
  if (q) return hmSearchAll(q);
  const f = HM.f.today || "", t = hmTodaySecs(f);
  return `${hmChips("today", [["", "All"], ["coach", "Coach"], ["prx", "Practices", t.prx.length], ["tasks", "Tasks"], ["acts", "Actions", t.ints.length]])}
  ${t.html}`;
}
/* ---- Home's search (Dec 31 2026): "I want that to also search the rest of the sub-tabs as well… search all the sub-tabs and return the
   results in the Today's subtab screen with the filter chips from all the subtabs (Today, Chats, Intended, Continued) at the top… You
   can include the sort (newest to oldest) in the search results as well." One box, four places looked through, the results on Today's
   screen under a chip for each place. The other three sub-tabs keep their own search of what they list. ---- */
function hmTodayFound(q) {
  const d = document.createElement("div"); d.innerHTML = hmTodaySecs("").html; let n = 0;
  d.querySelectorAll(".hmsec[data-hs]").forEach(sec => {
    const k = sec.dataset.hs, rows = k === "coach" ? [sec] : k === "prx" ? [...sec.querySelectorAll("[data-prxw]")] : [...sec.querySelectorAll(".swp")]; let m = 0;
    rows.forEach(el => { const ok = hmHas(q, el.textContent); if (ok) m++; else if (el !== sec) el.remove(); });
    if (!m) sec.remove(); else n += k === "coach" ? 1 : m;
  });
  return { n, html: d.innerHTML };
}
function hmSearchAll(q) {
  if (typeof LEC !== "undefined" && !LEC && typeof lecLoad === "function") lecLoad();
  const f = HM.sf || "", old = !!HM.sold, by = (a, b) => (old ? a - b : b - a);
  const td = hmTodayFound(q);
  const ents = S.entries.filter(e => !e.archived && !e.hidden && hmHas(q, hlText(e))).sort((a, b) => by(a.created, b.created));
  const it = hmIntData(q), nI = it.prx.length + it.pry.length + it.tks.length + it.evs.length + it.svs.length + it.grs.length;
  const items = (() => { try { return prayItems(); } catch (e) { return []; } })();
  const cont = hmRecent().filter(x => !x.e).map(x => ({ x, h: hmContCard(x, items) })).filter(y => y.h && hmHas(q, y.h.replace(/<[^>]+>/g, " "))).sort((a, b) => by(a.x.at, b.x.at));
  const total = td.n + ents.length + nI + cont.length, show = k => !f || f === k, sec = (id, t, n, body) => `<section class="fbsec hmsec hmfound" id="${id}"><p class="kick">${t} · ${n}</p>${body}</section>`;
  const chips = [["", "All", total], ["today", "Today", td.n], ["chats", "Chats", ents.length], ["intended", "Intended", nI], ["cont", "Continue", cont.length]];
  return `<div class="row" id="home-stools" style="gap:8px;align-items:center"><div class="chips sp" id="home-sf" role="radiogroup" aria-label="Where it was found" style="min-width:0">${chips.map(([k, l, n]) => `<button class="chip${f === k ? " gold" : " out"}" role="radio" aria-checked="${f === k}" data-act="hm-sf" data-k="${k}">${l} <span style="opacity:.7">${n}</span></button>`).join("")}</div><button class="chip out" id="home-ssort" data-act="hm-ssort" aria-label="Order: ${old ? "oldest first" : "newest first"}. Tap to change" style="flex:none">${svg(old ? "up" : "down", 13, 2.2)} ${old ? "Oldest" : "Newest"}</button></div>
  ${!total ? `<p class="empty" id="home-snone">Nothing on Home matches “${esc(q)}”: not on today’s page, in your chats, in what you intend or in what you opened lately.</p>` : ""}
  ${show("today") && td.n ? sec("hs-today", "Today", td.n, td.html) : ""}
  ${show("chats") && ents.length ? sec("hs-chats", "Chats", ents.length, `<div class="fdfeed list hmlist" id="hs-chatlist">${ents.slice(0, HM.sn).map(e => flEntryCard(e, "home")).join("")}</div>${ents.length > HM.sn ? `<button class="btn sec" id="hs-more" data-act="hm-smore">Show more</button>` : ""}`) : ""}
  ${show("intended") && nI ? sec("hs-intended", "Intended", nI, hmIntSecs(it, "", q, true)) : ""}
  ${show("cont") && cont.length ? sec("hs-cont", "Continue", cont.length, `<div class="fdfeed list hmlist" id="hs-contlist">${cont.slice(0, 30).map(y => y.h).join("")}</div>`) : ""}
  ${total && f && !chips.find(c => c[0] === f)[2] ? `<p class="empty" id="home-snone">Nothing under this chip matches. The others may.</p>` : ""}`;
}
function hmChats(q) {
  const all = S.entries.filter(e => !e.archived && !e.hidden), h = fold(HL.q || "").trim(), f = HL.f;
  const is = (e, k) => (k === "reflected" ? !!e.reflected : k === "saved" ? !!e.saved : hlKind(e) === k), keep = e => (!f || is(e, f)) && (!h || fold(hlText(e)).includes(h));
  const pool = all.filter(keep).sort((a, b) => (h || f || HL.old ? 0 : (!!b.pinned - !!a.pinned)) || (HL.old ? a.created - b.created : b.created - a.created)), shown = pool.slice(0, HL.n);
  return `<div class="row" id="hl-tools" style="gap:8px;align-items:center"><div class="chips sp" id="hl-f" role="radiogroup" aria-label="Kind of entry" style="min-width:0">${HL_F.filter(([k]) => !k || all.some(e => is(e, k))).map(([k, l]) => `<button class="chip${f === k ? " gold" : " out"}" role="radio" aria-checked="${f === k}" data-act="hl-f" data-k="${k}">${l}</button>`).join("")}</div><button class="chip out" id="hl-sort" data-act="hl-sort" aria-label="Order: ${HL.old ? "oldest first" : "newest first"}. Tap to change" style="flex:none">${svg(HL.old ? "up" : "down", 13, 2.2)} ${HL.old ? "Oldest" : "Newest"}</button></div>
  ${h || f ? `<p class="muted small" id="hl-found" style="margin:0">${pool.length} ${pool.length === 1 ? "entry" : "entries"}${f ? " · " + esc((HL_F.find(x => x[0] === f) || [])[1] || "") : ""}${f ? ` <button class="mini" data-act="hl-clear">Show all</button>` : ""}</p>` : ""}
  ${shown.length ? `<div class="fdfeed list hmlist" id="home-list">${shown.map(e => flEntryCard(e, "home")).join("")}</div>` : h || f ? `<p class="empty" id="hl-none">Nothing matches that.</p>` : `<p class="empty" id="hl-empty">Your journal is empty. Write about today: what happened, what you’re grateful for, or what’s weighing on you. When you save, your Companion will read it and ask whether you’d like to reflect together.</p>`}
  ${pool.length > shown.length ? `<button class="btn sec" id="hl-more" data-act="hl-more">Show more</button>` : ""}`;
}

function hmIntData(q) {
  const P = window.APP_PLATFORM;
  if (typeof PRX !== "undefined" && !PRX.pub && typeof prxLoad === "function" && P) prxLoad();
  if (typeof EVS !== "undefined" && !EVS.list && typeof evLoad === "function") evLoad();
  if (typeof SV !== "undefined" && !SV.d && typeof svcLoad === "function") svcLoad(); if (typeof SVM !== "undefined" && !SVM.list && typeof svmLoad === "function") svmLoad();
  const has = t => !q || hmHas(q, t), safe = fn => { try { return fn(); } catch (e) { return []; } };
  const pit = prxIntent(), prx = safe(() => prxAll().filter(p => pit[p.id] && has([p.name, p.desc, p.aim, p.what, prxCat(p.cat)].join(" "))));
  const items = safe(() => prayItems()), byKey = k => items.find(y => y.key === k || prRefOf(y) === k), pry = Object.keys(prIntent()).map(byKey).filter(Boolean).filter(it => has(it.text || it.title));
  const tks = safe(() => Object.entries(tfIntents()).sort((a, b) => (b[1].at || 0) - (a[1].at || 0)).map(([id]) => lecById(id)).filter(l => l && has(lecText(l))));
  const evs = safe(() => (EVS.list || []).filter(e => (e.my === "going" || e.my === "maybe") && evUpcoming(e) && has([e.name, e.desc, e.cname, e.where].join(" "))).sort((a, b) => +new Date(a.at) - +new Date(b.at)));
  const svs = safe(() => Object.entries((S.profile && S.profile.serving) || {}).filter(([, v]) => v && v.s === "yes").sort((a, b) => (b[1].at || 0) - (a[1].at || 0)).map(([id]) => svcGet(id)).filter(s => s && has([s.name, s.first, s.center, s.cause].join(" "))));
  const grs = safe(() => (P ? grpAll() : []).filter(g => grpMy(g.id).hand && has([g.name, g.program, g.desc, g.center_name].join(" "))));
  return { prx, pry, tks, evs, svs, grs };
}
/* found: only the sections that hold something, with no hint lines (the search's own results) */
function hmIntSecs(d, f, q, found) {
  const { prx, pry, tks, evs, svs, grs } = d, show = k => !f || f === k, pre = found ? "hs" : "hi";
  return `${show("prx") && (prx.length || !found) ? hmSec(pre + "-practices", "Practices I intend", prx.length, prx.length ? `<div class="dvfeed list" id="${pre}-prxlist">${prx.map(p => prxRow(p)).join("")}</div>` : hmHint(q ? "No practice I intend matches that." : `Raise your hand on a practice and it is kept here. <a class="vref" href="#practices">Look through the practices</a>.`)) : ""}
  ${show("pry") && (pry.length || !found) ? hmSec(pre + "-prayers", "Prayers I intend", pry.length, pry.length ? `<div class="dvfeed list" id="${pre}-prylist">${pry.map(it => dvPrayCard(it, { list: 1 })).join("")}</div>` : hmHint(q ? "No prayer I intend matches that." : `Raise your hand on a prayer, a surah or a word of remembrance. <a class="vref" href="#remember">Look through the prayers</a>.`)) : ""}
  ${show("tks") && (tks.length || f === "tks") ? hmSec(pre + "-talks", "Talks I raised my hand for", tks.length, tks.length ? `<div class="fcol" id="${pre}-tklist" style="gap:8px">${tks.slice(0, 40).map(l => lecRow(l)).join("")}</div>` : hmHint(`Raise your hand on a talk you mean to hear. <a class="vref" href="#lectures">Look through the talks</a>.`)) : ""}
  ${show("evs") && (evs.length || !found) ? hmSec(pre + "-events", "Events I am going to, or maybe", evs.length, evs.length ? evListHtml(evs, pre + "-evlist") : hmHint(q ? "No event of mine matches that." : `Tap Going or Maybe on an event and it is kept here. <a class="vref" href="#events">Look through the events</a>.`)) : ""}
  ${show("svs") && (svs.length + grs.length || !found) ? hmSec(pre + "-serving", "Ways to serve I raised my hand for", svs.length + grs.length, svs.length + grs.length ? `<div class="fcol svfeed" id="${pre}-svlist" style="gap:10px">${svs.map(svcCard).join("")}${grs.map(g => grpCard(g)).join("")}</div>` : hmHint(q ? "No way to serve of mine matches that." : `Raise your hand on a way to serve or a group. <a class="vref" href="#serve">Look through the ways to serve</a>.`)) : ""}`;
}
function hmIntended(q) {
  const f = HM.f.intended || "", d = hmIntData(q), total = d.prx.length + d.pry.length + d.tks.length + d.evs.length + d.svs.length + d.grs.length;
  return `${hmChips("intended", [["", "All", total], ["prx", "Practices", d.prx.length], ["pry", "Prayers", d.pry.length], ["tks", "Talks", d.tks.length], ["evs", "Events", d.evs.length], ["svs", "Ways to serve", d.svs.length + d.grs.length]])}
  ${hmIntSecs(d, f, q)}`;
}

/* the last things opened to learn, chat or reflect: talks, prayers, practices, pages, the book, the Qur'an, conversations */
var HM_GROUPS = [["", "All"], ["talk", "Talks"], ["worship", "Prayers and practices"], ["quran", "Qur’an"], ["book", "Entrusted"], ["chat", "Chats"]];
function hmGroupOf(r) { return /^lecture-/.test(r) ? "talk" : /^(pl-|pg-|word-|practice-|tasbih|learn-|pray-)/.test(r) ? "worship" : /^(surah-|study-)/.test(r) ? "quran" : /^entry-/.test(r) ? "chat" : "book"; }
function hmRecent() {
  const p = S.profile || {}, by = {}, put = (r, at, x) => { if (!r || !at) return; if (!by[r] || by[r].at < at) by[r] = { r, at, ...(x || {}) }; };
  Object.entries(p.seen || {}).forEach(([r, at]) => put(r, +at));
  (p.lasts || []).forEach(x => put(x.r, +x.at));
  if (p.lplace && p.lplace.id) put("lecture-" + p.lplace.id, +p.lplace.at || 0);
  if (p.bplace && p.bplace.day != null) put("day-" + p.bplace.day, +p.bplace.at || 0);
  const qp = typeof qPlaceOf === "function" ? qPlaceOf() : p.qplace; if (qp && qp.s) put("surah-" + qp.s, typeof qp.at === "number" ? qp.at : Date.parse(qp.at || "") || 0, { title: `${typeof vName === "function" ? vName(qp.s) : "Surah " + qp.s} ${qp.s}:${qp.a || 1}`, attrs: ` data-act="goverse" data-r="${qp.s}:${qp.a || 1}"` });
  (S.entries || []).filter(e => !e.archived && !e.hidden && e.kind !== "crisis").forEach(e => put("entry-" + e.id, fUpd(e), { e }));
  return Object.values(by).sort((a, b) => b.at - a.at);
}
function hmContCard(x, items) {
  const head = `<p class="fdhead hmwhen" style="margin:0">Opened ${esc(hmAgo(x.at))}</p>`;
  if (x.e) return flEntryCard(x.e, "home");
  let m;
  if ((m = /^practice-(.+)$/.exec(x.r)) && typeof prxGet === "function") { let p = null; try { p = prxGet(m[1]); } catch (e) {} if (p) return prxRow(p); }
  if (/^(pl-|pg-|word-)/.test(x.r)) { const it = items.find(y => y.key === x.r || prRefOf(y) === x.r); if (it) return dvPrayCard(it, { list: 1 }); }
  if ((m = /^lecture-(.+)$/.exec(x.r))) { const l = typeof lecById === "function" && typeof LEC !== "undefined" && LEC ? lecById(m[1]) : null; if (!l) return ""; if (l.mod === "prayer") { const it = items.find(y => prRefOf(y) === x.r); if (it) return dvPrayCard(it, { list: 1 }); } return lecRow(l); }
  const mk = typeof markFor === "function" ? markFor(x.r) : null, title = x.title || (mk && mk.label) || (x.r === "truths-listen" ? "The Seven Truths and Declaration · the recording" : ""); if (!title) return "";
  const kind = /^surah-/.test(x.r) ? "Qur’an" : /^study-/.test(x.r) ? "Qur’an study" : /^day-/.test(x.r) ? "The book" : /^virtue-/.test(x.r) ? "Virtue" : /^(disease-|sound-heart)/.test(x.r) ? "Diseases of the Heart" : /^truth/.test(x.r) ? "Seven Truths" : /^(tasbih|learn-|pray-)/.test(x.r) ? "Prayer" : "Page";
  const icon = { "Qur’an": "quran", "Qur’an study": "quran", "The book": "book", Virtue: "leaf", "Diseases of the Heart": "pulse", "Seven Truths": "scroll", Prayer: "bulb", Page: "scroll" }[kind];
  return `<article class="fd hmc" data-fd="${esc(x.r)}">${head}<a class="fdside" href="#${esc(x.r)}"${x.attrs || ""}><span class="sp" style="min-width:0"><span class="fdk">${svg(icon, 12, 2)} ${esc(kind)}</span><span class="fdt">${esc(title)}</span></span><span class="tth fdth text"><span class="ttile">${svg(icon, 22, 1.6)}</span></span></a>${typeof fdActs === "function" ? fdActs({ ref: x.r, kind: "page", type: "page", shape: "text", title, name: kind, icon }, {}) : ""}</article>`;
}
function hmContinue(q) {
  if (typeof LEC !== "undefined" && !LEC && typeof lecLoad === "function") lecLoad();
  const f = HM.f.cont || "", items = (() => { try { return prayItems(); } catch (e) { return []; } })();
  const all = hmRecent().map(x => ({ x, g: hmGroupOf(x.r), h: hmContCard(x, items) })).filter(y => y.h);
  const pool = all.filter(y => (!f || y.g === f) && (!q || hmHas(q, y.h.replace(/<[^>]+>/g, " ")))), shown = pool.slice(0, 10);
  return `${hmChips("cont", HM_GROUPS.filter(([k]) => !k || all.some(y => y.g === k)))}
  ${shown.length ? `<div class="fdfeed list hmlist" id="home-cont">${shown.map(y => y.h).join("")}</div>` : `<p class="empty" id="home-cont-none">${q || f ? "Nothing you opened lately matches that." : "What you open to learn, chat or reflect is kept here, the last ten, so you can pick it up again."}</p>`}`;
}

/* ---------- Home ---------- */
/* Dec 31 2026: "Make the home page chat entry window white and an actual entry just like the real chat window… Keep it a little smaller on
   the home page. Shorten the light gray text and remove it when a user clicks on the box to type… Include on the home page chat all the
   same footer options as a new chat with the Up arrow submit on the bottom right. Add the same AI star icon in the new chat entry box as
   well so people know AI is going to read it." It is the New entry box itself, smaller: the same textarea (#w-text), the same row under
   it, the same Send. What is typed here is the same draft the New entry screen holds. */
var HOME_BOX_PH = "Chat with Entrusted AI about anything. Speak about your day, challenges, gratitude, or just how you’re feeling. Ask it your questions on faith, health, work, or life.";
function homeCompose() {
  return `<div class="fcol" id="home-compose" style="gap:6px"><label for="w-text" class="hmq" id="home-q-label">What’s on your mind and heart today?</label>
  <div class="cbox aibox homebox" id="home-box"><span class="cspk" aria-hidden="true">${svg("spark", 18)}</span>
    <textarea id="w-text" rows="2" placeholder="${esc(HOME_BOX_PH)}">${esc(S.draft || "")}</textarea>
    ${typeof photoPending === "function" ? photoPending() : ""}${typeof linkPending === "function" ? linkPending() : ""}
    ${S.draftFolder && fGet(S.draftFolder) ? `<span class="chip out cfold">${svg("folder", 13)} ${esc(fGet(S.draftFolder).name)}<button type="button" data-act="f-draft-clear" aria-label="Don’t file this entry" style="border:0;background:none;color:inherit;padding:0 0 0 2px;display:inline-flex">${svg("x", 13, 2.2)}</button></span>` : ""}
    <div class="cbar" role="toolbar" aria-label="Add to your entry">${typeof photoAddButton === "function" ? photoAddButton() : ""}${typeof linkAddButton === "function" ? linkAddButton() : ""}<button type="button" class="fb" data-act="f-file" data-draft="1" aria-label="File this entry in a folder" title="File in a folder" aria-pressed="${S.draftFolder && fGet(S.draftFolder) ? "true" : "false"}">${svg("folder", 21)}</button>${typeof fmtButtons === "function" ? fmtButtons("w-text") : ""}
      ${S.dict ? `<button type="button" class="fb" id="mic" data-act="mic" aria-label="${S.listening ? "Stop dictation" : "Dictate"}" aria-pressed="${S.listening ? "true" : "false"}" style="margin-left:auto">${svg(S.listening ? "stop" : "mic", 21)}</button>` : ""}
      <button class="send" id="home-send" data-act="save" aria-label="Send"${S.dict ? ' style="margin-left:4px"' : ""}>${svg("send", 20, 2)}</button></div>
  </div><p id="mic-partial" class="muted" aria-live="polite" style="margin:0"></p></div>`;
}
/* coming to Home, a draft that belonged to another kind of entry (a task list just begun, a search of the web, something being reflected on) is not carried into the box */
window.addEventListener("hashchange", () => { if (!isHomeRoute(route())) return;
  if (S.draftKind && S.draftKind !== "journal") { if (/^(local|give|serve)$/.test(S.draftKind) || /^\s*1\.?\s*$/.test(S.draft || "")) S.draft = ""; }
  S.draftKind = ""; S.draftPrompt = ""; S.wctx = null; });
/* the New entry box carries the same sparkle, so it is plain that the Companion reads what is sent */
var _viewWriteHm = viewWrite;
viewWrite = function () { return _viewWriteHm().replace('<div class="cbox">', `<div class="cbox aibox"><span class="cspk" aria-hidden="true">${svg("spark", 18)}</span>`); };
var _wireBox = wire; wire = function (r) { const out = _wireBox.apply(this, arguments);
  try { const t = document.querySelector("#home-box #w-text"); if (t) { const fit = () => { t.style.height = "auto"; t.style.height = Math.min(240, Math.max(parseFloat(getComputedStyle(t).minHeight) || 74, t.scrollHeight)) + "px"; }; t.addEventListener("input", fit); if (t.value) fit(); t.addEventListener("keydown", ev => { if (ev.key === "Enter" && (ev.metaKey || ev.ctrlKey)) { ev.preventDefault(); const b = document.getElementById("home-send"); if (b) b.click(); } }); } } catch (e) {}
  return out; };
viewHome = function () {
  const r = route(), tab = hmTab(isHomeRoute(r) ? r : "chat"), q = hmQ(tab);
  const body = tab === "chats" ? hmChats(q) : tab === "intended" ? hmIntended(q) : tab === "cont" ? hmContinue(q) : hmToday(q);
  hmWatch();
  return `${S.local ? `<p class="note">${esc(S.localMsg)}</p>` : ""}
${S.welcomed ? homeWelcome() : `<p class="serif" id="home-greet" style="font-size:24px;line-height:1.2;color:var(--ink)">${esc(greeting())}</p>`}
${typeof homeDays === "function" ? homeDays() : ""}
${personalizeNudge()}
${installTip()}
${homeCompose()}
${hmHighlights()}
${plusBar({ id: "home-bar", form: "home-search", input: "home-q", val: q, ph: HOME_PH[tab], label: HOME_PH[tab], plus: `<button class="uplus" id="home-add" data-act="home-add" aria-haspopup="dialog" aria-label="Add a chat, a task, a reflection, a talk, a prayer, a practice, an event or a way to serve">${svg("plus", 24, 2.2)}</button>` })}
${subSeg(HOME_SUB, isHomeRoute(r) ? r : "chat", "home-sub")}
${tab === "today" && q ? subHead("Search · all of Home", "What matches on today’s page, in your chats, in what you intend and in what you opened lately.") : subHead(HOME_SUBT[tab][0], esc(HOME_SUBT[tab][1]))}
<div class="fcol hmbody" id="home-body" data-tab="${tab}" style="gap:12px">${body}</div>
<div class="row" id="home-share">${shareButton("invite", "Share Entrusted with someone")}</div>`;
};
var _gaExtraPageHm = gaExtraPage;
gaExtraPage = function (r) { if (/^home-(chats|intended|continue)$/.test(r)) return ["Companion", "", "Chat", viewHome()]; return _gaExtraPageHm(r); };
