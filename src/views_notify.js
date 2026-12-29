/* Notifications (Dec 26 2026).
   Ramsey: "Build me a notification module… I want to be notified when people post new talks or events, or if I need to follow up on some of
   my practices, or if there's some type of a religious holiday or some volunteer activity (something that's relevant to me as a person)…
   which I request specifically to be alerted of." "There are some notifications that I don't want to be push, but I do want them to show on
   my notification feed." "Love the way on Facebook you can mark something as read, you can delete a notification about it, you can turn off
   notifications of this type… or you can report abuse." "I want to be able to click on a notification and go directly to the event, the
   practice, the talk, the prayer, or the area in the book."

   What it is: one page (#notifications) and the bell in the header. A notice comes from one of two places:
     the server (/api/notices)   an answer to a question, a question for a center the member manages, a decision on a request to publish,
                                 an event the member is going to that changed;
     the device                  what the app already knows: new talks from those followed, new events at followed centers, an event the
                                 member answered Going or Maybe to, a practice they intend today, an Islamic occasion in the next days,
                                 where they left off. These are worked out when the page or the bell is drawn, never stored.
   What a member did with a notice (read, removed) and the kinds they turned off are kept on their profile (profile.ntf).
   NOTHING HERE SENDS ANYTHING: no email, no push. The daily summary is still set in Reminders and still off by default.
   The standing rules hold: a fast is never shown as due; a practice the sheet says not to remind of never appears; a notice never carries
   journal text, the wording of a task, or a count of other people. The bell's number is the member's own unread notices. */
var NTF = { list: null, at: 0, busy: 0, f: "", fs: [], q: "", unread: 0, n: 30 };
/* Dec 28 2026: "a multi selection chip for types of Alerts: New Talk Alerts, Likes and Feedback, Daily Coaching, Reminders, Etc."
   Each chip gathers the kinds of notice that belong together; several can be on at once. */
var NTF_CHIPS = [["talk", "New talk alerts", ["talk"]], ["dm", "Messages", ["dm", "message"]], ["people", "Likes and feedback", ["people"]], ["coach", "Daily coaching", ["coach"]], ["remind", "Reminders", ["practice", "occasion", "event"]], ["center", "Centers", ["center"]], ["review", "Requests", ["review"]], ["app", "Entrusted", ["app"]]];
var NTF_TYPES = [["talk", "New talks and prayers", "lecture", "New talks and prayers from those you follow"], ["center", "Centers", "people", "New events and activities at centers you follow"],
  ["event", "My events", "days", "Events you said Going or Maybe to, and changes to them"], ["practice", "Practices", "leaf", "Practices you intend, on the days they come"],
  ["occasion", "Special occasions and holidays", "days", "Occasions in the next days, under your calendar"], ["message", "Questions and answers", "chat", "Answers to your questions, and questions for a center or profile you manage"],
  ["dm", "Messages", "chat", "A message from another member, or from the Entrusted team"], ["coach", "Daily coaching", "spark", "Where you left off"], ["review", "Requests", "flag", "Decisions on what you asked to publish or manage"], ["people", "Likes and feedback", "people", "Likes on what you shared, what those you follow shared, and requests to follow you"], ["app", "Entrusted", "info", "Notes from the Entrusted team"]];
