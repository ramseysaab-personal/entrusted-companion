/* Branding, serving, and asking a center (Dec 26 2026; Astra's release EL-2026.12.26.3).
   Ramsey: "My goal in this is to make religious centers, people and publishers feel like the entrusted app is their home online. I want
   everyone to feel like we just enabled their brand and cause and gave them a forum and a mobile app to present it." "Allow a user admin for
   their center to be able to upload logos and banners to overwrite what is in the KB." "sometimes there is a direct question to the imam or
   religious leader or the center only the center can answer." "Let's have separate donating money to causes from actually going out in the
   real world and serving the community."

   BRANDING. A profile is a center ("c:<directory id>") or a person, an organization or a channel ("w:<follow id>"). What is shown, field by
   field (the Claude Import Guide, row 76): "show none" first; then the picture its own manager uploaded; then the knowledge base's
   suggested picture, but ONLY once an Entrusted admin approved it for that profile ("Opened alone does not grant publication rights… Use
   approved artwork only", row 71); otherwise initials. The suggestions are data/brand.json (src/build_brand.py). A suggested picture is
   loaded from the profile's own site by the member's device: it is never downloaded, stored or rehosted by Entrusted.
   Who manages a profile: a center's admins; for a person, organization or channel, a member whose claim the Entrusted team approved
   ("Claim this profile"). The server checks it on every change.

   SERVING. data/service.json (src/build_service.py) holds the sheet's ways to serve, every word the sheet's. They are undated: none is an
   event, and the app never makes an event from one. A way to serve opens the host's own page; nothing personal is sent from here.

   ASKING. One question, one thread, answered by the profile's managers. The member's name goes with it and the page says so first. */
var BR = { kb: null, srv: null, at: 0, busy: 0, mine: [], counts: {}, claims: [], sheet: null, adm: null };
var SV = { d: null, busy: 0, give: "", cause: "", n: 12 };
var ASK = { can: {}, key: "", list: null, at: 0, th: {}, busy: 0 };
var SCAN = { res: null, busy: 0, url: "", msg: "", pick: {} };

/* ---------- branding ---------- */
function brandLoad(force) {
  if (!BR.kb && !BR.kbBusy) { BR.kbBusy = 1; fetch("data/brand.json").then(r => r.json()).then(d => { BR.kb = d || {}; BR.kbBusy = 0; brandRedraw(); }).catch(() => { BR.kb = {}; BR.kbBusy = 0; }); }
  const P = window.APP_PLATFORM; if (!P || !P.api) { BR.srv = BR.srv || {}; return; } if (BR.busy || (!force && BR.srv && Date.now() - BR.at < 60e3)) return; BR.busy = 1; BR.at = Date.now();
  P.api("GET", "/api/brand").then(d => { BR.busy = 0; const was = JSON.stringify([BR.srv, BR.mine, BR.claims]); BR.srv = (d && d.brand) || {}; BR.mine = (d && d.mine) || []; BR.counts = (d && d.counts) || {}; BR.claims = (d && d.claims) || []; { const mg = JSON.stringify([BR.managed, BR.gone]); BR.managed = (d && d.managed) || []; BR.gone = (d && d.gone) || []; if (mg !== JSON.stringify([BR.managed, BR.gone])) { if (typeof tfReset === "function") tfReset(); setTimeout(brandRedrawAll, 0); } } if (was !== JSON.stringify([BR.srv, BR.mine, BR.claims])) brandRedraw(); }).catch(() => { BR.busy = 0; BR.srv = BR.srv || {}; });
}
function brandRedrawAll() { if (S.loaded && !/^(new|entry-|listing-rights|event-add|event-edit|lecture-add|prayer-add|practice-add|center-edit|group-add)/.test(route()) && !document.querySelector("textarea:focus,input:focus")) render(); }
function brandRedraw() { if (S.loaded && /^(community|centers|center-|who-|charity|serve|notifications|brand-review|events|event-|following|search)/.test(route())) render(); if (typeof ntfBell === "function") ntfBell(); }
function brandOf(key, place) {
  if (!BR.kb || !BR.srv) brandLoad(); const isC = /^c:/.test(key), id = String(key).slice(2), kb = (((BR.kb || {})[isC ? "centers" : "who"]) || {})[id] || {}, s = ((BR.srv || {})[key]) || {};
  let page = ""; if (isC && typeof cMeta === "function") { const c = place || (typeof centerById === "function" && centerById(id) ? centerPlace(centerById(id)) : null); if (c) page = cMeta(c).logoImg || ""; }
  const logo = s.noLogo ? null : page ? { pub: page } : s.logo ? { pub: s.logo } : s.kbLogo && kb.logo ? { url: kb.logo } : null;
  const banner = s.noBanner ? null : s.banner ? { pub: s.banner } : s.kbBanner && kb.banner ? { url: kb.banner } : null, ok = !!(s.kbLogo || s.kbBanner);
  return { logo, banner, c1: s.c1 || (ok ? kb.c1 : "") || "", c2: s.c2 || (ok ? kb.c2 : "") || "", vol: s.vol || kb.vol || "", volLabel: s.volLabel || kb.volLabel || "", kb, s };
}
function brandImg(src, alt) { return src.pub ? pubImg(src.pub, alt || "", "bimg") : `<img class="bimg" src="${esc(src.url)}" alt="${esc(alt || "")}" loading="lazy" referrerpolicy="no-referrer" data-ext="1">`; }
/* a picture from another site that does not load is taken away, so the profile and its buttons are never hidden behind it (Guide, row 70) */
document.addEventListener("error", ev => { const t = ev.target; if (!t || !t.matches || !t.matches("img.bimg[data-ext]")) return; const box = t.closest(".bban,.blogo,.clogo,.npic,.cand"); if (box && box.classList.contains("bban")) box.remove(); else if (box) { box.classList.add("bfail"); t.remove(); if (!box.textContent.trim() && box.dataset.ini) box.textContent = box.dataset.ini; } else t.remove(); }, true);
var brandIni = name => String(name || "").replace(/[^\p{L}\p{N} ]+/gu, " ").trim().split(/\s+/).slice(0, 2).map(w => w[0] || "").join("").toUpperCase();
function brandBanner(key) { const b = brandOf(key); return (b.banner ? `<div class="bban" data-key="${esc(key)}">${brandImg(b.banner, "")}</div>` : "") + (b.c1 ? `<div class="baccent" style="background:linear-gradient(90deg,${b.c1},${b.c2 || b.c1})"></div>` : ""); }
function brandLogo(key, name, round, cls) { const b = brandOf(key); return `<span class="blogo${round ? " round" : ""}${cls || ""}" data-ini="${esc(brandIni(name))}">${b.logo ? brandImg(b.logo, name + (round ? "" : " logo")) : esc(brandIni(name))}</span>`; }
function brandHead(key, name, round) { return `${brandBanner(key)}<div class="bhead" id="brand-head">${brandLogo(key, name, round)}</div>`; }
/* a center's logo in a row or a header: what its admins uploaded, or an approved suggestion; nothing otherwise (the row keeps its plain tile) */
function brandCenterLogo(c, cls) { if (!c || !c.id) return ""; const b = brandOf("c:" + c.id, c.name ? c : null); return b.logo ? `<span class="clogo${cls || ""}">${b.logo.pub ? pubImg(b.logo.pub, c.name + " logo", "tthi") : `<img class="tthi bimg" src="${esc(b.logo.url)}" alt="${esc(c.name)} logo" loading="lazy" referrerpolicy="no-referrer" data-ext="1">`}</span>` : ""; }
var brandManages = key => (typeof prIsAdmin === "function" && prIsAdmin()) || BR.mine.includes(key) || (/^c:/.test(key) && typeof EVS !== "undefined" && (EVS.adminOf || []).includes("kb:" + key.slice(2)));
/* suggested pictures no Entrusted admin has looked at yet */
function brandWaiting() { if (!BR.kb || !BR.srv) { brandLoad(); return []; } const out = []; for (const [grp, pre] of [["who", "w:"], ["centers", "c:"]]) for (const id of Object.keys(BR.kb[grp] || {})) { const e = BR.kb[grp][id], s = BR.srv[pre + id] || {}; if ((e.logo || e.banner) && !s.kbSeen && !s.kbLogo && !s.kbBanner) out.push({ key: pre + id, e }); } return out; }
function brandName(key) { const id = key.slice(2); if (/^c:/.test(key)) { const c = typeof centerById === "function" ? centerById(id) : null; return c ? c.name : id; } const t = typeof folGet === "function" && FOL ? folGet(id) : null; return t ? t.name : id; }
/* what a person, an organization or a channel says of itself, written by whoever manages the page: a few lines, its own site, its links */
function brandAbout(key) {
  const s = brandOf(key).s || {}, so = s.so || {}, chips = (s.site ? `<a class="chip" href="${esc(s.site)}" target="_blank" rel="noopener">${svg("link", 13)} Website</a>` : "") + (typeof SOC !== "undefined" ? SOC.filter(([k]) => so[k]).map(([k, l, ic]) => `<a class="chip soc" href="${esc(so[k])}" target="_blank" rel="noopener" data-k="${k}" aria-label="${esc(l)}: opens in a new tab">${typeof socIcon === "function" ? socIcon(k, ic) : ""} ${esc(l)}</a>`).join("") : "");
  return `${s.about ? `<div class="fcol" id="who-about" style="gap:8px">${String(s.about).split(/\n{2,}/).map(p => `<p>${esc(p)}</p>`).join("")}</div>` : ""}${chips ? `<div class="chips" id="who-links">${chips}</div>` : ""}`;
}
/* a member asks to manage a page: a center's, a person's, an organization's or a channel's (Dec 26 2026: "make it easy for whoever finds
   their own content to say, 'This is me. I am the admin'… Make it easy for somebody to organically take ownership"). The Entrusted
   admins decide; several members can manage one page. */
