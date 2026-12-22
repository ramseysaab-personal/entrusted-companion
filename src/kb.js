/* ---------- knowledge base: situations, quotes, words of remembrance, truths, guided remembrance ---------- */
let KB = null, KB_TXT = "";
const kbReady = fetch("data/kb.json").then(r => r.json()).then(d => {
  KB = d;
  KB_TXT = "WORDS OF REMEMBRANCE (offer one when it fits; Arabic, then its meaning; label an original prayer as a suggested prayer):\n"
    + d.words.map(w => `${w.w}${w.ar ? " (" + w.ar + ")" : ""}: ${w.en}${w.ref ? " [" + w.ref + "]" : ""}. ${w.use}`).join("\n")
    + "\n\nTHE SEVEN TRUTHS, GROUNDED (truth | Qur'an | core virtue | intention):\n"
    + d.truths.map(t => `${t.n}. ${t.truth} | ${t.verse}${t.further ? ", " + t.further : ""} | #${t.virtue} ${t.vname} | ${t.intention}`).join("\n")
    + (d.recordings.length ? "\n\nGUIDED REMEMBRANCES IN THE APP (id: name, for when):\n" + d.recordings.map(r => `${r.id}: ${r.name}, for ${r.sit.toLowerCase()}`).join("\n") : "");
  if (typeof render === "function" && S.loaded) render();
}).catch(() => { KB = { situations: [], quotes: [], words: [], truths: [], recordings: [] }; });
const STOP = new Set("i me my myself we our you your he she they them it its a an the and or but if so to of in on at for with about as is am are was were be been being have has had do does did not no can could would should will just really very that this these those what when where why how who whom which there here than then too also from into out up down over again more most some any all feel feeling felt like know want think get got keep still even now today im ive dont cant".split(" "));
const SYN = { son: "child", daughter: "child", kid: "child", kids: "child", children: "child", baby: "child", teen: "child", teenager: "child", mad: "angry", furious: "angry", anger: "angry", rage: "angry",
  shout: "yell", scream: "yell", snap: "yell", yell: "yell", insomnia: "sleep", asleep: "sleep", awake: "sleep", tired: "exhaust", exhausted: "exhaust", burnout: "exhaust", job: "work", boss: "work", career: "work", office: "work", coworker: "colleague",
  wife: "spouse", husband: "spouse", marriage: "spouse", married: "spouse", mom: "parent", mother: "parent", dad: "parent", father: "parent", parents: "parent", anxious: "anxiety", worry: "anxiety", worried: "anxiety", panic: "anxiety", nervous: "anxiety",
  sad: "sadness", depressed: "sadness", depression: "sadness", lonely: "alone", loneliness: "alone", die: "death", died: "death", dying: "death", passed: "death", funeral: "death", grief: "grieve", grieving: "grieve", pray: "prayer", praying: "prayer", salah: "prayer", salat: "prayer",
  money: "money", broke: "money", debt: "money", rent: "money", bills: "money", jealous: "envy", jealousy: "envy", envious: "envy", proud: "pride", ashamed: "shame", embarrassed: "shame", guilt: "shame", guilty: "shame", fired: "lose job", laid: "lose job" };
const stem = w => { w = w.replace(/(?:ing|edly|ed|ies|es|ly|s)$/, m => (w.length - m.length >= 3 ? "" : m)); return w; };
const toks = s => fold(s).split(/[^a-z0-9]+/).filter(w => w.length > 2 && !STOP.has(w)).map(w => SYN[w] || SYN[stem(w)] || stem(w));
let IDF = null;
function idf() {
  if (IDF || !KB) return IDF; const df = new Map(); const N = KB.situations.length;
  for (const s of KB.situations) for (const t of new Set(toks(s.w + " " + s.area + " " + s.feel))) df.set(t, (df.get(t) || 0) + 1);
  IDF = t => Math.log(1 + N / (1 + (df.get(t) || 0))); return IDF;
}
function matchSituations(text, n = 3) {
  if (!KB || !text) return []; const W = idf();
  const q = new Set(toks(text)); if (!q.size) return [];
  return KB.situations.map(s => { const w = new Set(toks(s.w)), ctx = new Set(toks(s.area + " " + s.feel + " " + s.label)); let sc = 0;
    for (const t of w) if (q.has(t)) sc += 2 * W(t); for (const t of ctx) if (q.has(t) && !w.has(t)) sc += W(t);
    return [sc / Math.sqrt(w.size + 3), s]; }).filter(x => x[0] > 1.1).sort((a, b) => b[0] - a[0]).slice(0, n).map(x => x[1]);
}
function findQuotes(query, virtueN, n = 3) {
  if (!KB) return [];
  const q = new Set(toks(query || ""));
  return KB.quotes.map(x => { let sc = virtueN && x.v === +virtueN ? 3 : 0; for (const t of toks(x.q + " " + x.use + " " + x.by)) if (q.has(t)) sc += 1; return [sc, x]; })
    .filter(x => x[0] > 0).sort((a, b) => b[0] - a[0]).slice(0, n).map(x => x[1]);
}
const quoteById = id => KB && KB.quotes.find(q => q.id === id);
const recById = id => KB && KB.recordings.find(r => r.id === id);
const sitById = id => KB && KB.situations.find(s => s.id === id);
function sitBlock(text) {
  const ms = matchSituations(text, 3); if (!ms.length) return "";
  return "SITUATION MAP MATCHES (editorial guidance from the Entrusted team; adapt to their words, never paste. If a priority says safety, follow it first):\n" + ms.map(s =>
    `${s.id} "${s.w}" · priority: ${s.pri} · virtue #${s.v}${s.v2 ? " (also #" + s.v2 + ")" : ""} · practice: ${s.how} · remembrance: ${s.rem} · anchor: ${s.anchor} · 5R: ${s.r5}\n  sample reply: ${s.reply}\n  follow-up: ${s.next}${s.rec && recById(s.rec) ? "\n  guided remembrance: " + s.rec : ""}${s.ch ? "\n  in the book: " + s.ch : ""}`).join("\n");
}

