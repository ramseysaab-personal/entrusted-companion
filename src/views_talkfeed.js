/* ================= Talks: the feed with pictures, subcategories, filters and playlists (Ramsey, Dec 23 2026) =================
   "People are used to browsing thumbnails… I want the UI to have a very similar feel to YouTube, where you can see the
    thumbnails, the title, and a brief description… you find something you like, you hit it, and you add it to the bookmark.
    I like to even have them added to a playlist." "A filter button at the top, just above where the sort option is."
   "I want to be able to manage the subcategories… in the admin panel… control the order." "Filtered out by religion…
    Muslim, Christian, Jewish… universal be the general." "See, right within the feed, the type of file it is."

   What this file adds to views_lectures.js (the names in code still say "lecture"; see the note at the top of that file):
     the feed      each talk as a card: its picture (YouTube's own, for a recording; a drawn tile for a page, a book or a
                   file), what kind of thing it is, how long, the title, who, one line on when to choose it, and Save, Pin
                   and Playlist right on the card. The plain list is one tap away (profile.lview).
     subcategories the sheet's "Subcategory" column, as a row of chips above each list. An admin can move a talk to another.
     Filter        kind (video, podcast, page, book, PDF…), who it is first for, a virtue, a disease of the heart: only the
                   ones the talks of that tab carry.
     audience      the sheet's "Audience" column: Muslim, Christian, Jewish or Universal. A member who told us their faith
                   opens on that faith's talks and the universal ones; everything is one tap away, and the page says how
                   many are not shown. It never divides Sunni from Shia: no tradition is named on a list.
     playlists     the member's own, in their own order (profile.lists). A talk opened from a playlist moves through it.
     the admins    /admin.html can give a talk another subcategory or audience, put it first, or take it off the lists
                   (table app_talk_meta, sent with /api/lectures/public). The sheet stays the source; this lies over it.

   Kept on the profile:
     lview  "" | "list"        pictures, or the plain list
     laud   "" | "any" | "muslim" | "christian" | "jewish" | "all"     who the lists are for; "" follows the member's faith
     lists  [{ id, name, at, items: [talk ids] }]                      the member's playlists (at most 40, 200 talks each)
   Nothing here is a score, and nothing counts talks finished. The line under a picture shows where a member stopped
   listening, so they can return to it. A playlist is theirs alone and is never sent anywhere but their own profile. */
var TF = { f: {}, open: {}, cat: null, catOf: null, pl: "", ren: "", sure: "" };
var TF_AUD = [["any", "Everything"], ["muslim", "Muslim"], ["christian", "Christian"], ["jewish", "Jewish"], ["all", "Universal"]];
var TF_TYPES = { video: ["Video", "play"], short: ["Short", "play"], reel: ["Reel", "play"], podcast: ["Podcast", "mic"], site: ["Website", "link"], article: ["Article", "scroll"], ebook: ["Book", "book"], pdf: ["PDF", "file"], doc: ["Document", "file"], link: ["Link", "link"], file: ["File", "file"], image: ["Picture", "image"] };

/* ---------- the sheet's list with the admins' changes over it ---------- */
function tfReset() { TF.cat = null; }
function tfOver(l) { const m = (LECS.meta || {})[l.id]; return m ? { ...l, sub: m.sub || l.sub, aud: m.aud || l.aud, ord: +m.ord || 0, off: !!m.hide } : l; }
function tfCatalog() { if (!LEC) return []; if (TF.cat && TF.catOf === LEC) return TF.cat; TF.catOf = LEC; return (TF.cat = LEC.list.map(tfOver)); }