function brandClaimRow(key, label, isC) {
  const P = window.APP_PLATFORM; if (!P || !P.api || brandManages(key)) return ""; const cl = BR.claims.find(c => c.key === key && c.state === "asked");
  return cl ? `<p class="soft small" id="brand-claimed" style="margin:0">You asked to manage this page. The Entrusted team will confirm it with you, and you are told here when they decide.</p>`
    : `<div class="soft fcol" id="brand-own" style="gap:8px"><p class="small" style="margin:0;color:var(--ink)"><b>${isC ? "Are you part of this center?" : "Is this you, or do you speak for them?"}</b> ${isC ? "Its team can manage this page: its details and links, events, groups, pictures, and the questions members send." : "You can manage this page: what it says, its links, picture and banner, and the questions members send."}</p>
      <button class="btn sec" id="brand-claim" data-act="brand-claim" data-key="${esc(key)}" data-label="${esc(label)}">${svg("check", 16)} ${isC ? "Ask to manage this page" : "This is me · Ask to manage this page"}</button></div>`;
}
/* under a person's, an organization's or a channel's Follow button */
function brandTools(key, label) {
  const b = brandOf(key), P = window.APP_PLATFORM, man = brandManages(key), cl = BR.claims.find(c => c.key === key && (c.state === "asked" || c.state === "approved")), n = BR.counts[key];
  return `${b.vol ? `<a class="btn sec" id="who-vol" href="${esc(b.vol)}" target="_blank" rel="noopener">${svg("heart", 16)} ${esc(b.volLabel || "Get involved")}</a>` : ""}${askBtn(key, label, { kind: "who", id: key.slice(2), title: label })}
    ${man ? `<div class="soft fcol" id="brand-tools" style="gap:8px"><p class="kick" style="color:var(--ol800)">You manage this profile</p>${n != null ? `<p class="small" id="brand-fcount" style="margin:0;color:var(--ink)"><b>${n}</b> ${n === 1 ? "member follows" : "members follow"} this profile. Only its managers see this.</p>` : ""}
      <div class="row" style="gap:8px;flex-wrap:wrap"><button class="mini" id="brand-editbtn" data-act="brand-edit" data-key="${esc(key)}" data-label="${esc(label)}">${svg("edit", 13)} Edit this page</button><a class="mini" href="#messages" data-act="ask-list" data-key="${esc(key)}">${svg("chat", 13)} Questions</a></div></div>`
      : brandClaimRow(key, label, false)}`;
}
function brandSheet() {
  const s = BR.sheet; if (!s) return; const d = s.d, isC = /^c:/.test(s.key), b = brandOf(s.key), adm = typeof prIsAdmin === "function" && prIsAdmin(), kb = b.kb || {};
  const pic = (k, lab, hint) => `<div class="fcol" style="gap:6px"><span class="fl">${lab}</span><div class="row" style="align-items:center;gap:10px;flex-wrap:wrap">${d[k] ? `<span class="${k === "banner" ? "tth epth" : "clogo"}">${pubImg(d[k], "", "tthi")}</span>` : ""}<button type="button" class="mini" data-act="brand-pick" data-k="${k}">${svg("image", 14)} ${d[k] ? "Choose another" : "Upload"}</button>${d[k] ? `<button type="button" class="mini" data-act="brand-clear" data-k="${k}">Remove</button>` : ""}
      <button type="button" class="chip${d[k === "logo" ? "noLogo" : "noBanner"] ? " gold" : " out"}" data-act="brand-none" data-k="${k}" aria-pressed="${!!d[k === "logo" ? "noLogo" : "noBanner"]}">Show none</button></div><span class="muted small">${hint}</span></div>`;
  sheet("brand-sheet", `<div class="row" style="align-items:center"><h2 class="serif sp" style="font-size:22px;font-weight:500">${esc(s.label)}</h2>${closeX("brand-sheet")}</div>
    <p class="muted small" style="margin:0">What you add here is public: every member who opens this page sees it. Use words and pictures you have the right to use.</p>
    ${isC ? `<p class="small" style="margin:0">A center’s logo is added on <b>Edit the page</b>. Here are its banner and colors.</p>` : pic("logo", "Portrait or logo", "A square picture works best.")}
    ${pic("banner", "Banner", "A wide picture, about three times as wide as it is tall. Text inside a banner can be cut off on a phone.")}
    <div class="fcol" style="gap:6px"><span class="fl">Two colors of your own (a thin line under the banner)</span><div class="row" style="gap:10px;align-items:center"><input type="color" id="brand-c1" value="${esc(d.c1 || "#5E6B3B")}" aria-label="First color"><input type="color" id="brand-c2" value="${esc(d.c2 || d.c1 || "#5E6B3B")}" aria-label="Second color"><button type="button" class="chip${d.c1 ? " out" : " gold"}" data-act="brand-nocolor" aria-pressed="${!d.c1}">No colors</button></div></div>
    ${isC ? "" : `<div class="fcol" style="gap:4px"><label class="fl" for="brand-about">About (a few lines, in your own words)</label><textarea id="brand-about" class="fi" rows="4" maxlength="2400" placeholder="Who you are and what you teach or publish">${esc(d.about || "")}</textarea></div>
    <div class="fcol" style="gap:4px"><label class="fl" for="brand-site">Website</label><input id="brand-site" class="fi" value="${esc(d.site || "")}" placeholder="https://" autocomplete="off"></div>
    <details class="dmore" id="brand-so"${Object.keys(d.so || {}).length ? " open" : ""}><summary><span class="fl">Social links</span> ${svg("chev", 14)}</summary><div class="fcol" style="gap:6px;margin-top:8px">${(typeof SOC !== "undefined" ? SOC.filter(([k]) => k !== "discord") : []).map(([k, l]) => `<input class="fi" data-so="${k}" value="${esc((d.so || {})[k] || "")}" placeholder="${esc(l)} link" aria-label="${esc(l)} link" autocomplete="off">`).join("")}</div></details>
    <div class="fcol" style="gap:4px"><label class="fl" for="brand-vol">Where to volunteer or get involved (optional)</label><input id="brand-vol" class="fi" value="${esc(d.vol || "")}" placeholder="https://" autocomplete="off"></div>`}
    ${adm && (kb.logo || kb.banner) ? `<div class="soft fcol" id="brand-kb" style="gap:8px"><p class="kick" style="color:var(--ol800)">A suggested picture</p><p class="muted small" style="margin:0">Found on their own site${kb.src ? ` (<a class="vref wrapok" href="${esc(kb.src)}" target="_blank" rel="noopener">${esc(cHost(kb.src))}</a>)` : ""}. Members see a suggestion only after you approve it here.${kb.note ? " " + esc(kb.note) : ""}</p>
      ${kb.logo ? `<label class="row" style="gap:10px;align-items:center"><input type="checkbox" id="brand-kblogo"${d.kbLogo ? " checked" : ""}><span class="cand clogo"><img class="tthi bimg" src="${esc(kb.logo)}" alt="" loading="lazy" referrerpolicy="no-referrer" data-ext="1"></span><span class="sp small">Use this ${isC ? "logo" : "portrait or logo"}</span></label>` : ""}
      ${kb.banner ? `<label class="row" style="gap:10px;align-items:center"><input type="checkbox" id="brand-kbbanner"${d.kbBanner ? " checked" : ""}><span class="cand tth epth"><img class="tthi bimg" src="${esc(kb.banner)}" alt="" loading="lazy" referrerpolicy="no-referrer" data-ext="1"></span><span class="sp small">Use this banner</span></label>` : ""}
      <label class="row" style="gap:10px;align-items:center"><input type="checkbox" id="brand-lock"${d.lock ? " checked" : ""}><span class="sp small">Lock this profile’s pictures (only the Entrusted team can change them)</span></label></div>` : ""}
    ${s.msg ? `<p class="small" role="alert" style="color:#8a2b1f;margin:0">${esc(s.msg)}</p>` : ""}
    <p class="muted small" id="brand-own-note" style="margin:0">Upload only material you own or are authorized to share.</p><button class="btn" id="brand-save" data-act="brand-save">Save</button><input type="file" id="brand-file" accept="image/*" hidden>`);
}
function brandSheetRead() { const s = BR.sheet; if (!s || !$("#brand-sheet")) return; const v = id => document.getElementById(id), d = s.d; if (d.c1 !== "" && v("brand-c1")) { d.c1 = v("brand-c1").value; d.c2 = v("brand-c2").value; } if (v("brand-vol")) d.vol = v("brand-vol").value.trim(); if (v("brand-about")) d.about = v("brand-about").value; if (v("brand-site")) d.site = v("brand-site").value.trim();
  if (document.querySelector("#brand-sheet [data-so]")) { d.so = {}; document.querySelectorAll("#brand-sheet [data-so]").forEach(i => { if (i.value.trim()) d.so[i.dataset.so] = i.value.trim(); }); }
  if (v("brand-kblogo")) d.kbLogo = v("brand-kblogo").checked; if (v("brand-kbbanner")) d.kbBanner = v("brand-kbbanner").checked; if (v("brand-lock")) d.lock = v("brand-lock").checked; }
