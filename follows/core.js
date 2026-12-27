/* The rules of following, with no database in them (Follow schema v1.0 of the master sheet, Dec 24 2026).
   Tested by test/follows/core.test.mjs. The same normalizing is written again in src/views_follow.js for the search box. */

/* case, accents, punctuation and the Arabic letter variants are set aside for matching only; nothing shown is changed */
export function norm(s) {
  return String(s || "").normalize("NFD").replace(/[\u0300-\u036f\u064b-\u065f\u0670]/g, "").toLowerCase()
    .replace(/[ʿʾ’'`´]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/ـ/g, "")
    .replace(/[^a-z0-9\u0600-\u06ff]+/g, " ").trim();
}
/* one media item, whatever page or module points at it: a YouTube video by its ID (never its timestamp), anything else by its address without tracking */
export function itemKey(x) {
  if (x && x.vid) return "yt:" + x.vid;
  let u = String((x && x.url) || "").trim(); if (!u) return "";
  try { const o = new URL(u); [...o.searchParams.keys()].forEach(k => { if (/^(utm_|fbclid|gclid|si$|igsh|t$|feature$)/i.test(k)) o.searchParams.delete(k); }); o.hash = ""; u = o.toString().replace(/\/$/, ""); } catch (e) {}
  return "url:" + u.toLowerCase();
}
/* who a member follows that is credited on this item. credits: [[targetId, role]]; follows: [{ user_id, target_id, state, scope, delivery }]
   kind is "talk" or "prayer". Returns one row per member with every reason, so two follows never make two alerts. */
export function matchFollowers(credits, follows, kind) {
  const ids = new Set((credits || []).map(c => c[0])), by = new Map();
  for (const f of follows || []) {
    if (f.state !== "active" || f.delivery === "off" || !ids.has(f.target_id)) continue;
    if (f.scope && f.scope !== "both" && f.scope !== (kind === "prayer" ? "prayers" : "talks")) continue;
    if (!by.has(f.user_id)) by.set(f.user_id, []); const t = by.get(f.user_id); if (!t.includes(f.target_id)) t.push(f.target_id);
  }
  return [...by].map(([user_id, targets]) => ({ user_id, targets }));
}
/* what a look at the catalog should do. known: Set of item keys already recorded; items: [{ key, ref, title, kind, notify, hidden, credits }]
   An empty record means this is the first look: everything is written down silently (no alert for what was already there).
   After that: an item never seen, shown to members and allowed to notify, becomes one event; one already recorded only gains a reference. */
export function plan(known, items) {
  const first = known.size === 0, seen = new Set(), baseline = [], fresh = [], refs = [];
  for (const it of items || []) {
    if (!it.key || it.hidden) continue;
    if (known.has(it.key) || seen.has(it.key)) { refs.push(it); continue; }
    seen.add(it.key); (first || !it.notify ? baseline : fresh).push(it);
  }
  return { first, baseline, fresh, refs };
}

/* ---- a page for every speaker and publisher a talk names (Dec 26 2026) ----
   The same rules as src/build_follow.py, for a talk a member published: the name as written, without what stands in brackets or after a
   dash, without a title for matching ("Dr. Dan Siegel" and "Dan Siegel" are one page). Returns { key, id, name } or null for what is not
   a name to follow (a part played in one recording, a translator's line, nothing at all). A name is never guessed at or merged with a
   different spelling. */
const TITLE = /^((dr|sh|shaykh|sheikh|shaikh|ustadh|ustadha|mufti|prof|professor|imam|sayyid|sayed|mawlana|maulana|allamah|mr|mrs|ms)\.?\s+)+/;
const SKIP = new Set(["", "various", "unknown", "anonymous", "multiple", "multiple speakers", "various speakers", "n a", "na", "none"]);
export function nameIdent(raw) {
  let n = String(raw || "").replace(/\s+/g, " ").trim().replace(/\s*\([^)]*\)/g, "").split(/\s+[—–]\s+/)[0]; if (n.includes(" | ")) n = n.split(" | ").pop();
  n = n.replace(/\s+(editorial team|contributors|staff)$/i, "").trim(); if (/^[A-Za-z ]{3,24}:\s/.test(n)) return null;
  const k = norm(n); if (SKIP.has(k) || k.length < 2 || k.length > 70 || /^(english )?(translation|translated|edited|adapted|compiled)\b/.test(k) || /\bedition$/.test(k)) return null;
  const k2 = k.replace(TITLE, ""); if (k2.length < 2) return null;
  /* the ID travels in addresses, so it is plain letters, digits and dashes: any other letter is written as its code point (as build_follow.py does) */
  return { key: k, key2: k2, id: ("N-" + k2.replace(/ /g, "-").replace(/[^a-z0-9-]/g, c => c.codePointAt(0).toString(16))).slice(0, 80), name: n.slice(0, 120) };
}
/* the names a published talk carries: its speakers and its publisher or channel. [[name, role]] */
export function talkNames(data) {
  const d = data || {}, out = [], seen = new Set(), add = (v, role) => { for (const p of String(v || "").split(/\s*;\s*|\s+\/\s+/)) { const x = p.trim(); if (x && !seen.has(norm(x))) { seen.add(norm(x)); out.push([x, role]); } } };
  /* a member's link often carries one name only, its channel's: when "by" and the publisher are the same words it is the publisher */
  const pub = String(d.pub || d.ch || "").trim(), same = b => !!pub && norm(b) === norm(pub);
  for (const b of Array.isArray(d.by) ? d.by : d.by ? [d.by] : []) if (!same(b)) add(b, d.mod === "prayer" ? "Reciter" : "Speaker");
  add(pub, "Publisher"); return out.slice(0, 8);
}
