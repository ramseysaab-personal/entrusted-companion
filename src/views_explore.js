/* ================= Explore the Qur'an =================
   A panel over the reader for one verse, with four views in a fixed order:
   Understand, Our Shared Ground, Reflect, Live It.
   What it shows comes from the server (/api/explore/…): for members only what has been reviewed and released;
   for the admin and the reviewers a private preview, always marked as a research draft.
   The opening lines from Quran.com (/api/tafsir) are shown as they always were.
   Nothing here is written, completed or reconciled by the app or the Companion. */
var XV = [["understand", "Understand", "What does this verse mean according to the scholars?"], ["shared", "Our Shared Ground", "What understanding do these scholars share?"],
  ["reflect", "Reflect", "What does this invite me to examine within my heart?"], ["live", "Live It", "How can I respond faithfully today?"]];
var X_INTRO = "We may come from different traditions and inherit different understandings. Yet we turn toward the same God, read the same Qur’an, and share the responsibility of shaping our hearts and our character before Him. Here, we seek to understand our differences with humility and cultivate what brings us closer to God.";
var X_LENS = "These reflections connect the scholarly readings above to the Entrusted Living framework and everyday practice.";
var X_DIFF = { EMPHASIS: "a difference of emphasis", SCOPE: "a difference in scope", NARRATION_CITED: "a difference in the narrations cited", LEGAL: "a legal difference" };
var X_TYPE = { TRUTH: "The Seven Truths", CHAMBER: "The Four Chambers", CENTER: "The one center", LANGUAGE: "The heart", VIRTUE: "A virtue" };
var EX = { open: false, key: "", view: "understand", pushed: false, data: {}, live: {}, src: "", pair: 0, about: false };
var EXS = null, EXSUR = {};   /* what this person may see; per chapter, the verses that have something to explore */

function exParse() { const m = /~x(\d{1,3}):(\d{1,3})(?:\.(understand|shared|reflect|live))?$/.exec(location.hash || ""); return m ? { key: `${+m[1]}:${+m[2]}`, view: m[3] || "understand" } : null; }
function exHref(key, view, base) { return `#${base || "surah-" + key.split(":")[0]}~x${key}.${view || "understand"}`; }
async function exState() {
  if (EXS) return EXS;
  if (!window.APP_PLATFORM) return (EXS = { public: false, preview: false, virtueLinks: false, role: "" });
  try { EXS = await APP_PLATFORM.api("GET", "/api/explore/state"); } catch (e) { return { public: false, preview: false, virtueLinks: false, role: "" }; }
  return EXS;
}
var exDraftQ = () => (EXS && EXS.preview ? "&draft=1" : "");
var exShort = s => String((s && s.work) || "").replace(/^Tafsir\s+/i, "").replace(/\s+fī\s.+$/i, "").trim();
var exSrc = id => { const d = EX.data[EX.key]; if (!d) return null; for (const p of d.pairs) if (p.payload.sources[id]) return p.payload.sources[id]; return null; };
var exPair = () => { const d = EX.data[EX.key]; return d && d.pairs.length ? d.pairs[Math.min(EX.pair, d.pairs.length - 1)] : null; };
/* the works stored for this verse, Sunni first; a person's own tradition decides which opens first */
function exWorks() {
  const d = EX.data[EX.key], seen = new Set(), out = [];
  if (d) for (const p of d.pairs) for (const r of p.payload.readings) if (!seen.has(r.source)) { seen.add(r.source); out.push({ id: r.source, reading: r, src: p.payload.sources[r.source], pair: d.pairs.indexOf(p) }); }
  return out.sort((a, b) => (a.src.tradition === "Sunni" ? 0 : 1) - (b.src.tradition === "Sunni" ? 0 : 1));
}
function exDefaultSrc() {
  const w = exWorks(); if (!w.length) return "qf";
  const mine = typeof myPath === "function" && myPath() === "J" ? "Shia" : "Sunni";
  return (w.find(x => x.src.tradition === mine) || w[0]).id;
}

