/* ---------- Notes-style writing, tasks on the home screen, and returning to what you reflected on ----------
   1. Notes-style writing. The text stays plain, exactly as typed (the Companion reads it as written):
        - item      1. item      [ ] to do   [x] done      # Heading      **bold**   *italic*
      The format bar types these marks; the entry shows them as lists, tick boxes and headings.
   2. Every reflection remembers what it was written on (a verse, a virtue, a study, a day of the guide).
      That page lists your reflections on it, and each reflection links back to it. */
var NOTE_RX = { check: /^\s*(?:[-*•]\s+)?\[( |x|X)\]\s+(.*)$/, bullet: /^\s*[-*•]\s+(.*)$/, num: /^\s*(\d+)[.)]\s+(.*)$/, h1: /^#\s+(.*)$/, h2: /^##\s+(.*)$/ };
var noteInline = s => esc(s).replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/(^|[\s(])\*(?!\s)([^*]+?)\*(?=[\s).,;:!?]|$)/g, "$1<i>$2</i>");
function noteHtml(text, id, key) {
  const L = String(text || "").split("\n"); let out = "", kind = "", para = [];
  const flush = () => { if (para.length) { out += `<p>${para.map(noteInline).join("<br>")}</p>`; para = []; } };
  const to = k => { if (kind === k) return; flush(); if (kind) out += kind === "ol" ? "</ol>" : "</ul>"; if (k) out += k === "ol" ? "<ol>" : k === "chk" ? '<ul class="chk">' : "<ul>"; kind = k; };
  L.forEach((l, i) => {
    let m;
    if ((m = l.match(NOTE_RX.check))) { to("chk"); const on = m[1] !== " "; out += `<li class="${on ? "on" : ""}"><input type="checkbox"${on ? " checked" : ""} ${id ? `data-nchk="${i}" data-id="${id}" data-k="${esc(String(key))}"` : "disabled"} aria-label="${esc(m[2])}"><span>${noteInline(m[2])}</span></li>`; }
    else if ((m = l.match(NOTE_RX.h2))) { to(""); out += `<p class="nh2">${noteInline(m[1])}</p>`; }
    else if ((m = l.match(NOTE_RX.h1))) { to(""); out += `<p class="nh1">${noteInline(m[1])}</p>`; }
    else if ((m = l.match(NOTE_RX.num))) { to("ol"); out += `<li value="${+m[1]}">${noteInline(m[2])}</li>`; }
    else if ((m = l.match(NOTE_RX.bullet))) { to("ul"); out += `<li>${noteInline(m[1])}</li>`; }
    else if (!l.trim()) { to(""); flush(); }
    else { if (kind) to(""); para.push(l); }
  });
  to(""); flush(); return `<div class="nt">${out}</div>`;
}
/* Only two buttons: a bulleted list and a numbered list. (Tick boxes, headings, bold and italic typed in older
   entries are still shown properly; there is just no button for them.) `right` is placed at the far end of the row. */
