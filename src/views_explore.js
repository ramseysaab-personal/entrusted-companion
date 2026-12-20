/* ================= Scholar Review (Tafsir) =================
   A panel over the reader for one verse, with three tabs in a fixed order:
     1. Entrusted Analysis: the shared ground of the two works and what it teaches, then Entrusted Reflections
        (the Truths and virtues linked to the verse). Where no shared ground can be shown, it goes straight to the reflections.
     2. the Sunni work (Ibn Kathir, or the work the knowledge base names for the verse): a short summary and a link to read more.
     3. the Shia work (Al-Mīzān): a short summary and a link to its source.
   What it shows comes from the server (/api/explore/…): for members only what has been reviewed and released;
   for the admin and the reviewers a private preview of the research. Where nothing is stored for the Sunni tab,
   the scholar's own opening lines come from Quran.com (/api/tafsir), as they always did.
   Nothing here is written, completed or reconciled by the app or the Companion. */
var XV = ["analysis", "sunni", "shia"], X_OLD = { understand: "sunni", shared: "analysis", reflect: "analysis", live: "analysis" };
var X_NAME = "Scholar Review (Tafsir)";
var X_LENS = "These reflections connect the scholarly readings above to the Entrusted Living framework and everyday practice.";
var X_DIFF = { EMPHASIS: "a difference of emphasis", SCOPE: "a difference in scope", NARRATION_CITED: "a difference in the narrations cited", LEGAL: "a legal difference" };
var X_TYPE = { TRUTH: "The Seven Truths", CHAMBER: "The Four Chambers", CENTER: "The one center", LANGUAGE: "The heart", VIRTUE: "A virtue" };
var X_PREVIEW = "Preview. Members don’t see this until it is reviewed.";
var EX = { open: false, key: "", view: "", pushed: false, data: {}, live: {}, pair: 0, about: false };
var EXS = null, EXSUR = {};   /* what this person may see; per chapter, the verses that have something stored */

function exParse() { const m = /~x(\d{1,3}):(\d{1,3})(?:\.([a-z]+))?$/.exec(location.hash || ""); return m ? { key: `${+m[1]}:${+m[2]}`, view: X_OLD[m[3]] || (XV.includes(m[3]) ? m[3] : "") } : null; }
function exHref(key, view, base) { return `#${base || "surah-" + key.split(":")[0]}~x${key}${view ? "." + view : ""}`; }
async function exState() {
  if (EXS) return EXS;
  if (!window.APP_PLATFORM) return (EXS = { public: false, preview: false, virtueLinks: false, role: "" });
  try { EXS = await APP_PLATFORM.api("GET", "/api/explore/state"); } catch (e) { return { public: false, preview: false, virtueLinks: false, role: "" }; }
  return EXS;
}
var exDraftQ = () => (EXS && EXS.preview ? "&draft=1" : "");
var exShort = s => String((s && s.work) || "").replace(/^Tafsir\s+/i, "").replace(/\s+fī\s.+$/i, "").trim();
var exPair = () => { const d = EX.data[EX.key]; return d && d.pairs.length ? d.pairs[Math.min(EX.pair, d.pairs.length - 1)] : null; };
var exReading = trad => { const p = exPair(); return (p && p.payload.readings.find(r => p.payload.sources[r.source].tradition === trad)) || null; };
var exLinks = () => { const [s, a] = EX.key.split(":").map(Number); return typeof verseLinks === "function" ? verseLinks(s, a) : ""; };
/* the three tabs; the two works are named from what is stored for the verse */
function exTabs() {
  const p = exPair(), name = t => { const r = exReading(t); return r ? exShort(p.payload.sources[r.source]) : t === "Sunni" ? "Ibn Kathir" : "Al-Mīzān"; };
  return [["analysis", "Entrusted Analysis", ""], ["sunni", name("Sunni"), "Sunni Tafsir"], ["shia", name("Shia"), "Shia Tafsir"]];
}
/* which tab opens: the analysis when there is one (or the app already links this verse to a virtue or a truth), otherwise the scholar's own lines */
function exDefault() { const p = exPair(); return (p && (p.payload.shared || p.payload.framework.length)) || exLinks() ? "analysis" : "sunni"; }

