// Explore the Qur'an: the rules of the tafsir knowledge base, with no database and no network in this file.
// It reads the tabs of the two master sheets (as rows of text), checks every row, and decides what may be shown.
// Nothing here writes tafsir, completes it, translates it or reconciles it: text is carried from the sheet as it is.
import crypto from "node:crypto";

export const INTRO = "We may come from different traditions and inherit different understandings. Yet we turn toward the same God, read the same Qur’an, and share the responsibility of shaping our hearts and our character before Him. Here, we seek to understand our differences with humility and cultivate what brings us closer to God.";
export const DRAFT_LABEL = "Research draft — awaiting scholarly review";
export const AGREE_LINE = "No material difference was found between the works consulted on this point.";
// A stored finding and the heading its difference is shown under. Anything else is held.
export const FINDINGS = { AGREE: "", SAME_MEANING_DIFFERENT_EMPHASIS: "Different Emphases", COMPLEMENTARY: "Complementary Perspectives", MATERIAL_DIFFERENCE: "Where the Interpretations Differ" };
const SUPPRESSED = ["ONE_SOURCE_ONLY", "NOT_FOUND"];
const SCOPES = ["VERSE_ONLY", "VERSE_GROUP"];
export const ROLES = ["sunni", "shia", "rights"];

// Row 1 headers each tab must have. A missing one stops the whole import (fail closed on drift).
export const REQUIRED = {
  "Sources": ["Source ID", "Work", "Arabic title", "Scholar or team", "Dates", "Place", "Tradition", "School", "Method", "Original language", "Edition", "Translator", "Coverage", "History", "Scholarly context", "How to cite", "Status"],
  "Commentary": ["Verse", "Source ID", "Summary", "Heart teaching", "Remedy", "Key claim", "Scope", "Passage covered", "Occasion reported", "Locator", "Source URL", "Access date", "Confidence", "Verified", "Revision", "Notes"],
  "Surah Context": ["Surah no.", "Source ID", "Period", "Timing and order", "Reported occasion", "Central theme", "Heart relevance", "Locator", "Source URL", "Access date", "Confidence", "Verified", "Revision", "Notes"],
  "Shared Ground": ["Verse", "Sunni source", "Shia source", "Finding", "Shared ground", "Heart agreement", "Shared heart teaching", "Difference", "Difference type", "Sectarian issue", "App safe", "Confidence", "Verified", "Revision", "Notes"],
  "Framework Links": ["Verse", "Type", "Code", "Name from directory", "Strength", "Why this fits", "Source ID", "Entrusted reflection", "Verified", "Revision", "Notes"],
  "Framework": ["Type", "Code", "Name", "Status", "Claim", "Healing dhikr", "Prophetic pattern", "Virtue IDs", "Master link"],
  "Questions": ["Question ID", "Verse", "Type", "Question", "Why it matters", "Works consulted", "Review by", "Status", "Resolution", "Resolved by", "Date"],
  "Reviews": ["Verse", "Sunni source", "Shia source", "Release ID", "Role", "Decision", "Reviewer", "Date", "Notes", "Content digest"],
  "Virtue Directory": ["Virtue ID", "English name", "Arabic term", "Family"],
  "Surahs": ["Surah no.", "Name", "Arabic", "Verses"],
};
export const VIRTUE_REQUIRED = ["#", "Arabic", "English", "Family", "Definition", "Practice", "Question"];

