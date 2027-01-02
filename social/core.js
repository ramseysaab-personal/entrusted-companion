/* Social: the rules, with nothing that touches the database (Dec 27 2026).
   Ramsey: "Let's expand on our architecture of the users in the system… This is evolving into almost a social network site with an AI
   companion to bring you closer to God… allow a user to create a user handle like YouTube or Substack… Allow a User to have a profile that
   is visible to the followers of the user or publicly if they choose… Make it easy for them to take an existing chat or a talk and share
   it publicly on their profile… allowing them to choose whether or not they allow others to chat and engage with it… they'll be able to
   see the statistics against it… A center can also be a publisher… one page can have several managers; one person can manage several
   pages… an 'Acting as' selector."

   The design, in one paragraph. One account per person. A PAGE is something an account speaks as: the member's own page (u:<user id>),
   a center's (c:<center ID>), or a speaker's, organization's or channel's (w:<ID>). Who may speak as a page is decided where it always
   was: a center's admins (app_center_admins), an approved request to manage (app_profile_claims), and nobody else; an Entrusted admin
   may act for any page as Entrusted staff. A POST is one thing a page shares: a talk, a prayer, a practice, an event, a person or a
   channel, a verse, a page of the app, a reflection of the member's own, or a few words. A page's post about something that is not its
   own is its RECOMMENDATION. Every post has an audience chosen by its author, and a rule for replies.

   What never changes because of any of this:
     - nothing is shared by itself. Reading, listening, praying, saving, liking and attending stay private; a post exists only because its
       author pressed Share, saw exactly what would be shown, and chose who sees it;
     - a journal entry or a conversation with the Companion is shared only as a copy made at that moment, of the part the member chose;
       what they write afterwards is not in it, a picture is never in it, and removing the post removes the copy;
     - numbers (views, likes, replies, followers) are shown to the author and to a page's managers, never to anyone else, and never as a
       rank, a score or a measure of a person;
     - a manager sees how a page's posts did, never who read, liked or opened anything;
     - affiliation is not permission: being credited on a talk, speaking at a center or being followed gives no right over a page. */
