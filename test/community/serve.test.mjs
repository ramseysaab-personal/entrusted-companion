// Dec 29 2026: a way to serve a member adds, and who may review one.
import test from "node:test"; import assert from "node:assert/strict";
import { cleanServe, serveProblem, canReview, reviewState, GIVES, CAUSES, PCATS } from "../../community/core.js";
test("a way to serve is cleaned to what the app knows", () => {
  const d = cleanServe({ name: "  Serve Saturday’s soup kitchen ", kind: "nonsense", give: "Gold", cause: "Food", timing: "Seasonal", until: "2027-03-01", first: "Sign up.\n\nCome at nine.", url: "javascript:alert(1)", label: "Sign up", cid: "ZZ-1" });
  assert.equal(d.name, "Serve Saturday’s soup kitchen"); assert.equal(d.kind, "standing"); assert.equal(d.give, "Time"); assert.equal(d.cause, "Food"); assert.equal(d.timing, "Seasonal");
  assert.equal(d.until, "", "only a campaign has an end"); assert.ok(!d.url, "a script is not a link"); assert.equal(serveProblem(d), "");
});
test("a campaign keeps its end and is named a campaign", () => {
  const d = cleanServe({ name: "Build the new prayer hall", kind: "campaign", give: "Money", cause: "Building and repair", until: "2027-06-30", first: "Read the plan and give on the center’s own page.", url: "https://example.org/build" });
  assert.equal(d.kind, "campaign"); assert.equal(d.timing, "Campaign"); assert.equal(d.until, "2027-06-30"); assert.equal(d.give, "Money"); assert.equal(d.url, "https://example.org/build");
  assert.ok(GIVES.includes("Money") && CAUSES.includes("Building and repair"));
});
test("a name and a first step are asked for", () => {
  assert.match(serveProblem(cleanServe({ first: "x" })), /name/); assert.match(serveProblem(cleanServe({ name: "x" })), /first/);
});
test("the Entrusted team reviews anything; a center's admin only what names their center", () => {
  const row = { center_key: "c:MI-1" };
  assert.ok(canReview(row, { admin: true }, [])); assert.ok(canReview(row, { admin: false }, ["c:MI-1"]));
  assert.ok(!canReview(row, { admin: false }, ["c:MI-2"])); assert.ok(!canReview({ center_key: "" }, { admin: false }, ["c:MI-1"]), "no center named: the team alone");
  assert.ok(!canReview(row, null, ["c:MI-1"])); assert.equal(reviewState("published"), "published"); assert.equal(reviewState("declined"), "declined"); assert.equal(reviewState("private"), "");
});
test("the practice categories hold Health's and Life's", () => { for (const k of ["mind", "body", "work", "community", "hobby", "life"]) assert.ok(PCATS.includes(k), k); });