var ntfType = k => NTF_TYPES.find(t => t[0] === k) || NTF_TYPES[NTF_TYPES.length - 1];
function ntfState() { const s = (S.profile && S.profile.ntf) || {}; return { read: { ...(s.read || {}) }, del: { ...(s.del || {}) }, unread: { ...(s.unread || {}) }, off: { ...(s.off || {}) } }; }
function ntfSave(st) {
  const old = Date.now() - 90 * 86400e3; for (const k of ["read", "del", "unread"]) for (const id of Object.keys(st[k])) if (st[k][id] < old) delete st[k][id]; /* what is long gone is forgotten */
  S.profile.ntf = st; Store.putProfile({ ntf: st }).catch(() => {});
}
var ntfDayStart = d => { const x = d ? new Date(d) : new Date(); x.setHours(0, 0, 0, 0); return +x; };
/* what the app itself knows; each source is on its own, so one that is not loaded leaves the rest */
function ntfLocal() {
  const out = [], now = Date.now(), today = ntfDayStart(), push = n => { if (n && n.id && n.title) out.push({ src: "local", ...n, at: Math.min(now, +new Date(n.at) || now) }); };
  try { if (typeof FOLS !== "undefined") for (const n of FOLS.news || []) { const l = typeof lecById === "function" ? lecById(n.ref) : null, who = (n.targets || []).map(id => (typeof folGet === "function" && FOL ? (folGet(id) || {}).name : "")).filter(Boolean);
    push({ id: "f" + n.id, type: "talk", at: n.at, title: `New ${n.kind === "prayer" ? "prayer" : "talk"}${who.length ? " from " + who.slice(0, 2).join(" and ") : ""}`, body: n.title || (l && l.title) || "", link: "#lecture-" + n.ref, pic: l && typeof tfPic === "function" && tfPic(l) ? { url: tfPic(l) } : who.length ? { key: "w:" + (n.targets || [])[0] } : null, sread: !!n.read, fid: n.id }); } } catch (e) {}
  try { if (typeof cfNew === "function") for (const e of cfNew()) push({ id: "ce" + e.id, type: "center", at: e.made || today, title: `${e.center_name || "A center you follow"} added an event`, body: `${e.name} · ${evWhen(e)}`, link: "#event-" + e.id, pic: e.img ? { pub: e.img } : e.center_key ? { key: "c:" + String(e.center_key).replace(/^kb:/, "") } : null }); } catch (e) {}
  try { if (typeof EVS !== "undefined" && EVS.list) for (const e of EVS.list) { if (!(e.my === "going" || e.my === "maybe") || !evUpcoming(e)) continue; const t = +new Date(e.at), left = t - now; if (left > 2 * 86400e3) continue;
    const d = ntfDayStart(t) === today ? "today" : ntfDayStart(t) === today + 86400e3 ? "tomorrow" : "soon";
    push({ id: "ev" + e.id + ":" + isoDay(new Date(t)), type: "event", at: Math.max(today, t - 2 * 86400e3), title: `${e.name} is ${d}`, body: `${evWhen(e)}${e.my === "maybe" ? " · you said maybe" : ""}`, link: "#event-" + e.id, pic: e.img ? { pub: e.img } : null }); } } catch (e) {}
  try { if (typeof prxToday === "function") for (const p of prxToday()) push({ id: "pr" + p.id + ":" + isoDay(), type: "practice", at: today, title: `Today: ${p.name}`, body: "A practice you intend.", link: "#practice-" + p.id }); } catch (e) {}
  try { if (typeof CAL !== "undefined" && CAL && calCovered(isoDay())) { const t = isoDay(), lim = isoDay(new Date(now + 3 * 86400e3)), a = calAuth();
    for (const x of CAL.dates) { if (x[1] !== a || x[2] > lim || x[2] < t) continue; const o = occGet(x[0]); if (!o || occRecurs(o) || !occShown(o, {})) continue;
      const days = Math.round((ntfDayStart(isoDate(x[2])) - today) / 86400e3);
      push({ id: "oc" + x[0] + ":" + x[2], type: "occasion", at: Math.max(today - 0, ntfDayStart(isoDate(x[2])) - 3 * 86400e3), title: `${o.t} · ${days <= 0 ? "today" : days === 1 ? "tomorrow" : "in " + days + " days"}`, body: x[5] || "", link: "#occasion-" + x[0] }); } } } catch (e) {}
  try { if (typeof pickUp === "function") { const p = pickUp()[0]; if (p && p.at && now - +new Date(p.at) > 20 * 3600e3) push({ id: "co" + isoDay(), type: "coach", at: today, title: "Pick up where you left off", body: `${p.kind} · ${p.title}`, link: p.href }); } } catch (e) {}
  try { if (typeof brandWaiting === "function" && typeof prIsAdmin === "function" && prIsAdmin()) { const n = brandWaiting().length; if (n) push({ id: "br" + n, type: "review", at: today, title: `${n} suggested ${n === 1 ? "picture waits" : "pictures wait"} for your review`, body: "Logos, portraits and banners found for centers, speakers and channels.", link: "#brand-review" }); } } catch (e) {}
  return out;
}
function ntfAll(keepOff) {
  const st = ntfState(), all = ntfLocal().concat((NTF.list || []).map(n => ({ src: "server", ...n, at: +new Date(n.at) })));
  return all.filter(n => !st.del[n.id] && (keepOff || !st.off[n.type])).map(n => ({ ...n, read: st.unread[n.id] ? false : !!(st.read[n.id] || n.sread) })).sort((a, b) => b.at - a.at);
}
var ntfUnread = () => { try { return ntfAll().filter(n => !n.read).length; } catch (e) { return 0; } };
function ntfLoad(force) {
  const P = window.APP_PLATFORM; if (!P || !P.api || NTF.busy) return; if (!force && Date.now() - NTF.at < 60e3) return; NTF.busy = 1; NTF.at = Date.now();
  P.api("GET", "/api/notices").then(d => { NTF.busy = 0; const was = JSON.stringify(NTF.list); NTF.list = (d && d.list) || []; if (was !== JSON.stringify(NTF.list)) { ntfBell(); if (route() === "notifications") render(); } }).catch(() => { NTF.busy = 0; NTF.list = NTF.list || []; });
}
function ntfBell() { const b = document.querySelector('header.top a[aria-label^="Notifications"]'); if (!b) return; const n = ntfUnread(); b.setAttribute("aria-label", n ? `Notifications, ${n} unread` : "Notifications"); const i = b.querySelector(".nbadge"); if (i) { i.textContent = n > 9 ? "9+" : String(n || ""); i.hidden = !n; } }
/* a notice's picture: the talk's, the event's, the center's or person's; otherwise the icon of its kind */
function ntfPic(n) {
  const p = n.pic, ic = `<span class="npic ic">${svg(ntfType(n.type)[2], 20)}</span>`;
  const key = typeof p === "string" && /^key:/.test(p) ? p.slice(4) : p && p.key;
  if (key && typeof brandOf === "function") { const b = brandOf(key); return b.logo ? `<span class="npic">${brandImg(b.logo, "")}</span>` : ic; }
  if (p && p.pub && typeof pubImg === "function") return `<span class="npic">${pubImg(p.pub, "", "npi")}</span>`;
  if (p && p.url) return `<span class="npic"><img class="npi" src="${esc(p.url)}" alt="" loading="lazy" referrerpolicy="no-referrer"></span>`;
  return ic;
}
function ntfAgo(t) { const s = Math.max(0, (Date.now() - t) / 1000); return s < 90 ? "now" : s < 3600 ? Math.round(s / 60) + "m" : s < 86400 ? Math.round(s / 3600) + "h" : s < 7 * 86400 ? Math.round(s / 86400) + "d" : new Date(t).toLocaleDateString(undefined, { month: "short", day: "numeric" }); }
function ntfRow(n) {
  const ext = /^\//.test(n.link || "");
  return `<article class="nrow${n.read ? "" : " unread"}" data-nid="${esc(n.id)}" data-type="${esc(n.type)}"><a class="nmain" href="${esc(n.link || "#notifications")}"${ext ? ' target="_blank" rel="noopener"' : ""} data-act="ntf-open" data-id="${esc(n.id)}">${ntfPic(n)}
    <span class="ntext"><span class="nt">${esc(n.title)}</span>${n.body ? `<span class="nb">${esc(n.body)}</span>` : ""}<span class="nwhen">${esc(ntfType(n.type)[1])} · ${ntfAgo(n.at)}</span></span>${n.read ? "" : `<i class="ndot" aria-label="Unread"></i>`}</a>
    <button class="ib xs" data-act="ntf-more" data-id="${esc(n.id)}" aria-label="More about this notification">${svg("dots", 18)}</button></article>`;
}
/* Dec 28 2026: "Let's break this module up into two tabs. One Tab will be application notifications. Call it Notifications. The other tab
   will be messages, and that will be the user profile to user messages." */