export const tidy = (v, n) => String(v == null ? "" : v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").replace(/[ \t]+/g, " ").trim().slice(0, n);
export const line = (v, n) => tidy(v, n).replace(/\s+/g, " ");
export function paras(v, n, max) { return String(v == null ? "" : v).replace(/\r/g, "").split(/\n\s*\n+/).map(p => tidy(p.replace(/\n/g, " "), max)).filter(Boolean).slice(0, n).join("\n\n"); }
export function url(v) { const s = String(v == null ? "" : v).trim().slice(0, 500); if (!s) return ""; try { const u = new URL(/^[a-z][a-z0-9+.-]*:/i.test(s) ? s : "https://" + s); return /^https?:$/.test(u.protocol) && u.hostname.includes(".") ? u.href : ""; } catch (e) { return ""; } }

/* ---- a handle: how a member is found and linked to (@name), like YouTube's or Substack's ---- */
export const RESERVED = ["admin", "administrator", "entrusted", "entrustedliving", "support", "help", "official", "team", "staff", "moderator", "system", "companion", "api", "www", "about", "me", "you", "null", "undefined", "everyone", "anonymous", "member", "allah", "god", "prophet", "muhammad", "quran"];
export const cleanHandle = v => String(v == null ? "" : v).trim().replace(/^@+/, "").toLowerCase();
export function handleProblem(h) {
  if (!h) return "Choose a handle.";
  if (h.length < 3) return "A handle has at least three letters."; if (h.length > 24) return "A handle has at most 24 letters.";
  if (!/^[a-z0-9_]+$/.test(h)) return "Use letters, numbers and the underscore only.";
  if (!/[a-z]/.test(h)) return "A handle needs at least one letter.";
  if (RESERVED.includes(h) || /^(entrusted|admin)/.test(h)) return "That handle is kept for the app. Choose another.";
  return "";
}
export const VIS = ["private", "followers", "public"];          /* who may open a member's page: nobody; the followers they accepted; everyone on Entrusted */
export const AUD = ["me", "followers", "public"];                /* who may see one post */
export const REPLIES = ["off", "private", "open"];               /* no replies; a reply goes to the author alone; replies are shown under the post */
export const LINKS = ["website", "youtube", "substack", "instagram", "facebook", "x", "tiktok", "linkedin", "telegram"];
const img = v => (/^[a-f0-9-]{36}$/.test(String(v || "")) ? String(v) : "");
export const phone = v => { const t = String(v == null ? "" : v).replace(/[^\d+() .\-x]/gi, "").replace(/\s+/g, " ").trim().slice(0, 30); return t.replace(/\D/g, "").length >= 7 ? t : ""; };
export function cleanMember(b) {
  b = b || {}; const links = {}; for (const k of LINKS) { const u = url((b.links || {})[k]); if (u) links[k] = u; }
  const vis = VIS.includes(b.vis) ? b.vis : "private", st = ["followers", "public"].includes(b.streaks) ? b.streaks : "";
  return { name: line(b.name, 60), bio: paras(b.bio, 2, 400), pic: img(b.pic), links, vis,
    /* a page for followers only is one whose followers were accepted one by one; an open page may still ask */
    ask: vis === "followers" ? true : !!b.ask,
    streaks: vis === "private" ? "" : st === "public" && vis !== "public" ? "followers" : st,   /* the member's own streaks on their page: off unless they turn it on, and never wider than the page itself */
    find: vis !== "private" && b.find !== false,                                                 /* whether a search by name finds this page */
    replies: REPLIES.includes(b.replies) ? b.replies : "private",
    /* Dec 27 2026 (night). What else a page shows, each the member's own switch. Their primary center and the pages they manage are on the
       page unless switched off ("Primary Religious Center… Admin'd Centers… as links"); what they liked and who they follow are on it only
       once they switch them on ("others may view if they allowed those permissions"). A private page shows nothing whatever these say. */
    show: cleanShow(b.show),
    /* how to reach them: their account's email only if they tick it, and one link ("allow an email to be visible only if the user allows it.
       And one website or social media link for the contact") */
    contact: { email: !!(b.contact && b.contact.email), link: url(b.contact && b.contact.link), phone: phone(b.contact && b.contact.phone) },   /* Dec 28 2026: and a number, only if they type one ("full contact page with numbers and links") */
    /* Dec 28 2026: who may send this member a message. Anyone on Entrusted unless they narrow it. */
    msg: MSG.includes(b.msg) ? b.msg : "all" };
}

/* ---- messages between two members (Dec 28 2026: "a very simple, basic messaging system, one user to the next") ----
   One thread for each pair of members, and one between a member and the Entrusted team. A message is plain text; it may point at one thing in
   the app (a talk, an event, a post…), kept as an address and a title, never as a copy of it. What a message says is the sender's own words to
   one person: it is never shown on a page, never counted, and never read to the model. */
export const MSG = ["all", "follow", "off"];        /* everyone on Entrusted; only people this member follows; nobody */
export const DM_MAX = 2000;
export function cleanDm(b) {
  b = b || {}; const body = tidy(String(b.text == null ? "" : b.text).replace(/\r\n?/g, "\n").replace(/\n{3,}/g, "\n\n"), DM_MAX), r = b.ref && typeof b.ref === "object" ? b.ref : null, ref = r ? cleanRef(r.ref) : "";
  return { body, ...(ref ? { ref, ref_kind: KINDS.concat(["post"]).includes(r.kind) ? r.kind : "page", ref_title: line(r.title, 160) } : {}) };
}
/* May `from` write to `to`? `to` is the other member's page data (or null when they have none), `x` what is known between the two. */
export function dmProblem(c, to, x) {
  x = x || {};
  if (!c.body) return "Write a few words first.";
  if (x.self) return "That is your own page.";
  if (x.blockedByThem) return "This member is not receiving messages.";          /* never says why */
  if (x.blockedByMe) return "You blocked this member. Unblock them to write to them.";
  if (x.thread) return "";                                                        /* a thread that exists can always be answered */
  if (!to || to.vis === "private") return "This member is not receiving messages.";
  const m = MSG.includes(to.msg) ? to.msg : "all";
  if (m === "off" || (m === "follow" && !x.theyFollowMe)) return "This member is not receiving messages.";
  return "";
}
/* Dec 30 2026 (Ramsey: "For now, as part of this beta test, have the user settings by default automatically come into the feed that they can
   go back and uncheck"): what a member is going to and serving, and their skills and programs, are on a page unless switched off; so are
   likes and who they follow for a page with no word of its own on them. A switch a member's row already holds stays as it is. */
export const SHOWS = { center: true, manages: true, likes: true, following: true, skills: true, about: false };
/* Jan 1 2027 (night). Ramsey: "The gender and age and profession is so important when building a practice plan for them… The age and gender won't
   be visible on their profile unless they turn the setting on. By default it won't be." An age range (adults only: the app asks nobody to
   say they are under eighteen), the gender kept since Dec 30, and a profession in the member's own words. `about` is off until they switch it on. */
export const AGES = ["18-24", "25-34", "35-44", "45-54", "55-64", "65+"];
export function aboutPublic(v) { if (!v || typeof v !== "object") return null; const o = { ...(AGES.includes(v.age) ? { age: v.age } : {}), ...(["female", "male"].includes(v.gender) ? { gender: v.gender } : {}), ...(v.work ? { work: String(v.work).slice(0, 80) } : {}) }; return Object.keys(o).length ? o : null; }
/* Dec 28 2026 (night). Ramsey: "I know you locked it down by default. Make the permissions where everything is visible and findable to start.
   During onboarding, just let the user know they can be visible and their posts can be shared with everything turned on. And they can turn
   them off with a link." A page is now made for a member without their choosing a handle first: open to every member, found by name, written
   to by anyone. `full` is a member the welcome has just told (what they liked and who they follow are on too). Someone who was a member before
   that night and never made a page gets the page, but what they liked and who they followed while those were private stay off until they
   switch them on. A row that exists is never changed by this: what a member chose stays chosen. An email, a phone number and streaks are
   never on by default: they are added, not switched. */
export function defaultMember(name, full) {
  /* an account with no name gets a plain one, never anything taken from its email */
  return { name: line(name, 60) || "A member", bio: "", pic: "", links: {}, vis: "public", ask: false, streaks: "", find: true, replies: "private",
    show: { center: true, manages: true, likes: !!full, following: !!full, skills: true }, contact: { email: false, link: "", phone: "" }, msg: "all", auto: true };
}
/* handles to try for a name: the name's own letters, then the same with a number. Never from an email address. */
export function autoHandles(name, rnd) {
  rnd = rnd || (() => Math.random());
  let base = String(name == null ? "" : name).normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 18);
  if (base.length < 3 || !/[a-z]/.test(base) || handleProblem(base)) base = "member";
  const out = base === "member" ? [] : [base];
  for (let i = 0; i < 12; i++) out.push((base + String(Math.floor(rnd() * (i < 6 ? 900 : 90000)) + (i < 6 ? 100 : 10000))).slice(0, 24));
  return out.filter(h => !handleProblem(h));
}
/* what an Entrusted admin may change on a member's page, for support ("I need to be able to find every Member user and change their
   permissions and settings for support purposes"): who can open it, whether it is found, who may write, what it shows, and its name. Never
   its words, its posts, its picture or its contact details. Returns the new data and, in plain words, what changed. */
