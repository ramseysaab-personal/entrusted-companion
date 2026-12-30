/* ================= Folders =================
   One place to come back to: everything a person has written, asked, saved and uploaded, filed.
   1. Standard folders (cannot be changed) are worked out from what already exists:
        My Life: journal entries, gratitude lists, self-awareness, tasks, intentions, media, My Community and Events,
        My Giving and Charity (both moved here on Dec 22 2026), My Streaks (a link to the streaks page), and My Pins
        (everything pinned anywhere in the app: chats, pages and verses; Ramsey asked for My Pins last).
        Listening, reading, reflections, questions and bookmarks: Qur'an (opens My Qur'an), Talks, Lectures, Podcasts (opens My
        Talks), the book, virtues, diseases of the heart, prayers.
        `dom` marks a folder that is worked out from where a chat was written or what kind of page was bookmarked.
   2. My Folders: Saved for Later, the person's own folders, Archived Chats.
      A chat sits in one folder at a time (e.folder). Study pages can be bookmarked (S.profile.marks).
   3. Inside a folder, chats are sorted by last updated (pinned first) or in a manual order.
   Stored on the profile: folders [{id,name,created,pinned}], fsort ("date"|"manual"), csort {key: mode},
   corder {key: [entry ids]}, marks [{r,kind,label,at,folder}]. Stored on an entry: folder, filedAt, archived. */