var FMT = [["bullet", "Bulleted list", "ul"], ["num", "Numbered list", "ol"]];
function fmtButtons(target) { return FMT.map(([k, t, ic]) => `<button type="button" class="fb" data-act="fmt" data-k="${k}" data-for="${target}" aria-label="${t}" title="${t}">${svg(ic, 22)}</button>`).join(""); }
function fmtBar(target) { return `<div class="fmt" role="toolbar" aria-label="Lists">${fmtButtons(target)}</div>`; }
function fmtApply(ta, k) {
  const v = ta.value, s = ta.selectionStart, e = ta.selectionEnd;
  if (k === "b" || k === "i") { const w = k === "b" ? "**" : "*"; const sel = v.slice(s, e) || (k === "b" ? "bold" : "italic"); ta.value = v.slice(0, s) + w + sel + w + v.slice(e); ta.setSelectionRange(s + w.length, s + w.length + sel.length); }
  else {
    const ls = v.lastIndexOf("\n", s - 1) + 1; let le = v.indexOf("\n", e); if (le < 0) le = v.length;
    const strip = l => l.replace(/^\s*(?:#{1,2}\s+|(?:[-*•]\s+)?\[( |x|X)\]\s+|[-*•]\s+|\d+[.)]\s+)/, "");
    const has = { h1: /^#\s+/, bullet: /^\s*[-*•]\s+(?!\[)/, num: /^\s*\d+[.)]\s+/, check: /^\s*(?:[-*•]\s+)?\[( |x|X)\]\s+/ }[k];
    const block = v.slice(ls, le).split("\n"); const all = block.every(l => has.test(l));
    const nb = block.map((l, i) => all ? strip(l) : ({ h1: "# ", bullet: "• ", num: (i + 1) + ". ", check: "[ ] " }[k]) + strip(l)).join("\n");
    ta.value = v.slice(0, ls) + nb + v.slice(le); const pos = ls + nb.length; ta.setSelectionRange(pos, pos);
  }
  ta.dispatchEvent(new Event("input", { bubbles: true })); ta.focus();
}
/* tapping a tool or the send arrow must not take the cursor out of the text (the keyboard would close under the finger) */
for (const evn of ["pointerdown", "mousedown"]) document.addEventListener(evn, ev => { if (ev.target.closest && ev.target.closest(".fb, .cbar .send")) ev.preventDefault(); });
document.addEventListener("click", ev => { const b = ev.target.closest && ev.target.closest('[data-act="fmt"]'); if (!b) return; ev.preventDefault(); const ta = document.getElementById(b.dataset.for); if (ta) fmtApply(ta, b.dataset.k); });
/* Enter continues a list; Enter on an empty item ends it. (The short reply box sends on Enter, so it is left alone.) */
document.addEventListener("keydown", ev => {
  if (ev.key !== "Enter" || ev.shiftKey || ev.isComposing) return; const ta = ev.target;
  if (!ta || ta.tagName !== "TEXTAREA" || !/^(w-text|j-text|ed-text)$/.test(ta.id)) return;
  const v = ta.value, s = ta.selectionStart; if (s !== ta.selectionEnd) return;
  const ls = v.lastIndexOf("\n", s - 1) + 1; const m = v.slice(ls, s).match(/^(\s*)(?:((?:[-*•]\s+)?\[(?: |x|X)\]\s+)|([-*•]\s+)|(\d+)([.)])\s+)(.*)$/); if (!m) return;
  ev.preventDefault();
  if (!m[6].trim()) { ta.value = v.slice(0, ls) + v.slice(s); ta.setSelectionRange(ls, ls); }
  else { const ins = "\n" + m[1] + (m[2] ? "[ ] " : m[3] ? m[3] : (+m[4] + 1) + m[5] + " "); ta.value = v.slice(0, s) + ins + v.slice(s); ta.setSelectionRange(s + ins.length, s + ins.length); }
  ta.dispatchEvent(new Event("input", { bubbles: true }));
});
/* ticking a box inside a saved entry or message */
document.addEventListener("change", async ev => {
  const c = ev.target.closest && ev.target.closest("input[data-nchk]"); if (!c) return;
  const e = byId(c.dataset.id); if (!e) return; const k = c.dataset.k, i = +c.dataset.nchk;
  const flip = t => { const L = String(t).split("\n"); if (L[i] != null) L[i] = L[i].replace(/\[( |x|X)\]/, c.checked ? "[x]" : "[ ]"); return L.join("\n"); };
  const src = k === "entry" ? e.text : ((e.thread || []).find(x => String(x.t) === k) || {}).content;
  const mm = String(src || "").split("\n")[i] && String(src).split("\n")[i].match(NOTE_RX.check);
  if (mm) { const ck = k + "|" + mm[2]; e.chkAt = e.chkAt || {}; if (c.checked) e.chkAt[ck] = Date.now(); else delete e.chkAt[ck]; }
  if (k === "entry") e.text = flip(e.text); else { const m = (e.thread || []).find(x => String(x.t) === k); if (m) m.content = flip(m.content); }
  await Store.putEntry(e); render();
});

/* Checklist items typed in an entry also show in My tasks on the home screen. They stay in the entry as written:
   ticking one on either screen ticks it on both, and the ✕ on Home only takes it off the Home list. */
function checkRows(e, lastJ) {
  const rows = [], hide = e.chkHide || {}, at = e.chkAt || {};
  const scan = (text, key) => String(text || "").split("\n").forEach((l, i) => {
    const m = l.match(NOTE_RX.check); if (!m) return; const on = m[1] !== " ", ck = key + "|" + m[2];
    if (hide[ck] || (on && !((at[ck] || 0) > lastJ))) return;
    rows.push({ done: on, html: `<div class="jt${on ? " done" : ""}"><input type="checkbox" data-nchk="${i}" data-id="${e.id}" data-k="${esc(String(key))}"${on ? " checked" : ""} aria-label="${esc(m[2])}"><a class="sp tt" href="#entry-${e.id}">${noteInline(m[2])}</a><button class="jx" data-act="chk-edit" data-id="${e.id}" data-k="${esc(String(key))}" data-line="${i}" data-text="${esc(m[2])}" aria-label="Edit this task">${svg("edit", 14)}</button><button class="jx" data-act="chk-hide" data-id="${e.id}" data-ck="${esc(ck)}" aria-label="Take this off My tasks">${svg("x", 14)}</button></div>` });
  });
  scan(e.text, "entry"); (e.thread || []).forEach(m => { if (m.role === "user" && !m.syn) scan(m.content, m.t); });
  return rows;
}
document.addEventListener("click", async ev => {
  const b = ev.target.closest && ev.target.closest('[data-act="chk-hide"]'); if (!b) return; const e = byId(b.dataset.id); if (!e) return;
  e.chkHide = { ...(e.chkHide || {}), [b.dataset.ck]: 1 }; await Store.putEntry(e); toast("Taken off My tasks. It is still in the entry."); render();
});

/* ---------- returning to what you reflected on ---------- */
function ctxMatch(c, x) { if (!c || !x || c.kind !== x.kind) return false; if (c.kind === "verse") return c.ref === x.ref; if (c.n != null || x.n != null) return String(c.n) === String(x.n); return true; }
function reflectionsOn(r) {
  const m = /^(surah|study)-(\d+)$/.exec(r);
  if (m) return S.entries.filter(e => e.ctx && ((/^(surah|study)$/.test(e.ctx.kind) && String(e.ctx.n) === m[2]) || (e.ctx.kind === "verse" && String(e.ctx.ref).split(":")[0] === m[2])));
  const c = ctxFor(r); return c ? S.entries.filter(e => e.ctx && ctxMatch(c, e.ctx)) : [];
}
function myReflections(r) {
  if (r === "write" || !S.loaded) return ""; const es = reflectionsOn(r); if (!es.length) return "";
  const plain = t => String(t || "").replace(/^\s*(?:#{1,2}\s+|(?:[-*•]\s+)?\[( |x|X)\]\s+|[-*•]\s+|\d+[.)]\s+)/gm, "").replace(/\*\*/g, "");
  const all = S.reflAll === r, snip = t => { t = plain(t).replace(/\s+/g, " ").trim(); return t.length > 140 ? t.slice(0, 139) + "…" : t; };
  return `<section class="card fcol" style="gap:2px" aria-label="Your reflections here"><p class="kick">Your reflections here · ${es.length}</p>
    <p class="muted small" style="margin-bottom:4px">Everything you have written or asked from this page. Open one to return to it.</p>
    ${es.slice(0, all ? 200 : 5).map(e => `<a class="res" href="#entry-${e.id}"><span class="k">${esc(fmtDate(e.created))}${e.ctx.kind === "verse" ? " · Qur’an " + esc(e.ctx.ref) : ""}</span><span class="t">${esc(e.title || firstWords(plain(e.text)))}</span><span class="x">${esc(snip(e.text))}</span></a>`).join("")}
    ${es.length > 5 && !all ? `<button class="mini" data-act="refl-all" style="align-self:flex-start;margin-top:6px">Show all ${es.length}</button>` : ""}</section>`;
}
function ctxBack(e) {
  const c = e.ctx; if (!c || !c.label) return "";
  const href = c.go ? "#" + c.go : { virtue: "#virtue-" + c.n, disease: "#disease-" + c.n, sound: "#sound-heart", truth: "#truth-" + c.n, study: "#study-" + c.n, surah: "#surah-" + c.n, day: "#day-" + c.n, quran: "#quran", book: "#book", lecture: c.n ? "#lecture-" + c.n : "#lectures" }[c.kind] || "";
  const n = S.entries.filter(x => x.id !== e.id && x.ctx && ctxMatch(c, x.ctx)).length;
  const inner = `${svg("back", 13)}<span>Written on <b>${esc(c.label)}</b>${n ? ` · ${n} more of yours there` : ""}</span>`;
  return c.kind === "verse" ? `<button class="srcl" data-act="goverse" data-r="${esc(c.ref)}">${inner}</button>` : href ? `<a class="srcl" href="${href}">${inner}</a>` : `<p class="srcl">${inner}</p>`;
}
document.addEventListener("click", ev => { const b = ev.target.closest && ev.target.closest('[data-act="refl-all"]'); if (b) { S.reflAll = route(); render(); } });
