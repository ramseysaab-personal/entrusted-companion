/* ================= Actions on a conversation: copy, read aloud, feedback, share by link, pin, delete ================= */
function plain(t) { return String(t || "").replace(TAG_RE, "").replace(/\[\[\/?identity\]\]/g, "").replace(/\*\*(.+?)\*\*/g, "$1").replace(/(^|[^*\w])\*(?!\s)([^*\n]+?)\*(?!\w)/g, "$1$2").replace(/\n{3,}/g, "\n\n").trim(); }
/* The structured reflection (verse, words to carry, faithful responses) read as one reply. */
function reflText(e, old) {
  const r = old ? old.reflection : e.reflection; if (!r) return "";
  const steps = ((old ? old.steps : e.steps) || []).map(s => `${s.kind}: ${s.text}`);
  return [r.notice, r.pull, r.verse ? `“${r.verse.text}” (Qur’an ${r.verse.ref})` : "", r.bible ? `“${r.bible.text}” (${r.bible.ref})` : "", r.identity, r.hadith ? `“${r.hadith.text}” (${r.hadith.ref})` : "", r.witness, r.remember ? `Words to carry: ${r.remember}` : "", steps.length ? "Faithful responses:\n" + steps.map(s => "• " + s).join("\n") : "", r.release].filter(Boolean).join("\n\n");
}
function reflMsg(e) {
  return { t: "r", role: "assistant", content: reflText(e), refl: true, get fb() { return e.reflFb; }, set fb(v) { e.reflFb = v; } };
}
function chatText(e) {
  const th = (e.thread || []).filter(m => !m.syn);
  const out = [`${e.title || "Conversation"} · ${fmtDate(e.created)}`, "", e.kind === "identity" ? "" : `Me: ${e.text}`, e.ack && e.kind !== "identity" ? `Companion: ${e.ack}` : ""].filter(x => x !== "");
  for (const o of e.refls || []) out.push("", `Companion: ${reflText(e, o)}`);
  if (e.reflection) out.push("", `Companion: ${reflText(e)}`);
  for (const m of th) out.push("", `${m.role === "user" ? "Me" : "Companion"}: ${plain(m.content)}`);
  out.push("", "From Entrusted Companion. Its replies are for reflection and can be mistaken.");
  return out.join("\n");
}
/* A reply together with what it answered, ready to paste or send. */
function pairText(e, m) {
  if (m.refl) return [e.kind === "identity" ? "" : `Me: ${plain(e.text)}`, `Companion: ${m.content}`, "From Entrusted Companion. Its replies are for reflection and can be mistaken."].filter(Boolean).join("\n\n");
  const th = e.thread || []; const i = th.indexOf(m);
  const q = th.slice(0, i).reverse().find(x => x.role === "user" && !x.syn);
  const entry = e.kind === "identity" ? "" : plain(e.text);
  const asked = q ? plain(q.content) : entry;
  /* a short follow-up ("Yes", "Tell me more") needs the entry it grew from */
  const opening = q && entry && asked !== entry && asked.length < 60 ? `My entry: ${entry}` : "";
  return [opening, asked ? `Me: ${asked}` : "", `Companion: ${plain(m.content)}`, "From Entrusted Companion. Its replies are for reflection and can be mistaken."].filter(Boolean).join("\n\n");
}
function chatMessages(e) {
  const th = (e.thread || []).filter(m => !m.syn).map(m => ({ role: m.role, content: plain(m.content) }));
  const head = e.kind === "identity" ? [] : [{ role: "user", content: e.text }].concat(e.ack ? [{ role: "assistant", content: e.ack }] : []);
  return head.concat(e.reflection ? [{ role: "assistant", content: reflText(e) }] : [], th);
}

