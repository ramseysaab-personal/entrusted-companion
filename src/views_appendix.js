/* ================= Appendix: Glossary, Visuals, Frameworks, Sources =================
   The book's appendix as one place (#appendix). The Glossary opens in place, as before. Each visual,
   framework and note on sources has a page of its own (#ap-<id>) that can be pinned, saved and filed,
   searched, shared, and offered by the Companion with a [[page:<id>]] tag.
   The words come from src/content/appendix_pages.json: "body" is the manuscript's own text; "words"
   writes out what is inside a picture, so it can be read on a phone and found by search.
   The pictures are in public/appendix/ (the Claude preview carries them beside its page). */
var APPX = (() => { try { return J("d-appx") || []; } catch (e) { return []; } })();
var AP_SEC = [["glossary", "Glossary"], ["visuals", "Visuals"], ["frameworks", "Frameworks"], ["sources", "Sources"]];
var AP_ONE = { visuals: "Visual", frameworks: "Framework", sources: "Sources" };
var apGet = id => APPX.find(p => p.id === id);
var apIn = sec => APPX.filter(p => p.sec === sec);
/* marks in the text: **bold**, *italic*, [words](https://…), [Chapter 13](ch:13), [5:8](v:5:8), and verse numbers in brackets */
function apInline(t) {
  let h = esc(t).replace(/\[([^\]]+)\]\((ch:(\d+)|v:([\d:–-]+)|go:[A-Za-z0-9-]+|https?:\/\/[^)\s]+)\)/g, (m, lab, to, ch, v) => {
    if (to.startsWith("go:")) return `<a class="vref" href="#${to.slice(3)}">${lab}</a>`;
    if (ch) { const c = CHAP[+ch]; return c ? `<a class="vref" href="#day-${c.day}">${lab}</a>` : lab; }
    if (v) return `<button class="vref" data-act="verse" data-r="${v}">${lab}</button>`;
    return `<a class="vref" href="${to}" target="_blank" rel="noopener">${lab.length > 44 && /^https?:/.test(lab) ? esc(cHost(lab.replace(/&amp;/g, "&"))) : lab}</a>`;
  });
  h = h.replace(/\*\*\*(.+?)\*\*\*/g, "<b><i>$1</i></b>").replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/(^|[^*\w])\*(?!\s)([^*\n]+?)\*(?!\w)/g, "$1<i>$2</i>");
  return refLinks(h);
}
var apPlain = t => String(t || "").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/\*+/g, "");
function apText(p) {
  const out = [p.title, p.pic || "", p.sum || ""], walk = bs => { for (const b of bs || []) {
    if (b.p || b.note || b.h) out.push(b.p || b.note || b.h); if (b.quote) out.push(b.quote.join(" ")); if (b.list) out.push(b.list.join(". ")); if (b.olist) out.push(b.olist.join(" "));
    if (b.pairs) out.push(b.pairs.map(x => x.join(": ")).join(". ")); if (b.table) out.push(b.table.head.join(" · "), b.table.rows.map(r => r.join(" · ")).join(". ")); } };
  walk(p.body); walk(p.words); return apPlain(out.join(" \n"));
}
/* A table is a real table on a wide screen. On a phone each row becomes a small block: the first cell as its title,
   the others one under another with their column's name, because three columns of sentences cannot fit side by side. */