var NTF_SEG = [["notifications", "Notifications"], ["messages", "Messages"]];
var ntfSeg = r => seg(NTF_SEG.map(([h, l]) => [h, l + (h === "messages" && typeof dmUnread === "function" && dmUnread() ? " · " + dmUnread() : "")]), r);
function viewNotifications() {
  ntfLoad(); if (typeof folMineLoad === "function") folMineLoad(); if (typeof EVS !== "undefined" && !EVS.list && typeof evLoad === "function") evLoad(); if (typeof CAL !== "undefined" && !CAL && typeof calLoad === "function") calLoad();
  const all = ntfAll(), chips = NTF_CHIPS.filter(c => all.some(n => c[2].includes(n.type))), on = NTF.fs.filter(k => chips.some(c => c[0] === k)), types = on.length ? [].concat(...NTF_CHIPS.filter(c => on.includes(c[0])).map(c => c[2])) : null, q = fold(NTF.q || "");
  const list = all.filter(n => (!NTF.unread || !n.read) && (!types || types.includes(n.type)) && (!q || fold((n.title || "") + " " + (n.body || "")).includes(q))), day = Date.now() - 86400e3, week = Date.now() - 7 * 86400e3;
  const grp = (label, rows) => (rows.length ? `<p class="kick" style="margin-top:6px">${label}</p>${rows.map(ntfRow).join("")}` : ""), shown = list.slice(0, NTF.n), un = all.filter(n => !n.read).length;
  return `<div class="ubar" id="ntf-bar">${typeof newMsgBtn === "function" ? newMsgBtn("ntf-new") : ""}<form class="lsearch" id="ntf-search" role="search"><input id="ntf-q" class="search" type="search" placeholder="Search my notifications" value="${esc(NTF.q)}" autocomplete="off" enterkeyhint="search" aria-label="Search my notifications"><button class="btn sico" type="submit" aria-label="Search">${svg("search", 20, 2.2)}</button></form></div>
  <section class="card fcol" id="ntf" style="gap:8px">
    <div class="row" style="align-items:center;gap:8px"><div class="chips sp" id="ntf-tabs" role="radiogroup" aria-label="Which notifications"><button class="chip" role="radio" aria-checked="${!NTF.unread}" data-act="ntf-tab" data-v="">All</button><button class="chip" role="radio" aria-checked="${!!NTF.unread}" data-act="ntf-tab" data-v="1">Unread${un ? " · " + un : ""}</button></div>
      <button class="ib sm" data-act="ntf-settings" id="ntf-set" aria-label="Notification settings">${svg("dots", 18)}</button></div>
    ${chips.length > 1 ? `<div class="chips" id="ntf-kinds" role="group" aria-label="Kinds of notification, choose one or more"><button class="chip${on.length ? " out" : " gold"}" aria-pressed="${!on.length}" data-act="ntf-kind" data-v="">Every kind</button>${chips.map(c => `<button class="chip${on.includes(c[0]) ? " gold" : " out"}" aria-pressed="${on.includes(c[0])}" data-act="ntf-kind" data-v="${c[0]}">${esc(c[1])}</button>`).join("")}</div>` : ""}
    ${un ? `<button class="mini" id="ntf-allread" data-act="ntf-allread" style="align-self:flex-start">${svg("check", 13)} Mark all as read</button>` : ""}
    <div id="ntf-list" class="fcol" style="gap:2px">${shown.length ? grp("New", shown.filter(n => n.at >= day)) + grp("The last 7 days", shown.filter(n => n.at < day && n.at >= week)) + grp("Earlier", shown.filter(n => n.at < week))
      : `<p class="muted" id="ntf-none">${NTF.unread || on.length || q ? "Nothing here." : "Nothing new yet. When someone you follow adds a talk, a center you follow adds an event, a practice you intend comes due, or a question of yours is answered, it is listed here."}</p>`}</div>
    ${list.length > NTF.n ? `<button class="btn sec" id="ntf-more" data-act="ntf-next">Show more</button>` : ""}
    <p class="muted small" style="margin:0">These are shown here, inside the app. Nothing on this page sends an email or a notification to your phone; your daily summary is set in <a class="vref wrapok" href="#reminders">Settings, under Reminders</a>.</p></section>`;
}
function ntfMenu(n) {
  const t = ntfType(n.type), row = (act, icon, label, sub) => `<button class="swrow" data-act="${act}" data-id="${esc(n.id)}" data-t="${esc(n.type)}"><span class="sp"><span style="display:block;color:var(--ink);font-weight:500">${svg(icon, 15)} ${label}</span>${sub ? `<span class="muted small">${sub}</span>` : ""}</span></button>`;
  sheet("ntf-menu", `<div class="row" style="align-items:center"><h2 class="serif sp" style="font-size:20px;font-weight:500">${esc(n.title)}</h2>${closeX("ntf-menu")}</div>
    ${row(n.read ? "ntf-unread" : "ntf-read", "check", n.read ? "Mark as unread" : "Mark as read")}
    ${row("ntf-del", "trash", "Remove this notification", "It is taken off your list. Nothing else changes.")}
    ${row("ntf-off", "x", `Turn off “${esc(t[1])}”`, esc(t[3]) + ". You can turn it back on in the settings.")}
    ${row("ntf-report", "flag", "Report a problem", "Tell the Entrusted team that something here is wrong or unwelcome.")}`);
}
function ntfSettings() {
  const st = ntfState();
  sheet("ntf-types", `<div class="row" style="align-items:center"><h2 class="serif sp" style="font-size:22px;font-weight:500">What you are told about</h2>${closeX("ntf-types")}</div>
    <p class="muted small" style="margin:0">Each kind is shown on this page while it is on. Turning one off changes nothing else in the app.</p>
    ${NTF_TYPES.map(t => `<button class="swrow" role="switch" aria-checked="${!st.off[t[0]]}" data-act="ntf-toggle" data-t="${t[0]}"><span class="sp"><span style="display:block;color:var(--ink);font-weight:500">${esc(t[1])}</span><span class="muted small">${esc(t[3])}</span></span><span class="sw" aria-hidden="true"><i></i></span></button>`).join("")}
    <button class="btn ghost" data-act="sheet-close" data-s="ntf-types">Done</button>`);
}
function ntfMark(ids, read) { const st = ntfState(), now = Date.now(), fol = []; for (const id of ids) { if (read) { st.read[id] = now; delete st.unread[id]; } else { st.unread[id] = now; delete st.read[id]; } if (/^f\d+$/.test(id) && read) fol.push(id.slice(1)); }
  ntfSave(st); const P = window.APP_PLATFORM; if (fol.length && P && P.api) P.api("POST", "/api/follows/read", { ids: fol }).then(() => { for (const n of FOLS.news || []) if (fol.includes(String(n.id))) n.read = true; FOLS.unread = (FOLS.news || []).filter(n => !n.read).length; }).catch(() => {}); }