/* ---------- opening, closing and the address bar ---------- */
function exOpen(key, view, base) {
  if (EX.open && EX.key === key) return view ? exView(view) : null;
  history.pushState(null, "", exHref(key, view, base || route())); EX.pushed = true; exSync();
}
function exClose() { if (!EX.open) return; if (EX.pushed) { EX.pushed = false; history.back(); } else { history.replaceState(null, "", "#" + route()); exSync(); } }
function exView(v) { EX.view = v; EX.about = false; history.replaceState(null, "", exHref(EX.key, v, route())); exPaint(); if (v === "sunni" && !exReading("Sunni")) exKathir(); const t = $("#xp-t-" + v); if (t) t.focus(); }
function exSync() {
  const want = exParse(), el = $("#xp");
  if (!want) { if (el) el.remove(); document.body.classList.remove("xp-open"); if (EX.open) { EX.open = false; const b = EX.from && document.querySelector(EX.from); if (b) b.focus(); } return; }
  const fresh = !EX.open || EX.key !== want.key;
  EX.open = true; EX.key = want.key; if (fresh || want.view) EX.view = want.view;
  if (fresh) { EX.pair = 0; EX.about = false; const [s, a] = want.key.split(":").map(Number); S.vsel = { s, a }; }
  if (!$("#xp")) { const d = document.createElement("div"); d.id = "xp"; d.className = "xp"; d.addEventListener("click", ev => { if (ev.target === d) exClose(); }); document.body.append(d); document.body.classList.add("xp-open"); }
  exPaint();
  if (fresh) { exLoad(want.key); const h = $("#xp-title"); if (h) h.focus({ preventScroll: true }); const vc = $(`#v-${want.key.replace(":", "-")}`); if (vc && isWide()) setTimeout(() => vc.scrollIntoView({ block: "center" }), 60); }
}
window.addEventListener("hashchange", exSync);
function wireExplore(r) {
  if (exParse()) { if (S.loaded && QURAN) exSync(); else if (S.loaded && typeof loadQuran === "function") loadQuran().then(exSync); } else if (EX.open) exSync();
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
  if (!EX.open || EX.key !== key) return;
  if (!EX.view) { EX.view = exDefault(); history.replaceState(null, "", exHref(key, EX.view, route())); }
  exPaint(); if (EX.view === "sunni" && !exReading("Sunni")) exKathir();
}
/* the opening lines of a commentary from Quran.com, by way of this app's server, as before */
async function exLive(id) {
  const key = EX.key, want = id || (S.profile && +S.profile.tafsir) || "", ck = key + "|" + want;
  if (!window.APP_PLATFORM || EX.live[ck]) return;
  try { const d = await APP_PLATFORM.api("GET", `/api/tafsir?key=${encodeURIComponent(key)}${want ? "&id=" + want : ""}`); EX.live[ck] = d; if (d.ok) EX.live[key + "|" + d.source.id] = d; }
  catch (e) { EX.live[ck] = { ok: false, reason: "unavailable" }; }
}
/* the Sunni tab where nothing is stored: Ibn Kathir's own lines from Quran.com */
async function exKathir() {
  const key = EX.key;
  if (window.APP_PLATFORM) {
    if (EX.kid === undefined) { await exLive(); const d = Object.values(EX.live).find(x => x && x.ok && x.sources), hit = d && d.sources.find(x => /kathir/i.test(x.name)); EX.kid = hit ? hit.id : 0; }
    if (EX.kid) await exLive(EX.kid);
  } else EX.kid = 0;
  if (EX.open && EX.key === key) exPaint();
}