/* ---------- what kind of thing a talk is, as the feed names it ---------- */
function tfType(l) {
  const u = String(l.url || "").toLowerCase(), h = l.url ? lecHost(l.url) : "";
  if (l.vid) return l.short ? "short" : /podcast/i.test(l.format || "") ? "podcast" : "video";
  if (l.kind === "image" || l.kind === "file") return l.kind === "file" && l.file && /pdf/i.test(l.file.kind || "") ? "pdf" : l.kind;
  if (l.kind === "link") {
    if (/(^|\.)tiktok\.com$|(^|\.)instagram\.com$/.test(h) || (/facebook\.com$|fb\.watch$/.test(h) && /reel|watch|video/.test(u)) || /youtube\.com\/shorts\//.test(u)) return "reel";
    if (/open\.spotify\.com$|podcasts\.apple\.com$|(^|\.)soundcloud\.com$|overcast\.fm$|pca\.st$/.test(h)) return "podcast";
    if (/docs\.google\.com$|drive\.google\.com$/.test(h)) return "doc";
    return "link";
  }
  return TF_TYPES[l.kind] ? l.kind : "link";
}
var tfTypeName = l => TF_TYPES[tfType(l)] || TF_TYPES.link;

/* ---------- who the lists are for ---------- */
function tfAud() {
  const set = (S.profile && S.profile.laud) || ""; if (set) return set;
  const f = typeof persona === "function" ? persona().faith : ""; return /^(muslim|christian|jewish)$/.test(f || "") ? f : "any";
}
var tfAudOk = (l, a) => a === "any" || (a === "all" ? (l.aud || "all") === "all" : !l.aud || l.aud === "all" || l.aud === a);
function tfAudFilter(ls) { const a = tfAud(); return a === "any" ? ls : ls.filter(l => tfAudOk(l, a)); }
function tfAudNote(base, forMe, tab) {
  const n = base.length - forMe.length; if (!n) return ""; const a = tfAud(), lab = (TF_AUD.find(x => x[0] === a) || [])[1] || "";
  return `<div class="card fcol" id="l-audnote" style="gap:8px"><p class="muted small">${a === "all" ? `Showing the talks marked for everyone.` : `Showing the talks for ${esc(lab)} readers and the ones for everyone.`} ${n} more ${n === 1 ? "is" : "are"} here${tab === "faith" ? ", from teachers of other faiths" : ""}.</p><button class="mini" data-act="tf-aud" data-k="any" style="align-self:flex-start">Show everything</button></div>`;
}

/* ---------- the choices for one tab: a subcategory, a kind, a virtue, a disease ---------- */
var tfF = tab => TF.f[tab] || (TF.f[tab] = { sub: "", kind: "", virtue: 0, disease: "" });
function tfApply(ls, tab) {
  const f = tfF(tab);
  return ls.filter(l => (!f.sub || (l.sub || l.cat) === f.sub) && (!f.kind || tfType(l) === f.kind) && (!f.virtue || l.virtues.includes(f.virtue)) && (!f.disease || l.diseases.includes(f.disease)));
}
var tfView = () => (S.profile && S.profile.lview) || "";
var tfCount = (ls, key) => { const m = new Map(); for (const l of ls) for (const k of [].concat(key(l))) if (k) m.set(k, (m.get(k) || 0) + 1); return m; };

/* the subcategories of this tab, in the order they first appear, as chips that scroll sideways */
function tfSubBar(ls, tab) {
  const f = tfF(tab), subs = tfCount(ls, l => l.sub || l.cat); if (subs.size < 2) return "";
  return `<div class="tsubs" id="l-subs" role="group" aria-label="Subcategories"><button class="chip${f.sub ? "" : " gold"}" data-act="tf-sub" data-k="" aria-pressed="${!f.sub}">All</button>${[...subs].map(([k, n]) => `<button class="chip${f.sub === k ? " gold" : ""}" data-act="tf-sub" data-k="${esc(k)}" aria-pressed="${f.sub === k}">${esc(k)} <span class="muted" style="font-weight:400">${n}</span></button>`).join("")}</div>`;
}
/* the Filter button and the pictures-or-list switch; the choices open under them */
function tfBar(ls, tab) {
  const f = tfF(tab), open = !!TF.open[tab], view = tfView(), set = (S.profile && S.profile.laud) || "", a = tfAud();
  const n = (f.kind ? 1 : 0) + (f.virtue ? 1 : 0) + (f.disease ? 1 : 0) + (set ? 1 : 0);
  const kinds = tfCount(ls, tfType), vs = tfCount(ls, l => l.virtues), ds = tfCount(ls, l => l.diseases);
  if (open && ds.size && typeof DIS !== "undefined" && !DIS && typeof disLoad === "function") disLoad().then(() => { if (/^lectures/.test(route())) render(); });
  const dName = id => { const d = typeof disById === "function" && typeof DIS !== "undefined" && DIS ? disById(id) : null; return d ? d.en : id; };
  const vName = k => (VIRT.find(v => v.n === k) || {}).en || "Virtue " + k;
  const chosen = [f.kind ? [(TF_TYPES[f.kind] || [f.kind])[0], "kind"] : null, f.virtue ? [vName(f.virtue), "virtue"] : null, f.disease ? [dName(f.disease), "disease"] : null].filter(Boolean);
  return `<div class="row" id="l-bar" style="align-items:center;gap:8px"><button class="chip${n ? " gold" : ""}" id="l-fbtn" data-act="tf-open" aria-expanded="${open}" aria-controls="l-filter">${svg("filter", 14, 2)} Filter${n ? " · " + n : ""}</button>
    <span class="sp" style="display:flex;gap:6px;flex-wrap:wrap;min-width:0">${chosen.map(([lab, k]) => `<button class="chip out" data-act="tf-clear" data-k="${k}" aria-label="Remove the filter ${esc(lab)}">${esc(lab)} ${svg("x", 12, 2.2)}</button>`).join("")}</span>
    <span class="row" role="group" aria-label="How the talks are shown" style="gap:4px;flex:none"><button class="ib sm" data-act="tf-view" data-k="" aria-pressed="${view !== "list"}" aria-label="Show pictures"${view !== "list" ? ` style="color:var(--ol800);background:var(--ol100)"` : ""}>${svg("grid", 18)}</button><button class="ib sm" data-act="tf-view" data-k="list" aria-pressed="${view === "list"}" aria-label="Show a plain list"${view === "list" ? ` style="color:var(--ol800);background:var(--ol100)"` : ""}>${svg("rows", 18)}</button></span></div>
  ${open ? `<section class="card tfp" id="l-filter" aria-label="Filter the talks">
    ${kinds.size > 1 ? `<div class="fcol" style="gap:6px"><span class="fl">Kind</span><div class="chips" id="lf-kinds"><button class="chip${f.kind ? "" : " gold"}" data-act="tf-kind" data-k="">Any</button>${[...kinds].map(([k, c]) => `<button class="chip${f.kind === k ? " gold" : ""}" data-act="tf-kind" data-k="${k}" aria-pressed="${f.kind === k}">${svg((TF_TYPES[k] || TF_TYPES.link)[1], 13)} ${(TF_TYPES[k] || [k])[0]} <span class="muted" style="font-weight:400">${c}</span></button>`).join("")}</div></div>` : ""}
    <div class="fcol" style="gap:6px"><span class="fl">For</span><div class="chips" id="lf-aud">${TF_AUD.map(([k, lab]) => `<button class="chip${a === k ? " gold" : ""}" data-act="tf-aud" data-k="${k}" aria-pressed="${a === k}">${lab}</button>`).join("")}</div><span class="muted small">A faith shows its own talks and the universal ones.${set ? "" : a === "any" ? "" : " This follows what you told us about your faith."}</span></div>
    ${vs.size ? `<div class="fcol" style="gap:6px"><label class="fl" for="lf-virtue">A virtue it forms</label><select id="lf-virtue" class="fi" data-tf="virtue"><option value="">Any virtue</option>${[...vs].sort((x, y) => x[0] - y[0]).map(([k, c]) => `<option value="${k}"${f.virtue === k ? " selected" : ""}>${esc(vName(k))} (${c})</option>`).join("")}</select></div>` : ""}
    ${ds.size ? `<div class="fcol" style="gap:6px"><label class="fl" for="lf-disease">A disease of the heart it speaks to</label><select id="lf-disease" class="fi" data-tf="disease"><option value="">Any</option>${[...ds].sort((x, y) => (x[0] < y[0] ? -1 : 1)).map(([k, c]) => `<option value="${k}"${f.disease === k ? " selected" : ""}>${esc(dName(k))} (${c})</option>`).join("")}</select><span class="muted small">A link for study. A talk does not diagnose anyone, and neither does this app.</span></div>` : ""}
    <div class="row"><button class="btn sec sp" data-act="tf-clear" data-k="all">Clear</button><button class="btn sp" data-act="tf-open" id="lf-done">Show ${tfApply(ls, tab).length} ${tfApply(ls, tab).length === 1 ? "talk" : "talks"}</button></div></section>` : ""}`;
}

/* ---------- one talk as a card ---------- */
function tfThumb(l) {
  const ty = tfTypeName(l), p = lecPos()[l.id], long = lecLong(l), done = l.vid && l.secs && p && p.t > 30 ? Math.min(100, Math.round((p.t / l.secs) * 100)) : 0;
  return `<span class="ttile">${svg(ty[1], 26, 1.6)}<span>${esc(l.vid ? ty[0] : l.url ? lecHost(l.url) : l.file ? l.file.name || ty[0] : ty[0])}</span></span>${l.vid ? `<img class="tthi" loading="lazy" decoding="async" alt="" src="https://i.ytimg.com/vi/${esc(l.vid)}/hqdefault.jpg">` : ""}<span class="tbadge">${svg(ty[1], 11, 2.2)} ${ty[0]}</span>${long ? `<span class="tdur">${esc(long)}</span>` : ""}${done ? `<span class="tprog" style="width:${done}%"></span>` : ""}`;
}
function tfCard(l) {
  const r = "lecture-" + l.id, mk = fMarksAll().find(x => x.r === r), pls = tfInLists(l.id).length, line = l.when || l.sum || l.why || "";
  const meta = [l.by.join(", "), lecFmt(l), (l.sub || l.cat) !== lecMod(l.mod)[1] ? l.sub || l.cat : ""].filter(Boolean).join(" · ");
  return `<article class="tcard" data-lec="${esc(l.id)}" data-op="${(LECS.opened || {})[l.id] || 0}" data-type="${tfType(l)}" data-sub="${esc(l.sub || l.cat || "")}">
    <a class="tth" href="#${r}" aria-label="Open ${esc(l.title)}">${tfThumb(l)}</a>
    <div class="fcol" style="gap:0"><a class="ttitle" href="#${r}">${esc(l.title)}</a>
      <p class="tmeta">${esc(meta)}</p>${line ? `<p class="tsum">${esc(line)}</p>` : ""}
      <div class="tact"><button class="mini${mk ? " on" : ""}" data-act="f-mark" data-r="${r}" aria-pressed="${!!mk}" aria-label="${mk ? "Saved for later. Tap to remove" : "Save " + esc(l.title) + " for later"}">${svg("bookmark", 14, 2)} ${mk ? "Saved" : "Save"}</button><button class="mini${mk && mk.pinned ? " on" : ""}" data-act="f-pinmark" data-r="${r}" aria-pressed="${!!(mk && mk.pinned)}" aria-label="${mk && mk.pinned ? "Pinned to the top of Talks. Tap to unpin" : "Pin " + esc(l.title) + " to the top of Talks"}">${svg("tack", 14, 2)} ${mk && mk.pinned ? "Pinned" : "Pin"}</button><button class="mini${pls ? " on" : ""}" data-act="tf-save" data-id="${esc(l.id)}" aria-label="${pls ? "In " + pls + (pls === 1 ? " playlist" : " playlists") + ". Change" : "Add " + esc(l.title) + " to a playlist"}">${svg("plus", 14, 2.2)} Playlist${pls ? " · " + pls : ""}</button></div></div></article>`;
}
/* a talk as one small row with its picture: on a virtue's page and inside a playlist */
function tfMini(l, extra, pl) {
  const go = `href="#lecture-${esc(l.id)}"${pl ? ` data-act="tf-play" data-pl="${esc(pl)}"` : ""}`;
  return `<div class="tmini" data-lec="${esc(l.id)}"><a class="tth" ${go} aria-label="Open ${esc(l.title)}">${tfThumb(l)}</a><div class="sp" style="min-width:0"><a class="tmt" ${go} style="display:block;text-decoration:none"><span class="ttitle" style="font-size:15px">${esc(l.title)}</span><span class="tmeta" style="display:block">${esc([l.by.join(", "), tfTypeName(l)[0]].filter(Boolean).join(" · "))}</span></a>${extra || ""}</div></div>`;
}

/* ---------- playlists ---------- */
var tfLists = () => (S.profile && S.profile.lists) || [];
var tfInLists = id => tfLists().filter(p => (p.items || []).includes(id));
var tfListTalks = p => (p.items || []).map(lecById).filter(Boolean);
function tfPlaying(l) { const p = TF.pl && tfLists().find(x => x.id === TF.pl); if (!p || !(p.items || []).includes(l.id)) return null; return { id: p.id, name: p.name, talks: tfListTalks(p) }; }
function tfSaveSheet(id) {
  const l = lecById(id); if (!l) return; const ls = tfLists(); TF.at = route();
  sheet("tf-sheet", `<div class="row" style="align-items:center"><h2 class="serif sp" style="font-size:24px;font-weight:500">Add to a playlist</h2>${closeX("tf-sheet")}</div>
    <p class="muted small" style="margin-top:-6px">${esc(l.title)}</p>
    <div class="fcol" id="tf-pls" style="gap:8px">${ls.map(p => { const on = (p.items || []).includes(id); return `<button class="btn sec" data-act="tf-toggle" data-pl="${esc(p.id)}" data-id="${esc(id)}" aria-pressed="${on}" style="justify-content:flex-start;gap:10px;height:auto;min-height:48px;white-space:normal;text-align:left${on ? ";border-color:var(--ol600);background:var(--ol50)" : ""}">${svg(on ? "check" : "ul", 18)}<span class="sp">${esc(p.name)}<span class="muted small" style="display:block;font-weight:400">${(p.items || []).length} ${(p.items || []).length === 1 ? "talk" : "talks"}${on ? " · this one is in it" : ""}</span></span></button>`; }).join("") || `<p class="muted">You have no playlists yet. Name one below: a virtue you are working on, a season, a teacher.</p>`}</div>
    <form id="tf-newpl" data-id="${esc(id)}" class="row" style="gap:8px"><input id="tf-plname" class="fi sp" maxlength="60" placeholder="A new playlist’s name" autocomplete="off" aria-label="A new playlist’s name"><button class="btn" type="submit" style="width:auto;flex:none;padding:0 16px">Create</button></form>
    <p class="muted small">Playlists are yours alone. Find them in My Talks.</p>`);
}
function tfMyLists(q) {
  const ws = lecWords(q || ""), ls = tfLists().filter(p => !ws.length || ws.every(w => fold(p.name + " " + tfListTalks(p).map(l => l.title).join(" ")).includes(w)));
  return `<section class="card fcol" id="myl-lists" style="gap:0"><p class="kick">My playlists${ls.length ? " · " + ls.length : ""}</p>
    ${ls.length ? ls.map(p => { const ts = tfListTalks(p), secs = ts.reduce((n, l) => n + (l.secs || 0), 0); return `<a class="res" href="#lectures-list-${esc(p.id)}" style="display:flex;align-items:center;gap:12px"><span class="sp" style="min-width:0"><span class="t">${esc(p.name)}</span><span class="x">${ts.length} ${ts.length === 1 ? "talk" : "talks"}${secs ? " · " + lecDur(secs) : ""}</span></span>${svg("chev", 16)}</a>`; }).join("")
      : q ? `<p class="muted small" style="margin-top:8px">Nothing here matches “${esc(q)}”.</p>` : `<p class="muted small" style="margin-top:8px">None yet. On any talk, tap Playlist to gather talks in your own order: a virtue you are working on, a season, a teacher.</p>`}</section>`;
}
function viewPlaylist(id) {
  if (!LEC) { lecLoad(); return `<p class="muted dots">Opening the playlist</p>`; }
  const p = tfLists().find(x => x.id === id); if (!p) return `<p class="empty">This playlist isn’t here anymore.</p><a class="btn sec" href="#lectures-my">Back to My Talks</a>`;
  const ts = tfListTalks(p), secs = ts.reduce((n, l) => n + (l.secs || 0), 0), ren = TF.ren === id;
  return `<section class="card fcol" id="pl-head" style="gap:10px"><p class="kick">Playlist</p>
    ${ren ? `<form id="tf-renpl" data-pl="${esc(id)}" class="row" style="gap:8px"><input id="tf-renname" class="fi sp" maxlength="60" value="${esc(p.name)}" autocomplete="off" aria-label="The playlist’s name"><button class="btn" type="submit" style="width:auto;flex:none;padding:0 16px">Save</button></form>`
      : `<h2 style="font-size:24px;font-weight:600;line-height:1.2;color:var(--ink)">${esc(p.name)}</h2>`}
    <p class="muted small">${ts.length} ${ts.length === 1 ? "talk" : "talks"}${secs ? " · " + lecDur(secs) + " of recordings" : ""}. Yours alone, in your order.</p>
    <div class="row" style="flex-wrap:wrap;gap:8px">${ts.length ? `<a class="btn sp" href="#lecture-${esc(ts[0].id)}" data-act="tf-play" data-pl="${esc(id)}" style="flex-basis:100%">${svg("play", 16)} Start from the first</a>` : ""}<button class="btn sec sp" data-act="tf-ren" data-pl="${esc(id)}" style="min-width:110px">${svg("edit", 16)} Rename</button><button class="btn sec sp" data-act="tf-delpl" data-pl="${esc(id)}" style="min-width:110px">${svg("trash", 16)} ${TF.sure === id ? "Tap again to delete" : "Delete"}</button></div></section>
  <section class="card fcol" id="pl-items" style="gap:0">${ts.map((l, i) => tfMini(l, `<span class="row" style="gap:2px;margin:2px 0 -4px -8px"><button class="ib xs" data-act="tf-move" data-pl="${esc(id)}" data-id="${esc(l.id)}" data-d="-1" aria-label="Move ${esc(l.title)} up"${i ? "" : " disabled"}>${svg("up", 16)}</button><button class="ib xs" data-act="tf-move" data-pl="${esc(id)}" data-id="${esc(l.id)}" data-d="1" aria-label="Move ${esc(l.title)} down"${i < ts.length - 1 ? "" : " disabled"}>${svg("down", 16)}</button><button class="ib xs" data-act="tf-toggle" data-pl="${esc(id)}" data-id="${esc(l.id)}" aria-label="Take ${esc(l.title)} out of this playlist">${svg("x", 16)}</button></span>`, id)).join("")
    || `<p class="muted">Nothing in this playlist yet. On any talk, tap Playlist and choose this one.</p><a class="btn sec" href="#lectures" style="margin-top:10px">Browse the talks</a>`}</section>`;
}
async function tfPutLists(ls) { await Store.putProfile({ lists: ls.slice(0, 40) }); }

/* ---------- on a virtue's page: the talks tied to it in the sheet ---------- */
function tfVirtueTalks(n) {
  if (typeof LEC === "undefined" || !LEC) return ""; const hid = lecHid();
  const ts = tfAudFilter(lecAll().filter(l => !hid[l.id] && !l.off && !l.mine && l.virtues.includes(n))); if (!ts.length) return "";
  const head = ts.slice(0, 4), rest = ts.slice(4);
  return `<article class="card fcol" id="v-talks" style="gap:0"><p class="kick">Talks on this virtue · ${ts.length}</p>
    <p class="muted small" style="margin:6px 0 4px">Teachers, researchers and writers on what this virtue asks. The link to the virtue is ours, by theme: none of them is said to teach Entrusted Living.</p>
    ${head.map(l => tfMini(l)).join("")}${rest.length ? `<details class="fl-v" id="v-talks-more"><summary>Show all ${ts.length}</summary>${rest.map(l => tfMini(l)).join("")}</details>` : ""}</article>`;
}

function tfWire(r) { const sh = $("#tf-sheet"); if (sh && TF.at && TF.at !== r) sh.remove(); /* a sheet does not follow the member to another screen */
  if (/^lectures(-thinkers|-health|-other|-my)?$/.test(r)) TF.pl = ""; if (!r.startsWith("lectures-list-")) { TF.ren = ""; TF.sure = ""; } }

/* a picture YouTube does not have (or a device that is offline) leaves the drawn tile underneath */
document.addEventListener("error", ev => { const t = ev.target; if (t && t.classList && t.classList.contains("tthi")) t.remove(); }, true);
document.addEventListener("change", ev => {
  const t = ev.target; if (!t || !t.dataset || !t.dataset.tf) return; const tab = lecRoute(route()), f = tfF(tab);
  if (t.dataset.tf === "virtue") f.virtue = +t.value || 0; else if (t.dataset.tf === "disease") f.disease = t.value || "";
  render();
});
document.addEventListener("submit", async ev => {
  const f = ev.target; if (!f || (f.id !== "tf-newpl" && f.id !== "tf-renpl")) return; ev.preventDefault();
  if (f.id === "tf-newpl") {
    const name = ($("#tf-plname").value || "").trim().slice(0, 60), id = f.dataset.id; if (!name) { $("#tf-plname").focus(); return; }
    await tfPutLists(tfLists().concat([{ id: "p" + uid(), name, at: Date.now(), items: [id] }])); toast(`Added to “${name}”.`); tfSaveSheet(id);
  } else {
    const name = ($("#tf-renname").value || "").trim().slice(0, 60); if (!name) return; TF.ren = "";
    await tfPutLists(tfLists().map(p => p.id === f.dataset.pl ? { ...p, name } : p));
  }
});
document.addEventListener("click", async ev => {
  const b = ev.target.closest && ev.target.closest("[data-act^='tf-']"); if (!b) return; const a = b.dataset.act, tab = lecRoute(route()), f = tfF(tab);
  if (a === "tf-play") { TF.pl = b.dataset.pl || ""; return; } /* the link itself opens the talk */
  ev.preventDefault();
  if (a === "tf-sub") { f.sub = b.dataset.k || ""; render(); const el = document.querySelector(`#l-subs [aria-pressed="true"]`); if (el && el.scrollIntoView) el.scrollIntoView({ block: "nearest", inline: "center" }); }
  else if (a === "tf-kind") { f.kind = b.dataset.k || ""; render(); }
  else if (a === "tf-open") { TF.open[tab] = !TF.open[tab]; render(); }
  else if (a === "tf-clear") { const k = b.dataset.k; if (k === "all") { TF.f[tab] = { sub: f.sub, kind: "", virtue: 0, disease: "" }; if (S.profile.laud) { await Store.putProfile({ laud: "" }); return; } } else if (k === "virtue") f.virtue = 0; else f[k] = ""; render(); }
  else if (a === "tf-aud") await Store.putProfile({ laud: b.dataset.k || "" });
  else if (a === "tf-view") await Store.putProfile({ lview: b.dataset.k || "" });
  else if (a === "tf-save") tfSaveSheet(b.dataset.id);
  else if (a === "tf-toggle") {
    const id = b.dataset.id, pid = b.dataset.pl, was = tfLists().find(p => p.id === pid); if (!was) return; const on = (was.items || []).includes(id);
    await tfPutLists(tfLists().map(p => p.id === pid ? { ...p, items: on ? p.items.filter(x => x !== id) : (p.items || []).concat([id]).slice(0, 200) } : p));
    toast(on ? `Taken out of “${was.name}”.` : `Added to “${was.name}”.`); if ($("#tf-sheet")) tfSaveSheet(id);
  }
  else if (a === "tf-move") {
    const pid = b.dataset.pl, p = tfLists().find(x => x.id === pid); if (!p) return; const it = p.items.filter(x => lecById(x)), i = it.indexOf(b.dataset.id), j = i + +b.dataset.d; if (i < 0 || j < 0 || j >= it.length) return;
    [it[i], it[j]] = [it[j], it[i]]; await tfPutLists(tfLists().map(x => x.id === pid ? { ...x, items: it } : x));
  }
  else if (a === "tf-ren") { TF.ren = TF.ren === b.dataset.pl ? "" : b.dataset.pl; render(); const el = $("#tf-renname"); if (el) el.focus(); }
  else if (a === "tf-delpl") {
    const pid = b.dataset.pl; if (TF.sure !== pid) { TF.sure = pid; render(); setTimeout(() => { if (TF.sure === pid) { TF.sure = ""; if (route() === "lectures-list-" + pid) render(); } }, 4000); return; }
    TF.sure = ""; if (TF.pl === pid) TF.pl = ""; await tfPutLists(tfLists().filter(p => p.id !== pid)); toast("Playlist deleted. Its talks are still in Talks."); location.hash = "#lectures-my";
  }
});
