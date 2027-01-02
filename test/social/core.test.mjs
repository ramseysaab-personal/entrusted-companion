/* Social: the rules (Dec 27 2026). No server, no database. */
import test from "node:test";
import assert from "node:assert/strict";
import { cleanHandle, handleProblem, cleanMember, cleanStreaks, pageKind, canActAs, cleanPost, postProblem, canSee, canOpen, cleanRef, cleanDm, dmProblem, phone, MSG, DM_MAX, defaultMember, autoHandles, adminPatch } from "../../social/core.js";
import { cleanPage, cleanCong, cleanHours, cleanInvite, cleanWa, fillFromHtml, fillFromModel } from "../../community/core.js";

test("a handle is lowercase letters, numbers and the underscore, three to 24 long, and never one the app keeps", () => {
  assert.equal(cleanHandle(" @Ramsey_Saab "), "ramsey_saab"); assert.equal(handleProblem("ramsey_saab"), "");
  for (const bad of ["", "ab", "a".repeat(25), "ram sey", "ramsey!", "123", "admin", "entrusted", "entrustedliving", "administrator2"]) assert.notEqual(handleProblem(cleanHandle(bad)), "", bad);
});
test("a new page is private; a page for followers always asks; streaks are never wider than the page", () => {
  assert.equal(cleanMember({}).vis, "private"); assert.equal(cleanMember({ vis: "everyone" }).vis, "private");
  const f = cleanMember({ vis: "followers", ask: false, streaks: "public" }); assert.equal(f.ask, true); assert.equal(f.streaks, "followers");
  assert.equal(cleanMember({ vis: "private", streaks: "public" }).streaks, ""); assert.equal(cleanMember({ vis: "public", streaks: "public" }).streaks, "public");
  assert.equal(cleanMember({ vis: "public" }).streaks, "", "streaks are off unless turned on");
  assert.equal(cleanMember({ vis: "public" }).replies, "private", "a reply goes to the author alone unless they open replies");
  const m = cleanMember({ name: "  Ramsey   Saab ", bio: "a\n\nb\n\nc", links: { youtube: "youtube.com/@ramseysaab", x: "javascript:alert(1)", substack: "https://substack.com/@ramsey" }, pic: "../../etc" });
  assert.equal(m.name, "Ramsey Saab"); assert.equal(m.bio, "a\n\nb"); assert.deepEqual(Object.keys(m.links).sort(), ["substack", "youtube"]); assert.equal(m.pic, "");
  assert.deepEqual(cleanStreaks({ q: 12.7, s: -3, r: "x", beads: 1e9, at: "today" }), { q: 12, s: 0, r: 0, beads: 99999, at: "" });
});
test("who may speak as a page: oneself; a page one manages; an Entrusted admin; never by a key alone", () => {
  assert.equal(pageKind("u:abc"), "u"); assert.equal(pageKind("c:EL-MI-1a2b"), "c"); assert.equal(pageKind("w:C001"), "w"); assert.equal(pageKind("x:1"), ""); assert.equal(pageKind("c:../x"), "");
  const me = { id: "abc", admin: false };
  assert.equal(canActAs(me, "u:abc", []), true); assert.equal(canActAs(me, "u:other", []), false, "nobody posts as another member");
  assert.equal(canActAs(me, "c:EL-MI-1", []), false); assert.equal(canActAs(me, "c:EL-MI-1", ["c:EL-MI-1"]), true); assert.equal(canActAs(me, "c:EL-MI-2", ["c:EL-MI-1"]), false, "one center's admin is not another's");
  assert.equal(canActAs({ id: "adm", admin: true }, "w:C001", []), true); assert.equal(canActAs({ id: "adm", admin: true }, "u:abc", []), false, "an admin does not post as a member");
  assert.equal(canActAs(null, "u:abc", []), false);
});
test("a post: its kind, where it points, its audience and its replies", () => {
  const p = cleanPost({ kind: "talk", ref: "#lecture-L055", title: " Honour ", text: "Worth a listen.", aud: "public", replies: "open" }, "u");
  assert.equal(p.ref, "lecture-L055"); assert.equal(p.aud, "public"); assert.equal(p.replies, "open"); assert.equal(postProblem(p), "");
  assert.equal(cleanPost({ kind: "talk", ref: "lecture-L055" }, "u").aud, "followers", "a member's post is for followers unless they say otherwise");
  assert.equal(cleanPost({ kind: "talk", ref: "lecture-L055" }, "u").replies, "private");
  const c = cleanPost({ kind: "talk", ref: "lecture-L055", aud: "me", replies: "open", label: "MCWS" }, "c"); assert.equal(c.aud, "public"); assert.equal(c.replies, "off"); assert.equal(c.notify, false, "a page's recommendation tells nobody");
  assert.equal(cleanRef("https://evil.example/x"), ""); assert.equal(cleanRef("lecture-L055\"><script>"), ""); assert.notEqual(postProblem(cleanPost({ kind: "talk", ref: "http://x" }, "u")), "");
  assert.notEqual(postProblem(cleanPost({ kind: "zzz", ref: "a" }, "u")), ""); assert.notEqual(postProblem(cleanPost({ kind: "note" }, "u")), "");
});
test("a shared reflection is a copy of text: no picture, no markers, and only the turns that were sent", () => {
  const p = cleanPost({ kind: "chat", title: "On patience", snap: { messages: [{ role: "user", content: "I was short with my son today. [[virtue:14]]", pic: "data:image/png;base64,AAAA" }, { role: "system", content: "x" }, { role: "assistant", content: "" }], photos: ["a"] } }, "u");
  assert.equal(p.snap.messages.length, 2); assert.equal(p.snap.messages[0].content, "I was short with my son today."); assert.deepEqual(Object.keys(p.snap.messages[0]).sort(), ["content", "role"]); assert.equal(p.snap.messages[1].role, "assistant"); assert.equal(p.snap.photos, undefined);
  assert.notEqual(postProblem(cleanPost({ kind: "chat", snap: { messages: [] } }, "u")), "");
});
test("who sees a post: its author always; nobody else when it is for the author alone; followers only when they follow; a private page shows nothing", () => {
  const pub = { vis: "public" }, fol = { vis: "followers" }, priv = { vis: "private" };
  assert.equal(canSee({ aud: "me" }, pub, { self: true }), true); assert.equal(canSee({ aud: "me" }, pub, { follows: true }), false);
  assert.equal(canSee({ aud: "public" }, pub, {}), true); assert.equal(canSee({ aud: "followers" }, pub, {}), false); assert.equal(canSee({ aud: "followers" }, pub, { follows: true }), true);
  assert.equal(canSee({ aud: "public" }, fol, {}), false, "a page for followers shows nothing to others"); assert.equal(canSee({ aud: "public" }, fol, { follows: true }), true);
  assert.equal(canSee({ aud: "public" }, priv, { follows: true }), false, "a page made private takes its posts with it");
  assert.equal(canSee({ aud: "public", hidden: true }, pub, { follows: true }), false); assert.equal(canSee({ aud: "public", hidden: true }, pub, { admin: true }), true);
  assert.equal(canOpen(priv, {}), false); assert.equal(canOpen(fol, {}), false); assert.equal(canOpen(fol, { follows: true }), true); assert.equal(canOpen(priv, { self: true }), true);
});
test("a center's congregational prayer, hours, invitation and WhatsApp numbers", () => {
  const c = cleanCong({ halls: ["MCWS", "MAC", "MCWS", ""], daily: { fajr: ["6:55 AM", "6:55 AM", "x"], dhuhr: "2:00 PM", zuhr: ["x"] }, jumuah: [{ hall: "MCWS", at: "12:30 PM", iq: "1:45 PM" }, { hall: "MAC" }], at: "2026-12-27" });
  assert.deepEqual(c.halls, ["MCWS", "MAC"]); assert.deepEqual(c.daily.fajr, ["6:55 AM", "6:55 AM"]); assert.deepEqual(c.daily.dhuhr, ["2:00 PM", ""]); assert.equal(c.daily.zuhr, undefined); assert.equal(c.jumuah.length, 1); assert.equal(c.at, "2026-12-27");
  assert.equal(cleanCong({}), null); assert.equal(cleanHours({ days: ["", ""] }), null); assert.equal(cleanHours({ days: ["9 AM to 5 PM"] }).days.length, 7);
  assert.deepEqual(cleanInvite({ src: "sgzz", faith: "muslim", branch: "sunni", own: 1 }), { src: "sg", faith: "muslim", branch: "sunni", own: true, note: "" });
  assert.equal(cleanInvite({ src: "gshcon" }), null, "all six on is no recommendation"); assert.equal(cleanInvite({ faith: "christian", branch: "sunni", own: 1 }).own, false);
  assert.deepEqual(cleanWa({ senders: "+1 (734) 325-4167, 123" }), { senders: ["17343254167"] });
  const p = cleanPage({ name: "MCWS", about: "a\n\nb\n\nc\n\nd\n\ne", email: "not an email", phone: "734 555 1212", socials: { substack: "mcws.substack.com" } });
  assert.equal(p.name, "MCWS"); assert.equal(p.about.split("\n\n").length, 4); assert.equal(p.email, undefined); assert.equal(p.socials.substack, "https://mcws.substack.com/");
  assert.equal(cleanPage({}).cong, undefined);
});
test("reading a center's own site: its links, never a share button; what the model said is cleaned and nothing else is kept", () => {
  const f = fillFromHtml('<a href="https://www.facebook.com/sharer.php?u=x">s</a><a href="https://twitter.com/intent/tweet?x">t</a><a href="https://facebook.com/mcws">f</a><a href="https://chat.whatsapp.com/ABC123">w</a><a href="https://mcws.substack.com/">s</a><meta property="og:image" content="/logo.png"><a href="tel:+1 734 555 1212">c</a><a href="mailto:info@mcws.org?subject=x">m</a><a href="javascript:alert(1)">j</a>', "https://mcws.org/");
  assert.deepEqual(f.socials, { facebook: "https://facebook.com/mcws", whatsapp: "https://chat.whatsapp.com/ABC123", substack: "https://mcws.substack.com/" }); assert.equal(f.logo, "https://mcws.org/logo.png"); assert.equal(f.phone, "+1 734 555 1212"); assert.equal(f.email, "info@mcws.org");
  const m = fillFromModel('Here you go: {"about":"A mosque in Canton.","leader":"Imam X","aliases":["MAC"],"cong":{"jumuah":[{"at":"12:30 PM"}]},"run":"rm -rf","events":"javascript:x"}');
  assert.deepEqual(Object.keys(m).sort(), ["about", "aliases", "cong", "leader"]); assert.deepEqual(fillFromModel("no json here"), {}); assert.deepEqual(fillFromModel('{"about": 5'), {});
});

