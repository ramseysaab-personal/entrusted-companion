/* ================= Search =================
   Runs when Search is pressed (or Return). Two layers work together:
   1. A word search on the device: words in any order and in their other forms ("traces" finds
      "trace", "left" finds "leave"), ranked so the closest matches come first.
   2. The Companion's suggestions from the meaning of the words: the verses most likely meant,
      related words, virtues and book chapters. Only the typed words are sent to the AI. The
      journal is searched on the device, and every verse shown is the app's own text.
   If nothing close turns up, the person is offered a new entry that asks the Companion to find it. */
var SRCH_STOP = new Set("a an and are as at be been but by can could did do does for from had has have he her him his how i if in into is it its me my no nor not of on or our out over she so some such than that the their them then there these they this those to too up upon us very was we were what when where which while who whom why will with would you your yours re ve ll s t d m about any all".split(" "));
var SRCH_IRR = { god: "allah", gods: "allah", left: "leave", leaves: "leave", wrote: "write", written: "write", gave: "give", given: "give", went: "go", gone: "go", said: "say", knew: "know", known: "know", took: "take", taken: "take", made: "make", found: "find", came: "come", men: "man", women: "woman", children: "child", feet: "foot", lives: "life", died: "die", dead: "die", death: "die", dying: "die", forgave: "forgive", forgiven: "forgive", forgot: "forget", forgotten: "forget", saw: "see", seen: "see", heard: "hear", brought: "bring", sent: "send", lost: "lose", kept: "keep", felt: "feel", told: "tell", thought: "think", belief: "believe", believer: "believe", believers: "believe", merciful: "mercy", prayer: "pray", prayers: "pray", patience: "patient", grateful: "gratitude", thankful: "thank", thanks: "thank", forgiveness: "forgive", remembrance: "remember", guidance: "guide", wealthy: "wealth", truthful: "truth" };
function sstem(w) {
  w = SRCH_IRR[w] || w;
  if (w.length > 4) {
    if (w.endsWith("ies")) w = w.slice(0, -3) + "y";
    else if (w.endsWith("ing")) w = w.slice(0, -3);
    else if (w.endsWith("ed")) w = w.slice(0, -2);
    else if (w.endsWith("ly")) w = w.slice(0, -2);
    else if (/(s|x|z|ch|sh)es$/.test(w)) w = w.slice(0, -2);
    else if (w.endsWith("s") && !w.endsWith("ss")) w = w.slice(0, -1);
    if (w.length > 3 && w.endsWith("e")) w = w.slice(0, -1);
    if (w.length > 3 && /([^aeiouls])\1$/.test(w)) w = w.slice(0, -1);
  } else if (w.length > 3 && w.endsWith("s") && !w.endsWith("ss")) w = w.slice(0, -1);
  return w;
}
function stoks(text) { const out = []; for (const w of fold(text).split(/[^a-z0-9]+/)) if (w) out.push(sstem(w)); return out; }
/* the Qur'an, indexed once: each verse's word stems, and how common each stem is */
async function quranIndex() {
  const q = await loadQuran(); if (!q || !q.list) return null; if (q._ix) return q._ix;
  const toks = [], low = [], df = new Map();
  for (const v of q.list) { const t = stoks(v[3]); toks.push(t); low.push(fold(v[3])); for (const s of new Set(t)) df.set(s, (df.get(s) || 0) + 1); }
  return (q._ix = { toks, low, df, n: q.list.length });
}
function squery(q, extra, ix) {
  const raw = fold(q).replace(/[^a-z0-9]+/g, " ").trim(); const words = raw.split(" ").filter(Boolean);
  let keep = words.filter(w => !SRCH_STOP.has(w) && w.length > 1); if (!keep.length) keep = words;
  const w = new Map(); for (const x of keep) { const s = sstem(x); if (!w.has(s)) { const df = ix ? ix.df.get(s) || 0 : 0; w.set(s, ix ? Math.min(3, Math.max(1, Math.log((ix.n + 1) / (df + 1)))) : 1); } } /* rarer words count for more, up to a point: a word the Qur’an never uses must not outweigh the rest */
  let tot = 0; for (const v of w.values()) tot += v;
  const rel = (extra || []).map(p => [...new Set(stoks(p).filter(s => !SRCH_STOP.has(s) && !w.has(s)))]).filter(a => a.length);
  const all = new Set(w.keys()); rel.forEach(a => a.forEach(s => all.add(s)));
  return { raw, phrase: words.length > 1 ? raw : "", w, tot, rel, all };
}
/* how well a text matches: 0 for none. Most of the query's meaning must be present. */
function sscore(toks, Q, low) {
  const last = new Map(); let hit = 0, got = 0, win = Infinity;
  for (let i = 0; i < toks.length; i++) { const t = toks[i]; if (!Q.w.has(t)) continue; if (!last.has(t)) { hit++; got += Q.w.get(t); } last.set(t, i);
    if (hit > 1) { let lo = i; for (const p of last.values()) if (p < lo) lo = p; if (i - lo < win && last.size === hit) win = i - lo; } }
  if (!hit) return 0;
  const cov = got / Q.tot; if (Q.w.size > 1 && cov < 0.6) return 0;
  let s = cov * 10 + (hit === Q.w.size ? 4 : 0);
  if (hit > 1) s += win <= hit + 1 ? 3 : win <= hit * 4 ? 1.5 : 0;
  if (Q.phrase && low && low.replace(/[^a-z0-9]+/g, " ").includes(Q.phrase)) s += 5;
  return s - Math.min(2, toks.length / 90);
}
function srel(toks, Q) { if (!Q.rel.length) return 0; const set = new Set(toks); let n = 0; for (const a of Q.rel) if (a.every(s => set.has(s))) n++; return n; }
/* a short piece of the text around the first matching word, with matches marked */
function smark(text, Q, span) {
  const parts = String(text || "").split(/([^\p{L}\p{N}’'ʿʾ]+)/u); let first = -1;
  const on = parts.map((p, i) => { if (i % 2) return false; const h = p && Q.all.has(sstem(fold(p))); if (h && first < 0) first = i; return h; });
  let a = 0, b = parts.length; if (span && parts.length > span * 2) { a = Math.max(0, (first < 0 ? 0 : first) - Math.round(span * .6)); a -= a % 2; b = Math.min(parts.length, a + span * 2); }
  return (a ? "…" : "") + parts.slice(a, b).map((p, i) => on[a + i] ? "<mark>" + esc(p) + "</mark>" : esc(p)).join("") + (b < parts.length ? "…" : "");
}
function srank(items, Q, textOf, n) {
  const out = [];
  for (const it of items) { const text = textOf(it); const t = stoks(text); let s = sscore(t, Q, fold(text)), rel = false; if (!s) { const r = srel(t, Q); if (r) { s = r * .5; rel = true; } } if (s) out.push({ it, s, rel }); }
  out.sort((x, y) => (x.rel - y.rel) || y.s - x.s); const direct = out.filter(x => !x.rel);
  return direct.concat(out.filter(x => x.rel).slice(0, 5)).slice(0, n);
}
async function searchLocal(q, extra) {
  const ix = await quranIndex(); const Q = squery(q, extra, ix); const res = { Q, quran: [], book: [], journal: [], virtues: [], glossary: [], appx: [], centers: [], lectures: [] };
  /* the Qur'an: a reference typed as 36:12, a surah by name, then verses by their words */
  if (ix) {
    const m = String(q).match(/^\s*(\d{1,3})\s*:\s*(\d{1,3})\s*$/); const got = m && QURAN.map.get(+m[1] + ":" + +m[2]);
    if (got) { res.quran.push({ k: "v", v: got, s: 99 }); res.Q = squery("", [], ix); return res; } /* a reference such as 36:12 means that verse and nothing else */
    QURAN.surahs.filter(s => fold(s[2] + " " + s[3]).includes(fold(q).trim())).slice(0, 4).forEach(s => res.quran.push({ k: "s", sur: s, s: 50 }));
    const sc = []; for (let i = 0; i < ix.toks.length; i++) { let s = sscore(ix.toks[i], Q, ix.low[i]), rel = false; if (!s) { const r = srel(ix.toks[i], Q); if (r > (Q.rel.length > 3 ? 1 : 0)) { s = r * .5; rel = true; } } if (s) sc.push({ k: "v", v: QURAN.list[i], s, rel }); }
    sc.sort((x, y) => (x.rel - y.rel) || y.s - x.s); const direct = sc.filter(x => !x.rel);
    res.quran = res.quran.concat(direct.slice(0, 40), sc.filter(x => x.rel).slice(0, 5)); res.quranAll = direct.length;
  }
  /* the book: its text, the reading guide, the Seven Truths and the sayings it cites */
  const book = await loadBook();
  srank(book, Q, c => c.c + " " + c.s + " " + c.t, 20).forEach(x => res.book.push({ k: "b", c: x.it, s: x.s, rel: x.rel }));
  srank(DAYS, Q, d => d.title + " " + d.lessons.map(l => l.title + " " + l.text).join(" ") + " " + d.questions.join(" "), 4).forEach(x => res.book.push({ k: "d", d: x.it, s: x.s * .8, rel: x.rel }));
  srank(TRUTHS, Q, t => t.title + " " + t.subtitle + " " + t.intentions.join(" "), 3).forEach(x => res.book.push({ k: "t", t: x.it, s: x.s * .8, rel: x.rel }));
  srank(HADITH, Q, h => h.text + " " + h.ref, 5).forEach(x => res.book.push({ k: "h", h: x.it, s: x.s * .8, rel: x.rel }));
  res.book.sort((x, y) => (!!x.rel - !!y.rel) || y.s - x.s);
  /* the person's own writing and conversations, never sent anywhere */
  srank(S.entries, Q, e => (e.title || "") + " " + (e.text || "") + " " + (e.thread || []).map(m => m.content).join(" "), 40).forEach(x => res.journal.push({ e: x.it, s: x.s, rel: x.rel }));
  srank(VIRT, Q, v => [v.en, v.ar, v.def, v.counterfeit, v.opposite, v.practice, v.question, v.lesson ? JSON.stringify([v.lesson.god, v.lesson.life, v.lesson.wisdom, v.lesson.line, v.lesson.mine && v.lesson.mine.text]) : ""].join(" "), 12).forEach(x => res.virtues.push({ v: x.it, s: x.s, rel: x.rel }));
  /* the Forty Diseases of the Heart and the Sound Heart are studied beside the virtues, and found with them */
  if (typeof DIS !== "undefined" && DIS) {
    srank(DIS.list, Q, d => [d.en, d.ar, d.alias, d.says, d.voice, d.care.meaning, d.care.not, dPlain([d.simple, ...d.what, ...d.god, ...d.life, ...d.root, ...d.signs, d.counterfeit, ...d.wisdom, d.word, d.question, d.pray.short, ...d.r5.map(x => x[1])].join(" ")).replace(/\{\{|\}\}|\[\[|\]\]/g, "")].join(" "), 8).forEach(x => res.virtues.push({ d: x.it, s: x.s, rel: x.rel }));
    if (/sound heart|qalb|salim/.test(fold(q))) res.virtues.unshift({ sh: 1, s: 1e9 });
    res.virtues.sort((a, b) => (!!a.rel - !!b.rel) || b.s - a.s);
  } else if (typeof disLoad === "function") disLoad();
  /* the Talks module: the shared list and the member's own, by title, speaker, topic, summary and linked virtues */
  if (typeof LEC !== "undefined" && LEC) { const hid = lecHid(); srank((typeof lecEvery === "function" && typeof srcShown === "function" ? lecEvery().filter(l => srcShown(l, { ask: srcAsked(l, q) })) : lecAll()).filter(l => !hid[l.id] && !l.off), Q, lecText, 12).forEach(x => res.lectures.push({ l: x.it, s: x.s, rel: x.rel })); }
  else if (typeof lecLoad === "function") lecLoad();
  /* the glossary: the term itself first, then its definition */
  const fq = fold(q).trim(), wb = new RegExp("(^|[^a-z0-9])" + fq.replace(/[^a-z0-9 ]/g, ""));
  const seen = new Set();
  GLOSS.map(g => { const ft = fold(g.t); return [ft === fq ? 4 : wb.test(ft) ? 3 : ft.includes(fq) ? 2 : 0, g]; }).filter(x => x[0]).sort((x, y) => y[0] - x[0]).forEach(([r, g]) => { seen.add(g); res.glossary.push({ g, s: 20 + r, open: r >= 3 }); });
  srank(GLOSS.filter(g => !seen.has(g)), Q, g => g.t + " " + g.d, 25).forEach(x => res.glossary.push({ g: x.it, s: x.s, rel: x.rel }));
  /* the appendix's visuals, frameworks and sources, and the directory of religious centers (by name, other listed name or city) */
  if (typeof apSearch === "function") res.appx = apSearch(Q, q);
  if (typeof centersFind === "function" && CENTERS) res.centers = centersFind(q, 20);
  return res;
}
/* the Companion's suggestions from the meaning of the words. Verse references only: the text shown is the app's own. */
async function searchAI(q) {
  const key = fold(q).trim(); S.sqCache = S.sqCache || {}; if (S.sqCache[key]) return S.sqCache[key];
  const prompt = `You help a person search inside a Qur’an study app. They typed: "${String(q).slice(0, 200).replace(/"/g, "'")}"

Reply with JSON only, in this shape:
{"verses": ["36:12"], "words": ["footsteps"], "virtues": [20], "chapters": [9]}

- "verses": up to 6 verses of the Qur’an, written surah:ayah (or surah:ayah-ayah for a short passage), that the person most likely means or that speak most directly to their words. Most likely first. Include only verses you are confident exist and say this. If their words are not about anything the Qur’an addresses, give an empty list.
- "words": up to 8 other single words or two-word phrases that an English translation of the Qur’an, a book on faith, or a personal journal might use for the same idea.
- "virtues": up to 3 numbers from this list that fit best, or an empty list: ${VIRT.map(v => v.n + " " + v.en).join("; ")}
- "chapters": up to 3 chapter numbers of the book Entrusted that fit best, or an empty list: ${Object.keys(CHAP).map(n => n + " " + CHAP[n].t).join("; ")}
Write no verse text and no explanation.`;
  const r = await S.sample.json(prompt, { modelTier: "quick", cache: false, maxTokens: 400 });
  await loadQuran(); const arr = x => Array.isArray(x) ? x : [];
  const verses = [];
  for (const x of arr(r && r.verses)) { const m = String(x).match(/^\s*(\d{1,3})\s*:\s*(\d{1,3})(?:\s*[-–]\s*(\d{1,3}))?\s*$/); if (!m || !QURAN || !QURAN.map) continue; const s = +m[1], a = +m[2], b = Math.min(+(m[3] || m[2]), a + 3); for (let i = a; i <= b; i++) { const v = QURAN.map.get(s + ":" + i); if (v && !verses.includes(v)) verses.push(v); } }
  const out = { verses: verses.slice(0, 8), words: arr(r && r.words).map(w => String(w).slice(0, 40)).filter(w => w.trim()).slice(0, 8),
    virtues: [...new Set(arr(r && r.virtues).map(Number))].filter(n => VIRT.some(v => v.n === n)).slice(0, 3), chapters: [...new Set(arr(r && r.chapters).map(Number))].filter(n => CHAP[n]).slice(0, 3) };
  S.sqCache[key] = out; return out;
}
function startSearch(q) {
  q = String(q || "").trim(); S.q = q; if (q.length < 2) { S.sq = null; render(); return; }
  const id = Date.now() + Math.random(), useAI = !!(S.sample && S.sample.json) && !/^\s*\d{1,3}\s*:\s*\d{1,3}\s*$/.test(q) && S.sf !== "centers"; /* a search for a place needs no AI */
  S.sq = { q, id, busy: true, res: null, ai: null, aiBusy: useAI };
  if (typeof trk === "function") trk("screen", "search", "Search", { plays: 1 });
  render(); const mine = () => S.sq && S.sq.id === id && route() === "search";
  if (typeof loadCenters === "function" && !CENTERS) loadCenters().then(() => { if (S.sq && S.sq.id === id && S.sq.res) { S.sq.res.centers = centersFind(q, 20); if (mine()) render(); } });
  searchLocal(q, []).then(res => { if (S.sq && S.sq.id === id && !S.sq.res) { S.sq.res = res; S.sq.busy = false; if (mine()) render(); } }).catch(() => { if (S.sq && S.sq.id === id) { S.sq.busy = false; if (mine()) render(); } });
  if (useAI) searchAI(q).then(async ai => { if (!S.sq || S.sq.id !== id) return; S.sq.ai = ai;
      if (ai.words.length) { try { const res = await searchLocal(q, ai.words); if (S.sq && S.sq.id === id) { S.sq.res = res; S.sq.busy = false; } } catch (e) {} }
      S.sq.aiBusy = false; if (mine()) render(); })
    .catch(() => { if (S.sq && S.sq.id === id) { S.sq.aiBusy = false; if (mine()) render(); } });
}
var SRCH_F = [["all", "All"], ["quran", "Qur’an"], ["book", "Book"], ["journal", "Journal and chats"], ["virtues", "Virtues and diseases"], ["glossary", "Appendix"], ["centers", "Religious centers"], ["lectures", "Talks"], ["prayers", "Prayers"], ["events", "Events and practices"], ["people", "Speakers and channels"], ["members", "Members"]];
/* Prayers in Search (Dec 23 2026, 9:40 pm: "I want to be able to search for a du'a or surah or dzikr based on the name or the keyword"): the same
   list the Prayers module searches (prayItems, views_prayers.js), by name, by its words, or by what it is for */
var searchPrayers = q => (typeof prFind === "function" ? prFind(prayItems().filter(it => (!it.off || prIsAdmin()) && (!it.l || it.pub || it.mine) && prListed(it, { ask: typeof srcAsked === "function" && srcAsked(it, q) })), q) : []);
var centerRes = c => `<a class="res" href="#center-${esc(c.id)}"><span class="k">${esc([c.kind || "Religious center", cFar(c)].filter(Boolean).join(" · "))}${S.profile.center && S.profile.center.id === c.id ? " · My " + esc(cWord()) : ""}</span><span class="t">${esc(c.name)}</span><span class="x">${esc([c.street, c.city, c.region, c.cc && c.cc !== "US" ? c.cc : ""].filter(Boolean).join(", "))}</span></a>`;
/* before anything is typed under "Religious centers": the ones near the place in the profile */
function centersStart() {
  if (!CENTERS) { loadCenters(); return `<p class="muted dots">Opening the directory</p>`; }
  const near = centersNear(8), l = S.profile.loc;
  return `<p class="muted">Search ${CENTERS.length.toLocaleString()} religious, community and charity centers by name or city. Open one to see its programs and events, ask a question about it, call, give, or make it your own.</p>
    ${near.length ? `<section><h2 class="kick" style="color:var(--muted)">Near ${esc((l && l.name) || "you")} · ${near.length}</h2>${near.map(centerRes).join("")}</section>` : `<p class="muted small"><a class="vref" href="#place">Add your location</a> to see the ones near you.</p>`}`;
}
function searchAsk(q, strong) {
  const p = `Help me find this: “${q}”. Which verses of the Qur’an, or which part of the book, speak to it?`;
  return `<article class="card fcol" style="gap:8px${strong ? ";border-color:var(--ol600)" : ""}"><p class="kick">${strong ? "Nothing close yet" : "Not what you were looking for?"}</p>
    <p>${strong ? "Search could not find a close match for those words. " : ""}Ask your Companion as a question. It can look for the meaning, quote the verse and tell you where it is.</p>
    <button class="btn${strong ? "" : " sec"}" data-act="s-ask" data-p="${esc(p)}">${svg("chat", 16)} Ask your Companion to find it</button></article>`;
}
function viewSearch() {
  const sq = S.sq, f = S.sf || "all";
  const head = `<form id="s-form" class="row" role="search" style="gap:8px;align-items:stretch"><label for="s-q" style="position:absolute;left:-9999px">Search</label>
    <input id="s-q" class="search sp" type="search" enterkeyhint="search" placeholder="Search by words or by meaning" value="${esc(S.q || "")}" autocomplete="off" style="min-width:0">
    <button class="btn" type="submit" style="width:auto;flex:none;padding:0 16px">${svg("search", 16)} Search</button></form>
  <div class="chips" role="group" aria-label="Where to search">${SRCH_F.map(([k, l]) => `<button class="chip" data-act="s-filter" data-f="${k}" aria-pressed="${f === k}"${f === k ? ' style="background:var(--ol800);color:#fff"' : ""}>${l}</button>`).join("")}</div>`;
  if (!sq && f === "centers") return `${head}${centersStart()}`;
  if (!sq) return `${head}${savedSection()}<p class="muted">Type a word, a phrase, or what you remember of a verse, then press Search. It looks through the whole Qur’an, the book <i>Entrusted</i>, the reading guide, the Forty Entrusted Virtues, the Forty Diseases of the Heart, the Seven Truths, the talks, the appendix, the directory of religious centers, and everything you’ve written and talked through. Your own writing is searched on your device.</p>
  <a class="card" href="#appendix" style="display:flex;align-items:center;gap:12px;text-decoration:none;color:inherit"><span class="sp"><span class="kick">Appendix</span><br><b style="color:var(--ink);font-size:17px">Glossary, Visuals, Frameworks, Sources</b><br><span class="muted small">${GLOSS.length} terms, ${apIn("visuals").length} visuals, ${apIn("frameworks").length} frameworks, and where the book’s teaching comes from</span></span>${svg("chev", 18)}</a>`;
  const res = sq.res, Q = res && res.Q, one = f !== "all", show = k => !one || f === k, prs = show("prayers") ? searchPrayers(sq.q) : [];
  if (res && res.lectures && typeof lecIsPrayer === "function") res.lectures = res.lectures.filter(x => !lecIsPrayer(x.l)); /* a prayer a member added is listed under Prayers */
  const verseRow = (v, why) => `<button class="res" data-act="goverse" data-r="${v[0]}:${v[1]}" style="text-align:left;width:100%;border:0;border-top:1px solid var(--line);background:none;font:inherit;cursor:pointer"><span class="k">Qur’an ${v[0]}:${v[1]} · ${esc((sName(v[0]) || [])[2] || "")}${why ? " · " + why : ""}</span><span class="t" style="font-weight:500">${Q ? smark(v[3], Q) : esc(v[3])}</span></button>`;
  const grp = (k, label, rows, total, cap) => { if (!show(k) || !rows.length) return ""; const lim = one ? 40 : cap; const more = !one && rows.length > lim;
    return `<section><h2 class="kick" style="color:var(--muted)">${label} · ${total || rows.length}</h2>${rows.slice(0, lim).join("")}${more ? `<button class="chip" style="margin-top:8px" data-act="s-filter" data-f="${k}">Show all ${Math.min(rows.length, 40)} in ${label}</button>` : ""}</section>`; };
  let out = "";
  /* best matches, from the meaning */
  const ai = f === "centers" ? null : sq.ai, aiV = ai && show("quran") ? ai.verses : [], aiVir = ai && (f === "all" || f === "virtues") ? ai.virtues : [], aiCh = ai && (f === "all" || f === "book") ? ai.chapters : [];
  if (sq.aiBusy && f !== "centers") out += `<section class="card fcol" style="gap:6px"><p class="kick">Best matches</p><p class="muted dots">Looking for the meaning of your words</p></section>`;
  else if (aiV.length || aiVir.length || aiCh.length) out += `<section class="card fcol" style="gap:4px"><p class="kick">Best matches</p>
      ${aiV.map(v => verseRow(v)).join("")}
      ${aiVir.length || aiCh.length ? `<div class="chips" style="margin-top:8px">${aiVir.map(n => { const v = VIRT.find(x => x.n === n); return `<a class="chip" href="#virtue-${n}">${svg("leaf", 13)} ${esc(v.en)}</a>`; }).join("")}${aiCh.map(n => `<a class="chip" href="#day-${CHAP[n].day}" data-act="listen-at" data-d="${CHAP[n].day}" data-t="${secs(CHAP[n].start)}">${svg("book", 13)} Ch. ${n} · ${esc(CHAP[n].t)}</a>`).join("")}</div>` : ""}
      <p class="muted small" style="margin-top:6px">Suggested by your Companion from the meaning of your words. The verses are shown from the app’s own Qur’an, so read each one to see whether it fits.</p></section>`;
  let direct = 0;
  if (!res) out += `<p class="muted dots">Searching</p>`;
  else {
    const dup = new Set(aiV.map(v => v[0] + ":" + v[1]));
    const qr = res.quran.filter(x => x.k !== "v" || !dup.has(x.v[0] + ":" + x.v[1]));
    direct = [res.quran, res.book, res.journal, res.virtues, res.glossary.concat(res.appx)].reduce((n, a, i) => n + (show(SRCH_F[i + 1][0]) ? a.filter(x => !x.rel).length : 0), 0) + (f === "centers" ? res.centers.length : 0) + (show("lectures") ? (res.lectures || []).filter(x => !x.rel).length : 0) + prs.length + (show("people") && typeof folFind === "function" ? folFind(sq.q).length : 0);
    out += grp("quran", "The Qur’an", qr.map(x => x.k === "s" ? `<a class="res" href="#surah-${x.sur[0]}"><span class="k">Surah ${x.sur[0]}</span><span class="t">${esc(x.sur[2])} · ${esc(x.sur[3])}</span></a>` : verseRow(x.v, x.rel ? "related words" : "")), res.quranAll > 40 ? res.quranAll : 0, 6)
      + grp("book", "The book", res.book.map(x => {
          if (x.k === "b") { const m = String(x.c.c).match(/Chapter (\d+)/), ch = m && CHAP[+m[1]]; const body = `<span class="k">${esc(x.c.c)}${x.rel ? " · related words" : ""}</span>${x.c.s ? `<span class="t">${esc(x.c.s)}</span>` : ""}<span class="x">${smark(x.c.t, Q, 34)}</span>`; return ch ? `<a class="res" href="#day-${ch.day}">${body}</a>` : `<div class="res">${body}</div>`; }
          if (x.k === "d") return `<a class="res" href="#day-${x.d.day}"><span class="k">Reading guide · Day ${x.d.day}</span><span class="t">${esc(x.d.title)}</span></a>`;
          if (x.k === "t") return `<a class="res" href="#truth-${x.t.number}"><span class="k">Truth ${x.t.number}</span><span class="t">${esc(x.t.title)}</span></a>`;
          return `<div class="res"><span class="k">${esc(x.h.ref)}</span><span class="t" style="font-weight:500">${smark(x.h.text, Q)}</span></div>`; }), 0, 5)
      + grp("journal", "Your journal and chats", res.journal.map(x => { const e = x.e; const body = [e.text].concat((e.thread || []).map(m => m.content)).join(" \n ");
          return swipeRow(e.id, `<a class="res" href="#entry-${e.id}"><span class="k">${esc(KIND[e.kind] || "Journal")} · ${esc(new Date(e.created).toLocaleDateString())}${x.rel ? " · related words" : ""}</span><span class="t">${esc(e.title || firstWords(e.text))}</span><span class="x">${smark(body, Q, 30)}</span></a>`); }), 0, 5)
      + grp("virtues", "Virtues and diseases of the heart", res.virtues.map(x => x.sh ? `<a class="res" href="#sound-heart"><span class="k">The heart both lists serve</span><span class="t">The Sound Heart · ${esc(DIS.sound.ar)}</span><span class="x">${esc(DIS.sound.def)}</span></a>` : x.d ? `<a class="res" href="#disease-${x.d.id}"><span class="k">Disease of the heart ${x.d.no}${x.rel ? " · related words" : ""}</span><span class="t">${esc(x.d.en)} · ${esc(x.d.ar)}</span><span class="x">${esc(x.d.care.meaning)}</span></a>` : `<a class="res" href="#virtue-${x.v.n}"><span class="k">Virtue ${x.v.n}${x.rel ? " · related words" : ""}</span><span class="t">${esc(x.v.en)} · ${esc(x.v.ar)}</span><span class="x">${esc(x.v.def)}</span></a>`), 0, 4)
      + grp("lectures", "Talks", (res.lectures || []).map(x => `<a class="res" href="#lecture-${esc(x.l.id)}"><span class="k">${esc(lecMod(x.l.mod)[1])}${x.l.mine ? " · added by you" : ""} · ${esc([x.l.vid ? "" : lecKind(x.l)[0], x.l.by.join(", "), lecLong(x.l)].filter(Boolean).join(" · "))}${x.rel ? " · related words" : ""}</span><span class="t">${esc(x.l.title)}</span><span class="x">${esc(x.l.when || x.l.sum || x.l.why || "")}</span></a>`), 0, 4)
      + grp("glossary", "Appendix", res.appx.map(x => apRow(x.p, AP_ONE[x.p.sec] + (x.rel ? " · related words" : ""))).concat(res.glossary.map((x, i) => glossItem(x.g, !!x.open && i < 2))), 0, 6)
      + (show("people") && typeof folSearchRows === "function" ? folSearchRows(sq.q, "s-people") : "")
      + (show("members") && typeof socSearchRows === "function" ? socSearchRows(sq.q, f === "members") : "")
      + ((show("people") || show("lectures")) && typeof figSearchRows === "function" ? figSearchRows(sq.q, "s-figs") : "")
      + ((show("virtues") || show("lectures")) && typeof heartSearchRows === "function" ? heartSearchRows(sq.q) : "")
      + (show("events") && typeof calSearchRows === "function" ? calSearchRows(sq.q, one) : "")
      + (prs.length && show("prayers") ? `<section id="s-prayers" class="fcol" style="gap:8px"><h2 class="kick" style="color:var(--muted)">Prayers · ${prs.length}</h2>${prs.slice(0, one ? 40 : 4).map(it => prSmallRow(it)).join("")}${!one && prs.length > 4 ? `<button class="chip" style="align-self:flex-start" data-act="s-filter" data-f="prayers">Show all ${Math.min(prs.length, 40)} in Prayers</button>` : ""}</section>` : "")
      + grp("centers", "Religious centers", res.centers.map(centerRes), 0, 4);
    if (f === "centers" && !res.centers.length) out += !CENTERS ? `<p class="muted dots">Opening the directory</p>` : `<p class="muted">No mosque, Islamic center or school in the directory matches “${esc(sq.q)}”. Try its city, or part of its name.</p>`;
  }
  const done = res && !sq.aiBusy, weak = done && !direct && !aiV.length && f !== "centers" && f !== "members";
  return `${head}${weak ? searchAsk(sq.q, true) : ""}${out}${done && !weak && f !== "centers" && f !== "members" ? searchAsk(sq.q, false) : ""}`;
}
document.addEventListener("click", ev => {
  const fb = ev.target.closest("[data-act=s-filter]"); if (fb) { ev.preventDefault(); const was = S.sf; S.sf = fb.dataset.f; if (S.sq && was === "centers" && S.sf !== "centers" && !S.sq.ai && !S.sq.aiBusy) startSearch(S.sq.q); else render(); window.scrollTo(0, 0); return; }
  const ab = ev.target.closest("[data-act=s-ask]"); if (ab) { ev.preventDefault(); S.draftPrompt = ""; S.draft = ab.dataset.p; S.wctx = null; location.hash = "#write"; }
});
document.addEventListener("submit", ev => { if (ev.target && ev.target.id === "s-form") { ev.preventDefault(); const i = document.getElementById("s-q"); if (i) { i.blur(); startSearch(i.value); } } });