/* ---- the member's own picture (Dec 26 2026: "Allow me to add a profile pic for myself"). Kept small on the profile; shown in the
   header and on the Profile page, to the member alone. It is never sent to the AI. ---- */
var mePic = () => (S.profile && typeof S.profile.pic === "string" && /^data:image\/(jpeg|png|webp);base64,/.test(S.profile.pic) ? S.profile.pic : "");
/* Dec 26 2026 (night), Ramsey: "Make the Name thumbnail inside the Name Subsection. This doesn't need two. Like Facebook profile image,
   they place a camera inside the thumbnail… when you click the image, it gives you an option to change or remove". One tile: the picture
   with a small pencil on it beside the name; a tap opens Change and Remove (or the picker at once when there is no picture yet). */
function mePicCard(note) {
  const p = mePic(), open = !!S.picMenu && !!p;
  return `<section class="card" id="me-pic"><div class="row" style="align-items:center;gap:14px"><button type="button" class="mepic mepicb" data-act="me-pic-menu" aria-label="${p ? "Change or remove your picture" : "Add your picture"}" aria-expanded="${open}">${p ? `<img src="${p}" alt="Your picture">` : `<span>${esc((S.name || "Me").slice(0, 2))}</span>`}<i class="mepen" aria-hidden="true">${svg(p ? "edit" : "image", 13, 2)}</i></button>
    <div class="fcol sp" style="gap:6px;min-width:0"><h2 id="me-name">${esc(S.name || "Your profile")}</h2>${note ? `<p class="muted small" style="margin:0">${note}</p>` : ""}</div></div>
    ${open ? `<div class="row" id="me-picmenu" style="gap:8px;flex-wrap:wrap;margin-top:10px"><button class="mini" data-act="me-pic">${svg("image", 13)} Change picture</button><button class="mini" data-act="me-pic-x">${svg("x", 13)} Remove picture</button></div>` : ""}
    <p class="muted small" id="me-picnote" style="margin:10px 0 0">${p ? "One picture: it is at the top of the app and it is the picture on My Page, which is how the community sees you once your page is open to others. It is never sent to the Companion." : "Tap the circle to add your picture. It is also the picture on My Page once your page is open to others. It is never sent to the Companion."}</p>
    <input type="file" id="me-picfile" accept="image/*" hidden></section>`;
}
function mePicShrink(file) { return new Promise((res, rej) => { const img = new Image(), u = URL.createObjectURL(file); img.onload = () => { try { const S2 = 160, c = document.createElement("canvas"); c.width = c.height = S2; const k = Math.max(S2 / img.width, S2 / img.height), w = img.width * k, h = img.height * k;
  c.getContext("2d").drawImage(img, (S2 - w) / 2, (S2 - h) / 2, w, h); URL.revokeObjectURL(u); res(c.toDataURL("image/jpeg", 0.82)); } catch (e) { rej(e); } }; img.onerror = () => { URL.revokeObjectURL(u); rej(new Error("not a picture")); }; img.src = u; }); }

