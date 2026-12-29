/* ---------- people and channels to find and follow, a recommended order, live streams, the admins' review (Dec 24 2026) ----------
   Ramsey: "I want users to be able to search Talks, subscribe to and be notified of scholars, influencers and channels in the app. I want
   them to be able to filter by key influencer, channel too in the talk entries and prayer entries."
   The rules are the master sheet's (tabs Follow Implementation and Follow Schema, v1.0): stable IDs (C… a person or an organization, SC… a
   platform account); a credit must be verified to count; following is a preference inside Entrusted, never a YouTube subscription, never
   an endorsement; a notice says "New in Entrusted", never "just uploaded"; nothing is announced for what was already here.

   data/follow.json (src/build_follow.py)   who: the identities; chan: the channels; credits: { talk id: [[target id, role]] }
   FOLS                                      what this member follows and what is new for them (the server's /api/follows);
                                             without a server (the Claude preview) follows are kept on the profile and nothing is announced
   Pages: #who-<id> a person's, an organization's or a channel's page; #following what I follow and what is new.
   No logic by the member's religion; no count of who follows whom is shown to anyone. */
var FOL = null, FOL_BUSY = null, FOLS = { mine: null, news: [], unread: 0, credits: {}, at: 0, open: "" };
function folLoad() {
  if (FOL) return Promise.resolve(FOL); if (FOL_BUSY) return FOL_BUSY;
  return (FOL_BUSY = fetch("data/follow.json").then(r => r.json()).then(d => { FOL = d; FOL_BUSY = null; if (S.loaded && /^(who-|following$|lectures|lecture-|search|remember$|prayers-|practices$)/.test(route())) render(); return d; }).catch(() => { FOL_BUSY = null; FOL = { who: [], chan: [], credits: {} }; return FOL; }));
}
function folMineLoad(force) {
  const P = window.APP_PLATFORM; if (!P || !P.api) return Promise.resolve(); if (!force && Date.now() - FOLS.at < 60e3) return Promise.resolve(); FOLS.at = Date.now();
  return P.api("GET", "/api/follows").then(d => { if (!d) return; const was = JSON.stringify([FOLS.mine, FOLS.unread, FOLS.credits]); FOLS.mine = d.follows || []; FOLS.news = d.news || []; FOLS.unread = d.unread || 0; FOLS.credits = d.credits || {};
    /* names that came with members' published talks: each has a page from then on */
    if (JSON.stringify(d.names || []) !== JSON.stringify(FOLS.names || [])) { FOLS.names = d.names || []; if (FOL) FOL._all = null; }
    if (was !== JSON.stringify([FOLS.mine, FOLS.unread, FOLS.credits]) && /^(who-|following$|lectures|lecture-|remember$|prayers-|practices$)/.test(route())) render(); }).catch(() => {});
}
/* case, accents, punctuation and the Arabic letter variants set aside, for matching only (the same as follows/core.js) */
var folNorm = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f\u064b-\u065f\u0670]/g, "").toLowerCase().replace(/[ʿʾ’'`´]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/ـ/g, "").replace(/[^a-z0-9\u0600-\u06ff]+/g, " ").trim();
var FOL_KIND = { person: ["Person", "mic"], org: ["Organization", "people"], channel: ["Channel", "tv"] };
function folAll() { if (!FOL) return []; const have = new Set(FOL.who.map(w => w.id));
  return (FOL._all = FOL._all || FOL.who.concat((FOLS.names || []).filter(g => !have.has(g.id)).map(g => ({ ...g, aliases: [], listed: 1 }))).filter(w => w.follow !== false).map(w => ({ ...w, kind: w.type === "org" ? "org" : "person" })).concat(FOL.chan.filter(c => c.follow !== false).map(c => ({ ...c, kind: "channel", aliases: [] })))).filter(w => typeof rgGone !== "function" || !rgGone("w:" + w.id) || rgAdmin()); /* a page taken out at its owner's request is not listed, linked or searched */ }
/* a name in a talk's byline, as a way to that person's or publisher's page (Dec 26 2026: "the publisher… and speaker… isn't clickable.
   Both should be clickable"). The page is the one credited on this talk whose name stands in the text; with none, the text is plain. */
var FOL_TITLE = /^((dr|sh|shaykh|sheikh|shaikh|ustadh|ustadha|mufti|prof|professor|imam|sayyid|sayed|mawlana|maulana|allamah|mr|mrs|ms)\.?\s+)+/;
function folLinked(l, text) {
  if (!FOL || !text) return esc(text || ""); const k = " " + folNorm(text) + " ";
  const hit = folCredits(l).map(c => folGet(c[0])).filter(Boolean).find(t => [t.name, String(t.name).split(" — ")[0]].concat(t.aliases || []).some(n => { const x = folNorm(n).replace(FOL_TITLE, ""); return x.length > 1 && k.includes(" " + x + " "); }));
  return hit ? `<a class="byl" href="#who-${esc(hit.id)}" data-who="${esc(hit.id)}">${esc(text)}</a>` : esc(text);
}
function folByline(l, extra) { if (!FOL) folLoad(); return [(l.by || []).map(b => folLinked(l, b)).join(", "), extra ? esc(extra) : "", l.pub && !(l.by || []).includes(l.pub) ? folLinked(l, l.pub) : ""].filter(Boolean).join(" · "); }
var folGet = id => folAll().find(t => t.id === String(id)) || null;
var folIcon = k => (typeof IC !== "undefined" && IC[FOL_KIND[k][1]] ? FOL_KIND[k][1] : "heart");
/* every word typed must be found in one of its names: the name shown, the older label, an alias, a handle. Never a fuzzy guess, never two people merged. */
function folFind(q) {
  const ws = folNorm(q).split(" ").filter(Boolean); if (!ws.length || !FOL) return [];
  const hit = t => [t.name].concat(t.aliases || []).some(n => { const x = folNorm(n); return ws.every(w => x.includes(w)); });
  return folAll().filter(hit);
}
/* who is credited on a talk: the sheet's verified credits, an admin's on a member's published talk, and a live stream's own creators */
var folCredits = l => (!l ? [] : ((FOL && FOL.credits[l.id]) || []).concat(FOLS.credits[l.id] || []).concat((l.cr || []).map(c => [c, "Speaker"])));
var folHas = (l, id) => folCredits(l).some(c => c[0] === id);
function folTalks(id) { const hid = typeof lecHid === "function" ? lecHid() : {}; return (typeof lecAll === "function" ? lecAll() : []).filter(l => !l.off && !hid[l.id] && (!l.mine || l.ask === "approved") && folHas(l, id)); }
/* the name on a member's own talk matched against the names on file: exact after normalizing, a suggestion only, never a credit by itself */
function folPropose(l) { if (!FOL || !l) return []; const names = [l.pub].concat(l.by || []).map(folNorm).filter(Boolean); if (!names.length) return [];
  return folAll().filter(t => [t.name].concat(t.aliases || []).some(n => names.includes(folNorm(n))) || (t.kind === "channel" && names.includes(folNorm(String(t.name).split(" — ")[0])))); }

/* what this member follows */
function folMine() { return (window.APP_PLATFORM && APP_PLATFORM.api ? FOLS.mine : (S.profile && S.profile.follows)) || []; }
var folOf = id => folMine().find(f => f.id === id && f.state !== "unfollowed") || null;
async function folSet(id, patch) {
  const t = folGet(id); if (!t) return; const P = window.APP_PLATFORM;
  if (P && P.api) { try { await P.api("POST", "/api/follows", { id, ...patch }); await folMineLoad(true); } catch (e) { toast("That couldn’t be saved. Please try again."); } return; }
  const cur = ((S.profile && S.profile.follows) || []).filter(f => f.id !== id), was = folOf(id);
  if (patch.on !== false) cur.push({ type: t.kind === "channel" ? "channel" : "creator", id, state: "active", scope: patch.scope || (was && was.scope) || "both", delivery: patch.delivery || (was && was.delivery) || "inapp", at: (was && was.at) || Date.now() });
  await Store.putProfile({ follows: cur });
}
var folChip = (id, role) => { const t = folGet(id); return t ? `<a class="chip" href="#who-${esc(id)}" data-who="${esc(id)}">${svg(folIcon(t.kind), 13)} ${esc(t.kind === "channel" ? String(t.name).split(" — ")[0] : t.name)}${role ? ` <span class="muted" style="font-weight:400">${esc(role)}</span>` : ""}</a>` : ""; };
/* a row for a person, an organization or a channel: its kind is always said, so two alike are never mistaken for one */
function folRow(t) { const n = folTalks(t.id).length, on = folOf(t.id);
  return `<a class="chrow" href="#who-${esc(t.id)}" data-who="${esc(t.id)}" style="text-decoration:none"><span class="ldi" style="flex:none">${svg(folIcon(t.kind), 20)}</span><span class="sp" style="min-width:0"><span class="cht">${esc(t.name)}</span><span class="chm">${FOL_KIND[t.kind][0]}${t.pray ? " · Reciter" : ""}${t.kind === "channel" && t.plat ? " · " + esc(t.plat) : ""} · ${n ? n + (n === 1 ? " talk" : " talks") + " in Entrusted" : "nothing in Entrusted yet"}${on ? " · Following" : ""}</span></span>${svg("chev", 18)}</a>`; }
/* on a talk's page: who is in it, each a way to their page */
function folTalkCredits(l) {
  if (!FOL) { folLoad(); return ""; } if (window.APP_PLATFORM && APP_PLATFORM.api) folMineLoad(); /* a talk opened by its own link: the names members' talks brought, and who I follow */
  const cs = folCredits(l).filter(c => folGet(c[0]));
  /* each name with its own Follow button, the way a video's page has Subscribe (Dec 25 2026: "I love the subscribe button when listening to a talk on a source") */
  const row = (id, role) => { const t = folGet(id), on = folOf(id); return `<div class="row lfol" style="align-items:center;gap:10px"><a class="chip" href="#who-${esc(id)}" data-who="${esc(id)}" style="min-width:0">${svg(folIcon(t.kind), 13)} <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(t.kind === "channel" ? String(t.name).split(" — ")[0] : t.name)}</span>${role ? ` <span class="muted" style="font-weight:400">${esc(role)}</span>` : ""}</a><span class="sp"></span><button class="mini lfolb${on ? "" : " go"}" data-act="fol-quick" data-id="${esc(id)}" aria-pressed="${!!on}" aria-label="${on ? "Following " + esc(t.name) + ". Open their page" : "Follow " + esc(t.name)}">${on ? svg("check", 14, 2.4) + " Following" : svg("plus", 14, 2.2) + " Follow"}</button></div>`; };
  if (cs.length) return `<div class="fcol" id="l-credits" style="gap:6px"><span class="fl">In this talk</span>${cs.map(c => row(c[0], c[1] === "Source channel" ? "channel" : c[1].toLowerCase())).join("")}</div>`;
  const pr = l.mine ? folPropose(l) : []; return pr.length ? `<div class="fcol" id="l-credits" style="gap:6px"><span class="fl">${l.mod === "prayer" && pr.some(t => t.pray) ? "It seems to be recited by" : "It seems to be from"}</span>${pr.map(t => row(t.id)).join("")}<span class="muted small">Matched by the name on the link.</span></div>` : "";
}
/* in the Talks filter: a speaker, an organization or a channel with something in this tab */
function folFilterSelect(ls, f) {
  if (!FOL) { folLoad(); return ""; } const m = new Map(); for (const l of ls) for (const c of folCredits(l)) m.set(c[0], (m.get(c[0]) || 0) + 1);
  const opts = [...m].map(([id, n]) => [folGet(id), n]).filter(x => x[0]).sort((a, b) => a[0].name.localeCompare(b[0].name)); if (!opts.length) return "";
  return `<div class="fcol" style="gap:6px"><label class="fl" for="lf-who">A speaker, an organization or a channel</label><select id="lf-who" class="fi" data-tf="who"><option value="">Anyone</option>${opts.map(([t, n]) => `<option value="${esc(t.id)}"${f.who === t.id ? " selected" : ""}>${esc(t.name)} · ${FOL_KIND[t.kind][0]} (${n})</option>`).join("")}</select><span class="muted small">Only talks where they are credited. Many talks have no one credited yet.</span></div>`;
}
/* people and channels that match a search: above the talks found, and in Search */
function folSearchRows(q, id) { const hits = folFind(q); if (!FOL) folLoad(); return hits.length ? `<section class="card fcol" id="${id || "l-people"}" style="gap:8px"><p class="kick">People and channels · ${hits.length}</p>${hits.slice(0, 8).map(folRow).join("")}</section>` : ""; }

/* ---- the page of a person, an organization or a channel ---- */
function viewWho(id) {
  if (!FOL) { folLoad(); return `<p class="muted dots">Opening</p>`; } folMineLoad(); if (typeof LEC !== "undefined" && !LEC && typeof lecLoad === "function") lecLoad(); if (typeof lecPubLoad === "function") lecPubLoad();
  const t = folGet(id) || (typeof rgGone === "function" && rgGone("w:" + id) && FOL ? FOL.who.concat(FOL.chan).find(w => w.id === id) : null); if (!t) return `<p class="empty">This page isn’t here.</p><a class="btn sec" href="#lectures">Browse the talks</a>`;
  if (typeof rgGone === "function" && rgGone("w:" + t.id) && !rgAdmin()) return rgGoneNote();
  if (!t.kind) t.kind = t.type === "org" ? "org" : t.plat ? "channel" : "person";
  const on = folOf(t.id), talks = folTalks(t.id), k = FOL_KIND[t.kind], links = [t.kind === "channel" ? [t.url, "Their channel on " + (t.plat || "its site")] : null, t.site ? [t.site, "Their own site"] : null, t.yt && t.kind !== "channel" ? [t.yt, "On YouTube"] : null].filter(x => x && x[0]);
  const near = t.kind === "channel" ? (t.who || []).map(c => folChip(c)).filter(Boolean) : FOL.chan.filter(c => c.follow !== false && (c.who || []).includes(t.id)).map(c => folChip(c.id));
  const sc = on ? on.scope || "both" : "both", dl = on ? on.delivery || "inapp" : "inapp";
  return `<article class="card fcol" id="who-head" style="gap:10px">${typeof brandHead === "function" ? brandHead("w:" + t.id, t.name, t.kind === "person") : ""}<p class="kick" style="display:flex;align-items:center;gap:6px">${svg(folIcon(t.kind), 14)} ${k[0]}${t.kind === "channel" && t.plat ? " · " + esc(t.plat) : ""}${t.pray ? " · Reciter" : ""}</p>
    <h2 style="font-size:24px;font-weight:600;line-height:1.2;color:var(--ink)">${esc(t.name)}</h2>${typeof listingBadge === "function" ? rgAdminGone("w:" + t.id) + listingBadge("w:" + t.id) : ""}${typeof folAdminCount === "function" ? folAdminCount(t.id) : ""}
    ${typeof brandAbout === "function" && (brandOf("w:" + t.id).s || {}).about ? "" : t.role ? `<p>${esc(t.role)}</p>` : ""}${t.topics ? `<p class="muted small">${esc(t.topics)}</p>` : ""}${typeof brandAbout === "function" ? brandAbout("w:" + t.id) : ""}
    <button class="btn${on ? " sec" : ""}" id="who-follow" data-act="fol-toggle" data-id="${esc(t.id)}" aria-pressed="${!!on}">${on ? svg("check", 16, 2.4) + " Following" : svg("plus", 16, 2.2) + " Follow"}</button>${typeof brandTools === "function" ? brandTools("w:" + t.id, t.name) : ""}
    ${on ? `<div class="fcol" id="who-set" style="gap:8px"><div class="fcol" style="gap:6px"><span class="fl">Tell me about their</span><div class="chips" role="radiogroup">${[["both", "Talks and prayers"], ["talks", "Talks"], ["prayers", "Prayers"]].map(([v, lab]) => `<button class="chip${sc === v ? " gold" : ""}" data-act="fol-scope" data-id="${esc(t.id)}" data-v="${v}" aria-pressed="${sc === v}">${lab}</button>`).join("")}</div></div>
      <div class="fcol" style="gap:6px"><span class="fl">New in Entrusted</span><div class="chips" role="radiogroup">${[["inapp", "Tell me in the app"], ["off", "Don’t tell me"]].map(([v, lab]) => `<button class="chip${dl === v ? " gold" : ""}" data-act="fol-deliv" data-id="${esc(t.id)}" data-v="${v}" aria-pressed="${dl === v}">${lab}</button>`).join("")}</div></div>
      <button class="mini" data-act="fol-stop" data-id="${esc(t.id)}" style="align-self:flex-start">Stop following</button></div>` : ""}
    <p class="note" style="text-align:left">Following is a preference inside Entrusted: you can filter by ${t.kind === "channel" ? "this channel" : "them"}, and you are told here when something new of theirs is added to Entrusted. It does not subscribe you on YouTube or tell them anything, and it is not an endorsement of everything ${t.kind === "person" ? "they teach" : "it publishes"}.</p>${typeof listingLinks === "function" ? listingLinks("w:" + t.id, t.name) : ""}
    ${links.length ? `<div class="row" style="flex-wrap:wrap">${links.map(([u, lab]) => `<a class="btn sec sp" href="${esc(u)}" target="_blank" rel="noopener" style="min-width:150px">${svg("link", 16)} ${esc(lab)}</a>`).join("")}</div>` : ""}</article>
  <section class="card fcol" id="who-talks" style="gap:8px"><p class="kick">In Entrusted · ${talks.length}</p>${talks.length ? talks.slice(0, 60).map(l => lecSmallRow(l, { lines: [[(l.by || []).join(", "), typeof lecLong === "function" ? lecLong(l) : ""].filter(Boolean).join(" · "), l.when || l.sum || ""] })).join("") : `<p class="muted">Nothing of ${t.kind === "person" ? "theirs" : "this " + k[0].toLowerCase() + "’s"} is in Entrusted yet. You can still follow: you will be told when something is added.</p>`}
</section>
  ${near.length ? `<section class="card fcol" style="gap:8px"><p class="kick">${t.kind === "channel" ? "Connected with this channel" : "Their channels"}</p><div class="chips">${near.join("")}</div>${t.kind === "channel" ? `<p class="muted small">Not everyone named is in every upload.</p>` : ""}</section>` : ""}${typeof whoSubstack === "function" ? whoSubstack(t) : ""}`;
}
/* ---- what I follow, and what is new from them ---- */
function viewFollowing() {
  if (!FOL) { folLoad(); return `<p class="muted dots">Opening</p>`; } folMineLoad(); if (typeof LEC !== "undefined" && !LEC && typeof lecLoad === "function") lecLoad();
  const mine = folMine().map(f => [f, folGet(f.id)]).filter(x => x[1]), news = FOLS.news.map(n => [n, typeof lecById === "function" ? lecById(n.ref) : null]).filter(x => x[1]);
  if (FOLS.unread && window.APP_PLATFORM && APP_PLATFORM.api) setTimeout(() => { APP_PLATFORM.api("POST", "/api/follows/read", {}).then(() => { FOLS.unread = 0; }).catch(() => {}); }, 1500);
  return `<section class="card fcol" id="fol-news" style="gap:8px"><p class="kick">New in Entrusted from those you follow</p>${news.length ? news.map(([n, l]) => lecSmallRow(l, { lines: [(n.read ? "" : "New · ") + "because you follow " + (n.targets || []).map(id => (folGet(id) || {}).name).filter(Boolean).join(" and "), (l.by || []).join(", ")] })).join("") : `<p class="muted">Nothing new yet. When a talk or a prayer by someone you follow is added to Entrusted, it is listed here.</p>`}</section>
  <section class="card fcol" id="fol-mine" style="gap:8px"><p class="kick">Following · ${mine.length}</p>${mine.length ? mine.map(([f, t]) => folRow(t)).join("") : `<p class="muted">You are not following anyone yet. Search a name in Talks, or open a talk and tap who is in it.</p>`}
    <a class="btn sec" href="#search" data-act="fol-find">${svg("search", 16)} Find a speaker or a channel</a></section>`;
}
/* a notice at the top of Talks and Prayers, only while something is new */
function folNewCard() { if (window.APP_PLATFORM && APP_PLATFORM.api) folMineLoad(); return FOLS.unread ? `<a class="card chrow" id="fol-new" href="#following" style="text-decoration:none">${svg("spark", 18)}<span class="sp"><span class="cht">${FOLS.unread} new from those you follow</span><span class="chm">New in Entrusted</span></span>${svg("chev", 18)}</a>` : ""; }
/* in My Talks and My Prayers, under what the member added: the speakers and channels they follow, each named (Ramsey, Dec 24 2026, 4 pm:
   "show the list of speakers in this view… 'Speakers and Channels I'm Following'… On the My Prayers tab… this will be speakers that you post
   prayers to. This would include people like Omar Hisham that recite the Qur'an and read du'a").
   Who belongs under Prayers: someone the sheet names as a reciter on a prayer recording or describes as one (t.pray), someone credited on a
   prayer here, or anyone the member follows for prayers only. Everyone else followed is under Talks; a reciter with talks here is in both. */
var folPrayers = id => (typeof prayItems === "function" ? prayItems().filter(it => it.l && !it.off && folHas(it.l, id)) : []);
function folSide(f, t) { const prayers = f.scope !== "talks" && (!!t.pray || f.scope === "prayers" || folPrayers(t.id).length > 0); return { prayers, talks: f.scope !== "prayers" && (!prayers || folTalks(t.id).length > 0) }; }
function folMyCard(prayers) {
  if (!FOL) { folLoad(); return ""; } if (window.APP_PLATFORM && APP_PLATFORM.api) folMineLoad();
  const rows = folMine().map(f => [f, folGet(f.id)]).filter(x => x[1] && folSide(x[0], x[1])[prayers ? "prayers" : "talks"]).map(x => x[1]);
  return `<section class="card fcol" id="fol-my" style="gap:8px"><p class="kick">Speakers and channels I’m following${rows.length ? " · " + rows.length : ""}</p>
    ${rows.length ? rows.map(folRow).join("") : `<p class="muted small">${prayers ? "No reciters yet. Follow someone who recites the Qur’an or reads supplications, and they are listed here." : "No one yet. Search a name, or open a talk and tap who is in it, then Follow."}</p>`}
    ${FOLS.unread ? `<a class="vref" href="#following" id="fol-my-new" style="align-self:flex-start">${FOLS.unread} new in Entrusted from those you follow</a>` : ""}
    <a class="btn sec" href="#search" data-act="fol-find" style="margin-top:4px">${svg("search", 16)} Find a ${prayers ? "reciter" : "speaker"} or a channel</a></section>`;
}

/* ---- a recommended order (Ramsey, Dec 24 2026: "a recommended listing if they're in the faith category, the mind category…") ----
   Rules, not a model, and nothing leaves the device: the virtues the member's last five entries touched, the virtue they opened last, the
   day of the book they are on, who they follow, what they have not opened yet, and the sheet's suggestion for this hour. Never the
   member's religion, never a disease named for them. Nothing is hidden: it is only an order. */
var TF_THEME = { gratitude: /gratitude|thank|content/i, relationships: /relationship|marriage|family|love|parent|friend/i, work: /work|productiv|career|focus|burnout|excellence/i, grief: /grief|loss|death|bereave|sorrow/i, "body and health": /sleep|health|exercise|nutrition|body|fitness/i, "self-awareness": /self|nafs|ego|psycholog|habit/i, "a challenge": /patience|hardship|trial|anxiety|stress|resilien/i, faith: /faith|iman|prayer|qur|remembrance/i, "plans ahead": /purpose|goal|plan|discipline/i };
function tfRecScore() {
  const p = S.profile || {}, es = (S.entries || []).filter(e => !e.archived && !e.auto && e.kind !== "identity" && e.kind !== "crisis").sort((a, b) => (b.created || 0) - (a.created || 0)).slice(0, 5), vs = {}, th = [];
  es.forEach((e, i) => { if (e.virtueN) vs[+e.virtueN] = (vs[+e.virtueN] || 0) + (5 - i); (e.themes || []).forEach(t => { if (TF_THEME[t] && !th.includes(t)) th.push(t); });
    (e.thread || []).forEach(m => { if (m.role === "assistant") for (const x of String(m.content || "").matchAll(/\[\[virtue:(\d{1,2})\]\]/g)) vs[+x[1]] = (vs[+x[1]] || 0) + (5 - i) / 2; }); });
  const vl = p.vlast && +p.vlast.n, day = p.bplace && p.bplace.day != null ? +p.bplace.day : null, fol = new Set(folMine().filter(f => f.state !== "unfollowed").map(f => f.id)), seen = (typeof lecPos === "function" ? lecPos() : {}), slot = typeof tfNowSlot === "function" ? (tfNowSlot(new Date()) || [])[0] : "";
  const sug = new Set(((typeof LEC !== "undefined" && LEC && LEC.suggest) || []).filter(g => !(g.times || []).length || g.times.includes(slot)).map(g => g.l));
  return l => { let s = 0; for (const v of l.virtues || []) s += (vs[v] || 0) + (v === vl ? 3 : 0); if (day != null && l.day === day) s += 4; if (fol.size && folCredits(l).some(c => fol.has(c[0]))) s += 6;
    const txt = [l.title, l.sub, l.cat, (l.tags || []).join(" "), l.when].join(" "); for (const t of th) if (TF_THEME[t].test(txt)) s += 1.5; if (sug.has(l.id)) s += 1; if (!seen[l.id]) s += 0.5; return s; };
}
function tfRecOrder(ls) { const sc = tfRecScore(), at = new Map(ls.map((l, i) => [l.id, i])); return ls.slice().sort((a, b) => (sc(b) - sc(a)) || (at.get(a.id) - at.get(b.id))); }
var tfRecNote = () => `<p class="muted small" id="l-recnote">Ordered for you from what you have been writing about, studying and following, on this device. It is only an order: nothing is hidden, and “As listed” is one tap away.</p>`;

/* ---- live streams (the sheet's tab "Live Streams"): a talk with a schedule ----
   The red mark follows the schedule in the stream's own time zone. In the live app, with a YouTube key, the server is also asked whether
   the stream is truly on (LIVE.truth): then the mark shows only when it is. Nothing is recorded or rehosted. */
var LIVE = { truth: {}, asked: {} };
function liveParts(tz, d) { try { const o = {}; new Intl.DateTimeFormat("en-US", { timeZone: tz, weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit" }).formatToParts(d).forEach(x => { o[x.type] = x.value; });
  return { dow: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(o.weekday), mins: (+o.hour % 24) * 60 + +o.minute, ymd: `${o.year}-${o.month}-${o.day}` }; } catch (e) { return null; } }
function liveState(l, d) {
  const v = l && l.live; if (!v) return null; const p = liveParts(v.tz, d || new Date()); if (!p) return null; const [h, m] = String(v.start).split(":").map(Number), s = h * 60 + m;
  const sched = (v.sched === "weekly" ? p.dow === v.dow : p.ymd === v.date) && p.mins >= s && p.mins < s + (v.mins || 60), tr = LIVE.truth[l.id];
  if (sched) liveAsk(l);
  return { sched, on: sched && !(tr && tr.live === false), sure: !!(tr && tr.live === true), vid: (tr && tr.vid) || "", soon: !sched && (v.sched === "weekly" ? p.dow === v.dow : p.ymd === v.date) && p.mins < s };
}
function liveAsk(l) { const P = window.APP_PLATFORM; if (!P || !P.api || Date.now() - (LIVE.asked[l.id] || 0) < 3 * 60e3) return; LIVE.asked[l.id] = Date.now();
  P.api("GET", "/api/live/check?id=" + encodeURIComponent(l.id)).then(d => { if (d && d.live != null) { const was = JSON.stringify(LIVE.truth[l.id] || null); LIVE.truth[l.id] = { live: !!d.live, vid: d.vid || "" }; if (was !== JSON.stringify(LIVE.truth[l.id]) && /^(lectures|lecture-)/.test(route())) render(); } }).catch(() => {}); }
function liveBadge(l) { const st = liveState(l); if (!st) return ""; return st.on ? `<span class="lvb on" data-live="1"><i></i>LIVE</span>` : st.soon ? `<span class="lvb">Live today</span>` : `<span class="lvb">Live stream</span>`; }
/* is this stream for this member's own mosque or center, or for everyone? */
function liveMine(l) { const v = l.live || {}, c = (S.profile && S.profile.center) || null; if (!v.center && !v.cname) return true; if (!c) return false; return (v.center && String(c.id || "") === String(v.center)) || (v.cname && folNorm(c.name) === folNorm(v.cname)); }
function liveSpotRows(mod) { if (typeof LEC === "undefined" || !LEC) return []; const hid = typeof lecHid === "function" ? lecHid() : {};
  return lecAll().filter(l => l.live && l.mod === mod && !l.off && !hid[l.id] && liveMine(l) && (liveState(l) || {}).on).slice(0, 3).map(l => lecSmallRow(l, { lines: [[(l.by || []).join(", "), (l.live.cname || "")].filter(Boolean).join(" · "), l.when], go: true })); }
/* the top of a live stream's page when it is a channel's live address: whatever that channel is streaming plays here */
function liveDoc(l) {
  const v = l.live, st = liveState(l) || {}; if (!v) return "";
  const line = `<p class="muted" id="l-livewhen" style="display:flex;align-items:center;gap:8px;flex-wrap:wrap">${liveBadge(l)} <span>${esc(l.when)}${v.cname ? " · " + esc(v.cname) : ""}</span></p>`;
  if (st.vid || v.ch) return `${line}<div class="lvf" id="l-live"><iframe src="https://www.youtube-nocookie.com/embed/${st.vid ? esc(st.vid) + "?rel=0" : "live_stream?channel=" + esc(v.ch)}" title="${esc(l.title)}" allow="accelerometer; autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>
    <p class="muted small">This plays whatever the channel is streaming now, from YouTube. Outside its hours YouTube shows that nothing is live.</p><a class="btn sec" id="l-open" href="${esc(l.url)}" target="_blank" rel="noopener" data-act="lec-out" data-id="${esc(l.id)}">${svg("link", 16)} Open it on YouTube</a>`;
  return line; /* a video plays in the app's own player; another site opens on its own page: both are drawn after this line */
}

/* ---- the admins, inside the app: what members asked to publish, with Approve and Not now; and Unpublish on a card ---- */
var ADMR = { list: null, at: 0, pick: {}, sure: "" };
function admReviewLoad(force) { const P = window.APP_PLATFORM; if (!P || !P.api || (!force && Date.now() - ADMR.at < 30e3)) return; ADMR.at = Date.now();
  P.api("GET", "/api/admin/lectures").then(d => { const was = JSON.stringify(ADMR.list); ADMR.list = (d && d.lectures) || []; if (was !== JSON.stringify(ADMR.list) && /^(lectures-my|prayers-my)$/.test(route())) render(); }).catch(() => { ADMR.list = []; }); }
function admReviewCard(prayers) {
  if (typeof prIsAdmin !== "function" || !prIsAdmin()) return ""; admReviewLoad(); if (!FOL) folLoad();
  const wait = (ADMR.list || []).filter(x => x.status === "pending" && (x.mod === "prayer") === !!prayers);
  if (!wait.length) return ADMR.list ? `<section class="card fcol" id="adm-review" style="gap:6px"><p class="kick">Admin · waiting for review</p><p class="muted small">Nothing is waiting. What members ask to publish as a ${prayers ? "prayer" : "talk"} is listed here for you.</p></section>` : "";
  return `<section class="card fcol" id="adm-review" style="gap:10px"><p class="kick">Admin · waiting for review · ${wait.length}</p>${wait.map(x => {
    const l = lecShape({ ...x.data, id: x.id }, false); if (!l) return ""; const pr = folPropose({ ...l, pub: x.data.by || l.pub }), pk = ADMR.pick[x.id] || (ADMR.pick[x.id] = {});
    return `<div class="fcol adm-item" data-rev="${esc(x.id)}" style="gap:6px;border-top:1px solid var(--line);padding-top:10px">${lecSmallRow(l, { lines: [[x.data.by || "", typeof LEC_MODS !== "undefined" ? (LEC_MODS.find(m => m[0] === x.mod) || [, x.mod === "prayer" ? "Prayer" : x.mod])[1] : x.mod].filter(Boolean).join(" · "), "Asked by " + (x.name || x.email || "a member")] }).replace(`href="#lecture-${esc(l.id)}"`, `href="${esc(l.vid ? "https://youtu.be/" + l.vid : l.url)}" target="_blank" rel="noopener"`)}
      ${pr.length ? `<div class="fcol" style="gap:4px"><span class="fl">Credit it to (tap to confirm)</span><div class="chips">${pr.map(t => `<button class="chip${pk[t.id] ? " gold" : ""}" data-act="adm-credit" data-id="${esc(x.id)}" data-t="${esc(t.id)}" aria-pressed="${!!pk[t.id]}">${pk[t.id] ? svg("check", 13, 2.4) + " " : ""}${esc(t.name)} · ${FOL_KIND[t.kind][0]}</button>`).join("")}</div><span class="muted small">Matched by the name on the link. Confirm only what you have checked: those who follow them are told.</span></div>` : ""}
      <div class="row"><button class="btn sp" data-act="adm-approve" data-id="${esc(x.id)}">Approve and publish</button><button class="btn sec sp" data-act="adm-decline" data-id="${esc(x.id)}">Not now</button></div></div>`; }).join("")}
    <p class="muted small">It opens on its own site so you can check it first. Published items carry no member’s name. More choices (its tab, its words) are on /admin.html.</p></section>`;
}
/* on a card, beside Hide and Spotlight: take a member's published talk or prayer back out (it stays theirs, and can be published again) */
function admExtra(id, x) { const l = typeof lecById === "function" ? lecById(id) : null; return (typeof LECS !== "undefined" && (LECS.pub || []).some(y => y.id === id)) || (l && l.mine && l.ask === "approved") ? `<button class="mini" data-act="adm-unpub" data-id="${esc(id)}">${ADMR.sure === id ? "Tap again to unpublish" : "Unpublish"}</button>` : ""; }

document.addEventListener("click", async ev => {
  const b = ev.target.closest && ev.target.closest("[data-act]"); if (!b) return; const a = b.dataset.act, id = b.dataset.id;
  if (a === "fol-toggle") { if (folOf(id)) { FOLS.open = FOLS.open === id ? "" : id; render(); return; } b.disabled = true; await folSet(id, { on: true }); toast("Following. You will be told here when something new of theirs is added."); render(); }
  else if (a === "fol-scope") { await folSet(id, { on: true, scope: b.dataset.v }); render(); }
  else if (a === "fol-deliv") { await folSet(id, { on: true, delivery: b.dataset.v }); render(); }
  else if (a === "fol-quick") { if (folOf(id)) { location.hash = "#who-" + id; return; } b.disabled = true; await folSet(id, { on: true }); toast("Following. New talks from them will show under New in Entrusted."); render(); }
  else if (a === "fol-find") { if (typeof S !== "undefined") { S.sf = "people"; } }
  else if (a === "fol-stop") { await folSet(id, { on: false }); toast("Stopped following."); render(); }
  else if (a === "adm-credit") { const pk = ADMR.pick[id] || (ADMR.pick[id] = {}); pk[b.dataset.t] = !pk[b.dataset.t]; render(); }
  else if (a === "adm-approve" || a === "adm-decline") {
    const P = window.APP_PLATFORM; b.disabled = true;
    try { if (a === "adm-approve") { const ts = Object.keys(ADMR.pick[id] || {}).filter(k => ADMR.pick[id][k]); if (ts.length) await P.api("POST", "/api/admin/follows/credit", { id, targets: ts }); }
      await P.api("POST", "/api/admin/lectures/" + encodeURIComponent(id), { status: a === "adm-approve" ? "approved" : "declined" }); toast(a === "adm-approve" ? "Published for everyone." : "Not published. It stays the member’s own.");
      ADMR.at = 0; admReviewLoad(true); if (typeof lecPubLoad === "function") lecPubLoad(true); } catch (e) { toast("That couldn’t be saved. Please try again."); b.disabled = false; }
  }
  else if (a === "adm-unpub") {
    if (ADMR.sure !== id) { ADMR.sure = id; render(); setTimeout(() => { if (ADMR.sure === id) { ADMR.sure = ""; render(); } }, 4000); return; }
    ADMR.sure = ""; try { await APP_PLATFORM.api("POST", "/api/admin/lectures/" + encodeURIComponent(id), { status: "declined" }); toast("Unpublished. It stays the member’s own."); if (typeof lecPubLoad === "function") lecPubLoad(true); render(); } catch (e) { toast("That couldn’t be done. Please try again."); }
  }
});
document.addEventListener("change", ev => { const t = ev.target; if (!t || t.id !== "lf-who" || typeof tfF !== "function") return; tfF(lecRoute(route())).who = t.value || ""; render(); });