/* The row of small buttons under each reply. */
function msgBar(e, m) {
  const b = (act, icon, label, extra = "") => `<button class="ib xs" data-act="${act}" data-id="${e.id}" data-t="${m.t}" aria-label="${label}" title="${label}"${extra}>${svg(icon, 15)}</button>`;
  return `<div class="mbar">${b("m-copy", "copy", "Copy the question and this reply")}${S.tts ? b("m-read", S.speakT === m.t ? "stop" : "vol", S.speakT === m.t ? "Stop reading" : "Read aloud") : ""}
    ${b("m-up", "tup", "This was helpful", m.fb === "up" ? ' aria-pressed="true" style="color:var(--ol800);background:var(--ol100)"' : "")}${b("m-down", "tdown", "Report a problem or give feedback", m.fb === "down" ? ' aria-pressed="true" style="color:var(--gold);background:var(--ol100)"' : "")}
    ${typeof socApi === "function" && socApi() && e.kind !== "crisis" && e.kind !== "identity" ? `<button class="ib xs" data-act="soc-share-entry" data-id="${e.id}" aria-label="Repost: share this reflection on my page" title="Repost on my page">${svg("repost", 15)}</button>` : ""}${b("c-share", "share", "Share this conversation")}${b("f-file", "folder", e.folder && fGet(e.folder) ? "In the folder " + esc(fGet(e.folder).name) + ". Move it" : "Add to a folder", e.folder && fGet(e.folder) ? ' style="color:var(--ol800)"' : "")}${b("c-more", "dots", "More")}${typeof askChatBtn === "function" ? askChatBtn(e, m) : ""}</div>`;
}

/* Sheets */
function sheet(id, inner) { const old = $("#" + id); if (old) old.remove(); const d = document.createElement("div"); d.className = "sheet"; d.id = id; d.innerHTML = `<div role="dialog" aria-modal="true">${inner}</div>`; d.addEventListener("click", ev => { if (ev.target === d) d.remove(); }); document.body.append(d); return d; }
const closeX = id => `<button class="ib sm" data-act="sheet-close" data-s="${id}" aria-label="Close">${svg("x", 18)}</button>`;
var FB_CATS = ["Not aligned with the Qur’an", "A verse or reference is wrong", "Harmful or unsafe", "Not helpful", "Too long or hard to follow", "Something else"];
function openFeedback(e, m, rating) {
  sheet("fb-sheet", `<div class="row" style="align-items:center"><h2 class="serif sp" style="font-size:24px;font-weight:500">${rating === "up" ? "What helped?" : "Tell us what went wrong"}</h2>${closeX("fb-sheet")}</div>
    <p class="muted small">${rating === "up" ? "Optional. A few words help us know what to keep." : "Your note goes to the Entrusted team with this reply, so we can correct the Companion. Thank you for helping keep it faithful to the Qur’an."}</p>
    ${rating === "down" ? `<div class="chips" role="radiogroup" aria-label="What kind of problem">${FB_CATS.map((c, i) => `<button class="chip" role="radio" aria-checked="${i === 0 ? "true" : "false"}" data-act="fb-cat" data-c="${esc(c)}">${esc(c)}</button>`).join("")}</div>` : ""}
    <label class="fl" for="fb-note">${rating === "up" ? "Your note (optional)" : "What should it have said? (optional)"}</label><textarea id="fb-note" class="fi" rows="4"></textarea>
    <button class="btn" data-act="fb-send" data-id="${e.id}" data-t="${m.t}" data-r="${rating}">Send feedback</button>`);
}
async function sendFeedback(e, m, rating, category, note) {
  const th = (e.thread || []); const i = th.indexOf(m); const prevUser = m.refl ? null : th.slice(0, i).reverse().find(x => x.role === "user" && !x.syn);
  const payload = { entryId: e.id, t: m.t, rating, category: rating === "down" ? category : "", note, excerpt: plain(m.content).slice(0, 4000), question: (prevUser ? prevUser.content : e.text || "").slice(0, 2000) };
  if (window.APP_PLATFORM) await APP_PLATFORM.api("POST", "/api/feedback", payload);
  else { const list = (S.profile.feedback || []).slice(-49); list.push({ ...payload, at: Date.now() }); await Store.putProfile({ feedback: list }); }
  m.fb = rating; await Store.putEntry(e);
}
async function openShare(e) {
  const d = sheet("cs-sheet", `<div class="row" style="align-items:center"><h2 class="serif sp" style="font-size:24px;font-weight:500">Share this conversation</h2>${closeX("cs-sheet")}</div><div id="cs-body"><p class="dots muted">One moment</p></div>`);
  let st = {};
  if (window.APP_PLATFORM) { try { st = await APP_PLATFORM.api("GET", "/api/share/" + encodeURIComponent(e.id)); } catch (x) {} }
  paintShare(e, st);
}
function paintShare(e, st) {
  const box = $("#cs-body"); if (!box) return;
  const link = st && st.url ? location.origin + st.url : "";
  box.innerHTML = `<div class="fcol" style="gap:10px">
    ${window.APP_PLATFORM ? (link ? `<div class="soft fcol" style="gap:6px"><p class="kick" style="color:var(--ol800)">Public link</p><p class="small" style="word-break:break-all"><a href="${esc(link)}" target="_blank" rel="noopener">${esc(link)}</a></p>
        <p class="muted small">Anyone with this link can read this conversation as it was when you shared it. ${st.views ? `Viewed ${st.views} time${st.views === 1 ? "" : "s"}.` : ""}</p></div>
        <div class="row"><button class="btn sp" data-act="cs-copy" data-l="${esc(link)}">${svg("copy", 16)} Copy link</button>${navigator.share ? `<button class="btn sec sp" data-act="cs-send" data-l="${esc(link)}" data-id="${e.id}">${svg("share", 16)} Send</button>` : ""}</div>
        <button class="btn sec" data-act="cs-make" data-id="${e.id}">Update with the latest messages</button>
        <button class="btn ghost" data-act="cs-stop" data-id="${e.id}" style="color:var(--gold)">Stop sharing</button>`
      : `<p>Create a public link to this conversation. Anyone with the link can read it, including what you wrote. Your name and the rest of your journal are never shown.</p>
        <button class="btn" data-act="cs-make" data-id="${e.id}">${svg("share", 16)} Create public link</button>`)
      : `<p class="muted small">Public links work in the published app. Here you can copy the conversation or send it as a message.</p>`}
    <button class="btn sec" data-act="c-copy" data-id="${e.id}">${svg("copy", 16)} Copy the whole conversation</button>
    <p id="cs-msg" class="note" role="status"></p></div>`;
}
function openMore(e) {
  sheet("cm-sheet", `<div class="row" style="align-items:center"><h2 class="serif sp" style="font-size:24px;font-weight:500">${esc(e.title || "This conversation")}</h2>${closeX("cm-sheet")}</div>
    <button class="btn sec" data-act="f-title-open" data-id="${e.id}">${svg("edit", 16)} Rename</button>
    <button class="btn sec" data-act="pin" data-id="${e.id}" data-close="cm-sheet">${svg("tack", 16)} ${e.pinned ? "Unpin from the top" : "Pin to the top"}</button>
    <button class="btn sec" data-act="f-file" data-id="${e.id}">${svg("folder", 16)} ${e.folder && fGet(e.folder) ? "Move to another folder" : "Add to a folder"}</button>
    ${e.folder && fGet(e.folder) ? `<button class="btn sec" data-act="f-unfile" data-id="${e.id}">${svg("x", 16)} Remove from ${esc(fGet(e.folder).name)}</button>` : ""}
    <button class="btn sec" data-act="keep" data-id="${e.id}">${svg("bookmark", 16)} ${e.saved ? "Remove from saved" : "Save for later"}</button>
    <button class="btn sec" data-act="c-copy" data-id="${e.id}">${svg("copy", 16)} Copy the whole conversation</button>
    <button class="btn sec" data-act="c-share-open" data-id="${e.id}">${svg("share", 16)} Share by link</button>
    <button class="btn sec" data-act="f-arch" data-id="${e.id}">${svg("archive", 16)} ${e.archived ? "Move back to your Chat list" : "Archive"}</button>
    <button class="btn ghost" data-act="c-del" data-id="${e.id}" style="color:var(--gold)">${S.confirmDel === e.id ? "Tap again to delete this conversation" : "Delete this conversation"}</button>
    <p id="cm-msg" class="note" role="status"></p>`);
}