const VIS_WORD = { private: "nobody (private)", followers: "followers they accept", public: "everyone on Entrusted" }, MSG_WORD = { all: "any member", follow: "only people they follow", off: "nobody" };
const SHOW_WORD = { center: "their primary center", manages: "the pages they manage", likes: "what they liked", following: "who they follow", skills: "their skills and programs", about: "their age range, gender and profession" };
export function adminPatch(data, b) {
  const d = { ...defaultMember("", false), ...(data || {}) }, was = { ...d, show: cleanShow(d.show) }, out = { ...d, show: { ...was.show } }, changes = []; b = b || {};
  if (VIS.includes(b.vis) && b.vis !== was.vis) { out.vis = b.vis; changes.push(`who can open the page: ${VIS_WORD[b.vis]}`); if (was.vis === "private" && typeof b.find !== "boolean") out.find = true; /* a page that opens is found, unless said otherwise */ }
  if (typeof b.find === "boolean" && b.find !== (was.find !== false)) { out.find = b.find; changes.push(b.find ? "found by name in Search" : "not found by name in Search"); }
  if (typeof b.ask === "boolean" && b.ask !== !!was.ask) { out.ask = b.ask; changes.push(b.ask ? "a follow asks first" : "anyone may follow"); }
  if (MSG.includes(b.msg) && b.msg !== (was.msg || "all")) { out.msg = b.msg; changes.push(`who may write: ${MSG_WORD[b.msg]}`); }
  if (b.show && typeof b.show === "object") for (const k of Object.keys(SHOWS)) if (typeof b.show[k] === "boolean" && b.show[k] !== was.show[k]) { out.show[k] = b.show[k]; changes.push(`${SHOW_WORD[k]}: ${b.show[k] ? "shown" : "hidden"}`); }
  if (typeof b.name === "string" && line(b.name, 60) && line(b.name, 60) !== was.name) { out.name = line(b.name, 60); changes.push("the name on the page"); }
  /* the same rules a member's own save keeps */
  if (out.vis === "followers") out.ask = true; if (out.vis === "private") { out.streaks = ""; out.find = false; } else if (out.streaks === "public" && out.vis !== "public") out.streaks = "followers";
  return { data: out, changes };
}
export function cleanShow(v) { v = v && typeof v === "object" ? v : {}; const o = {}; for (const k of Object.keys(SHOWS)) o[k] = typeof v[k] === "boolean" ? v[k] : SHOWS[k]; return o; }
/* ---- skills, programs and volunteering (Dec 30 2026) ----
   Ramsey: "Let's build in capabilities to assign skills to a person… we can match volunteerism and serve." "We can build a separate database
   that we can manage the programs and skills related to the user. We can set that up in the admin and have an 'Other'." The two lists are
   the Entrusted admins' (app_settings); these are what the app begins with. A member's own answers are theirs: the phone number and the
   gender are never put on their page; the rest is on it only while they show it. */
