/* ---------- links in an entry (Ramsey, Dec 24 2026) ----------
   "During the New entry chats, you already built in the capability to add an image on the bottom left of the chat. I want you to add a
    link button too… The chat entry can use the same logic that you did for the talks and the prayer entries… Include a thumbnail of the
    URL just like you did in the Talks module with a link to view it and chat about it… walk them through the creation of a new talk or
    new prayer add."

   A link is kept on the entry (entry.links: { url, vid, t, feed, kind, title, tauto, by, pv, img, looked }). It comes from the link button
   beside the picture button, or from an address typed in the entry itself (three at most). After the entry is saved the server reads the
   link's own name, channel and picture, exactly as it does for a talk (lecLook's two routes). Under the entry each link is a small row
   with its picture that opens it inside the app, with "Add to My Talks" and "Add to My Prayers".

   What the Companion is told: the link's kind, name, channel and address, and that it has NOT watched, heard or read it. It never puts
   words in a speaker's mouth. A picture is still never sent to the AI (the standing rule). Nothing here spends an AI call of its own:
   the reading of a link is made when the member adds it to My Talks or My Prayers, as for any talk. */
var ELINK = { pending: [], open: false, own: "" };
var elParts = u => { try { return typeof lecLinkParts === "function" ? lecLinkParts(String(u || "").trim()) : null; } catch (e) { return null; } };
var elHost = p => (p.vid ? "youtube.com" : typeof lecHost === "function" ? lecHost(p.url) : "");
var elName = p => p.title || (typeof lecGuessTitle === "function" ? lecGuessTitle(p) : "") || elHost(p) || "A link";
var elSame = (a, b) => (a.vid && a.vid === b.vid) || (!a.vid && !b.vid && a.url === b.url);
function linkAddButton() { return typeof lecLinkParts === "function" ? `<button type="button" class="fb" data-act="el-add" aria-label="Add a link" title="Add a link" aria-expanded="${ELINK.open ? "true" : "false"}">${svg("link", 20)}</button>` : ""; }
function linkPending() {
  const chips = ELINK.pending.map((p, i) => `<span class="chip out cfold el-chip">${svg("link", 13)}<span class="el-n">${esc(elName(p))}</span><button type="button" data-act="el-drop" data-i="${i}" aria-label="Remove this link" style="border:0;background:none;color:inherit;padding:0 0 0 2px;display:inline-flex">${svg("x", 13, 2.2)}</button></span>`).join("");
  return `${ELINK.open ? `<div class="row" id="el-row" style="gap:6px;align-items:center;margin:6px 0 2px"><input id="el-url" class="search" type="url" inputmode="url" autocomplete="off" placeholder="Paste a link: a video, a reel, a podcast, an article" aria-label="A link to add to your entry" style="margin:0;flex:1;min-width:0;min-height:40px"><button type="button" class="mini" data-act="el-put" style="flex:none">Add</button></div>` : ""}${chips ? `<div class="chips" id="el-pending" style="margin:4px 0 2px">${chips}</div>` : ""}`;
}
/* what the entry keeps: the links added by the button, then the addresses written in the entry itself */
function elTake(text) {
  const out = ELINK.pending.slice(); ELINK.pending = []; ELINK.open = false;
  for (const m of String(text || "").match(/https?:\/\/[^\s<>"'）)\]]+/gi) || []) { const p = elParts(m.replace(/[.,;:!?]+$/, "")); if (p && !out.some(o => elSame(o, p))) out.push(p); }
  return out.slice(0, 3).map(p => ({ kind: p.kind || "", url: p.url || "", vid: p.vid || "", t: p.t || 0, ...(p.feed ? { feed: p.feed } : {}), title: elName(p), tauto: true }));
}
/* the link's own name, channel and picture, read by the server as for a talk */
async function elLook(id) {
  const P = window.APP_PLATFORM, e = S.entries.find(x => x.id === id); if (!P || !P.api || !e || !(e.links || []).length) return;
  let changed = false;
  for (const k of e.links) {
    if (k.looked) continue;
    try {
      const d = k.vid ? await P.api("GET", "/api/lectures/meta?v=" + encodeURIComponent(k.vid)) : await P.api("GET", "/api/lectures/look?u=" + encodeURIComponent(k.url));
      if (d) { const t = String(d.title || "").replace(/\s+/g, " ").trim().slice(0, 140), by = String(d.author || d.by || "").slice(0, 80);
        if (t && k.tauto) { k.title = t; k.tauto = false; } if (by) k.by = by; if (d.pv) k.pv = String(d.pv); else if (d.img) k.img = String(d.img).slice(0, 600);
        if (d.feed && d.feed.type) { k.feed = d.feed; k.kind = "feed"; } }
    } catch (x) {}
    k.looked = true; changed = true;
  }
  if (changed) { const now = S.entries.find(x => x.id === id); if (now) { now.links = e.links; await Store.putEntry(now); if (route() === "entry-" + id) render(); } }
}
var elMine = k => (typeof lecMine === "function" ? lecMine().find(y => !y.file && elSame({ vid: y.vid || "", url: y.url || "" }, k)) : null);
function elShape(k, i) {
  const l = typeof lecShape === "function" ? lecShape({ id: "e" + i, title: k.title, url: k.url, vid: k.vid, t: k.t, feed: k.feed }, false) : null; if (!l) return null;
  if (k.pv && !l.pv) l.pv = k.pv; if (k.img && !l.img) l.img = k.img; return l;
}
/* under a saved entry: each link as a small row with its picture, and the two ways to keep it */
function elStrip(e) {
  const ks = (e && e.links) || []; if (!ks.length || typeof lecShape !== "function") return "";
  return `<div class="fcol" id="el-list" style="gap:8px">${ks.map((k, i) => {
    const l = elShape(k, i); if (!l) return ""; const mine = elMine(k), kind = typeof lecKind === "function" ? lecKind(l)[0] : "Link", code = typeof lecShareCode === "function" ? lecShareCode({ ...l, tauto: k.tauto }) : "";
    const line = [k.vid ? "Recording" : kind, elHost(k), k.by].filter(Boolean).join(" · "), href = mine ? "#lecture-" + mine.id : code ? "#lecture-from-" + code : k.url;
    return `<div class="el-item fcol" data-el="${i}" style="gap:6px"><a class="chrow eprow tsm" href="${esc(href)}"${mine || !code ? "" : ` data-act="el-open" data-code="${esc(code)}"`} aria-label="Open ${esc(k.title)}" style="text-decoration:none"><span class="tth epth">${typeof tfThumb === "function" ? tfThumb(l) : ""}</span><span class="sp" style="min-width:0"><span class="cht">${esc(k.title)}</span><span class="chm">${esc(line)}</span><span class="chm">${mine ? (mine.mod === "prayer" ? "In My Prayers" : "In My Talks") + " · open it to listen, read and reflect" : "Open it here, and reflect on it with your Companion"}</span></span></a>
      ${mine ? "" : `<div class="tact" style="margin:0"><button class="mini" data-act="el-take" data-e="${esc(e.id)}" data-i="${i}">${svg("plus", 14, 2.2)} Add to My Talks</button><button class="mini" data-act="el-pray" data-e="${esc(e.id)}" data-i="${i}">${svg("plus", 14, 2.2)} Add to My Prayers</button></div>`}</div>`;
  }).join("")}</div>`;
}
/* what the Companion is told about them */
function elCtx(e) {
  const ks = (e && e.links) || []; if (!ks.length) return "";
  return `\nLINKS THE PERSON ATTACHED TO THIS ENTRY:\n${ks.map((k, i) => { const mine = elMine(k), an = mine && mine.an ? mine.an : null; return `${i + 1}. ${k.vid ? "a YouTube recording" : k.kind === "feed" ? "a playlist or a podcast" : "a link (" + elHost(k) + ")"}: “${k.title}”${k.by ? ", by or from " + k.by : ""}. ${k.vid ? "https://youtu.be/" + k.vid : k.url}${an && an.sum ? ` Your earlier reading of it (${typeof lecBasis === "function" ? lecBasis(mine, an) : "from its name and their note"}): ${String(an.sum).slice(0, 300)}` : ""}`; }).join("\n")}
You have NOT watched, heard or read ${ks.length === 1 ? "it" : "them"}: you know only the name, the channel and what the person wrote. Say so plainly once if it matters, never guess at what was said in it, and never put words in a speaker's mouth. Reflect with them on what drew them to it and what it is shaping in them, and bring the Qur'an and the Entrusted virtues to the subject its name points to. The app shows each link under their entry with its picture and two buttons, “Add to My Talks” and “Add to My Prayers”: when it seems worth keeping, tell them in one short sentence that they can add it there, and that once added the app relates it to the virtues and they can return to it. Offer My Prayers only for a recitation, a supplication, remembrance or a guided sitting.\n`;
}

document.addEventListener("click", async ev => {
  const b = ev.target.closest && ev.target.closest("[data-act]"); if (!b) return; const a = b.dataset.act;
  if (!/^el-/.test(a)) return;
  const keep = () => { const t = $("#w-text"); if (t) S.draft = t.value; };
  if (a === "el-add") { keep(); ELINK.open = !ELINK.open; render(); const i = $("#el-url"); if (i) i.focus(); }
  else if (a === "el-put") {
    const i = $("#el-url"), p = elParts(i ? i.value : ""); if (!p) { toast("That doesn’t look like a link. Paste the whole address."); return; }
    keep(); if (ELINK.pending.length >= 3) { toast("Three links for one entry is the most."); return; }
    if (!ELINK.pending.some(o => elSame(o, p))) ELINK.pending.push(p); ELINK.open = false; render();
  }
  else if (a === "el-drop") { keep(); ELINK.pending.splice(+b.dataset.i, 1); render(); }
  else if (a === "el-open") { ELINK.own = b.dataset.code || ""; }
  else if (a === "el-take" || a === "el-pray") {
    const e = S.entries.find(x => x.id === b.dataset.e), k = e && (e.links || [])[+b.dataset.i]; if (!k) return;
    if (a === "el-pray") { if (typeof LECS !== "undefined") { LECS.form = null; LECS.pre = { url: k.vid ? "https://www.youtube.com/watch?v=" + k.vid + (k.t ? "&t=" + k.t + "s" : "") : k.url }; } location.hash = "#prayer-add"; return; }
    b.disabled = true;
    const rec = { id: "u" + uid(), at: Date.now(), ask: "", why: "", mod: "", modSet: false, sub: "", vsel: [], dsel: [], kind: k.kind, url: k.url, vid: k.vid, t: k.t, ...(k.feed ? { feed: k.feed } : {}), ...(k.by ? { by: k.by } : {}), ...(k.pv ? { pv: k.pv } : k.img ? { img: k.img } : {}), title: k.title, tauto: !!k.tauto, from: e.id };
    await Store.putProfile({ mylecs: lecMine().concat([rec]) }); toast("Added to My Talks."); render();
    if (typeof lecLook === "function") lecLook(rec.id).then(() => (typeof lecRead === "function" ? lecRead(rec.id) : null)).then(() => { if (route() === "entry-" + e.id) render(); });
  }
});
document.addEventListener("keydown", ev => { if (ev.key === "Enter" && ev.target && ev.target.id === "el-url") { ev.preventDefault(); const b = document.querySelector('[data-act="el-put"]'); if (b) b.click(); } });
