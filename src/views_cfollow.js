/* Centers to find, follow and share (Dec 25 2026, late).
   Ramsey: "Add a find other religious center box at the very top… a keyword like name imam city zip code and it takes you to a page that lists
   the centers. If they entered in a zip code… returns centers closest. Be able to filter results by Sunni Shia." "I want a user to be able to
   follow many mosque or religious centers. And request to be notified of new events and activities." "Make this page accessible via QR code
   and share link." "Allow admins of the pages to see each of their followers and who set as primary." "Need to create an admin module for mosques."

   What a center is said to be (its tradition, logo, who leads it, its social links) comes from two places, the second laid over the first:
     data/center_profiles.json   the master sheet's tab "Religious Centers" (src/build_center_profiles.py)
     /api/community/meta, /page  what the center's own admins (or an Entrusted admin) wrote on its page
   A tradition is never guessed: a center with none stated is listed under All and under no tradition.

   Following is the member's: profile.cfollow = [{ id, name, address, notify, named, email, at }], and profile.cprim holds the same three
   choices for their primary center. The server keeps a copy (app_center_follows) so a center's admins can see their numbers. What those
   admins see of one member is that member's choice: their name only with `named`, their address only with `email`. A member is never shown
   how many follow a center; its admins are. */
/* the finder's three switches: the member's default view until one is tapped (CF.tr null), then this visit's own choice */
var cfTr = () => srcNorm(CF.tr == null ? (typeof dvSrc === "function" ? dvSrc() : "") : CF.tr, "gsh"); /* a center answers to three: nothing on record, Sunni, Shia */
var CF = { q: "", tr: null, n: 20, zips: null, zbusy: 0, prof: null, meta: null, mbusy: 0, ann: "", sheet: null, stats: {}, visited: {}, viewed: {}, mine: 0 };
var CF_TR = { sunni: "Sunni", shia: "Shia", other: "Other" };
/* Dec 26 2026: "Mosques narrows it too much… Someone may want to make a charity non religious center as the primary, like Zaman
   International." The finder speaks of centers: religious, community and charity. A chip narrows it by the directory's own Type. */
var CF_KINDS = [["", "Every kind"], ["mosque", "Mosques and prayer spaces", ["Mosque", "Prayer space"]], ["center", "Islamic and community centers", ["Islamic center"]], ["org", "Charities and service", ["Organization"]], ["school", "Schools", ["Private school", "School", "Higher education"]]];
var cfKindOk = c => { const k = CF_KINDS.find(x => x[0] === (CF.kind || "")); return !k || !k[2] || k[2].includes(c.kind); };
/* Plain icons of our own beside each name. The companies' own logos are theirs: put an official file at public/social/<key>.svg and the build uses it. */
var SOC_FILES = /*SOC_FILES*/[];
var SOC = [["substack", "Substack", "scroll"], ["whatsapp", "WhatsApp", "chat"], ["facebook", "Facebook", "people"], ["instagram", "Instagram", "image"], ["youtube", "YouTube", "tv"], ["x", "X", "edit"], ["tiktok", "TikTok", "pulse"], ["telegram", "Telegram", "mail"], ["linkedin", "LinkedIn", "link"], ["discord", "Discord", "mic"]];
var socIcon = (k, ic) => (SOC_FILES.includes(k) ? `<img src="social/${k}.svg" alt="" width="14" height="14" style="display:block">` : svg(ic, 13));

/* ---------- what the centers say of themselves ---------- */
async function cfMetaLoad(force) {
  if (CF.mbusy || (CF.prof && CF.meta && !force)) return; CF.mbusy = 1;
  if (!CF.prof) { try { CF.prof = (await (await fetch("data/center_profiles.json")).json()).centers || {}; } catch (e) { CF.prof = {}; } }
  const P = window.APP_PLATFORM; if (P && P.api) { try { CF.meta = (await P.api("GET", "/api/community/meta")).centers || {}; } catch (e) { CF.meta = CF.meta || {}; } } else CF.meta = {};
  CF.mbusy = 0; CF.ann = ""; if (typeof evOn === "function" && evOn()) render();
}
function cMeta(c) {
  if (!c) return {}; if (!CF.prof) { cfMetaLoad(); }
  const a = (c.id && CF.prof && CF.prof[c.id]) || {}, b = (c.id && CF.meta && CF.meta["kb:" + c.id]) || {}, x = typeof cxOf === "function" ? cxOf(c) : null, p = (x && x.page) || {};
  const d = (c.id && typeof centerById === "function" && CENTERS && centerById(c.id)) || {}; /* the directory's own social links and leader, under what the sheet's profile and the center's admins say */
  const so = { ...(d.so || {}), ...(a.so || {}), ...(p.socials || {}) };
  return { tr: p.tradition || b.tr || a.tr || "", leader: p.leader || b.leader || a.leader || d.lead || "", logoImg: p.logo || b.logo || "", logoUrl: p.logoUrl || b.lu || "", live: p.live || a.live || "", so, aka: p.aliases || b.aka || a.aka || [], vol: p.vol || d.vol || "", evurl: p.evurl || d.events || "" };
}
/* tradition and leader onto the directory's rows, once per load, so the finder can filter and search by them */
function cfAnnotate() {
  if (!CENTERS || !CF.prof || !CF.meta) return false; const v = CENTERS.length + ":" + Object.keys(CF.prof).length + ":" + Object.keys(CF.meta).length; if (CF.ann === v) return true;
  for (const c of CENTERS) { const a = CF.prof[c.id], b = CF.meta["kb:" + c.id]; if (!a && !b && !c.tr && !c.leader && !c.lead) continue; c.tr = (b && b.tr) || (a && a.tr) || ""; c.leader = (b && b.leader) || (a && a.leader) || c.lead || ""; c.lk = c.leader ? cFold(c.leader) : "";
    c.ak = cFold([].concat((b && b.aka) || [], (a && a.aka) || []).join(" ")); /* the other names and keywords a center is found by (Dec 26 2026) */ }
  CF.ann = v; return true;
}
function socChips(c) { const so = cMeta(c).so; return SOC.filter(([k]) => so[k]).map(([k, l, ic]) => `<a class="chip soc" href="${esc(so[k])}" target="_blank" rel="noopener" data-k="${k}" aria-label="${esc(l)}: opens in a new tab">${socIcon(k, ic)} ${esc(l)}</a>`).join(""); }
function cLogo(c, cls) { if (typeof brandCenterLogo === "function") { const h = brandCenterLogo(c, cls); if (h) return h; } const m = cMeta(c); return m.logoImg ? `<span class="clogo${cls || ""}">${pubImg(m.logoImg, c.name + " logo", "tthi")}</span>` : m.logoUrl ? `<span class="clogo${cls || ""}"><img class="tthi" src="${esc(m.logoUrl)}" alt="${esc(c.name)} logo" loading="lazy" referrerpolicy="no-referrer"></span>` : ""; }