/* ---------- the panel ---------- */
function exPaint() {
  const el = $("#xp"); if (!el) return;
  const [s, a] = EX.key.split(":").map(Number), v = QURAN && QURAN.map.get(EX.key), nm = (sName(s) || [])[2] || "", d = EX.data[EX.key], tabs = exTabs(), cur = tabs.find(x => x[0] === EX.view);
  const keepY = ($("#xp-b") || {}).scrollTop || 0, sameView = el.dataset.view === EX.view && el.dataset.key === EX.key;
  el.dataset.view = EX.view; el.dataset.key = EX.key;
  el.innerHTML = `<div class="xp-in" role="dialog" aria-modal="${isWide() ? "false" : "true"}" aria-labelledby="xp-title">
    <header class="xp-h"><div class="sp"><p class="kick">${X_NAME}</p><h2 id="xp-title" tabindex="-1">${esc(nm)} · ${s}:${a}</h2></div><button class="ib sm" data-act="xp-close" aria-label="Close and return to the verse">${svg("x", 18)}</button></header>
    <div class="xp-b" id="xp-b">
      <div class="xp-v"><div class="row" style="align-items:center"><span class="vnum">${s}:${a}</span><span class="sp"></span>
          <button class="ib sm" data-act="qplay" data-s="${s}" data-a="${a}" aria-label="Play from verse ${a}">${svg("play", 16)}</button>
          <button class="ib sm" data-act="ctx-write" data-kind="verse" data-r="${s}:${a}" data-p="" aria-label="Reflect on verse ${a}">${svg("chat", 16)}</button>${S.loaded ? vBtn(s, a) : ""}</div>
        ${v ? `<p lang="ar" dir="rtl" class="arv">${esc(v[2])}</p><p class="ven">${esc(v[3])}</p>` : ""}</div>
      <div class="xp-tabs" role="tablist" aria-label="Three ways to study this verse">${tabs.map(x => `<button role="tab" id="xp-t-${x[0]}" aria-selected="${x[0] === EX.view}" aria-controls="xp-panel" tabindex="${x[0] === EX.view || (!EX.view && x[0] === "analysis") ? 0 : -1}" data-act="xp-view" data-v="${x[0]}"><span>${esc(x[1])}</span>${x[2] ? `<small>${x[2]}</small>` : ""}</button>`).join("")}</div>
      <section role="tabpanel" id="xp-panel"${cur ? ` aria-labelledby="xp-t-${cur[0]}"` : ""} class="fcol" style="gap:12px">
        ${!d || !cur ? `<p class="muted dots">Opening</p>` : (EX.view === "analysis" ? exAnalysis() : exWork(EX.view === "sunni" ? "Sunni" : "Shia")) + exActions()}
        ${d && d.draft && cur ? `<p class="note xp-pv">${X_PREVIEW}</p>${d.role ? exReview() : ""}` : ""}</section>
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
  const out = `<a class="vref" href="https://quran.com/${EX.key.replace(":", "/")}" target="_blank" rel="noopener">Open Qur’an ${EX.key} on Quran.com</a>`;
  if (!window.APP_PLATFORM) return `<p class="muted small">Tafsīr comes from Quran.com through the published app, so it shows there and not in this preview.</p>${out}`;
  const want = id || (S.profile && +S.profile.tafsir) || "", d = EX.live[EX.key + "|" + want];
  if (!d) return `<p class="muted dots">Opening the tafsīr</p>`;
  if (!d.ok) return `<p class="muted small">${d.reason === "not_configured" ? "Tafsīr from Quran.com isn’t connected on this copy of the app yet." : "The tafsīr couldn’t be opened just now. Please try again in a little while."}</p>${out}`;
  if (!d.paras.length) return `<p class="muted small">${esc(d.source.name)} has no commentary listed for this verse.</p>${out}`;
  return `<p class="pl" style="font-weight:600;color:var(--ink)">${esc(d.source.name)}</p><p class="muted small">The opening lines, on Qur’an ${esc(typeof tafSpan === "function" ? tafSpan(d) : d.key)}. Text from the Quran Foundation (Quran.com).</p>
    <div class="reading fcol" style="gap:10px">${d.paras.map(p => p.h ? `<p style="font-weight:600;color:var(--ink)">${esc(p.t)}</p>` : p.ar ? `<p lang="ar" dir="rtl" class="arn" style="line-height:1.9">${esc(p.t)}</p>` : `<p>${esc(p.t)}</p>`).join("")}</div>
    <a class="btn sec" href="${esc(d.url)}" target="_blank" rel="noopener" style="text-decoration:none">Learn more on Quran.com</a>`;
}
/* tab 1: the shared ground and what it teaches, then Entrusted Reflections */
function exAnalysis() {
  const d = EX.data[EX.key], p = exPair(), sh = p && p.payload.shared, gs = p ? p.payload.framework : [];
  const short = id => esc(exShort(p.payload.sources[id]));
  const pairs = d.pairs.length > 1 ? `<div class="chips" role="radiogroup" aria-label="Choose the two works">${d.pairs.map((x, i) => `<button class="chip${i === EX.pair ? "" : " out"}" role="radio" aria-checked="${i === EX.pair}" data-act="xp-pair" data-i="${i}">${esc(exShort(x.payload.sources[x.sunni]))} and ${esc(exShort(x.payload.sources[x.shia]))}</button>`).join("")}</div>` : "";
  const ground = !sh ? "" : `<div class="card fcol" style="gap:6px" id="xp-ground"><p class="kick">Our shared ground</p><p class="reading">${esc(sh.shared)}</p><p class="muted small">Drawn from ${short(p.sunni)} and ${short(p.shia)} on this verse.</p></div>
    ${sh.heartTeaching ? `<div class="card fcol" style="gap:6px" id="xp-heart"><p class="kick">What This Teaches the Heart</p><p class="reading">${esc(sh.heartTeaching)}</p></div>` : ""}
    ${sh.finding !== "AGREE" && sh.difference ? `<div class="card fcol" style="gap:6px" id="xp-diff"><p class="kick">${esc(sh.heading)}</p><p class="reading">${esc(sh.difference)}</p>${X_DIFF[sh.differenceType] ? `<p class="muted small">This is ${X_DIFF[sh.differenceType]}.</p>` : ""}</div>` : ""}`;
  const why = g => g.why.map(w => `<p class="small">${esc(w.text)} <span class="muted">· resting on ${w.sources.map(short).join(" and ")}</span></p>`).join("");
  const card = g => `<div class="card fcol" style="gap:6px"><p class="kick">${X_TYPE[g.type] || "Entrusted Living"}${g.type === "VIRTUE" ? "" : " · " + esc(g.code)}</p>
    <p class="pl" style="font-weight:600;color:var(--ink)">${esc(g.name)}${g.virtue && g.virtue.ar ? ` <span class="muted" style="font-weight:400">· ${esc(g.virtue.ar)}</span>` : ""}</p>
    ${g.virtue && g.virtue.definition ? `<p class="small">${esc(g.virtue.definition)}</p>` : ""}
    <div><p class="muted small" style="font-weight:600">Why this fits</p>${why(g)}</div>
    ${g.reflection ? `<div class="xp-ref"><p class="muted small" style="font-weight:600">An Entrusted Living reflection</p><p>${esc(g.reflection)}</p></div>` : ""}
    ${g.virtue ? `<a class="vref" href="#virtue-${g.virtue.id}" data-act="xp-leave" style="align-self:flex-start">Open this virtue</a>` : ""}</div>`;
  const links = gs.length ? "" : exLinks();
  return `${pairs}${ground}
    <div id="xp-refl"><h3>Entrusted Reflections</h3><p class="xp-q">What does this invite me to examine within my heart?</p></div>
    ${gs.length ? `<div class="soft fcol" style="gap:4px"><p class="kick" style="color:var(--ol800)">Through the Lens of Entrusted Living</p><p class="small">${X_LENS}</p></div>${gs.map(card).join("")}<p class="note" style="text-align:left">These connections are Entrusted Living’s own. The scholars do not use these terms.</p>`
      : links ? `<div class="card fcol" style="gap:8px"><p class="small">Where this verse is connected in Entrusted Living.</p>${links}</div>`
      : exNone("Entrusted Living has no reflection on this verse yet. You can still bring the verse into your own day.")}`;
}
/* tabs 2 and 3: one work's short summary, and where to read more */
function exWork(trad) {
  const p = exPair(), r = exReading(trad);
  if (!r) return trad === "Sunni" ? `<div class="card fcol" style="gap:10px">${EX.kid === undefined && window.APP_PLATFORM ? `<p class="muted dots">Opening the tafsīr</p>` : exLiveBlock(EX.kid || 0)}</div>`
    : exNone("A summary of a Shia commentary is not available for this verse yet.");
  const src = p.payload.sources[r.source]; let host = ""; try { host = new URL(r.url).hostname.replace(/^www\./, ""); } catch (e) {}
  return `<article class="card fcol" style="gap:10px" aria-label="${esc(src.work)}">
      <div><p class="pl" style="font-weight:600;color:var(--ink)">${esc(src.work)}</p><p class="muted small">${esc(src.scholar)}${src.dates ? " · " + esc(src.dates) : ""}</p><p class="muted small">${esc(src.edition)}</p></div>
      <p class="xp-range">${r.grouped ? `This commentary addresses verses ${esc(r.passage)} together.` : `On Qur’an ${esc(r.passage)}.`}</p>
      <div><p class="kick">A summary of this reading</p><p class="reading" style="margin-top:4px">${esc(r.summary)}</p></div>
      ${r.keyClaim ? `<p class="small"><b style="color:var(--ink)">In one line.</b> ${esc(r.keyClaim)}</p>` : ""}
      ${r.occasion ? `<p class="small"><b style="color:var(--ink)">Occasion this work reports for the verse.</b> ${esc(r.occasion)}</p>` : ""}
      <p class="small muted">${esc(r.locator)}${r.accessed ? ` · read ${esc(r.accessed)}` : ""}</p>
      ${r.url ? `<a class="btn sec" id="xp-more" href="${esc(r.url)}" target="_blank" rel="noopener" style="text-decoration:none">${host === "quran.com" ? "Learn more on Quran.com" : `Learn more at the source${host ? " · " + esc(host) : ""}`}</a>` : ""}
      ${exContext(r.source)}${exAbout(src)}
    </article>
    <p class="note" style="text-align:left">A summary is a short account of what this edition says. It is not the scholar’s own words and not the Qur’an. Open the source to read the work itself.</p>`;
}
function exActions() {
  return `<div class="fcol" style="gap:8px" id="xp-acts"><button class="btn sec" data-act="xp-do" data-do="reflect">Reflect on This Verse</button><button class="btn sec" data-act="xp-do" data-do="journal">Add to My Journal</button><button class="btn sec" data-act="xp-do" data-do="discuss">Discuss with My Companion</button></div>`;
}
/* shown only to a person who holds a reviewer's role: the exact content, its release ID and digest, and their decision */
function exReview() {
  const d = EX.data[EX.key], p = exPair(); if (!p) return "";
  const name = { sunni: "Sunni scholarly reviewer", shia: "Shia scholarly reviewer", rights: "rights and licensing reviewer" }[d.role];
  return `<details class="xp-rev"><summary>For reviewers · release and digest ${svg("chev", 14)}</summary>
    <p class="small"><b>Release ID</b><br><code id="xp-rel">${esc(p.release)}</code></p><p class="small"><b>Content digest (SHA-256)</b><br><code id="xp-dig" style="word-break:break-all">${esc(p.digest)}</code></p>
    <div class="row" style="gap:8px;flex-wrap:wrap"><button class="mini" data-act="xp-copy" data-t="${esc(p.release)}">Copy the release ID</button><button class="mini" data-act="xp-copy" data-t="${esc(p.digest)}">Copy the digest</button></div>
    <p class="small"><b>${p.blockers.length} thing${p.blockers.length === 1 ? "" : "s"} still between this and members</b></p><ul class="xp-bl">${p.blockers.slice(0, 40).map(b => `<li>${esc(b)}</li>`).join("")}</ul>
    <div class="soft fcol" style="gap:8px"><p class="small">You are signed in as the <b>${name}</b>.${p.myDecision ? ` Your decision on this exact content: <b>${esc(p.myDecision)}</b>.` : ""}</p>
      <div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn" data-act="xp-decide" data-d="Approved" style="flex:1">Approve this content</button><button class="btn sec" data-act="xp-decide" data-d="Changes requested" style="flex:1">Request changes</button></div></div></details>`;
}

