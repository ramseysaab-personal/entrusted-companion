/* ---- Dec 30 2026: the Search module holds Folders (Search, My Life, My Folders); the Appendix lives in the Guide ----
   Ramsey, Dec 30 2026: "Let's combine the folder and search modules as one module. Let's remove the folder icon on top. That will give
   it more real estate in the head for the header title." "Search (exactly like you have it except it sits under the module tab headers).
   Add the subsection under top header row to highlight that they can chat to find: 'NOT WHAT YOU WERE LOOKING FOR?' Then place the
   search input field with all the chips as you have it." "My Life (exactly as you have it)." "My Folders (combine Bookmarks and My
   Folders into one)… Add Practices in the bookmarks you can bookmark/Save." */
var HUB_SEG = [["search", "Search"], ["folders", "My Life"], ["folders-mine", "My Folders"]];
var hubSeg = cur => seg(HUB_SEG, cur, "s3");
var HUB = { inView: false, strong: false };
SEG_SUB.search = "Search everything, or ask your Companion to find it";
SEG_SUB.folders = "My life: what I wrote, kept and follow";
SEG_SUB["folders-mine"] = "My folders and bookmarks";
SEG_SUB["folders-marks"] = SEG_SUB["folders-mine"];

/* the chat that finds things sits first, under the tabs; with no close match it says so */
function hubAsk(q, strong) {
  const p = q ? `Help me find this: “${q}”. Which verses of the Qur’an, or which part of the book, speak to it?` : "Help me find this: ";
  return `<article class="card fcol hubask" id="s-askcard" style="gap:8px${strong ? ";border-color:var(--ol600)" : ""}"><p class="kick">${strong ? "Nothing close yet" : "Not what you were looking for?"}</p>
    <p class="small">${strong ? "Search could not find a close match for those words. " : ""}Ask your Companion as a question. It can look for the meaning, quote the verse and tell you where it is.</p>
    <button class="btn${strong ? "" : " sec"}" data-act="s-ask" data-p="${esc(p)}">${svg("chat", 16)} Ask your Companion to find it</button></article>`;
}
var _searchAskH = searchAsk;
searchAsk = function (q, strong) { if (HUB.inView) { if (strong) HUB.strong = true; return ""; } return _searchAskH(q, strong); };
var _viewSearchH = viewSearch;
viewSearch = function () {
  HUB.inView = true; HUB.strong = false; let h = "";
  try { h = _viewSearchH(); } finally { HUB.inView = false; }
  h = h.replace(/<a class="card" href="#appendix"[\s\S]*?<\/a>/, ""); /* the Appendix card moved to Entrusted → Guide */
  return hubSeg("search") + hubAsk(S.sq ? S.sq.q : "", HUB.strong) + h;
};

/* ---------- Folders: My Life as it was; Bookmarks and My Folders are one page ---------- */
FSTD.prx = { sec: 2, dom: 1, name: "Practices", icon: "hand" };
{ /* Practices sits right after Prayers in the bookmarks list */
  const o = {}; for (const [k, v] of Object.entries(FSTD)) { if (k === "prx") continue; o[k] = v; if (k === "prayer") o.prx = FSTD.prx; }
  for (const k of Object.keys(FSTD)) delete FSTD[k]; Object.assign(FSTD, o);
}
var hubIsPrx = m => /^practice-/.test(String((m && m.r) || ""));
var _fMarksH = fMarks;
fMarks = function (key) {
  if (key === "prx") return fMarksAll().filter(hubIsPrx);
  if (key === "prayer+") return _fMarksH("prayer"); /* My Worship lists the saved prayers and the saved practices together */
  const ms = _fMarksH(key); return key === "prayer" ? ms.filter(m => !hubIsPrx(m)) : ms;
};
var _fDomainH = fDomain;
fDomain = function (e) { const k = e && e.ctx && e.ctx.kind; if (k === "practice") return "prx"; return _fDomainH(e); };
if (typeof fMarkType === "function") { var _fMarkTypeH = fMarkType; fMarkType = function (m) { return hubIsPrx(m) ? [53, "Practices"] : _fMarkTypeH(m); }; }