/* ---------- following ---------- */
var cfList = () => (S.profile && Array.isArray(S.profile.cfollow) ? S.profile.cfollow : []);
var cfGet = id => (id ? cfList().find(f => f.id === id) || null : null);
var cfPrim = () => ({ notify: 1, named: 0, email: 0, ...((S.profile && S.profile.cprim) || {}) });
/* the keys of every center I follow, my primary one among them */
function cfKeys(notifyOnly) {
  const s = new Set(), m = typeof myCenter === "function" ? myCenter() : null;
  for (const f of cfList()) if (!notifyOnly || f.notify) s.add("kb:" + f.id);
  if (m && (!notifyOnly || cfPrim().notify)) { const k = typeof myKey === "function" && myKey(); s.add(k || (m.id ? "kb:" + m.id : "")); }
  s.delete(""); return s;
}
var cfIds = () => { const m = typeof myCenter === "function" ? myCenter() : null; return cfList().map(f => f.id).concat(m && m.id ? [m.id] : []); };
var cfAny = () => cfIds().length > 0;
function cfSync() {
  const P = window.APP_PLATFORM; if (!P || !P.api || !S.profile) return; const m = typeof myCenter === "function" ? myCenter() : null, p = cfPrim();
  const list = cfList().filter(f => !(m && m.id === f.id)).map(f => ({ center: { id: f.id, name: f.name, address: f.address || "" }, primary: false, notify: !!f.notify, named: !!f.named, email_ok: !!f.email && !!f.named }));
  if (m && m.id) list.push({ center: { id: m.id, name: m.name, address: m.address || "" }, primary: true, notify: !!p.notify, named: !!p.named, email_ok: !!p.email && !!p.named });
  const sig = JSON.stringify(list); if (CF.sig === sig) return CF.syncing || null; CF.sig = sig;
  return (CF.syncing = P.api("PUT", "/api/community/follows", { list }).catch(() => { CF.sig = ""; }));
}
function cfButton(c, mine) {
  if (!c || !c.id) return ""; const f = cfGet(c.id);
  /* Dec 26 2026: "There should be a button that I can follow the center. Primary setting to 'Follow settings'." A primary center is
     followed by being the primary; its button and a followed center's open the same sheet. */
  if (mine) return `<button class="btn sec" id="cf-btn" data-act="cf-open" data-id="${esc(c.id)}" data-prim="1" aria-pressed="true">${svg("check", 16, 2.2)} Following · Follow settings</button>`;
  return `<button class="btn${f ? " sec" : ""}" id="cf-btn" data-act="cf-open" data-id="${esc(c.id)}" aria-pressed="${!!f}">${f ? svg("check", 16, 2.2) + " Following · Follow settings" : svg("plus", 16, 2.2) + " Follow this center"}</button>`;
}
function cfSheet(c, prim) {
  const f = prim ? cfPrim() : cfGet(c.id), on = !!f || prim; CF.sheet = CF.sheet && CF.sheet.id === c.id && !!CF.sheet.prim === !!prim ? CF.sheet : { id: c.id, prim: !!prim, c, notify: f ? !!f.notify : true, named: f ? !!f.named : true, email: f ? !!f.email : false };
  const s = CF.sheet, row = (k, label, sub) => `<button class="swrow" role="switch" aria-checked="${!!s[k]}" data-act="cf-sw" data-k="${k}"><span class="sp"><span style="display:block;color:var(--ink);font-weight:500">${label}</span><span class="muted small">${sub}</span></span><span class="sw" aria-hidden="true"><i></i></span></button>`;
  sheet("cf-sheet", `<div class="row" style="align-items:center"><h2 class="serif sp" style="font-size:22px;font-weight:500">${prim ? "Follow settings · your primary " + esc(cWord()) : on ? "Follow settings ·" : "Follow"} ${prim ? "" : esc(c.name)}</h2>${closeX("cf-sheet")}</div>
    ${prim ? `<p class="muted" style="margin:0">${esc(c.name)}</p>` : ""}
    ${row("notify", "Tell me about its new events and activities", "In the app, and in your daily summary if you turned that on.")}
    ${row("named", "Let its admins see my name", "They always see how many members follow. Your name is in their list only while this is on.")}
    ${row("email", "Let it email me", "Your email address goes into a list its admins can download. Off unless you turn it on, and it needs your name shown.")}
    <button class="btn" id="cf-save" data-act="cf-save">${on ? "Save" : "Follow"}</button>
    ${on && !prim ? `<button class="btn ghost" id="cf-un" data-act="cf-un" style="color:var(--gold)">Unfollow</button>` : `<button class="btn ghost" data-act="sheet-close" data-s="cf-sheet">Not now</button>`}`);
}
/* a line for the primary card until the member has chosen what their primary center may know of them */
function cfPrimAsk(c) { return c && c.id && !(S.profile && S.profile.cprim) ? `<p class="soft small" id="cf-ask" style="margin:0">Centers can now see how many members follow them. Yours does not see your name unless you choose to show it. <button class="vref" data-act="cf-open" data-id="${esc(c.id)}" data-prim="1" style="background:none;border:0;padding:0;font:inherit;cursor:pointer">Choose</button></p>` : ""; }
/* the row of buttons on a center: follow, share, the QR code */
function cfActs(c, mine) {
  if (!c || !c.id) return ""; const r = "center-" + c.id;
  const small = `${typeof gaCenterIcons === "function" ? "" : `<button class="mini" id="c-share" data-act="share" data-r="${esc(r)}">${svg("share", 13)} Share this page</button>`}<button class="mini" id="c-qr" data-act="cf-qr" data-id="${esc(c.id)}">${svg("grid", 13)} QR code</button>`;
  return `<div class="fcol" id="c-acts" style="gap:8px">${cfButton(c, mine)}<div class="row" style="gap:8px;flex-wrap:wrap">${small}</div></div>`;
}
/* for a center's own admins: how many follow it (never shown to members) */
function cfAdminLine(c, x) { return x && x.followers != null ? `<p class="small" id="cx-fcount" style="margin:0;color:var(--ink)"><b>${x.followers}</b> ${x.followers === 1 ? "follower" : "followers"} · <b>${x.primary || 0}</b> chose it as their primary. <span class="muted">Only this page’s admins see these numbers.</span></p>` : ""; }
/* an Entrusted admin or the center's own admin states its tradition in one tap */
function cfTradBar(c) {
  const x = typeof cxOf === "function" ? cxOf(c) : null; if (!x || !x.can || !c.id) return ""; const cur = cMeta(c).tr;
  return `<div class="chips" id="cx-trad" role="group" aria-label="Tradition"><span class="muted small" style="align-self:center">Tradition:</span>${[["", "Not stated"], ["sunni", "Sunni"], ["shia", "Shia"], ["other", "Other"]].map(([k, l]) => `<button class="chip${cur === k ? " gold" : " out"}" data-act="cx-trad" data-id="${esc(c.id)}" data-v="${k}" aria-pressed="${cur === k}">${l}</button>`).join("")}</div>`;
}