function claimSheet(key, label) {
  const isC = /^c:/.test(key);
  sheet("claim-sheet", `<div class="row" style="align-items:center"><h2 class="serif sp" style="font-size:22px;font-weight:500">Manage ${esc(label)}</h2>${closeX("claim-sheet")}</div>
    <p style="margin:0">${isC ? "If you serve at this center, you can manage its page here: its details and links, events, groups, pictures, and the questions members send. Others from the center can ask too; a page can have several managers." : "If this page is you, or an organization or channel you speak for, you can manage it here: what it says, its links, picture and banner, and the questions members send. A page can have several managers."}</p>
    <p class="muted small" style="margin:0">The Entrusted team confirms each request with the ${isC ? "center" : "person or organization"} before approving it. Following a page, or typing an address here, never grants it. What you write is read by the Entrusted team only.</p>
    <div class="fcol" style="gap:4px"><label class="fl" for="claim-role">Your role ${isC ? "there" : "with them"}</label><input id="claim-role" class="fi" placeholder="${isC ? "Board member · Imam · Office manager · Volunteer" : "I am the speaker · Communications director"}" autocomplete="off"></div>
    <div class="fcol" style="gap:4px"><label class="fl" for="claim-note">How can we confirm it is you?</label><textarea id="claim-note" class="fi" rows="3" placeholder="An official address or page we can write to"></textarea></div>
    <p class="small" id="claim-msg" role="alert" style="color:#8a2b1f;margin:0" hidden></p>
    <button class="btn" data-act="claim-send" data-key="${esc(key)}" data-label="${esc(label)}">Send the request</button>`);
}
/* the Entrusted admins' page: suggested pictures to look at, and requests to manage a profile */
function viewBrandReview() {
  if (!(typeof prIsAdmin === "function" && prIsAdmin())) return `<p class="empty">This page is for the Entrusted team.</p><a class="btn sec" href="#profile">Back</a>`;
  if (typeof FOL !== "undefined" && !FOL && typeof folLoad === "function") folLoad(); if (typeof loadCenters === "function" && typeof CENTERS !== "undefined" && !CENTERS) loadCenters();
  const P = window.APP_PLATFORM; if (!BR.adm && P && P.api) { BR.adm = { claims: null }; P.api("GET", "/api/admin/brand/claims").then(d => { BR.adm.claims = (d && d.claims) || []; render(); }).catch(() => { BR.adm.claims = []; render(); }); }
  const w = brandWaiting(), cl = (BR.adm && BR.adm.claims) || [], ask = cl.filter(c => c.state === "asked"), th = (u, cls) => (u ? `<span class="cand ${cls}"><img class="tthi bimg" src="${esc(u)}" alt="" loading="lazy" referrerpolicy="no-referrer" data-ext="1"></span>` : "");
  return `<section class="card fcol" id="br-claims" style="gap:10px"><p class="kick">Requests to manage a profile${ask.length ? " · " + ask.length : ""}</p>
    ${!BR.adm || BR.adm.claims == null ? `<p class="muted dots">Opening</p>` : cl.length ? cl.slice(0, 60).map(c => `<article class="svc" data-claim="${esc(c.id)}"><h3>${esc(c.label || c.key)}</h3><p class="small">${esc(c.name || "A member")} · ${esc(c.email || "no address")} · ${esc(c.role)}</p><p class="small muted">${esc(c.note)}</p>
      <div class="row" style="gap:8px;flex-wrap:wrap;align-items:center"><span class="chip${c.state === "approved" ? " gold" : " out"}">${esc(({ asked: "Waiting", approved: "Approved", refused: "Not approved", revoked: "Withdrawn" })[c.state] || c.state)}</span>${c.state === "asked" ? `<button class="mini" data-act="claim-set" data-id="${esc(c.id)}" data-v="approved">Approve</button><button class="mini" data-act="claim-set" data-id="${esc(c.id)}" data-v="refused">Not approved</button>` : c.state === "approved" ? `<button class="mini" data-act="claim-set" data-id="${esc(c.id)}" data-v="revoked">Withdraw</button>` : ""}<a class="mini" href="#${/^c:/.test(c.key) ? "center-" : "who-"}${esc(c.key.slice(2))}">Open the profile</a></div></article>`).join("") : `<p class="muted small">Nobody has asked yet.</p>`}</section>
  <section class="card fcol" id="br-art" style="gap:10px"><div class="row" style="align-items:center"><p class="kick sp">Suggested pictures · ${w.length}</p>${w.length ? `<button class="mini" id="br-all" data-act="brand-okall">${svg("check", 13)} Approve all ${w.length}</button>` : ""}</div>
    <p class="soft small" id="br-caution" style="margin:0"><b style="color:var(--ink)">Before you approve.</b> A logo or a photo belongs to its owner, and being public does not make it free to show. Approve a picture only where the owner has agreed, or leave the initials until the page’s own manager uploads theirs. A logo on an independent listing can also read as their endorsement.</p>
    <p class="muted small" style="margin:0">Found on each profile’s own site. Finding a picture does not give the right to publish it, so each one waits for you: it shows to members only after you approve it, and it is loaded from their site, never copied. A manager’s own upload always comes first.</p>
    ${w.length ? w.slice(0, 80).map(x => `<article class="svc" data-brand="${esc(x.key)}"><div class="row" style="gap:10px;align-items:center;flex-wrap:wrap">${th(x.e.logo, "clogo")}${th(x.e.banner, "tth epth")}<div class="sp" style="min-width:0"><h3>${esc(brandName(x.key))}</h3><p class="small muted">${esc(/^c:/.test(x.key) ? "Center" : "Speaker, organization or channel")}${x.e.src ? ` · <a class="vref wrapok" href="${esc(x.e.src)}" target="_blank" rel="noopener" style="white-space:normal;overflow-wrap:anywhere">${esc(cHost(x.e.src))}</a>` : ""}</p></div></div>
      ${x.e.note ? `<p class="small">${esc(x.e.note)}</p>` : ""}<div class="row" style="gap:8px;flex-wrap:wrap">${x.e.logo && x.e.banner ? `<button class="mini" data-act="brand-ok" data-key="${esc(x.key)}" data-v="both">Use both</button>` : ""}${x.e.logo ? `<button class="mini" data-act="brand-ok" data-key="${esc(x.key)}" data-v="logo">Use the ${x.e.banner ? "logo" : "picture"}</button>` : ""}${x.e.banner ? `<button class="mini" data-act="brand-ok" data-key="${esc(x.key)}" data-v="banner">Use the banner</button>` : ""}<button class="mini" data-act="brand-ok" data-key="${esc(x.key)}" data-v="none">Not these</button></div></article>`).join("") : `<p class="muted small" id="br-none">Nothing waits. Approved pictures can be changed on each profile.</p>`}</section>`;
}

