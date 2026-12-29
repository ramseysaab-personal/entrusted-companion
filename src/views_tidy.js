/* ===== views_tidy.js · Dec 29 2026 · Me and Settings, the new-message icon, the feedback page, Home's list, an account's three powers =====
   Ramsey, Dec 29 2026:
   "I want to better separate a user's app identity from the actual app settings… Do this order for the top: My Page, Me, Streaks, Settings
    (change Reminders to setting). In the Settings Module, list as follows: Location · clock · Privacy settings, include a few of the most
    important in a subsection and drill into it for more · All the reminders · Quran.com · default view settings · Instructions for your
    Companion · What the Companion remembers · About the App · Share Entrusted · Your data (can keep privacy button here too) sign out."
   "let's add an icon with an envelope and a plus to make it easy to know you can send a new message… Add the new message icon also in the
    notification tab to the left of the search box."
   "The feedback module is great. The formatting is off a bit and it's not clear what the entries are… the margin around the boxes is
    missing… Make it more clear in the headings what the subsections are."
   "After you hide the coaching, does it come back the next day? Rather than removing it, let's just close the entry into one line."
   "I love how you have the journal entries and chats listed. Let's add the same + search box, search field with … entry filter chips
    under it. You can build that out based on your best judgement. I want the user to be able to easily find their chats based on the
    type and sort it intuitively."
   "Making someone an admin, or deleting or suspending an account, from the Members page."
   "Make it easy for journal entries and chat reflections and questions with AI chats to appear on the talks module. Reflections should be
    searchable and findable inside the talks module for others to benefit from if it was explicitly shared by the user."
   This file follows views_serving.js in build.py. */
IC.mailplus = '<path d="M20.5 10.6V7a1.5 1.5 0 00-1.5-1.5H5A1.5 1.5 0 003.5 7v9A1.5 1.5 0 005 17.5h7.6"/><path d="M3.9 6.6L12 12.4l8.1-5.8"/><path d="M18.6 13.9v6.6M15.3 17.2h6.6" stroke-width="2.5"/>';
/* the button that begins a message: an envelope with a plus, wherever messages and notifications are */
var newMsgBtn = id => (typeof socApi === "function" && socApi() ? `<a class="uplus mail" id="${id}" href="#dm-new" aria-label="New message: find a member, a center or a speaker to write to">${svg("mailplus", 26, 1.9)}</a>` : "");

/* ================= the Profile's tabs: My Page, Me, Streaks, Settings ================= */
PROF_SEG = [["my-page", "My Page"], ["profile", "Me"], ["streaks", "Streaks"], ["settings", "Settings"]];
profSeg = r => seg(PROF_SEG, r === "reminders" ? "settings" : r, "s4");
if (typeof SEG_SUB !== "undefined") Object.assign(SEG_SUB, { profile: "Who you are: your name, your faith, your purpose", settings: "Location, privacy, reminders and your data", reminders: "Location, privacy, reminders and your data" });
var setHead = (id, t) => `<p class="sethead" id="${id}">${t}</p>`;
function setLocCard() { const loc = S.profile.loc, n = loc && loc.lat != null && typeof showPrayer === "function" && showPrayer() && window.adhan ? nextPrayer(loc) : null;
  return `<a class="card pcard" id="set-loc" href="#place"><span class="sp"><span class="kick">Location and prayer</span><span class="pl">${loc && loc.lat != null ? esc(placeName(loc) || "Your current location") : "Add your location"}</span><span class="muted small">${n ? `Next: ${esc(n.label)} ${esc(ptime(loc, n.at))}` : "For prayer times, the Qibla, and your local time of day"}</span></span>${svg("chev", 18)}</a>`; }