/* a talk or a prayer the sheet (or its publisher) ties to any center I follow, my primary one among them */
function cfFromFollowed(l) { const ids = cfIds(); if (!ids.length || !l) return false; const set = new Set(ids.concat(ids.map(id => "kb:" + id))); return (l.centers || []).some(id => set.has(id)) || !!(l.live && l.live.center && set.has(l.live.center)); }

/* ---------- the QR code ---------- */
function cfQrLib() { return new Promise(res => { if (window.qrcode) return res(true); const s = document.createElement("script"); s.src = "vendor/qrcode.js"; s.onload = () => res(!!window.qrcode); s.onerror = () => res(false); document.head.append(s); }); }
async function cfQr(c) {
  const url = shareLink("center-" + c.id), ok = await cfQrLib(); let svgQ = "", png = "";
  if (ok) { try { const q = window.qrcode(0, "M"); q.addData(url); q.make(); const n = q.getModuleCount(), m = 4, cell = 8, size = (n + m * 2) * cell; let d = "";
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${(x + m) * cell} ${(y + m) * cell}h${cell}v${cell}h-${cell}z`;
      svgQ = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" width="240" height="240" role="img" aria-label="QR code for ${esc(c.name)}"><rect width="${size}" height="${size}" fill="#fff"/><path d="${d}" fill="#1f2a1c"/></svg>`;
      const cv = document.createElement("canvas"), k = 3; cv.width = cv.height = size * k; const g = cv.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, cv.width, cv.height); g.fillStyle = "#1f2a1c";
      for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) g.fillRect((x + m) * cell * k, (y + m) * cell * k, cell * k, cell * k);
      png = cv.toDataURL("image/png"); } catch (e) { svgQ = ""; } }
  sheet("cf-qrsheet", `<div class="row" style="align-items:center"><h2 class="serif sp" style="font-size:22px;font-weight:500">QR code for this page</h2>${closeX("cf-qrsheet")}</div>
    <p class="muted" style="margin:0">${esc(c.name)}. Print it or show it on a screen: scanning it opens this page in Entrusted.</p><p class="small" id="cf-qrcap" style="margin:0;text-align:center;color:var(--ink);font-weight:600">${typeof rgManaged === "function" && rgManaged("c:" + c.id) ? "Organization-managed listing on Entrusted" : "Independent directory listing on Entrusted"}</p>
    ${svgQ ? `<div id="cf-qrimg" style="align-self:center;background:#fff;border-radius:16px;padding:6px;line-height:0">${svgQ}</div>` : `<p class="soft small" role="alert">The QR code couldn’t be drawn here. The link below opens the same page.</p>`}
    <p class="small" id="cf-qrlink" style="margin:0;word-break:break-all;text-align:center;color:var(--ink)">${esc(url)}</p>
    ${png ? `<a class="btn" id="cf-qrdl" href="${png}" download="${esc(c.name.replace(/[^\w ]+/g, "").trim().replace(/\s+/g, "-").slice(0, 40) || "center")}-qr.png">${svg("image", 16)} Save the QR code as a picture</a>` : ""}
    <button class="btn sec" data-act="cf-copy" data-u="${esc(url)}">${svg("copy", 16)} Copy the link</button>
    <button class="btn sec" data-act="share" data-r="center-${esc(c.id)}">${svg("share", 16)} Share the page</button>`);
}

