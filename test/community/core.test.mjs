import test from "node:test"; import assert from "node:assert/strict";
import { cleanPage, cleanGroup, cleanEvent, eventProblem, instant, canCenter, canEvent, nextState, seen, url, paras, CATS } from "../../community/core.js";
test("a link must be http(s) and a real host", () => { assert.equal(url("javascript:alert(1)"), ""); assert.equal(url("youtube.com/@icd"), "https://youtube.com/@icd"); assert.equal(url("https://chat.whatsapp.com/abc"), "https://chat.whatsapp.com/abc"); assert.equal(url("notaurl"), ""); assert.equal(url("data:text/html,x"), ""); });
test("the message from the Imam or the board keeps two paragraphs at most", () => { assert.equal(paras("one\n\ntwo\n\nthree", 2, 900), "one\n\ntwo"); const p = cleanPage({ imam: { title: "Welcome", body: "a\n\nb\n\nc", link: "icd.org/news" }, socials: { youtube: "youtube.com/@x", myspace: "x.com" }, live: "ftp://x" }); assert.equal(p.imam.body, "a\n\nb"); assert.equal(p.imam.link, "https://icd.org/news"); assert.deepEqual(Object.keys(p.socials), ["youtube"]); assert.equal(p.live, ""); assert.equal(p.msg, null); });
test("a group keeps only the listed ages and a real email", () => { const g = cleanGroup({ name: " Youth  Circle ", age: ["Teens 12-18", "Babies"], gender: "X", contact: { email: "not an email" }, chat: "chat.whatsapp.com/z" }); assert.equal(g.name, "Youth Circle"); assert.deepEqual(g.age, ["Teens 12-18"]); assert.equal(g.gender, "Both"); assert.equal(g.contact.email, ""); assert.equal(g.chat, "https://chat.whatsapp.com/z"); });
test("an event needs a name and a start; categories come from the list", () => { const e = cleanEvent({ name: "Family Night", start: "2027-01-08T18:30", end: "2027-01-08T17:00", tz: "America/Detroit", cats: ["Family Fun", "Bingo", "Youth"], occ: "EV0711", reg: "icd.org/r" }, CATS); assert.equal(eventProblem(e), ""); assert.equal(e.end, ""); assert.deepEqual(e.cats, ["Family Fun", "Youth"]); assert.equal(e.occ, "EV0711"); assert.equal(eventProblem(cleanEvent({ name: "x" })), "Choose the day and time it begins."); assert.equal(cleanEvent({ tz: "Mars/Olympus" }).tz, ""); });
test("an event's start is read in its own time zone", () => { assert.equal(instant("2027-01-08T18:30", "America/Detroit").toISOString(), "2027-01-08T23:30:00.000Z"); assert.equal(instant("2027-07-08T18:30", "America/Detroit").toISOString(), "2027-07-08T22:30:00.000Z"); assert.equal(instant("bad", "UTC"), null); });
test("a center's admin edits that center only", () => { const u = { id: "u1" }; assert.equal(canCenter(u, "kb:1", ["kb:1"]), true); assert.equal(canCenter(u, "kb:2", ["kb:1"]), false); assert.equal(canCenter({ id: "a", admin: true }, "kb:2", []), true); assert.equal(canCenter(u, "", ["kb:1"]), false); });
test("who may change an event", () => { const ev = { owner_id: "u1", center_key: "kb:1" }; assert.equal(canEvent(ev, { id: "u1" }, []), true); assert.equal(canEvent(ev, { id: "u2" }, []), false); assert.equal(canEvent(ev, { id: "u2" }, ["kb:1"]), true); assert.equal(canEvent(ev, { id: "u2" }, ["kb:9"]), false); assert.equal(canEvent(ev, { id: "x", admin: true }, []), true); });
test("a member's event is private until asked and approved; a center's admin and an Entrusted admin publish at once", () => {
  const m = { id: "u1" }; assert.equal(nextState("", { user: m, mine: [], center_key: "", ask: false }), "private"); assert.equal(nextState("private", { user: m, mine: [], center_key: "kb:1", ask: true }), "asked");
  assert.equal(nextState("asked", { user: m, mine: [], center_key: "", ask: undefined }), "asked"); assert.equal(nextState("asked", { user: m, mine: [], ask: false }), "private");
  assert.equal(nextState("", { user: m, mine: ["kb:1"], center_key: "kb:1", ask: true }), "published"); assert.equal(nextState("", { user: m, mine: ["kb:1"], center_key: "kb:2", ask: true }), "asked");
  assert.equal(nextState("", { user: { id: "a", admin: true }, mine: [], center_key: "", ask: true }), "published"); assert.equal(nextState("published", { user: m, mine: [], center_key: "", ask: undefined }), "published");
});
test("who sees an event", () => { assert.equal(seen({ state: "published", hidden: false, owner_id: "o" }, { id: "u" }, []), true); assert.equal(seen({ state: "published", hidden: true, owner_id: "o" }, { id: "u" }, []), false); assert.equal(seen({ state: "asked", owner_id: "o" }, { id: "u" }, []), false); assert.equal(seen({ state: "private", owner_id: "o" }, { id: "o" }, []), true); assert.equal(seen({ state: "asked", owner_id: "o", center_key: "kb:1" }, { id: "u" }, ["kb:1"]), true); });