function setQuranCard() { return window.APP_PLATFORM && typeof QIDC !== "undefined" && QIDC.me && QIDC.me.configured ? `<a class="card pcard" id="set-quran" href="#quranid"><span class="sp"><span class="kick">Quran.com</span><span class="pl">${QIDC.me.connected ? "Connected" + (QIDC.me.name ? " as " + esc(QIDC.me.name) : "") : "Sign in with Quran ID"}</span><span class="muted small">${QIDC.me.connected ? "Your bookmarks, notes and reading place" : "Bring your bookmarks, notes and reading place"}</span></span>${svg("chev", 18)}</a>` : ""; }
function setCenterCard() { return `<a class="card pcard" id="me-center" href="#community"><span class="sp"><span class="kick">My primary ${typeof cFull === "function" ? esc(cFull()) : "religious center"}</span><span class="pl">${S.profile.center && S.profile.center.name ? esc(S.profile.center.name) : "Choose your primary " + (typeof cFull === "function" ? esc(cFull()) : "religious center")}</span><span class="muted small">${S.profile.center && S.profile.center.address ? esc(S.profile.center.address) : "Its directions, programs and events, in Community"}</span></span>${svg("chev", 18)}</a>`; }
/* the few privacy choices that matter most, each saved at the tap; the rest are one link away */
var SETP = { busy: 0, msg: "" };
function setPrivacyCard() {
  if (typeof socApi !== "function" || !socApi()) return `<section class="card fcol" id="set-privacy" style="gap:8px"><p class="kick">Privacy</p><p class="muted small" style="margin:0">Your page and who can find you are set in the published app, not in this preview. Your journal is yours alone here.</p></section>`;
  if (SCL.me === undefined) { socLoad(); return `<section class="card" id="set-privacy"><p class="muted dots">Opening your privacy settings</p></section>`; }
  const m = SCL.me; if (!m) return `<section class="card fcol" id="set-privacy" style="gap:8px"><p class="kick">Privacy</p><a class="btn sec" id="set-privacy-all" href="#my-page-edit">${svg("lock", 16)} Privacy and page settings</a></section>`;
  const vis = m.vis || "public", dm = m.msg || "all", ch = (act, k, lab, on) => `<button type="button" class="chip${on ? " gold" : ""}" data-act="${act}" data-k="${k}" aria-pressed="${on}"${SETP.busy ? " disabled" : ""}>${lab}</button>`;
  return `<section class="card fcol" id="set-privacy" style="gap:12px">
    <div class="fcol" style="gap:6px"><span class="fl">Who can open my page</span><div class="chips" id="set-vis" role="radiogroup">${ch("set-vis", "private", svg("lock", 13) + " Nobody", vis === "private")}${ch("set-vis", "followers", svg("people", 13) + " Followers I accept", vis === "followers")}${ch("set-vis", "public", svg("search", 13) + " Everyone on Entrusted", vis === "public")}</div>
      <span class="muted small">${vis === "private" ? "Nothing of yours is shown to anyone, and nobody can find you or write to you first." : vis === "followers" ? "People ask to follow you; only those you accept see your page." : "Any signed-in member can open your page and see what you chose to share."}</span></div>
    <div class="fcol" style="gap:0">${sw("set-find", "1", "Let people find me in Search", vis !== "private" && m.find !== false, vis === "private" ? "Off while your page is private" : "By your name, your handle or your whole email address")}
      ${sw("set-fbanon", "1", "Give my likes and feedback without my name", !!(S.profile && S.profile.fbanon), "Otherwise whoever shared a thing, or manages its page, sees that it was you")}</div>
    <div class="fcol" style="gap:6px"><span class="fl">Who may write to me</span><div class="chips" id="set-dm" role="radiogroup">${ch("set-dm", "all", "Any member", dm === "all")}${ch("set-dm", "follow", "Only people I follow", dm === "follow")}${ch("set-dm", "off", "Nobody", dm === "off")}</div></div>
    ${SETP.msg ? `<p class="small" id="set-pmsg" role="alert" style="color:#8a2b1f;margin:0">${esc(SETP.msg)}</p>` : ""}
    <a class="btn sec" id="set-privacy-all" href="#my-page-edit">${svg("lock", 16)} All privacy and page settings</a>
    <p class="muted small" style="margin:0">What my page shows, my handle, my contact details and my links are there. Never on your page, whatever you choose: your journal and your conversations with the Companion, unless you share one yourself.</p></section>`;
}
async function setPrivacySave(patch) {
  const P = socApi(), m = SCL.me; if (!P || !m || SETP.busy) return; SETP.busy = 1; SETP.msg = ""; render();
  const body = { handle: m.handle, name: m.name, bio: m.bio || "", pic: m.pic || "", links: m.links || {}, vis: m.vis || "public", ask: !!m.ask, streaks: m.streaks || "", find: m.find !== false, replies: m.replies || "private", show: { ...(typeof SOC_SHOW0 !== "undefined" ? SOC_SHOW0 : {}), ...(m.show || {}) }, contact: { email: !!(m.contact && m.contact.email), link: (m.contact && m.contact.link) || "", phone: (m.contact && m.contact.phone) || "" }, msg: m.msg || "all", ...patch };
  try { const d = await P.api("PUT", "/api/social/me", body); SCL.me = d.member; SCL.at = 0; SCL.u = {}; SCL.ed = null; toast("Saved."); if (typeof socStreakPush === "function") { SCL.stAt = ""; socStreakPush(); } }
  catch (e) { SETP.msg = (e && e.message) || "That didn’t save. Try again."; }
  SETP.busy = 0; render();
}
function setDataCard() {
  return `<section class="card" id="me-data" style="display:flex;flex-direction:column;gap:10px"><h2>Your data</h2>
  ${window.APP_PLATFORM ? `<a class="btn sec" id="me-privacy" href="#my-page-edit">${svg("lock", 16)} Privacy settings</a><p class="muted small" style="margin:-4px 0 0">Who can open your page, find you and write to you, and what your page shows.</p>` : ""}${typeof admMembersLink === "function" ? admMembersLink("btn") : ""}
  ${S.downloads ? `<button class="btn sec" data-act="export">Export my journal (JSON)</button>` : ""}
  ${window.APP_PLATFORM ? `<div style="display:flex;flex-direction:column;gap:8px">${(window.APP_PLATFORM.me() || {}).email ? `<p class="muted small">Signed in as ${esc(window.APP_PLATFORM.me().email)}</p>` : ""}<button class="btn sec" data-act="account">Manage account</button>${(window.APP_PLATFORM.me() || {}).isAdmin ? `<a class="btn sec" href="/admin">Admin console</a>` : ""}<button class="btn sec" data-act="signout">Sign out</button></div>` : ""}
  <button class="btn ghost" data-act="${S.confirmAll ? "delall-confirm" : "delall"}" style="color:var(--gold)">${S.confirmAll ? "Tap again to delete every entry and action" : "Delete everything"}</button></section>`;
}
function viewSettings() {
  const rem = S.entries.filter(e => e.title), rm = viewReminders().replace(/^\s*<nav class="seg[^"]*"[\s\S]*?<\/nav>/, "");
  return `${profSeg("settings")}
  ${setHead("set-h-place", "Location and time")}${setLocCard()}${typeof clockCard === "function" ? clockCard() : ""}
  ${setHead("set-h-privacy", "Privacy")}${setPrivacyCard()}
  ${setHead("set-h-remind", "Reminders")}<div class="setsec" id="set-reminders">${rm}</div>
  ${setQuranCard() ? setHead("set-h-quran", "Quran.com") + setQuranCard() : ""}
  ${typeof dvCard === "function" ? setHead("set-h-view", "What I see first") + dvCard() : ""}
  ${setHead("set-h-comp", "My Companion")}<section class="card fcol" id="ci-card" style="gap:8px"><h2>Instructions for your Companion</h2>
  <p class="muted" style="margin:0">In your own words, how should your Companion speak with you and relate to you? It reads this before every reply, with your faith, your “Who am I?” and your Entrusted purpose.</p>
  <textarea id="ci-text" class="fi" rows="5" maxlength="1500" placeholder="For example: Call me by my first name. Keep it short and practical. Be direct with me when I am avoiding something. Give me one verse, not five. Answer in English with the Arabic for prayers." aria-label="Your instructions for the Companion" style="min-height:120px;resize:vertical">${esc(persona().instr || "")}</textarea>
  <p class="muted small" style="margin:0">It shapes tone and emphasis. It does not change the Companion’s sources or its care for your safety.</p>
  <button class="btn sec" data-act="ci-save">Save my instructions</button></section>
  <section class="card" id="set-remembers"><h2>What the Companion remembers</h2>
  <p class="muted" style="margin:6px 0 4px">Before it answers, your Companion sees the titles and themes of your 15 most recent entries, and always your “Who am I?” conversation. Forget any of them here; the entry itself stays in your journal.</p>
  ${rem.length ? rem.slice(0, 30).map(e => `<div class="int"><span class="sp" style="${e.hidden ? "opacity:.5;text-decoration:line-through" : ""}">${esc(e.title)}${e.chamber ? ` <span class="muted small">· ${esc(e.chamber)}</span>` : ""}</span><button class="mini" data-act="${e.hidden ? "remember" : "forget"}" data-id="${e.id}">${e.hidden ? "Remember" : "Forget"}</button></div>`).join("") : `<p class="muted">Nothing yet.</p>`}</section>
  ${setHead("set-h-about", "About the app")}${aboutAppCard()}
  ${inviteCard()}
  ${setHead("set-h-data", "Your data")}${setDataCard()}
  <p class="note">Entrusted Companion is an early test version built on the Qur’an and the book <i>Entrusted</i>. It is for reflection and study, not a scholar, therapist or doctor, and it can make mistakes. <a href="#terms">Terms, privacy and care</a></p>`;
}
/* Me: who I am here. How the app behaves is under Settings. */
viewProfile = function () {
  const note = S.local ? esc(S.localMsg) : window.APP_PLATFORM ? "Your journal is saved to your account. This is an early test version: the Entrusted team can see what is saved here." : "Your journal is saved privately to your account. Nobody else who can open this app can read it, including its owner.";
  return `${profSeg("profile")}${typeof mePicCard === "function" ? mePicCard(note) : `<div class="card"><h2>${esc(S.name || "Your profile")}</h2><p class="muted" style="margin-top:6px">${note}</p></div>`}${typeof prIsAdmin === "function" && prIsAdmin() && typeof brandWaiting === "function" ? `<section class="soft fcol" id="adm-tools" style="gap:8px"><p class="kick" style="color:var(--ol800)">Entrusted team</p><div class="row" style="gap:8px;flex-wrap:wrap"><a class="mini" href="#brand-review">${svg("image", 13)} Pictures and profile requests${brandWaiting().length ? " · " + brandWaiting().length : ""}</a><a class="mini" id="adm-tools-members" href="#admin-members">${svg("people", 13)} Members</a><a class="mini" href="/admin.html" target="_blank" rel="noopener">The admin page</a></div></section>` : ""}
  ${profileCards("about")}
  ${whoCard()}
  ${profileCards("purpose")}
  ${setCenterCard()}
  ${window.APP_PLATFORM ? `<a class="card pcard" id="me-page" href="#my-page"><span class="sp"><span class="kick">My page</span><span class="pl">How the community sees me</span><span class="muted small">What I added, liked and reposted, and who I follow</span></span>${svg("chev", 18)}</a>` : ""}
  <a class="card pcard" id="me-settings" href="#settings"><span class="sp"><span class="kick">Settings</span><span class="pl">Location, privacy, reminders and my data</span><span class="muted small">How the app works for me, and signing out</span></span>${svg("chev", 18)}</a>
  <section class="soft" id="me-care"><p class="kick" style="color:var(--ol800)">A Word of Care</p><p style="margin-top:6px">${esc(CARE.text)}</p></section>
  <p class="note">Entrusted Companion is an early test version built on the Qur’an and the book <i>Entrusted</i>. It is for reflection and study, not a scholar, therapist or doctor, and it can make mistakes. <a href="#terms">Terms, privacy and care</a></p>`;
};
document.addEventListener("click", async ev => {
  const b = ev.target.closest && ev.target.closest("[data-act^='set-']"); if (!b) return; const a = b.dataset.act, m = typeof SCL !== "undefined" ? SCL.me : null; if (!/^set-(vis|dm|find|fbanon)$/.test(a)) return; ev.preventDefault();
  if (a === "set-fbanon") { await Store.putProfile({ fbanon: !(S.profile && S.profile.fbanon) }); return; }
  if (!m) return;
  if (a === "set-vis") { const k = b.dataset.k; if (k === (m.vis || "public")) return; await setPrivacySave({ vis: k, ...(k !== "public" ? { ask: k === "followers" ? true : !!m.ask } : {}) }); }
  else if (a === "set-dm") { if (b.dataset.k !== (m.msg || "all")) await setPrivacySave({ msg: b.dataset.k }); }
  else if (a === "set-find") { if ((m.vis || "public") === "private") { toast("Your page is private, so nobody can find it. Open it first."); return; } await setPrivacySave({ find: m.find === false }); }
});