var _viewFoldersH = viewFolders;
viewFolders = function (r) {
  r = r === "folders-marks" ? "folders-mine" : r || "folders";
  const std = sec => Object.entries(FSTD).filter(([, f]) => f.sec === sec);
  if (r === "folders") {
    return `${hubSeg("folders")}<p class="muted" id="fold-lead" style="font-size:15px">Everything you have written and kept about your own life. Come back here to find it.</p>
    <section class="card fls" aria-label="My Life"><p class="kick">My Life</p>${std(1).map(([k, f]) => fHomeRow(k, f.name, f.icon)).join("")}</section>`;
  }
  const mine = fUserSorted(), manual = S.profile.fsort === "manual";
  return `${hubSeg("folders-mine")}<p class="muted" id="fold-lead" style="font-size:15px">Your bookmarks by where they live in the app, then your own folders and what you saved for later.</p>
  <section class="card fls" id="fold-marks" aria-label="Listening, reading, reflections, questions and bookmarks"><p class="kick">Listening, Reading, Reflections, Questions and Bookmarks</p>${std(2).map(([k, f]) => fHomeRow(k, f.name, f.icon)).join("")}</section>
  <section class="card fls" id="fold-mine" aria-label="My Folders"><div class="row" style="align-items:center"><p class="kick sp">My Folders</p>${mine.length > 1 ? `<button class="mini" data-act="f-fsort" aria-label="Sort my folders">${svg("sort", 14)} ${manual ? "Manual order" : "Newest first"}</button>` : ""}</div>
    ${fHomeRow("saved", FSTD.saved.name, "bookmark")}
    ${mine.map((f, i) => `<div class="row fl-u">${fHomeRow("f-" + f.id, f.name, "folder", f.pinned ? `<span class="fl-pin" aria-label="Pinned">${svg("tack", 13)}</span>` : "")}${manual ? `<button class="ib xs" data-act="f-fmove" data-f="${f.id}" data-d="-1" aria-label="Move ${esc(f.name)} up"${i === 0 || !!mine[i - 1].pinned !== !!f.pinned ? " disabled" : ""}>${svg("up", 16)}</button><button class="ib xs" data-act="f-fmove" data-f="${f.id}" data-d="1" aria-label="Move ${esc(f.name)} down"${i === mine.length - 1 || !!mine[i + 1].pinned !== !!f.pinned ? " disabled" : ""}>${svg("down", 16)}</button>` : ""}<button class="ib xs" data-act="f-menu" data-f="${f.id}" aria-label="Rename, pin or delete ${esc(f.name)}">${svg("dots", 16)}</button></div>`).join("")}
    <button class="fl-row fl-new" data-act="f-new"><span class="fl-ic">${svg("plus", 18)}</span><span class="sp fl-n">New folder</span></button>
    ${fHomeRow("archived", FSTD.archived.name, "archive")}
  </section>`;
};