/* ---------- the finder ---------- */
function cfindBox() {
  if (typeof cKB === "function" && !cKB()) return "";
  return `<section class="card fcol" id="cfind" style="gap:8px"><p class="kick">Find a center</p>
    <form class="qsearch" id="cfind-form" onsubmit="return false"><input id="cfind-q" class="search" type="search" placeholder="Name, leader, city or zip code" aria-label="Find a religious, community or charity center by name, leader, city or zip code" value="${esc(CF.q)}" autocomplete="off" enterkeyhint="search"><button class="btn sico" type="button" data-act="cfind-go" aria-label="Search">${svg("search", 20, 2.2)}</button></form>
    <div class="row" style="gap:10px;flex-wrap:wrap"><a class="vref small" href="#centers" data-act="cfind-near">Centers near me</a>${cfList().length ? `<a class="vref small" href="#centers" data-act="cfind-mine">Centers I follow · ${cfList().length}</a>` : ""}</div></section>`;
}
async function cfZips() { if (CF.zips || CF.zbusy) return; CF.zbusy = 1; try { const t = await (await fetch("data/zips.txt")).text(), m = new Map(); for (const l of t.split("\n")) { const p = l.split(" "); if (p.length === 3) m.set(p[0], [p[1] / 100, p[2] / 100]); } CF.zips = m; } catch (e) { CF.zips = new Map(); } CF.zbusy = 0; if (route() === "centers") render(); }
/* where a postal code is: a US zip from the table; any other code from the directory's own centers that carry it */
function cfPostal(q) {
  const t = String(q || "").trim(), us = /^\d{5}(-\d{4})?$/.exec(t);
  if (us) { if (!CF.zips) { cfZips(); return { wait: 1 }; } const p = CF.zips.get(t.slice(0, 5)); if (p) return { lat: p[0], lng: p[1], label: t.slice(0, 5) }; }
  if (!/\d/.test(t) || t.length > 10 || !CENTERS) return null;
  const k = t.replace(/\s+/g, "").toUpperCase(), hit = CENTERS.filter(c => c.lat != null && String(c.postal || "").replace(/\s+/g, "").toUpperCase() === k);
  return hit.length ? { lat: hit.reduce((s, c) => s + c.lat, 0) / hit.length, lng: hit.reduce((s, c) => s + c.lng, 0) / hit.length, label: t.toUpperCase() } : us ? { none: 1 } : null;
}
var cfMi = () => { const l = (S.profile && S.profile.loc) || {}; return /^(US|GB)$/i.test(l.cc || l.country_code || "") || /United (States|Kingdom)/i.test(l.country || "") || !l.country; };
var cfDist = km => { const mi = cfMi(), v = mi ? km / 1.609 : km; return (v < 10 ? v.toFixed(1) : Math.round(v)) + (mi ? " mi" : " km"); };
function cfResults() {
  if (!CENTERS) return { wait: 1 }; cfAnnotate();
  /* with no chip chosen, the member's default view leaves out centers on record as the other school; ones with nothing on record stay */
  const q = CF.q.trim(), tr = cfTr(), pass = c => (!tr || tr.includes(srcCode(c.tr))) && cfKindOk(c) && (typeof rgGone !== "function" || !rgGone("c:" + c.id) || rgAdmin()), here = cHere(); let list = [], head = "", from = null;
  if (CF.mine) { const ids = new Set(cfIds()); list = CENTERS.filter(c => ids.has(c.id) && pass(c)).map(c => ({ c })); head = "Centers you follow"; }
  else if (q) {
    const p = cfPostal(q); if (p && p.wait) return { wait: 1 };
    if (p && p.lat != null) { from = p; list = CENTERS.filter(c => c.lat != null && pass(c)).map(c => ({ c, km: cKm(p, c) })).sort((a, b) => a.km - b.km).slice(0, 200); head = "Closest to " + p.label; }
    else {
      const words = cFold(q).split(" ").filter(Boolean), full = cFold(q);
      for (const c of CENTERS) { if (!pass(c)) continue; let m = 0; for (const w of words) if (c.key.includes(w) || (c.lk && c.lk.includes(w)) || (c.ak && c.ak.includes(w))) m++; if (m < words.length) continue;
        list.push({ c, s: (c.n.startsWith(full) ? 4 : c.n.includes(full) ? 3 : c.ak && (" " + c.ak + " ").includes(" " + full + " ") ? 3.5 : c.lk && c.lk.includes(full) ? 2.8 : c.a.includes(full) || (c.ak && c.ak.includes(full)) ? 2.5 : 1), km: here && c.lat != null ? cKm(here, c) : null }); }
      list.sort((a, b) => b.s - a.s || (a.km == null ? 1e9 : a.km) - (b.km == null ? 1e9 : b.km) || a.c.name.localeCompare(b.c.name)); head = `Matching “${q}”`;
    }
  } else if (here) { list = CENTERS.filter(c => c.lat != null && pass(c)).map(c => ({ c, km: cKm(here, c) })).sort((a, b) => a.km - b.km).slice(0, 200); head = "Closest to " + (typeof cNear === "function" && cNear() ? cNear() : "you"); }
  else if (tr || CF.kind) { list = CENTERS.filter(pass).map(c => ({ c })).sort((a, b) => a.c.name.localeCompare(b.c.name)); head = tr ? CF_TR[tr] + " centers" : (CF_KINDS.find(x => x[0] === CF.kind) || [])[1] || "Centers"; }
  return { list, head, from, stated: CENTERS.reduce((n, c) => n + (c.tr ? 1 : 0), 0) };
}
function cfRow(x) {
  const c = x.c, f = cfGet(c.id), mine = cIsMine(centerPlace(c));
  return `<a class="chrow eprow tsm" href="#center-${esc(c.id)}" data-cid="${esc(c.id)}" style="text-decoration:none"><span class="tth epth cth">${cLogo(c, " in") || `<span class="ttile">${svg("people", 20, 1.6)}</span>`}</span><span class="sp" style="min-width:0"><span class="cht">${esc(c.name)}</span><span class="chm">${esc([c.city, c.region, c.cc && c.cc !== "US" ? c.cc : ""].filter(Boolean).join(", "))}${x.km != null ? " · " + cfDist(x.km) : ""}</span><span class="chm">${esc([c.kind, c.tr ? CF_TR[c.tr] : "", c.leader ? c.leader : "", mine ? "Your primary" : f ? "Following" : ""].filter(Boolean).join(" · "))}</span></span>${svg("chev", 18)}</a>`;
}
function viewCenters() {
  const r = cfResults(), tr = cfTr(), tabs = typeof comSeg === "function" ? comSeg("community") : "";
  const box = `<section class="card fcol" id="cs-box" style="gap:10px"><p class="kick">Find a religious, community or charity center</p><p class="muted small" id="cs-indep" style="margin:-4px 0 0">Independent directory. Inclusion does not imply affiliation with or endorsement of Entrusted. ${typeof rgHow !== "undefined" ? rgHow : ""}</p>
    <form class="qsearch" id="cs-form" onsubmit="return false"><input id="cs-q" class="search" type="search" placeholder="Name, leader, city or zip code" aria-label="Find by name, leader, city or zip code" value="${esc(CF.q)}" autocomplete="off" enterkeyhint="search"><button class="btn sico" type="button" data-act="cs-go" aria-label="Search">${svg("search", 20, 2.2)}</button></form>
    <div class="chips" id="cs-tr" role="group" aria-label="Tradition on record">${(t => SRC_CHIPS.slice(0, 3).map(([k, l]) => `<button class="chip${t.includes(k) ? " gold" : " out"}" data-act="cs-tr" data-v="${k}" aria-pressed="${t.includes(k)}">${t.includes(k) ? "✓ " : ""}${k === "g" ? "None on record" : l}</button>`).join(""))(cfTr() || "gsh")}${cfAny() ? `<button class="chip${CF.mine ? " gold" : " out"}" data-act="cs-mine" aria-pressed="${!!CF.mine}">Centers I follow</button>` : ""}${CF.q || CF.tr || CF.mine || CF.kind ? `<button class="chip out" data-act="cs-clear">Clear</button>` : ""}</div>
    <div class="chips" id="cs-kind" role="group" aria-label="Kind of center">${CF_KINDS.map(([k, l]) => `<button class="chip${(CF.kind || "") === k ? " gold" : " out"}" data-act="cs-kind" data-v="${k}" aria-pressed="${(CF.kind || "") === k}">${l}</button>`).join("")}</div>
    ${CF.tr == null && dvSrc() ? `<p class="muted small" id="cs-dv" style="margin:0">Opened on your default view. Tap a switch above to change it for this visit.</p>` : ""}
    ${tr && !r.wait ? `<p class="muted small" id="cs-trnote" style="margin:0">${r.stated} of ${CENTERS.length.toLocaleString()} centers have a tradition on record so far. A center is listed as Sunni or Shia only when it, or the Entrusted team, has said so; the rest have none on record.</p>` : ""}</section>`;
  if (r.wait) return `${tabs}${box}<p class="muted dots">Opening the directory</p>`;
  const list = r.list || [], shown = list.slice(0, CF.n);
  return `${tabs}${box}<section class="card fcol" id="cs-res" style="gap:8px">${r.head ? `<p class="kick">${esc(r.head)} · ${list.length >= 200 && (r.from || !CF.q) ? "the nearest 200" : list.length}</p>` : ""}
    ${shown.length ? `<div class="fcol" id="cs-list" style="gap:6px">${shown.map(cfRow).join("")}</div>${list.length > shown.length ? `<button class="btn sec" id="cs-more" data-act="cs-more">Show 20 more</button>` : ""}` : `<p class="muted" id="cs-none">${CF.q ? (tr ? "No center with that tradition on record matches. Turn the other switches back on." : /^\d{5}/.test(CF.q.trim()) ? "That zip code isn’t in the table. Try a city or a name." : "Nothing in the directory matches. Try a city, a shorter name, or a zip code.") : CF.mine ? "You don’t follow a center yet." : CF.tr ? "No center has that tradition on record yet." : "Type a name, a leader, a city or a zip code. Add your location on your Profile to see the centers nearest you."}</p>`}
    <p class="muted small" style="margin:0">From the Entrusted directory of religious, community and charity centers.</p></section>`;
}