/* ================= the feedback page: each entry in its own box, said plainly ================= */
var FB_KIND = { talk: ["A talk I shared", "lecture"], prayer: ["A prayer I shared", "heart"], practice: ["A practice I shared", "leaf"], event: ["An event I shared", "days"], center: ["A center I recommended", "people"], who: ["A speaker or channel I recommended", "mic"], verse: ["A verse I shared", "quran"], book: ["From the book", "book"], chat: ["My reflection", "chat"], note: ["My note", "edit"], page: ["A page I shared", "scroll"], cause: ["A cause I shared", "heart"], serve: ["A way to serve I shared", "people"] };
function fbEntry(p, label) {
  const k = FB_KIND[p.kind] || FB_KIND.page, x = p.ref && typeof fdOf === "function" && p.kind !== "chat" && p.kind !== "note" ? fdOf(p.ref, p.kind, p.title, "") : null, title = p.title || (x && x.title && x.title !== "Open it in Entrusted" ? x.title : "") || (p.text ? "“" + clip(p.text, 110) + "”" : k[0]);
  const said = p.feedback || [];
  return `<article class="fbent pgfb" data-post="${esc(p.id)}" data-kind="${esc(p.kind || "")}"><a class="fbhead" href="#post-${esc(p.id)}"><span class="tth fdth text" style="width:44px;aspect-ratio:1">${x && x.shape !== "text" ? fdThumb(x, 1) : `<span class="ttile">${svg(k[1], 20, 1.6)}</span>`}</span><span class="sp" style="min-width:0"><span class="fdk">${esc(p.page.startsWith("u:") ? (p.own || p.kind === "chat" || p.kind === "note" ? k[0] : k[0].replace(/ I shared$/, " I reposted")) : "Recommended as " + label(p.page))}</span><span class="fdt cht" style="white-space:normal">${esc(title)}</span>${p.text && !title.includes(clip(p.text, 110)) ? `<span class="fbwords" style="display:block;color:var(--ink);font-size:14px;line-height:1.4;margin:2px 0">“${esc(clip(p.text, 150))}”</span>` : ""}<span class="fdmeta chm" style="white-space:normal">${esc([p.page.startsWith("u:") ? "On my page" : label(p.page), p.page.startsWith("u:") ? "seen by: " + String(socAudName(p.aud)).toLowerCase() : "", socWhen(p.at)].filter(Boolean).join(" · "))}</span></span>${svg("chev", 18)}</a>
    <div class="fbnums pgfbn"><div><b>${p.people}</b><span>${p.people === 1 ? "person opened it" : "people opened it"}</span></div><div><b>${p.likes}</b><span>${p.likes === 1 ? "like" : "likes"}</span></div><div><b>${p.replies}</b><span>${p.replies === 1 ? "reply" : "replies"}</span></div></div>
    ${said.length ? `<div class="fcol pgfbl" style="gap:8px"><p class="kick" style="color:var(--muted)">What people said · ${said.length}</p>${said.map(v => v.type === "like" ? `<div class="fbsaid"><p>${svg("tup", 13)} ${pgBy(v.by)} liked it <span class="muted">· ${esc(socWhen(v.at))}</span></p></div>` : `<div class="fbsaid"><p>“${esc(v.text)}”</p><p class="muted">${pgBy(v.by)} · ${esc(socWhen(v.at))}${v.private ? " · to you alone" : ""}</p></div>`).join("")}</div>` : `<p class="muted small" style="margin:0">No likes or replies yet.</p>`}
    ${p.ref ? `<a class="vref small" href="#${esc(p.ref)}" style="align-self:flex-start">Open what it points to</a>` : ""}</article>`;
}
fbAdminBlock = function () {
  if (!SCL.isAdmin) return ""; socAfbLoad(); const d = SCL.afb; if (!d) return `<section class="fbsec" id="fb-admin"><h2>What members told the Entrusted team</h2><p class="muted dots">Gathering what members said</p></section>`;
  const f = SCL.afbF || "new", list = d.list.filter(x => x.rating !== "hide" && (f === "all" || (f === "new" ? x.status !== "done" : x.rating === f))), n = d.list.filter(x => x.rating !== "hide" && x.status !== "done").length;
  return `<section class="fbsec" id="fb-admin"><h2>What members told the Entrusted team · ${n} to read</h2><p class="muted small fbnote">Only Entrusted admins see this part. Each box is one member’s feedback on a page of the app or on one of the Companion’s replies. It is private to the team.</p>
    <div class="chips" id="fb-af" role="radiogroup">${[["new", "To read"], ["down", "Problems"], ["up", "Helpful"], ["all", "All"]].map(([k, l]) => `<button class="chip${f === k ? " gold" : " out"}" role="radio" aria-checked="${f === k}" data-act="pg-af" data-k="${k}">${l}</button>`).join("")}</div>
    ${list.slice(0, 60).map(x => `<article class="fbent fbrow${x.status === "done" ? " prxhidden" : ""}" data-fb="${esc(x.id)}"><div class="row" style="gap:10px;align-items:flex-start"><span class="tth fdth text" style="width:40px;aspect-ratio:1"><span class="ttile">${svg(x.rating === "up" ? "tup" : "tdown", 18, 1.8)}</span></span><span class="sp" style="min-width:0"><span class="fdk">${x.rating === "up" ? "Helpful" : "A problem"}${x.category && x.rating !== "up" ? "" : ""}</span><span class="fdt cht" style="white-space:normal">${esc(x.category || (x.rating === "up" ? "Marked as helpful" : "Marked as a problem"))}</span><span class="fdmeta chm" style="white-space:normal">${esc(x.name || x.email || "A member")} · ${esc(socWhen(x.created_at))}</span></span></div>
      ${x.note ? `<div class="fbsaid"><p>“${esc(x.note)}”</p></div>` : ""}${x.excerpt ? `<p class="muted small" style="margin:0;overflow-wrap:anywhere"><b style="color:var(--ink)">About:</b> ${esc(clip(x.excerpt, 220))}</p>` : ""}
      <button class="mini" data-act="pg-afdone" data-id="${esc(x.id)}" data-on="${x.status === "done" ? 0 : 1}" style="align-self:flex-start">${x.status === "done" ? "Mark as to read" : svg("check", 12, 2.2) + " Mark as read"}</button></article>`).join("") || `<p class="empty" style="margin:0">Nothing here.</p>`}
    ${d.likes.length ? `<details class="qs card" id="fb-alikes"><summary>Likes and dislikes across the app · ${d.likes.length} entries</summary><div class="fcol" style="gap:6px;margin-top:10px">${d.likes.slice(0, 80).map(x => `<p class="small" style="margin:0"><a class="vref wrapok" href="#${esc(x.ref)}">${esc(x.label || x.ref)}</a> <span class="muted">· ${x.up} ${svg("tup", 12)} · ${x.down} ${svg("tdown", 12)}</span></p>`).join("")}</div></details>` : ""}</section>`;
};
viewMyFeedback = function () {
  if (!socApi()) return `<p class="empty">Feedback on what you share is kept in the published app, not in this preview.</p><a class="btn sec" href="#my-page">Back to My Page</a>`;
  if (SCL.me === undefined) socLoad();
  if (!SCL.fb) { socFbLoad(); return `<p class="muted dots">Gathering</p>`; } socFbLoad(); const f = SCL.fb, label = k => (k.startsWith("u:") ? "My page" : (f.pages.find(p => p.key === k) || {}).label || "A page I manage");
  if (typeof LEC !== "undefined" && !LEC && typeof lecLoad === "function") lecLoad();
  const mine = f.posts.filter(p => p.page.startsWith("u:")), pages = f.posts.filter(p => !p.page.startsWith("u:")), all = f.posts, ent = f.entries || [];
  return `<section class="card fcol" id="fb-top" style="gap:10px"><p class="kick">How what I shared was received</p><div class="st3"><div><b>${f.followers}</b><span>${f.followers === 1 ? "follower" : "followers"}</span><span class="k">${f.followers30} in 30 days</span></div><div><b>${mine.length}</b><span>on my page</span><span class="k">added and reposted</span></div><div><b>${all.reduce((a, p) => a + p.likes + p.replies, 0) + ent.length}</b><span>likes and replies</span><span class="k">in all</span></div></div>
      <button class="btn sec" id="fb-export" data-act="pg-export"${all.length || ent.length ? "" : " disabled"}>${svg("download", 16)} Export as a spreadsheet (CSV)</button>
      <p class="muted small" style="margin:0">Only you see this. A name is shown unless the feedback was given without one; who opened something is counted, never listed. A number here is information, never a measure of you.</p></section>
    <section class="fbsec" id="fb-posts"><h2 id="fb-h-mine">What I put on my page · ${mine.length}</h2><p class="muted small fbnote">Each box is one thing you added or reposted: what it is, who can see it, how many people opened it, and what they said.</p>
      ${mine.map(p => fbEntry(p, label)).join("") || `<p class="empty" style="margin:0">Nothing shared yet. What you add and repost is listed here with what people said of it.</p>`}</section>
    ${pages.length ? `<section class="fbsec" id="fb-pages"><h2 id="fb-h-pages">What the pages I manage recommended · ${pages.length}</h2><p class="muted small fbnote">Recommendations made in the name of a center, a speaker or a channel you manage.</p>${pages.map(p => fbEntry(p, label)).join("")}</section>` : ""}
    ${ent.length ? `<section class="fbsec" id="fb-entries"><h2 id="fb-h-entries">Likes on what my pages are credited with · ${ent.length}</h2><p class="muted small fbnote">A member liked or disliked a talk, an event or the page itself of a center, a speaker or a channel you manage.</p>${ent.map(x => `<article class="fbent" data-ref="${esc(x.ref)}"><div class="row" style="gap:10px;align-items:flex-start"><span class="tth fdth text" style="width:40px;aspect-ratio:1"><span class="ttile">${svg(x.rating === "up" ? "tup" : "tdown", 18, 1.8)}</span></span><span class="sp" style="min-width:0"><span class="fdk">${x.rating === "up" ? "A like" : "A dislike"} · ${esc(label(x.page))}</span><a class="fdt cht vref" href="#${esc(x.ref)}" style="white-space:normal;display:block">${esc(x.title || x.ref)}</a><span class="fdmeta chm" style="white-space:normal">${pgBy(x.by)} · ${esc(socWhen(x.at))}${x.category ? " · " + esc(x.category) : ""}</span></span></div>${x.note ? `<div class="fbsaid"><p>“${esc(x.note)}”</p></div>` : ""}</article>`).join("")}</section>` : ""}${fbAdminBlock()}`;
};