/* who I follow, in one place (Folders → My Life) */
/* "My Followed Religious and Community Centers" is a way into the finder with Centers I follow switched on, not a page of its own:
   the address becomes #centers at once, so a search typed there looks at every center again (Dec 26 2026: "This search didn't work when
   trying to find a new center from here"). */
function viewCentersMine() { CF.mine = 1; CF.q = ""; CF.n = 20; try { history.replaceState(null, "", "#centers"); } catch (e) {} return viewCenters(); }

/* What the app works out on the device (events, practices, occasions, follows) can arrive after a page is drawn: the bell is set again,
   and the notifications page is drawn again if its list changed. Opening the page is not reading each notice: a notice is read when it
   is opened or marked. */
var ntfSig = () => { try { return ntfAll().map(n => n.id + (n.read ? "" : "*")).join(","); } catch (e) { return ""; } };
function wireNotify(r) { ntfLoad(); ntfBell(); NTF.sig = ntfSig(); clearTimeout(NTF.t1); clearTimeout(NTF.t2);
  const again = () => { ntfBell(); if (route() === "notifications" && ntfSig() !== NTF.sig && !document.querySelector(".sheet")) render(); };
  NTF.t1 = setTimeout(again, 1500); NTF.t2 = setTimeout(again, 4000); }