/* ---------- new at the centers I follow ---------- */
function cfNew() {
  if (typeof EVS === "undefined" || !EVS.list) return []; const keys = cfKeys(true); if (!keys.size) return [];
  const seenIds = new Set(((S.profile && S.profile.evseen) || []).map(x => x.id)), since = Date.now() - 14 * 864e5;
  return EVS.list.filter(e => keys.has(e.center_key) && e.state === "published" && !e.hidden && !e.mine && evUpcoming(e) && e.made && +new Date(e.made) > since && !seenIds.has(e.id) && !e.my).sort((a, b) => +new Date(a.at) - +new Date(b.at));
}
function cfNewCard() { const l = cfNew(); return l.length ? `<section class="card fcol" id="cf-new" style="gap:8px"><p class="kick">New at the centers you follow</p>${evListHtml(l.slice(0, 5), "cf-newlist", { rows: 1 })}</section>` : ""; }

/* ---------- a center's numbers, for its admins ---------- */
async function cfStatsLoad(c, force) {
  const P = window.APP_PLATFORM, k = cKey(c); if (!P || !P.api) { CF.stats[k] = { off: 1 }; return; } const st = CF.stats[k]; if (st && (st.busy || (!force && Date.now() - st.at < 30000))) return;
  CF.stats[k] = { ...(st || {}), busy: 1 }; try { CF.stats[k] = { d: await P.api("GET", "/api/community/stats?" + cxParams(c)), at: Date.now() }; } catch (e) { CF.stats[k] = { err: (e && e.message) || "It couldn’t be opened.", at: Date.now() }; }
  if (route() === "center-admin") render();
}
/* how it is used, beside the followers: questions, likes on its events, its talks. Counts only, never who liked. */
async function cfEngLoad(c, force) {
  const P = window.APP_PLATFORM, k = cKey(c); CF.eng = CF.eng || {}; if (!P || !P.api || !c.id) return; const st = CF.eng[k]; if (st && (st.busy || (!force && Date.now() - st.at < 30000))) return;
  CF.eng[k] = { ...(st || {}), busy: 1 }; try { CF.eng[k] = { d: await P.api("GET", "/api/engage/center?key=" + encodeURIComponent("c:" + c.id)), at: Date.now() }; } catch (e) { CF.eng[k] = { at: Date.now() }; }
  if (route() === "center-admin") render();
}
function cfEngCard(c) {
  const st = (CF.eng || {})[cKey(c)]; if (!st) { cfEngLoad(c); return ""; } const d = st.d; if (!d) return "";
  const tile = (n, l, idn) => `<div class="sbox" id="${idn}"><span class="serif" style="font-size:30px;color:var(--ink);display:block;line-height:1.1">${n}</span><span class="muted small">${l}</span></div>`;
  return `<section class="card fcol" id="ca-eng" style="gap:10px"><p class="kick">Questions and engagement</p>
      <div class="sgrid" id="ca-engtiles">${tile(d.questions, d.questions === 1 ? "question asked" : "questions asked", "ca-q")}${tile(d.waiting, "waiting for an answer", "ca-wait")}${tile(d.likes, d.likes === 1 ? "like on its events" : "likes on its events", "ca-up")}${tile(d.dislikes, d.dislikes === 1 ? "dislike on its events" : "dislikes on its events", "ca-down")}</div>
      <a class="btn${d.waiting ? "" : " sec"}" id="ca-msgs" href="#messages" data-act="cx-msgs" data-key="c:${esc(c.id)}">${svg("chat", 16)} ${d.waiting ? `Answer ${d.waiting} ${d.waiting === 1 ? "question" : "questions"}` : "Questions from members"}</a>
      ${(d.talks || []).length ? `<p class="fl">Talks and prayers from this ${esc(cWord())}</p>${d.talks.map(t => `<a class="int" data-talk="${esc(t.id)}" href="#lecture-${esc(t.id)}" style="text-decoration:none"><span class="sp"><span style="color:var(--ink);font-weight:600;display:block">${esc(t.name || "A talk")}</span><span class="muted small">${t.prayer ? "Prayer · " : ""}opened by ${t.opened} ${t.opened === 1 ? "member" : "members"} · ${t.up} ${t.up === 1 ? "like" : "likes"} · ${t.down} ${t.down === 1 ? "dislike" : "dislikes"}</span></span></a>`).join("")}` : `<p class="muted small" style="margin:0">No published talk or prayer names this ${esc(cWord())} yet. A member ticks “It comes from my center” when they add one.</p>`}
      <p class="muted small" style="margin:0">A like or a dislike is counted, never named. A member’s name comes with a question they send, and they are told so before they send it.</p></section>`;
}
function viewCenterAdmin() {
  const c = EVS.editC || myCenter(); if (!c) return `<p class="empty">Choose a center first.</p><a class="btn sec" href="#community">Community</a>`;
  const st = CF.stats[cKey(c)]; if (!st || (st.busy && !st.d)) { cfStatsLoad(c); return `<p class="muted dots">Opening</p>`; }
  if (st.off) return `<p class="empty">A center’s numbers are kept in the published app, not in this preview.</p><a class="btn sec" href="#community">Back</a>`;
  if (st.err) return `<p class="empty">${esc(st.err)}</p><a class="btn sec" href="${cxBackHash(c)}">Back</a>`;
  const d = st.d, day = t => new Date(t).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }), tile = (n, l, idn) => `<div class="sbox" id="${idn}"><span class="serif" style="font-size:30px;color:var(--ink);display:block;line-height:1.1">${n}</span><span class="muted small">${l}</span></div>`;
  const up = d.events.filter(e => e.at && +new Date(e.at) > Date.now() - 6 * 3600e3), past = d.events.filter(e => !up.includes(e));
  const evRowA = e => `<details class="hadbox" data-ev="${esc(e.id)}"><summary><span class="sp"><span style="color:var(--ink);font-weight:600;display:block">${esc(e.name || "An event")}</span><span class="muted small">${e.at ? esc(day(e.at)) + " · " : ""}${e.views} ${e.views === 1 ? "view" : "views"} by ${e.viewers} ${e.viewers === 1 ? "member" : "members"} · ${e.going.length} going · ${e.maybe.length} maybe${e.no ? " · " + e.no + " not going" : ""}${(() => { const k = (((CF.eng || {})[cKey(c)] || {}).d || {}).per || {}, x = k[e.id]; return x && (x.up || x.down) ? ` · ${x.up} ${x.up === 1 ? "like" : "likes"}${x.down ? ` · ${x.down} ${x.down === 1 ? "dislike" : "dislikes"}` : ""}` : ""; })()}${e.state !== "published" ? " · " + e.state : ""}</span></span></summary>
      <div class="fcol" style="gap:6px;padding-top:8px">${e.going.length ? `<p class="small" style="margin:0"><b>Going:</b> ${e.going.map(esc).join(", ")}</p>` : `<p class="muted small" style="margin:0">Nobody has said they are going yet.</p>`}${e.maybe.length ? `<p class="small" style="margin:0"><b>Maybe:</b> ${e.maybe.map(esc).join(", ")}</p>` : ""}<a class="vref small" href="#event-${esc(e.id)}">Open the event</a></div></details>`;
  return `<section class="card fcol" id="ca-head" style="gap:10px"><p class="kick">${esc(c.name)} · for its admins</p><p class="muted small" style="margin:0">Only this page’s admins and the Entrusted team see this. Members are never shown how many follow a center.</p>
      <div class="sgrid" id="ca-tiles">${tile(d.followers, d.followers === 1 ? "follower" : "followers", "ca-fol")}${tile(d.primary, "chose it as primary", "ca-prim")}${tile(d.notify, "asked to hear of new events", "ca-not")}${tile(d.visits.d30, "page visits, last 30 days", "ca-v30")}${tile(d.visits.total, "page visits in all", "ca-vall")}${tile(d.visits.members, d.visits.members === 1 ? "member has visited" : "members have visited", "ca-vm")}</div>
      <div class="row" style="gap:8px;flex-wrap:wrap"><button class="mini" data-act="ca-refresh">${svg("refresh", 13)} Refresh</button><button class="mini" data-act="share" data-r="center-${esc(c.id || "")}">${svg("share", 13)} Share the page</button>${c.id ? `<button class="mini" data-act="cf-qr" data-id="${esc(c.id)}">${svg("grid", 13)} QR code</button>` : ""}</div></section>
    ${cfEngCard(c)}
    <section class="card fcol" id="ca-list" style="gap:8px"><p class="kick">Followers · ${d.followers}</p>
      ${d.list.length ? d.list.map(f => `<div class="int" data-fol><span class="sp"><span style="color:var(--ink)">${esc(f.name)}</span><span class="muted small" style="display:block">${f.primary ? "Primary · " : ""}since ${esc(day(f.since))}${f.email_ok ? " · may be emailed" : ""}</span></span></div>`).join("") : `<p class="muted small">No follower has chosen to show their name yet.</p>`}
      ${d.unnamed ? `<p class="muted small" id="ca-unnamed" style="margin:0">${d.unnamed} more ${d.unnamed === 1 ? "member follows" : "members follow"} without showing a name. That is their choice to make.</p>` : ""}
      <div class="fcol" style="gap:6px"><button class="btn sec" id="ca-export" data-act="ca-export"${d.emails ? "" : " disabled"}>${svg("mail", 16)} Download the email list · ${d.emails}</button><p class="muted small" style="margin:0">Only followers who turned on “Let it email me”. Use it for this ${esc(cWord())}’s own messages, and take a person off when they ask.</p></div></section>
    <section class="card fcol" id="ca-events" style="gap:8px"><p class="kick">Events · views and who is coming</p>${d.events.length ? `${up.length ? `<p class="fl">Upcoming</p>${up.slice().reverse().map(evRowA).join("")}` : ""}${past.length ? `<p class="fl">Past</p>${past.slice(0, 30).map(evRowA).join("")}` : ""}` : `<p class="muted small">No event has been published for this ${esc(cWord())} yet.</p>`}
      <p class="muted small" style="margin:0">A member who answers Going or Maybe is told the hosts see their name.</p></section>
    <a class="btn sec" href="${cxBackHash(c)}">Back to the page</a>`;
}