/* ================= Home: the coaching folded to one line, the actions, and the list of reflections with its bar ================= */
var HL = { q: "", f: "", old: 0, n: 30 };
var HL_F = [["", "All"], ["journal", "Journal"], ["asked", "Questions"], ["reflected", "Reflected"], ["community", "Community"], ["saved", "Saved"]];
function hlKind(e) { return typeof isJournal === "function" && isJournal(e) ? "journal" : e.mode ? "community" : e.kind === "question" || e.kind === "identity" ? "asked" : "journal"; }
function hlText(e) { return [e.title, e.text, (e.themes || []).join(" "), (e.ctx && e.ctx.label) || "", (e.thread || []).map(m => m.content || "").join(" ").slice(0, 6000)].join(" "); }
function homeList(ents, pins) {
  const h = fold(HL.q || "").trim(), f = HL.f, keep = e => (!f || (f === "reflected" ? !!e.reflected : f === "saved" ? !!e.saved : hlKind(e) === f)) && (!h || fold(hlText(e)).includes(h));
  const pool = (h || f ? ents.concat(pins) : ents).filter(keep).sort((a, b) => (HL.old ? a.created - b.created : b.created - a.created)), shown = pool.slice(0, HL.n);
  const counts = k => (k === "" ? ents.length + (h || f ? pins.length : 0) : ents.concat(pins).filter(e => (k === "reflected" ? !!e.reflected : k === "saved" ? !!e.saved : hlKind(e) === k)).length);
  return `<div class="home-list fcol" id="home-list" style="gap:12px"><div class="row" style="margin-top:4px"><h2 class="sp">Your reflections and chats</h2></div>
    ${ents.length + pins.length > 3 || h || f ? `<div class="ubar" id="hl-bar"><a class="uplus" id="hl-add" href="#write" aria-label="Start a new entry">${svg("plus", 24, 2.2)}</a><form class="lsearch" id="hl-search" role="search"><input id="hl-q" class="search" type="search" placeholder="Search my reflections and chats" value="${esc(HL.q)}" autocomplete="off" enterkeyhint="search" aria-label="Search my reflections and chats"><button class="btn sico" type="submit" aria-label="Search">${svg("search", 20, 2.2)}</button></form></div>
    <div class="row" id="hl-tools" style="gap:8px;align-items:center"><div class="chips sp" id="hl-f" role="radiogroup" aria-label="Kind of entry" style="min-width:0">${HL_F.filter(([k]) => !k || counts(k)).map(([k, l]) => `<button class="chip${f === k ? " gold" : " out"}" role="radio" aria-checked="${f === k}" data-act="hl-f" data-k="${k}">${l}</button>`).join("")}</div><button class="chip out" id="hl-sort" data-act="hl-sort" aria-label="Order: ${HL.old ? "oldest first" : "newest first"}. Tap to change" style="flex:none">${svg(HL.old ? "up" : "down", 13, 2.2)} ${HL.old ? "Oldest" : "Newest"}</button></div>` : ""}
    ${h || f ? `<p class="muted small" id="hl-found" style="margin:0">${pool.length} ${pool.length === 1 ? "entry" : "entries"}${h ? ` for “${esc(HL.q)}”` : ""}${f ? " · " + esc((HL_F.find(x => x[0] === f) || [])[1] || "") : ""} <button class="mini" data-act="hl-clear">Clear</button></p>` : ""}
    ${shown.length ? shown.map(entryRow).join("") : h || f ? `<p class="empty" id="hl-none">Nothing matches that.</p>` : pins.length ? "" : `<p class="empty">Your journal is empty. Write about today: what happened, what you’re grateful for, or what’s weighing on you. When you save, your Companion will read it and ask whether you’d like to reflect together.</p>`}
    ${pool.length > shown.length ? `<button class="btn sec" id="hl-more" data-act="hl-more">Show more</button>` : ""}</div>`;
}
/* Settings carries Share Entrusted itself and is not a page to rate: no feedback row or second share button under it, by either of its addresses */
var _pageFootT = pageFoot; pageFoot = function (r0) { return /^(settings|reminders)$/.test(String(r0 || "")) ? "" : _pageFootT(r0); };
/* on a wide screen the conversations sit in the left column: the same search, kinds and order there */
var _convListT = convList;
convList = function (r) {
  const cur = r.startsWith("entry-") ? r.slice(6) : "", h = fold(HL.q || "").trim(), f = HL.f;
  const all = S.entries.filter(e => !e.hidden && (!e.archived || e.id === cur));
  if (all.length <= 3 && !h && !f) return _convListT(r);
  const keep = e => (!f || (f === "reflected" ? !!e.reflected : f === "saved" ? !!e.saved : hlKind(e) === f)) && (!h || fold(hlText(e)).includes(h));
  const es = all.filter(keep).sort((a, b) => (HL.old ? a.created - b.created : b.created - a.created));
  const pins = h || f ? [] : es.filter(e => e.pinned), rest = h || f ? es : es.filter(e => !e.pinned);
  const when = t => { const d = new Date(t), now = new Date(); return d.toDateString() === now.toDateString() ? fmtTime(t) : d.toLocaleDateString(undefined, { month: "short", day: "numeric", year: d.getFullYear() === now.getFullYear() ? undefined : "numeric" }); };
  const row = e => `<a class="cv${e.id === cur ? " on" : ""}" href="#entry-${e.id}"${e.id === cur ? ' aria-current="page"' : ""}><span class="cv-t">${esc(e.title || firstWords(e.text || "") || "Untitled")}</span><span class="cv-d">${esc(when(e.created))}${e.thread && e.thread.length ? ` · ${e.thread.filter(m => !m.syn).length} messages` : ""}</span></a>`;
  const counts = k => all.filter(e => (k === "reflected" ? !!e.reflected : k === "saved" ? !!e.saved : hlKind(e) === k)).length;
  return `<div class="row" style="padding:2px 6px 8px"><p class="kick sp">Your conversations</p><a class="ib xs" href="#write" aria-label="New entry" title="New entry">${svg("plus", 16)}</a></div>
  <form class="cvsearch" id="cv-search" role="search"><input id="cv-q" class="search" type="search" placeholder="Search" value="${esc(HL.q)}" autocomplete="off" enterkeyhint="search" aria-label="Search my reflections and chats"><button class="btn sico sm" type="submit" aria-label="Search">${svg("search", 16, 2.2)}</button></form>
  <div class="cvchips" id="cv-f" role="radiogroup" aria-label="Kind of entry">${HL_F.filter(([k]) => !k || counts(k)).map(([k, l]) => `<button class="chip sm${f === k ? " gold" : " out"}" role="radio" aria-checked="${f === k}" data-act="hl-f" data-k="${k}">${l}</button>`).join("")}<button class="chip sm out" id="cv-sort" data-act="hl-sort" aria-label="Order: ${HL.old ? "oldest first" : "newest first"}. Tap to change">${svg(HL.old ? "up" : "down", 12, 2.2)} ${HL.old ? "Oldest" : "Newest"}</button></div>
  ${h || f ? `<p class="muted small" id="cv-found" style="padding:2px 12px 6px;margin:0">${es.length} ${es.length === 1 ? "entry" : "entries"} <button class="mini" data-act="hl-clear">Clear</button></p>` : ""}
  ${pins.length ? `<p class="cv-h">${svg("tack", 12)} Pinned</p>${pins.map(row).join("")}<p class="cv-h">Recent</p>` : ""}
  ${rest.length ? rest.map(row).join("") : pins.length ? "" : `<p class="muted small" id="cv-none" style="padding:8px 12px">Nothing matches that.</p>`}`;
};
document.addEventListener("submit", ev => { const f = ev.target; if (!f || f.id !== "cv-search") return; ev.preventDefault(); HL.q = ($("#cv-q").value || "").trim(); HL.n = 30; render(); });
document.addEventListener("input", ev => { const t = ev.target; if (t && t.id === "cv-q" && t.value === "" && HL.q) { HL.q = ""; render(); } });
/* today's faithful actions, on Home: the same record as before (a faithful response chosen in a reflection), named for what it asks */
function homeActions(ints) {
  if (!ints.length) return "";
  return `<section class="card" id="home-actions" aria-label="Today’s faithful actions"><div class="row" style="align-items:center"><p class="kick sp">Today’s faithful actions</p><a class="ladd" id="home-actions-all" href="#practices-actions">All my actions</a></div>
  ${ints.map(i => { const e = i.entryId ? S.entries.find(x => x.id === i.entryId) : null; return swipeWrap("int", i.id, null, `<div class="int"><span class="sp" style="font-size:15px"><b style="color:var(--ink)">${esc(i.kind)}.</b> ${esc(i.text)}${e ? ` <a class="vref small" href="#entry-${esc(e.id)}" data-why="${esc(e.id)}" style="white-space:nowrap">Why?</a>` : ""}</span>
  <button class="mini" data-act="int-done" data-id="${i.id}" aria-label="Done: ${esc(i.text)}">${svg("check", 16, 2.2)}</button>
  <button class="mini" data-act="int-later" data-id="${i.id}">Not yet</button></div>`, "action"); }).join("")}
  <p class="note" style="text-align:left;margin-top:6px">The faithful responses you chose in your reflections. No scores. If today didn’t allow it, return to it tomorrow. “Why?” opens the conversation it came from. Swipe left on one to delete it.</p></section>`;
}
homeRecs = function () {
  if (!S.loaded || (typeof welcomeNeeded === "function" && welcomeNeeded())) return "";
  if ((S.profile || {}).recHide === today()) return `<section class="card recfold" id="home-recs" data-folded="1" aria-label="Entrusted Coaching, closed for today"><p class="kick sp" style="display:flex;align-items:center;gap:6px">${svg("heart", 14)} Entrusted Coaching</p><button class="mini" data-act="rec-show" aria-expanded="false" aria-label="Open the coaching">${svg("down", 13, 2.2)} Open</button></section>`;
  if (typeof DIS !== "undefined" && !DIS && typeof disLoad === "function") disLoad();
  const r = entrustedRecs();
  if (typeof LEC !== "undefined" && !LEC && typeof lecLoad === "function") lecLoad();
  return `<section class="card fcol recs" id="home-recs" style="gap:8px" aria-label="Entrusted Coaching"><div class="row" style="align-items:center"><p class="kick sp" style="display:flex;align-items:center;gap:6px">${svg("heart", 14)} Entrusted Coaching</p><button class="mini" data-act="rec-fold" aria-expanded="true" aria-label="Close the coaching to one line for today">${svg("up", 13, 2.2)} Close</button></div>
    ${r.care ? "" : pickUpBlock()}
    ${recBlock(r, 5)}
    <div class="row" style="align-items:center;margin-top:2px"><a class="vref small sp" href="#coach">Today’s insights and activities</a></div>
    <p class="muted small">Drawn from your last entries and what you opened. A reflection for you to weigh, not a verdict on your heart.</p></section>`;
};
document.addEventListener("submit", ev => { const f = ev.target; if (!f || f.id !== "hl-search") return; ev.preventDefault(); HL.q = ($("#hl-q").value || "").trim(); HL.n = 30; render(); });
document.addEventListener("input", ev => { const t = ev.target; if (t && t.id === "hl-q" && t.value === "" && HL.q) { HL.q = ""; render(); } });
document.addEventListener("click", ev => {
  const b = ev.target.closest && ev.target.closest("[data-act^='hl-'],[data-act='rec-fold'],[data-act='rec-show']"); if (!b) return; ev.preventDefault(); const a = b.dataset.act;
  if (a === "hl-f") { HL.f = b.dataset.k || ""; HL.n = 30; render(); } else if (a === "hl-sort") { HL.old = HL.old ? 0 : 1; render(); } else if (a === "hl-more") { HL.n += 30; render(); } else if (a === "hl-clear") { HL.q = ""; HL.f = ""; render(); }
  else if (a === "rec-fold") Store.putProfile({ recHide: today() }).then(() => toast("Closed for today. It opens again tomorrow, and it is always under Streaks.")).catch(() => {});
  else if (a === "rec-show") Store.putProfile({ recHide: "" }).catch(() => {});
});

