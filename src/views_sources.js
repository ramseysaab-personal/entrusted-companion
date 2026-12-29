/* ===== views_sources.js · Dec 25 2026 · Astra's release EL-2026.12.25.3 =====
   Ramsey: "A Shia reader may not appreciate Sunni books cited everywhere. How can we bridge that gap?… Let's add some quick filters… to make
   it easy to focus on our school of thought." "Add a subcategory filter on the prayers module to make sure the audience know it's not just a
   supplication, it's Shia." (This is his change to the earlier rule that the lists name no tradition. It stays a filter a member chooses and a
   label on an entry; the front screens still lead with neither.)
   1. Where an entry's sources come from (tr): shown as "Sunni Sources" and "Shia Sources"; a filter in Talks and in Prayers.
   2. How an entry may be offered (acc): standard; opt_in, listed only once a member chooses to see such topics, or filters to that source or
      that person; explicit_only, never listed or suggested, found only by asking for it by name, and opened with its notice.
   3. The people entries are ABOUT (figures: prophets, Imams, companions, the household): a page each, a filter, and a way to leave one out
      (profile.fmute). A subject is never a credit: nobody is followed and nothing is announced because a talk is about someone.
   4. Hadith compared: each report cited in the book or the app beside a related source from the other tradition, in the sheet's own words.
      Study material being reviewed: it never says two reports share a chain, and the app writes none of it. */
var SRC_NAME = { sunni: "Sunni Sources", shia: "Shia Sources", shared_quran: "Shared · the Qur’an", muslim_shared: "Shared among Muslims", editorial: "", general: "", other_tradition: "Another tradition", unclassified: "" };
var srcLabel = tr => SRC_NAME[tr] || "";
var srcGroup = tr => (tr === "sunni" || tr === "shia" ? tr : tr === "shared_quran" || tr === "muslim_shared" ? "shared" : "");
/* Dec 26 2026 (evening): "remove the shared option… If they choose sunni (it also includes the shared). If they choose Shia (it also
   includes the shared)." A source choice leaves out the other school's entries (srcKeep, views_dview.js); there is no Shared chip. */
/* Dec 27 2026, Ramsey: "Let's change the filter categories from 'General, Sunni, Shia' to 'General Muslim, Sunni, Shia, Christian, Other
   Faiths, Non-Religious'… Update the default filters from the profile and onboarding, profile settings, Talks, Prayers, Practices… Have
   that become a toggle in the profile that also influences the chat responses." Six switches, written as letters:
     g General Muslim (what Sunni and Shia sources share: the Qur'an itself, and what is told among Muslims without a school's mark)
     s Sunni sources     h Shia sources     c Christian     o Other faiths     n Non-religious (psychology, health, philosophy, the thinkers)
   "" means all six are on. An entry says which it is with fg (a letter, set by the builders from the sheet's column "Faith group"), or,
   without one, by where its sources come from (tr). srcOf(x) is what the rule reads. A choice kept before today had three letters, and
   its "General" also meant everything unmarked: srcUp() reads such a choice as it was meant (Christian, Other and Non-religious stay on). */