const t = s => String(s == null ? "" : s).replace(/\u00a0/g, " ").replace(/[ \t]+/g, " ").trim();
const yes = s => /^yes$/i.test(t(s));
const fold = s => t(s).toLowerCase().replace(/[’‘ʿʾ']/g, "'").normalize("NFD").replace(/[\u0300-\u036f]/g, "");
const isUrl = s => { try { const u = new URL(t(s)); return u.protocol === "https:" || u.protocol === "http:"; } catch (e) { return false; } };
const found = s => { const x = t(s); return x && x !== "NOT_FOUND" ? x : ""; };       // NOT_FOUND is never a claim
export const verseOf = s => { const m = /^(\d{1,3}):(\d{1,3})$/.exec(t(s)); return m ? { s: +m[1], a: +m[2], key: `${+m[1]}:${+m[2]}` } : null; };
// "3:159–164", "80:1-10" or "3:159" → { s, from, to }
export function passageOf(s) {
  const m = /^(\d{1,3}):(\d{1,3})(?:\s*[–—-]\s*(\d{1,3}))?$/.exec(t(s)); if (!m) return null;
  const from = +m[2], to = m[3] ? +m[3] : from; return to < from ? null : { s: +m[1], from, to, text: m[3] ? `${+m[1]}:${from}–${to}` : `${+m[1]}:${from}` };
}

// A tab (rows of cells, row 1 the headers) → objects by header name, with the sheet's row number. Empty rows are skipped.
export function tabRows(rows) {
  if (!Array.isArray(rows) || !rows.length) return [];
  const h = rows[0].map(t), out = [];
  for (let i = 1; i < rows.length; i++) {
    const r = rows[i] || []; if (!r.some(c => t(c))) continue;
    const o = { _row: i + 1 }; h.forEach((k, j) => { if (k) o[k] = t(r[j]); }); out.push(o);
  }
  return out;
}
const hash = o => crypto.createHash("sha256").update(JSON.stringify(o)).digest("hex").slice(0, 16);

/* Read and check both masters.
   Returns { ok, fatal[], issues[], kb }. With ok false nothing may replace what is stored.
   An issue is { tab, row, verse, field, level, message }: level "hold" keeps that record private, "note" is for the editor. */
export function buildKb(tabs, virtueTab) {
  const fatal = [], issues = [], say = (tab, row, verse, field, level, message) => issues.push({ tab, row: row || 0, verse: verse || "", field: field || "", level, message });
  for (const [tab, need] of Object.entries(REQUIRED)) {
    if (!tabs || !Array.isArray(tabs[tab]) || !tabs[tab].length) { fatal.push(`The tab “${tab}” is missing or empty.`); continue; }
    const have = tabs[tab][0].map(t), miss = need.filter(k => !have.includes(k));
    if (miss.length) fatal.push(`The tab “${tab}” has lost the column${miss.length > 1 ? "s" : ""} ${miss.map(k => `“${k}”`).join(", ")}.`);
  }
  if (!Array.isArray(virtueTab) || !virtueTab.length) fatal.push("The Virtues tab of the virtue master is missing or empty.");
  else { const have = virtueTab[0].map(t), miss = VIRTUE_REQUIRED.filter(k => !have.includes(k)); if (miss.length) fatal.push(`The Virtues tab of the virtue master has lost ${miss.map(k => `“${k}”`).join(", ")}.`); }
  if (fatal.length) return { ok: false, fatal, issues, kb: null };

  const R = Object.fromEntries(Object.keys(REQUIRED).map(k => [k, tabRows(tabs[k])]));
  for (const k of ["Sources", "Commentary", "Shared Ground", "Framework", "Surahs"]) if (!R[k].length) fatal.push(`The tab “${k}” has no rows.`);
  const vrows = tabRows(virtueTab).filter(r => /^\d+$/.test(r["#"]));
  if (!vrows.length) fatal.push("The Virtues tab of the virtue master has no numbered rows.");
  if (fatal.length) return { ok: false, fatal, issues, kb: null };

  // the Qur'an's chapters and verse addresses
  const surahs = new Map();
  for (const r of R["Surahs"]) { const n = +r["Surah no."], c = +r["Verses"]; if (n >= 1 && n <= 114 && c > 0) surahs.set(n, { n, name: r["Name"], ar: r["Arabic"], verses: c }); else say("Surahs", r._row, "", "Surah no.", "hold", "This chapter row could not be read."); }
  const verseOk = v => v && surahs.has(v.s) && v.a >= 1 && v.a <= surahs.get(v.s).verses;
  const total = [...surahs.values()].reduce((a, s) => a + s.verses, 0);
  if (surahs.size !== 114 || total !== 6236) say("Surahs", 0, "", "Verses", "note", `The chapter index lists ${surahs.size} chapters and ${total} verses (114 and 6,236 expected).`);
  if (tabs["Verse Index"] && tabs["Verse Index"].length - 1 !== total) say("Verse Index", 0, "", "Verse", "note", `Verse Index has ${tabs["Verse Index"].length - 1} rows; the chapter index adds up to ${total}.`);

  // the virtue master is canonical: # is the virtue's ID
  const virtues = new Map();
  for (const r of vrows) {
    const id = +r["#"]; if (virtues.has(id)) { say("Virtues (master)", r._row, "", "#", "hold", `Virtue ${id} appears twice in the master.`); virtues.get(id).bad = true; continue; }
    virtues.set(id, { id, en: r["English"], ar: r["Arabic"], family: r["Family"], definition: r["Definition"], practice: r["Practice"], question: r["Question"] });
  }
  const dir = new Map();
  for (const r of R["Virtue Directory"]) {
    const id = +r["Virtue ID"], m = virtues.get(id); dir.set(id, r);
    if (!m) { say("Virtue Directory", r._row, "", "Virtue ID", "hold", `Virtue ${r["Virtue ID"]} is not in the virtue master.`); continue; }
    if (fold(m.en) !== fold(r["English name"])) { m.bad = true; say("Virtue Directory", r._row, "", "English name", "hold", `Virtue ${id} is “${r["English name"]}” here and “${m.en}” in the master.`); }
    else if (fold(m.ar) !== fold(r["Arabic term"])) say("Virtue Directory", r._row, "", "Arabic term", "note", `Virtue ${id}: the Arabic term is “${r["Arabic term"]}” here and “${m.ar}” in the master.`);
  }
  for (const [id, m] of virtues) if (!dir.has(id)) { m.bad = true; say("Virtue Directory", 0, "", "Virtue ID", "hold", `Virtue ${id} (${m.en}) is in the master and missing from the directory.`); }

  // sources: one exact work and edition each
  const sources = new Map();
  for (const r of R["Sources"]) {
    const id = r["Source ID"]; if (!id) continue;
    if (sources.has(id)) { say("Sources", r._row, "", "Source ID", "hold", `${id} is listed twice.`); sources.get(id).hold.push("listed twice"); continue; }
    const s = { id, row: r._row, work: r["Work"], arabic: r["Arabic title"], scholar: r["Scholar or team"], dates: r["Dates"], place: r["Place"], tradition: r["Tradition"], school: r["School"], method: r["Method"],
      language: r["Original language"], edition: r["Edition"], translator: r["Translator"], coverage: r["Coverage"], history: r["History"], context: r["Scholarly context"], cite: r["How to cite"], status: r["Status"], hold: [] };
    if (!/^(Sunni|Shia)$/.test(s.tradition)) { s.hold.push("tradition not recognized"); say("Sources", r._row, "", "Tradition", "hold", `${id}: the tradition “${s.tradition}” is not Sunni or Shia.`); }
    if (s.status !== "Approved") s.hold.push("source not approved");
    s.hash = hash(r); sources.set(id, s);
  }

  // questions, and how far each one reaches
  const questions = [];
  for (const r of R["Questions"]) {
    const v = verseOf(r["Verse"]), open = !/^resolved$/i.test(r["Status"]);
    const chapter = /\b(surah|sūrah|chapter|makk|madin|meccan|medinan|chronolog|dating|period)\b/i.test(r["Question"] + " " + r["Why it matters"]);
    let scope = "verse"; if (!r["Verse"]) scope = "global"; else if (!v || !verseOk(v)) { scope = "global"; say("Questions", r._row, r["Verse"], "Verse", "hold", `${r["Question ID"]}: the verse “${r["Verse"]}” could not be read, so the question is treated as affecting everything.`); } else if (chapter) scope = "chapter";
    questions.push({ id: r["Question ID"], row: r._row, verse: v && verseOk(v) ? v.key : "", surah: v && verseOk(v) ? v.s : 0, scope, open, type: r["Type"], question: r["Question"], why: r["Why it matters"], works: r["Works consulted"], by: r["Review by"], status: r["Status"], resolution: r["Resolution"], hash: hash(r) });
  }

  // commentary: one row for a verse and a source
  const commentary = new Map();
  for (const r of R["Commentary"]) {
    const v = verseOf(r["Verse"]), src = sources.get(r["Source ID"]), hold = [], bad = (field, msg) => { hold.push(msg); say("Commentary", r._row, r["Verse"], field, "hold", msg); };
    if (!v || !verseOk(v)) { say("Commentary", r._row, r["Verse"], "Verse", "hold", `“${r["Verse"]}” is not a verse address (write it as text, like 3:159).`); continue; }
    const key = `${v.key}|${r["Source ID"]}`;
    if (commentary.has(key)) { commentary.get(key).hold.push("duplicate row"); say("Commentary", r._row, v.key, "Source ID", "hold", `A second row for ${v.key} and ${r["Source ID"]}. Both are held.`); continue; }
    if (!src) bad("Source ID", `${r["Source ID"]} is not in Sources.`);
    const words = r["Summary"] ? r["Summary"].split(/\s+/).length : 0;
    if (words < 40 || words > 70) bad("Summary", `The summary has ${words} words (40 to 70 required).`);
    if (!SCOPES.includes(r["Scope"])) bad("Scope", `The scope “${r["Scope"]}” is not VERSE_ONLY or VERSE_GROUP.`);
    const p = passageOf(r["Passage covered"]);
    if (!p) bad("Passage covered", `“${r["Passage covered"]}” could not be read as a passage.`);
    else if (p.s !== v.s || v.a < p.from || v.a > p.to) bad("Passage covered", `${v.key} is outside the passage ${p.text}.`);
    else if (!verseOk({ s: p.s, a: p.to })) bad("Passage covered", `The passage ${p.text} runs past the end of the chapter.`);
    else if (r["Scope"] === "VERSE_ONLY" && p.to !== p.from) bad("Scope", `Marked VERSE_ONLY but the passage is ${p.text}.`);
    if (!r["Locator"]) bad("Locator", "No locator.");
    if (!isUrl(r["Source URL"])) bad("Source URL", "The source link is missing or is not a web address.");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(r["Access date"])) bad("Access date", "No access date (YYYY-MM-DD).");
    if (!/^[1-9]\d*$/.test(r["Revision"])) bad("Revision", "The revision is not a whole number.");
    if (!/^(HIGH|MEDIUM|LOW)$/.test(r["Confidence"])) bad("Confidence", `The confidence “${r["Confidence"]}” is not HIGH, MEDIUM or LOW.`);
    // SHIA_B stands in for Al-Mizan only where its absence in English is documented and reviewed. A failed lookup never counts.
    if (r["Source ID"] === "SHIA_B" && !questions.some(x => !x.open && x.type === "MISSING_VOLUME" && x.verse === v.key && x.resolution)) bad("Source ID", "SHIA_B needs a resolved MISSING_VOLUME question for this verse that documents the absence of English Al-Mizan coverage.");
    commentary.set(key, { verse: v.key, surah: v.s, ayah: v.a, source: r["Source ID"], row: r._row, summary: r["Summary"], heart: r["Heart teaching"], remedy: r["Remedy"], claim: r["Key claim"], scope: r["Scope"], passage: p ? p.text : r["Passage covered"], from: p ? p.from : v.a, to: p ? p.to : v.a,
      occasion: found(r["Occasion reported"]), locator: r["Locator"], url: isUrl(r["Source URL"]) ? r["Source URL"] : "", accessed: r["Access date"], confidence: r["Confidence"], verified: yes(r["Verified"]), revision: +r["Revision"] || 0, notes: r["Notes"], hold, hash: hash(r) });
  }

  // what each work says of the chapter as a whole
  const context = new Map();
  for (const r of R["Surah Context"]) {
    const n = +r["Surah no."], key = `${n}|${r["Source ID"]}`, hold = [];
    if (!surahs.has(n)) { say("Surah Context", r._row, "", "Surah no.", "hold", `“${r["Surah no."]}” is not a chapter number.`); continue; }
    if (context.has(key)) { context.get(key).hold.push("duplicate row"); say("Surah Context", r._row, "", "Source ID", "hold", `A second row for chapter ${n} and ${r["Source ID"]}.`); continue; }
    if (!sources.has(r["Source ID"])) { hold.push("unknown source"); say("Surah Context", r._row, "", "Source ID", "hold", `${r["Source ID"]} is not in Sources.`); }
    if (r["Source URL"] && !isUrl(r["Source URL"])) { hold.push("bad link"); say("Surah Context", r._row, "", "Source URL", "hold", "The source link is not a web address."); }
    context.set(key, { surah: n, source: r["Source ID"], row: r._row, period: found(r["Period"]), timing: found(r["Timing and order"]), occasion: found(r["Reported occasion"]), theme: found(r["Central theme"]), heart: found(r["Heart relevance"]),
      locator: found(r["Locator"]), url: isUrl(r["Source URL"]) ? r["Source URL"] : "", accessed: r["Access date"], confidence: r["Confidence"], verified: yes(r["Verified"]), revision: +r["Revision"] || 0, hold, hash: hash(r) });
  }

  // comparisons: a verse, one Sunni work and one Shia work
  const comparisons = new Map();
  for (const r of R["Shared Ground"]) {
    const v = verseOf(r["Verse"]), hold = [], bad = (field, msg) => { hold.push(msg); say("Shared Ground", r._row, r["Verse"], field, "hold", msg); };
    if (!v || !verseOk(v)) { say("Shared Ground", r._row, r["Verse"], "Verse", "hold", `“${r["Verse"]}” is not a verse address.`); continue; }
    const su = r["Sunni source"], sh = r["Shia source"], key = `${v.key}|${su}|${sh}`;
    if (comparisons.has(key)) { comparisons.get(key).hold.push("duplicate row"); say("Shared Ground", r._row, v.key, "Verse", "hold", `A second comparison for ${v.key}, ${su} and ${sh}. Both are held.`); continue; }
    const A = commentary.get(`${v.key}|${su}`), B = commentary.get(`${v.key}|${sh}`);
    if (!sources.get(su) || sources.get(su).tradition !== "Sunni") bad("Sunni source", `${su} is not a Sunni work in Sources.`);
    if (!sources.get(sh) || sources.get(sh).tradition !== "Shia") bad("Shia source", `${sh} is not a Shia work in Sources.`);
    if (!A) bad("Sunni source", `There is no Commentary row for ${v.key} and ${su}.`);
    if (!B) bad("Shia source", `There is no Commentary row for ${v.key} and ${sh}.`);
    const finding = r["Finding"];
    if (SUPPRESSED.includes(finding)) hold.push(`finding ${finding}: no comparison is shown`);
    else if (!(finding in FINDINGS)) bad("Finding", `The finding “${finding}” is not recognized.`);
    else if (!r["Shared ground"]) bad("Shared ground", "The shared point is empty.");
    const heart = /^yes$/i.test(r["Heart agreement"]) ? "Yes" : /^no$/i.test(r["Heart agreement"]) ? "No" : /^(unknown)?$/i.test(r["Heart agreement"]) ? "Unknown" : null;
    if (heart === null) bad("Heart agreement", `“${r["Heart agreement"]}” is not Yes, No or Unknown.`);
    if (heart === "Yes" && !r["Shared heart teaching"]) bad("Shared heart teaching", "Heart agreement is Yes but the shared heart teaching is empty.");
    if (heart === "Yes" && A && B && (!A.heart || !B.heart)) bad("Heart agreement", "Heart agreement is Yes, but one of the two works has no heart teaching recorded: evidence is needed from both.");
    if (finding !== "AGREE" && finding in FINDINGS && !r["Difference"]) bad("Difference", "The finding names a difference but the Difference cell is empty.");
    if (!/^(HIGH|MEDIUM|LOW)$/.test(r["Confidence"])) bad("Confidence", `The confidence “${r["Confidence"]}” is not HIGH, MEDIUM or LOW.`);
    comparisons.set(key, { verse: v.key, surah: v.s, ayah: v.a, sunni: su, shia: sh, row: r._row, finding, shared: r["Shared ground"], heart: heart || "Unknown", heartTeaching: r["Shared heart teaching"], difference: r["Difference"], differenceType: r["Difference type"],
      sectarian: yes(r["Sectarian issue"]), appSafe: yes(r["App safe"]), confidence: r["Confidence"], verified: yes(r["Verified"]), revision: +r["Revision"] || 0, notes: r["Notes"], hold, hash: hash(r) });
  }

  // the controlled words of the framework
  const framework = new Map();
  for (const r of R["Framework"]) framework.set(`${r["Type"]}|${r["Code"]}`, { type: r["Type"], code: r["Code"], name: r["Name"], status: r["Status"], claim: r["Claim"], dhikr: r["Healing dhikr"], pattern: r["Prophetic pattern"], hash: hash(r) });

  // framework evidence: a verse, a code and the work that supports it
  const links = [], seen = new Set();
  for (const r of R["Framework Links"]) {
    const v = verseOf(r["Verse"]), hold = [], bad = (field, msg) => { hold.push(msg); say("Framework Links", r._row, r["Verse"], field, "hold", msg); };
    if (!v || !verseOk(v)) { say("Framework Links", r._row, r["Verse"], "Verse", "hold", `“${r["Verse"]}” is not a verse address.`); continue; }
    const type = r["Type"], code = r["Code"], k = `${v.key}|${type}|${code}|${r["Source ID"]}`;
    if (seen.has(k)) { say("Framework Links", r._row, v.key, "Code", "hold", `A second row for ${v.key}, ${type} ${code} and ${r["Source ID"]}.`); continue; } seen.add(k);
    if (!commentary.has(`${v.key}|${r["Source ID"]}`)) bad("Source ID", `There is no Commentary row for ${v.key} and ${r["Source ID"]} to rest this link on.`);
    let name = "", status = "", virtue = 0;
    if (type === "VIRTUE") {
      const m = /^\d+$/.test(code) ? virtues.get(+code) : null;
      if (!m) bad("Code", `Virtue “${code}” is not a virtue number in the master.`);
      else { virtue = m.id; name = m.en; status = "MASTER"; if (m.bad) bad("Code", `Virtue ${m.id} has a naming or numbering conflict between the master and the directory.`); else if (r["Name from directory"] && fold(r["Name from directory"]) !== fold(m.en)) bad("Name from directory", `Virtue ${m.id} is “${m.en}” in the master and “${r["Name from directory"]}” on this row.`); }
    } else {
      const f = framework.get(`${type}|${code}`);
      if (!f) bad("Code", `${type} ${code} is not in the Framework tab.`);
      else { name = f.name; status = f.status; if (f.status !== "MASTER") hold.push(f.status === "SPEC" ? "framework wording awaiting editorial clearance (SPEC)" : `framework status ${f.status || "blank"}`); if (r["Name from directory"] && fold(r["Name from directory"]) !== fold(f.name)) bad("Name from directory", `${type} ${code} is “${f.name}” in Framework and “${r["Name from directory"]}” on this row.`); }
    }
    if (!/^(PRIMARY|SUPPORTING|ADJACENT)$/.test(r["Strength"])) bad("Strength", `The strength “${r["Strength"]}” is not recognized.`);
    if (!r["Why this fits"]) bad("Why this fits", "No written basis.");
    links.push({ verse: v.key, surah: v.s, ayah: v.a, type, code, virtue, name, status, strength: r["Strength"], why: r["Why this fits"], source: r["Source ID"], reflection: r["Entrusted reflection"], verified: yes(r["Verified"]), revision: +r["Revision"] || 0, row: r._row, hold, hash: hash(r) });
  }
  // the same verse and code must not carry two different applications
  const byCode = new Map(); for (const l of links) { const k = `${l.verse}|${l.type}|${l.code}`; (byCode.get(k) || byCode.set(k, []).get(k)).push(l); }
  for (const [k, g] of byCode) if (new Set(g.map(l => l.reflection).filter(Boolean)).size > 1) { g.forEach(l => l.hold.push("conflicting applications: sent for review")); say("Framework Links", g[0].row, g[0].verse, "Entrusted reflection", "hold", `${k.replace(/\|/g, " ")}: the supporting rows carry different reflections.`); }

  const reviews = R["Reviews"].map(r => ({ verse: (verseOf(r["Verse"]) || {}).key || r["Verse"], sunni: r["Sunni source"], shia: r["Shia source"], release: r["Release ID"], role: r["Role"], decision: r["Decision"], reviewer: r["Reviewer"], date: r["Date"], digest: r["Content digest"].toLowerCase(), row: r._row }));
  const batches = tabs["Batch Review"] ? tabRows(tabs["Batch Review"]).map(r => { const m = /^(\d+:\d+)\s*[–—-]\s*(\d+:\d+)$/.exec(r["Compare verses"] || ""); return m ? { batch: r["Batch"], from: verseOf(m[1]), to: verseOf(m[2]) } : null; }).filter(Boolean) : [];

  const kb = { sources, commentary, context, comparisons, framework, links, byCode, questions, reviews, virtues, surahs, batches };
  kb.counts = { sources: sources.size, verses: new Set([...commentary.values()].map(c => c.verse)).size, commentary: commentary.size, comparisons: comparisons.size, links: links.length, context: context.size, chapters: surahs.size, addresses: total, virtues: virtues.size, questions: questions.length, openQuestions: questions.filter(x => x.open).length, reviews: reviews.length,
    held: [...commentary.values(), ...comparisons.values(), ...links].filter(x => x.hold.length).length };
  return { ok: true, fatal, issues, kb };
}

const order = v => { const [s, a] = v.split(":"); return +s * 1000 + +a; };
export const pairsFor = (kb, verse) => [...kb.comparisons.values()].filter(c => c.verse === verse).map(c => ({ sunni: c.sunni, shia: c.shia }));
const srcView = s => s && { id: s.id, work: s.work, arabic: s.arabic, scholar: s.scholar, dates: s.dates, place: s.place, tradition: s.tradition, school: s.school, method: s.method, language: s.language, edition: s.edition, translator: s.translator, history: s.history, context: s.context, cite: s.cite };

/* The exact content a reader would be shown for one verse and one pair of works: only the allowlisted fields.
   The same object is what a reviewer previews and what the digest is taken from. Held material is left out. */
export function buildPayload(kb, verse, sunni, shia) {
  const cmp = kb.comparisons.get(`${verse}|${sunni}|${shia}`); if (!cmp) return null;
  const A = kb.commentary.get(`${verse}|${sunni}`), B = kb.commentary.get(`${verse}|${shia}`); if (!A || !B) return null;
  const reading = c => ({ source: c.source, summary: c.summary, keyClaim: c.claim, heart: c.heart, scope: c.scope, passage: c.passage, grouped: c.to > c.from, occasion: c.occasion, locator: c.locator, url: c.url, accessed: c.accessed, revision: c.revision });
  const ctx = [sunni, shia].map(id => kb.context.get(`${cmp.surah}|${id}`)).filter(c => c && !c.hold.length && (c.period || c.timing || c.occasion || c.theme))
    .map(c => ({ source: c.source, period: c.period, timing: c.timing, occasion: c.occasion, theme: c.theme, locator: c.locator, url: c.url, revision: c.revision }));
  const shows = cmp.finding in FINDINGS && !cmp.hold.length;
  const shared = shows ? { finding: cmp.finding, shared: cmp.shared, heading: FINDINGS[cmp.finding], agreeLine: cmp.finding === "AGREE" ? AGREE_LINE : "", difference: cmp.finding === "AGREE" ? "" : cmp.difference, differenceType: cmp.finding === "AGREE" ? "" : cmp.differenceType,
    heartAgreement: cmp.heart, heartTeaching: cmp.heart === "Yes" ? cmp.heartTeaching : "", revision: cmp.revision } : null;
  // one connection for a verse and a code, with every supporting work kept
  const groups = [];
  for (const [k, g] of kb.byCode) {
    if (!k.startsWith(verse + "|")) continue;
    const mine = g.filter(l => l.source === sunni || l.source === shia); if (!mine.length || mine.some(l => l.hold.length)) continue;
    const l0 = mine[0], rank = { PRIMARY: 0, SUPPORTING: 1, ADJACENT: 2 }, f = kb.framework.get(`${l0.type}|${l0.code}`), v = l0.virtue ? kb.virtues.get(l0.virtue) : null;
    groups.push({ type: l0.type, code: l0.code, name: l0.name, strength: mine.map(l => l.strength).sort((a, b) => rank[a] - rank[b])[0], why: [...new Set(mine.map(l => l.why))].map(w => ({ text: w, sources: mine.filter(l => l.why === w).map(l => l.source) })),
      reflection: l0.reflection, revision: Math.max(...mine.map(l => l.revision)),
      ...(v ? { virtue: { id: v.id, en: v.en, ar: v.ar, family: v.family, definition: v.definition, practice: v.practice, question: v.question } } : {}),
      ...(f ? { claim: f.claim || "", dhikr: f.dhikr || "" } : {}) });
  }
  const typeRank = { TRUTH: 0, CHAMBER: 1, CENTER: 1, LANGUAGE: 2, VIRTUE: 3 }, sRank = { PRIMARY: 0, SUPPORTING: 1, ADJACENT: 2 };
  groups.sort((a, b) => (typeRank[a.type] ?? 9) - (typeRank[b.type] ?? 9) || sRank[a.strength] - sRank[b.strength] || String(a.code).localeCompare(String(b.code), "en", { numeric: true }));
  const sv = kb.surahs.get(cmp.surah);
  return { v: 1, verse, surah: { n: cmp.surah, name: sv ? sv.name : "" }, intro: INTRO, pair: { sunni, shia }, sources: { [sunni]: srcView(kb.sources.get(sunni)), [shia]: srcView(kb.sources.get(shia)) },
    readings: [reading(A), reading(B)], context: ctx, shared, framework: groups, flags: { sectarian: cmp.sectarian, differenceType: cmp.differenceType } };
}
// A predictable form: keys in order, text in NFC, no spare space. The digest is taken from this.
export function canonical(x) {
  if (x === null || x === undefined) return "null";
  if (typeof x === "string") return JSON.stringify(x.normalize("NFC"));
  if (typeof x !== "object") return JSON.stringify(x);
  if (Array.isArray(x)) return "[" + x.map(canonical).join(",") + "]";
  return "{" + Object.keys(x).sort().map(k => JSON.stringify(k) + ":" + canonical(x[k])).join(",") + "}";
}
export const digestOf = payload => crypto.createHash("sha256").update(canonical(payload), "utf8").digest("hex");
export const releaseIdOf = (verse, sunni, shia, digest) => `EL-${verse.replace(":", ".")}-${sunni}-${shia}-${digest.slice(0, 10)}`;
const roleOf = s => /sunni/i.test(s) ? "sunni" : /shia|shi[ʿ’']a/i.test(s) ? "shia" : /right|licen/i.test(s) ? "rights" : "";

/* Every reason this verse and pair may not be shown to members. An empty list is the only way to be public.
   approvals: the app's own signed-in decisions [{ release, digest, role, decision, user, at }], newest last.
   reviewers: who may decide, { user → role }.  There is no switch that skips any of this. */
export function blockersFor(kb, verse, sunni, shia, { approvals = [], reviewers = new Map(), revoked = new Set() } = {}) {
  const out = [], add = (code, message) => out.push({ code, message });
  const cmp = kb.comparisons.get(`${verse}|${sunni}|${shia}`), A = kb.commentary.get(`${verse}|${sunni}`), B = kb.commentary.get(`${verse}|${shia}`);
  if (!cmp) { add("no_comparison", "There is no stored comparison for this verse and this pair of works."); return out; }
  for (const id of [sunni, shia]) { const s = kb.sources.get(id); if (!s) add("source", `${id} is not in Sources.`); else s.hold.forEach(h => add("source", `${id}: ${h}.`)); }
  for (const c of [A, B]) {
    if (!c) { add("commentary", "One of the two readings is missing."); continue; }
    c.hold.forEach(h => add("commentary", `${c.source}: ${h}`));
    if (!c.verified) add("verified", `${c.source}: the reading is not marked Verified.`);
    if (c.confidence === "LOW") add("confidence", `${c.source}: the reading’s confidence is LOW.`);
  }
  cmp.hold.forEach(h => add("comparison", `Comparison: ${h}`));
  if (!cmp.verified) add("verified", "The comparison is not marked Verified.");
  if (!cmp.appSafe) add("app_safe", "The comparison is not marked App safe.");
  if (cmp.confidence === "LOW") add("confidence", "The comparison’s confidence is LOW.");
  if (cmp.differenceType === "LEGAL") add("legal", "The difference is a legal one. The app gives no rulings, so this comparison stays private.");
  const p = buildPayload(kb, verse, sunni, shia);
  if (!p) { add("payload", "The proposed content could not be assembled."); return out; }
  if (!p.shared) add("comparison", "There is no comparison that can be shown.");
  for (const g of p.framework) for (const l of kb.byCode.get(`${verse}|${g.type}|${g.code}`) || []) if ((l.source === sunni || l.source === shia) && !l.verified) { add("verified", `The link to ${g.type === "VIRTUE" ? "virtue " + g.code : g.code} is not marked Verified.`); break; }
  for (const c of p.context) { const row = kb.context.get(`${cmp.surah}|${c.source}`); if (row && !row.verified) add("verified", `${c.source}: the chapter context is not marked Verified.`); if (row && row.confidence === "LOW") add("confidence", `${c.source}: the chapter context’s confidence is LOW.`); }
  for (const q of kb.questions) if (q.open && (q.scope === "global" || (q.scope === "chapter" && q.surah === cmp.surah) || (q.scope === "verse" && q.verse === verse)))
    add("question", `${q.id} is open${q.scope === "global" ? " and affects every verse" : q.scope === "chapter" ? ` and affects all of chapter ${q.surah}` : ""}: ${q.question}`);
  // three signed-in decisions on this exact content, by three different authorized people
  const digest = digestOf(p), release = releaseIdOf(verse, sunni, shia, digest), latest = new Map();
  for (const a of approvals) if (a.release === release && a.digest === digest) latest.set(a.user, a);      // each person's latest word
  if (revoked.has(release)) add("revoked", "This release was withdrawn. It needs fresh review before it can return.");
  const mine = [...latest.values()], good = new Map();
  for (const a of mine) {
    if (reviewers.get(a.user) !== a.role) { add("reviewer", `A decision as ${a.role} reviewer was made by someone who no longer holds that role.`); continue; }
    if (a.decision !== "Approved") { add("decision", `The ${a.role} reviewer’s decision is “${a.decision}”.`); continue; }
    if (!good.has(a.role)) good.set(a.role, a);
  }
  for (const r of ROLES) if (!good.has(r)) add("approval", `No approval from an authorized ${r === "rights" ? "rights and licensing" : r === "sunni" ? "Sunni" : "Shia"} reviewer on this exact content.`);
  if (new Set([...good.values()].map(a => a.user)).size < good.size) add("approval", "The approvals must come from three different people.");
  // and the same three recorded in the Reviews tab, with nothing there that contradicts them
  const rows = kb.reviews.filter(r => r.verse === verse && r.sunni === sunni && r.shia === shia && r.release === release);
  for (const r of ROLES) if (!rows.some(x => roleOf(x.role) === r && /^approved$/i.test(x.decision) && x.digest === digest && x.reviewer && /^\d{4}-\d{2}-\d{2}$/.test(x.date))) add("sheet_review", `The Reviews tab has no dated Approved row for the ${r} role with this release ID and digest.`);
  if (rows.some(x => !/^approved$/i.test(x.decision) || x.digest !== digest)) add("sheet_review", "The Reviews tab holds a row for this release that is not Approved or carries another digest.");
  const names = rows.filter(x => /^approved$/i.test(x.decision)).map(x => fold(x.reviewer)); if (names.length && new Set(names).size < names.length) add("sheet_review", "The Reviews tab names the same reviewer more than once.");
  return out;
}
export function releaseOf(kb, verse, sunni, shia) { const p = buildPayload(kb, verse, sunni, shia); if (!p) return null; const digest = digestOf(p); return { payload: p, digest, release: releaseIdOf(verse, sunni, shia, digest) }; }

// The verses of a chapter that have a stored comparison, in order.
export const versesOfSurah = (kb, n) => [...new Set([...kb.comparisons.values()].filter(c => c.surah === n).map(c => c.verse))].sort((a, b) => order(a) - order(b));
// Verses linked to a virtue, for the virtue page (the reverse of the verse's own links).
export function versesOfVirtue(kb, id) {
  const out = new Map();
  for (const l of kb.links) if (l.virtue === +id && !l.hold.length) { const o = out.get(l.verse) || out.set(l.verse, { verse: l.verse, why: l.why, strength: l.strength, sources: [] }).get(l.verse); if (!o.sources.includes(l.source)) o.sources.push(l.source); }
  return [...out.values()].sort((a, b) => order(a.verse) - order(b.verse));
}
// Which batch of the editor's review a verse belongs to.
export const batchOf = (kb, verse) => { const o = order(verse), b = kb.batches.find(x => x.from && x.to && o >= order(x.from.key) && o <= order(x.to.key)); return b ? b.batch : ""; };