/* ================= the Members page: an Entrusted admin, a pause, a deletion ================= */
var ADMA = {};
function admAcctLoad(id, force) { const P = socApi(); if (!P) return; const st = ADMA[id]; if (st && (st.busy || (!force && st.d))) return; ADMA[id] = { ...(st || {}), busy: 1 };
  P.api("GET", "/api/admin/members/" + encodeURIComponent(id) + "/account").then(d => { ADMA[id] = { d }; if (route().startsWith("admin-member-")) render(); }).catch(() => { ADMA[id] = { d: null, err: 1 }; }); }
function admAcctCard(id, m) {
  const st = ADMA[id]; if (!st || (!st.d && !st.err)) { admAcctLoad(id); return ""; } const d = st.d; if (!d) return ""; const c = d.can || {}, del = st.del, email = m.email || "";
  const line = d.admin ? "An Entrusted admin" : "A member"; let body;
  if (c.self) body = `<p class="muted small" id="adm-acct-self" style="margin:0">This is your own account. Another admin has to change it.</p>`;
  else if (c.owner) body = `<p class="muted small" id="adm-acct-owner" style="margin:0">One of the app’s owners, named in the app’s own settings. It cannot be changed from here.</p>`;
  else body = `<div class="fcol" style="gap:10px">
      ${c.role ? (d.admin ? `<button class="btn sec" id="adm-role" data-act="adm-acct" data-id="${esc(id)}" data-k="member"${st.busy ? " disabled" : ""}>Remove from the Entrusted admins</button>` : `<button class="btn sec" id="adm-role" data-act="adm-acct" data-id="${esc(id)}" data-k="admin"${st.busy ? " disabled" : ""}>${svg("people", 16)} Make an Entrusted admin</button><p class="muted small" style="margin:-4px 0 0">An admin reviews what members ask to publish, manages any center’s page, and opens this Members page. They cannot read anyone’s journal, conversations or messages.</p>`) : `<p class="muted small" id="adm-norole" style="margin:0">Only an owner of the app can make or remove an admin, or delete an account.</p>`}
      ${c.pause ? `<button class="btn sec" id="adm-pause" data-act="adm-acct" data-id="${esc(id)}" data-k="${d.disabled ? "resume" : "pause"}"${st.busy ? " disabled" : ""}>${d.disabled ? "Open the account again" : "Pause the account"}</button><p class="muted small" style="margin:-4px 0 0">${d.disabled ? "Paused: they cannot sign in. Nothing of theirs was removed." : "They cannot sign in until it is opened again. Nothing of theirs is removed, and their page stops opening for others only if you also make it private above."}</p>` : ""}
      ${c.del ? (del ? `<div class="soft fcol" id="adm-delbox" style="gap:8px"><p class="small" style="margin:0"><b style="color:#8a2b1f">This cannot be undone.</b> The account and everything kept under it are removed: their journal, their page and posts, their messages, their follows. ${email ? `Type their email, <b>${esc(email)}</b>, to confirm.` : "Type DELETE to confirm."}</p><input id="adm-delconfirm" class="fi" autocomplete="off" autocapitalize="none" spellcheck="false" placeholder="${esc(email || "DELETE")}" aria-label="Type to confirm the deletion"><div class="row" style="gap:8px"><button class="btn sec sp" data-act="adm-del-x" data-id="${esc(id)}">Cancel</button><button class="btn sp" id="adm-delgo" data-act="adm-acct" data-id="${esc(id)}" data-k="delete" style="background:#8a2b1f"${st.busy ? " disabled" : ""}>Delete the account</button></div></div>` : `<button class="btn ghost" id="adm-del" data-act="adm-del" data-id="${esc(id)}" style="color:#8a2b1f">Delete the account…</button>`) : ""}</div>`;
  return `<section class="card fcol" id="adm-acct" data-admin="${d.admin ? 1 : 0}" data-paused="${d.disabled ? 1 : 0}" style="gap:10px"><p class="kick">The account</p><p class="small" id="adm-acct-line" style="margin:0"><b style="color:var(--ink)">${line}</b>${d.disabled ? " · paused" : ""}</p>${st.msg ? `<p class="small" id="adm-acct-msg" role="alert" style="color:#8a2b1f;margin:0">${esc(st.msg)}</p>` : ""}${body}
    <p class="muted small" style="margin:0">Each of these is written to the log on this page with your name.${c.self || c.owner ? "" : " A member made an admin, or opened again, is told in their Notifications."}</p></section>`;
}
var _viewAdminMemberT = viewAdminMember;
viewAdminMember = function (id) { const h = _viewAdminMemberT(id), st = typeof ADM !== "undefined" ? ADM.one[id] : null, m = st && st.d; if (!m || !admOn()) return h;
  const card = admAcctCard(id, m), at = h.indexOf('<section class="card fcol" id="adm-log"'); return at >= 0 ? h.slice(0, at) + card + h.slice(at) : h + card; };