/* ---- Dec 25 2026 (late): following centers, what their admins may see, the email list ---- */
import { cleanPractice } from "../../community/core.js";
import { cleanFollows, followerOut, csvCell, TRADS } from "../../community/core.js";
test("a center's page keeps a tradition only when it is one of the three, and never invents one", () => {
  assert.equal(cleanPage({ tradition: "shia" }).tradition, "shia"); assert.equal(cleanPage({ tradition: "Shia" }).tradition, ""); assert.equal(cleanPage({ tradition: "wahhabi" }).tradition, ""); assert.equal(cleanPage({}).tradition, "");
  assert.deepEqual(TRADS, ["sunni", "shia", "other"]); assert.equal(cleanPage({ leader: "  Imam  A  " }).leader, "Imam A"); assert.equal(cleanPage({ logo: "not-an-id" }).logo, "");
});
test("a member's follows: one row per center, one primary at most, name and email off unless given", () => {
  const l = cleanFollows([{ center: { id: "EL-US-1", name: "One" }, primary: true }, { center: { id: "EL-US-1", name: "Again" } }, { center: { id: "EL-US-2", name: "Two" }, primary: true, named: 1, email_ok: 1, notify: false }, { center: { name: "No id" } }, { center: { id: "bad id!" } }]);
  assert.equal(l.length, 2); assert.deepEqual(l.map(f => f.primary), [true, false]);
  assert.deepEqual([l[0].named, l[0].email_ok, l[0].notify], [false, false, true]); assert.deepEqual([l[1].named, l[1].email_ok, l[1].notify], [true, true, false]);
  assert.equal(cleanFollows(null).length, 0); assert.equal(cleanFollows(Array.from({ length: 300 }, (_, i) => ({ center: { id: "EL-" + i } }))).length, 200);
});
test("what a center's admins see of a follower is the follower's choice", () => {
  assert.deepEqual(followerOut({ named: false, name: "Sam", is_primary: true, email_ok: true, created_at: "x" }), { name: "", primary: true, since: "x", email_ok: false });
  assert.deepEqual(followerOut({ named: true, name: "Sam", is_primary: false, email_ok: true, created_at: "x" }), { name: "Sam", primary: false, since: "x", email_ok: true });
  assert.equal(followerOut({ named: true, name: "", created_at: "x" }).name, "A member");
});
test("a cell in the email list cannot run as a formula or break the row", () => {
  assert.equal(csvCell("Sam"), "Sam"); assert.equal(csvCell('Sam, "the" one'), '"Sam, ""the"" one"'); assert.equal(csvCell("=HYPERLINK(1)"), "'=HYPERLINK(1)"); assert.equal(csvCell("+1,2"), '"\'+1,2"'); assert.equal(csvCell("a\nb"), "a b"); assert.equal(csvCell(null), "");
});

test("a practice keeps the center a member ties it to, and nothing that is not a center's ID", () => {
  const p = cleanPractice({ name: "Saturday pantry shift", centers: ["EL-US-6038de187c8", "bad id!", 7], cname: "MCWS" });
  assert.deepEqual(p.centers, ["EL-US-6038de187c8"]); assert.equal(p.cname, "MCWS"); assert.equal(cleanPractice({ name: "x" }).centers, undefined);
});