/* ---------- the Bible (World English Bible, public domain) ---------- */
let BIBLE = null;
async function loadBible() {
  if (BIBLE) return BIBLE;
  try { const d = await (await fetch("data/bible.json")).json(); const m = new Map(); for (const v of d.verses) m.set(v[0] + ":" + v[1] + ":" + v[2], v[3]);
    const alias = new Map(); d.books.forEach((b, i) => alias.set(fold(b[0]).replace(/[^a-z0-9]/g, ""), i));
    const by = n => d.books.findIndex(b => b[0] === n);
    for (const [k, n] of [["psalm", "Psalms"], ["ps", "Psalms"], ["psa", "Psalms"], ["songofsongs", "Song of Solomon"], ["song", "Song of Solomon"], ["prov", "Proverbs"], ["pr", "Proverbs"], ["eccl", "Ecclesiastes"], ["qoheleth", "Ecclesiastes"],
      ["mt", "Matthew"], ["matt", "Matthew"], ["mk", "Mark"], ["lk", "Luke"], ["jn", "John"], ["jas", "James"], ["jude", "Jude"], ["phil", "Philippians"], ["phlm", "Philemon"], ["judg", "Judges"], ["josh", "Joshua"], ["job", "Job"], ["joel", "Joel"], ["jon", "Jonah"],
      ["gen", "Genesis"], ["ex", "Exodus"], ["exod", "Exodus"], ["lev", "Leviticus"], ["num", "Numbers"], ["deut", "Deuteronomy"], ["dt", "Deuteronomy"], ["isa", "Isaiah"], ["jer", "Jeremiah"], ["lam", "Lamentations"], ["ezek", "Ezekiel"], ["dan", "Daniel"],
      ["hos", "Hosea"], ["mic", "Micah"], ["hab", "Habakkuk"], ["zech", "Zechariah"], ["mal", "Malachi"], ["rom", "Romans"], ["gal", "Galatians"], ["eph", "Ephesians"], ["col", "Colossians"], ["heb", "Hebrews"], ["rev", "Revelation"], ["revelations", "Revelation"]]) { const i = by(n); if (i >= 0) alias.set(k, i); }
    BIBLE = { books: d.books, map: m, list: d.verses, alias };
  } catch (e) { BIBLE = { books: [], map: new Map(), list: [], alias: new Map() }; }
  return BIBLE;
}
async function getBible(ref) {
  const B = await loadBible();
  const m = String(ref || "").trim().match(/^((?:[123]\s*)?[A-Za-z][A-Za-z .]*?)\s*(\d{1,3})(?::(\d{1,3})(?:\s*[–-]\s*(\d{1,3}))?)?$/); if (!m) return null;
  const key = fold(m[1]).replace(/[^a-z0-9]/g, ""); let bi = B.alias.get(key);
  if (bi == null && key.length >= 3) { for (const [k, i] of B.alias) if (k.startsWith(key)) { bi = i; break; } }
  if (bi == null) return null;
  const ch = +m[2], a = m[3] ? +m[3] : 1, b = m[3] ? Math.min(+(m[4] || m[3]), a + 15) : 200;
  const out = []; for (let i = a; i <= b; i++) { const t = B.map.get(bi + ":" + ch + ":" + i); if (t) out.push([i, t]); else if (i > a) break; }
  if (!out.length) return null;
  if (!m[3]) out.splice(16);
  const book = bi === 18 && out.length < 2 && m[3] ? "Psalm" : B.books[bi][0];
  return { ref: `${book} ${ch}:${out[0][0]}${out.length > 1 ? "–" + out[out.length - 1][0] : ""}`, text: out.map(x => x[1]).join(" "), verses: out };
}
async function searchBible(query, n = 6) {
  const B = await loadBible(); const words = toks(query); if (!words.length) return [];
  const phrase = fold(query).trim(); const sc = []; for (const v of B.list) { const h = fold(v[3]); let s = 0; for (const w of words) if (h.includes(w)) s++; if (phrase.length > 6 && h.includes(phrase)) s += 3; if (s) sc.push([s, v]); }
  return sc.sort((x, y) => y[0] - x[0]).slice(0, n).map(([, v]) => ({ ref: `${B.books[v[0]][0]} ${v[1]}:${v[2]}`, text: v[3] }));
}