document.addEventListener("click", ev => {
  const b = ev.target.closest && ev.target.closest("[data-act^='ntf-'],[data-act^='me-pic']"); if (!b) return; const a = b.dataset.act, id = b.dataset.id || "";
  if (a === "ntf-open") { ntfMark([id], true); ntfBell(); if ((b.getAttribute("href") || "") === "#notifications") { ev.preventDefault(); render(); } return; }
  ev.preventDefault();
  if (a === "ntf-tab") { NTF.unread = b.dataset.v ? 1 : 0; NTF.n = 30; render(); }
  else if (a === "ntf-kind") { const v = b.dataset.v || ""; NTF.fs = !v ? [] : NTF.fs.includes(v) ? NTF.fs.filter(k => k !== v) : NTF.fs.concat([v]); NTF.n = 30; render(); }
  else if (a === "ntf-next") { NTF.n += 30; render(); }
  else if (a === "ntf-allread") { ntfMark(ntfAll().filter(n => !n.read).map(n => n.id), true); render(); ntfBell(); toast("All marked as read."); }
  else if (a === "ntf-more") { const n = ntfAll(true).find(x => x.id === id); if (n) ntfMenu(n); }
  else if (a === "ntf-settings") ntfSettings();
  else if (a === "ntf-read" || a === "ntf-unread") { ntfMark([id], a === "ntf-read"); const s = $("#ntf-menu"); if (s) s.remove(); render(); ntfBell(); }
  else if (a === "ntf-del") { const st = ntfState(); st.del[id] = Date.now(); ntfSave(st); const s = $("#ntf-menu"); if (s) s.remove(); render(); ntfBell(); toast("Removed."); }
  else if (a === "ntf-off" || a === "ntf-toggle") { const st = ntfState(), t = b.dataset.t; if (a === "ntf-off" || !st.off[t]) st.off[t] = 1; else delete st.off[t]; ntfSave(st);
    if (a === "ntf-off") { const s = $("#ntf-menu"); if (s) s.remove(); toast(`“${ntfType(t)[1]}” is off. Turn it back on in the settings.`); } else b.setAttribute("aria-checked", String(!st.off[t])); render(); ntfBell(); }
  else if (a === "ntf-report") { const n = ntfAll(true).find(x => x.id === id), s = $("#ntf-menu"); if (s) s.remove(); if (n && typeof openPageFeedback === "function") openPageFeedback("notice:" + n.type + ":" + String(n.id).slice(0, 60), "A notification: " + n.title, "down"); }
  else if (a === "me-pic-menu") { if (mePic()) { S.picMenu = !S.picMenu; render(); } else { const f = document.getElementById("me-picfile"); if (f) f.click(); } }
  else if (a === "me-pic") { S.picMenu = 0; const f = document.getElementById("me-picfile"); if (f) f.click(); }
  else if (a === "me-pic-x") { S.picMenu = 0; S.profile.pic = ""; Store.putProfile({ pic: "" }).catch(() => {}); render(); }
});
document.addEventListener("change", async ev => { const t = ev.target; if (!t || t.id !== "me-picfile") return; const file = t.files && t.files[0]; if (!file) return;
  try { const d = await mePicShrink(file); S.profile.pic = d; await Store.putProfile({ pic: d }); render(); toast("Your picture is saved."); } catch (e) { toast("That picture couldn’t be read. Try another."); } });

document.addEventListener("submit", ev => { const f = ev.target; if (!f || f.id !== "ntf-search") return; ev.preventDefault(); NTF.q = (f.querySelector("input") || {}).value || ""; NTF.n = 30; render(); });