/* how many follow a speaker or a channel: for the Entrusted admins, who stand in for a speaker or channel that has no account here.
   (Dec 25 2026, late: "A mosque, speaker and channel should be able to see how many followers". A member is still never shown a count.) */
function folAdminCount(id) {
  if (typeof srcAdmin !== "function" || !srcAdmin()) return ""; const P = window.APP_PLATFORM; if (!P || !P.api) return "";
  if (!CF.fcounts) { if (!CF.fcBusy) { CF.fcBusy = 1; P.api("GET", "/api/admin/follows").then(j => { CF.fcounts = {}; for (const c of j.counts || []) CF.fcounts[c.target_id] = c.n; }).catch(() => { CF.fcounts = {}; }).then(() => { CF.fcBusy = 0; if (/^who-/.test(route())) render(); }); } return ""; }
  const n = CF.fcounts[id] || 0; return `<p class="small" id="who-fcount" style="margin:0;color:var(--ink)"><b>${n}</b> ${n === 1 ? "follower" : "followers"} <span class="muted">· shown to admins only</span></p>`;
}

/* ---------- wiring ---------- */
function cfVisit(c) { const P = window.APP_PLATFORM; if (!P || !P.api || !c || !c.name) return; const k = cKey(c), t = CF.visited[k]; if (t && Date.now() - t < 30 * 60000) return; CF.visited[k] = Date.now(); P.api("POST", "/api/community/visit", { center: cxRef(c) }).catch(() => {}); }
function wireCfollow(r) {
  if (!CF.prof || !CF.meta) cfMetaLoad();
  let m; if (r === "community" && typeof myCenter === "function" && myCenter()) { const c = myCenter();
    /* a new primary center starts with nothing shown of the member: what the last one could see is not carried over */
    if (S.profile.cprimId !== (c.id || "")) { if (S.profile.cprimId !== undefined && S.profile.cprim) { S.profile.cprim = null; } Store.saveProfile({ cprim: S.profile.cprim || null, cprimId: c.id || "" }); }
    cfVisit(c); cfSync(); }
  else if ((m = /^center-(EL-.+)$/.exec(r)) && CENTERS) { const c = centerById(m[1]); if (c) cfVisit(centerPlace(c)); }
  else if ((m = /^event-(e[0-9a-f]+)$/.exec(r))) { const P = window.APP_PLATFORM; if (P && P.api && !CF.viewed[m[1]]) { CF.viewed[m[1]] = 1; P.api("POST", "/api/community/events/" + m[1] + "/view").catch(() => {}); } }
  if (r === "centers" || r === "centers-mine") { if (!CENTERS) loadCenters(); const i = $("#cs-q"); if (i && !i.dataset.w) { i.dataset.w = "1"; i.addEventListener("keydown", ev => { if (ev.key === "Enter") { ev.preventDefault(); CF.q = i.value; CF.n = 20; CF.mine = 0; render(); } }); } }
  const b = $("#cfind-q"); if (b && !b.dataset.w) { b.dataset.w = "1"; b.addEventListener("keydown", ev => { if (ev.key === "Enter") { ev.preventDefault(); CF.q = b.value; CF.n = 20; CF.mine = 0; location.hash = "#centers"; } }); }
  if (r === "center-admin") { const c = EVS.editC || (typeof myCenter === "function" ? myCenter() : null); if (c) cfStatsLoad(c); }
}
document.addEventListener("click", async ev => {
  const b = ev.target.closest("[data-act]"); if (!b) return; const a = b.dataset.act;
  if (a === "cfind-go") { const i = $("#cfind-q"); CF.q = i ? i.value : ""; CF.n = 20; CF.mine = 0; location.hash = "#centers"; }
  else if (a === "cfind-near") { CF.q = ""; CF.mine = 0; CF.n = 20; }
  else if (a === "cfind-mine") { CF.q = ""; CF.mine = 1; CF.n = 20; }
  else if (a === "cs-go") { const i = $("#cs-q"); CF.q = i ? i.value : ""; CF.n = 20; CF.mine = 0; render(); }
  else if (a === "cs-tr") { const i = $("#cs-q"); if (i) CF.q = i.value; CF.tr = srcToggle(cfTr(), b.dataset.v, "gsh"); CF.n = 20; render(); }
  else if (a === "cs-mine") { CF.mine = CF.mine ? 0 : 1; CF.n = 20; render(); }
  else if (a === "cs-clear") { CF.q = ""; CF.tr = null; CF.mine = 0; CF.kind = ""; CF.n = 20; render(); }
  else if (a === "cs-kind") { const i = $("#cs-q"); if (i) CF.q = i.value; CF.kind = b.dataset.v || ""; CF.n = 20; render(); }
  else if (a === "cs-more") { CF.n += 20; render(); }
  else if (a === "cf-open") { const c = b.dataset.prim ? myCenter() : (centerById(b.dataset.id) && centerPlace(centerById(b.dataset.id))); if (!c) return; CF.sheet = null; cfSheet(c, !!b.dataset.prim); }
  else if (a === "cf-sw") { const s = CF.sheet; if (!s) return; const k = b.dataset.k; s[k] = !s[k]; if (k === "named" && !s.named) s.email = false; if (k === "email" && s.email) s.named = true; cfSheet(s.c, s.prim); }
  else if (a === "cf-save") { const s = CF.sheet; if (!s) return; const rec = { notify: s.notify ? 1 : 0, named: s.named ? 1 : 0, email: s.email && s.named ? 1 : 0 };
    if (s.prim) await Store.saveProfile({ cprim: rec }); else { const was = cfGet(s.id); await Store.saveProfile({ cfollow: cfList().filter(f => f.id !== s.id).concat([{ id: s.id, name: s.c.name, address: s.c.address || "", at: was ? was.at : Date.now(), ...rec }]) }); toast(was ? "Saved." : "Following " + s.c.name + "."); }
    const d = $("#cf-sheet"); if (d) d.remove(); CF.sheet = null; cfSync(); render(); }
  else if (a === "cf-un") { const s = CF.sheet; if (!s) return; await Store.saveProfile({ cfollow: cfList().filter(f => f.id !== s.id) }); const d = $("#cf-sheet"); if (d) d.remove(); CF.sheet = null; cfSync(); toast("You no longer follow " + s.c.name + "."); render(); }
  else if (a === "cf-qr") { const c = centerById(b.dataset.id), m = typeof myCenter === "function" ? myCenter() : null; if (c) cfQr(centerPlace(c)); else if (m && m.id === b.dataset.id) cfQr(m); }
  else if (a === "cf-copy") { try { await navigator.clipboard.writeText(b.dataset.u); toast("The link is copied."); } catch (e) { toast("Copy it from the line above."); } }
  else if (a === "cx-trad") { const c = centerById(b.dataset.id), P = window.APP_PLATFORM; if (!c || !P || !P.api) return; const pl = centerPlace(c), x = cxOf(pl); if (!x || !x.can) return;
    try { await P.api("PUT", "/api/community/page", { ...cxRef(pl), page: { ...(x.page || {}), tradition: b.dataset.v || "" } }); await cxLoad(pl, true); await cfMetaLoad(true); toast(b.dataset.v ? "Recorded as " + CF_TR[b.dataset.v] + "." : "Its tradition is no longer stated."); } catch (e) { toast((e && e.message) || "It couldn’t be saved."); } render(); }
  else if (a === "ca-refresh") { const c = EVS.editC || myCenter(); if (c) { cfEngLoad(c, true); await cfStatsLoad(c, true); render(); } }
  else if (a === "ca-export") { const c = EVS.editC || myCenter(), P = window.APP_PLATFORM; if (!c || !P || !P.api) return;
    try { const j = await P.api("GET", "/api/community/stats/export?" + cxParams(c)), u = URL.createObjectURL(new Blob(["\ufeff" + j.csv], { type: "text/csv;charset=utf-8" })), l = document.createElement("a"); l.href = u; l.download = (c.name.replace(/[^\w ]+/g, "").trim().replace(/\s+/g, "-").slice(0, 40) || "center") + "-email-list.csv"; document.body.append(l); l.click(); l.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000); toast(j.n + (j.n === 1 ? " address" : " addresses") + " in the file."); } catch (e) { toast((e && e.message) || "The list couldn’t be made."); } }
});