var SRC_ALL = "gshcon";
var SRC_CHIPS = [["g", "General Muslim"], ["s", "Sunni"], ["h", "Shia"], ["c", "Christian"], ["o", "Other Faiths"], ["n", "Non-Religious"]];
var SRC_TR = { sunni: "s", shia: "h", shared_quran: "g", muslim_shared: "g", editorial: "g", unclassified: "g", christian: "c", other_tradition: "o", other_faith: "o", jewish: "o", general: "n", non_religious: "n" };
var srcCode = tr => (tr && tr.length === 1 && SRC_ALL.includes(tr) ? tr : SRC_TR[tr] || "g");
var srcOf = x => (x ? x.fg || x.tr || "" : "");
/* A: the switches this list has (the center finder has three: nothing on record, Sunni, Shia) */
var srcNorm = (v, A) => { A = A || SRC_ALL; v = String(v || ""); if (!/^[gshcon]*$/.test(v)) return ""; const o = A.split("").filter(c => v.includes(c)).join(""); return o.length === A.length ? "" : o; };
var srcUp = v => { v = String(v || ""); if (v === "sunni") v = "gs"; else if (v === "shia") v = "gh"; if (!/^[gsh]*$/.test(v)) return ""; const o = srcNorm(v, "gsh"); return o ? srcNorm(o + "con") : ""; };
/* Dec 27 2026 (EL-2026.12.27.6): an entry that sets two schools side by side carries both letters ("sh") and needs both switches on */
var srcKeep = (tr, s) => { s = srcNorm(s); if (!s) return true; if (typeof tr === "string" && tr.length > 1 && /^[gshcon]+$/.test(tr)) return tr.split("").every(c => s.includes(c)); return s.includes(srcCode(tr)); };
/* the name a member reads for where an entry's sources come from: one of the six groups ("Entries need to be more clear if they are General Muslim, Sunni, Shia") */
var srcGroupName = x => { const v = srcOf(x); if (!v) return ""; if (v.length > 1 && /^[gshcon]+$/.test(v)) return v.split("").map(c => (SRC_CHIPS.find(y => y[0] === c) || [])[1]).filter(Boolean).join(" and "); return (SRC_CHIPS.find(y => y[0] === srcCode(v)) || [])[1] || ""; };
/* one switch tapped: the last one left on cannot be turned off (all of them come back) */
var srcToggle = (s, c, A) => { A = A || SRC_ALL; const on = (srcNorm(s, A) || A).split(""), i = on.indexOf(c); if (i >= 0) on.splice(i, 1); else on.push(c); return srcNorm(on.join("") || A, A); };
var srcWords = s => { s = srcNorm(s); const on = SRC_CHIPS.filter(c => s.includes(c[0])).map(c => c[1]); return !s ? "All sources" : on.length <= 2 ? on.join(" and ") : on.slice(0, -1).join(", ") + " and " + on[on.length - 1]; };
function srcSwitches(s, act, id, label) { s = srcNorm(s) || SRC_ALL; return `<div class="chips" id="${id}" role="group" aria-label="${esc(label || "Sources")}">${SRC_CHIPS.map(([k, lab]) => `<button type="button" class="chip${s.includes(k) ? " gold" : " out"}" data-act="${act}" data-k="${k}" aria-pressed="${s.includes(k)}">${s.includes(k) ? "✓ " : ""}${lab}</button>`).join("")}</div>`; }
var SRC_HELP = "Each one is on or off. General Muslim is what Sunni and Shia sources share. Non-Religious is psychology, health, philosophy and the great thinkers.";
/* has the member narrowed the three Muslim switches and kept this school? (turning Christian or Non-religious off is not that) */
var srcNarrow = (c, s) => { s = srcNorm(s); return !!s && (c === "s" || c === "h") && s.includes(c) && !(s.includes("g") && s.includes("s") && s.includes("h")); };
var srcSens = () => false; /* the Profile's switch for it was taken out (Dec 26, night): by-choice topics are listed under their own source, or by name */
var figMuted = () => (S.profile && S.profile.fmute) || [];
var srcAdmin = () => typeof prIsAdmin === "function" && prIsAdmin();
/* may this entry be listed? f: what the member is asking for right now ({ src, fig } from a filter, or { ask: 1 } when they named it) */
function srcShown(x, f) {
  if (!x) return false; if (typeof rgEntryGone === "function" && rgEntryGone(x)) return false; /* taken out at its owner's request (views_rights.js) */
  if (x.mine || x.member) return true;
  const mu = figMuted(); if (mu.length && (x.figs || []).some(id => mu.includes(id))) return false;
  /* the member's source choice: this list's own (f.src; "" is all sources), else their default view. An entry asked for by name is
     still found. It holds for an admin too: it is their own reading choice. */
  const s = f && typeof f.src === "string" ? srcNorm(f.src) : typeof dvSrc === "function" ? dvSrc() : "";
  if (s && !(f && f.ask) && !srcKeep(srcOf(x), s)) return false;
  if (srcAdmin()) return true;
  if (x.acc === "explicit_only") return !!(f && f.ask);
  /* a topic the sheet lists by choice: under its own source once the member has narrowed the sources and kept that one; or by name */
  if (x.acc === "opt_in") return !!(srcNarrow(srcCode(srcOf(x)), s) || (f && ((f.fig && (x.figs || []).includes(f.fig)) || f.ask)));
  return true;
}
/* the words on a card: where its sources come from; and, for an admin only, how it is offered (an admin sees every entry, a member does not) */
/* Talks: the feed's cards still name no tradition (Ramsey, Dec 22: "No bias… on the front screens"); the Filter and a talk's own page do.
   Prayers: each row says it ("make sure the audience know it's not just a supplication, it's Shia"). */
var srcTag = x => [(x.tr === "sunni" || x.tr === "shia") && !/^L\d+$|^u/.test(String(x.id || "")) ? srcLabel(x.tr) : "", srcAdmin() && x.acc === "explicit_only" ? "Admin view: found by name only" : srcAdmin() && x.acc === "opt_in" ? "Admin view: listed by choice" : ""].filter(Boolean).join(" · ");
var srcPass = (x, f) => srcKeep(srcOf(x), f.src || "") && (!f.fig || (x.figs || []).includes(f.fig));
/* asked for by name: the query holds the entry's title or one of its other names (four letters or more) */
function srcAsked(x, q) { const h = fold(q || "").trim(); if (h.length < 4) return false; return [x.title || x.t || ""].concat(x.alias || []).some(n => { const k = fold(n).trim(); return k.length >= 4 && (h.includes(k) || (k.includes(h) && h.length >= 6)); }); }
/* the notice an entry carries, and its source, on its own page */
function srcNotice(x) {
  if (!x || (!x.cnote && !srcLabel(x.tr))) return ""; const lab = srcLabel(x.tr);
  return `<div class="soft fcol" id="src-note" style="gap:4px">${lab ? `<p class="kick" style="color:var(--ol800)">${esc(lab)}</p>` : ""}${x.cnote ? `<p class="small" style="margin:0">${esc(/[.!?]$/.test(x.cnote) ? x.cnote : x.cnote + ".")}${x.acc === "explicit_only" ? " It is opened only when you ask for it, and it is never suggested to you." : x.acc === "opt_in" ? " It is listed only for those who choose to see such topics." : ""}</p>` : ""}${(x.figs || []).length ? `<div class="chips" style="margin-top:2px">${x.figs.slice(0, 8).map(figChip).join("")}${x.figs.length > 8 ? `<span class="muted small">and ${x.figs.length - 8} more</span>` : ""}</div>` : ""}</div>`;
}
/* ---- Talks: the list a tab shows, the Filter's extra choices, the line about what is not listed ---- */
function srcList(tab, q) { const f = typeof tfF === "function" && tab ? tfF(tab) : {}; return lecEvery().filter(l => srcShown(l, q && srcAsked(l, q) ? { ...f, ask: 1 } : f)); }
function srcFilterBlock(ls, f) {
  return `<div class="fcol" style="gap:6px"><span class="fl">Sources</span>${srcSwitches(f.src, "src-set", "lf-src", "Sources")}<span class="muted small">${SRC_HELP}</span></div>`;
}
function srcHiddenNote(tab) {
  if (srcAdmin()) return ""; const f = tfF(tab), hid = lecHid(), mu = figMuted();
  const n = lecEvery().filter(l => l.mod === tab && l.acc === "opt_in" && !l.off && !hid[l.id] && !l.mine && !(l.figs || []).some(id => mu.includes(id)) && srcKeep(srcOf(l), f.src) && !srcShown(l, f)).length;
  return n ? `<p class="muted small" id="l-sens">${n} more on Karbala and mourning, succession and disputed history: listed once you keep one school in Sources and switch the other off, or by name in Search.</p>` : "";
}
document.addEventListener("click", async ev => {
  const b = ev.target.closest && ev.target.closest("[data-act^='src-'],[data-act^='fig-']"); if (!b) return; const a = b.dataset.act;
  if (a === "fig-series") { FIGS.kind = b.dataset.k || ""; FIGS.q = ""; return; } /* the link itself opens the page */
  if (a === "fig-talks") return; /* a link to Talks, set up by its own listener below; stopping it here left "See all in Talks" doing nothing */
  ev.preventDefault();
  if (a === "src-set") { const tab = lecRoute(route()), f = tfF(tab); f.src = srcToggle(f.src, b.dataset.k); render(); }
  else if (a === "src-pray") { PR.src = srcToggle(PR.src, b.dataset.k); PR.srcSet = 1; render(); } /* for this visit; how Prayers opens is the member's default view (Profile) */
  else if (a === "fig-mute") { const id = b.dataset.id, mu = figMuted(); await Store.putProfile({ fmute: mu.includes(id) ? mu.filter(x => x !== id) : mu.concat([id]).slice(-80) }); toast(mu.includes(id) ? "Shown again." : "Left out of your lists, search and suggestions."); render(); }
  else if (a === "fig-more") { FIGS.more = FIGS.more === b.dataset.id ? "" : b.dataset.id; render(); }
  else if (a === "fig-kind") { FIGS.kind = b.dataset.k || ""; FIGS.q = ""; const h = "#figures" + (FIGS.kind ? "-" + FIGS.kind : ""); if (location.hash === h) render(); else location.hash = h; } /* each group has its own address, so it can be pinned, saved and shared */
});
document.addEventListener("change", ev => { const t = ev.target; if (!t || t.id !== "lf-fig" || typeof tfF !== "function") return; tfF(lecRoute(route())).fig = t.value || ""; render(); });
document.addEventListener("submit", ev => { const f = ev.target; if (!f || (f.id !== "fig-search" && f.id !== "had-search")) return; ev.preventDefault(); if (f.id === "fig-search") FIGS.q = ($("#fig-q").value || "").trim(); else HADS.q = ($("#had-q").value || "").trim(); render(); });

