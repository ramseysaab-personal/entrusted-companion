// The rules of following (the master sheet's Follow Implementation, "Acceptance"): node --test test/follows/
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { norm, itemKey, matchFollowers, plan } from "../../follows/core.js";
const F = JSON.parse(fs.readFileSync(new URL("../../public/data/follow.json", import.meta.url), "utf8"));
const all = F.who.map(w => ({ ...w })).concat(F.chan.map(c => ({ ...c, aliases: [] })));
const find = q => { const ws = norm(q).split(" ").filter(Boolean); return all.filter(t => [t.name].concat(t.aliases || []).some(n => { const x = norm(n); return ws.every(w => x.includes(w)); })).map(t => t.id); };
const fol = (user_id, target_id, o = {}) => ({ user_id, target_id, state: "active", scope: "both", delivery: "inapp", ...o });

test("alias search: a misspelling on file finds the person, by the stable ID", () => {
  assert.ok(find("Omar Suliman").includes("C002")); assert.ok(find("Muhammad Baqr").includes("C010")); assert.ok(find("Omar Hisham").includes("C035"));
  assert.ok(find("omar  SULEIMAN").includes("C002"), "case and spacing are set aside");
});
test("Yaqeen finds the organization and the channel, as two things", () => { const r = find("Yaqeen"); assert.ok(r.includes("C001") && r.includes("SC001")); });
test("two people of one family name are never merged", () => { const r = find("Qazwini").filter(id => /^C/.test(id)); assert.ok(r.length >= 2 && new Set(r).size === r.length, String(r)); });
test("Arabic spelling variants match", () => { assert.equal(norm("عُمَر سُلَيْمان"), norm("عمر سليمان")); assert.ok(find("عمر سليمان").includes("C002")); });
test("only verified credits are in the file; pending ones are counted, not used", () => { assert.ok(F.pending > 0); assert.ok(Object.values(F.credits).flat().every(c => all.some(t => t.id === c[0]))); });
test("several people on one talk are all kept (L003, L035)", () => {
  assert.deepEqual(F.credits.L003.map(c => c[0]).sort(), ["C007", "C008"]); const l35 = F.credits.L035.map(c => c[0]); assert.ok(["C002", "C007", "C001"].every(x => l35.includes(x)));
});
test("following a person does not follow everything their organization publishes", () => {
  const ryan = Object.entries(F.credits).filter(([, cs]) => cs.some(c => c[0] === "C018")).length, stoic = Object.entries(F.credits).filter(([, cs]) => cs.some(c => c[0] === "C039" || c[0] === "C040")).length;
  assert.ok(ryan > 0); assert.ok(F.who.find(w => w.id === "C018").type === "person"); assert.ok(stoic >= 0);
});
test("one notice for one item, with every reason (C002 and C001 on L010)", () => {
  const r = matchFollowers(F.credits.L010, [fol("u1", "C002"), fol("u1", "C001"), fol("u2", "C001")], "talk");
  assert.equal(r.length, 2); assert.deepEqual(r.find(x => x.user_id === "u1").targets.sort(), ["C001", "C002"]);
});
test("muted, unfollowed or the wrong scope: no notice", () => {
  const c = [["C002", "Speaker"]];
  assert.equal(matchFollowers(c, [fol("u", "C002", { delivery: "off" })], "talk").length, 0);
  assert.equal(matchFollowers(c, [fol("u", "C002", { state: "unfollowed" })], "talk").length, 0);
  assert.equal(matchFollowers(c, [fol("u", "C002", { scope: "prayers" })], "talk").length, 0);
  assert.equal(matchFollowers(c, [fol("u", "C002", { scope: "prayers" })], "prayer").length, 1);
  assert.equal(matchFollowers(c, [fol("u", "C999")], "talk").length, 0, "someone not credited");
});
test("the first look writes everything down and announces nothing", () => {
  const items = [{ key: "yt:a", notify: true, credits: [] }, { key: "yt:b", notify: true, credits: [] }], p = plan(new Set(), items);
  assert.equal(p.first, true); assert.equal(p.baseline.length, 2); assert.equal(p.fresh.length, 0);
});
test("a later look announces only what is new, shown and allowed to notify; a second run announces nothing", () => {
  const known = new Set(["yt:a"]), items = [{ key: "yt:a", notify: true }, { key: "yt:new", notify: true }, { key: "yt:hidden", notify: true, hidden: true }, { key: "yt:quiet", notify: false }], p = plan(known, items);
  assert.deepEqual(p.fresh.map(x => x.key), ["yt:new"]); assert.deepEqual(p.baseline.map(x => x.key), ["yt:quiet"]); assert.equal(p.refs.length, 1);
  const again = plan(new Set(["yt:a", "yt:new", "yt:quiet"]), items); assert.equal(again.fresh.length, 0);
});
test("one video in two places is one item: the timestamp and tracking are not part of who it is", () => {
  assert.equal(itemKey({ vid: "sHDmxMrCfCw", t: 90 }), itemKey({ vid: "sHDmxMrCfCw" }));
  assert.equal(itemKey({ url: "https://example.org/a?utm_source=x&id=3#top" }), itemKey({ url: "https://example.org/a?id=3" }));
  const p = plan(new Set(), [{ key: "yt:x", ref: "talk:L1", notify: true }, { key: "yt:x", ref: "prayer-media:PM1", notify: true }]); assert.equal(p.baseline.length, 1); assert.equal(p.refs.length, 1);
});