var FSTD = {
  journal: { sec: 1, name: "Journal Entries", icon: "edit" },
  gratitude: { sec: 1, name: "My Gratitude Lists", icon: "leaf" },
  aware: { sec: 1, name: "Self-Awareness", icon: "spark" },
  tasks: { sec: 1, name: "My Tasks", icon: "check" },
  intent: { sec: 1, name: "My Actions", icon: "flag" },
  media: { sec: 1, name: "My Media and Images", icon: "image" },
  community: { sec: 1, dom: 1, name: "My Saved Events Searches", icon: "people" },
  giving: { sec: 1, dom: 1, name: "My Saved Charity Searches", icon: "heart" },
  /* My Playlists left My Life on Dec 29 2026 (night): "It’s connected to the Talk entry right now, so let’s remove it for now". The page #playlists and My Talks keep them. */
  practices: { sec: 1, name: "My Intended Worship, Prayers & Practices", icon: "hand", href: "prayers-my" }, /* opens My Worship, which holds them (Dec 25 2026; renamed Dec 29 2026, night) */
  fcenters: { sec: 1, name: "My Followed Religious and Community Centers", icon: "people", href: "centers-mine" }, /* Dec 26 2026: the finder, on the centers I follow */
  fwho: { sec: 1, name: "My Followed Speakers, Channels, Publishers", icon: "mic", href: "following" },
  feedback: { sec: 1, name: "My Feedback and Analytics", icon: "pulse", href: "my-feedback" }, /* Dec 28 2026: "Place that in the Folder module, My Talks Module and link that in the feedback notifications" */
  streaks: { sec: 1, name: "My Streaks and Prayer Beads", icon: "days", href: "streaks" }, /* opens the streaks page, not a folder */
  pins: { sec: 1, name: "My Pins", icon: "tack" },
  quran: { sec: 2, dom: 1, name: "Qur’an", icon: "quran", href: "quran-my" }, /* opens the My Qur’an tab of the Qur’an module, which holds all of it (Ramsey, Dec 21 2026) */
  lectures: { sec: 2, dom: 1, name: "Talks, Podcasts, Links, Other Content", icon: "lecture", href: "lectures-my" }, /* opens My Talks, exactly as the Qur’an folder opens My Qur’an (Dec 22 2026; "so it's clear") */
  book: { sec: 2, dom: 1, name: "Entrusted Book", icon: "book" },
  virtues: { sec: 2, dom: 1, name: "Virtues", icon: "leaf" },
  diseases: { sec: 2, dom: 1, name: "Diseases of the Heart", icon: "pulse" },
  prayer: { sec: 2, dom: 1, name: "Prayers, Remembrance, and Meditations", icon: "bulb" },
  saved: { sec: 3, name: "Saved for Later (not in folder)", icon: "bookmark" }, /* Dec 23 2026: what was saved and has not been filed; a thing put in a folder leaves this list */
  archived: { sec: 3, name: "Archived Chats", icon: "archive" }
};
var fUser = () => S.profile.folders || [];
var fGet = id => fUser().find(f => f.id === id);
var fName = key => FSTD[key] ? FSTD[key].name : (fGet(String(key).slice(2)) || {}).name || "Folder";
var fUpd = e => e.updated || e.created || 0;
var fLive = () => S.entries.filter(e => !e.archived);
var fMarksAll = () => S.profile.marks || [];
/* which standard folder a chat belongs to, from the page it was written on */
function fDomain(e) {
  if (e.mode === "local") return "community";
  if (e.mode === "give" || e.mode === "serve") return "giving";
  const k = e.ctx && e.ctx.kind;
  if (k === "center") return "community";
  if (/^(verse|surah|study|quran)$/.test(k)) return "quran";
  if (/^(day|book|truth)$/.test(k)) return "book";
  if (k === "virtue" || k === "sound") return "virtues";
  if (k === "disease") return "diseases";
  if (k === "prayer") return "prayer";
  if (k === "lecture") return "lectures";
  const t = String(e.text || "");
  if (/^What does the Qur.an say about/i.test(t)) return "quran";
  if (/^What does (Entrusted|the book) /i.test(t)) return "book";
  return "";
}
function fEntries(key) {
  if (key === "archived") return S.entries.filter(e => e.archived);
  const es = fLive();
  if (key === "journal") return es.filter(isJournal);
  if (key === "saved") return es.filter(e => e.saved && !e.folder);
  if (key === "pins") return es.filter(e => e.pinned);
  if (FSTD[key] && FSTD[key].dom) return es.filter(e => fDomain(e) === key);
  if (String(key).startsWith("f-")) return es.filter(e => e.folder === key.slice(2));
  return [];
}
function fMarks(key) {
  const ms = fMarksAll();
  if (key === "saved") return ms.filter(m => !m.folder);
  if (key === "pins") return ms.filter(m => m.pinned);
  if (FSTD[key] && FSTD[key].dom) return ms.filter(m => m.kind === key);
  if (String(key).startsWith("f-")) return ms.filter(m => m.folder === key.slice(2));
  return [];
}
function fSteps(keys) { const out = []; for (const e of fLive()) for (const m of e.thread || []) if (m.role === "user" && keys.includes(m.step)) out.push({ e, m }); return out.sort((a, b) => b.m.t - a.m.t); }
function fPhotos() { const out = []; for (const e of fLive()) (e.photos || []).forEach((p, i) => out.push({ e, p, i })); return out.sort((a, b) => b.e.created - a.e.created); }
function fTaskCount() { let n = 0; for (const e of fLive()) n += (e.tasks || []).filter(t => !t.done).length; return n; }
function fCount(key) {
  if (key === "gratitude") return fSteps(["gratitude"]).length;
  if (key === "aware") return fSteps(["aware", "character"]).length;
  if (key === "tasks") { const n = fTaskCount(); return n ? n + " open" : ""; }
  if (key === "intent") { const n = S.intentions.filter(i => i.status === "open").length; return n ? n + " open" : ""; }
  if (key === "media") return fPhotos().length;
  if (key === "playlists") return ((S.profile && S.profile.lists) || []).length || "";
  if (key === "streaks" || key === "fcenters" || key === "fwho" || key === "feedback") return ""; /* its name, "My Streaks and Prayer Beads", needs the whole line on a phone */
  return fEntries(key).length + fMarks(key).length + (typeof vIn === "function" ? vIn(key).length : 0);
}
var fSortMode = key => (S.profile.csort || {})[key] === "manual" ? "manual" : "date";
function fSorted(key, es) {
  if (fSortMode(key) === "manual") {
    const ord = (S.profile.corder || {})[key] || [];
    return es.slice().sort((a, b) => { const ia = ord.indexOf(a.id), ib = ord.indexOf(b.id); return ia < 0 && ib < 0 ? fUpd(b) - fUpd(a) : ia < 0 ? -1 : ib < 0 ? 1 : ia - ib; });
  }
  return es.slice().sort((a, b) => (!!b.pinned - !!a.pinned) || fUpd(b) - fUpd(a));
}
var fLast = f => Math.max(f.created || 0, ...S.entries.filter(e => e.folder === f.id).map(e => e.filedAt || 0), ...fMarksAll().filter(m => m.folder === f.id).map(m => m.filedAt || 0), ...(typeof vSaved === "function" ? vSaved() : []).filter(v => v.folder === f.id).map(v => v.filedAt || 0));
function fUserSorted() {
  const fs = fUser().slice();
  if (S.profile.fsort !== "manual") fs.sort((a, b) => fLast(b) - fLast(a));
  return fs.sort((a, b) => !!b.pinned - !!a.pinned);
}
var fShort = t => new Date(t).toLocaleDateString(undefined, { month: "short", day: "numeric", year: new Date(t).getFullYear() === new Date().getFullYear() ? undefined : "numeric" });
var fSnip = (t, n = 120) => { t = String(t || "").replace(/^\s*(?:#{1,2}\s+|(?:[-*•]\s+)?\[( |x|X)\]\s+|[-*•]\s+|\d+[.)]\s+)/gm, "").replace(/\*\*/g, "").replace(/\s+/g, " ").trim(); return t.length > n ? t.slice(0, n - 1) + "…" : t; };

/* ---------- the Folders home ---------- */
function fHomeRow(key, name, icon, extra) {
  const c = fCount(key), to = FSTD[key] && FSTD[key].href ? FSTD[key].href : "folder-" + key;
  return `<a class="fl-row" href="#${to}"><span class="fl-ic">${svg(icon, 18)}</span><span class="sp fl-n">${esc(name)}</span>${extra || ""}${c ? `<span class="fl-c">${esc(String(c))}</span>` : ""}${svg("chev", 16)}</a>`;
}
var FOLD_SEG = [["folders", "My Life"], ["folders-marks", "Bookmarks"], ["folders-mine", "My Folders"]];
function viewFolders(r) {
  r = r || "folders";
  const std = sec => Object.entries(FSTD).filter(([, f]) => f.sec === sec);
  const mine = fUserSorted(), manual = S.profile.fsort === "manual";
  /* Dec 25 2026 (late): "On the folders module, split it into three sub modules. 1. My Life 2. Bookmarks 3. My Folders" */
  const tab = r === "folders-marks" ? "marks" : r === "folders-mine" ? "mine" : "life";
  return `${seg(FOLD_SEG, r === "folders-marks" || r === "folders-mine" ? r : "folders", "s3")}<p class="muted" id="fold-lead" style="font-size:15px">${tab === "life" ? "Everything you have written and kept about your own life. Come back here to find it." : tab === "marks" ? "What you listened to, read, reflected on, asked and bookmarked, by where it lives in the app." : "Saved for later, the folders you made, and what you archived."}</p>
  ${tab === "life" ? `<section class="card fls" aria-label="My Life"><p class="kick">My Life</p>${std(1).map(([k, f]) => fHomeRow(k, f.name, f.icon)).join("")}</section>` : tab === "marks" ? `<section class="card fls" aria-label="Listening, reading, reflections, questions and bookmarks"><p class="kick">Listening, Reading, Reflections, Questions and Bookmarks</p>${std(2).map(([k, f]) => fHomeRow(k, f.name, f.icon)).join("")}</section>` : `<section class="card fls" aria-label="My Folders"><div class="row" style="align-items:center"><p class="kick sp">My Folders</p>${mine.length > 1 ? `<button class="mini" data-act="f-fsort" aria-label="Sort my folders">${svg("sort", 14)} ${manual ? "Manual order" : "Last filed"}</button>` : ""}</div>
    ${fHomeRow("saved", FSTD.saved.name, "bookmark")}
    ${mine.map((f, i) => `<div class="row fl-u">${fHomeRow("f-" + f.id, f.name, "folder", f.pinned ? `<span class="fl-pin" aria-label="Pinned">${svg("tack", 13)}</span>` : "")}${manual ? `<button class="ib xs" data-act="f-fmove" data-f="${f.id}" data-d="-1" aria-label="Move ${esc(f.name)} up"${i === 0 || !!mine[i - 1].pinned !== !!f.pinned ? " disabled" : ""}>${svg("up", 16)}</button><button class="ib xs" data-act="f-fmove" data-f="${f.id}" data-d="1" aria-label="Move ${esc(f.name)} down"${i === mine.length - 1 || !!mine[i + 1].pinned !== !!f.pinned ? " disabled" : ""}>${svg("down", 16)}</button>` : ""}<button class="ib xs" data-act="f-menu" data-f="${f.id}" aria-label="Rename, pin or delete ${esc(f.name)}">${svg("dots", 16)}</button></div>`).join("")}
    <button class="fl-row fl-new" data-act="f-new"><span class="fl-ic">${svg("plus", 18)}</span><span class="sp fl-n">New folder</span></button>
    ${fHomeRow("archived", FSTD.archived.name, "archive")}
  </section>`}`;
}

/* ---------- inside a folder ---------- */
function fRow(e, key, manual, i, n) {
  const kind = isJournal(e) ? "Journal entry" : KIND[e.kind] || "Journal", f = e.folder && !String(key).startsWith("f-") ? fGet(e.folder) : null;
  const row = swipeRow(e.id, `<a class="res" href="#entry-${e.id}"><span class="k">${esc(kind)} · ${esc(fShort(fUpd(e)))}${e.pinned ? " · Pinned" : ""}${f ? " · " + esc(f.name) : ""}</span><span class="t">${esc(e.title || firstWords(e.text || "") || "Untitled")}</span><span class="x">${esc(fSnip(e.text))}</span></a>`);
  /* Dec 23 2026: "it needs to allow you to remove an item from the folder… take an item inside this list and move it to a folder. Let's do that for the rest." */
  const name = esc(e.title || firstWords(e.text || "") || "this chat"), own = String(key).startsWith("f-"), file = key === "archived" ? "" : `<button class="ib xs" data-act="f-file" data-id="${e.id}" aria-label="${e.folder ? "Move " + name + " to another folder" : "Add " + name + " to a folder"}">${svg("folder", 16)}</button>${own ? `<button class="ib xs" data-act="f-unfile" data-id="${e.id}" aria-label="Take ${name} out of this folder">${svg("x", 16)}</button>` : ""}`;
  return manual ? `<div class="row fl-m"><div class="sp" style="min-width:0">${row}</div><button class="ib xs" data-act="f-move" data-key="${esc(key)}" data-id="${e.id}" data-d="-1" aria-label="Move up"${i === 0 ? " disabled" : ""}>${svg("up", 16)}</button><button class="ib xs" data-act="f-move" data-key="${esc(key)}" data-id="${e.id}" data-d="1" aria-label="Move down"${i === n - 1 ? " disabled" : ""}>${svg("down", 16)}</button>${file}</div>` : file ? `<div class="row fl-m fl-e"><div class="sp" style="min-width:0">${row}</div>${file}</div>` : row;
}
/* which kind of page a bookmark is, for the headings inside Saved for Later, My Pins and a folder (Dec 23 2026: "better separate
   the saved for later lists by type. So Talks on Health, and the book, Qur'an study guide are all separated") */
function fMarkType(m) {
  const r = String(m.r || "");
  if (m.kind === "lectures") { const l = typeof lecById === "function" ? lecById(r.replace(/^lecture-/, "")) : null; if (!l) return [20, "Talks"]; if (l.mine) return [25, "Talks I added"]; const i = LEC_MODS.findIndex(x => x[0] === l.mod); return [20 + Math.max(0, i), ["Talks on Faith", "Talks for the Mind", "Talks for the Body", "Other talks"][Math.max(0, i)]]; }
  if (/^study-/.test(r)) return [10, "Qur’an study guides"];
  if (/^surah-/.test(r)) return [11, "Surahs to read and listen to"];
  if (m.kind === "quran") return [12, "Qur’an"];
  if (/^day-/.test(r)) return [30, "Entrusted book · reading days"];
  if (/^truth-/.test(r)) return [31, "The Seven Truths"];
  if (/^ap-/.test(r)) return [32, "Entrusted book · appendix"];
  if (m.kind === "book") return [33, "Entrusted book"];
  if (m.kind === "virtues") return [40, "Virtues"];
  if (m.kind === "diseases") return [41, "Diseases of the heart"];
  if (/^word-/.test(r)) return [51, "Words to carry"];
  if (/^pg-/.test(r)) return [52, "Guided sittings"];
  if (m.kind === "prayer") return [50, "Prayers and remembrance"];
  if (m.kind === "community") return [60, "Community"];
  if (m.kind === "giving") return [61, "Giving"];
  return [90, "Pages"];
}
function fMarkGroups(ms) { const g = new Map(); for (const m of ms) { const [o, lab] = fMarkType(m); if (!g.has(lab)) g.set(lab, { o, lab, ms: [] }); g.get(lab).ms.push(m); } return [...g.values()].sort((a, b) => a.o - b.o); }
function fMarkRow(m, key) {
  const lab = { quran: "Qur’an", book: /^ap-/.test(m.r) ? "Appendix" : "Entrusted Book", virtues: "Virtue", diseases: "Disease of the heart", prayer: "Prayers", community: "Community", giving: "Giving", lectures: "Talk" }[m.kind] || "Page", f = m.folder && !String(key).startsWith("f-") ? fGet(m.folder) : null;
  const word = /^word-/.test(m.r), inner = `<span class="k">${svg("bookmark", 11)} Bookmark · ${esc(word ? "Words to carry" : lab)} · ${esc(fShort(m.at))}${m.pinned ? " · Pinned" : ""}${f ? " · " + esc(f.name) : ""}</span><span class="t">${esc(m.label)}</span>`;
  return `<div class="row fl-m">${word ? `<button class="res sp" data-act="med-open" data-k="${esc(m.r.slice(5))}" style="border:0;background:none;text-align:left;font:inherit;cursor:pointer">${inner}</button>` : `<a class="res sp" href="#${esc(m.r)}">${inner}</a>`}<button class="ib xs" data-act="f-file" data-mark="${esc(m.r)}" aria-label="${m.folder ? "Move this bookmark to another folder" : "Add this bookmark to a folder"}">${svg("folder", 16)}</button>${String(key).startsWith("f-") ? `<button class="ib xs" data-act="f-unmark" data-r="${esc(m.r)}" data-f="${esc(String(key).slice(2))}" aria-label="Take ${esc(m.label)} out of this folder">${svg("x", 16)}</button>` : `<button class="ib xs" data-act="f-mark" data-r="${esc(m.r)}" aria-label="Remove this bookmark">${svg("x", 16)}</button>`}</div>`;
}
/* taking a talk out of a folder asks what else to do with it: only the folder, the bookmark too, or (a talk the member added) the talk itself */
function fOutSheet(r, fid) {
  const m = fMarksAll().find(x => x.r === r), f = fGet(fid), l = typeof lecById === "function" ? lecById(String(r).replace(/^lecture-/, "")) : null; if (!m || !f) return;
  sheet("fo-sheet", `<div class="row" style="align-items:center"><h2 class="serif sp" style="font-size:24px;font-weight:500">Take it out of ${esc(f.name)}?</h2>${closeX("fo-sheet")}</div>
    <p class="muted small" style="margin-top:-6px">${esc(m.label)}</p>
    <button class="btn" data-act="f-out" data-r="${esc(r)}" data-how="folder">Take it out of the folder</button><p class="muted small" style="margin-top:-6px">It stays bookmarked, in Saved for Later.</p>
    <button class="btn sec" data-act="f-out" data-r="${esc(r)}" data-how="mark">Remove the bookmark too</button>
    ${l && l.mine ? `<button class="btn sec" data-act="f-out" data-r="${esc(r)}" data-how="talk" data-id="${esc(l.id)}">${svg("trash", 16)} Delete the talk</button><p class="muted small" style="margin-top:-6px">You added this talk. Deleting it removes it from My Talks for good.</p>` : ""}`);
}
function fSortCtl(key) {
  const m = fSortMode(key);
  return `<div class="seg" role="group" aria-label="Sort chats by"><button data-act="f-csort" data-key="${esc(key)}" data-m="date" aria-pressed="${m === "date"}">Last updated</button><button data-act="f-csort" data-key="${esc(key)}" data-m="manual" aria-pressed="${m === "manual"}">Manual order</button></div>`;
}
function fList(key, empty, pagesWord) {
  const es = fSorted(key, fEntries(key)), ms = fMarks(key).slice().sort((a, b) => (!!b.pinned - !!a.pinned) || b.at - a.at), manual = fSortMode(key) === "manual";
  const vsec = typeof fVerseSec === "function" ? fVerseSec(key) : "";
  if (!es.length && !ms.length) return vsec || `<p class="empty">${empty}</p>`;
  return `${es.length > 1 ? `<div class="row" style="align-items:center"><span class="muted small sp">${es.length} chat${es.length === 1 ? "" : "s"}${manual ? " · use the arrows to arrange them" : ""}</span>${fSortCtl(key)}</div>` : ""}
    ${ms.length ? (gs => gs.length > 1 ? `<div class="fcol fl-groups" style="gap:14px"><p class="kick" style="color:var(--muted)">${pagesWord || "Bookmarks"} · ${ms.length}, by kind</p>${gs.map(g => `<section class="fcol fl-g" style="gap:0" data-g="${esc(g.lab)}"><p class="kick fl-gh">${esc(g.lab)} · ${g.ms.length}</p>${g.ms.map(m => fMarkRow(m, key)).join("")}</section>`).join("")}</div>` : `<section class="fcol" style="gap:0"><p class="kick" style="color:var(--muted)">${pagesWord || "Bookmarks"} · ${ms.length}</p>${ms.map(m => fMarkRow(m, key)).join("")}</section>`)(fMarkGroups(ms)) : ""}${vsec}
    ${es.length ? `<section class="fcol flist" style="gap:0">${ms.length ? `<p class="kick" style="color:var(--muted);margin-top:8px">Chats and reflections · ${es.length}</p>` : ""}${es.map((e, i) => fRow(e, key, manual, i, es.length)).join("")}</section>` : ""}`;
}
function fStepCard(x) {
  const st = JSTEP[x.m.step];
  return `<article class="card fcol" style="gap:6px"><div class="row" style="align-items:center"><p class="kick sp">${esc(st ? st.t : "Journal")} · ${esc(fmtDate(x.m.t))}</p></div>${x.m.virtue && VIRT.find(v => v.n === x.m.virtue) ? `<a class="chip" href="#virtue-${x.m.virtue}" style="align-self:flex-start">${svg("leaf", 13)} ${esc(stepTheme(x.m))}</a>` : x.m.theme ? `<span class="chip out" style="align-self:flex-start">${esc(x.m.theme)}</span>` : ""}${noteHtml(x.m.content, x.e.id, x.m.t)}<a class="srcl" href="#entry-${x.e.id}" style="align-self:flex-start">${svg("back", 13)}<span>Open the journal entry</span></a></article>`;
}
function fIntRow(i) {
  const done = i.status === "done";
  return `<div class="int"><span class="sp" style="font-size:15px${done ? ";color:var(--muted);text-decoration:line-through" : ""}"><b style="color:${done ? "inherit" : "var(--ink)"}">${esc(i.kind)}.</b> ${esc(i.text)}<span class="muted small" style="display:block;text-decoration:none">${done ? "Done " + esc(fShort(i.doneAt || i.created)) : "For " + esc(i.due === today() ? "today" : i.due)}</span></span>
    ${done ? `<button class="mini" data-act="f-int-open" data-id="${i.id}">Reopen</button>` : `<button class="mini" data-act="int-done" data-id="${i.id}" aria-label="Done: ${esc(i.text)}">${svg("check", 16, 2.2)}</button>`}${i.entryId && byId(i.entryId) ? `<a class="ib xs" href="#entry-${i.entryId}" aria-label="Open the entry this came from">${svg("chev", 16)}</a>` : ""}</div>`;
}
function viewFolder(key) {
  /* a long folder name is cut short in the header on a phone, so it is written out in full here */
  const full = fName(key).length > 20 ? `<p class="serif" style="font-size:22px;line-height:1.2;color:var(--ink)">${esc(fName(key))}</p>` : "";
  const head = t => `${full}<p class="muted" style="font-size:15px">${t}</p>`;
  if (key === "journal") return `${head("Your journal entries. Each begins with your day; gratitude, self-awareness, character and tasks follow. Start one with the plus.")}${fList(key, "No journal entries yet. Start one and it will be kept here.")}`;
  if (key === "gratitude" || key === "aware") {
    const g = key === "gratitude", xs = fSteps(g ? ["gratitude"] : ["aware", "character"]);
    return `${head(g ? "What you have been grateful to God for, newest first." : "What you noticed in yourself, and the character you set out to live, as a timeline.")}
      <div class="row" style="gap:8px;flex-wrap:wrap">${g ? `<button class="btn" data-act="f-step" data-k="gratitude">${svg("plus", 16)} New gratitude list</button>` : `<button class="btn sp" data-act="f-step" data-k="aware">${svg("plus", 16)} Self-awareness</button><button class="btn sec sp" data-act="f-step" data-k="character">${svg("plus", 16)} Character</button>`}</div>
      <p class="note" style="text-align:left">This opens today’s journal entry, or starts one if you have not written today.</p>
      ${xs.length ? xs.map(fStepCard).join("") : `<p class="empty">${g ? "No gratitude lists yet." : "Nothing here yet."}</p>`}`;
  }
  if (key === "tasks") {
    const open = [], done = [];
    for (const e of fLive()) { (e.tasks || []).forEach((t, i) => (t.done ? done : open).push({ at: t.done ? t.doneAt || e.created : e.created, html: taskRow(e, t, i, true) })); if (typeof checkRows === "function") checkRows(e, -1).forEach(x => (x.done ? done : open).push({ at: e.created, html: x.html })); }
    done.sort((a, b) => b.at - a.at);
    return `${head("Expressions of who you already are, not requirements for your worth.")}
      <form class="row" data-form="f-task" onsubmit="return false"><label for="ft-new" style="position:absolute;left:-9999px">A new task</label><input id="ft-new" class="search sp" style="margin:0" type="text" maxlength="200" placeholder="Add a task"><button class="btn" data-act="f-task-add" style="width:auto">Add</button></form>
      <button class="mini" data-act="tasks-new" style="align-self:flex-start">${svg("plus", 13)} Add several tasks and plan</button>
      <section class="card fcol" style="gap:6px"><p class="kick">Open · ${open.length}</p>${open.length ? open.map(x => x.html).join("") : `<p class="muted small">Nothing open.</p>`}</section>
      ${done.length ? `<section class="card fcol" style="gap:6px"><p class="kick">Finished · ${done.length}</p><p class="muted small">Untick one to reopen it.</p>${done.slice(0, 200).map(x => x.html).join("")}</section>` : ""}
      <p class="note" style="text-align:left">Tap a task to open the journal entry it came from. A new task is added to today’s journal entry.</p>`;
  }
  if (key === "intent") {
    const all = S.intentions.slice().sort((a, b) => b.created - a.created), now = all.filter(i => i.status === "open" && i.due <= today()), next = all.filter(i => i.status === "open" && i.due > today()), done = all.filter(i => i.status === "done").sort((a, b) => (b.doneAt || 0) - (a.doneAt || 0));
    const sec = (t, xs) => xs.length ? `<section class="card"><p class="kick">${t} · ${xs.length}</p>${xs.map(fIntRow).join("")}</section>` : "";
    return `${head("The faithful responses you chose in your reflections: your actions. No scores. If a day did not allow it, return to it.")}<a class="btn sec" id="f-int-all" href="#practices-actions">${svg("flag", 16)} Open them in Practices, with the reflection each came from</a>${sec("Today", now)}${sec("Coming", next)}${sec("Done", done.slice(0, 200))}${all.length ? "" : `<p class="empty">None yet. When you reflect with your Companion and choose a faithful response, it is kept here.</p>`}`;
  }
  if (key === "media") {
    const ps = fPhotos(); let out = "", cur = "";
    for (const x of ps) { const d = new Date(x.e.created).toLocaleDateString(undefined, { month: "long", year: "numeric" }); if (d !== cur) { out += `${cur ? "</div>" : ""}<p class="kick" style="color:var(--muted)">${esc(d)}</p><div class="phs fl-media">`; cur = d; }
      out += `<a class="ph" href="#entry-${x.e.id}" aria-label="Picture from ${esc(fmtDate(x.e.created))}. Open its entry."><img ${x.p.data ? `src="${x.p.data}"` : `data-photo="${esc(x.p.id)}" data-thumb="1"`} alt=""></a>`; }
    return `${head("Every picture you have added to an entry, newest first. Tap one to open the entry it belongs to.")}${ps.length ? out + "</div>" : `<p class="empty">No pictures yet. Add one from the picture button when you write an entry.</p>`}`;
  }
  if (key === "saved") return `${head("Chats, pages and verses you marked to return to and have not put in a folder yet. Tap the folder on one to file it; it then lives in that folder.")}${fList(key, "Nothing saved yet. Tap <b>Save for later</b> on any chat or study page, or the bookmark on a verse.")}`;
  if (key === "pins") return `${head("Everything you pinned, in one place: chats, study pages, verses, visuals, places and campaigns. Tap the pin on anything to keep it here.")}${fList(key, "Nothing pinned yet. Tap the pin on any chat or page and it will be kept here.", "Pinned pages")}`;
  if (key === "archived") return `${head("Chats you put away. They are kept, and left out of your Chat list.")}${fList(key, "No archived chats. Open a chat, tap the three dots, then Archive.")}`;
  if (FSTD[key]) return `${head({ quran: "What you wrote or asked while reading the Qur’an, the pages you bookmarked and the verses you saved.", book: "What you wrote or asked from the book <i>Entrusted</i>, its reading days and its terms, and the pages you bookmarked.", virtues: "What you wrote or asked on a virtue or on the sound heart, and the virtues you bookmarked.", diseases: "What you wrote or asked on a disease of the heart, and the lessons you bookmarked.", prayer: "What you wrote or asked about prayer, and the prayer pages you bookmarked.",
    community: "The searches you ran for events and activities near you, and the events, places and occasions you saved. The plus starts a new search.", giving: "The searches you ran for charities and causes, and the campaigns and places to give that you saved. The plus starts a new search." }[key])}${fList(key, key === "community" ? "Nothing here yet. Tap the plus to search for events near you, or the bookmark on an event or a place." : key === "giving" ? "Nothing here yet. Tap the plus to search for charities and causes, or the bookmark on a campaign in <a class=\"vref\" href=\"#charity\">Charity</a>." : "Nothing here yet. Tap the Chat button on a page to reflect on it, or <b>Save for later</b> to bookmark it.")}`;
  const f = fGet(String(key).slice(2)); if (!f) return `<p class="empty">This folder isn’t here anymore.</p>`;
  return `<div class="row" style="align-items:center;gap:8px"><span class="muted sp" style="font-size:15px">${f.pinned ? "Pinned folder. " : ""}A chat or a bookmark sits in one folder at a time. Tap the folder on one to move it, or the X to take it out.</span><button class="mini" data-act="f-menu" data-f="${f.id}">${svg("dots", 14)} Edit</button></div>${fList(key, "This folder is empty. Open any chat and tap the folder button to file it here.")}`;
}

/* ---------- bookmarks on study pages ---------- */
function markFor(r) {
  let m;
  if ((m = /^virtue-(\d+)$/.exec(r))) { const v = VIRT.find(x => x.n === +m[1]); return v && { r, kind: "virtues", label: `Virtue ${v.n} · ${v.en}` }; }
  if ((m = /^disease-(D\d\d)$/.exec(r))) { const d = typeof disById === "function" ? disById(m[1]) : null; return d && { r, kind: "diseases", label: `Disease of the heart ${d.no} · ${d.en}` }; }
  if (r === "sound-heart") return { r, kind: "virtues", label: "The Sound Heart · Qalb salīm" };
  if ((m = /^day-(\d+)$/.exec(r))) { const d = DAYS.find(x => String(x.day) === m[1]); return d && { r, kind: "book", label: `Day ${d.day} · ${d.title}` }; }
  if ((m = /^truth-(\d+)$/.exec(r))) { const t = TRUTHS.find(x => +x.number === +m[1]); return t && { r, kind: "book", label: `Truth ${t.number} · ${t.title}` }; }
  if ((m = /^(study|surah|watch)-(\d+)$/.exec(r))) { const s = typeof sName === "function" && typeof QURAN !== "undefined" && QURAN ? sName(+m[2]) : null; return { r, kind: "quran", label: `${{ study: "Qur’an study", surah: "Surah", watch: "Watch and reflect" }[m[1]]} · ${s ? s[2] : m[2]}` }; }
  if ((m = /^lecture-(.+)$/.exec(r)) && !/^(add|edit-|from-)/.test(m[1])) { const l = typeof lecById === "function" ? lecById(m[1]) : null; return l && { r, kind: typeof lecIsPrayer === "function" && lecIsPrayer(l) ? "prayer" : "lectures", label: `${l.title}${l.by.length ? " · " + l.by.join(", ") : ""}` }; }
  if ((m = /^figure-([A-Z]{1,2}\d+)$/.exec(r))) { const f = typeof figGet === "function" ? figGet(m[1]) : null; return f && { r, kind: "lectures", label: `${f.name} · ${FIG_KIND[f.kind][0]}` }; }
  if ((m = /^hadith-(.+)$/.exec(r))) { const h = typeof hadGet === "function" ? hadGet(m[1]) : null; return h && { r, kind: "book", label: `Hadith compared · ${h.t}` }; }
  if ((m = /^practice-(.+)$/.exec(r)) && !/^(add|edit-)/.test(m[1])) { const p = typeof prxGet === "function" ? prxGet(m[1]) : null; return p && { r, kind: "prayer", label: `Practice · ${p.name}` }; }
  if ((m = /^pl-(.+)$/.exec(r))) { const x = typeof listenItem === "function" ? listenItem(m[1]) : null; return x && { r, kind: "prayer", label: x.title }; }
  if ((m = /^pg-(.+)$/.exec(r))) { const g = typeof GUIDED !== "undefined" ? GUIDED.find(y => y.id === m[1]) : null; return g && { r, kind: "prayer", label: "Guided · " + g.name }; }
  if ((m = /^word-([a-z]+)$/.exec(r))) { const w = typeof carryList === "function" ? carryList().find(x => x.k === m[1]) : null; return w && { r, kind: "prayer", label: `${w.tr} · ${w.en}` }; }
  if ((m = /^ap-([a-z-]+)$/.exec(r))) { const p = typeof apGet === "function" ? apGet(m[1]) : null; return p && { r, kind: "book", label: `${AP_ONE[p.sec]} · ${p.title}` }; }
  if ((m = /^event-(e[0-9a-f]+)$/.exec(r))) { const e = typeof evById === "function" ? evById(m[1]) : null; return e && { r, kind: "community", label: `Event · ${e.name}` }; }
  if ((m = /^occasion-(EV\d{4})$/.exec(r))) { const o = typeof occGet === "function" ? occGet(m[1]) : null; return o && { r, kind: "community", label: `Occasion · ${o.t}` }; }
  if ((m = /^group-(g[0-9a-f]+)$/.exec(r))) { const g = typeof EVS !== "undefined" && EVS.grp[m[1]] && EVS.grp[m[1]].g; return g ? { r, kind: "community", label: `Group · ${g.name}` } : null; }
  if (r === "center-edit") return null;
  if ((m = /^center-(.+)$/.exec(r))) { const c = typeof centerById === "function" ? centerById(m[1]) : null; return c && { r, kind: "community", label: [c.name, [c.city, c.region].filter(Boolean).join(", ")].filter(Boolean).join(" · ") }; }
  if ((m = /^lg-(\d+)$/.exec(r))) { const c = typeof lgFind === "function" ? lgFind(m[1]) : null; return c && { r, kind: "giving", label: c.name, url: c.url, img: c.image || "", org: c.org || "", tagline: c.tagline || "" }; }
  if ((m = /^community-(center|news|find|give)$/.exec(r))) return { r, kind: m[1] === "give" ? "giving" : "community", label: { center: `My ${typeof cWord === "function" ? cWord() : "place of worship"} · programs and events`, news: "News and announcements", find: "Find events and activities in your community", give: "Give to charity" }[m[1]] };
  const P = { "learn-J": "How to pray", "learn-H": "How to pray", "pray-J": "Pray along", "pray-H": "Pray along", "learn-talk": "Talk to God", "learn-why": "Why we pray", "learn-niyyah": "Intention", "learn-words": "Words of prayer", prayer: "Prayer times", tasbih: "Tasbīḥ of Fāṭimah · the counter" }[r];
  if (P) return { r, kind: "prayer", label: P + (/-J$/.test(r) ? " · Jaʿfarī" : /-H$/.test(r) ? " · Ḥanafī" : "") };
  return null;
}
/* The three icons that travel together everywhere: pin to the top, add to a folder (shown once saved), save for later. */
var MARK_HOME = { lectures: ["lectures", "Talks"], prayer: ["remember", "Prayers"], virtues: ["virtues", "Virtues"], diseases: ["diseases", "Diseases of the Heart"], quran: ["quran", "the Qur’an page"], book: ["book", "the book page"], community: ["community", "Community"], giving: ["community", "Community"] };
function markIcons(r, cls) {
  const mk = markFor(r); if (!mk) return ""; cls = cls || "";
  const has = fMarksAll().find(x => x.r === r), f = has && has.folder ? fGet(has.folder) : null, on = ' style="color:var(--ol800);background:var(--ol100)"', home = (MARK_HOME[mk.kind] || ["", "its page"])[1];
  return `<button class="ib${cls}" data-act="f-pinmark" data-r="${esc(r)}" aria-pressed="${has && has.pinned ? "true" : "false"}" aria-label="${has && has.pinned ? "Pinned to the top of " + home + ". Tap to unpin" : "Pin to the top of " + home}"${has && has.pinned ? on : ""}>${svg("tack", 18)}</button>${has ? `<button class="ib${cls}" data-act="f-file" data-mark="${esc(r)}" aria-label="${f ? "In the folder " + esc(f.name) + ". Move it" : "Add to a folder"}"${f ? on : ""}>${svg("folder", 18)}</button>` : ""}<button class="ib${cls}" data-act="f-mark" data-r="${esc(r)}" aria-pressed="${has ? "true" : "false"}" aria-label="${has ? "Saved for later. Tap to remove" : "Save for later"}"${has ? on : ""}>${svg("bookmark", 18)}</button>`;
}
/* pin, save (and its folder), share: the three on every screen that has them (Dec 23 2026: "everywhere in the app, it should the three options") */
function markRow(r) { if (!S.loaded || /^community/.test(r)) return ""; const ic = markIcons(r, " sm");
  const sk = typeof shareKey === "function" ? shareKey(r) : r, sh = typeof shareFor === "function" && (SHAREABLE.test(sk) || /^lecture-/.test(r)) && !/^lecture-(add|edit-|from-)/.test(r) && shareFor(sk) ? `<button class="ib sm" data-act="share" data-r="${esc(sk)}" aria-label="Share this">${svg("share", 18)}</button>` : "";
  /* Dec 23 2026, 2 pm: "Keep it everywhere there is pin folder save option… But remove it on the main pages of Entrusted, Talks, Prayers
     and Qur'an": it takes up room there. Those pages keep their share link at the foot. */
  return ic ? `<div class="row markrow">${ic}${sh}${typeof likeIcons === "function" ? likeIcons(r) : ""}</div>` : ""; }
/* what a person pinned shows first on that part of the app: Prayers, Virtues, the Qur'an page, the book page */
function pinnedTop(r) {
  if (!S.loaded) return ""; if (/^quran-(read|my)$/.test(r)) r = "quran"; /* the three Qur'an tabs share one head */
  if (/^lectures-(thinkers|health|other|my)$/.test(r)) r = "lectures"; /* and so do the five Talks tabs */
  const kinds = Object.keys(MARK_HOME).filter(k => MARK_HOME[k][0] === r); if (!kinds.length) return "";
  const ms = fMarksAll().filter(m => m.pinned && kinds.includes(m.kind)).sort((a, b) => (b.pinnedAt || 0) - (a.pinnedAt || 0));
  const pv = r === "quran" && typeof vSaved === "function" ? vSaved().filter(v => v.pinned).sort((a, b) => (b.pinnedAt || 0) - (a.pinnedAt || 0)) : [];
  if (!ms.length && !pv.length) return "";
  return `<section class="card${/^(lectures|remember)$/.test(r) ? " fcol pinrows" : ""}" id="pinned-top" aria-label="Pinned"><p class="kick" style="display:flex;align-items:center;gap:6px">${svg("tack", 13)} Pinned</p>${pv.map(v => `<button class="med" data-act="goverse" data-r="${esc(v.k)}"><span class="sp" style="font-weight:600;color:var(--ink)">${esc(vName(+v.k.split(":")[0]))} ${esc(v.k)}</span>${svg("chev", 18)}</button>`).join("")}${ms.map(m => { const small = typeof pinSmall === "function" ? pinSmall(m) : ""; if (small) return small; const word = /^word-/.test(m.r), inner = `<span class="sp" style="font-weight:600;color:var(--ink)">${esc(m.label)}</span>${svg("chev", 18)}`; return word ? `<button class="med" data-act="med-open" data-k="${esc(m.r.slice(5))}">${inner}</button>` : `<a class="med" href="#${esc(m.r)}" style="text-decoration:none">${inner}</a>`; }).join("")}</section>`;
}

/* ---------- filing: add to a folder, move, remove ---------- */
var FF = null; /* what is being filed: { id } a chat, { mark } a bookmarked page, { verse } a saved verse, { draft } the entry being written */
function ffCurrent() { if (!FF) return ""; if (FF.draft) return S.draftFolder || ""; if (FF.verse) return (vSaved().find(x => x.k === FF.verse) || {}).folder || ""; if (FF.mark) return (fMarksAll().find(x => x.r === FF.mark) || {}).folder || ""; return (byId(FF.id) || {}).folder || ""; }
function openFile(t) {
  FF = t; const cur = ffCurrent();
  sheet("ff-sheet", `<div class="row" style="align-items:center"><h2 class="serif sp" style="font-size:24px;font-weight:500">${cur ? "Move to another folder" : "Add to a folder"}</h2>${closeX("ff-sheet")}</div>
    <label for="ff-q" style="position:absolute;left:-9999px">Search or create a folder</label><input id="ff-q" class="search" style="margin:0" type="text" maxlength="60" autocomplete="off" placeholder="Search or create a folder">
    <div id="ff-list" class="fcol" style="gap:0"></div>`);
  ffPaint();
}
function ffPaint() {
  const box = $("#ff-list"); if (!box) return; const q = ($("#ff-q").value || "").trim(), cur = ffCurrent();
  const fs = fUserSorted().filter(f => !q || f.name.toLowerCase().includes(q.toLowerCase())), exact = fUser().some(f => f.name.toLowerCase() === q.toLowerCase());
  box.innerHTML = `${!exact ? `<button class="fl-row" data-act="ff-new"><span class="fl-ic">${svg("plus", 18)}</span><span class="sp fl-n">${q ? `New folder “${esc(q)}”` : "New folder"}</span></button>` : ""}
    ${fs.map(f => `<button class="fl-row" data-act="ff-pick" data-f="${f.id}" aria-pressed="${f.id === cur}"><span class="fl-ic">${svg("folder", 18)}</span><span class="sp fl-n">${esc(f.name)}</span>${f.id === cur ? svg("check", 18, 2.4) : ""}</button>`).join("")}
    ${!fs.length && q && exact ? "" : !fUser().length && !q ? `<p class="muted small" style="padding:8px 2px">You have no folders yet. Type a name above to make your first one.</p>` : ""}
    ${cur ? `<button class="btn ghost" data-act="ff-remove" style="margin-top:8px">Remove from ${esc((fGet(cur) || {}).name || "folder")}</button>` : ""}`;
}
async function ffSet(fid) {
  const t = FF; if (!t) return; const f = fid ? fGet(fid) : null, d = $("#ff-sheet"); if (d) d.remove(); const m = $("#cm-sheet"); if (m) m.remove();
  if (t.draft) { const w = $("#w-text"); if (w) S.draft = w.value; S.draftFolder = fid || ""; render(); }
  else if (t.verse) await Store.putProfile({ verses: vSaved().map(x => x.k === t.verse ? { ...x, folder: fid || null, filedAt: fid ? Date.now() : null } : x) });
  else if (t.mark) { const ms = fMarksAll().map(x => x.r === t.mark ? { ...x, folder: fid || null, filedAt: fid ? Date.now() : null } : x); await Store.putProfile({ marks: ms }); }
  else { const e = byId(t.id); if (!e) return; e.folder = fid || null; e.filedAt = fid ? Date.now() : null; await Store.putEntry(e); }
  toast(f ? `Filed in ${f.name}.` : "Removed from the folder.");
}
async function fCreate(name) {
  name = String(name || "").replace(/\s+/g, " ").trim().slice(0, 60); if (!name) return null;
  const had = fUser().find(f => f.name.toLowerCase() === name.toLowerCase()); if (had) return had;
  const f = { id: uid(), name, created: Date.now(), pinned: false }; await Store.putProfile({ folders: fUser().concat([f]) }); return f;
}
function openFolderName(f) {
  sheet("fn-sheet", `<div class="row" style="align-items:center"><h2 class="serif sp" style="font-size:24px;font-weight:500">${f ? "Rename folder" : "New folder"}</h2>${closeX("fn-sheet")}</div>
    <label class="fl" for="fn-name">Folder name</label><input id="fn-name" class="search" style="margin:0" type="text" maxlength="60" autocomplete="off" value="${f ? esc(f.name) : ""}" placeholder="Family, Work, Health…">
    <button class="btn" data-act="fn-save" data-f="${f ? f.id : ""}">${f ? "Save" : "Create folder"}</button>`);
  setTimeout(() => { const i = $("#fn-name"); if (i) { i.focus(); i.select(); } }, 60);
}
function openFolderMenu(f) {
  sheet("fm-sheet", `<div class="row" style="align-items:center"><h2 class="serif sp" style="font-size:24px;font-weight:500">${esc(f.name)}</h2>${closeX("fm-sheet")}</div>
    <button class="btn sec" data-act="f-rename" data-f="${f.id}">${svg("edit", 16)} Rename</button>
    <button class="btn sec" data-act="f-pin" data-f="${f.id}">${svg("tack", 16)} ${f.pinned ? "Unpin from the top" : "Pin to the top of My Folders"}</button>
    <button class="btn ghost" data-act="f-del" data-f="${f.id}" style="color:var(--gold)">${S.confirmFDel === f.id ? "Tap again to delete this folder" : "Delete this folder"}</button>
    <p class="note">Deleting a folder does not delete what is in it. Those chats stay in your Chat list.</p>`);
}
function openRename(e) {
  sheet("fn-sheet", `<div class="row" style="align-items:center"><h2 class="serif sp" style="font-size:24px;font-weight:500">Rename this chat</h2>${closeX("fn-sheet")}</div>
    <label class="fl" for="fn-name">Name</label><input id="fn-name" class="search" style="margin:0" type="text" maxlength="80" autocomplete="off" value="${esc(e.title || firstWords(e.text || ""))}">
    <button class="btn" data-act="fn-title" data-id="${e.id}">Save</button>`);
  setTimeout(() => { const i = $("#fn-name"); if (i) { i.focus(); i.select(); } }, 60);
}
/* today's journal entry, or a new one that begins with the step being written */
async function fTodayJournal(k) {
  const d0 = new Date(); d0.setHours(0, 0, 0, 0);
  let e = S.entries.find(x => isJournal(x) && !x.archived && x.created >= d0.getTime());
  if (!e) { const t = JSTEP[k].t, now = Date.now(); e = { id: uid(), created: now, text: `${t} · ${fmtDate(now)}`, title: `${t} · ${fShort(now)}`, kind: "journal", mode: "journal", j: {}, status: S.sample ? "ready" : "nocomp", auto: true, ack: "", themes: [], thread: [] }; await Store.putEntry(e); }
  return e;
}
document.addEventListener("input", ev => { if (ev.target && ev.target.id === "ff-q") ffPaint(); });
document.addEventListener("keydown", ev => {
  if (ev.key !== "Enter" || !ev.target) return; const id = ev.target.id;
  if (id === "ff-q") { ev.preventDefault(); const b = document.querySelector("#ff-list [data-act=ff-new], #ff-list [data-act=ff-pick]"); if (b) b.click(); }
  else if (id === "fn-name") { ev.preventDefault(); const b = document.querySelector("#fn-sheet .btn"); if (b) b.click(); }
  else if (id === "ft-new") { ev.preventDefault(); const b = document.querySelector("[data-act=f-task-add]"); if (b) b.click(); }
});
document.addEventListener("click", async ev => {
  const b = ev.target.closest && ev.target.closest("[data-act]"); if (!b) return; const a = b.dataset.act;
  if (!/^(f-|ff-|fn-)/.test(a)) return;
  const f = b.dataset.f ? fGet(b.dataset.f) : null, e = b.dataset.id ? byId(b.dataset.id) : null;
  const close = id => { const d = $("#" + id); if (d) d.remove(); };
  if (a === "f-file") { ev.preventDefault(); close("cm-sheet"); openFile(b.dataset.draft ? { draft: 1 } : b.dataset.verse ? { verse: b.dataset.verse } : b.dataset.mark ? { mark: b.dataset.mark } : { id: b.dataset.id }); }
  else if (a === "ff-pick") await ffSet(b.dataset.f);
  else if (a === "ff-remove" || a === "f-unfile") { if (a === "f-unfile") FF = { id: b.dataset.id }; await ffSet(""); }
  else if (a === "f-unmark") { const r = b.dataset.r; if (/^lecture-/.test(r)) fOutSheet(r, b.dataset.f); else { FF = { mark: r }; await ffSet(""); toast("Taken out of the folder. It is still bookmarked, in Saved for Later."); } }
  else if (a === "f-out") { const r = b.dataset.r, how = b.dataset.how;
    if (how === "talk") { if (b.dataset.sure !== "1") { b.dataset.sure = "1"; b.innerHTML = `${svg("trash", 16)} Tap again to delete the talk`; return; } close("fo-sheet"); if (typeof lecDelete === "function") await lecDelete(b.dataset.id); toast("The talk is deleted."); return; }
    close("fo-sheet");
    if (how === "mark") { await Store.putProfile({ marks: fMarksAll().filter(x => x.r !== r) }); toast("Taken out of the folder, and the bookmark removed."); }
    else { FF = { mark: r }; await ffSet(""); toast("Taken out of the folder. It is still bookmarked, in Saved for Later."); } }
  else if (a === "ff-new") { const q = ($("#ff-q").value || "").trim(); if (!q) { $("#ff-q").focus(); toast("Type a name for the folder."); return; } const nf = await fCreate(q); if (nf) await ffSet(nf.id); }
  else if (a === "f-new") openFolderName(null);
  else if (a === "f-menu" && f) openFolderMenu(f);
  else if (a === "f-rename" && f) { close("fm-sheet"); openFolderName(f); }
  else if (a === "fn-save") { const v = ($("#fn-name").value || "").replace(/\s+/g, " ").trim().slice(0, 60); if (!v) { toast("Type a name for the folder."); return; }
    if (f) { if (fUser().some(x => x.id !== f.id && x.name.toLowerCase() === v.toLowerCase())) { toast("You already have a folder with that name."); return; } close("fn-sheet"); await Store.putProfile({ folders: fUser().map(x => x.id === f.id ? { ...x, name: v } : x) }); }
    else { close("fn-sheet"); const nf = await fCreate(v); if (nf) toast(`${nf.name} is ready.`); } }
  else if (a === "f-pin" && f) { close("fm-sheet"); await Store.putProfile({ folders: fUser().map(x => x.id === f.id ? { ...x, pinned: !x.pinned } : x) }); }
  else if (a === "f-del" && f) {
    if (S.confirmFDel !== f.id) { S.confirmFDel = f.id; openFolderMenu(f); setTimeout(() => { if (S.confirmFDel === f.id) { S.confirmFDel = null; if ($("#fm-sheet")) openFolderMenu(f); } }, 4000); return; }
    S.confirmFDel = null; close("fm-sheet");
    for (const x of S.entries.filter(x => x.folder === f.id)) { x.folder = null; x.filedAt = null; await Store.putEntry(x); }
    const co = { ...(S.profile.corder || {}) }, cs = { ...(S.profile.csort || {}) }; delete co["f-" + f.id]; delete cs["f-" + f.id];
    await Store.putProfile({ folders: fUser().filter(x => x.id !== f.id), marks: fMarksAll().map(m => m.folder === f.id ? { ...m, folder: null } : m), verses: (S.profile.verses || []).map(v => v.folder === f.id ? { ...v, folder: null, filedAt: null } : v), corder: co, csort: cs });
    toast("Folder deleted. Its chats are still in your Chat list."); if (route() === "folder-f-" + f.id) location.hash = "#folders";
  }
  else if (a === "f-fsort") await Store.putProfile({ fsort: S.profile.fsort === "manual" ? "date" : "manual", folders: S.profile.fsort === "manual" ? fUser() : fUserSorted() });
  else if (a === "f-fmove" && f) { const fs = fUserSorted(), i = fs.findIndex(x => x.id === f.id), j = i + +b.dataset.d; if (j < 0 || j >= fs.length) return; [fs[i], fs[j]] = [fs[j], fs[i]]; await Store.putProfile({ folders: fs, fsort: "manual" }); }
  else if (a === "f-csort") { const key = b.dataset.key, m = b.dataset.m; const co = { ...(S.profile.corder || {}) }; if (m === "manual" && !(co[key] || []).length) co[key] = fSorted(key, fEntries(key)).map(x => x.id); await Store.putProfile({ csort: { ...(S.profile.csort || {}), [key]: m }, corder: co }); }
  else if (a === "f-move") { const key = b.dataset.key, ids = fSorted(key, fEntries(key)).map(x => x.id), i = ids.indexOf(b.dataset.id), j = i + +b.dataset.d; if (i < 0 || j < 0 || j >= ids.length) return; [ids[i], ids[j]] = [ids[j], ids[i]]; await Store.putProfile({ corder: { ...(S.profile.corder || {}), [key]: ids } }); }
  else if (a === "f-pinmark") { const r = b.dataset.r, ms = fMarksAll(), has = ms.find(x => x.r === r), now = Date.now();
    if (has) { await Store.putProfile({ marks: ms.map(x => x.r === r ? { ...x, pinned: !x.pinned, pinnedAt: x.pinned ? null : now } : x) }); toast(has.pinned ? "Unpinned." : "Pinned to the top."); }
    else { const mk = markFor(r); if (!mk) return; await Store.putProfile({ marks: ms.concat([{ ...mk, at: now, folder: null, pinned: true, pinnedAt: now }]).slice(-500) }); toast("Pinned to the top, and saved for later."); } }
  else if (a === "f-mark") { const r = b.dataset.r, ms = fMarksAll(), has = ms.some(x => x.r === r); if (has) { await Store.putProfile({ marks: ms.filter(x => x.r !== r) }); toast("Bookmark removed."); } else { const mk = markFor(r); if (!mk) return; await Store.putProfile({ marks: ms.concat([{ ...mk, at: Date.now(), folder: null }]).slice(-500) }); toast("Saved for later. Find it in Folders."); } }
  else if (a === "f-arch" && e) { close("cm-sheet"); e.archived = !e.archived; e.archivedAt = e.archived ? Date.now() : null; if (e.archived) e.pinned = false; await Store.putEntry(e); toast(e.archived ? "Archived. Find it in Folders, under Archived Chats." : "Back in your Chat list."); if (e.archived && route() === "entry-" + e.id) location.hash = "#chat"; }
  else if (a === "f-title-open" && e) { close("cm-sheet"); openRename(e); }
  else if (a === "fn-title" && e) { const v = ($("#fn-name").value || "").replace(/\s+/g, " ").trim().slice(0, 80); if (!v) { toast("Type a name."); return; } close("fn-sheet"); e.title = v; e.titled = true; await Store.putEntry(e); }
  else if (a === "f-step") { const k = b.dataset.k, x = await fTodayJournal(k); S.jstep = { id: x.id, k }; S.edit = null; location.hash = "#entry-" + x.id; setTimeout(() => { render(); const t = document.querySelector("#j-text"); if (t) { t.focus(); t.scrollIntoView({ block: "center" }); } }, 80); }
  else if (a === "f-task-add") { ev.preventDefault(); const i = $("#ft-new"), v = (i && i.value || "").replace(/\s+/g, " ").trim(); if (!v) { toast("Type the task first."); return; } const x = await fTodayJournal("tasks"); x.tasks = (x.tasks || []).concat([{ text: v.slice(0, 200), done: false, src: "folder" }]); x.j = x.j || {}; x.j.tasks = x.j.tasks || { t: Date.now() }; await Store.putEntry(x); toast("Added to your tasks."); const n = $("#ft-new"); if (n) { n.value = ""; n.focus(); } }
  else if (a === "f-int-open") { const i = S.intentions.find(x => x.id === b.dataset.id); if (i) { i.status = "open"; i.doneAt = null; i.due = today(); await Store.putIntention(i); toast("Back on today’s actions."); render(); } }
  else if (a === "f-draft-clear") { const w = $("#w-text"); if (w) S.draft = w.value; S.draftFolder = ""; render(); }
});

/* ---------- the entry box and the on-screen keyboard ----------
   When the keyboard opens on a phone, the writing box is resized to the space that is left,
   so the row with the send arrow always sits just above the keyboard. */
var KBMAX = window.innerHeight; /* the tallest the screen has been: some phones shrink the whole page when the keyboard opens, others only the visible part */
function kbFit(force) {
  const vv = window.visualViewport, ta = document.getElementById("w-text");
  const h0 = typeof force === "number" ? force : vv ? vv.height : window.innerHeight, off = vv && typeof force !== "number" ? vv.offsetTop : 0;
  if (!ta || document.activeElement !== ta) KBMAX = Math.max(window.innerHeight, vv ? vv.height : 0); else KBMAX = Math.max(KBMAX, window.innerHeight);
  const open = !!(ta && route() === "write" && (typeof force === "number" || (document.activeElement === ta && h0 < KBMAX - 110 && matchMedia("(max-width: 1023px)").matches)));
  document.body.classList.toggle("kb", open);
  if (!ta) return;
  if (!open) { ta.style.height = ""; ta.style.minHeight = ""; return; }
  const box = ta.closest(".cbox"), top = document.getElementById("top"), head = Math.max(0, top.getBoundingClientRect().bottom - off);
  const extra = box.offsetHeight - ta.offsetHeight;
  ta.style.minHeight = "0"; ta.style.height = Math.max(64, Math.round(h0 - head - extra - 12)) + "px";
  const want = off + head + 4, at = box.getBoundingClientRect().top; if (Math.abs(at - want) > 2) window.scrollBy(0, at - want);
}
(() => {
  let t1, t2; const go = () => { kbFit(); clearTimeout(t1); clearTimeout(t2); t1 = setTimeout(kbFit, 120); t2 = setTimeout(kbFit, 380); };
  if (window.visualViewport) window.visualViewport.addEventListener("resize", go);
  document.addEventListener("focusin", ev => { if (ev.target && ev.target.id === "w-text") go(); });
  document.addEventListener("focusout", ev => { if (ev.target && ev.target.id === "w-text") setTimeout(kbFit, 60); });
  window.addEventListener("hashchange", () => setTimeout(kbFit, 60));
  window.addEventListener("resize", go);
  window.addEventListener("orientationchange", () => { KBMAX = 0; setTimeout(go, 300); });
})();