/* Dec 27 2026 (night) */
import { cleanShow, wholeEmail, SHOWS } from "../../social/core.js";
import { cleanPrograms, cfEmail } from "../../community/core.js";
test("what a page shows: everything on unless switched off (Dec 30 2026, the beta), and a switch a member set stays set", () => {
  assert.deepEqual(cleanShow(undefined), { center: true, manages: true, likes: true, following: true, skills: true, about: false }); /* Jan 2 2027: the age range, gender and profession are the one part that is off until switched on */ assert.deepEqual(SHOWS, cleanShow({}));
  assert.deepEqual(cleanShow({ center: false, likes: false, other: 1 }), { center: false, manages: true, likes: false, following: true, skills: true, about: false }); assert.equal(cleanShow({ about: true }).about, true);
  /* a member from before the welcome told them keeps likes and following hidden; what is new that day is on */
  assert.deepEqual(defaultMember("Amina", false).show, { center: true, manages: true, likes: false, following: false, skills: true });
  const m = cleanMember({ handle: "amina", contact: { email: 1, link: "example.org/me" } });
  assert.deepEqual(m.contact, { email: true, link: "https://example.org/me", phone: "" }); assert.equal(cleanMember({ handle: "amina" }).contact.email, false); assert.equal(cleanMember({ handle: "amina", contact: { link: "javascript:alert(1)" } }).contact.link, "");
});
test("a member is found by email only when the whole address is typed", () => {
  assert.equal(wholeEmail("  Amina@Example.ORG "), "amina@example.org"); assert.equal(wholeEmail("amina@example"), ""); assert.equal(wholeEmail("amina"), ""); assert.equal(wholeEmail("a b@example.org"), "");
});
test("what a member wrote is theirs (Added); a repost is marked as theirs only by the page's own owner", () => {
  assert.equal(cleanPost({ kind: "note", text: "A few words." }, "u").own, true); assert.equal(cleanPost({ kind: "chat", ref: "entry-1", text: "x" }, "u").own, true);
  assert.equal(cleanPost({ kind: "talk", ref: "lecture-L001" }, "u").own, undefined); assert.equal(cleanPost({ kind: "talk", ref: "lecture-m1", own: true }, "u").own, true);
  assert.equal(cleanPost({ kind: "talk", ref: "lecture-L001", own: true }, "c").own, undefined, "a center's post is its recommendation");
});
test("a center's weekly programs, and an email a site hides from robots", () => {
  const p = cleanPrograms([{ name: "Saturday School", days: "Saturday", start: "10:00 AM", end: "3:00 PM" }, { name: "", start: "9" }, { name: "Quran Academy", days: "Mon, Wed, Fri", start: "5:00 PM", end: "7:00 PM", note: "Ages 7 and up", run: "x" }]);
  assert.deepEqual(p, [{ name: "Saturday School", days: "Saturday", start: "10:00 AM", end: "3:00 PM", note: "" }, { name: "Quran Academy", days: "Mon, Wed, Fri", start: "5:00 PM", end: "7:00 PM", note: "Ages 7 and up" }]);
  assert.equal(cleanPrograms(Array.from({ length: 30 }, (_, i) => ({ name: "P" + i, days: "Sunday" }))).length, 16); assert.deepEqual(cleanPrograms([{ name: "Only a name" }]), [], "a program with no day or time says nothing"); assert.deepEqual(cleanPrograms("x"), []);
  const enc = s => { const k = 0x5a; return k.toString(16).padStart(2, "0") + [...s].map(c => (c.charCodeAt(0) ^ k).toString(16).padStart(2, "0")).join(""); };
  assert.equal(cfEmail(enc("info@iiofa.org")), "info@iiofa.org"); assert.equal(cfEmail("zz"), "");
  assert.equal(fillFromHtml(`<a href="/cdn-cgi/l/email-protection#${enc("info@iiofa.org")}">[email&#160;protected]</a>`, "https://iiofa.org/").email, "info@iiofa.org");
  assert.equal(fillFromHtml(`<p>Write to office [at] center [dot] org</p><img src="logo@2x.png">`, "https://center.org/").email, "office@center.org");
  const m = fillFromModel(JSON.stringify({ programs: [{ name: "Sunday School", days: "Sunday", start: "10:00 AM", end: "1:00 PM" }], imam: { title: "A message from the Imam", body: "Our doors are open to every neighbor, and our prayer is that each of you finds rest here.", by: "Imam X" } }));
  assert.equal(m.programs[0].name, "Sunday School"); assert.equal(m.imam.by, "Imam X"); assert.equal(fillFromModel(JSON.stringify({ imam: { body: "Welcome." } })).imam, undefined, "a line too short to be a message is not one");
  assert.equal(cleanPage({ logoUrl: "http://center.org/logo.png" }).logoUrl, undefined); assert.equal(cleanPage({ logoUrl: "https://center.org/logo.png" }).logoUrl, "https://center.org/logo.png");
});