/* ---- figures: the people the entries are about ---- */
let FIG = null, FIG_BUSY = null; var FIGS = { q: "", kind: "", more: "" };
var FIG_KIND = { history: ["Muslim contributor", "Muslim contributors through history"], quran: ["In the Qur’an", "Others the Qur’an speaks of"], prophet: ["Prophet", "Prophets"], imam: ["Imam", "The Twelve Imams"], companion: ["Companion", "Companions of the Prophet"], household: ["Household of the Prophet", "The Prophet’s household"] }, FIG_ORDER = ["prophet", "household", "imam", "companion"];
function figLoad() {
  if (FIG) return Promise.resolve(FIG); if (FIG_BUSY) return FIG_BUSY;
  return (FIG_BUSY = fetch("data/figures.json").then(r => r.json()).then(d => { FIG = d; FIG_BUSY = null; if (S.loaded && /^(figures|figure-|story-|chamber-|quran$|lectures|lecture-|search|remember$|prayers-|pl-|community|event-|occasion|practice)/.test(route())) render(); return d; }).catch(() => { FIG_BUSY = null; FIG = { figs: [] }; return FIG; }));
}
var figGet = id => { if (!FIG) return null; id = (FIG.old && FIG.old[id]) || id; return FIG.figs.find(f => f.id === id) || null; }; /* an ID the app used before the sheet had the person still opens */
var figChip = id => { const f = figGet(id); if (!FIG) figLoad(); return f ? `<a class="chip" href="#figure-${esc(id)}" data-fig="${esc(id)}">${svg("people", 13)} ${esc(f.name)}</a>` : ""; };
function figFind(q) { const h = fold(q || "").trim(); if (!FIG || h.length < 2) return []; return FIG.figs.filter(f => [f.name, f.ar, f.en || ""].concat(f.alias).some(n => { const k = fold(n); return k === h || k.split(/\s+/).includes(h) || (h.length >= 4 && k.includes(h)); })); }
var figTalks = id => (typeof lecEvery === "function" && typeof LEC !== "undefined" && LEC ? lecEvery().filter(l => (l.figs || []).includes(id) && !l.mine && !l.off && srcShown(l, { fig: id })) : []);
var figPrayers = id => (typeof prayItems === "function" ? prayItems().filter(it => (it.figs || []).includes(id) && !it.off && !it.word && (it.acc !== "explicit_only" || srcAdmin())) : []);
function figRow(f) { const n = figTalks(f.id).length, mu = figMuted().includes(f.id); return `<a class="chrow" href="#figure-${esc(f.id)}" data-fig="${esc(f.id)}" style="text-decoration:none">${svg("people", 20)}<span class="sp" style="min-width:0"><span class="cht">${esc(f.name)}${f.en ? ` <span class="muted" style="font-weight:400">· ${esc(f.en)}</span>` : ""}${f.ar ? ` <span lang="ar" class="muted" style="font-weight:400">${esc(f.ar)}</span>` : ""}</span><span class="chm">${esc(f.roles.join(" · ") || FIG_KIND[f.kind][0])}${n ? " · " + n + (n === 1 ? " talk" : " talks") : ""}${mu ? " · left out of your lists" : ""}</span></span>${svg("chev", 18)}</a>`; }
function figSearchRows(q, id) { if (!FIG) figLoad(); const hits = figFind(q); return hits.length ? `<section class="card fcol" id="${id || "s-figs"}" style="gap:8px"><p class="kick">Lives of Faith · ${hits.length}</p><p class="muted small" style="margin:-2px 0 2px">People the talks and prayers are about. They are subjects to study, not speakers to follow.</p>${hits.slice(0, 8).map(figRow).join("")}</section>` : ""; }
/* Dec 26 2026 (evening), Ramsey: "I love the prophets page you created. I want this to be presented as a talk. So let's have links inside
   the talks section with lesson pages like this. Make a thumbnail for it, just like the other entries. It obviously needs to allow for
   subpages like you have here."
   Dec 26 2026 (night): "Break it up into 3 Entries: First: Prophets and Key Figures in the Quran (include Mary, and others that aren't
   prophets but spoken about in the Qur'an, including Mohammad. Include the English versions of the names. Can you Create another entry
   for the Family of the Prophet and 12 Imams from a Shia Perspective. Third Entry for the companions of the prophet and other key figures
   in Islam." Three cards, first in Talks → Faith, in his order. Each is a <div class="tser"> (not an <article class="tcard">, so the
   talks' own count, order and arrows stay as they were) and opens the page of lives on its own group. A group carries a source like any
   entry (src: g General, h Shia, s Sunni: one group to each switch; the third carries no label of its own on its card), so a member's Sources switches decide which cards are put forward; a group left
   out is still one tap away under its chip on the page, and a single life is always found by name. */
