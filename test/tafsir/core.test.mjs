// The rules of Explore the Qur'an. Run from the repository:  node --test test/tafsir/
// Part 1 reads the real master as it was exported (it must stay private: nothing in it is approved).
// Part 2 uses made-up records to walk a release through review and try to break it.
import test from "node:test";
import assert from "node:assert/strict";
import * as C from "../../tafsir/core.js";
import { REAL, VIRTUES, fixture, approve, PEOPLE, com, cmp, link, question, src } from "./fixture.mjs";

const real = C.buildKb(REAL, VIRTUES), K = real.kb;
const build = tabs => C.buildKb(tabs, VIRTUES);
const gate = (tabs, a, extra = {}) => ({ approvals: a.approvals, reviewers: PEOPLE, ...extra });
const codes = (kb, opt, v = "2:255", su = "X_SUNNI", sh = "X_SHIA") => C.blockersFor(kb, v, su, sh, opt).map(b => b.code);
const run = t => { const a = approve(t); return codes(build(t).kb, gate(t, a)); };   // approve first: it writes the Reviews rows into the tabs
function cleared() { const t = fixture(), a = approve(t); return { t, a, kb: build(t).kb }; }

/* ---------- the real master ---------- */
test("the real master imports with the counts of the December 19 expansion", () => {
  assert.equal(real.ok, true);
  assert.deepEqual({ v: K.counts.verses, c: K.counts.commentary, s: K.counts.comparisons, l: K.counts.links, x: K.counts.context, ch: K.counts.chapters, a: K.counts.addresses, vi: K.counts.virtues, q: K.counts.openQuestions },
    { v: 517, c: 1034, s: 517, l: 1980, x: 228, ch: 114, a: 6236, vi: 40, q: 146 });
});
test("3:159 is a research lead with virtues 7, 28 and 31 and Truth T05, and none of it is public", () => {
  const p = C.pairsFor(K, "3:159")[0], pl = C.buildPayload(K, "3:159", p.sunni, p.shia);
  assert.deepEqual(pl.framework.map(g => `${g.type}:${g.code}`).sort(), ["TRUTH:T05", "VIRTUE:28", "VIRTUE:31", "VIRTUE:7"]);
  assert.equal(pl.framework.find(g => g.code === "7").virtue.en, "Trusting Reliance and Surrender");
  assert.ok(C.blockersFor(K, "3:159", p.sunni, p.shia).length > 0);
});
test("nothing in the real master is cleared for members", () => {
  let n = 0; for (const c of K.comparisons.values()) if (!C.blockersFor(K, c.verse, c.sunni, c.shia).length) n++;
  assert.equal(n, 0);
});
test("2:129: an unknown heart agreement shows no joint heart teaching", () => {
  const p = C.pairsFor(K, "2:129")[0], c = K.comparisons.get(`2:129|${p.sunni}|${p.shia}`), pl = C.buildPayload(K, "2:129", p.sunni, p.shia);
  assert.equal(c.heart, "Unknown"); assert.equal(pl.shared.heartTeaching, "");
});
test("2:222: a legal difference never becomes public guidance", () => {
  const p = C.pairsFor(K, "2:222")[0]; assert.ok(C.blockersFor(K, "2:222", p.sunni, p.shia).some(b => b.code === "legal"));
});
for (const v of ["12:53", "50:16"]) test(`${v}: the two readings stay distinct and the difference is named`, () => {
  const p = C.pairsFor(K, v)[0], pl = C.buildPayload(K, v, p.sunni, p.shia);
  assert.equal(pl.readings.length, 2); assert.notEqual(pl.readings[0].summary, pl.readings[1].summary); assert.notEqual(pl.readings[0].source, pl.readings[1].source);
  assert.equal(pl.shared.finding, "MATERIAL_DIFFERENCE"); assert.equal(pl.shared.heading, "Where the Interpretations Differ"); assert.ok(pl.shared.difference.length > 20);
});
test("80:1–10: grouped commentary keeps its whole passage on every verse", () => {
  const seen = {};
  for (let a = 1; a <= 10; a++) { const p = C.pairsFor(K, `80:${a}`)[0], pl = C.buildPayload(K, `80:${a}`, p.sunni, p.shia);
    for (const r of pl.readings) { const g = C.passageOf(r.passage); assert.equal(r.grouped, true); assert.equal(r.scope, "VERSE_GROUP"); assert.ok(g.from <= 1 && g.to >= 10, r.passage); (seen[r.source] ||= new Set()).add(r.passage); } }
  for (const set of Object.values(seen)) assert.equal(set.size, 1);          // one passage for a work across all ten verses
});
test("10:57–58: Ma’arif is named as the Sunni work, not Ibn Kathir", () => {
  for (const v of ["10:57", "10:58"]) { const p = C.pairsFor(K, v)[0], pl = C.buildPayload(K, v, p.sunni, p.shia); assert.equal(p.sunni, "SUNNI_M"); assert.match(pl.sources.SUNNI_M.work, /Ma.?ārif/); assert.doesNotMatch(pl.sources.SUNNI_M.work, /Kathir/); }
});
test("provisional diseases and uncleared framework wording are held out of every proposed payload", () => {
  for (const c of K.comparisons.values()) { const pl = C.buildPayload(K, c.verse, c.sunni, c.shia); assert.ok(!pl.framework.some(g => g.type === "DISEASE" || g.type === "LANGUAGE")); }
});
test("an occasion marked NOT_FOUND is never shown as a claim", () => {
  for (const c of K.comparisons.values()) { const pl = C.buildPayload(K, c.verse, c.sunni, c.shia); assert.ok(!JSON.stringify(pl).includes("NOT_FOUND")); }
});
test("the virtue page finds the same links the verse shows", () => {
  const vs = C.versesOfVirtue(K, 7).map(x => x.verse); assert.ok(vs.includes("3:159"));
  for (const v of vs.slice(0, 20)) { const p = C.pairsFor(K, v)[0]; assert.ok(C.buildPayload(K, v, p.sunni, p.shia).framework.some(g => g.type === "VIRTUE" && g.code === "7")); }
});