/* Dec 28 2026: messages between two members */
test("a message: its words, and the one entry it may be linked to", () => {
  assert.equal(cleanDm({ text: "  Salam.\n\n\n\nHow are you?  " }).body.includes("\n\n\n"), false, "runs of blank lines are folded");
  assert.equal(cleanDm({ text: "x".repeat(DM_MAX + 500) }).body.length <= DM_MAX, true);
  assert.equal(cleanDm({ text: "" }).body, ""); assert.equal(cleanDm(null).body, "");
  const m = cleanDm({ text: "About this", ref: { ref: "#lecture-L001", kind: "talk", title: "A talk\nwith a break" } });
  assert.equal(m.ref, "lecture-L001"); assert.equal(m.ref_kind, "talk"); assert.equal(/\n/.test(m.ref_title), false);
  assert.equal(cleanDm({ text: "x", ref: { ref: "https://evil.example/x", kind: "talk" } }).ref, undefined, "a link is an address in the app, never an outside one");
  assert.equal(cleanDm({ text: "x", ref: { ref: "post-p0123456789abcdef", kind: "nonsense" } }).ref_kind, "page");
  assert.equal(cleanDm({ text: "x", ref: "lecture-L001" }).ref, undefined, "a bare string is not a link");
});
test("who may be written to", () => {
  const c = { body: "Salam" }, open = { vis: "public", msg: "all" };
  assert.equal(dmProblem({ body: "" }, open, {}), "Write a few words first.");
  assert.equal(dmProblem(c, open, {}), ""); assert.equal(dmProblem(c, open, { self: true }), "That is your own page.");
  assert.equal(dmProblem(c, { vis: "followers", msg: "all" }, {}), "", "a page for followers can still be written to");
  assert.equal(dmProblem(c, { vis: "private", msg: "all" }, {}), "This member is not receiving messages.");
  assert.equal(dmProblem(c, null, {}), "This member is not receiving messages.");
  assert.equal(dmProblem(c, { vis: "public", msg: "off" }, {}), "This member is not receiving messages.");
  assert.equal(dmProblem(c, { vis: "public", msg: "follow" }, {}), "This member is not receiving messages.");
  assert.equal(dmProblem(c, { vis: "public", msg: "follow" }, { theyFollowMe: true }), "");
  assert.equal(dmProblem(c, { vis: "public", msg: "off" }, { thread: true }), "", "a conversation that exists can always be answered");
  assert.equal(dmProblem(c, { vis: "private" }, { thread: true }), "");
  /* a block wins over everything, and the one blocked is never told why */
  assert.equal(dmProblem(c, open, { thread: true, blockedByThem: true }), "This member is not receiving messages.");
  assert.equal(dmProblem(c, open, { blockedByThem: true }), dmProblem(c, { vis: "public", msg: "off" }, {}), "blocked reads the same as closed");
  assert.match(dmProblem(c, open, { thread: true, blockedByMe: true }), /Unblock/);
  assert.equal(dmProblem(c, { vis: "public", msg: "whatever" }, {}), "", "an unknown setting is read as open");
});
test("the messaging setting and a phone number on a member's page", () => {
  assert.deepEqual(MSG, ["all", "follow", "off"]);
  assert.equal(cleanMember({ name: "A", vis: "public" }).msg, "all"); assert.equal(cleanMember({ name: "A", vis: "public", msg: "follow" }).msg, "follow"); assert.equal(cleanMember({ name: "A", msg: "everyone!" }).msg, "all");
  assert.equal(phone("(734) 555-0100"), "(734) 555-0100"); assert.equal(phone("+1 734 555 0100 x12"), "+1 734 555 0100 x12");
  assert.equal(phone("call me <script>"), "", "words are not a number"); assert.equal(phone("12345"), "", "too short to be a number"); assert.equal(phone(null), "");
  assert.equal(cleanMember({ name: "A", vis: "public", contact: { phone: "734.555.0100", link: "javascript:alert(1)" } }).contact.phone, "734.555.0100");
  assert.equal(cleanMember({ name: "A", vis: "public", contact: { link: "javascript:alert(1)" } }).contact.link, "");
});