var FIG_GROUPS = [
  { k: "quran", t: "Prophets and Key Figures in the Qur’an", chip: "In the Qur’an", icon: "book", src: "g", kinds: ["prophet", "quran"], sum: "The prophets, Maryam and others the Qur’an speaks of, with their English names: a passage to read beside each life, a short study where one is written, and a question to carry." },
  { k: "family", t: "The Family of the Prophet and the Twelve Imams", chip: "Family and Imams", icon: "people", src: "h", note: "From a Shia perspective", kinds: ["household", "imam"], sum: "The Prophet’s household and the Twelve Imams, as Shia sources tell their lives: a short study of each, a question to carry, and what there is to hear and read." },
  { k: "companions", t: "Companions of the Prophet and Other Key Figures in Islam", chip: "Companions", icon: "heart", src: "s", kinds: ["companion"], sum: "Those who stood with the Prophet and carried Islam forward: a short study of each life, a question to carry, and what there is to hear and read." },
  /* Dec 27 2026, Ramsey: "create another primary listing like you did for the Prophets and Imams… Muslim Contributors Through History as its own section" */
  { k: "history", t: "Muslim Contributors Through History", chip: "Contributors", icon: "bulb", src: "g", kinds: ["history"], sum: "Scholars, physicians, engineers, teachers and builders whose work served people: what each one made, what it teaches about knowledge held as a trust, and what there is to watch and read." }];