/* ---------- actions ---------- */
function exLeave() { const el = $("#xp"); if (el) el.remove(); document.body.classList.remove("xp-open"); EX.open = false; EX.pushed = false; }
function exDraft(kind) {
  const [s, a] = EX.key.split(":").map(Number), p = exPair(), gs = p ? p.payload.framework : [], g = gs.find(x => x.type === "VIRTUE"), q = g ? (g.virtue.question || g.reflection || "") : "";
  S.vsel = { s, a }; S.wctx = verseCtx(s, a);
  if (kind === "journal") S.wctx.x = { verse: EX.key, virtue: g ? g.virtue.id : null, codes: gs.map(x => `${x.type}:${x.code}`), question: q || null, release: p && !EX.data[EX.key].draft ? p.release : null };
  S.draft = kind === "journal" ? (q ? q + "\n\n" : "") : kind === "discuss" ? "Help me understand this verse in context: " : "What this verse asks of me today: "; S.draftPrompt = "";
  exLeave(); history.replaceState(null, "", "#" + route()); location.hash = "#write";
}
document.addEventListener("click", async ev => {
  const b = ev.target.closest && ev.target.closest("[data-act^=xp-],[data-act=explore]"); if (!b) return; const a = b.dataset.act;
  if (a === "explore") { ev.preventDefault(); EX.from = b.id ? "#" + b.id : `[data-act=explore][data-r="${b.dataset.r}"]`; return exOpen(b.dataset.r, b.dataset.v || ""); }
  if (a === "xp-leave") return exLeave();                                   /* a link out of the panel: let it go where it goes */
  ev.preventDefault();
  if (a === "xp-close") return exClose();
  if (a === "xp-view") return exView(b.dataset.v);
  if (a === "xp-pair") { EX.pair = +b.dataset.i; return exPaint(); }
  if (a === "xp-copy") { try { await navigator.clipboard.writeText(b.dataset.t); toast("Copied."); } catch (e) { toast("Select the text to copy it."); } return; }
  if (a === "xp-do") return exDraft(b.dataset.do);
  if (a === "xp-decide") {
    const p = exPair(); if (!p) return; b.disabled = true;
    try { const r = await APP_PLATFORM.api("POST", "/api/explore/review", { verse: EX.key, sunni: p.sunni, shia: p.shia, release: p.release, digest: p.digest, decision: b.dataset.d }); toast(`Recorded: ${r.decision}.`); }
    catch (e) { toast((e && e.message) || "That could not be recorded."); }
    delete EX.data[EX.key]; return exLoad(EX.key);
  }
});
document.addEventListener("toggle", ev => { const d = ev.target; if (d && d.id === "xp-about") EX.about = d.open; }, true);
document.addEventListener("keydown", ev => {
  if (!EX.open) return;
  if (ev.key === "Escape" && !document.querySelector(".sheet")) { ev.preventDefault(); return exClose(); }
  const t = ev.target.closest && ev.target.closest(".xp-tabs [role=tab]"); if (!t || !/^Arrow(Left|Right)$|^Home$|^End$/.test(ev.key)) return;
  ev.preventDefault(); const i = Math.max(0, XV.indexOf(EX.view)), n = ev.key === "Home" ? 0 : ev.key === "End" ? 2 : (i + (ev.key === "ArrowRight" ? 1 : 2)) % 3; exView(XV[n]);
});