document.addEventListener("click", async ev => {
  const b = ev.target.closest("[data-act]"); if (!b) return; const a = b.dataset.act;
  if (!/^(m-|c-|cs-|fb-|sheet-close)/.test(a) && !(a === "pin" && b.dataset.close)) return;
  const e = b.dataset.id ? S.entries.find(x => x.id === b.dataset.id) : null;
  const m = e && b.dataset.t ? (b.dataset.t === "r" ? (e.reflection ? reflMsg(e) : null) : (e.thread || []).find(x => String(x.t) === b.dataset.t)) : null;
  if (a === "sheet-close") { const d = $("#" + b.dataset.s); if (d) d.remove(); return; }
  if (a === "pin") { const d = $("#" + b.dataset.close); if (d) setTimeout(() => d.remove(), 0); return; } /* the pin itself is handled in views_identity.js */
  if (a === "m-copy" && m) { toast((await copyText(pairText(e, m))) ? "Copied your question and the reply." : "Couldn’t copy here."); }
  else if (a === "m-read" && m && S.tts) {
    if (S.speakT === m.t) { S.speakT = null; try { S.tts.stop(); } catch (x) {} render(); return; }
    try { S.tts.stop(); } catch (x) {}
    S.speakT = m.t; render(); try { await S.tts.speak(m.refl ? m.content : plain(m.content), { rate: 0.95 }); } catch (x) {} if (S.speakT === m.t) { S.speakT = null; render(); }
  }
  else if ((a === "m-up" || a === "m-down") && m) openFeedback(e, m, a === "m-up" ? "up" : "down");
  else if (a === "fb-cat") { b.parentElement.querySelectorAll("[data-act=fb-cat]").forEach(x => x.setAttribute("aria-checked", x === b ? "true" : "false")); }
  else if (a === "fb-send" && m) {
    const cat = (document.querySelector("#fb-sheet [data-act=fb-cat][aria-checked=true]") || {}).dataset; const note = ($("#fb-note").value || "").trim();
    b.disabled = true;
    try { await sendFeedback(e, m, b.dataset.r, cat ? cat.c : "", note); const d = $("#fb-sheet"); if (d) d.remove(); toast(b.dataset.r === "up" ? "Thank you." : "Thank you. The Entrusted team will read this."); }
    catch (x) { b.disabled = false; toast("Couldn’t send feedback. Please try again."); }
  }
  else if ((a === "c-share" || a === "c-share-open") && e) { const d = $("#cm-sheet"); if (d) d.remove(); openShare(e); }
  else if (a === "c-more" && e) openMore(e);
  else if (a === "c-copy" && e) { const ok = await copyText(chatText(e)); const msg = $("#cs-msg") || $("#cm-msg"); if (msg) msg.textContent = ok ? "Copied the whole conversation." : "Couldn’t copy here."; else toast(ok ? "Copied." : "Couldn’t copy here."); }
  else if (a === "cs-make" && e && window.APP_PLATFORM) {
    b.disabled = true;
    try { const r = await APP_PLATFORM.api("POST", "/api/share", { entryId: e.id, title: e.title || "A conversation", messages: chatMessages(e) }); e.shared = r.id; await Store.putEntry(e); paintShare(e, r); const msg = $("#cs-msg"); if (msg) msg.textContent = "Your public link is ready."; }
    catch (x) { b.disabled = false; toast("Couldn’t create the link. Please try again."); }
  }
  else if (a === "cs-stop" && e && window.APP_PLATFORM) {
    try { await APP_PLATFORM.api("DELETE", "/api/share/" + encodeURIComponent(e.id)); delete e.shared; await Store.putEntry(e); paintShare(e, {}); const msg = $("#cs-msg"); if (msg) msg.textContent = "The link no longer works."; }
    catch (x) { toast("Couldn’t stop sharing. Please try again."); }
  }
  else if (a === "cs-copy") { const ok = await copyText(b.dataset.l); const msg = $("#cs-msg"); if (msg) msg.textContent = ok ? "Link copied." : "Couldn’t copy here. Press and hold the link to copy it."; }
  else if (a === "cs-send") { try { await navigator.share({ title: (e && e.title) || "A conversation", text: "A conversation from Entrusted Companion:", url: b.dataset.l }); } catch (x) {} }
  else if (a === "c-del" && e) {
    if (S.confirmDel !== e.id) { S.confirmDel = e.id; openMore(e); setTimeout(() => { if (S.confirmDel === e.id) { S.confirmDel = null; if ($("#cm-sheet")) openMore(e); } }, 4000); return; }
    S.confirmDel = null; const d = $("#cm-sheet"); if (d) d.remove(); await deleteConversation(e.id);
  }
});
async function deleteConversation(id) {
  const e = S.entries.find(x => x.id === id);
  if (e && e.shared && window.APP_PLATFORM) { try { await APP_PLATFORM.api("DELETE", "/api/share/" + encodeURIComponent(id)); } catch (x) {} }
  await Store.delEntry(id); toast("Deleted."); location.hash = "#chat";
}

