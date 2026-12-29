// Dec 29 2026: what an Entrusted admin may do to an account from the members page.
import test from "node:test"; import assert from "node:assert/strict";
import { accountProblem, accountCan } from "../../social/core.js";
const owner = { id: "1", email: "owner@example.com" }, adm = { id: "2", email: "helper@example.com" }, mem = { id: "3", email: "nadia@example.com" }, owners = ["Owner@example.com"];
test("nobody changes their own account, and an owner is never changed from the app", () => {
  assert.match(accountProblem("pause", owner, owner, owners), /your own/); assert.match(accountProblem("pause", adm, owner, owners), /owners/); assert.match(accountProblem("delete", adm, owner, owners, "owner@example.com"), /owners/);
});
test("any admin may pause and resume; only an owner makes admins or deletes", () => {
  assert.equal(accountProblem("pause", adm, mem, owners), ""); assert.equal(accountProblem("resume", adm, mem, owners), "");
  assert.match(accountProblem("admin", adm, mem, owners), /Only an owner/); assert.match(accountProblem("member", adm, mem, owners), /Only an owner/); assert.match(accountProblem("delete", adm, mem, owners, "nadia@example.com"), /Only an owner/);
  assert.equal(accountProblem("admin", owner, mem, owners), ""); assert.equal(accountProblem("member", owner, mem, owners), "");
});
test("deleting asks for the member's email, typed exactly", () => {
  assert.match(accountProblem("delete", owner, mem, owners, ""), /email/); assert.match(accountProblem("delete", owner, mem, owners, "nadia@example.co"), /email/);
  assert.equal(accountProblem("delete", owner, mem, owners, " Nadia@Example.com "), ""); assert.match(accountProblem("delete", owner, { id: "9", email: "" }, owners, "x"), /DELETE/); assert.equal(accountProblem("delete", owner, { id: "9", email: "" }, owners, "delete"), "");
});
test("an unknown action and a missing member are refused", () => { assert.ok(accountProblem("promote", owner, mem, owners)); assert.ok(accountProblem("pause", owner, null, owners)); });
test("what the page offers follows the same rule", () => {
  const a = accountCan(adm, mem, owners), o = accountCan(owner, mem, owners), s = accountCan(owner, owner, owners);
  assert.ok(a.pause && !a.role && !a.del); assert.ok(o.pause && o.role && o.del); assert.ok(s.self && !s.pause && !s.role && !s.del);
});