document.addEventListener("click", async ev => {
  const b = ev.target.closest && ev.target.closest("[data-act='adm-acct'],[data-act='adm-del'],[data-act='adm-del-x']"); if (!b) return; ev.preventDefault(); const a = b.dataset.act, id = b.dataset.id, st = ADMA[id] || (ADMA[id] = {}), P = socApi();
  if (a === "adm-del") { st.del = 1; st.msg = ""; render(); const el = $("#adm-delconfirm"); if (el) el.focus(); return; }
  if (a === "adm-del-x") { st.del = 0; st.msg = ""; render(); return; }
  const k = b.dataset.k, confirm = k === "delete" ? (($("#adm-delconfirm") || {}).value || "") : ""; st.busy = 1; st.msg = ""; render();
  try { const d = await P.api("POST", "/api/admin/members/" + encodeURIComponent(id) + "/account", { action: k, confirm });
    if (d.deleted) { delete ADMA[id]; if (typeof ADM !== "undefined") { delete ADM.one[id]; ADM.list = null; } toast("The account was deleted."); location.hash = "#admin-members"; return; }
    ADMA[id] = { d }; if (typeof ADM !== "undefined") { delete ADM.one[id]; ADM.list = null; if (typeof admOneLoad === "function") admOneLoad(id, true); }
    toast(k === "admin" ? "They are an Entrusted admin now, and were told." : k === "member" ? "No longer an Entrusted admin." : k === "pause" ? "The account is paused." : "The account is open again."); }
  catch (e) { st.busy = 0; st.msg = (e && e.message) || "That didn’t go through."; }
  render();
});