function apTable(t, cmp) {
  const n = t.head.length, lab = i => (cmp || (n > 2 && i > 0)) && t.head[i] ? ` data-h="${esc(apPlain(t.head[i]))}"` : "";
  return `<div class="aptw"><table class="apt${cmp ? " cmp" : ""}${n > 2 ? " n3" : ""}"><thead><tr>${t.head.map(c => `<th scope="col">${apInline(c)}</th>`).join("")}</tr></thead>
    <tbody>${t.rows.map(r => `<tr>${r.map((c, i) => i === 0 && !cmp ? `<th scope="row">${apInline(c)}</th>` : `<td${lab(i)}>${apInline(c)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
}
function apBlock(b, p, inWords) {
  if (b.img) return apFigure(b, p);
  if (b.p) return `<p>${apInline(b.p)}</p>`;
  if (b.note) return `<p class="muted" style="font-style:italic;font-size:15px">${apInline(b.note)}</p>`;
  if (b.h) return `<h3 class="kick" style="margin-top:8px">${apInline(b.h)}</h3>`;
  if (b.quote) return `<blockquote class="apq">${b.quote.map(l => `<p>${apInline(l)}</p>`).join("")}</blockquote>`;
  if (b.list) return `<ul class="apl">${b.list.map(l => `<li>${apInline(l)}</li>`).join("")}</ul>`;
  if (b.olist) return `<ol class="apl apol">${b.olist.map(l => `<li>${apInline(l)}</li>`).join("")}</ol>`;
  if (b.pairs) return `<dl class="apd">${b.pairs.map(([k, v]) => `<div><dt>${apInline(k)}</dt><dd>${apInline(v)}</dd></div>`).join("")}</dl>`;
  if (b.table) return apTable(b.table, !!inWords && b.table.head.length === 2);
  return "";
}
function apFigure(b, p) {
  return `<figure class="apfig"><button class="apimg" data-act="ap-zoom" data-id="${esc(p.id)}" aria-label="Make this picture larger"><img src="appendix/${esc(b.img)}" width="${b.iw}" height="${b.ih}" alt="${esc(b.alt || p.title)}" loading="lazy"></button>
    <figcaption class="row" style="align-items:center;gap:8px"><span class="muted small sp">${esc(p.pic || p.title)}</span><button class="mini" data-act="ap-zoom" data-id="${esc(p.id)}">${svg("search", 13)} Larger</button></figcaption></figure>`;
}
var apThumb = p => { const im = (p.body || []).find(b => b.img); return im ? `<img class="apth" src="appendix/t-${esc(im.img)}" alt="" width="60" height="48" loading="lazy">` : `<span class="apth">${svg(p.sec === "sources" ? "book" : "scroll", 20)}</span>`; };
var apRow = (p, kick) => `<a class="res aprow" href="#ap-${esc(p.id)}">${apThumb(p)}<span class="sp" style="min-width:0">${kick ? `<span class="k">${esc(kick)}</span>` : ""}<span class="t">${esc(p.title)}</span><span class="x">${esc(p.sum || "")}</span></span>${svg("chev", 16)}</a>`;
var apTabs = cur => `<nav class="seg ap4" aria-label="Parts of the appendix">${AP_SEC.map(([k, l]) => `<a href="#appendix${k === "glossary" ? "" : "-" + k}"${k === cur ? ' aria-current="page"' : ""}>${l}</a>`).join("")}</nav>`;

function viewAppendix(tab) {
  tab = AP_SEC.some(x => x[0] === tab) ? tab : "glossary";
  const intro = { glossary: "The book’s key terms, Arabic words, and the people and sources it names. Tap a term to read it.",
    visuals: "The pictures and charts of the book. Open one to see it larger, read it in words, save it, or ask your Companion about it.",
    frameworks: "The book’s frameworks, each on a page of its own.",
    sources: "Where the book’s teaching comes from, and the people it learns from." }[tab];
  let body = "";
  if (tab === "glossary") body = viewGlossary(true);
  else {
    const ps = apIn(tab), groups = [];
    for (const p of ps) { const g = tab === "visuals" ? (p.ch ? "From the chapters" : "From the appendix") : ""; let x = groups.find(y => y[0] === g); if (!x) groups.push(x = [g, []]); x[1].push(p); }
    body = groups.map(([g, items]) => `<section>${g ? `<h2 class="kick" style="color:var(--muted)">${esc(g)} · ${items.length}</h2>` : ""}${items.map(p => apRow(p, p.ch ? "Chapter " + p.ch : "")).join("")}</section>`).join("")
      + (tab === "sources" ? `<section><a class="res aprow" id="ap-hadiths" href="#hadiths"><span class="apth">${svg("scroll", 20)}</span><span class="sp"><span class="t">Hadith compared · Sunni and Shia sources</span><span class="x">Every report cited in the book and the app, beside a related source from the other tradition.</span></span>${svg("chev", 18)}</a><a class="res aprow" id="ap-figures" href="#figures"><span class="apth">${svg("people", 20)}</span><span class="sp"><span class="t">Prophets, Imams and companions</span><span class="x">A short study of each life, with talks, prayers and a question to carry.</span></span>${svg("chev", 18)}</a><a class="res aprow" href="#appendix" data-act="ap-people"><span class="apth">${svg("people", 20)}</span><span class="sp"><span class="t">People and sources named in the book</span><span class="x">Prophets, honored figures, writers and where the quotations come from, in the Glossary.</span></span>${svg("chev", 16)}</a></section>` : "");
  }
  return `${apTabs(tab)}<p class="muted" style="font-size:15px">${intro}</p>${body}`;
}
function viewApPage(id) {
  const p = apGet(id); if (!p) return `<p class="empty">This page isn’t here anymore.</p><a class="btn sec" href="#appendix">Open the Appendix</a>`;
  const list = apIn(p.sec), i = list.indexOf(p), prev = list[i - 1], next = list[i + 1], ch = p.ch && CHAP[p.ch];
  return `<div><p class="kick">${esc(p.frm || "Appendix")}</p><h2 class="serif" style="font-size:26px;line-height:1.2;font-weight:500;color:var(--ink);margin-top:4px">${esc(p.title)}</h2></div>
  <div class="apbody fcol" style="gap:12px">${p.body.map(b => apBlock(b, p)).join("")}</div>
  ${(p.words || []).length ? `<section class="card fcol apwords" style="gap:10px"><div><p class="kick">In words</p><p class="muted small" style="margin-top:2px">What the picture says, written out so it is easy to read on a small screen.</p></div>${p.pic ? `<p class="serif" style="font-size:20px;color:var(--ink)">${esc(p.pic)}</p>` : ""}${p.words.map(b => apBlock(b, p, true)).join("")}</section>` : ""}
  <div class="fcol" style="gap:8px">
    <button class="btn" data-act="ap-ask" data-id="${esc(p.id)}">${svg("chat", 16)} Ask your Companion about this</button>
    ${p.go === "truths" ? `<a class="btn sec" href="#truths">${svg("scroll", 16)} Read the Seven Truths</a>` : ""}${p.go === "purpose" ? `<a class="btn sec" href="#purpose">${svg("edit", 16)} Write your own purpose statement</a>` : ""}${p.go === "virtues" ? `<a class="btn sec" href="#virtues">${svg("leaf", 16)} Open the Forty Entrusted Virtues</a>` : ""}${p.go === "diseases" ? `<a class="btn sec" href="#diseases">${svg("pulse", 16)} Open the Forty Diseases of the Heart</a>` : ""}${p.go === "community" ? `<a class="btn sec" href="#community">${svg("people", 16)} Open Community</a>` : ""}${p.go === "chat" ? `<button class="btn sec" data-act="journal-new">${svg("edit", 16)} Start a journal entry</button>` : ""}
    ${ch ? `<a class="btn sec" href="#day-${ch.day}">${svg("book", 16)} Read it in Chapter ${p.ch} · Day ${ch.day}</a>` : ""}</div>
  <nav class="row apnav" style="gap:8px" aria-label="More in ${esc(AP_SEC.find(x => x[0] === p.sec)[1])}">${prev ? `<a class="mini sp" href="#ap-${esc(prev.id)}" style="justify-content:flex-start;min-width:0">${svg("back", 13)}<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(prev.title)}</span></a>` : `<span class="sp"></span>`}${next ? `<a class="mini sp" href="#ap-${esc(next.id)}" style="justify-content:flex-end;min-width:0"><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(next.title)}</span>${svg("chev", 13)}</a>` : `<span class="sp"></span>`}</nav>`;
}
/* the picture, as large as the screen allows; tap it to make it larger still and move around it */
function apZoom(id) {
  const p = apGet(id), im = p && p.body.find(b => b.img); if (!im) return;
  const d = document.createElement("div"); d.id = "ap-zoom"; d.className = "apz"; d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true"); d.setAttribute("aria-label", p.title);
  d.innerHTML = `<div class="apz-bar"><span class="sp" style="min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(p.pic || p.title)}</span><button class="mini" data-act="ap-zoom-in" aria-pressed="false">Larger</button><button class="ib sm" data-act="ap-zoom-close" aria-label="Close">${svg("x", 18)}</button></div>
    <div class="apz-pan"><img src="appendix/${esc(im.img)}" alt="${esc(im.alt || p.title)}" width="${im.iw}" height="${im.ih}"></div>`;
  document.body.append(d); document.body.style.overflow = "hidden"; const b = d.querySelector("[data-act=ap-zoom-close]"); if (b) b.focus();
}
function apZoomClose() { const d = $("#ap-zoom"); if (d) { d.remove(); document.body.style.overflow = ""; } }
/* search: the pages of the appendix, by title first and then by what they say */
function apSearch(Q, q) {
  const fq = fold(q).trim(), out = [], seen = new Set();
  for (const p of APPX) { const ft = fold(p.title + " " + (p.pic || "")); if (fq.length > 2 && ft.includes(fq)) { seen.add(p); out.push({ p, s: 30 }); } }
  srank(APPX.filter(p => !seen.has(p)), Q, apText, 12).forEach(x => out.push({ p: x.it, s: x.s, rel: x.rel }));
  return out;
}
/* what the Companion is told: the pages it can offer, and what each picture says */
function apCorpus() {
  if (!APPX.length) return "";
  return "\n\nAPPENDIX PAGES THE APP CAN OPEN (id | kind | title | what it shows). To offer one, use its [[page:id]] tag:\n" + APPX.map(p => `${p.id} | ${AP_ONE[p.sec]} | ${p.title}${p.pic && p.pic !== p.title ? " (" + p.pic + ")" : ""} | ${p.sum}`).join("\n")
    + "\n\nWHAT THE BOOK'S PICTURES SAY (the words inside each visual):\n" + APPX.filter(p => (p.words || []).length).map(p => `[${p.id}] ${p.pic || p.title}: ${apText({ title: "", words: p.words }).replace(/\s*\n\s*/g, " ").trim()}`).join("\n");
}
function apCtx(id) {
  const p = apGet(id); if (!p) return null;
  return { kind: "book", label: `${AP_ONE[p.sec]} · ${p.title}`, text: clip(apText({ title: "", body: p.body, words: p.words }).replace(/\s+/g, " "), 900), prompts: [`Help me understand “${p.title}”: `, `Where I see “${p.title}” in my own life: `, "A question about this: "] };
}
document.addEventListener("click", ev => {
  const b = ev.target.closest && ev.target.closest("[data-act^='ap-']"); if (!b) { if (ev.target.id === "ap-zoom") apZoomClose(); return; } const a = b.dataset.act;
  if (a === "ap-zoom") { ev.preventDefault(); apZoom(b.dataset.id); }
  else if (a === "ap-zoom-close") apZoomClose();
  else if (a === "ap-zoom-in") { const d = $("#ap-zoom"); const on = !d.classList.contains("big"); d.classList.toggle("big", on); b.setAttribute("aria-pressed", on ? "true" : "false"); b.textContent = on ? "Fit the screen" : "Larger"; }
  else if (a === "ap-ask") { ev.preventDefault(); S.draftPrompt = ""; S.draft = ""; S.wctx = apCtx(b.dataset.id); location.hash = "#write"; }
  else if (a === "ap-people") { S.apJump = "People and Sources"; }
});
document.addEventListener("click", ev => { const im = ev.target.closest && ev.target.closest("#ap-zoom .apz-pan img"); if (im) { const b = document.querySelector("#ap-zoom [data-act=ap-zoom-in]"); if (b) b.click(); } });
document.addEventListener("keydown", ev => { if (ev.key === "Escape" && $("#ap-zoom")) apZoomClose(); });
window.addEventListener("hashchange", () => { apZoomClose(); if (S.apJump && route() === "appendix") { const el = document.getElementById("gl-" + fold(S.apJump).replace(/[^a-z]+/g, "-")); S.apJump = null; if (el) el.scrollIntoView({ block: "start" }); } });