var figGroup = k => FIG_GROUPS.find(g => g.k === k) || null;
var figGroupOf = f => FIG_GROUPS.find(g => g.kinds.includes(f.kind)) || FIG_GROUPS[0];
/* is a group put forward under this source choice ("" is every source)? */
var figGroupOn = (g, s) => { s = srcNorm(s); return !s || g.src.split("").some(c => s.includes(c)); };
var figLives = g => { const mu = figMuted(); return FIG ? FIG.figs.filter(x => g.kinds.includes(x.kind) && !mu.includes(x.id)) : []; };
function figSeries0(q, f, grid) { /* replaced by pageCards (views_heart.js), which lists every page; kept for reference by older builds */
  if (!FIG) { figLoad(); return ""; } if (f && (f.kind || f.pub || f.virtue || f.disease || f.who || f.fig || f.center)) return ""; /* a filter asks for talks of one sort */
  const s = f && typeof f.src === "string" ? f.src : typeof dvSrc === "function" ? dvSrc() : "", h = typeof lecWords === "function" ? lecWords(q) : [];
  return FIG_GROUPS.filter(g => figGroupOn(g, s) && figLives(g).length).map((g, i) => {
    const n = figLives(g).length; if (h.length) { const hay = fold("lives of faith lesson series " + g.t + " " + g.chip + " " + (g.note || "") + " " + g.sum); if (!h.every(w => hay.includes(w))) return ""; }
    const id = i === 0 && g.k === "quran" ? "l-series" : "l-series-" + g.k, meta = `Lesson series · ${n} lives${g.note ? " · " + g.note : ""}`;
    const tile = `<span class="ttile series">${svg(g.icon, 26, 1.6)}<span>${esc(g.chip)}</span></span><span class="tbadge">${svg("book", 11, 2.2)} Lesson series</span><span class="tdur">${n} lives</span>`, go = `href="#figures" data-act="fig-series" data-k="${g.k}"`;
    return grid ? `<div class="tser" id="${id}" data-series="${g.k}"><a class="tth" ${go} aria-label="Open ${esc(g.t)}">${tile}</a><div class="fcol" style="gap:0"><a class="ttitle" ${go}>${esc(g.t)}</a><p class="tmeta">${esc(meta)}</p><p class="tsum">${esc(g.sum)}</p></div></div>`
      : `<div class="tmini" id="${id}" data-series="${g.k}" style="border-top:0"><a class="tth" ${go} aria-label="Open ${esc(g.t)}">${tile}</a><a class="sp tmt" ${go} style="min-width:0;display:block;text-decoration:none"><span class="ttitle" style="font-size:15px">${esc(g.t)}</span><span class="tmeta" style="display:block">${esc(meta)}</span></a></div>`;
  }).join("");
}
function viewFigures() {
  if (!FIG) { figLoad(); return `<p class="muted dots">Opening</p>`; } if (typeof LEC !== "undefined" && !LEC && typeof lecLoad === "function") lecLoad();
  const hits = FIGS.q ? figFind(FIGS.q) : null, s = typeof dvSrc === "function" ? dvSrc() : "", one = figGroup(FIGS.kind), groups = one ? [one] : FIG_GROUPS.filter(g => figGroupOn(g, s)), aside = one ? [] : FIG_GROUPS.filter(g => !figGroupOn(g, s));
  const sect = (g, k) => { const fs = FIG.figs.filter(f => f.kind === k).sort((a, b) => (a.order || 99) - (b.order || 99)); if (k === "prophet") fs.sort((a, b) => (b.id === "P25") - (a.id === "P25")); /* "Mohammad (move to top)": then the others in the Qur'an's order */ return fs.length ? `<section class="card fcol" id="fig-${k}" data-group="${g.k}" style="gap:8px"><p class="kick">${FIG_KIND[k][1]}</p>${fs.map(figRow).join("")}</section>` : ""; };
  return `<section class="card fcol" id="figs-top" style="gap:8px"><p class="kick">${one ? "Lives of Faith" : `Lives of Faith · ${FIG_GROUPS.length} lesson series`}</p>${one ? `<h2 id="fig-title" style="font-size:20px;line-height:1.25;color:var(--ink)">${esc(one.t)}</h2>${one.note ? `<p class="muted small" id="fig-note" style="margin:0">${esc(one.note)}. These lives are told here as Shia sources tell them; a talk from another source says so on its own page.</p>` : ""}` : ""}<p class="muted">${one && one.k === "history" ? "People whose work served others, and who held knowledge as a trust. They are not prophets or religious authorities; they are here as examples of faith at work in medicine, mathematics, engineering, teaching and public service." : "Open a life to read its stories, each with a passage beside it, the chamber of the heart it opens, the virtues it forms, and what there is to hear and read. They are subjects to learn from; following is for today’s speakers and channels."}</p>
    <form class="lsearch" id="fig-search" role="search"><input id="fig-q" class="search" type="search" placeholder="A name: Musa or Moses, Maryam, Husayn, Ibn Sina" value="${esc(FIGS.q)}" autocomplete="off" enterkeyhint="search" aria-label="Find a person by name"><button class="btn sico" type="submit" aria-label="Search">${svg("search", 20, 2.2)}</button></form>
    <div class="chips" id="fig-kinds"><button class="chip${FIGS.kind ? "" : " gold"}" data-act="fig-kind" data-k="">All</button>${FIG_GROUPS.map(g => `<button class="chip${FIGS.kind === g.k ? " gold" : ""}" data-act="fig-kind" data-k="${g.k}">${esc(g.chip)}</button>`).join("")}</div></section>
  ${hits ? `<section class="card fcol" id="fig-hits" style="gap:8px"><p class="kick">${hits.length} for “${esc(FIGS.q)}”</p>${hits.map(figRow).join("") || `<p class="muted small">No one by that name here.</p>`}</section>` : groups.map(g => (!one && groups.length > 1 ? `<p class="kick" data-ghead="${g.k}" style="margin:6px 4px -4px">${esc(g.t)}${g.note ? " · " + esc(g.note) : ""}</p>` : "") + g.kinds.map(k => sect(g, k)).join("")).join("")}
  ${!hits && aside.length ? `<p class="muted small" id="fig-aside">${aside.map(g => esc(g.t)).join(" and ")}: under ${aside.length === 1 ? "its" : "their"} own chip above, as your Sources ask.</p>` : ""}
  ${typeof heartLoad === "function" && typeof HRT !== "undefined" && HRT && (!one || one.k === "quran") ? `<a class="chrow" id="figs-yusuf" href="#heart-yusuf" style="text-decoration:none">${svg("scroll", 20)}<span class="sp" style="min-width:0"><span class="cht">One Life. Four Chambers. One Center.</span><span class="chm">A guided study of Yusuf through the four chambers of the heart</span></span>${svg("chev", 18)}</a>` : ""}
  <p class="note" style="text-align:left">Each study is the Entrusted team’s and is still being reviewed. A verse beside a later person is a lens for reflection; it is not said to name them.${one && one.k === "history" ? " No one person or civilization invented a whole science; each of these built on others, and the pages try to say so." : ""}</p>`;
}
function viewFigure(id) {
  if (!FIG) { figLoad(); return `<p class="muted dots">Opening</p>`; } const f = figGet(id); if (!f) return `<p class="empty">This page isn’t here.</p><a class="btn sec" href="#figures">Lives of Faith</a>`;
  if (typeof LEC !== "undefined" && !LEC && typeof lecLoad === "function") lecLoad();
  const st = f.study, mu = figMuted().includes(id), talks = figTalks(id), prs = figPrayers(id), vs = f.virtues.map(n => VIRT.find(v => v.n === n)).filter(Boolean), ds = typeof disById === "function" && typeof DIS !== "undefined" && DIS ? f.diseases.map(disById).filter(Boolean) : [];
  const stTalks = st ? st.res.map(x => lecById(x)).filter(l => l && srcShown(l, { fig: id })) : [], rest = talks.filter(l => !stTalks.includes(l)), link = (l, i) => `<a class="vref small wrapok" href="${esc(l.u)}" target="_blank" rel="noopener">${esc(typeof hLinkLabel === "function" ? hLinkLabel(l.u) : l.u)}${l.tr === "sunni" || l.tr === "shia" ? " · " + srcLabel(l.tr) : ""} ↗</a>`, uniq = ls => { const seen = new Set(); return ls.filter(l => !seen.has(l.u) && seen.add(l.u)); };
  /* Dec 27 2026: "Fix that presentation of the links so it's not duplicated": a link now says which passage or page it opens, and one already shown as the passage to read is not listed again */
  const row = l => (typeof lecSmallRow === "function" ? lecSmallRow(l, { lines: [[l.by.join(", "), srcLabel(l.tr)].filter(Boolean).join(" · "), l.sum || l.when || ""] }) : "");
  const moreOpen = FIGS.more === id;
  return `<div class="studyp fcol" style="gap:14px"><article class="card fcol" id="fig-head" style="gap:8px"><p class="kick"><a href="#figures-${esc(figGroupOf(f).k)}" id="fig-group" style="color:inherit;text-decoration:none">${esc(figGroupOf(f).chip)}</a> · ${esc(f.roles.join(" · ") || FIG_KIND[f.kind][0])}</p>
    <div class="row" style="align-items:baseline"><h2 class="sp" style="font-size:24px;font-weight:600;line-height:1.2;color:var(--ink)">${esc(f.name)}</h2>${f.ar ? `<span lang="ar" class="arn" style="font-size:26px">${esc(f.ar)}</span>` : ""}</div>
    ${f.en ? `<p id="fig-en" style="color:var(--ink);font-weight:500;margin:0">In English: ${esc(f.en)}</p>` : ""}${f.alias.length ? `<p class="muted small">Also written: ${esc(f.alias.join(", "))}</p>` : ""}
    ${st && st.title ? `<p class="serif" style="font-size:20px;line-height:1.3;color:var(--ink)">${esc(st.title)}</p>` : ""}
    ${st && (st.tr === "sunni" || st.tr === "shia") ? `<p class="muted small">${esc(srcLabel(st.tr))}</p>` : ""}</article>
  ${f.life ? `<section class="card fcol" id="fig-life" style="gap:10px"><p class="kick">Life and setting</p>${String(f.life).split(/\n\s*\n/).map(p => `<p class="figp">${esc(p.trim()).replace(/\n/g, "<br>")}</p>`).join("")}${f.rvl ? `<p class="muted small" id="fig-life-rv">This account is the Entrusted team’s and is still being reviewed.</p>` : ""}${st && uniq(st.links.filter(l => !l.more)).length ? `<div class="fcol" id="fig-links" style="gap:2px">${uniq(st.links.filter(l => !l.more)).map(link).join("")}</div>` : ""}</section>` : ""}
  ${typeof heartOfFigure === "function" ? heartOfFigure(f) : ""}
  ${st && st.look ? `<section class="card fcol" id="fig-look"><p class="kick">What to look for</p><p>${esc(st.look)}</p></section>` : ""}
  ${f.pass ? `<section class="card fcol" id="fig-verse"><p class="kick">A passage to read beside this life · ${esc(f.pass)}</p><button class="btn sec" data-act="goverse" data-r="${esc(String(f.pass).split(/[-–]/)[0])}">Read ${esc(f.pass)}</button><p class="muted small">${f.kind === "quran" && !f.study ? "Where the Qur’an speaks of this life." : f.kind === "history" ? "A verse chosen as a lens for reflection. It is not said to name this person." : "A lens for reflection chosen by the Entrusted team."}</p></section>` : ""}
  ${f.q || (st && st.q) ? `<section class="card fcol" id="fig-q"><p class="kick">A question to carry</p><p class="serif" style="font-size:20px;line-height:1.35;color:var(--ink)">${esc((st && st.q) || f.q)}</p><button class="btn" data-act="writeprompt" data-p="${esc(((st && st.q) || f.q) + " ")}">${svg("chat", 16)} Reflect on this</button></section>` : ""}
  ${vs.length || ds.length ? `<section class="card fcol" id="fig-vd"><p class="kick">Virtues to study in this life</p><div class="chips">${vs.map(v => `<a class="chip" href="#virtue-${v.n}">${esc(v.en)}</a>`).join("")}</div>${ds.length ? `<p class="kick" style="margin-top:6px">What stands against them</p><div class="chips">${ds.map(d => `<a class="chip" href="#disease-${d.id}">${esc(d.en)}</a>`).join("")}</div><p class="muted small">Themes for study. No person in history is being diagnosed.</p>` : ""}</section>` : ""}
  ${typeof occForFigure === "function" ? occForFigure(id) : ""}
  ${stTalks.length || rest.length ? `<section class="card fcol" id="fig-talks" style="gap:8px"><p class="kick">Talks and readings · ${stTalks.length + rest.length}</p>${stTalks.concat(rest).slice(0, 12).map(row).join("")}${stTalks.length + rest.length > 12 ? `<a class="vref small" href="#lectures" data-act="fig-talks" data-id="${esc(id)}">See all ${stTalks.length + rest.length} in Talks</a>` : ""}</section>` : ""}
  ${prs.length ? `<section class="card fcol" id="fig-prayers" style="gap:8px"><p class="kick">Prayers · ${prs.length}</p>${prs.map(it => prSmallRow(it)).join("")}</section>` : ""}
  ${typeof hadBlock === "function" ? hadBlock("figure", id) : ""}
  ${st && st.more ? `<section class="card fcol" id="fig-more" style="gap:8px"><p class="kick">Further reading and differences</p>${moreOpen ? `<p>${esc(st.more)}</p>${uniq(st.links.filter(l => l.more)).length ? `<div class="fcol" style="gap:2px">${uniq(st.links.filter(l => l.more)).map(link).join("")}</div>` : ""}${st.mfigs.length ? `<div class="chips">${st.mfigs.map(figChip).join("")}</div>` : ""}<button class="mini" data-act="fig-more" data-id="${esc(id)}" style="align-self:flex-start">Close</button>` : `<p class="muted small">Where accounts differ between traditions, with each side’s own sources. It is offered by choice.</p><button class="btn sec" data-act="fig-more" data-id="${esc(id)}">Open the further reading</button>`}</section>` : ""}
  <section class="card fcol" id="fig-mute" style="gap:8px"><p class="muted small">${mu ? "You chose to leave this person out. Talks, prayers and occasions about them are not listed, searched or suggested to you." : "Prefer not to see talks, prayers and occasions about this person? You can leave them out of your lists, search and suggestions."}</p><button class="mini" data-act="fig-mute" data-id="${esc(id)}" style="align-self:flex-start">${mu ? "Show them again" : "Leave them out for me"}</button></section></div>`;
}