/* ---------- volunteering and ways to serve ---------- */
function svcLoad() { if (SV.d || SV.busy) return; SV.busy = 1; fetch("data/service.json").then(r => r.json()).then(d => { SV.d = d || { list: [], links: {} }; SV.busy = 0; if (S.loaded && /^(charity|serve|events|center-|community|occasion-|entry-)/.test(route())) render(); }).catch(() => { SV.d = { list: [], links: {} }; SV.busy = 0; }); }
function volChip(c) { const d = c && c.id && typeof centerById === "function" ? centerById(c.id) : null, x = c && typeof cxOf === "function" ? cxOf(c) : null, u = (x && x.page && x.page.vol) || (d && d.vol) || ""; return u ? `<a class="chip" id="c-vol" href="${esc(u)}" target="_blank" rel="noopener" aria-label="Volunteer or get involved: opens their own page in a new tab">${svg("heart", 13)} Volunteer</a>` : ""; }
/* nearest first: the primary center, centers followed, then by distance where both ends are known, then regional, national, online */
function svcRank(list) {
  const mine = typeof myCenter === "function" && myCenter() ? myCenter().id : "", fol = new Set(typeof cfIds === "function" ? cfIds() : []), here = typeof cHere === "function" ? cHere() : null, far = { Local: 2, Regional: 4, National: 5, Online: 6, International: 7 };
  const score = s => { if (s.cid && s.cid === mine) return 0; if (s.cid && fol.has(s.cid)) return 1; const c = s.cid && typeof centerById === "function" ? centerById(s.cid) : null; if (s.reach === "Local" && here && c && c.lat != null) { const km = cKm(here, c); return km < 80 ? 2 + km / 1000 : 3 + Math.min(km, 9000) / 10000; } return (far[s.reach] || 3) + 0.5; };
  return list.map((s, i) => [score(s), i, s]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(x => x[2]);
}
function svcCard(s) { /* Dec 28 2026: "I'll serve" and "Not now" on a way to serve, and the same row of icons as every card (views_gather.js) */
  const c = s.cid && typeof centerById === "function" ? centerById(s.cid) : null, where = [s.city, s.cc && s.cc !== "US" ? s.cc : ""].filter(Boolean).join(", "), mine = typeof myCenter === "function" && myCenter() && myCenter().id === s.cid, fol = typeof cfGet === "function" && s.cid && cfGet(s.cid);
  return `<article class="svc" data-svc="${esc(s.id)}"><h3><a href="#serve-${esc(s.id)}" style="color:inherit;text-decoration:none">${esc(s.name)}</a></h3><p class="small">${s.cid ? `<a class="vref wrapok" href="#center-${esc(s.cid)}">${esc(s.center)}</a>` : esc(s.center)}${where ? " · " + esc(where) : ""}${mine ? " · your primary center" : fol ? " · you follow it" : ""}${c && typeof cFar === "function" && cFar(c) ? " · " + esc(cFar(c)) : ""}</p>
    <div class="chips">${[s.give, s.cause, s.reach !== "Local" ? s.reach : "", s.timing].filter(Boolean).map(t => `<span class="chip out" style="min-height:24px;padding:1px 9px;font-size:12px">${esc(t)}</span>`).join("")}</div>
    ${s.first ? `<p class="small">${esc(s.first)}</p>` : ""}${s.confirm ? `<p class="small muted">Before you go: ${esc(s.confirm)}</p>` : ""}
    <div class="row" style="gap:8px;flex-wrap:wrap"><a class="mini" href="${esc(s.url)}" target="_blank" rel="noopener" data-act="svc-open">${svg("link", 13)} ${esc(s.label)}</a>${s.cid ? `<a class="mini" href="#center-${esc(s.cid)}">Open its page</a>` : ""}${s.cat ? `<a class="mini" href="#events" data-act="svc-events" data-cat="${esc(s.cat)}">${svg("days", 13)} Service events</a>` : ""}</div>
    ${s.give !== "Money" && typeof svcGo === "function" ? `<div class="evgo">${svcGo(s)}</div>` : ""}${typeof svcActs === "function" ? svcActs(s) : ""}</article>`;
}
var svcList = () => ((SV.d && SV.d.list) || []);
function viewServe() {
  if (!SV.d) { svcLoad(); return `<p class="muted dots">Opening</p>`; } if (typeof loadCenters === "function" && typeof CENTERS !== "undefined" && !CENTERS) loadCenters();
  const all = svcList().filter(s => s.give !== "Money"), gives = [...new Set(all.map(s => s.give))], causes = [...new Set(all.map(s => s.cause))].sort(), list = svcRank(all.filter(s => (!SV.give || s.give === SV.give) && (!SV.cause || s.cause === SV.cause))), shown = list.slice(0, SV.n);
  const chips = (key, cur, opts, any) => `<div class="chips" id="sv-${key}" role="radiogroup">${[["", any]].concat(opts.map(o => [o, o])).map(([k, l]) => `<button class="chip${cur === k ? " gold" : ""}" role="radio" aria-checked="${cur === k}" data-act="svc-f" data-key="${key}" data-v="${esc(k)}">${esc(l)}</button>`).join("")}</div>`;
  return `<section class="card fcol" id="serve" style="gap:10px"><p class="kick">Ways to serve · ${list.length}</p>
    <p style="margin:0">Giving is more than money. These are ways to give your time, your skill or your hands, each offered by the organization itself.</p>
    <div class="fcol" style="gap:6px"><span class="fl">What you give</span>${chips("give", SV.give, gives, "Anything")}</div><div class="fcol" style="gap:6px"><span class="fl">The cause</span>${chips("cause", SV.cause, causes, "Any cause")}</div>
    <div class="fcol" id="sv-list" style="gap:10px">${shown.map(svcCard).join("") || `<p class="muted" id="sv-none">Nothing matches that.</p>`}</div>
    ${list.length > shown.length ? `<button class="btn sec" id="sv-more" data-act="svc-more">Show more</button>` : ""}
    <p class="muted small" style="margin:0">Each button opens the organization’s own page in a new tab. You sign up there, with them: Entrusted sends them nothing about you. None of these is a scheduled event; ask the host what is open before you travel. ${typeof cHere === "function" && !cHere() ? `<a class="vref wrapok" href="#place">Add your location</a> to see what is near you first.` : ""}</p></section>
    <a class="btn sec" href="#events" data-act="svc-events" data-cat="Community Service">${svg("days", 16)} Community service events</a>`;
}
/* on a center's page: where to volunteer, its ways to serve, and a question for it */
function brandCenterExtra(c, x, mine) {
  if (!SV.d) svcLoad(); const ways = c.id ? svcList().filter(s => s.cid === c.id) : [], vol = volChip(c), key = c.id ? "c:" + c.id : "";
  return `${ways.length || vol ? `<section class="card fcol csec" id="cx-serve" style="gap:10px"><div class="row" style="align-items:center"><p class="kick sp">Volunteer and serve${ways.length ? " · " + ways.length : ""}</p></div>${ways.length ? ways.slice(0, 6).map(svcCard).join("") : `<p class="muted small">Its own page says how to get involved: the Volunteer link is with the center’s links at the top.</p>`}</section>` : ""}
    ${key ? askBlock(key, c.name, { kind: "center", id: c.id, title: c.name }) : ""}${key ? brandClaimRow(key, c.name, true).replace('class="soft fcol" id="brand-own"', 'class="card fcol csec" id="brand-own"') : ""}`;
}
/* on an Islamic occasion's page: the sheet's invitations to serve for it (the occasion's own page is already behind its gates) */
function svcOccBlock(evId) {
  if (!SV.d) { svcLoad(); return ""; } const links = (SV.d.links || {})[evId] || [], by = Object.fromEntries(svcList().map(s => [s.id, s])), rows = links.map(l => [l, by[l.s]]).filter(x => x[1]); if (!rows.length) return "";
  return `<section class="card fcol" id="occ-serve" style="gap:10px"><p class="kick">A way to serve for it · ${rows.length}</p>${rows.slice(0, 6).map(([l, s]) => `<div class="fcol" style="gap:6px"><p style="margin:0"><span class="chip out" style="min-height:22px;padding:1px 8px;font-size:12px;margin-right:6px">${esc(l.kind)}</span>${esc(l.inv)}</p>${svcCard(s)}</div>`).join("")}
    <p class="muted small" style="margin:0">These are invitations, not obligations of the day, and none is a scheduled event. Check with the host first.</p></section>`;
}
/* beside Upcoming on the Events tab */
function svcStrip() { if (!SV.d) { svcLoad(); return ""; } const top = svcRank(svcList().filter(s => s.give !== "Money")).slice(0, 2); if (!top.length) return "";
  return `<section class="card fcol" id="ev-serve" style="gap:10px"><div class="row" style="align-items:center"><p class="kick sp">Ways to serve</p><a class="ladd" href="#serve">See all ${svcList().filter(s => s.give !== "Money").length}</a></div><p class="muted small" style="margin:-4px 0 0">Not scheduled events: standing ways to give your time, from the organizations themselves.</p>${top.map(svcCard).join("")}</section>`; }

/* the "Ways to serve" chat: an entry like "Ways to give", answered from the knowledge base on the device. No search, no AI. */
function servePrompt() { const near = typeof cNear === "function" ? cNear() : "", c = S.profile.center; return `Find ways I can serve my community in person${near ? " near " + near : ""}. Start with ${c && c.name ? "my own center, " + c.name + "," : "my own center"} and the centers I follow, then show me what else is near me.`; }
async function saveServe(text) {
  const near = typeof cNear === "function" ? cNear() : "";
  const en = { id: uid(), created: Date.now(), text, prompt: null, ctx: null, status: "ready", kind: "question", mode: "serve", auto: true, themes: [], thread: [], title: `Ways to serve${near ? " near " + ((S.profile.loc || {}).name || near) : ""}`.slice(0, 80) };
  S.draft = ""; S.draftPrompt = ""; S.draftKind = ""; S.wctx = null; await Store.putEntry(en); location.hash = "#entry-" + en.id; serveChat(en, null);
}
async function serveChat(e, text) {
  if (S.busy[e.id]) return; e.thread = e.thread || []; if (text) e.thread.push({ role: "user", content: text, t: Date.now() });
  S.busy[e.id] = "chat"; S.streaming = { id: e.id, text: "" }; await Store.putEntry(e);
  try {
    if (!SV.d) { svcLoad(); await new Promise(r => { const t = setInterval(() => { if (SV.d) { clearInterval(t); r(); } }, 80); setTimeout(() => { clearInterval(t); r(); }, 6000); }); }
    if (typeof cKB === "function" && cKB() && !CENTERS) await loadCenters();
    const q = fold(text || e.text || ""), words = q.split(/\W+/).filter(w => w.length > 3), all = svcList().filter(s => s.give !== "Money");
    /* a follow-up that names a cause or a kind of giving narrows it ("food", "skills", "online") */
    const named = text ? all.filter(s => words.some(w => fold([s.cause, s.give, s.reach, s.name, s.center, s.city].join(" ")).includes(w))) : [], pick = svcRank(named.length ? named : all).slice(0, 6);
    const mine = typeof myCenter === "function" ? myCenter() : null, cen = []; for (const id of [mine && mine.id].concat(typeof cfIds === "function" ? cfIds() : [])) { const c = id && centerById(id); if (c && c.vol && !cen.some(x => x.id === id)) cen.push({ id, name: c.name, vol: c.vol }); }
    e.thread.push({ role: "assistant", t: Date.now(), serves: pick.map(s => s.id), vols: cen.slice(0, 4),
      content: pick.length ? `Here are ${named.length ? "ways to serve that match" : "ways to serve, nearest to you first"}. Each is offered by the organization itself and opens on its own page. None is a scheduled event, so ask the host what is open before you go.` : "I found no way to serve listed for that yet. The Events tab lists community service events when centers add them." });
  } catch (err) { e.thread.push({ role: "assistant", content: "The ways to serve couldn’t be opened just now.", t: Date.now(), failed: true }); }
  delete S.busy[e.id]; S.streaming = null; e.reflected = true; await Store.putEntry(e);
}
function serveCards(e, m) {
  if (m.failed) return ""; if (!SV.d) { svcLoad(); return ""; } const by = Object.fromEntries(svcList().map(s => [s.id, s])), list = (m.serves || []).map(id => by[id]).filter(Boolean), vols = m.vols || [];
  return `${vols.length ? `<p class="kick" style="margin-top:14px">Your centers</p><div class="chips" style="margin-top:6px">${vols.map(v => `<a class="chip gold" href="${esc(v.vol)}" target="_blank" rel="noopener">${svg("heart", 13)} Volunteer at ${esc(v.name)}</a>`).join("")}</div>` : ""}
    ${list.length ? `<p class="kick" style="margin-top:14px">Ways to serve</p><div class="fcol" style="gap:10px;margin-top:6px">${list.map(svcCard).join("")}</div>` : ""}
    <div class="chips" style="margin-top:10px"><a class="chip" href="#serve">See every way to serve</a><a class="chip" href="#events" data-act="svc-events" data-cat="Community Service">Community service events</a></div>`;
}

/* ---------- the Charity tab, in sections (Dec 26 2026) ---------- */
var LG_SITE = "https://www.launchgood.com/", LG_APP_IOS = "https://apps.apple.com/us/app/launchgood/id1113616843";
function charityPage() {
  const c = S.profile.center, list = COMM.charity, near = typeof cNear === "function" ? cNear() : ""; if (!SV.d) svcLoad(); if (typeof cKB === "function" && cKB() && typeof CENTERS !== "undefined" && !CENTERS) loadCenters();
  const fol = (typeof cfList === "function" ? cfList() : []).filter(f => !(c && c.id === f.id)).map(f => { const d = typeof centerById === "function" ? centerById(f.id) : null; return { id: f.id, name: f.name, donate: d ? d.donate : "", website: d ? d.website : "" }; });
  const row = (x, mine) => `<div class="row give-row" data-cid="${esc(x.id || "")}" style="align-items:center;gap:10px">${x.id ? brandLogo("c:" + x.id, x.name, false, " sm") : `<span class="blogo sm">${esc(brandIni(x.name))}</span>`}<div class="sp" style="min-width:0"><a class="cht" ${x.id ? `href="#center-${esc(x.id)}"` : ""} style="text-decoration:none;color:var(--ink);font-weight:600;display:block">${esc(x.name)}</a><span class="muted small">${mine ? "Your primary center" : "You follow it"}${x.donate ? " · " + esc(cHost(x.donate)) : ""}</span></div>
      ${x.donate ? `<a class="btn" ${mine ? 'id="give-mine" ' : ""}style="width:auto;flex:none;padding:0 16px;min-height:40px" href="${esc(x.donate)}" target="_blank" rel="noopener" aria-label="Donate to ${esc(x.name)}: opens its own donation page in a new tab">${svg("heart", 15)} Donate</a>` : x.website ? `<a class="mini" ${mine ? 'id="give-mine" ' : ""}href="${esc(x.website)}" target="_blank" rel="noopener">Its website</a>` : `<span class="muted small">No giving page listed</span>`}</div>`;
  const money = svcList().filter(s => s.give === "Money"), top = svcRank(svcList().filter(s => s.give !== "Money")).slice(0, 3);
  return `<section class="card fcol csec" id="give" style="gap:6px"><div class="row" style="align-items:center;gap:4px"><p class="kick sp">Give</p>${markIcons("community-give", " sm")}</div>
    <p style="margin:0">What we have been given is a trust, and part of carrying it is giving from it. The Qur’an ties faith to giving again and again (2:177, 2:261). Give from what you have. To serve with your own hands, open <a class="vref wrapok" id="give-to-serve" href="#events-volunteer">Events, then Volunteer</a>.</p></section>
  <section class="card fcol csec" id="give-centers" style="gap:12px"><p class="kick">Give to your centers</p>
    ${c && c.name ? row({ id: c.id, name: c.name, donate: c.donate, website: c.website }, true) : `<p class="small" style="margin:0">Choose your primary center on the <a class="vref wrapok" href="#community">Centers</a> tab, and its donation page is linked here when one is listed.</p>`}
    ${fol.map(x => row(x, false)).join("")}
    ${c && c.name && !fol.length ? `<p class="muted small" style="margin:0">Follow other religious, community and charity centers and each one’s donation page is kept here, one tap away. <a class="vref wrapok" href="#centers">Find a center</a></p>` : ""}
    <p class="muted small" style="margin:0">Each button opens that center’s own donation page in a new tab. You give there, directly to them.</p></section>
  <section class="card fcol csec" id="give-find" style="gap:10px"><p class="kick">Find charities and causes</p>
    <button class="btn" data-act="comm-give">${svg("search", 16)} Find charities and causes to give to</button>
    <p class="muted small" style="margin:0">This opens a chat with the question already written. Change anything you like before you send it. ${near ? "" : `<a class="vref wrapok" href="#place">Add your location</a> so it can start near you. `}It lists your center, others near you, and campaigns on LaunchGood. Name a cause and it will look for that.</p>
    ${/* Dec 29 2026 (night): "Remove the 'Programs, campaigns and giving pages near you' listings, but keep the subsection FIND CHARITIES AND CAUSES with the AI chat search… Add a link to LaunchGood's app to find charities to donate to." A program or a campaign a center or a member adds is still listed under Events → Volunteer. */ ""}
    <div class="fcol" id="give-lgapp" style="gap:8px"><p style="font-weight:600;color:var(--ink);margin:0">Find more on LaunchGood</p><a class="btn sec" id="give-lg-site" href="${LG_SITE}" target="_blank" rel="noopener">${svg("search", 16)} Find charities on LaunchGood</a><a class="btn sec" id="give-lg-app" href="${LG_APP_IOS}" target="_blank" rel="noopener">${svg("download", 16)} LaunchGood app for iPhone</a><p class="muted small" style="margin:0">Both open LaunchGood itself, in a new tab or in its app. You search and give there, with them: Entrusted is not part of LaunchGood and never handles your payment.</p></div></section>
  <section class="card fcol csec" id="give-lg" style="gap:8px"><p class="kick">Causes we are supporting</p><p class="muted small" id="give-indep" style="margin:-4px 0 0">Selected by Entrusted. Inclusion does not imply a partnership with the organizer.</p>
    ${!window.APP_PLATFORM ? `<p class="muted small" style="margin:0">Campaigns from LaunchGood show in the published app.</p>` : !list ? `<p class="muted dots">Opening</p>` : !list.length ? `<p class="muted small" style="margin:0">No campaigns have been chosen yet.</p>` : `<div class="fcol" style="gap:10px">${list.map(x => lgCard(x)).join("")}</div>`}
    <p class="muted small" style="margin:0">You give on the organisation’s own page or on LaunchGood. Entrusted never handles your payment.</p></section>`;
}

/* ---------- a question to a center or a profile ---------- */
function askCan(key) { const P = window.APP_PLATFORM; if (!P || !P.api || !key) return false; const c = ASK.can[key]; if (c && Date.now() - c.at < 5 * 60e3) return c.ok; if (!c || !c.busy) { ASK.can[key] = { ok: c ? c.ok : false, at: c ? c.at : 0, busy: 1 }; P.api("GET", "/api/ask/can?key=" + encodeURIComponent(key)).then(d => { const was = ASK.can[key].ok; ASK.can[key] = { ok: !!(d && d.ok), at: Date.now() }; if (was !== ASK.can[key].ok) render(); }).catch(() => { ASK.can[key] = { ok: false, at: Date.now() }; }); } return c ? c.ok : false; }
var askAttrs = (key, label, about) => `data-act="ask-open" data-key="${esc(key)}" data-label="${esc(label)}" data-kind="${esc((about || {}).kind || "")}" data-aid="${esc((about || {}).id || "")}" data-title="${esc((about || {}).title || "")}"`;
function askBtn(key, label, about) { return askCan(key) ? `<button class="btn sec" id="ask-btn" ${askAttrs(key, label, about)}>${svg("chat", 16)} Ask ${esc(label)} a question</button>` : ""; }
function askBlock(key, label, about) { return askCan(key) ? `<section class="card fcol csec" id="cx-ask" style="gap:8px"><p class="kick">Ask ${esc(label)}</p><p class="small" style="margin:0">A question only they can answer: a class, a room, a ruling from the imam, how to get involved. Its admins read it and answer you here in the app.</p><button class="btn sec" id="ask-btn" ${askAttrs(key, label, about)}>${svg("chat", 16)} Ask a question</button></section>` : ""; }
function askEventBtn(e) { const k = e && /^kb:/.test(e.center_key || "") ? "c:" + e.center_key.slice(3) : ""; return k && askCan(k) ? `<button class="btn sec" id="ev-ask" ${askAttrs(k, e.center_name || "the hosts", { kind: "event", id: e.id, title: e.name })}>${svg("chat", 16)} Ask the hosts a question</button>` : ""; }
/* under a reply in a chat: a person at the member's own center can be asked instead (Dec 26 2026) */
function askChatBtn(e, m) { const c = typeof myCenter === "function" ? myCenter() : null; if (!c || !c.id || !askCan("c:" + c.id)) return ""; return `<button class="mini askc" ${askAttrs("c:" + c.id, c.name, { kind: "chat", id: "", title: e.title || "A conversation with the Companion" })} data-from="${esc(e.id)}" title="A person at ${esc(c.name)} answers">${svg("people", 13)} Ask my center</button>`; }
function askSheet(o) {
  sheet("ask-sheet", `<div class="row" style="align-items:center"><h2 class="serif sp" style="font-size:22px;font-weight:500">Ask ${esc(o.label)}</h2>${closeX("ask-sheet")}</div>
    ${o.title && o.kind !== "center" && o.kind !== "who" ? `<p class="muted small" style="margin:0">About: ${esc(o.title)}</p>` : ""}
    <div class="fcol" style="gap:4px"><label class="fl" for="ask-body">Your question</label><textarea id="ask-body" class="fi" rows="5" maxlength="3000">${esc(o.pre || "")}</textarea></div>
    <p class="muted small" style="margin:0">Your name and this question go to the people who manage ${esc(o.label)} in Entrusted, and they answer you here. It is a person answering, so it can take time. During this early test the Entrusted team can view it too. Nothing from your journal goes with it.</p>
    <p class="small" id="ask-msg" role="alert" style="color:#8a2b1f;margin:0" hidden></p>
    <button class="btn" id="ask-send" data-act="ask-send" data-key="${esc(o.key)}" data-label="${esc(o.label)}" data-kind="${esc(o.kind || "")}" data-aid="${esc(o.aid || "")}" data-title="${esc(o.title || "")}">Send the question</button>`);
}
function askLoad(force) { const P = window.APP_PLATFORM; if (!P || !P.api || ASK.busy) return; if (!force && ASK.list && Date.now() - ASK.at < 30e3) return; ASK.busy = 1; ASK.at = Date.now();
  P.api("GET", "/api/threads" + (ASK.key ? "?key=" + encodeURIComponent(ASK.key) : "")).then(d => { ASK.busy = 0; const was = JSON.stringify(ASK.list); ASK.list = (d && d.threads) || []; if (route() === "messages" && was !== JSON.stringify(ASK.list)) render(); /* Dec 28 2026: drawn again only when something changed (the page asked again each time it was drawn, and so never rested) */ }).catch(() => { ASK.busy = 0; const had = !!ASK.list; ASK.list = ASK.list || []; if (route() === "messages" && !had) render(); }); }
var askWhen = t => new Date(t).toLocaleDateString(undefined, { month: "short", day: "numeric" });
function viewMessages() {
  if (!window.APP_PLATFORM) return `<p class="empty">Questions are kept in the published app, not in this preview.</p>`; askLoad(); const l = ASK.list;
  const row = t => { const wait = t.side === "host" ? t.last === "member" && t.state === "open" : t.last === "host"; return `<a class="chrow" href="#message-${esc(t.id)}" data-thread="${esc(t.id)}" style="text-decoration:none"><span class="sp" style="min-width:0"><span class="cht">${esc(t.side === "host" ? (t.from || "A member") + " → " + t.label : t.label)}</span><span class="chm">${esc((t.about && t.about.title && t.about.kind !== "center" && t.about.kind !== "who" ? "About “" + t.about.title + "” · " : "") + askWhen(t.updated))}</span><span class="chm"${wait ? ' style="color:var(--ol800);font-weight:600"' : ""}>${t.state === "closed" ? "Closed" : t.side === "host" ? (wait ? "Waiting for your answer" : "Answered") : (wait ? "They answered" : "Waiting for an answer")}</span></span>${svg("chev", 18)}</a>`; };
  return `<section class="card fcol" id="msgs" style="gap:8px"><div class="row" style="align-items:center"><p class="kick sp">${ASK.key ? "Questions for " + esc(brandName(ASK.key)) : "Your questions and answers"}</p>${ASK.key ? `<button class="mini" data-act="ask-all">Show all of mine</button>` : ""}</div>
    ${!l ? `<p class="muted dots">Opening</p>` : l.length ? l.map(row).join("") : `<p class="muted" id="msgs-none">${ASK.key ? "No one has asked yet." : "You have not asked a question yet. On a center’s page, tap Ask a question."}</p>`}
    <p class="muted small" style="margin:0">One thread for each question, between the member who asked and the people who manage that center or profile.</p></section>`;
}
function viewMessage(id) {
  const P = window.APP_PLATFORM; if (!P || !P.api) return `<p class="empty">Questions are kept in the published app, not in this preview.</p>`;
  const th = ASK.th[id]; if (!th || Date.now() - th.at > 20e3) { if (!th || !th.busy) { ASK.th[id] = { ...(th || {}), busy: 1, at: Date.now() }; P.api("GET", "/api/threads/" + encodeURIComponent(id)).then(d => { ASK.th[id] = { d, at: Date.now() }; if (route() === "message-" + id) render(); }).catch(e => { ASK.th[id] = { err: (e && e.message) || "This question can’t be opened.", at: Date.now() }; if (route() === "message-" + id) render(); }); } if (!th || !th.d) return th && th.err ? `<p class="empty">${esc(th.err)}</p>` : `<p class="muted dots">Opening</p>`; }
  if (th.err) return `<p class="empty">${esc(th.err)}</p><a class="btn sec" href="#messages">Back</a>`;
  const t = th.d.thread, host = t.side === "host", ab = t.about || {}, link = ab.kind === "event" && ab.id ? "#event-" + ab.id : /^c:/.test(t.key) ? "#center-" + t.key.slice(2) : "#who-" + t.key.slice(2);
  return `<section class="card fcol" id="msg" style="gap:10px"><div class="row" style="gap:10px;align-items:center">${brandLogo(t.key, t.label, !/^c:/.test(t.key), " sm")}<div class="sp" style="min-width:0"><p class="kick">${host ? "A question for " + esc(t.label) : "Your question to " + esc(t.label)}</p>${ab.title ? `<a class="vref wrapok small" href="${esc(link)}">${esc(ab.kind === "event" ? "About the event: " : ab.kind === "chat" ? "From a conversation: " : "")}${esc(ab.title)}</a>` : ""}</div></div>
    <div class="fcol" id="msg-list" style="gap:8px">${th.d.msgs.map(m => `<div class="msg${(m.side === "host") === host ? " me" : ""}"><span class="who">${m.side === "host" ? esc(t.label) : host ? esc(t.from || "A member") : "You"} · ${askWhen(m.at)}</span>${esc(m.body)}</div>`).join("")}</div>
    ${t.state === "closed" && !host ? `<p class="muted small" style="margin:0">This question was closed. Ask a new one from their page.</p>` : `<div class="fcol" style="gap:6px"><label class="fl" for="msg-body">${host ? "Answer as " + esc(t.label) : "Add to your question"}</label><textarea id="msg-body" class="fi" rows="3" maxlength="4000"></textarea><div class="row" style="gap:8px"><button class="btn sp" id="msg-send" data-act="ask-reply" data-id="${esc(id)}">${host ? "Send the answer" : "Send"}</button>${host ? `<button class="btn sec" style="width:auto;flex:none;padding:0 14px" data-act="ask-close" data-id="${esc(id)}" data-open="${t.state === "closed" ? 1 : ""}">${t.state === "closed" ? "Reopen" : "Close"}</button>` : ""}</div></div>`}
    <p class="muted small" style="margin:0">${host ? "The member sees your answer under the center’s name, not yours." : "A person at " + esc(t.label) + " answers. If something here is wrong or unwelcome, report it from your notifications."}</p></section>`;
}

/* ---------- events read from a center's own events page ---------- */
function viewEventsRefresh() {
  const c = EVS.editC || myCenter(), P = window.APP_PLATFORM; if (!c || !c.id) return `<p class="empty">Open your center’s page first.</p><a class="btn sec" href="#community">Centers</a>`; const x = cxOf(c); if (!x) { cxLoad(c); return `<p class="muted dots">Opening</p>`; }
  if (!x.can) return `<p class="empty">Only this center’s admins can refresh its events.</p><a class="btn sec" href="#community">Back</a>`;
  if (!SCAN.url || SCAN.cid !== c.id) { SCAN.url = cMeta(c).evurl || ((typeof centerById === "function" && centerById(c.id)) || {}).events || ""; SCAN.cid = c.id; SCAN.res = null; SCAN.msg = ""; SCAN.pick = {}; }
  const r = SCAN.res, on = k => SCAN.pick[k] !== false, when = (s, f) => { const d = new Date(s); if (isNaN(d)) return s; const day = d.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", ...(d.getFullYear() !== new Date().getFullYear() ? { year: "numeric" } : {}) });
    /* a day with no time on the page, and a class or series already begun that the page still lists */
    return (f && f.ongoing ? "Began " : "") + (f && f.notime ? day + " · time not listed" : day + " · " + d.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" })) + (f && f.ongoing ? " · " + (f.sched || "ongoing") : f && f.sched ? " · " + f.sched : ""); };
  const FL = { start: "time", end: "end time", speakers: "speaker", place: "place or room" };
  return `<section class="card fcol" id="scan" style="gap:10px"><p class="kick">Refresh ${esc(c.name)}’s events from its own page</p>
    <p class="small" style="margin:0">The page is read once, now, and the Companion lists the dated events it finds. Nothing is added until you choose. Events you typed by hand are never changed by a page.</p>
    <div class="fcol" style="gap:4px"><label class="fl" for="scan-url">The events page</label><input id="scan-url" class="fi" value="${esc(SCAN.url)}" placeholder="https://yourcenter.org/events" autocomplete="off" inputmode="url"></div>
    ${SCAN.msg ? `<p class="small" id="scan-msg" role="alert" style="color:#8a2b1f;margin:0">${esc(SCAN.msg)}</p>` : ""}
    <button class="btn" id="scan-go" data-act="scan-go"${SCAN.busy ? " disabled" : ""}>${svg("refresh", 16)} ${SCAN.busy ? "Reading the page…" : r ? "Read it again" : "Read the page"}</button>
    <p class="muted small" style="margin:0">A center’s own web page only, not a social platform. Each press uses the Companion once, up to eight times a day for a center. It reads the page’s words and each event’s own page: a calendar drawn only by a script, or details shown only inside a picture, cannot be read this way.</p></section>
  ${r ? `<section class="card fcol" id="scan-res" style="gap:10px"><p class="kick">What the page lists${r.read && r.read.title ? " · " + esc(r.read.title) : ""}</p>${r.note ? `<p class="small">${esc(r.note)}</p>` : ""}
    ${r.read && (r.read.words || r.read.pages) ? `<p class="muted small" id="scan-read" style="margin:0">Read: the page${r.read.pages ? ` and ${r.read.pages} ${r.read.pages === 1 ? "event’s own page" : "events’ own pages"} it links to` : ""}${r.read.data ? ", with the event details the site states for search engines" : ""}.</p>` : ""}
    ${r.add.length ? `<p style="font-weight:600;color:var(--ink);margin:0">New · ${r.add.length}</p>${r.add.map((f, i) => `<label class="svc" data-scan="a${i}" style="flex-direction:row;gap:10px;align-items:flex-start"><input type="checkbox" data-act="scan-pick" data-k="a${i}"${on("a" + i) && !f.dup ? " checked" : SCAN.pick["a" + i] === true ? " checked" : ""}><span class="sp fcol" style="gap:2px"><b style="color:var(--ink)">${esc(f.name)}</b><span class="small">${esc(when(f.start, f))}${f.room || f.place ? " · " + esc([f.place, f.room].filter(Boolean).join(" · ")) : ""}${f.speakers ? " · " + esc(f.speakers) : ""}</span>${f.desc ? `<span class="small muted">${esc(f.desc)}</span>` : ""}${f.dup ? `<span class="small" style="color:var(--gold)">An event with this name was already added by hand. Tick it only if this is another one.</span>` : ""}</span></label>`).join("")}` : ""}
    ${r.change.length ? `<p style="font-weight:600;color:var(--ink);margin:0">Changed · ${r.change.length}</p>${r.change.map((ch, i) => `<label class="svc" data-scan="c${i}" style="flex-direction:row;gap:10px;align-items:flex-start"><input type="checkbox" data-act="scan-pick" data-k="c${i}"${on("c" + i) ? " checked" : ""}><span class="sp fcol" style="gap:2px"><b style="color:var(--ink)">${esc(ch.name)}</b><span class="small">New ${esc(ch.fields.map(f => FL[f] || f).join(", "))}: ${esc(when(ch.to.start, ch.to))}${ch.to.room || ch.to.place ? " · " + esc([ch.to.place, ch.to.room].filter(Boolean).join(" · ")) : ""}${ch.to.speakers ? " · " + esc(ch.to.speakers) : ""}</span><span class="small muted">Was ${esc(when(ch.was.start))}${ch.was.place ? " · " + esc(ch.was.place) : ""}${ch.was.speakers ? " · " + esc(ch.was.speakers) : ""}. Members who said they are coming are told it changed.</span></span></label>`).join("")}` : ""}
    <p class="small muted" id="scan-same" style="margin:0">${r.same ? r.same + (r.same === 1 ? " event is" : " events are") + " already listed and unchanged. " : ""}${!r.add.length && !r.change.length ? (r.same ? "Nothing to add." : "No dated events were found on that page. If its events show only inside pictures, or its calendar is drawn by a script, add them by hand with Add an event.") : ""}</p>
    ${r.add.length || r.change.length ? `<button class="btn" id="scan-apply" data-act="scan-apply"${SCAN.busy ? " disabled" : ""}>Add and update what is ticked</button><p class="muted small" style="margin:0">They are published at once as ${esc(c.name)}’s events. Read them over first: a page can be out of date, and the Companion can misread one.</p>` : ""}</section>` : ""}`;
}

function wireBrand(r) {
  brandLoad(); if (/^(charity|serve|events$|community$|center-|occasion-)/.test(r)) svcLoad();
  if (r === "messages") askLoad(true); if (r !== "messages" && !/^message-/.test(r)) { /* the filter is kept only while moving between the list and a thread */ if (!/^(center-admin|community|center-|who-)/.test(r)) ASK.key = ""; }
}
document.addEventListener("click", async ev => {
  const b = ev.target.closest && ev.target.closest("[data-act^='brand-'],[data-act^='claim-'],[data-act^='svc-'],[data-act^='ask-'],[data-act^='scan-'],[data-act=comm-serve]"); if (!b) return; const a = b.dataset.act, P = window.APP_PLATFORM, api = P && P.api ? P.api : null;
  if (a === "svc-open") return; /* an outside link: let it open */
  if (a === "svc-events") { if (typeof EVS !== "undefined") { EVS.f = { kind: "", host: "", aud: "", dist: "", cat: b.dataset.cat || "", city: "" }; EVS.open = 1; EVS.past = 0; } return; }
  if (a === "ask-list") { ASK.key = b.dataset.key || ""; ASK.list = null; return; }
  if (a === "scan-pick") { SCAN.pick[b.dataset.k] = b.checked; return; }
  ev.preventDefault();
  if (a === "comm-serve") { const w = $("#w-text"); S.draftKind = "serve"; S.draftPrompt = ""; S.wctx = null; S.draft = servePrompt(); if (route() === "write") { if (w) w.value = S.draft; render(); } else { S.jfresh = true; location.hash = "#write"; } }
  else if (a === "svc-f") { SV[b.dataset.key] = b.dataset.v || ""; SV.n = 12; render(); }
  else if (a === "svc-more") { SV.n += 12; render(); }
  else if (a === "brand-edit") { const key = b.dataset.key, s = (BR.srv || {})[key] || {}; BR.sheet = { key, label: b.dataset.label || brandName(key), d: { logo: s.logo || "", banner: s.banner || "", c1: s.c1 || "", c2: s.c2 || "", noLogo: !!s.noLogo, noBanner: !!s.noBanner, vol: s.vol || "", about: s.about || "", site: s.site || "", so: { ...(s.so || {}) }, kbLogo: !!s.kbLogo, kbBanner: !!s.kbBanner, lock: !!s.lock }, msg: "" }; brandSheet(); }
  else if (a === "brand-pick") { brandSheetRead(); BR.sheet.pick = b.dataset.k; const f = document.getElementById("brand-file"); if (f) f.click(); }
  else if (a === "brand-clear") { brandSheetRead(); BR.sheet.d[b.dataset.k] = ""; brandSheet(); }
  else if (a === "brand-none") { brandSheetRead(); const k = b.dataset.k === "logo" ? "noLogo" : "noBanner"; BR.sheet.d[k] = !BR.sheet.d[k]; brandSheet(); }
  else if (a === "brand-nocolor") { brandSheetRead(); BR.sheet.d.c1 = BR.sheet.d.c1 ? "" : "#5E6B3B"; if (!BR.sheet.d.c1) BR.sheet.d.c2 = ""; brandSheet(); }
  else if (a === "brand-save") { brandSheetRead(); const s = BR.sheet; if (!s || !api) { if (s) { s.msg = "Pictures are kept in the published app, not in this preview."; brandSheet(); } return; } b.disabled = true;
    try { const d = s.d, adm = typeof prIsAdmin === "function" && prIsAdmin(); await api("PUT", "/api/brand", { key: s.key, label: s.label, brand: { logo: d.logo, banner: d.banner, c1: d.c1, c2: d.c1 ? d.c2 : "", noLogo: d.noLogo, noBanner: d.noBanner, vol: d.vol, ...(/^w:/.test(s.key) ? { about: d.about || "", site: d.site || "", so: d.so || {} } : {}), ...(adm ? { kbLogo: d.kbLogo, kbBanner: d.kbBanner, lock: d.lock, kbSeen: true } : {}) } });
      const x = $("#brand-sheet"); if (x) x.remove(); BR.sheet = null; BR.at = 0; brandLoad(true); toast("Saved."); } catch (e) { s.msg = (e && e.message) || "It couldn’t be saved."; brandSheet(); } }
  else if (a === "brand-claim") claimSheet(b.dataset.key, b.dataset.label);
  else if (a === "claim-send") { const m = $("#claim-msg"); if (!api) return; b.disabled = true; try { await api("POST", "/api/brand/claim", { key: b.dataset.key, label: b.dataset.label, role: ($("#claim-role") || {}).value || "", note: ($("#claim-note") || {}).value || "" }); const x = $("#claim-sheet"); if (x) x.remove(); BR.at = 0; brandLoad(true); toast("Sent. The Entrusted team will confirm it with you."); } catch (e) { b.disabled = false; if (m) { m.hidden = false; m.textContent = (e && e.message) || "It couldn’t be sent."; } } }
  else if (a === "claim-set") { if (!api) return; b.disabled = true; try { await api("POST", "/api/admin/brand/claims/" + encodeURIComponent(b.dataset.id), { state: b.dataset.v }); BR.adm = null; toast(b.dataset.v === "approved" ? "Approved. They are told in the app." : "Recorded."); } catch (e) { toast("That didn’t go through."); } render(); }
  else if (a === "brand-ok" || a === "brand-okall") { if (!api) return; b.disabled = true; const v = b.dataset.v, list = a === "brand-okall" ? brandWaiting().map(x => ({ key: x.key, label: brandName(x.key), logo: !!x.e.logo, banner: !!x.e.banner })) : [{ key: b.dataset.key, label: brandName(b.dataset.key), logo: v === "both" || v === "logo", banner: v === "both" || v === "banner" }];
    try { const d = await api("POST", "/api/admin/brand/approve", { list }); BR.at = 0; brandLoad(true); toast(a === "brand-okall" ? `Approved for ${d.n} profiles.` : v === "none" ? "Left out. You can still add a picture on the profile." : "Approved. Members see it now."); } catch (e) { toast("That didn’t go through. Are you still signed in as an admin?"); } }
  else if (a === "ask-open") { let pre = ""; if (b.dataset.from) { const e = (S.entries || []).find(x => x.id === b.dataset.from); if (e) pre = String(e.text || "").slice(0, 600); /* the member's own opening question, for them to change before it is sent; never the Companion's words */ } askSheet({ key: b.dataset.key, label: b.dataset.label, kind: b.dataset.kind, aid: b.dataset.aid, title: b.dataset.title, pre }); }
  else if (a === "ask-send") { const m = $("#ask-msg"), body = ($("#ask-body") || {}).value || ""; if (!api) return; b.disabled = true;
    try { const d = await api("POST", "/api/ask", { key: b.dataset.key, label: b.dataset.label, body, about: { kind: b.dataset.kind, id: b.dataset.aid, title: b.dataset.title } }); const x = $("#ask-sheet"); if (x) x.remove(); ASK.list = null; toast("Sent. You will be told here when they answer."); location.hash = "#message-" + d.id; } catch (e) { b.disabled = false; if (m) { m.hidden = false; m.textContent = (e && e.message) || "It couldn’t be sent."; } } }
  else if (a === "ask-all") { ASK.key = ""; ASK.list = null; askLoad(true); render(); }
  else if (a === "ask-reply") { const id = b.dataset.id, body = ($("#msg-body") || {}).value || ""; if (!api || !body.trim()) { toast("Write it first."); return; } b.disabled = true; try { await api("POST", "/api/threads/" + encodeURIComponent(id) + "/reply", { body }); delete ASK.th[id]; ASK.list = null; } catch (e) { toast((e && e.message) || "It couldn’t be sent."); } render(); }
  else if (a === "ask-close") { const id = b.dataset.id; if (!api) return; try { await api("POST", "/api/threads/" + encodeURIComponent(id) + "/close", { open: !!b.dataset.open }); delete ASK.th[id]; ASK.list = null; } catch (e) { toast("That didn’t go through."); } render(); }
  else if (a === "scan-go" || a === "scan-apply") { const c = EVS.editC || myCenter(); if (!c || !api || SCAN.busy) return; const i = $("#scan-url"); if (i) SCAN.url = i.value.trim(); SCAN.busy = 1; SCAN.msg = ""; render();
    try { const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
      if (a === "scan-go") { SCAN.res = await api("POST", "/api/community/events/scan", { center: c.id, url: SCAN.url, tz }); SCAN.pick = {}; }
      else { const r = SCAN.res, on = k => SCAN.pick[k] !== false, d = typeof centerById === "function" ? centerById(c.id) : null;
        const add = r.add.filter((f, k) => (f.dup ? SCAN.pick["a" + k] === true : on("a" + k))), change = r.change.filter((x, k) => on("c" + k)).map(x => ({ id: x.id, to: x.to }));
        const out = await api("POST", "/api/community/events/scan/apply", { center: c.id, url: SCAN.url, tz, name: c.name, add, change, place: d ? { addr: d.street, city: d.city, region: d.region, zip: d.postal, lat: d.lat, lng: d.lng } : { addr: c.address || "" } });
        SCAN.res = null; if (typeof evLoad === "function") await evLoad(true); toast(`${out.added} added, ${out.changed} updated.`); SCAN.busy = 0; location.hash = cIsMine(c) ? "#community" : "#center-" + c.id; return; }
    } catch (e) { SCAN.msg = (e && e.message) || "The page couldn’t be read just now."; }
    SCAN.busy = 0; render(); }
});
document.addEventListener("change", async ev => { const t = ev.target; if (!t || t.id !== "brand-file") return; const file = t.files && t.files[0], s = BR.sheet; if (!file || !s) return;
  try { s.d[s.pick === "logo" ? "logo" : "banner"] = await pubUpload(file); if (s.pick === "logo") s.d.noLogo = false; else s.d.noBanner = false; s.msg = ""; } catch (e) { s.msg = (e && e.message) || "That picture couldn’t be added."; } brandSheet(); });