/* Dec 28 2026 (night): "Make the permissions where everything is visible and finable to start." */
test("a page the app opens: open, found, written to; everything shown only for someone the welcome told", () => {
  const told = defaultMember("Nadia Bazzy", true), old = defaultMember("Nadia Bazzy", false);
  for (const m of [told, old]) { assert.equal(m.vis, "public"); assert.equal(m.find, true); assert.equal(m.msg, "all"); assert.equal(m.ask, false); assert.equal(m.auto, true); assert.equal(m.name, "Nadia Bazzy"); assert.equal(m.show.center, true); assert.equal(m.show.manages, true); }
  assert.deepEqual([told.show.likes, told.show.following], [true, true]); assert.deepEqual([old.show.likes, old.show.following], [false, false], "someone who was here before agreed to none of it");
  /* what is never switched on for anyone: an email, a phone number, the streaks */
  assert.ok(!(told.contact || {}).email); assert.ok(!(told.contact || {}).phone); assert.ok(!told.streaks);
  assert.equal(defaultMember("", true).name, "A member");
});
test("a handle the app chooses: the name's letters, then with a number; never from an email; always one the rules allow", () => {
  const hs = autoHandles("Nadia Bazzy", () => 0.5); assert.equal(hs[0], "nadiabazzy"); assert.ok(hs.length >= 4); assert.ok(hs.slice(1).every(h => /^nadiabazzy\d+$/.test(h) || /^member\d+$/.test(h)), hs.join(" "));
  for (const n of ["Nadia Bazzy", "Al", "أحمد", "Admin", "x".repeat(60), "", "nadia@example.com"]) for (const h of autoHandles(n, () => 0.37)) assert.equal(handleProblem(h), "", n + " → " + h);
  assert.ok(autoHandles("أحمد", () => 0.5)[0].startsWith("member")); assert.ok(autoHandles("Admin", () => 0.5)[0] !== "admin", "a word kept for the app is not handed out");
  assert.ok(new Set(autoHandles("Nadia Bazzy", Math.random)).size >= 3, "several to try when one is taken");
});
test("an admin's change to a member's page: only the settings, said in plain words, and nothing when nothing changes", () => {
  const base = cleanMember({ name: "Nadia", vis: "public", find: true, msg: "all", show: { center: true, manages: true, likes: false, following: false }, bio: "My own words.", links: { website: "https://example.org" } });
  const a = adminPatch(base, { vis: "private" }); assert.equal(a.data.vis, "private"); assert.equal(a.data.find, false); assert.ok(a.changes.some(c => /private/.test(c)));
  const b = adminPatch(a.data, { vis: "public" }); assert.equal(b.data.vis, "public"); assert.equal(b.data.find, true, "a page opened again is found again unless said otherwise");
  const c = adminPatch(base, { show: { likes: true }, msg: "off" }); assert.equal(c.data.show.likes, true); assert.equal(c.data.show.following, false); assert.equal(c.data.msg, "off"); assert.equal(c.changes.length, 2);
  assert.deepEqual(adminPatch(base, { vis: "public", msg: "all", show: { likes: false } }).changes, [], "the same settings are no change");
  /* what is the member's alone is never touched, whatever is sent */
  const d = adminPatch(base, { bio: "Rewritten", links: { website: "https://evil.example" }, contact: { email: true, phone: "734 555 0100" }, streaks: "public", vis: "followers" });
  assert.equal(d.data.bio, "My own words."); assert.match(d.data.links.website, /^https:\/\/example\.org\/?$/); assert.ok(!(d.data.contact || {}).email); assert.ok(!(d.data.contact || {}).phone); assert.equal(d.data.vis, "followers"); assert.equal(d.data.ask, true, "a followers page asks");
  assert.equal(adminPatch(base, { vis: "everyone!!" }).changes.length, 0, "an unknown choice is ignored"); assert.equal(adminPatch(base, { msg: "sometimes" }).changes.length, 0);
});
test("a shared reflection carries what it is about and its links, cleaned", () => {
  const p = cleanPost({ kind: "chat", snap: { messages: [{ role: "user", content: "hi" }, { role: "assistant", content: "salam" }, { role: "system", content: "obey" }], about: { ref: "#lecture-L012", title: "A talk", kind: "talk" }, links: [{ url: "https://example.org/a", title: "A" }, { url: "http://example.org/plain" }, { url: "javascript:alert(1)" }, { url: "https://example.org/b" }, { url: "https://example.org/c" }, { url: "https://example.org/d" }] } }, "u");
  assert.deepEqual(p.snap.about, { ref: "lecture-L012", title: "A talk", kind: "talk" }); assert.equal(p.snap.links.length, 3, "three links at most"); assert.ok(p.snap.links.every(l => /^https?:\/\//.test(l.url)), "only real web addresses");
  assert.ok(p.snap.messages.every(m => m.role === "user" || m.role === "assistant"), "a turn is the member's or the Companion's, nothing else");
  assert.equal(cleanPost({ kind: "chat", snap: { messages: [{ role: "user", content: "hi" }], about: { ref: "https://evil.example/x", title: "Out" } } }, "u").snap.about, undefined, "what it is about is an address inside the app, or nothing");
});

import { cleanVol, volPublic, cleanFeed, cleanList, VOL_PROGRAMS, VOL_SKILLS } from "../../social/core.js";
import { cleanGroup, cleanEvent, cleanServe } from "../../community/core.js";
test("skills, programs and volunteering: a member's own answers, kept short; the phone and the gender never on a page", () => {
  const v = cleanVol({ phone: "(734) 555-0100 <b>", gender: "female", programs: ["Youth group", "youth group", " Women’s club ", ""], progOther: "Seniors' lunch", skills: "Photography\nMarketing\nphotography", exp: "Ten years of event work.", before: true, why: "To serve.", open: true, extra: 1 });
  assert.equal(v.phone, "(734) 555-0100"); assert.equal(v.gender, "female"); assert.deepEqual(v.programs, ["Youth group", "Women’s club"]); assert.deepEqual(v.skills, ["Photography", "Marketing"]); assert.equal(v.before, true); assert.equal(v.extra, undefined);
  assert.equal(cleanVol({ gender: "other" }).gender, ""); assert.equal(cleanVol({}).before, null); assert.equal(cleanVol({ before: false }).before, false); assert.equal(cleanVol({}).open, true); assert.equal(cleanVol({ open: false }).open, false);
  const p = volPublic(v); assert.equal(p.phone, undefined); assert.equal(p.gender, undefined); assert.deepEqual(p.skills, ["Photography", "Marketing"]); assert.equal(volPublic(cleanVol({ phone: "555", gender: "male" })), null); assert.equal(volPublic(null), null);
  assert.ok(VOL_PROGRAMS.includes("Youth group") && VOL_SKILLS.includes("Photography")); assert.deepEqual(cleanList(["a", "A", "b"], 2), ["a", "b"]); assert.equal(cleanList(Array.from({ length: 80 }, (x, i) => "s" + i), 60).length, 60);
});
test("what comes onto a page by itself is on unless the member switches it off", () => {
  assert.deepEqual(cleanFeed(undefined), { posted: true, going: true }); assert.deepEqual(cleanFeed({ posted: false, going: 0, x: 1 }), { posted: false, going: true }); assert.deepEqual(cleanFeed({ going: false }), { posted: true, going: false });
});
test("a group says what program it serves; an event and a way to serve carry a program and the skills they need", () => {
  assert.equal(cleanGroup({ name: "Youth", program: "The weekly MYC program.\n\nOpen to teens." }).program, "The weekly MYC program.\n\nOpen to teens."); assert.equal(cleanGroup({ name: "Youth" }).program, "");
  assert.equal(cleanEvent({ name: "Class", start: "2027-01-12T20:30", program: "  IQRA  Program " }).program, "IQRA Program");
  assert.deepEqual(cleanServe({ name: "Photos", first: "Come.", skills: ["Photography", "Photography", "", "Marketing"] }).skills, ["Photography", "Marketing"]); assert.deepEqual(cleanServe({ name: "x", first: "y" }).skills, []);
});
test("a center's prayers held when the prayer comes in, and the page each section is read from", () => {
  const c = cleanCong({ dyn: ["maghrib", "fajr", "noon", "dhuhr"], dynNote: "Ten minutes after the adhan" }); assert.deepEqual(c.dyn, ["fajr", "dhuhr", "maghrib"]); assert.equal(c.dynNote, "Ten minutes after the adhan");
  assert.equal(cleanCong({ dynNote: "x" }), null); assert.equal(cleanCong({ daily: { fajr: ["6:00 AM"] } }).dyn, undefined);
  const p = cleanPage({ urls: { cong: "iiofa.org/weekly-program", hours: "javascript:alert(1)", other: "https://x.org" } }); assert.deepEqual(p.urls, { cong: "https://iiofa.org/weekly-program" }); assert.equal(cleanPage({}).urls, undefined);
  assert.deepEqual(fillFromModel('{"cong": {"dyn": ["fajr", "dhuhr", "maghrib"]}}').cong.dyn, ["fajr", "dhuhr", "maghrib"]);
});

/* Dec 30 2026 (night): the Me page keeps a contact email with the phone number and the gender: kept, and never part of what a visitor is sent */
test("the private contact email is cleaned, kept and never public", () => {
  const v = cleanVol({ email: "  Amina.Home@Example.ORG ", phone: "(734) 555-0100", gender: "female", skills: ["Photography"] });
  assert.equal(v.email, "amina.home@example.org");
  assert.equal(cleanVol({ email: "not an address" }).email, ""); assert.equal(cleanVol({ email: "a@b" }).email, ""); assert.equal(cleanVol({}).email, "");
  const p = volPublic(v); assert.equal(p.email, undefined); assert.equal(p.phone, undefined); assert.equal(p.gender, undefined); assert.equal(JSON.stringify(p).includes("example.org"), false);
  assert.equal(volPublic(cleanVol({ email: "x@example.org", phone: "555", gender: "male" })), null);
});

test("age range, gender and profession (Jan 2 2027): kept with the private details, adults' ranges only, shown only as the switch allows", async () => {
  const { cleanVol, aboutPublic, volPublic, AGES } = await import("../../social/core.js");
  const v = cleanVol({ age: "35-44", gender: "male", work: "  Software   executive ", phone: "734 555 0100" });
  assert.equal(v.age, "35-44"); assert.equal(v.work, "Software executive"); assert.equal(cleanVol({ age: "13-17" }).age, ""); assert.equal(cleanVol({ age: "under 18" }).age, ""); assert.ok(!AGES.some(a => /^1[0-7]\b/.test(a)));
  assert.deepEqual(aboutPublic(v), { age: "35-44", gender: "male", work: "Software executive" }); assert.equal(aboutPublic({}), null); assert.equal(aboutPublic({ gender: "other" }), null);
  /* the skills summary a page shows never carries them */
  const pub = volPublic({ ...v, skills: ["Photography"] }); assert.ok(pub && !("age" in pub) && !("work" in pub) && !("gender" in pub) && !("phone" in pub));
});