/* ---------- swipe left on a journal row to delete it (touch screens) ---------- */
function swipeRow(id, inner) {
  return `<div class="swp" data-id="${id}"><button class="swp-del" data-act="swp-del" data-id="${id}" tabindex="-1" aria-label="Delete this conversation">${svg("trash", 18)}<span>Delete</span></button>${inner}</div>`;
}
/* the same, for a row that is not a link: a task (kind "task", the entry's id and the task's place) or an intention (kind "int") */
function swipeWrap(kind, id, i, inner, label, word) {
  word = word || "Delete";
  return `<div class="swp in" data-kind="${kind}" data-id="${id}"><button class="swp-del" data-act="swp-del" data-kind="${kind}" data-id="${id}" data-i="${i == null ? "" : i}" data-w="${word}" tabindex="-1" aria-label="${word} this ${label}">${svg(word === "Remove" ? "x" : "trash", 18)}<span>${word}</span></button><div class="swp-row">${inner}</div></div>`;
}
var SW = null;
function swClose(except) { document.querySelectorAll(".swp.open").forEach(w => { if (w !== except) { w.classList.remove("open", "conf"); const a = w.lastElementChild; a.style.transform = ""; const d = w.querySelector(".swp-del span"); if (d) d.textContent = d.parentElement.dataset.w || "Delete"; } }); }
document.addEventListener("touchstart", ev => {
  const row = ev.target.closest(".swp > a, .swp > .swp-row"); if (!row || ev.touches.length !== 1) { if (!ev.target.closest(".swp")) swClose(); return; }
  const w = row.parentElement; swClose(w);
  SW = { w, row, x: ev.touches[0].clientX, y: ev.touches[0].clientY, base: w.classList.contains("open") ? -104 : 0, dx: 0, lock: null };
}, { passive: true });
document.addEventListener("touchmove", ev => {
  if (!SW) return; const t = ev.touches[0]; const dx = t.clientX - SW.x, dy = t.clientY - SW.y;
  if (SW.lock === null && Math.abs(dx) + Math.abs(dy) > 8) SW.lock = Math.abs(dx) > Math.abs(dy) * 1.2 ? "x" : "y";
  if (SW.lock !== "x") return;
  ev.preventDefault(); SW.dx = dx;
  const x = Math.max(-140, Math.min(0, SW.base + dx)); SW.row.style.transition = "none"; SW.row.style.transform = `translateX(${x}px)`;
}, { passive: false });
document.addEventListener("touchend", () => {
  if (!SW) return; const s = SW; SW = null; s.row.style.transition = "";
  if (s.lock !== "x") return;
  const open = s.base + s.dx < -52; s.w.classList.toggle("open", open); s.row.style.transform = open ? "translateX(-104px)" : "";
  if (!open) s.w.classList.remove("conf");
  s.w.dataset.swiped = String(Date.now());
});
/* a tap on an open row closes it instead of opening the conversation */
document.addEventListener("click", ev => {
  const row = ev.target.closest(".swp > a, .swp > .swp-row"); if (!row) return; const w = row.parentElement;
  if (w.classList.contains("open") || Date.now() - (+w.dataset.swiped || 0) < 350) { ev.preventDefault(); ev.stopPropagation(); if (w.classList.contains("open")) swClose(); }
}, true);
document.addEventListener("click", async ev => {
  const b = ev.target.closest("[data-act=swp-del]"); if (!b) return; ev.preventDefault(); ev.stopPropagation();
  const w = b.closest(".swp"); const id = b.dataset.id;
  if (!w.classList.contains("conf")) { w.classList.add("conf"); b.querySelector("span").textContent = "Tap again"; return; }
  /* a talk is not deleted: it leaves this member's own lists, and can be shown again from My Talks */
  if (b.dataset.kind === "lec") { if (typeof lecRemove === "function") await lecRemove(id); return; }
  if (b.dataset.kind === "task" || b.dataset.kind === "int") {
    w.style.transition = "opacity .2s"; w.style.opacity = "0";
    if (b.dataset.kind === "int") await Store.delIntention(id);
    else { const en = S.entries.find(x => x.id === id), i = +b.dataset.i; if (en && en.tasks && en.tasks[i]) { en.tasks.splice(i, 1); await Store.putEntry(en); } }
    toast("Deleted."); setTimeout(() => render(), 180); return;
  }
  const e = S.entries.find(x => x.id === id);
  if (e && e.shared && window.APP_PLATFORM) { try { await APP_PLATFORM.api("DELETE", "/api/share/" + encodeURIComponent(id)); } catch (x) {} }
  w.style.transition = "opacity .2s"; w.style.opacity = "0";
  await Store.delEntry(id); toast("Deleted."); setTimeout(() => render(), 180);
}, true);