/* ---------- made-up records: review, release and everything that must stop it ---------- */
test("a fully verified verse with three approvals is cleared, and only then", () => {
  const { t, a, kb } = cleared();
  assert.deepEqual(codes(kb, gate(t, a)), []);
  assert.ok(codes(kb, {}).includes("approval"));                                        // no approvals: held
  assert.ok(codes(kb, { approvals: a.approvals, reviewers: new Map() }).includes("reviewer"));   // approvals by people with no role: held
});
test("a material difference and a shared heart teaching are shown together", () => {
  const { kb } = cleared(), pl = C.buildPayload(kb, "2:255", "X_SUNNI", "X_SHIA");
  assert.equal(pl.shared.heading, "Where the Interpretations Differ"); assert.ok(pl.shared.difference); assert.equal(pl.shared.heartTeaching, "Trust steadies the heart.");
});
test("heart agreement No or Unknown: no joint teaching, even if the cell has words", () => {
  for (const h of ["No", "Unknown", ""]) { const t = fixture(); t["Shared Ground"][1] = cmp("2:255", "X_SUNNI", "X_SHIA", { "Heart agreement": h }); assert.equal(C.buildPayload(build(t).kb, "2:255", "X_SUNNI", "X_SHIA").shared.heartTeaching, ""); }
});
test("heart agreement Yes needs evidence in both works", () => {
  const t = fixture(); t["Commentary"][2] = com("2:255", "X_SHIA", { "Heart teaching": "" }); const a = approve(t);
  assert.ok(codes(build(t).kb, gate(t, a)).includes("comparison"));
});
test("AGREE alone may say that no material difference was found", () => {
  const t = fixture(); t["Shared Ground"][1] = cmp("2:255", "X_SUNNI", "X_SHIA", { Finding: "AGREE", Difference: "", "Difference type": "NONE" });
  const pl = C.buildPayload(build(t).kb, "2:255", "X_SUNNI", "X_SHIA"); assert.equal(pl.shared.agreeLine, C.AGREE_LINE);
  assert.equal(C.buildPayload(cleared().kb, "2:255", "X_SUNNI", "X_SHIA").shared.agreeLine, "");
});
for (const f of ["ONE_SOURCE_ONLY", "NOT_FOUND", "SOMETHING_NEW"]) test(`the finding ${f} shows no comparison and cannot be released`, () => {
  const t = fixture(); t["Shared Ground"][1] = cmp("2:255", "X_SUNNI", "X_SHIA", { Finding: f }); const kb = build(t).kb, a = approve(t);
  assert.equal(C.buildPayload(kb, "2:255", "X_SUNNI", "X_SHIA").shared, null); assert.ok(codes(build(t).kb, gate(t, a)).includes("comparison"));
});
test("a verse written as anything but text like 3:159 is refused", () => {
  for (const bad of ["3:159:00", "0.132638", "3.159", "Surah 3"]) { const t = fixture(); t["Commentary"].push(com(bad, "X_SUNNI")); const r = build(t); assert.ok(r.issues.some(i => i.tab === "Commentary" && i.field === "Verse")); assert.equal(r.kb.commentary.has(`${bad}|X_SUNNI`), false); }
  const t = fixture(); t["Commentary"].push(com("2:287", "X_SUNNI")); assert.ok(build(t).issues.some(i => i.field === "Verse"));          // past the end of the chapter
});
test("a verse outside its stated passage is held", () => {
  const t = fixture(); t["Commentary"][1] = com("2:255", "X_SUNNI", { Scope: "VERSE_GROUP", "Passage covered": "2:256–260" }); const a = approve(t);
  assert.ok(codes(build(t).kb, gate(t, a)).includes("commentary"));
});
test("a summary outside 40 to 70 words, a missing locator or a bad link is held", () => {
  for (const o of [{ Summary: "too short" }, { Locator: "" }, { "Source URL": "javascript:alert(1)" }, { Scope: "VERSE_PLUS_DISCUSSION" }]) { const t = fixture(); t["Commentary"][1] = com("2:255", "X_SUNNI", o); const a = approve(t); assert.ok(codes(build(t).kb, gate(t, a)).includes("commentary"), JSON.stringify(o)); }
});
test("unverified, not app safe or low confidence: held", () => {
  let t = fixture(); t["Commentary"][1] = com("2:255", "X_SUNNI", { Verified: "No" }); assert.ok(run(t).includes("verified"));
  t = fixture(); t["Shared Ground"][1] = cmp("2:255", "X_SUNNI", "X_SHIA", { "App safe": "No" }); assert.ok(run(t).includes("app_safe"));
  t = fixture(); t["Commentary"][2] = com("2:255", "X_SHIA", { Confidence: "LOW" }); assert.ok(run(t).includes("confidence"));
  t = fixture(); t["Framework Links"][1] = link("2:255", "VIRTUE", "7", "X_SUNNI", { Verified: "No" }); assert.ok(run(t).includes("verified"));
});
test("a legal difference stays private even with every approval", () => {
  const t = fixture(); t["Shared Ground"][1] = cmp("2:255", "X_SUNNI", "X_SHIA", { "Difference type": "LEGAL" }); assert.deepEqual(run(t), ["legal"]);
});
test("a source that is not approved, or a fallback without documented absence, is held", () => {
  let t = fixture(); t["Sources"][1][16] = "Proposed"; assert.ok(run(t).includes("source"));
  t = fixture(); t["Sources"].push(src("SHIA_B", "Shia", "Fallback Work")); t["Commentary"].push(com("2:255", "SHIA_B")); t["Shared Ground"].push(cmp("2:255", "X_SUNNI", "SHIA_B"));
  const a = approve(t, "2:255", "X_SUNNI", "SHIA_B"); assert.ok(codes(build(t).kb, gate(t, a), "2:255", "X_SUNNI", "SHIA_B").includes("commentary"));
  assert.ok(build(t).issues.some(i => /MISSING_VOLUME/.test(i.message)));
});
test("a comparison never borrows another edition", () => {
  const t = fixture(); t["Shared Ground"].push(cmp("2:255", "X_SUNNI", "X_NOPE")); const r = build(t);
  assert.ok(r.issues.some(i => i.tab === "Shared Ground" && /X_NOPE/.test(i.message))); assert.ok(codes(r.kb, {}, "2:255", "X_SUNNI", "X_NOPE").includes("comparison"));
});
test("approval of one pair of works clears no other pair", () => {
  const { t, a, kb } = cleared();
  assert.deepEqual(codes(kb, gate(t, a)), []); assert.ok(codes(kb, gate(t, a), "2:255", "X_SUNNI2", "X_SHIA").includes("approval"));
});
test("the same virtue from two works is one connection that keeps both", () => {
  const g = C.buildPayload(cleared().kb, "2:255", "X_SUNNI", "X_SHIA").framework.filter(x => x.type === "VIRTUE" && x.code === "7");
  assert.equal(g.length, 1); assert.deepEqual(g[0].why[0].sources.sort(), ["X_SHIA", "X_SUNNI"]);
});
test("two different applications of one code are sent for review, not merged", () => {
  const t = fixture(); t["Framework Links"][2] = link("2:255", "VIRTUE", "7", "X_SHIA", { "Entrusted reflection": "A different reflection?" }); const r = build(t);
  assert.ok(r.issues.some(i => /different reflections/.test(i.message))); assert.ok(!C.buildPayload(r.kb, "2:255", "X_SUNNI", "X_SHIA").framework.some(g => g.code === "7"));
});
test("a missing, renamed or renumbered virtue is quarantined", () => {
  let t = fixture(); t["Framework Links"].push(link("2:255", "VIRTUE", "99", "X_SUNNI")); let r = build(t); assert.ok(r.issues.some(i => /Virtue “99”/.test(i.message))); assert.ok(!C.buildPayload(r.kb, "2:255", "X_SUNNI", "X_SHIA").framework.some(g => g.code === "99"));
  t = fixture(); t["Framework Links"].push(link("2:255", "VIRTUE", "Trusting Reliance", "X_SUNNI")); assert.ok(build(t).issues.some(i => i.field === "Code"));        // a name is never a key
  t = fixture(); t["Virtue Directory"] = t["Virtue Directory"].map((row, i) => i && row[0] === "7" ? [row[0], "Reliance Renamed", ...row.slice(2)] : row); r = build(t);
  assert.ok(r.issues.some(i => i.tab === "Virtue Directory" && /Virtue 7/.test(i.message))); assert.ok(!C.buildPayload(r.kb, "2:255", "X_SUNNI", "X_SHIA").framework.some(g => g.type === "VIRTUE" && g.code === "7"));
});
test("a change to the reading, its revision or the linked virtue ends the approval", () => {
  const { t, a } = cleared();
  for (const change of [x => { x["Commentary"][1] = com("2:255", "X_SUNNI", { "Key claim": "An edited claim." }); }, x => { x["Commentary"][1] = com("2:255", "X_SUNNI", { Revision: "2" }); }, x => { x["Shared Ground"][1] = cmp("2:255", "X_SUNNI", "X_SHIA", { "Shared ground": "Edited shared ground text here." }); }]) {
    const t2 = structuredClone(t); change(t2); const c = codes(build(t2).kb, gate(t2, a)); assert.ok(c.includes("approval") && c.includes("sheet_review"), c.join());
  }
  const v2 = VIRTUES.map(r => r[0] === "7" ? r.map((c, i) => i === VIRTUES[0].indexOf("Practice") ? "An edited practice." : c) : r);
  const c = C.blockersFor(C.buildKb(t, v2).kb, "2:255", "X_SUNNI", "X_SHIA", gate(t, a)).map(b => b.code); assert.ok(c.includes("approval"));
});
test("reviewers: three different authorized people, no conflicting word, roles that still stand", () => {
  const { t, a, kb } = cleared();
  const one = a.approvals.map(x => ({ ...x, user: "sunni@example.com" })); assert.ok(codes(kb, { approvals: one, reviewers: new Map([["sunni@example.com", "sunni"]]) }).includes("reviewer"));
  const changed = [...a.approvals, { ...a.approvals[1], decision: "Changes requested" }]; assert.ok(codes(kb, gate(t, { approvals: changed })).includes("decision"));
  const gone = new Map(PEOPLE); gone.delete("rights@example.com"); assert.ok(codes(kb, { approvals: a.approvals, reviewers: gone }).includes("reviewer"));
  assert.ok(codes(kb, gate(t, a, { revoked: new Set([a.release.release]) })).includes("revoked"));
});
test("names typed in the Reviews tab do not publish by themselves, and the tab must agree with the app", () => {
  const { t, a, kb } = cleared();
  assert.ok(codes(kb, { approvals: [], reviewers: PEOPLE }).includes("approval"));                 // sheet rows only
  const t2 = structuredClone(t); t2["Reviews"] = [t2["Reviews"][0]]; assert.ok(codes(build(t2).kb, gate(t2, a)).includes("sheet_review"));   // app approvals only
  const t3 = structuredClone(t); t3["Reviews"][2][5] = "Rejected"; assert.ok(codes(build(t3).kb, gate(t3, a)).includes("sheet_review"));
  const t4 = structuredClone(t); t4["Reviews"][2][6] = t4["Reviews"][1][6]; assert.ok(codes(build(t4).kb, gate(t4, a)).includes("sheet_review"));  // one reviewer named twice
});
test("open questions: one with no verse stops everything, a chapter question stops its chapter, a verse question only its verse", () => {
  let t = fixture(); t["Questions"].push(question("QG", "", "Which permissions cover display?")); assert.ok(run(t).includes("question"));
  t = fixture(); t["Questions"].push(question("QC", "2:1", "Surah 2 • Check the opening headings and chronology.")); assert.ok(run(t).includes("question"));
  t = fixture(); t["Questions"].push(question("QV", "2:30", "How should this verse’s report be shown?")); assert.deepEqual(run(t), []);
  t = fixture(); t["Questions"].push(question("QR", "", "Resolved long ago?", { Status: "Resolved" })); assert.deepEqual(run(t), []);
  t = fixture(); t["Questions"].push(question("QX", "not a verse", "Unclear scope?")); assert.ok(run(t).includes("question"));   // unclear scope is treated as global
});
test("a missing tab, a lost column or an empty read is refused whole", () => {
  let t = fixture(); delete t["Commentary"]; assert.equal(build(t).ok, false);
  t = fixture(); t["Commentary"] = [t["Commentary"][0]]; assert.equal(build(t).ok, false);
  t = fixture(); t["Shared Ground"][0] = t["Shared Ground"][0].map(h => h === "App safe" ? "Safe?" : h); const r = build(t); assert.equal(r.ok, false); assert.match(r.fatal.join(" "), /App safe/);
  assert.equal(C.buildKb(fixture(), [["#", "English"]]).ok, false); assert.equal(C.buildKb({}, VIRTUES).ok, false);
});
test("columns are found by name, wherever they sit", () => {
  const t = fixture(), rev = rows => rows.map(r => [...r].reverse()); t["Commentary"] = rev(t["Commentary"]); t["Shared Ground"] = rev(t["Shared Ground"]);
  assert.equal(C.digestOf(C.buildPayload(build(t).kb, "2:255", "X_SUNNI", "X_SHIA")), C.digestOf(C.buildPayload(build(fixture()).kb, "2:255", "X_SUNNI", "X_SHIA")));
});
test("the digest is the same for the same content and different for any other", () => {
  const p = C.buildPayload(cleared().kb, "2:255", "X_SUNNI", "X_SHIA"), shuffled = Object.fromEntries(Object.entries(p).reverse());
  assert.equal(C.digestOf(p), C.digestOf(shuffled)); assert.match(C.digestOf(p), /^[0-9a-f]{64}$/);
  assert.notEqual(C.digestOf(p), C.digestOf({ ...p, intro: p.intro + " " })); assert.equal(p.intro, C.INTRO);
});
test("the proposed content carries only the allowlisted fields: no notes, no remedy, no agent text", () => {
  const t = fixture(); t["Commentary"][1] = com("2:255", "X_SUNNI", { Notes: "PRIVATE-NOTE", Remedy: "PRIVATE-REMEDY" }); t["Shared Ground"][1] = cmp("2:255", "X_SUNNI", "X_SHIA", { Notes: "PRIVATE-NOTE" });
  const s = JSON.stringify(C.buildPayload(build(t).kb, "2:255", "X_SUNNI", "X_SHIA")); assert.ok(!/PRIVATE-/.test(s));
  const agent = VIRTUES[1][VIRTUES[0].indexOf("Agent: faithful responses")]; assert.ok(agent && !JSON.stringify(C.buildPayload(K, "3:159", "SUNNI_Q", "SHIA_A")).includes(agent.slice(0, 60)));
});
