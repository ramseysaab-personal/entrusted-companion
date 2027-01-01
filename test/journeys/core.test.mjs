// Jan 1 2027: the rules of the evaluation and of the popular order (journeys/core.js), and a practice's quarters, years and minutes.
import test from "node:test"; import assert from "node:assert/strict";
import { evalOn, cleanEval, evalReport, quarterOf, popMap, MIN_GROUP, POP_REF } from "../../journeys/core.js";
import { cleanRhythm, cleanPractice, PLAN_UNITS } from "../../community/core.js";

test("the evaluation is off unless the secret says 1", () => {
  assert.equal(evalOn({}), false); assert.equal(evalOn({ EVAL_ON: "" }), false); assert.equal(evalOn({ EVAL_ON: "true" }), false); assert.equal(evalOn({ EVAL_ON: "0" }), false); assert.equal(evalOn(undefined), false);
  assert.equal(evalOn({ EVAL_ON: "1" }), true);
});
test("a submission keeps four words from fixed lists and nothing else", () => {
  assert.deepEqual(cleanEval({ help: "easier", pressure: "no", dir: "up", typical: "yes", count: 3, text: "I am Bilal", user: "u1", practice: "listening" }), { help: "easier", pressure: "no", dir: "up", typical: "yes" });
  assert.deepEqual(cleanEval({ help: "much easier!", pressure: "no" }), { help: "", pressure: "no", dir: "", typical: "" });
  assert.equal(cleanEval({ help: "3 days", pressure: "my name" }), null); assert.equal(cleanEval({}), null); assert.equal(cleanEval(null), null); assert.equal(cleanEval({ dir: "up", typical: "yes" }), null);
});
test("the quarter, and never a finer time", () => {
  assert.equal(quarterOf(new Date("2027-01-01T00:30:00Z")), "2027-Q1"); assert.equal(quarterOf(new Date("2027-03-31T23:59:00Z")), "2027-Q1"); assert.equal(quarterOf(new Date("2027-04-01T00:00:00Z")), "2027-Q2"); assert.equal(quarterOf(new Date("2027-12-31T12:00:00Z")), "2027-Q4");
});
test("a group under twenty is reported only as small", () => {
  assert.equal(MIN_GROUP, 20);
  const few = Array.from({ length: 19 }, () => ({ quarter: "2027-Q1", help: "easier", pressure: "no", dir: "up", typical: "yes" }));
  assert.deepEqual(evalReport(few), [{ quarter: "2027-Q1", small: true }]);
  const many = few.concat([{ quarter: "2027-Q1", help: "harder", pressure: "yes", dir: "down", typical: "no" }]), r = evalReport(many);
  assert.equal(r.length, 1); assert.equal(r[0].n, 20); assert.deepEqual(r[0].help, { easier: 19, harder: 1 }); assert.deepEqual(r[0].pressure, { no: 19, yes: 1 });
  const two = evalReport(many.concat([{ quarter: "2027-Q2", help: "same", pressure: "no" }, { quarter: "bad", help: "same" }]));
  assert.deepEqual(two.map(x => x.quarter), ["2027-Q2", "2027-Q1"]); assert.equal(two[0].small, true);
  assert.deepEqual(evalReport([]), []); assert.deepEqual(evalReport(null), []);
});
test("the popular order counts only the app's own study pages", () => {
  const m = popMap([{ ref: "lecture:L003", n: 4 }, { ref: "virtue-25", n: 2 }, { ref: "search", n: 9 }, { ref: "entry-abc", n: 3 }, { ref: "practice-jp-Q7", n: 1 }, { ref: "day-3", n: "5" }, { ref: "u-amina", n: 7 }, { ref: "virtue-1", n: 0 }, { ref: "center", n: 8 }]);
  assert.deepEqual(m, { "lecture:L003": 4, "virtue-25": 2, "practice-jp-Q7": 1, "day-3": 5 });
  assert.equal(POP_REF.test("entry-e790"), false); assert.equal(POP_REF.test("dm-12"), false); assert.equal(POP_REF.test("my-page"), false);
});
test("a plan may run in quarters or years, keeps its minutes, and never links its owner's journal", () => {
  assert.deepEqual(PLAN_UNITS, ["day", "week", "month", "quarter", "year"]);
  const r = cleanRhythm({ freq: { k: "plan" }, mins: 30.7, plan: { unit: "quarter", steps: [{ t: "Q1", ref: "entry-e790", rt: "mine" }, { t: "Q2", ref: "q:3:159", rt: "Qur’an 3:159" }, { t: "Q3", url: "javascript:alert(1)" }, { t: "Q4", ref: "day-3" }] } });
  assert.equal(r.plan.unit, "quarter"); assert.equal(r.mins, 30); assert.equal(r.plan.steps[0].ref, undefined); assert.equal(r.plan.steps[1].ref, "q:3:159"); assert.equal(r.plan.steps[2].url, undefined); assert.equal(r.plan.steps[3].ref, "day-3");
  assert.equal(cleanRhythm({ freq: { k: "plan" }, plan: { unit: "year", steps: [{ t: "a" }] } }).plan.unit, "year");
  assert.equal(cleanRhythm({ freq: { k: "plan" }, plan: { unit: "decade", steps: [{ t: "a" }] } }).plan.unit, "day");
  assert.equal(cleanRhythm({ freq: { k: "daily" }, mins: 100000 }).mins, 600); assert.equal(cleanRhythm({ freq: { k: "daily" }, mins: -5 }).mins, undefined); assert.equal(cleanRhythm({ freq: { k: "daily" }, mins: "ten" }).mins, undefined);
  assert.equal(cleanPractice({ name: "Walk", freq: { k: "daily" }, mins: 20 }).mins, 20);
});