/* ---------- the reader: which verses of this chapter have something to explore ---------- */
async function exMarkSurah(n) {
  if (!window.APP_PLATFORM || !(n >= 1)) return;
  await exState();
  if (!EXSUR[n]) { try { EXSUR[n] = await APP_PLATFORM.api("GET", `/api/explore/surah?n=${n}${exDraftQ()}`); } catch (e) { return; } }
  for (const a of EXSUR[n].verses || []) { const b = document.querySelector(`[data-act=explore][data-r="${n}:${a}"]`); if (b && !b.dataset.on) { b.dataset.on = "1"; b.classList.remove("out"); } }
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
  return `<div><p class="pl" style="font-weight:600;color:var(--ink)">${esc(w.src.work)}</p><p class="muted small">${esc(w.src.scholar)}${w.src.dates ? " · " + esc(w.src.dates) : ""}</p>${two ? `<p class="muted small">Two English editions are used below. Each part names its own.</p>` : ed(w.readingSrc || w.ctxSrc || w.src)}</div>
    ${rows.length ? `<div class="fcol" style="gap:4px"><p class="kick">The chapter, in this work</p>${two ? ed(w.ctxSrc) : ""}<dl class="xp-dl">${rows.map(x => `<dt>${x[0]}</dt><dd>${esc(x[1])}</dd>`).join("")}</dl>${c.url ? `<a class="vref" href="${esc(c.url)}" target="_blank" rel="noopener" style="align-self:flex-start">${esc(c.locator || "View Source")}</a>` : ""}</div>` : ""}
    ${r ? `<div class="fcol" style="gap:4px"><p class="kick">The focus verse · ${esc(key)}</p>${two ? ed(w.readingSrc) : ""}<p class="xp-range">${r.grouped ? `This commentary addresses verses ${esc(r.passage)} together.` : `On Qur’an ${esc(r.passage)}.`}</p><p class="reading">${esc(r.summary)}</p><p class="small muted">${esc(r.locator)}</p>
      ${r.url ? `<a class="vref" href="${esc(r.url)}" target="_blank" rel="noopener" style="align-self:flex-start">View Source</a>` : ""}</div>` : `<p class="muted small">This work has no stored reading of the focus verse yet.</p>`}
    ${r ? `<button class="btn sec" data-act="explore" data-r="${key}" id="taf-explore">${X_NAME}</button>` : ""}
    ${also.length ? `<div class="fcol" style="gap:6px"><p class="muted small">Other verses of this chapter with an Entrusted Analysis</p><div class="chips">${also.map(a => `<button class="chip out" data-act="explore" data-r="${n}:${a}">${n}:${a}</button>`).join("")}</div></div>` : ""}
    ${sur.draft || (EX.data[key] || {}).draft ? `<p class="note xp-pv" style="text-align:left">${X_PREVIEW}</p>` : ""}`;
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
  now.innerHTML = `<section class="card fcol" style="gap:10px" id="v-quran"><div><p class="kick">Qur’an passages connected to this virtue</p>
    <p class="muted small" style="margin-top:4px">Open one to read the verse, what the scholars say of it, and how it connects here. These connections are Entrusted Living’s own.</p></div>
    <div class="fcol" style="gap:0">${d.verses.slice(0, 60).map(x => `<a class="xp-vl" href="${exHref(x.verse, "analysis")}"><b>${esc(x.verse)}</b><span>${esc(x.why)}</span>${svg("chev", 14)}</a>`).join("")}</div>${d.draft ? `<p class="note xp-pv" style="text-align:left">${X_PREVIEW}</p>` : ""}</section>`;
}