export const VOL_PROGRAMS = ["Youth group", "Qur’anic study", "Kids’ programs", "Women’s club", "Interfaith programs"];
export const VOL_SKILLS = ["Marketing", "Event planning", "Fundraising", "Graphic design", "Social media", "Facilities or maintenance", "Audio and video", "Photography", "Open to helping where needed"];
export const cleanList = (v, max, len) => { const out = []; for (const x of Array.isArray(v) ? v : String(v == null ? "" : v).split(/\n/)) { const t = line(x, len || 60); if (t && !out.some(y => y.toLowerCase() === t.toLowerCase())) out.push(t); if (out.length >= (max || 40)) break; } return out; };
export function cleanVol(b) {
  b = b || {};
  /* Dec 30 2026 (night): a contact email of the member's own, kept with the phone number and the gender: for the member alone, never sent to anyone else */
  return { phone: phone(b.phone), gender: ["female", "male"].includes(b.gender) ? b.gender : "", email: wholeEmail(b.email), age: AGES.includes(b.age) ? b.age : "", work: line(b.work, 80), programs: cleanList(b.programs, 20), progOther: line(b.progOther, 160), skills: cleanList(b.skills, 30), skillOther: line(b.skillOther, 160),
    exp: paras(b.exp, 3, 600), before: b.before === true ? true : b.before === false ? false : null, why: paras(b.why, 3, 600), open: b.open !== false };
}
/* what of it a page shows to others: never the phone number, the gender or the email */
export function volPublic(v) { if (!v || typeof v !== "object") return null; const o = { programs: v.programs || [], progOther: v.progOther || "", skills: v.skills || [], skillOther: v.skillOther || "", exp: v.exp || "", before: v.before == null ? null : !!v.before, why: v.why || "", open: v.open !== false }; return o.programs.length || o.progOther || o.skills.length || o.skillOther || o.exp || o.why ? o : null; }
/* what comes onto a page by itself: what a member adds, and what they are going to or serving. On unless they switch it off. */
export function cleanFeed(b) { b = b && typeof b === "object" ? b : {}; return { posted: b.posted !== false, going: b.going !== false }; }
/* an email typed whole into a search: the only way a search by email finds anyone (never a part of one) */
export const wholeEmail = v => { const s = String(v == null ? "" : v).trim().toLowerCase(); return /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/.test(s) && s.length <= 160 ? s : ""; };
/* the streak numbers a member chose to show: three small whole numbers and a day, sent by their own device */
export function cleanStreaks(b) { b = b || {}; const n = v => Math.max(0, Math.min(99999, Math.floor(+v || 0))); return { q: n(b.q), s: n(b.s), r: n(b.r), beads: n(b.beads), at: /^\d{4}-\d\d-\d\d$/.test(b.at || "") ? b.at : "" }; }