/* ---------- opening, closing and the address bar ---------- */
function exOpen(key, view, base) {
  if (EX.open && EX.key === key) return exView(view || "understand");
  history.pushState(null, "", exHref(key, view, base || route())); EX.pushed = true; exSync();
}
function exClose() { if (!EX.open) return; if (EX.pushed) { EX.pushed = false; history.back(); } else { history.replaceState(null, "", "#" + route()); exSync(); } }
function exView(v) { EX.view = v; history.replaceState(null, "", exHref(EX.key, v, route())); exPaint(); const t = $("#xp-t-" + v); if (t) t.focus(); }
function exSync() {
  const want = exParse(), el = $("#xp");
  if (!want) { if (el) el.remove(); document.body.classList.remove("xp-open"); if (EX.open) { EX.open = false; const b = EX.from && document.querySelector(EX.from); if (b) b.focus(); } return; }
  const fresh = !EX.open || EX.key !== want.key;
  EX.open = true; EX.key = want.key; EX.view = want.view;
  if (fresh) { EX.src = ""; EX.pair = 0; EX.about = false; const [s, a] = want.key.split(":").map(Number); S.vsel = { s, a }; }
  if (!$("#xp")) { const d = document.createElement("div"); d.id = "xp"; d.className = "xp"; d.addEventListener("click", ev => { if (ev.target === d) exClose(); }); document.body.append(d); document.body.classList.add("xp-open"); }
  exPaint(); if (fresh) { exLoad(want.key); const h = $("#xp-title"); if (h) h.focus({ preventScroll: true }); const vc = $(`#v-${want.key.replace(":", "-")}`); if (vc && isWide()) setTimeout(() => vc.scrollIntoView({ block: "center" }), 60); }
}
window.addEventListener("hashchange", exSync);
function wireExplore(r) {
  if (exParse()) { if (S.loaded && QURAN) exSync(); } else if (EX.open) exSync();
  if (r.startsWith("surah-")) exMarkSurah(+r.slice(6));
  if (r.startsWith("virtue-")) exVirtue(+r.slice(7));
  if (r.startsWith("study-")) exStudyLoad();
}
async function exLoad(key) {
  await exState();
  if (!EX.data[key]) {
    let d = { ok: true, key, draft: false, pairs: [] };
    if (window.APP_PLATFORM) { try { d = await APP_PLATFORM.api("GET", `/api/explore/verse?key=${encodeURIComponent(key)}${exDraftQ()}`); } catch (e) {} }
    EX.data[key] = d;
  }
  if (EX.open && EX.key === key) { if (!EX.src) EX.src = exDefaultSrc(); exPaint(); if (EX.src === "qf") exLive(); }
}
/* the opening lines of a commentary from Quran.com, by way of this app's server, as before */
async function exLive(id) {
  const key = EX.key, want = id || (S.profile && +S.profile.tafsir) || "", ck = key + "|" + want;
  if (!window.APP_PLATFORM || EX.live[ck]) return exPaint();
  try { const d = await APP_PLATFORM.api("GET", `/api/tafsir?key=${encodeURIComponent(key)}${want ? "&id=" + want : ""}`); EX.live[ck] = d; if (d.ok) EX.live[key + "|" + d.source.id] = d; }
  catch (e) { EX.live[ck] = { ok: false, reason: "unavailable" }; }
  if (EX.open && EX.key === key) exPaint();
}