/* ================= reflections members shared, found inside Talks ================= */
/* a search in Talks also looks through what members shared with everyone: their reflections and notes, and what each was about */
function tdReflText(p) { const sn = p.snap || {}; return [p.title, p.text, p.sub, p.by && p.by.name, sn.about && sn.about.title, (sn.messages || []).map(m => m.content || "").join(" ").slice(0, 8000)].join(" "); }
function tdReflRows(q) {
  if (typeof socApi !== "function" || !socApi() || typeof fdComLoad !== "function") return ""; fdComLoad(); if (!FD.com) return "";
  const ws = fold(q || "").split(/\s+/).filter(w => w.length > 1); if (!ws.length) return "";
  const hits = FD.com.filter(p => (p.kind === "chat" || p.kind === "note") && (h => ws.every(w => h.includes(w)))(fold(tdReflText(p)))); if (!hits.length) return "";
  return `<section class="fbsec" id="l-refl"><p class="kick">Reflections members shared · ${hits.length}</p><p class="muted small fbnote" style="margin:0 2px">Members’ own words, shared by them with everyone on Entrusted. Nobody has reviewed them.</p><div class="fdfeed" id="l-refllist">${hits.slice(0, 12).map(p => fdPostCard(p, { author: 1, self: false })).join("")}</div>${hits.length > 12 ? `<button class="mini" data-act="tf-pub" data-k="mem" style="align-self:flex-start">See all in From members</button>` : ""}</section>`;
}
var _folSearchRowsT = typeof folSearchRows === "function" ? folSearchRows : null;
if (_folSearchRowsT) folSearchRows = function (q, id) { return _folSearchRowsT(q, id) + (!id && /^lectures/.test(route()) ? tdReflRows(q) : ""); };
/* From members searches the whole of a reflection, and what it was about */
fdCommunity = function (q) {
  if (typeof socApi !== "function" || !socApi()) return `<p class="empty" id="l-members">What members share is in the published app, not in this preview.</p>`; fdComLoad();
  if (!FD.com) return `<p class="muted dots" id="l-members">Opening</p>`; const ws = fold(q || "").split(/\s+/).filter(w => w.length > 1), k = FD.ck || "", all = FD.com.filter(p => p.kind !== "prayer"), list = all.filter(p => (!k || (k === "talk" ? p.kind === "talk" : p.kind !== "talk")) && (!ws.length || (h => ws.every(w => h.includes(w)))(fold(tdReflText(p)))));
  const asList = fdView("members") === "list";
  return `<div class="row" id="l-memhead" style="gap:8px;align-items:center"><div class="chips sp" role="radiogroup" aria-label="What members shared">${[["", "All"], ["talk", "Talks"], ["words", "Reflections and notes"]].map(([v, l]) => `<button class="chip${k === v ? " gold" : " out"}" role="radio" aria-checked="${k === v}" data-act="fd-ck" data-v="${v}">${l}</button>`).join("")}</div>${fdViewBar("members", "l-memview")}</div>
    <p class="muted small" id="l-memnote" style="margin:0">Shared by members with everyone on Entrusted: their own finds and their own words, with what each reflection was about. They are not the Entrusted team’s listing, nor a center’s or a speaker’s recommendation, and nobody has reviewed them.</p>
    <div class="fdfeed${asList ? " list" : ""}" id="l-members" data-view="${asList ? "list" : "grid"}">${list.map(p => fdPostCard(p, { author: 1, list: asList, self: false })).join("") || `<p class="empty">${all.length ? "Nothing here matches that." : "No member has shared a talk or a reflection with everyone yet. Add a talk and choose “Everyone on Entrusted”, or share a reflection from a conversation."}</p>`}</div>`;
};

/* ---------- routes and wiring ---------- */
var _gaExtraPageT = gaExtraPage;
gaExtraPage = function (r) {
  if (r === "settings" || r === "reminders") return ["Settings", "#chat", "", viewSettings()];
  return _gaExtraPageT(r);
};
function wireTidy(r) {
  if (r === "reminders" && wireTidy.at !== r) setTimeout(() => { const el = document.getElementById("set-h-remind"); if (el && route() === "reminders") el.scrollIntoView({ block: "start" }); }, 30);
  if (r === "settings" || r === "reminders") { if (typeof socApi === "function" && socApi() && typeof SCL !== "undefined" && SCL.me === undefined) socLoad(); }
  if (/^lectures/.test(r) && typeof LECS !== "undefined" && LECS.q && typeof fdComLoad === "function" && typeof socApi === "function" && socApi()) fdComLoad();
  wireTidy.at = r;
}
