/* views_shelves.js — Dec 29 2026 (night): inside a folder.

   "Redo the theming of the My Journal Entry view to be like the rest of the site: Plus, search box, search, Filters, listing with action
   buttons." The same for My Saved Events Searches and My Saved Charity Searches, and "fix the theming [of] the entries in rounded boxes for
   the subpages of Saved for Later (not in folder), and Folders, and Archived Chats."

   Every folder that lists chats and bookmarks (fList) now opens on the bar, a row of chips, and each entry in its own box with its icons inside.
   Nothing about what a folder holds changed. A chat still swipes left to delete. This file follows views_worship.js in build.py. */
var FLS = { key: "", q: "", f: "", old: 0 };
var FL_WORDS = { journal: ["journal entries", "Entries"], community: ["saved event searches", "Searches"], giving: ["saved charity searches", "Searches"], archived: ["archived chats", "Chats"] };
function flPlus(key) {
  const b = (act, label, attrs) => `<button class="uplus" id="fl-add" data-act="${act}"${attrs || ""} aria-label="${esc(label)}">${svg("plus", 24, 2.2)}</button>`;
  if (key === "archived" || key === "pins") return "";
  if (key === "journal") return b("journal-new", "New journal entry");
  if (key === "community") return b("comm-find", "Find events and activities in your community");
  if (key === "giving") return b("comm-give", "Find charities and causes to give to");
  if (String(key).startsWith("f-")) return b("fl-new-in", "Start a new entry in this folder", ` data-f="${esc(String(key).slice(2))}"`);
  return `<a class="uplus" id="fl-add" href="#write" aria-label="Start a new entry">${svg("plus", 24, 2.2)}</a>`;
}
/* one chat in its box: the row as it was (it still swipes to delete), then its icons */
function flEntryCard(e, key, manual, i, n) {
  const kind = isJournal(e) ? "Journal entry" : KIND[e.kind] || "Journal", f = e.folder && !String(key).startsWith("f-") ? fGet(e.folder) : null, name = esc(e.title || firstWords(e.text || "") || "this chat"), own = String(key).startsWith("f-"), arch = key === "archived";
  const row = swipeRow(e.id, `<a class="res" href="#entry-${e.id}"><span class="k">${esc(kind)} · ${esc(fShort(fUpd(e)))}${e.pinned ? " · Pinned" : ""}${e.reflected ? " · Reflected" : ""}${f ? " · " + esc(f.name) : ""}</span><span class="t">${esc(e.title || firstWords(e.text || "") || "Untitled")}</span><span class="x">${esc(fSnip(e.text))}</span></a>`);
  const ic = (act, icon, on, label, attrs) => `<button class="fdi${on ? " on" : ""}" data-act="${act}" data-id="${e.id}"${attrs || ""} aria-pressed="${!!on}" aria-label="${label}">${svg(icon, 17)}</button>`;
  const acts = arch ? `<button class="mini" data-act="f-arch" data-id="${e.id}">${svg("archive", 13)} Move back to my Chat list</button>`
    : `${ic("pin", "tack", e.pinned, e.pinned ? "Pinned. Tap to unpin " + name : "Pin " + name)}${ic("f-file", "folder", !!e.folder, e.folder ? "Move " + name + " to another folder" : "Add " + name + " to a folder")}${ic("keep", "bookmark", e.saved, e.saved ? "Saved for later. Tap to remove" : "Save " + name + " for later")}${e.kind === "crisis" ? "" : `<button class="fdi" data-act="c-share" data-id="${e.id}" aria-label="Share ${name}">${svg("share", 17)}</button>`}`;
  const move = manual ? `<button class="fdi" data-act="f-move" data-key="${esc(key)}" data-id="${e.id}" data-d="-1" aria-label="Move up"${i === 0 ? " disabled" : ""}>${svg("up", 16)}</button><button class="fdi" data-act="f-move" data-key="${esc(key)}" data-id="${e.id}" data-d="1" aria-label="Move down"${i === n - 1 ? " disabled" : ""}>${svg("down", 16)}</button>` : "";
  return `<article class="fd flc" data-entry="${e.id}">${row}<div class="fdacts">${acts}<span class="sp"></span>${move}${own ? `<button class="fdi" data-act="f-unfile" data-id="${e.id}" aria-label="Take ${name} out of this folder">${svg("x", 16, 2.2)}</button>` : ""}</div></article>`;
}
/* one bookmark in its box */
function flMarkCard(m, key) {
  const lab = { quran: "Qur’an", book: /^ap-/.test(m.r) ? "Appendix" : "Entrusted Book", virtues: "Virtue", diseases: "Disease of the heart", prayer: "Prayers", community: "Community", giving: "Giving", lectures: "Talk" }[m.kind] || "Page", f = m.folder && !String(key).startsWith("f-") ? fGet(m.folder) : null, own = String(key).startsWith("f-");
  const word = /^word-/.test(m.r), inner = `<span class="k">${svg("bookmark", 11)} Bookmark · ${esc(word ? "Words to carry" : lab)} · ${esc(fShort(m.at))}${m.pinned ? " · Pinned" : ""}${f ? " · " + esc(f.name) : ""}</span><span class="t">${esc(m.label)}</span>`;
  const link = word ? `<button class="res" data-act="med-open" data-k="${esc(m.r.slice(5))}" style="border:0;background:none;text-align:left;font:inherit;cursor:pointer">${inner}</button>` : `<a class="res" href="#${esc(m.r)}">${inner}</a>`;
  return `<article class="fd flc" data-mark="${esc(m.r)}">${link}<div class="fdacts"><button class="fdi${m.pinned ? " on" : ""}" data-act="f-pinmark" data-r="${esc(m.r)}" aria-pressed="${!!m.pinned}" aria-label="${m.pinned ? "Pinned. Tap to unpin" : "Pin " + esc(m.label)}">${svg("tack", 17)}</button><button class="fdi${m.folder ? " on" : ""}" data-act="f-file" data-mark="${esc(m.r)}" aria-label="${m.folder ? "Move this bookmark to another folder" : "Add this bookmark to a folder"}">${svg("folder", 17)}</button><span class="sp"></span>${own ? `<button class="fdi" data-act="f-unmark" data-r="${esc(m.r)}" data-f="${esc(String(key).slice(2))}" aria-label="Take ${esc(m.label)} out of this folder">${svg("x", 16, 2.2)}</button>` : `<button class="fdi" data-act="f-mark" data-r="${esc(m.r)}" aria-label="Remove this bookmark">${svg("x", 16, 2.2)}</button>`}</div></article>`;
}
var _fListS = fList;
fList = function (key, empty, pagesWord) {
  if (FLS.key !== key) FLS = { key, q: "", f: "", old: 0 };
  const h = fold(FLS.q || "").trim(), w = FL_WORDS[key] || ["this folder", "Chats"], isManual = fSortMode(key) === "manual";
  const es0 = fSorted(key, fEntries(key)), ms0 = fMarks(key).slice().sort((a, b) => (!!b.pinned - !!a.pinned) || b.at - a.at);
  const eHit = e => !h || fold([e.title, e.text, (e.themes || []).join(" "), (e.ctx && e.ctx.label) || ""].join(" ")).includes(h), mHit = m => !h || fold(m.label || "").includes(h);
  const chips = [["", "All", es0.length + ms0.length]].concat(es0.length && ms0.length ? [["chat", w[1], es0.length], ["mark", pagesWord || "Bookmarks", ms0.length]] : [])
    .concat([["pin", "Pinned", es0.filter(e => e.pinned).length + ms0.filter(m => m.pinned).length], ["refl", "Reflected", es0.filter(e => e.reflected).length]].concat(key === "saved" ? [] : [["saved", "Saved", es0.filter(e => e.saved).length]]).filter(c => c[2]));
  let f = FLS.f; if (f && !chips.some(c => c[0] === f)) f = FLS.f = "";
  const manual = isManual && !h && !f;
  let es = es0.filter(e => f !== "mark" && (f !== "pin" || e.pinned) && (f !== "refl" || e.reflected) && (f !== "saved" || e.saved) && eHit(e));
  let ms = ms0.filter(m => f !== "chat" && f !== "refl" && f !== "saved" && (f !== "pin" || m.pinned) && mHit(m));
  if (FLS.old && !manual) { es = es.slice().reverse(); ms = ms.slice().reverse(); }
  const vsec = !h && !f && typeof fVerseSec === "function" ? fVerseSec(key) : "", any = es0.length + ms0.length > 0;
  const bar = plusBar({ id: "fl-bar", form: "fl-search", input: "fl-q", val: FLS.q, ph: key === "journal" ? "Search my journal" : key === "community" ? "Search my event searches" : key === "giving" ? "Search my charity searches" : "Search here", label: "Search " + w[0], plus: flPlus(key) });
  const tools = any ? `<div class="row" id="fl-tools" style="gap:8px;align-items:center;flex-wrap:wrap"><div class="chips sp" id="fl-f" role="radiogroup" aria-label="What to list" style="min-width:0">${chips.length > 1 ? chips.map(([k, l, n]) => `<button class="chip${f === k ? " gold" : " out"}" role="radio" aria-checked="${f === k}" data-act="fl-f" data-k="${k}">${esc(l)}${k ? " · " + n : ""}</button>`).join("") : ""}</div>
    <button class="chip out" id="fl-sort" data-act="fl-sort" aria-label="Order: ${FLS.old ? "oldest first" : "newest first"}. Tap to change" style="flex:none"${manual ? " disabled" : ""}>${svg(FLS.old ? "up" : "down", 13, 2.2)} ${FLS.old ? "Oldest" : "Newest"}</button>${es0.length > 1 ? `<button class="chip${isManual ? " gold" : " out"}" id="fl-manual" data-act="f-csort" data-key="${esc(key)}" data-m="${isManual ? "date" : "manual"}" aria-pressed="${isManual}" style="flex:none">${svg("sort", 13)} My order</button>` : ""}</div>` : "";
  const count = any ? `<p class="muted small" id="fl-count" style="margin:0 2px">${es.length + ms.length} ${es.length + ms.length === 1 ? "entry" : "entries"}${h ? ` for “${esc(FLS.q)}”` : ""}${manual ? " · use the arrows to arrange the chats" : ""}${h || f ? ` <button class="mini" data-act="fl-clear">Clear</button>` : ""}</p>` : "";
  const groups = gs => (gs.length > 1 ? `<div class="fcol fl-groups" style="gap:14px"><p class="kick" style="color:var(--muted)">${pagesWord || "Bookmarks"} · ${ms.length}, by kind</p>${gs.map(g => `<section class="fcol fl-g" style="gap:8px" data-g="${esc(g.lab)}"><p class="kick fl-gh">${esc(g.lab)} · ${g.ms.length}</p><div class="dvfeed list">${g.ms.map(m => flMarkCard(m, key)).join("")}</div></section>`).join("")}</div>` : `<section class="fcol" style="gap:8px"><p class="kick" style="color:var(--muted)">${pagesWord || "Bookmarks"} · ${ms.length}</p><div class="dvfeed list">${ms.map(m => flMarkCard(m, key)).join("")}</div></section>`);
  return `${bar}${tools}${count}
    ${!any && !vsec ? `<p class="empty">${empty}</p>` : ""}
    ${ms.length ? groups(fMarkGroups(ms)) : ""}${vsec}
    ${es.length ? `<section class="fcol flist" style="gap:8px">${ms.length ? `<p class="kick" style="color:var(--muted);margin-top:8px">${key === "community" || key === "giving" ? "Searches and chats" : "Chats and reflections"} · ${es.length}</p>` : ""}<div class="dvfeed list" id="fl-list">${es.map((e, i) => flEntryCard(e, key, manual, i, es.length)).join("")}</div></section>` : ""}
    ${any && !es.length && !ms.length ? `<p class="empty" id="fl-none">Nothing here matches that.</p>` : ""}`;
};
document.addEventListener("submit", ev => { const f = ev.target; if (!f || f.id !== "fl-search") return; ev.preventDefault(); const i = f.querySelector("input"); FLS.q = (i.value || "").trim(); i.blur(); render(); });
document.addEventListener("input", ev => { const t = ev.target; if (t && t.id === "fl-q" && t.value === "" && FLS.q) { FLS.q = ""; render(); const el = document.getElementById("fl-q"); if (el) el.focus(); } });
document.addEventListener("click", ev => {
  const b = ev.target.closest && ev.target.closest("[data-act='fl-f'],[data-act='fl-sort'],[data-act='fl-clear'],[data-act='fl-new-in']"); if (!b) return; const a = b.dataset.act;
  if (a === "fl-f") { FLS.f = b.dataset.k || ""; render(); }
  else if (a === "fl-sort") { FLS.old = FLS.old ? 0 : 1; render(); }
  else if (a === "fl-clear") { FLS.q = ""; FLS.f = ""; render(); }
  else if (a === "fl-new-in") { S.draftFolder = b.dataset.f || ""; location.hash = "#write"; }
});