/* ----- feedback on a page of the book: the same form as on a reply, sent to the same place ----- */
var FB_PAGE_CATS = ["Something is unclear", "A reference or a fact looks wrong", "A typo or the wording", "The audio or the player", "An idea for sharing the book or app", "Something else"];
function pageFbRow(ref, label) {
  const mine = ((S.profile && S.profile.pageFb) || {})[ref];
  const btn = (r, ic, t) => `<button class="ib" data-act="like" data-ref="${esc(ref)}" data-label="${esc(label)}" data-r="${r}" aria-label="${t}" aria-pressed="${mine === r}"${mine === r ? ` style="color:var(--${r === "up" ? "ol800" : "gold"});background:var(--ol100)"` : ""}>${svg(ic, 18)}</button>`;
  return `<section class="card row" style="align-items:center;gap:10px" aria-label="Feedback"><p class="sp" style="font-size:15px;line-height:1.45"><b style="color:var(--ink)">Was this helpful?</b><span class="muted" style="display:block;font-size:14px">Tell us what helped, what to fix, or an idea for sharing.</span></p>${btn("up", "tup", "This was helpful")}${btn("down", "tdown", "Report a problem or give feedback")}</section>`;
}
function openPageFeedback(ref, label, rating) {
  sheet("fb-sheet", `<div class="row" style="align-items:center"><h2 class="serif sp" style="font-size:24px;font-weight:500">${rating === "up" ? "What helped?" : "Tell us what went wrong"}</h2>${closeX("fb-sheet")}</div>
    <p class="muted small" id="fb-sent">${esc(label)}. ${rating === "up" ? "Your like is saved" : "Your feedback is saved"}${typeof fbWhere === "function" ? fbWhere(ref) : " and goes to the Entrusted team"}. You can close this; a note is optional.</p>
    ${window.APP_PLATFORM ? `<label class="row small" id="fb-anonrow" style="gap:8px;align-items:flex-start"><input type="checkbox" id="fb-anon" data-act="fb-anon" data-ref="${esc(ref)}" data-label="${esc(label)}" data-r="${rating}"${S.profile && S.profile.fbanon ? " checked" : ""} style="margin-top:3px"><span class="sp">Give my feedback without my name <span class="muted">· kept as my usual choice</span></span></label>` : ""}
    ${rating === "down" ? `<div class="chips" role="radiogroup" aria-label="What kind of problem">${FB_PAGE_CATS.map((c, i) => `<button class="chip" role="radio" aria-checked="${i === 0 ? "true" : "false"}" data-act="fb-cat" data-c="${esc(c)}">${esc(c)}</button>`).join("")}</div>` : ""}
    <label class="fl" for="fb-note">${rating === "up" ? "Your note, or an idea for sharing the book and app (optional)" : "What should change? (optional)"}</label><textarea id="fb-note" class="fi" rows="4"></textarea>
    <button class="btn" data-act="pfb-send" data-ref="${esc(ref)}" data-label="${esc(label)}" data-r="${rating}">Send feedback</button>`);
}
document.addEventListener("click", async ev => {
  const b = ev.target.closest && ev.target.closest("[data-act=pfb-open],[data-act=pfb-send]"); if (!b) return; ev.preventDefault();
  if (b.dataset.act === "pfb-open") { openPageFeedback(b.dataset.ref, b.dataset.label, b.dataset.r); return; }
  const cat = (document.querySelector("#fb-sheet [data-act=fb-cat][aria-checked=true]") || {}).dataset, note = ($("#fb-note").value || "").trim(), r = b.dataset.r;
  const payload = { entryId: "page:" + b.dataset.ref, t: null, rating: r, category: r === "down" && cat ? cat.c : "", note, excerpt: b.dataset.label, question: "" };
  b.disabled = true;
  try {
    if (window.APP_PLATFORM) await APP_PLATFORM.api("POST", "/api/feedback", payload);
    else await Store.putProfile({ feedback: (S.profile.feedback || []).slice(-49).concat([{ ...payload, at: Date.now() }]) });
    const d = $("#fb-sheet"); if (d) d.remove();
    await Store.putProfile({ pageFb: { ...(S.profile.pageFb || {}), [b.dataset.ref]: r } });
    toast(r === "up" ? "Thank you." : "Thank you. The Entrusted team will read this.");
  } catch (x) { b.disabled = false; toast("Couldn’t send feedback. Please try again."); }
});
