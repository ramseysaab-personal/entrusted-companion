// Dec 31 2026: a center a member adds, its admins, and a practice's rhythm (dates and a plan).
import test from "node:test"; import assert from "node:assert/strict";
import { cleanNewCenter, newCenterProblem, canNewCenter, leadOf, canAdmins, cleanRhythm, cleanPractice, ADD_KINDS } from "../../community/core.js";
test("a new center is cleaned to plain fields", () => {
  const d = cleanNewCenter({ name: "  Dearborn   Community Masjid ", kind: "Palace", street: "1 Main St", city: "Dearborn", region: "MI", postal: "48126", cc: "us", lat: "42.32", lng: -83.18, website: "javascript:alert(1)", email: "not an email", donate: "https://example.org/give", note: "x".repeat(900), role: "I serve on its board" });
  assert.equal(d.name, "Dearborn Community Masjid"); assert.equal(d.kind, "Mosque", "an unknown kind falls back"); assert.equal(d.cc, "US"); assert.equal(d.lat, 42.32); assert.equal(d.lng, -83.18);
  assert.ok(!d.website, "a script is not a website"); assert.equal(d.email, ""); assert.equal(d.donate, "https://example.org/give"); assert.ok(d.note.length <= 400); assert.equal(newCenterProblem(d), "");
  assert.ok(ADD_KINDS.includes("Mosque") && ADD_KINDS.includes("Charity"));
});
test("a center needs a name and a city; coordinates out of range are dropped", () => {
  assert.ok(newCenterProblem(cleanNewCenter({ name: "AB", city: "Canton" }))); assert.ok(newCenterProblem(cleanNewCenter({ name: "A real name" })));
  const d = cleanNewCenter({ name: "A real name", city: "Canton", lat: 120, lng: 10 }); assert.ok(!("lat" in d) && !("lng" in d));
});
test("who may change a center a member added", () => {
  const row = { owner_id: "u1", state: "pending" };
  assert.ok(canNewCenter(row, { id: "u1" })); assert.ok(!canNewCenter(row, { id: "u2" })); assert.ok(canNewCenter(row, { id: "u9", admin: true }));
  assert.ok(canNewCenter({ owner_id: "u1", state: "declined" }, { id: "u1" }), "after a no its creator can correct it and ask again");
  assert.ok(!canNewCenter({ owner_id: "u1", state: "approved" }, { id: "u1" }), "once approved it is changed as any center is, by its admins");
  assert.ok(!canNewCenter(null, { id: "u1" })); assert.ok(!canNewCenter(row, null));
});
test("the primary admin is the one marked so, otherwise the longest-standing", () => {
  const rows = [{ user_id: "b", created_at: "2026-12-02" }, { user_id: "a", created_at: "2026-12-01" }, { user_id: "c", created_at: "2026-12-03" }];
  assert.equal(leadOf(rows), "a"); assert.equal(leadOf([...rows, { user_id: "d", created_at: "2026-12-09", lead: true }]), "d"); assert.equal(leadOf([]), "");
  assert.ok(canAdmins(rows, { id: "a" })); assert.ok(!canAdmins(rows, { id: "b" })); assert.ok(canAdmins(rows, { id: "z", admin: true })); assert.ok(!canAdmins(rows, null));
});
test("a practice keeps optional dates, and an end before its start is dropped", () => {
  const r = cleanRhythm({ freq: { k: "days", days: [1, 3, 3, 9, "5"], n: 99 }, start: "2027-01-10", end: "2027-01-01" });
  assert.deepEqual(r.freq.days, [1, 3, 5]); assert.equal(r.start, "2027-01-10"); assert.ok(!("end" in r));
  const r2 = cleanRhythm({ freq: { k: "daily" }, start: "tomorrow", end: "2027-02-01" }); assert.ok(!("start" in r2)); assert.equal(r2.end, "2027-02-01");
  assert.deepEqual(cleanRhythm({}), {}, "no rhythm given, nothing invented");
});
test("a plan keeps its steps, with a link inside the app or one outside, never a script", () => {
  const r = cleanRhythm({ freq: { k: "plan" }, start: "2027-01-01", plan: { unit: "fortnight", steps: [{ t: " Peace  starts within ", d: "Read and write one line", ref: "q:49:10", rt: "Qur’an 49:10" }, { t: "A talk", ref: "lecture-L012", rt: "Beyond Burnout", url: "https://evil.example" }, { t: "Outside", url: "https://example.org/read" }, { t: "Bad", url: "javascript:alert(1)" }, { t: "Bad ref", ref: "../../etc" }] } });
  assert.equal(r.plan.unit, "day", "an unknown unit is days"); assert.equal(r.plan.steps.length, 5); assert.equal(r.plan.steps[0].t, "Peace starts within"); assert.equal(r.plan.steps[0].ref, "q:49:10");
  assert.equal(r.plan.steps[1].ref, "lecture-L012"); assert.ok(!r.plan.steps[1].url, "a step has one link"); assert.equal(r.plan.steps[2].url, "https://example.org/read"); assert.ok(!r.plan.steps[3].url); assert.ok(!r.plan.steps[4].ref);
  const many = cleanRhythm({ freq: { k: "plan" }, plan: { unit: "week", steps: Array.from({ length: 90 }, (_, i) => ({ t: "Week " + i })) } }); assert.equal(many.plan.steps.length, 60); assert.equal(many.plan.unit, "week");
  assert.ok(!cleanRhythm({ freq: { k: "daily" }, plan: { unit: "day", steps: [{ t: "x" }] } }).plan, "steps are kept only for a plan");
});
test("a published practice carries its plan and the Coach's reading, cleaned", () => {
  const p = cleanPractice({ name: "Seven days of peace", cat: "faith", what: "One reading a day", freq: { k: "plan" }, plan: { unit: "day", steps: [{ t: "One" }, { t: "Two" }] }, rd: { shape: "It could teach patience.", virtues: [7, 7, 99, "25"], quran: ["94:7", "nonsense", "2:153–155"], at: 5, extra: "x" } });
  assert.equal(p.freq.k, "plan"); assert.equal(p.plan.steps.length, 2); assert.deepEqual(p.rd.virtues, [7, 25]); assert.deepEqual(p.rd.quran, ["94:7", "2:153–155"]); assert.ok(!("extra" in p.rd));
});