/* ---------- links the Companion can offer: [[virtue:5]] [[truth:3]] [[remember:R10]] [[page:trust]] [[page:sound-heart]] [[disease:D29]] ---------- */
const TAG_RE = /\[\[(virtue|truth|remember|page|disease|lecture):\s*([A-Za-z]?\d{1,3}|[a-z][a-z-]{2,30})\s*\]\]/g;
function splitTags(text) {
  const tags = []; const body = String(text || "").replace(TAG_RE, (m, k, v) => { tags.push([k, k === "page" ? v : v.toUpperCase()]); return ""; }).replace(/\[\[[^\]]*$/, "").trim();
  return { body, tags: tags.slice(0, 3) };
}
function tagChips(tags) {
  const out = tags.map(([k, v]) => {
    if (k === "virtue") { const x = VIRT.find(y => y.n === +v); return x ? `<a class="chip" href="#virtue-${x.n}">${svg("leaf", 13)} Virtue ${x.n} · ${esc(x.en)}</a><a class="chip out" href="#virtue-${x.n}" data-act="vdis">${svg("pulse", 13)} What stands against it</a>` : ""; }
    if (k === "lecture") { const l = typeof lecById === "function" ? lecById(v) : null; return l ? `<a class="chip" href="#lecture-${esc(l.id)}">${svg("lecture", 13)} Lecture · ${esc(l.title.length > 44 ? l.title.slice(0, 42) + "…" : l.title)}</a>` : ""; }
    if (k === "disease") { const d = typeof disById === "function" ? disById(v) : null; return d ? `<a class="chip" href="#disease-${d.id}">${svg("pulse", 13)} Lesson · ${esc(d.en)}</a>` : ""; }
    if (k === "page" && v === "sound-heart") return `<a class="chip" href="#sound-heart">${svg("heart", 13)} The Sound Heart</a>`;
    if (k === "page") { const p = typeof apGet === "function" ? apGet(v) : null; return p ? `<a class="chip" href="#ap-${esc(p.id)}">${svg(p.sec === "visuals" ? "image" : "scroll", 13)} ${esc(AP_ONE[p.sec])} · ${esc(p.title)}</a>` : ""; }
    if (k === "truth") { const t = TRUTHS.find(y => +y.number === +v); return t ? `<a class="chip" href="#truth-${t.number}">${svg("scroll", 13)} Truth ${t.number} · ${esc(t.title)}</a>` : ""; }
    const r = recById(v.startsWith("R") ? v : "R" + v.padStart(2, "0")); return r ? `<button class="chip" data-act="rec-open" data-id="${r.id}">${svg("play", 13)} ${esc(r.name)} · ${esc(r.time)}</button>` : "";
  }).filter(Boolean);
  return out.length ? `<div class="chips" style="margin-top:4px">${out.join("")}</div>` : "";
}
/* test hook: lets automated checks reach these helpers */
window.__ec = { kb: () => KB, matchSituations, getBible, searchBible, findQuotes, corpus: () => corpus() };

/* "What stands against it", beside a virtue chip in a reply: opens the virtue at its card of related diseases of the heart.
   The Companion never names a disease for a person; this lets the person look for themselves. */
document.addEventListener("click", ev => {
  if (!ev.target.closest("[data-act=vdis]")) return;
  let n = 0; const t = setInterval(() => { const c = document.getElementById("v-diseases"); if (c) { clearInterval(t); c.scrollIntoView({ block: "start", behavior: "smooth" }); } else if (++n > 30) clearInterval(t); }, 150);
});