/* ---------- the Appendix, under Entrusted → Guide ("Entrusted Living Appendix of Concepts"), with a search of its own ---------- */
var APS = { q: "", f: "" };
var APS_F = [["", "All"], ["glossary", "Terms"], ["visuals", "Visuals"], ["frameworks", "Frameworks"], ["sources", "Sources"]];
function apFound() {
  const q = APS.q.trim(), fq = fold(q); if (fq.length < 2) return null;
  const terms = GLOSS.filter(g => fold(g.t).includes(fq)).concat(GLOSS.filter(g => !fold(g.t).includes(fq) && fold(g.d + " " + (g.s || "") + " " + g.g).includes(fq)));
  const pages = APPX.filter(p => fold(p.title + " " + (p.pic || "")).includes(fq)).concat(APPX.filter(p => !fold(p.title + " " + (p.pic || "")).includes(fq) && fold(apText(p)).includes(fq)));
  return { terms, pages };
}
function apSearchBar() {
  return `<form id="ap-search" class="ubar" role="search"><label for="ap-q" style="position:absolute;left:-9999px">Search the appendix</label><input id="ap-q" class="search sp" type="search" enterkeyhint="search" placeholder="Find a term, a picture or a framework" value="${esc(APS.q)}" autocomplete="off" style="min-width:0"><button class="btn sico" type="submit" aria-label="Search">${svg("search", 20, 2.2)}</button></form>`;
}
var _viewAppendixH = viewAppendix;
viewAppendix = function (tab) {
  const head = `<div id="ap-head"><p class="kick">Entrusted Living Appendix of Concepts</p><p class="muted small" style="margin-top:2px">The book’s terms, pictures, frameworks and sources, to look up while you read.</p></div>${apSearchBar()}`;
  const found = apFound();
  if (!found) { const h = _viewAppendixH(tab), m = /^\s*<nav class="seg[^"]*"[\s\S]*?<\/nav>/.exec(h); return head + (m ? `<div id="ap-tabs">${m[0]}</div>` + h.slice(m[0].length) : h); }
  const f = APS.f, on = k => !f || f === k, terms = on("glossary") ? found.terms : [], pages = found.pages.filter(p => on(p.sec)), n = terms.length + pages.length;
  const cnt = k => (k === "" ? found.terms.length + found.pages.length : k === "glossary" ? found.terms.length : found.pages.filter(p => p.sec === k).length);
  return `${head}<div class="chips" id="ap-f" role="group" aria-label="Which part">${APS_F.map(([k, l]) => `<button class="chip" data-act="ap-f" data-k="${k}" aria-pressed="${f === k}">${l} · ${cnt(k)}</button>`).join("")}<button class="chip" data-act="ap-clear" id="ap-clear">${svg("x", 13)} Clear</button></div>
  ${n ? "" : `<p class="muted" id="ap-none">Nothing in the appendix matches “${esc(APS.q.trim())}”${f ? " in this part" : ""}. Try a shorter word, or ask your Companion.</p><button class="chip" style="align-self:flex-start" data-act="writeprompt" data-p="${esc("What does the book mean by “" + APS.q.trim() + "”? ")}">${svg("chat", 13)} Ask your Companion about it</button>`}
  ${terms.length ? `<section id="ap-terms"><h2 class="kick" style="color:var(--muted)">Terms · ${terms.length}</h2>${terms.slice(0, 60).map((g, i) => glossItem(g, i === 0 && terms.length < 4)).join("")}</section>` : ""}
  ${pages.length ? `<section id="ap-pages"><h2 class="kick" style="color:var(--muted)">Pages · ${pages.length}</h2>${pages.map(p => apRow(p, AP_ONE[p.sec])).join("")}</section>` : ""}`;
};
/* the Guide lists it under the book request, above Day 0 */
var _viewBookH = viewBook;
viewBook = function () {
  const h = _viewBookH(), i = h.indexOf('<a class="day');
  const card = `<a class="card" id="b-appx" href="#appendix" style="display:flex;align-items:center;gap:12px;text-decoration:none;color:inherit"><span class="apth">${svg("scroll", 20)}</span><span class="sp" style="min-width:0"><span class="kick">Entrusted Living Appendix of Concepts</span><br><b style="color:var(--ink);font-size:17px">Glossary, Visuals, Frameworks, Sources</b><br><span class="muted small">${GLOSS.length} terms, ${apIn("visuals").length} visuals, ${apIn("frameworks").length} frameworks, and where the book’s teaching comes from</span></span>${svg("chev", 18)}</a>`;
  return i < 0 ? h + card : h.slice(0, i) + card + "\n  " + h.slice(i);
};
document.addEventListener("submit", ev => { if (ev.target && ev.target.id === "ap-search") { ev.preventDefault(); const i = document.getElementById("ap-q"); APS.q = i ? i.value : ""; APS.f = ""; if (i) i.blur(); render(); } });
document.addEventListener("click", ev => {
  const b = ev.target.closest && ev.target.closest("[data-act=ap-f],[data-act=ap-clear]"); if (!b) return; ev.preventDefault();
  if (b.dataset.act === "ap-clear") { APS.q = ""; APS.f = ""; } else APS.f = b.dataset.k || "";
  render();
});