/* ---------- the panel ---------- */
function exPaint() {
  const el = $("#xp"); if (!el) return;
  const [s, a] = EX.key.split(":").map(Number), v = QURAN && QURAN.map.get(EX.key), nm = (sName(s) || [])[2] || "", d = EX.data[EX.key], draft = d && d.draft;
  const closed = S.profile && S.profile.xintro === 0, vi = XV.find(x => x[0] === EX.view) || XV[0], keepY = ($("#xp-b") || {}).scrollTop || 0, sameView = el.dataset.view === EX.view && el.dataset.key === EX.key;
  el.dataset.view = EX.view; el.dataset.key = EX.key;
  el.innerHTML = `<div class="xp-in" role="dialog" aria-modal="${isWide() ? "false" : "true"}" aria-labelledby="xp-title">
    <header class="xp-h"><div class="sp"><p class="kick">Explore the Qur’an</p><h2 id="xp-title" tabindex="-1">${esc(nm)} · ${s}:${a}</h2></div><button class="ib sm" data-act="xp-close" aria-label="Close and return to the verse">${svg("x", 18)}</button></header>
    ${draft ? `<p class="xp-draft xp-top" role="note" id="xp-draft">${esc(d.label)}</p>` : ""}
    <div class="xp-b" id="xp-b">
      ${v ? `<blockquote class="xp-v"><p lang="ar" dir="rtl" class="arv">${esc(v[2])}</p><p class="ven">${esc(v[3])}</p></blockquote>` : ""}
      <details class="xp-intro"${closed ? "" : " open"} id="xp-intro"><summary><span class="kick">An introduction from Entrusted Living</span>${svg("chev", 16)}</summary><p>${esc(X_INTRO)}</p></details>
      <div class="xp-tabs" role="tablist" aria-label="Four ways to explore this verse">${XV.map(x => `<button role="tab" id="xp-t-${x[0]}" aria-selected="${x[0] === EX.view}" aria-controls="xp-panel" tabindex="${x[0] === EX.view ? 0 : -1}" data-act="xp-view" data-v="${x[0]}">${x[1]}</button>`).join("")}</div>
      <section role="tabpanel" id="xp-panel" aria-labelledby="xp-t-${vi[0]}" class="fcol" style="gap:12px"><div><h3>${vi[1]}</h3><p class="xp-q">${vi[2]}</p></div>
        ${!d ? `<p class="muted dots">Opening</p>` : EX.view === "shared" ? exShared() : EX.view === "reflect" ? exReflect() : EX.view === "live" ? exLiveIt() : exUnderstand()}
        ${d && draft ? exReview() : ""}</section>
    </div></div>`;
  const b = $("#xp-b"); if (b && sameView) b.scrollTop = keepY;
}
var exNone = what => `<p class="soft small">${what}</p>`;
function exAbout(src) {
  const rows = [["Scholar", src.scholar], ["Lived", src.dates], ["Place", src.place], ["Tradition", [src.tradition, src.school].filter(Boolean).join(" · ")], ["Method", src.method], ["Work", [src.work, src.arabic].filter(Boolean).join(" · ")], ["Written in", src.language], ["Edition", src.edition], ["Translator", src.translator], ["History", src.history], ["Scholarly context", src.context]].filter(r => r[1]);
  return `<details class="xp-about"${EX.about ? " open" : ""} id="xp-about"><summary>About This Scholar ${svg("chev", 14)}</summary><dl>${rows.map(r => `<dt>${r[0]}</dt><dd${r[0] === "Work" ? ' dir="auto"' : ""}>${esc(r[1])}</dd>`).join("")}</dl></details>`;
}
function exContext(id) {
  const p = exPair(), c = p && p.payload.context.find(x => x.source === id); if (!c) return "";
  const rows = [["Period", c.period], ["Timing and order", c.timing], ["Occasion reported for the chapter", c.occasion], ["Central theme", c.theme]].filter(r => r[1]);
  return `<details class="xp-about"><summary>Historical context of the chapter ${svg("chev", 14)}</summary><dl>${rows.map(r => `<dt>${r[0]}</dt><dd>${esc(r[1])}</dd>`).join("")}</dl>${c.url ? `<a class="vref" href="${esc(c.url)}" target="_blank" rel="noopener">${esc(c.locator || "View Source")}</a>` : ""}</details>`;
}
function exLiveBlock(id) {
  if (!window.APP_PLATFORM) return `<p class="muted small">Tafsīr comes from Quran.com through the published app, so it shows there and not in this preview.</p><a class="vref" href="https://quran.com/${EX.key.replace(":", "/")}" target="_blank" rel="noopener">Open Qur’an ${EX.key} on Quran.com</a>`;
  const want = id || (S.profile && +S.profile.tafsir) || "", d = EX.live[EX.key + "|" + want];
  if (!d) return `<p class="muted dots">Opening the tafsīr</p>`;
  if (!d.ok) return `<p class="muted small">${d.reason === "not_configured" ? "Tafsīr from Quran.com isn’t connected on this copy of the app yet." : "The tafsīr couldn’t be opened just now. Please try again in a little while."}</p><a class="vref" href="https://quran.com/${EX.key.replace(":", "/")}" target="_blank" rel="noopener">Open Qur’an ${EX.key} on Quran.com</a>`;
  const pick = d.sources.length > 1 && !id ? `<div class="chips" role="radiogroup" aria-label="Choose a commentary on Quran.com">${d.sources.map(x => `<button class="chip${x.id === d.source.id ? "" : " out"}" role="radio" aria-checked="${x.id === d.source.id}" data-act="xp-qf" data-id="${x.id}">${esc(x.name.replace(/^Tafsir\s+/i, "").replace(/\s*\(.*\)\s*$/, "") || x.name)}</button>`).join("")}</div>` : "";
  if (!d.paras.length) return `${pick}<p class="muted small">${esc(d.source.name)} has no commentary listed for this verse.</p>`;
  return `${pick}<p class="pl" style="font-weight:600;color:var(--ink)">${esc(d.source.name)}</p><p class="muted small">The opening lines, on Qur’an ${esc(typeof tafSpan === "function" ? tafSpan(d) : d.key)}. Text from the Quran Foundation (Quran.com).</p>
    <div class="reading fcol" style="gap:10px">${d.paras.map(p => p.h ? `<p style="font-weight:600;color:var(--ink)">${esc(p.t)}</p>` : p.ar ? `<p lang="ar" dir="rtl" class="arn" style="line-height:1.9">${esc(p.t)}</p>` : `<p>${esc(p.t)}</p>`).join("")}</div>
    <a class="vref" href="${esc(d.url)}" target="_blank" rel="noopener" style="align-self:flex-start">${d.more ? "Continue reading on Quran.com" : "Open it on Quran.com"}</a>`;
}
function exUnderstand() {
  const works = exWorks(), sel = EX.src || "qf", grp = t => works.filter(w => w.src.tradition === t);
  const chip = w => `<button class="chip${sel === w.id ? "" : " out"}" role="radio" aria-checked="${sel === w.id}" data-act="xp-src" data-id="${esc(w.id)}">${esc(exShort(w.src))}</button>`;
  const pick = `<div class="fcol" style="gap:8px" role="radiogroup" aria-label="Choose a scholar and work">
    ${works.length ? [["Sunni", "Sunni works"], ["Shia", "Shia works"]].filter(g => grp(g[0]).length).map(g => `<div class="xp-grp"><span class="muted small">${g[1]}</span><div class="chips">${grp(g[0]).map(chip).join("")}</div></div>`).join("") : ""}
    <div class="xp-grp"><span class="muted small">${works.length ? "The opening lines on Quran.com" : "From Quran.com"}</span><div class="chips"><button class="chip${sel === "qf" ? "" : " out"}" role="radio" aria-checked="${sel === "qf"}" data-act="xp-src" data-id="qf">Read on Quran.com</button></div></div></div>`;
  if (sel === "qf") return `${pick}${works.length ? "" : exNone("A reviewed summary of the Sunni and Shia works is not available for this verse yet. The scholar’s own opening lines from Quran.com are below.")}<div class="card fcol" style="gap:10px">${exLiveBlock()}</div>`;
  const w = works.find(x => x.id === sel) || works[0], r = w.reading, src = w.src, onQf = /quran\.com/i.test(r.url), qfId = onQf && exQfId(src);
  return `${pick}
    <article class="card fcol" style="gap:10px" aria-label="${esc(src.work)}">
      <div><p class="pl" style="font-weight:600;color:var(--ink)">${esc(src.work)}</p><p class="muted small">${esc(src.scholar)}${src.dates ? " · " + esc(src.dates) : ""}</p><p class="muted small">${esc(src.edition)}</p></div>
      ${r.grouped ? `<p class="xp-range">This commentary addresses verses ${esc(r.passage)} together.</p>` : `<p class="xp-range">On Qur’an ${esc(r.passage)}.</p>`}
      <div><p class="kick">A summary of this reading</p><p class="reading" style="margin-top:4px">${esc(r.summary)}</p></div>
      ${r.keyClaim ? `<p class="small"><b style="color:var(--ink)">In one line.</b> ${esc(r.keyClaim)}</p>` : ""}
      ${r.occasion ? `<p class="small"><b style="color:var(--ink)">Occasion this work reports for the verse.</b> ${esc(r.occasion)}</p>` : ""}
      <p class="small muted">${esc(r.locator)}${r.accessed ? ` · read ${esc(r.accessed)}` : ""}</p>
      <div class="row" style="flex-wrap:wrap;gap:8px">${r.url ? `<a class="mini" href="${esc(r.url)}" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;gap:6px;text-decoration:none">${svg("link", 14)} View Source</a>` : ""}
        ${qfId !== false && onQf ? `<button class="mini" data-act="xp-more" data-id="${qfId || ""}" aria-expanded="${!!EX.more}">${EX.more ? "Hide the opening lines" : "Read the scholar’s opening lines here"}</button>` : ""}</div>
      ${EX.more && onQf ? `<div class="soft fcol" style="gap:10px">${exLiveBlock(qfId || 0)}</div>` : ""}
      ${exContext(w.id)}${exAbout(src)}
    </article>
    <p class="note" style="text-align:left">A summary is a short account of what this edition says. It is not the scholar’s own words and not the Qur’an. Open the source to read the work itself.</p>`;
}
/* the Quran.com commentary that matches a stored Quran.com edition, by name */
function exQfId(src) { const d = Object.values(EX.live).find(x => x && x.ok && x.sources); if (!d) return 0; const re = /kathir/i.test(src.work) ? /kathir/i : /ma.?arif/i.test(src.work.normalize("NFD").replace(/[\u0300-\u036f]/g, "")) ? /ma.?arif/i : null; const hit = re && d.sources.find(x => re.test(x.name)); return hit ? hit.id : 0; }
function exShared() {
  const d = EX.data[EX.key], p = exPair();
  if (!p || !p.payload.shared) return exNone("A reviewed comparison of two works is not available for this verse yet.") + exActions(["discuss", "save"]);
  const sh = p.payload.shared, A = p.payload.sources[p.sunni], B = p.payload.sources[p.shia];
  const pairs = d.pairs.length > 1 ? `<div class="chips" role="radiogroup" aria-label="Choose the two works to compare">${d.pairs.map((x, i) => `<button class="chip${i === EX.pair ? "" : " out"}" role="radio" aria-checked="${i === EX.pair}" data-act="xp-pair" data-i="${i}">${esc(exShort(x.payload.sources[x.sunni]))} and ${esc(exShort(x.payload.sources[x.shia]))}</button>`).join("")}</div>` : "";
  const who = s => `<div class="xp-who"><p class="pl" style="font-weight:600;color:var(--ink)">${esc(s.work)}</p><p class="muted small">${esc(s.scholar)}</p><p class="muted small">${esc(s.edition)}</p><button class="mini" data-act="xp-read" data-id="${esc(s.id)}">Read this work on the verse</button></div>`;
  return `${pairs}<p class="small muted">A comparison of these two works on this verse, and of nothing wider.</p><div class="xp-two">${who(A)}${who(B)}</div>
    <div class="card fcol" style="gap:6px"><p class="kick">Our shared ground</p><p class="reading">${esc(sh.shared)}</p></div>
    ${sh.heartTeaching ? `<div class="card fcol" style="gap:6px"><p class="kick">What This Teaches the Heart</p><p class="reading">${esc(sh.heartTeaching)}</p><p class="muted small">Drawn from both works.</p></div>` : ""}
    ${sh.finding === "AGREE" ? `<p class="soft small">${esc(sh.agreeLine)}</p>` : `<div class="card fcol" style="gap:6px"><p class="kick">${esc(sh.heading)}</p><p class="reading">${esc(sh.difference)}</p>${X_DIFF[sh.differenceType] ? `<p class="muted small">This is ${X_DIFF[sh.differenceType]}.</p>` : ""}</div>`}
    <div class="row" style="flex-wrap:wrap;gap:8px">${p.payload.readings.map(r => r.url ? `<a class="mini" href="${esc(r.url)}" target="_blank" rel="noopener" style="display:inline-flex;align-items:center;gap:6px;text-decoration:none">${svg("link", 14)} ${esc(exShort(p.payload.sources[r.source]))}: View Source</a>` : "").join("")}</div>`;
}
function exGroups() { const p = exPair(); return p ? p.payload.framework : []; }
function exWhy(g) { const p = exPair(); return g.why.map(w => `<p class="small">${esc(w.text)} <span class="muted">· resting on ${w.sources.map(id => esc(exShort(p.payload.sources[id]))).join(" and ")}</span></p>`).join(""); }
function exReflect() {
  const gs = exGroups(), head = `<div class="soft fcol" style="gap:4px"><p class="kick" style="color:var(--ol800)">Through the Lens of Entrusted Living</p><p class="small">${X_LENS}</p></div>`;
  if (!gs.length) return head + exNone("A reviewed Entrusted Living reflection is not available for this verse yet.") + exActions(["reflect", "journal"]);
  const card = g => `<div class="card fcol" style="gap:6px"><p class="kick">${X_TYPE[g.type] || "Entrusted Living"}${g.type === "VIRTUE" ? "" : " · " + esc(g.code)}</p>
    <p class="pl" style="font-weight:600;color:var(--ink)">${esc(g.name)}${g.virtue && g.virtue.ar ? ` <span class="muted" style="font-weight:400">· ${esc(g.virtue.ar)}</span>` : ""}</p>
    ${g.virtue && g.virtue.definition ? `<p class="small">${esc(g.virtue.definition)}</p>` : ""}
    <div><p class="muted small" style="font-weight:600">Why this fits</p>${exWhy(g)}</div>
    ${g.reflection ? `<div class="xp-ref"><p class="muted small" style="font-weight:600">An Entrusted Living reflection</p><p>${esc(g.reflection)}</p></div>` : ""}
    ${g.virtue ? `<a class="vref" href="#virtue-${g.virtue.id}" data-act="xp-leave" style="align-self:flex-start">Open this virtue</a>` : ""}</div>`;
  return head + gs.map(card).join("") + `<p class="note" style="text-align:left">These connections are Entrusted Living’s own. The scholars above do not use these terms.</p>`;
}
function exActions(which, g) {
  const A = { reflect: `<button class="btn sec" data-act="xp-do" data-do="reflect">Reflect on This Verse</button>`, practice: g && g.virtue ? `<a class="btn sec" href="#virtue-${g.virtue.id}" data-act="xp-leave">Practice This Virtue</a>` : "",
    journal: `<button class="btn sec" data-act="xp-do" data-do="journal">Add to My Journal</button>`, discuss: `<button class="btn sec" data-act="xp-do" data-do="discuss">Discuss with My Companion</button>`,
    save: `<button class="btn sec" data-act="xp-do" data-do="save">${S.loaded && vSaved().some(v => v.k === EX.key) ? "Saved for Later" : "Save for Later"}</button>` };
  return `<div class="fcol" style="gap:8px">${which.map(k => A[k]).join("")}</div>`;
}
function exLiveIt() {
  const gs = exGroups(), g = gs.find(x => x.type === "VIRTUE"), dh = gs.find(x => x.dhikr);
  const none = !gs.length ? exNone("A reviewed practice for this verse is not available yet. You can still bring the verse into your own day.") : "";
  return `${none}${g ? `<div class="card fcol" style="gap:8px"><p class="kick">A virtue to practice</p><p class="pl" style="font-weight:600;color:var(--ink)">${esc(g.name)}${g.virtue.ar ? ` <span class="muted" style="font-weight:400">· ${esc(g.virtue.ar)}</span>` : ""}</p>
      ${g.virtue.practice ? `<div><p class="muted small" style="font-weight:600">A faithful response to practice</p><p>${esc(g.virtue.practice)}</p></div>` : ""}
      ${g.virtue.question || g.reflection ? `<div><p class="muted small" style="font-weight:600">A question for the heart</p><p>${esc(g.virtue.question || g.reflection)}</p></div>` : ""}
      <p class="muted small">From the Entrusted virtues. An application of Entrusted Living, not a scholar’s ruling.</p></div>` : ""}
    ${dh ? `<div class="card fcol" style="gap:4px"><p class="kick">A remembrance</p><p class="pl" style="color:var(--ink)">${esc(dh.dhikr)}</p><p class="muted small">Paired with “${esc(dh.name)}” in the Entrusted Living framework.</p></div>` : ""}
    ${exActions(["reflect", "practice", "journal", "discuss", "save"], g)}`;
}
/* for the people who review: the exact content, its release ID and digest, and what still stands in the way */
function exReview() {
  const d = EX.data[EX.key], p = exPair(); if (!p) return `<p class="xp-draft" role="note">No research is stored for this verse.</p>`;
  const role = d.role, name = { sunni: "Sunni scholarly reviewer", shia: "Shia scholarly reviewer", rights: "rights and licensing reviewer" }[role];
  return `<details class="xp-rev"><summary>For reviewers · release and digest ${svg("chev", 14)}</summary>
    <p class="small">What you see in these four views is exactly what members would be shown for ${esc(exShort(p.payload.sources[p.sunni]))} and ${esc(exShort(p.payload.sources[p.shia]))}.</p>
    <p class="small"><b>Release ID</b><br><code id="xp-rel">${esc(p.release)}</code></p><p class="small"><b>Content digest (SHA-256)</b><br><code id="xp-dig" style="word-break:break-all">${esc(p.digest)}</code></p>
    <div class="row" style="gap:8px;flex-wrap:wrap"><button class="mini" data-act="xp-copy" data-t="${esc(p.release)}">Copy the release ID</button><button class="mini" data-act="xp-copy" data-t="${esc(p.digest)}">Copy the digest</button></div>
    <p class="small"><b>${p.blockers.length} thing${p.blockers.length === 1 ? "" : "s"} still between this and members</b></p><ul class="xp-bl">${p.blockers.slice(0, 40).map(b => `<li>${esc(b)}</li>`).join("")}</ul>
    ${role ? `<div class="soft fcol" style="gap:8px"><p class="small">You are signed in as the <b>${name}</b>.${p.myDecision ? ` Your decision on this exact content: <b>${esc(p.myDecision)}</b>.` : ""}</p>
      <div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn" data-act="xp-decide" data-d="Approved" style="flex:1">Approve this content</button><button class="btn sec" data-act="xp-decide" data-d="Changes requested" style="flex:1">Request changes</button></div></div>`
      : `<p class="muted small">Decisions are made by the three reviewers named in the admin console, each signed in under their own name.</p>`}</details>`;
}

/* ---------- actions ---------- */
function exLeave() { const el = $("#xp"); if (el) el.remove(); document.body.classList.remove("xp-open"); EX.open = false; EX.pushed = false; }
function exDraft(kind) {
  const [s, a] = EX.key.split(":").map(Number), p = exPair(), g = exGroups().find(x => x.type === "VIRTUE"), q = g ? (g.virtue.question || g.reflection || "") : "";
  S.vsel = { s, a }; S.wctx = verseCtx(s, a);
  if (kind === "journal") S.wctx.x = { verse: EX.key, virtue: g ? g.virtue.id : null, codes: exGroups().map(x => `${x.type}:${x.code}`), question: q || null, release: p && !EX.data[EX.key].draft ? p.release : null };
  S.draft = kind === "journal" ? (q ? q + "\n\n" : "") : kind === "discuss" ? "Help me understand this verse in context: " : "What this verse asks of me today: "; S.draftPrompt = "";
  exLeave(); history.replaceState(null, "", "#" + route()); location.hash = "#write";
}
document.addEventListener("click", async ev => {
  const b = ev.target.closest && ev.target.closest("[data-act^=xp-],[data-act=explore]"); if (!b) return; const a = b.dataset.act;
  if (a === "explore") { ev.preventDefault(); EX.from = b.id ? "#" + b.id : `[data-act=explore][data-r="${b.dataset.r}"]`; return exOpen(b.dataset.r, b.dataset.v || "understand"); }
  if (a === "xp-leave") return exLeave();                                   /* a link out of the panel: let it go where it goes */
  ev.preventDefault();
  if (a === "xp-close") return exClose();
  if (a === "xp-view") return exView(b.dataset.v);
  if (a === "xp-src") { EX.src = b.dataset.id; EX.more = false; EX.about = false; exPaint(); if (EX.src === "qf") exLive(); return; }
  if (a === "xp-qf") { const id = +b.dataset.id; S.profile.tafsir = id; Store.saveProfile({ tafsir: id }).catch(() => {}); return exLive(id); }
  if (a === "xp-more") { EX.more = !EX.more; exPaint(); if (EX.more) { await exLive(); exPaint(); const src = exSrc(EX.src), id = src && exQfId(src); if (id) exLive(id); } return; }
  if (a === "xp-pair") { EX.pair = +b.dataset.i; return exPaint(); }
  if (a === "xp-read") { EX.src = b.dataset.id; return exView("understand"); }
  if (a === "xp-copy") { try { await navigator.clipboard.writeText(b.dataset.t); toast("Copied."); } catch (e) { toast("Select the text to copy it."); } return; }
  if (a === "xp-do") { const k = b.dataset.do; if (k === "save") { const on = !vSaved().some(v => v.k === EX.key); await vSet(EX.key, on); return exPaint(); } return exDraft(k); }
  if (a === "xp-decide") {
    const p = exPair(); if (!p) return; b.disabled = true;
    try { const r = await APP_PLATFORM.api("POST", "/api/explore/review", { verse: EX.key, sunni: p.sunni, shia: p.shia, release: p.release, digest: p.digest, decision: b.dataset.d }); toast(`Recorded: ${r.decision}.`); }
    catch (e) { toast((e && e.message) || "That could not be recorded."); }
    delete EX.data[EX.key]; return exLoad(EX.key);
  }
});
document.addEventListener("toggle", ev => {
  const d = ev.target; if (!d || !d.id) return;
  if (d.id === "xp-intro" && S.profile) { const v = d.open ? 1 : 0; if (S.profile.xintro !== v && !(v === 1 && S.profile.xintro === undefined)) Store.saveProfile({ xintro: v }).catch(() => {}); }
  if (d.id === "xp-about") EX.about = d.open;
}, true);
document.addEventListener("keydown", ev => {
  if (!EX.open) return;
  if (ev.key === "Escape" && !document.querySelector(".sheet")) { ev.preventDefault(); return exClose(); }
  const t = ev.target.closest && ev.target.closest(".xp-tabs [role=tab]"); if (!t || !/^Arrow(Left|Right)$|^Home$|^End$/.test(ev.key)) return;
  ev.preventDefault(); const i = XV.findIndex(x => x[0] === EX.view), n = ev.key === "Home" ? 0 : ev.key === "End" ? 3 : (i + (ev.key === "ArrowRight" ? 1 : 3)) % 4; exView(XV[n][0]);
});

/* ---------- the reader: which verses of this chapter have something to explore ---------- */
async function exMarkSurah(n) {
  if (!window.APP_PLATFORM || !(n >= 1)) return;
  await exState();
  if (!EXSUR[n]) { try { EXSUR[n] = await APP_PLATFORM.api("GET", `/api/explore/surah?n=${n}${exDraftQ()}`); } catch (e) { return; } }
  for (const a of EXSUR[n].verses || []) { const b = document.querySelector(`[data-act=explore][data-r="${n}:${a}"]`); if (b && !b.dataset.on) { b.dataset.on = "1"; b.classList.remove("out"); b.textContent = "Explore the Qur’an"; if (EXSUR[n].draft) b.title = EXSUR[n].label; } }
}

/* ---------- the study guide: the Sunni and Shia works beside the Quran.com commentary ---------- */
var EXT = {};   /* study guide: which stored work is chosen for a focus verse ("" is Quran.com) */
async function exStudyLoad() {
  const box = $("#tafsir"); if (!box || !window.APP_PLATFORM) return; const key = box.dataset.key, n = +key.split(":")[0];
  await exState();
  if (!EXSUR[n]) { try { EXSUR[n] = await APP_PLATFORM.api("GET", `/api/explore/surah?n=${n}${exDraftQ()}`); } catch (e) { EXSUR[n] = { verses: [], context: [], sources: {} }; } }
  if (!EX.data[key]) { try { EX.data[key] = await APP_PLATFORM.api("GET", `/api/explore/verse?key=${encodeURIComponent(key)}${exDraftQ()}`); } catch (e) { EX.data[key] = { pairs: [] }; } }
  if (EXT[key] === undefined) { const mine = typeof myPath === "function" && myPath() === "J", w = exStudyWorks(key).find(x => x.src.tradition === "Shia"); EXT[key] = mine && w ? w.id : ""; }
  const body = $("#taf-body"); if (body && $("#tafsir") && $("#tafsir").dataset.key === key) body.innerHTML = tafBody(key);
}
/* the stored works that can be opened in the study guide of this chapter: those with a reading of the focus verse or an account of the chapter */
function exStudyWorks(key) {
  const n = +key.split(":")[0], sur = EXSUR[n] || { context: [], sources: {} }, d = EX.data[key] || { pairs: [] }, out = new Map();
  /* one tab for a work, however many editions are stored. Each part below names the edition it comes from, so no edition stands in for another unseen. */
  const slot = src => { const k = src.tradition + "|" + src.work; if (!out.has(k)) out.set(k, { id: src.id, src, ids: [] }); const o = out.get(k); if (!o.ids.includes(src.id)) o.ids.push(src.id); return o; };
  const qf = u => /(^|\.)quran\.com\//i.test(String(u || "").replace(/^https?:\/\//, ""));   /* the Quran.com text itself is already on the row as its Quran.com tab */
  for (const p of d.pairs) for (const r of p.payload.readings) { const src = p.payload.sources[r.source]; if (src && !qf(r.url)) { const o = slot(src); if (!o.reading) { o.reading = r; o.readingSrc = src; } } }
  for (const c of sur.context || []) { const src = (sur.sources || {})[c.source]; if (src && !qf(c.url)) { const o = slot(src); if (!o.ctx) { o.ctx = c; o.ctxSrc = src; } } }
  return [...out.values()].sort((a, b) => (a.src.tradition === "Sunni" ? 0 : 1) - (b.src.tradition === "Sunni" ? 0 : 1));
}
function exStudyChips(key) {
  const sel = EXT[key] || "";
  return exStudyWorks(key).map(w => `<button class="chip${w.ids.includes(sel) ? "" : " out"}" role="radio" aria-checked="${w.ids.includes(sel)}" data-act="taf-db" data-id="${esc(w.id)}" data-key="${key}">${esc(exShort(w.src))} · ${esc(w.src.tradition)}</button>`).join("");
}
function exStudyBody(key) {
  const w = exStudyWorks(key).find(x => x.ids.includes(EXT[key])); if (!w) return "";
  const n = +key.split(":")[0], sur = EXSUR[n] || {}, c = w.ctx, r = w.reading, also = (sur.verses || []).filter(a => `${n}:${a}` !== key).slice(0, 12);
  const two = w.ctxSrc && w.readingSrc && w.ctxSrc.id !== w.readingSrc.id, ed = s => `<p class="muted small"><b>Edition.</b> ${esc(s.edition)}${s.translator ? ` · <b>Translator.</b> ${esc(s.translator)}` : ""}</p>`;
  const rows = c ? [["Period", c.period], ["Timing and order", c.timing], ["Occasion reported for the chapter", c.occasion], ["Central theme", c.theme]].filter(x => x[1]) : [];
  return `${sur.draft || (EX.data[key] || {}).draft ? `<p class="xp-draft" role="note">${esc(sur.label || EX.data[key].label)}</p>` : ""}
    <div><p class="pl" style="font-weight:600;color:var(--ink)">${esc(w.src.work)}</p><p class="muted small">${esc(w.src.scholar)}${w.src.dates ? " · " + esc(w.src.dates) : ""}</p>${two ? `<p class="muted small">Two English editions are used below. Each part names its own.</p>` : ed(w.readingSrc || w.ctxSrc || w.src)}</div>
    ${rows.length ? `<div class="fcol" style="gap:4px"><p class="kick">The chapter, in this work</p>${two ? ed(w.ctxSrc) : ""}<dl class="xp-dl">${rows.map(x => `<dt>${x[0]}</dt><dd>${esc(x[1])}</dd>`).join("")}</dl>${c.url ? `<a class="vref" href="${esc(c.url)}" target="_blank" rel="noopener" style="align-self:flex-start">${esc(c.locator || "View Source")}</a>` : ""}</div>` : ""}
    ${r ? `<div class="fcol" style="gap:4px"><p class="kick">The focus verse · ${esc(key)}</p>${two ? ed(w.readingSrc) : ""}<p class="xp-range">${r.grouped ? `This commentary addresses verses ${esc(r.passage)} together.` : `On Qur’an ${esc(r.passage)}.`}</p><p class="reading">${esc(r.summary)}</p><p class="small muted">${esc(r.locator)}</p>
      ${r.url ? `<a class="vref" href="${esc(r.url)}" target="_blank" rel="noopener" style="align-self:flex-start">View Source</a>` : ""}</div>` : `<p class="muted small">This work has no stored reading of the focus verse yet.</p>`}
    ${r ? `<button class="btn sec" data-act="explore" data-r="${key}" data-v="understand" id="taf-explore">Study this verse with both traditions</button>` : ""}
    ${also.length ? `<div class="fcol" style="gap:6px"><p class="muted small">Other verses of this chapter you can explore</p><div class="chips">${also.map(a => `<button class="chip out" data-act="explore" data-r="${n}:${a}" data-v="understand">${n}:${a}</button>`).join("")}</div></div>` : ""}`;
}
document.addEventListener("click", ev => {
  const b = ev.target.closest && ev.target.closest("[data-act=taf-db]"); if (!b) return; ev.preventDefault();
  EXT[b.dataset.key] = b.dataset.id; const body = $("#taf-body"); if (body) body.innerHTML = tafBody(b.dataset.key);
});

/* ---------- the virtue page: the verses connected to this virtue ---------- */
async function exVirtue(id) {
  const box = $("#v-verses"); if (!box || !window.APP_PLATFORM || !(id >= 1)) return;
  const st = await exState(); if (!st.virtueLinks) return;
  let d; try { d = await APP_PLATFORM.api("GET", `/api/explore/virtue?id=${id}${exDraftQ()}`); } catch (e) { return; }
  const now = $("#v-verses"); if (!now || !d.verses || !d.verses.length || route() !== "virtue-" + id) return;
  now.innerHTML = `<section class="card fcol" style="gap:10px" id="v-quran"><div><p class="kick">Qur’an passages connected to this virtue</p>${d.draft ? `<p class="xp-draft" role="note" style="margin-top:6px">${esc(d.label)}</p>` : ""}
    <p class="muted small" style="margin-top:4px">Open one to read the verse, what the scholars say of it, and how it connects here. These connections are Entrusted Living’s own.</p></div>
    <div class="fcol" style="gap:0">${d.verses.slice(0, 60).map(x => `<a class="xp-vl" href="${exHref(x.verse, "reflect")}"><b>${esc(x.verse)}</b><span>${esc(x.why)}</span>${svg("chev", 14)}</a>`).join("")}</div></section>`;
}