/* ---- hadith compared ---- */
let HAD = null, HAD_BUSY = null; var HADS = { q: "", o: "" };
var HAD_REL = { close_motif: "Close in wording or image", shared_image: "A shared image", shared_theme: "A shared theme", ethics: "Shared ethical teaching", difference: "A meaningful difference", later_citation: "Cited later in the other tradition", devotional: "A devotional text", juristic: "A jurist’s guidance", citation_issue: "A citation still being checked", no_match: "No counterpart found" };
function hadLoad() {
  if (HAD) return Promise.resolve(HAD); if (HAD_BUSY) return HAD_BUSY;
  return (HAD_BUSY = fetch("data/hadith.json").then(r => r.json()).then(d => { HAD = d; HAD_BUSY = null; if (S.loaded) render(); return d; }).catch(() => { HAD_BUSY = null; HAD = { refs: {}, alias: {}, uses: {} }; return HAD; }));
}
var hadGet = id => { if (!HAD) return null; id = HAD.alias[id] || id; const r = HAD.refs[id]; return r ? { id, ...r } : null; };
function hadRow(r) {
  const other = r.o === "sunni" ? r.sh : r.su;
  return `<a class="chrow hadrow" href="#hadith-${esc(r.id)}" data-had="${esc(r.id)}" style="text-decoration:none;align-items:flex-start"><span class="sp" style="min-width:0"><span class="cht" style="white-space:normal">${esc(r.t)}</span><span class="chm" style="white-space:normal">Cited: ${esc(r.loc)} · ${r.o === "sunni" ? "Sunni Sources" : "Shia Sources"}</span>${other ? `<span class="chm" style="white-space:normal">${r.o === "sunni" ? "In Shia Sources" : "In Sunni Sources"}: ${esc(other)} · ${esc(HAD_REL[r.rel] || r.rel)}</span>` : ""}</span>${svg("chev", 18)}</a>`;
}
/* the reports cited on a page (a virtue, a disease, a chapter…), folded until a reader opens it: comparisons are by choice */
function hadBlock(kind, keys, title) {
  if (!HAD) { hadLoad(); return ""; } const ids = []; for (const k of [].concat(keys)) for (const id of (HAD.uses[kind] || {})[String(k)] || []) if (!ids.includes(id)) ids.push(id);
  const rs = ids.map(hadGet).filter(Boolean); if (!rs.length) return "";
  return `<details class="card hadbox" id="had-cmp"><summary class="row" style="align-items:center;gap:10px;cursor:pointer;list-style:none"><span class="sp"><span class="kick" style="display:block">${esc(title || "Hadith here, in Sunni and Shia sources")}</span><span class="muted small">${rs.length} ${rs.length === 1 ? "report" : "reports"} cited here, each beside a related source from the other tradition</span></span><span class="chev" aria-hidden="true">${svg("chev", 18)}</span></summary>
    <div class="fcol" style="gap:8px;padding-top:10px">${rs.map(hadRow).join("")}<p class="muted small">A study aid from the Entrusted team’s research, still being reviewed by scholars. A shared theme does not mean two reports share a chain or a grade.</p></div></details>`;
}
function viewHadith(id) {
  if (!HAD) { hadLoad(); return `<p class="muted dots">Opening</p>`; } const r = hadGet(id); if (!r) return `<p class="empty">This comparison isn’t here.</p><a class="btn sec" href="#hadiths">All the reports compared</a>`;
  const side = (name, src, url, cited) => (src ? `<section class="card fcol" style="gap:6px"><p class="kick">${name}${cited ? " · the source cited" : " · a related source"}</p><p style="color:var(--ink);font-weight:600">${esc(src)}</p>${url ? `<a class="vref small" href="${esc(url)}" target="_blank" rel="noopener" style="align-self:flex-start">Open it at ${esc(typeof lecHost === "function" ? lecHost(url) : url)} ↗</a>` : ""}</section>` : `<section class="card fcol" style="gap:6px"><p class="kick">${name}</p><p class="muted small">No related source is recorded on this side.</p></section>`);
  const vs = (r.v || []).map(n => VIRT.find(v => v.n === n)).filter(Boolean), where = Object.entries(HAD.uses).map(([k, m]) => [k, Object.keys(m).filter(key => m[key].includes(r.id))]).filter(x => x[1].length);
  const lnk = (k, key) => (k === "virtue" ? (v => v ? `<a class="chip" href="#virtue-${v.n}">${esc(v.en)}</a>` : "")(VIRT.find(v => v.n === +key)) : k === "disease" ? `<a class="chip" href="#disease-${esc(key)}">${esc(((typeof disById === "function" && typeof DIS !== "undefined" && DIS && disById(key)) || {}).en || key)}</a>` : k === "chapter" ? `<span class="chip">The book · Chapter ${esc(key)}</span>` : k === "figure" ? figChip(key) : k === "event" && typeof occChip === "function" ? occChip(key) : "");
  return `<div class="studyp fcol" style="gap:14px"><article class="card fcol" id="had-head" style="gap:8px"><p class="kick">Hadith compared · ${esc(HAD_REL[r.rel] || r.rel)}</p><h2 style="font-size:22px;font-weight:600;line-height:1.25;color:var(--ink)">${esc(r.t)}</h2><p class="muted small">Cited in Entrusted from ${esc(r.loc)}.</p></article>
  ${r.o === "sunni" ? side("Sunni Sources", r.su, r.suu, true) + side("Shia Sources", r.sh, r.shu, false) : side("Shia Sources", r.sh, r.shu, true) + side("Sunni Sources", r.su, r.suu, false)}
  ${r.how ? `<section class="card fcol" id="had-how"><p class="kick">How they relate</p><p>${esc(r.how)}</p></section>` : ""}
  ${r.ev ? `<section class="card fcol" id="had-ev"><p class="kick">What is recorded about each</p>${String(r.ev).split(/\n+/).map(l => `<p class="small" style="margin:0">${esc(l)}</p>`).join("")}</section>` : ""}
  ${r.lim ? `<section class="soft fcol" id="had-lim"><p class="kick" style="color:var(--ol800)">Limits of this comparison</p><p class="small" style="margin:0">${esc(r.lim)}</p></section>` : ""}
  ${r.q ? `<section class="card fcol" id="had-q"><p class="kick">A verse to read beside them · ${esc(r.q)}</p><button class="btn sec" data-act="goverse" data-r="${esc(String(r.q).split(/[-–;]/)[0].trim())}">Read ${esc(String(r.q).split(";")[0].trim())}</button></section>` : ""}
  ${r.sup ? `<a class="vref small" href="${esc(r.sup)}" target="_blank" rel="noopener">A further source ↗</a>` : ""}
  ${where.length || vs.length ? `<section class="card fcol" id="had-where"><p class="kick">Where it is cited</p><div class="chips">${where.map(([k, keys]) => keys.map(key => lnk(k, key)).join("")).join("") || vs.map(v => `<a class="chip" href="#virtue-${v.n}">${esc(v.en)}</a>`).join("")}</div></section>` : ""}
  <p class="note" style="text-align:left">This is a study aid from the Entrusted team’s research and is still being reviewed by scholars. It sets sources side by side; it does not say that two reports share a chain, a grade or a ruling, and the app writes no hadith of its own. Read each in its own edition.</p></div>`;
}
function viewHadiths() {
  if (!HAD) { hadLoad(); return `<p class="muted dots">Opening</p>`; } const all = Object.keys(HAD.refs).map(hadGet), h = fold(HADS.q || "").trim();
  const hits = all.filter(r => (!HADS.o || r.o === HADS.o) && (!h || fold([r.t, r.loc, r.su, r.sh, r.how].join(" ")).includes(h)));
  return `<section class="card fcol" style="gap:8px"><p class="kick">Hadith compared · Sunni Sources and Shia Sources</p><p class="muted">Every report cited in the book and in the app, set beside a related source from the other tradition, with how they relate and where the comparison stops.</p>
    <form class="lsearch" id="had-search" role="search"><input id="had-q" class="search" type="search" placeholder="A teaching, a book or a number" value="${esc(HADS.q)}" autocomplete="off" enterkeyhint="search" aria-label="Find a report"><button class="btn sico" type="submit" aria-label="Search">${svg("search", 20, 2.2)}</button></form>
    <div class="chips" id="had-o">${[["", "All"], ["sunni", "Cited from Sunni Sources"], ["shia", "Cited from Shia Sources"]].map(([k, l]) => `<button class="chip${HADS.o === k ? " gold" : ""}" data-act="had-o" data-k="${k}">${l}</button>`).join("")}</div></section>
  <section class="card fcol" id="had-list" style="gap:8px"><p class="kick">${hits.length} of ${all.length}</p>${hits.slice(0, HADS.n || 20).map(hadRow).join("") || `<p class="muted small">Nothing matches that.</p>`}${hits.length > (HADS.n || 20) ? `<button class="btn sec" data-act="had-more">Show 20 more</button>` : ""}</section>
  <p class="note" style="text-align:left">A study aid from the Entrusted team’s research, still being reviewed by scholars. A shared theme does not mean two reports share a chain or a grade.</p>`;
}
document.addEventListener("click", ev => { const b = ev.target.closest && ev.target.closest("[data-act=had-o],[data-act=had-more],[data-act=fig-talks]"); if (!b) return;
  if (b.dataset.act === "fig-talks") { if (typeof tfF === "function") { const f = tfF("faith"); f.fig = b.dataset.id; f.src = typeof dvSrc === "function" ? dvSrc() : ""; f.pub = ""; } return; }
  ev.preventDefault(); if (b.dataset.act === "had-o") { HADS.o = b.dataset.k || ""; HADS.n = 20; } else HADS.n = (HADS.n || 20) + 20; render(); });

/* the Chat button and the comment icon on a person's page and on a compared report */
var _ctxFor0 = ctxFor;
ctxFor = function (r) {
  if (r.startsWith("figure-") && FIG) { const f = figGet(r.slice(7)); if (f) return { kind: "figure", label: `${f.name} · ${FIG_KIND[f.kind][0]}`, text: [(f.study && f.study.look) || String(f.life || "").slice(0, 1400), f.pass ? "A passage to read beside this life: " + f.pass + "." : ""].filter(Boolean).join(" "), prompts: [((f.study && f.study.q) || f.q || "What I want to learn from this life: ") + " ", `A question about ${f.name}: `] }; }
  if (r.startsWith("hadith-") && HAD) { const h = hadGet(r.slice(7)); if (h) return { kind: "hadith", label: `Hadith compared · ${h.t}`, text: `Cited from ${h.loc}. ${h.o === "sunni" ? "A related Shia source: " + (h.sh || "none recorded") : "A related Sunni source: " + (h.su || "none recorded")}. ${h.how || ""} This is a study comparison under review; it does not claim the reports share a chain or a grade.`, prompts: ["What this teaching asks of me today: ", "A question about this report: "] }; }
  return _ctxFor0(r);
};