/* ---- pages and who may speak as one ---- */
export const pageKind = k => (/^u:[\w.:|-]{1,80}$/.test(k || "") ? "u" : /^c:[\w.:-]{1,60}$/.test(k || "") ? "c" : /^w:[\w.:-]{1,60}$/.test(k || "") ? "w" : "");
/* user: { id, admin }; mine: the page keys this account manages (its centers as c:…, its approved profiles as w:…) */
export function canActAs(user, key, mine) { const k = pageKind(key); if (!user || !k) return false; if (k === "u") return key === "u:" + user.id; return !!user.admin || (mine || []).includes(key); }

/* ---- a post ---- */
export const KINDS = ["talk", "prayer", "practice", "event", "who", "center", "verse", "book", "page", "chat", "note", "cause", "serve"]; /* Dec 28 2026: a cause to give to and a way to serve can be reposted too */
/* where a post points inside the app: a route's hash, never an outside address (a member's own talk travels as lecture-from-<code>) */
export const cleanRef = v => { const s = String(v == null ? "" : v).replace(/^#/, ""); return /^[\w.:~|%-]{1,1800}$/.test(s) ? s : ""; };
export function cleanPost(b, kindOfPage) {
  b = b || {}; const kind = KINDS.includes(b.kind) ? b.kind : "", ref = cleanRef(b.ref);
  const snap = b.snap && typeof b.snap === "object" ? b.snap : {}, out = { kind, ref, title: line(b.title, 160), text: paras(b.text, 6, 1200), sub: line(b.sub, 200), label: line(b.label, 140) };
  if ((b.own === true || kind === "chat" || kind === "note") && kindOfPage === "u") out.own = true;   /* something the member added themselves (their own talk, prayer, practice or event): it is listed under Added, the rest under Reposts */
  /* a copy of a conversation or a reflection, made when it was shared: the turns the member chose, as plain text. No picture, ever. */
  if (kind === "chat") { const ms = (Array.isArray(snap.messages) ? snap.messages : []).slice(0, 40).map(m => ({ role: m && m.role === "user" ? "user" : "assistant", content: String((m && m.content) || "").replace(/\[\[[^\]]*\]\]/g, "").slice(0, 6000).trim() })).filter(m => m.content); if (ms.length) out.snap = { messages: ms };
    /* Dec 28 2026 (night): "assume a user will share the entire conversation including the base Talks, Pages, and links the chat is associated
       with." What the conversation was started from is kept as an address in the app and its name; a link the member put in the entry as its
       address and its name. Never a copy of either, and never a picture. */
    const ab = snap.about && typeof snap.about === "object" ? snap.about : null, ar = ab ? cleanRef(ab.ref) : ""; if (out.snap && ar) out.snap.about = { ref: ar, title: line(ab.title, 160), kind: KINDS.includes(ab.kind) ? ab.kind : "page" };
    const ls = (Array.isArray(snap.links) ? snap.links : []).map(x => ({ url: url(x && x.url), title: line(x && x.title, 140) })).filter(x => x.url).slice(0, 3); if (out.snap && ls.length) out.snap.links = ls; }
  if (kind === "verse") { const en = paras(snap.en, 3, 1500), ar = tidy(snap.ar, 2500); if (en || ar) out.snap = { en, ar, src: line(snap.src, 80) }; }
  if (kind === "book") { const q = paras(snap.q, 2, 700); if (q) out.snap = { q }; }
  /* a page speaks to everyone; a member chooses */
  out.aud = kindOfPage === "u" ? (AUD.includes(b.aud) ? b.aud : "followers") : "public";
  out.replies = kindOfPage === "u" ? (REPLIES.includes(b.replies) ? b.replies : "private") : "off";
  out.notify = kindOfPage === "u" && b.notify !== false && out.aud !== "me";
  return out;
}
export function postProblem(p) {
  if (!p.kind) return "Choose what to share.";
  if (p.kind === "note") return p.text ? "" : "Write a few words to share.";
  if (p.kind === "chat") return p.snap ? "" : "There is nothing in this reflection to share yet.";
  return p.ref ? "" : "This page can’t be shared.";
}
/* may this viewer see this post?  post: { aud, hidden }, author: { vis }, rel: { self, follows, admin } */
export function canSee(post, author, rel) {
  rel = rel || {}; if (rel.self) return true; if (post.hidden) return !!rel.admin; if (rel.admin) return true;
  if (!author || post.aud === "me") return false;
  if (post.aud === "public") return author.vis === "public" || (author.vis === "followers" && !!rel.follows);
  return author.vis !== "private" && !!rel.follows;   /* followers */
}
/* may this viewer open this member's page at all? */
export function canOpen(author, rel) { rel = rel || {}; if (rel.self || rel.admin) return true; if (!author) return false; return author.vis === "public" || (author.vis === "followers" && !!rel.follows); }
export const cleanReply = v => paras(v, 3, 800);
/* a recommendation is found again by what it points to: the same thing recommended twice by one page is one post */
export const recKey = (page, kind, ref) => page + "|" + kind + "|" + ref;

/* ---- Dec 29 2026: what an Entrusted admin may do to an account from the Members page ("Making someone an admin, or deleting or suspending
   an account, from the Members page"). Rules, for Ramsey to confirm: nobody changes their own account here; an owner of the app (an address
   in ADMIN_EMAILS) is never changed from the app; making or removing an admin, and deleting an account, are for an owner when the app has
   owners set; a deletion needs the member's email typed out. Pausing and resuming: any Entrusted admin. ---- */
export const ACCOUNT_ACTS = ["admin", "member", "pause", "resume", "delete"];
export function accountProblem(act, actor, target, owners, confirm) {
  owners = (owners || []).map(e => String(e).toLowerCase()); const own = e => !!e && owners.includes(String(e).toLowerCase());
  if (!ACCOUNT_ACTS.includes(act)) return "That is not something this page can do.";
  if (!target) return "This member is not here anymore.";
  if (!actor || actor.id === target.id) return "This is your own account. Another admin has to change it.";
  if (own(target.email)) return "This account is one of the app’s owners, set in the app’s own settings. It cannot be changed from here.";
  if ((act === "admin" || act === "member" || act === "delete") && owners.length && !own(actor.email)) return "Only an owner of the app can do this.";
  if (act === "delete") { const want = String(target.email || "DELETE").trim().toLowerCase(); if (String(confirm || "").trim().toLowerCase() !== want) return target.email ? "Type the member’s email exactly to delete the account." : "Type DELETE to delete the account."; }
  return "";
}
export const accountCan = (actor, target, owners) => { owners = (owners || []).map(e => String(e).toLowerCase()); const own = e => !!e && owners.includes(String(e).toLowerCase()), self = !!actor && !!target && actor.id === target.id, fixed = !!target && own(target.email), top = !owners.length || own(actor && actor.email);
  return { self, owner: fixed, pause: !self && !fixed, role: !self && !fixed && top, del: !self && !fixed && top }; };
