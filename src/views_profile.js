/* ================= Profile, prayer, purpose and welcome ================= */

/* ---------- shared form pieces (S.pd is the draft of the person's answers) ---------- */
function pdStart() {
  const p = JSON.parse(JSON.stringify(persona()));
  if (!p.name && S.name) p.name = S.name;
  if (!p.include) Object.assign(p, faithDefaults(p.faith));
  if (!p.goals) p.goals = [];
  S.pd = p;
}
const on = b => (b ? "true" : "false");
const optBtn = (act, v, label, sel, sub) => `<button class="step" role="radio" aria-checked="${on(sel)}" data-act="${act}" data-v="${esc(v)}"><span class="ck">${sel ? svg("check", 14, 2.6) : ""}</span><span class="sp"><b style="display:block;color:var(--ink);font-weight:600">${esc(label)}</b>${sub ? `<span class="muted small">${esc(sub)}</span>` : ""}</span></button>`;
const tglChip = (act, v, label, sel) => `<button class="chip pk" aria-pressed="${on(sel)}" data-act="${act}" data-v="${esc(v)}">${sel ? svg("check", 13, 2.6) : ""}${esc(label)}</button>`;
const sw = (act, v, label, sel, sub) => `<button class="swrow" role="switch" aria-checked="${on(sel)}" data-act="${act}" data-v="${esc(v)}"><span class="sp"><span style="display:block;color:var(--ink);font-weight:500">${esc(label)}</span>${sub ? `<span class="muted small">${esc(sub)}</span>` : ""}</span><span class="sw" aria-hidden="true"><i></i></span></button>`;

function secName() {
  const p = S.pd;
  return `<label class="fl" for="pd-name">What should we call you?</label>
  <input id="pd-name" class="fi" data-pd="name" autocomplete="given-name" value="${esc(p.name || "")}" placeholder="Your first name">
  <label class="fl" for="pd-about">Anything you’d like your Companion to know about you?</label>
  <textarea id="pd-about" class="fi" data-pd="about" rows="4" placeholder="Your season of life, the roles you carry, what’s on your heart. A sentence or two is plenty.">${esc(p.about || "")}</textarea>
  <p class="note" style="text-align:left">Optional. Your Companion uses this only to understand you better.</p>`;
}
function secGoals() {
  const p = S.pd;
  return `<div class="chips">${GOALS.map(([k, l]) => tglChip("pd-goal", k, l, (p.goals || []).includes(k))).join("")}</div>
  <label class="fl" for="pd-goalother">Something else?</label><input id="pd-goalother" class="fi" data-pd="goalOther" value="${esc(p.goalOther || "")}" placeholder="In your own words">`;
}
function secFaith() {
  const p = S.pd; const f = FAITHS.find(x => x[0] === p.faith);
  return `<div role="radiogroup" aria-label="Your faith" style="display:flex;flex-direction:column;gap:8px">${FAITHS.map(([k, l]) => optBtn("pd-faith", k, l, p.faith === k)).join("")}</div>
  ${f && f[2].length ? `<p class="fl">Which tradition?</p><div class="chips" role="radiogroup">${f[2].map(([k, l]) => tglChip("pd-branch", k, l, p.branch === k)).join("")}</div>` : ""}
  ${p.faith === "muslim" ? `<p class="fl">For questions about prayer and practice, which school do you follow?</p><div class="chips" role="radiogroup">${SCHOOLS.filter(([k]) => p.branch === "shia" ? /^jafari|unsure/.test(k) : p.branch === "sunni" ? !/^jafari/.test(k) : true).map(([k, l]) => tglChip("pd-school", k, l, p.school === k)).join("")}</div>` : ""}
  ${!$("#onb") && f && (f[2].length || p.faith === "muslim") ? `<p class="fl">Answers on practice, rulings and teaching</p><div class="chips" role="radiogroup" id="pd-own">${tglChip("pd-own", "", "Show the main traditions", !p.own)}${tglChip("pd-own", "1", "My tradition only", !!p.own)}</div><p class="muted small" style="margin-top:4px">${p.own ? "Your Companion answers by your own tradition" + (p.faith === "muslim" ? " and school" : "") + " alone, and sets out another only when you ask." : "Where traditions differ, your Companion may set out the main positions, each with its source."}</p>` : ""}
  ${p.faith === "other" ? `<label class="fl" for="pd-faithother">Which faith?</label><input id="pd-faithother" class="fi" data-pd="faithOther" value="${esc(p.faithOther || "")}">` : ""}`;
}
function secPrefs() {
  const p = S.pd; const inc = p.include || {};
  return `<p class="fl">What should responses open with?</p>
  <div role="radiogroup" style="display:flex;flex-direction:column;gap:8px">${LEADS.map(([k, l, sub]) => optBtn("pd-lead", k, l, (p.lead || "book") === k, sub)).join("")}</div>
  <p class="fl">Shape my character with</p><p class="muted small" style="margin-top:-4px">The Qur’an and the book are always the first criterion, and every response keeps its Qur’anic roots. Add the sources you want alongside.</p>
  <div class="card" style="padding:4px 14px">${INCLUDES.map(([k, l, sub]) => sw("pd-inc", k, l, k === "wisdom" ? (inc.wisdom != null ? inc.wisdom : !!(inc.psych || inc.thinkers || inc.quotes)) : !!inc[k], sub)).join("")}</div>
  <p class="fl">Length</p><div class="chips">${[["brief", "Brief"], ["balanced", "Balanced"], ["deep", "In depth"]].map(([k, l]) => tglChip("pd-length", k, l, (p.length || "balanced") === k)).join("")}</div>
  <p class="fl">Tone</p><div class="chips">${[["gentle", "Gentle"], ["warm", "Warm and honest"], ["direct", "Direct"]].map(([k, l]) => tglChip("pd-tone", k, l, (p.tone || "warm") === k)).join("")}</div>`;
}
function secPlace() {
  const loc = S.profile.loc;
  return `${loc && loc.lat != null ? `<div class="soft row"><span style="color:var(--ol600)">${svg("pin", 20)}</span><span class="sp"><b style="color:var(--ink)">${esc(placeName(loc) || "Your current location")}</b><br><span class="muted small">${loc.mode === "auto" ? "Updates from your device’s location" : "Set by you"} · ${esc(placeTZ(loc))}</span></span><button class="mini" data-act="loc-clear">Remove</button></div>` : ""}
  <button class="btn sec" data-act="loc-here" ${S.locBusy ? "disabled" : ""}>${svg("pin", 18)} ${S.locBusy === "here" ? "Finding you…" : "Use my current location"}</button>
  <div class="row"><label for="loc-q" style="position:absolute;left:-9999px">City</label><input id="loc-q" class="fi sp" placeholder="Or enter a city, like Canton, Michigan" value="${esc(S.locQ || "")}" autocomplete="address-level2"><button class="mini" data-act="loc-search" style="min-height:46px">${S.locBusy === "search" ? "Finding…" : "Find"}</button></div>
  ${S.locMsg ? `<p class="muted small" role="status">${esc(S.locMsg)}</p>` : ""}
  ${(S.locRes || []).length ? `<div class="card" style="padding:4px 14px">${S.locRes.map((r, i) => `<button class="med" data-act="loc-pick" data-i="${i}"><span class="sp"><b style="color:var(--ink)">${esc(r.name)}</b><br><span class="muted small">${esc([r.admin1, r.country].filter(Boolean).join(", "))}${r.approx ? " · approximate" : ""}</span></span>${svg("chev", 16)}</button>`).join("")}</div>` : ""}
  <p class="note" style="text-align:left">We save your city and an approximate position (about a kilometer), nothing more.${window.APP_PLATFORM ? " Place names from GeoNames via Open-Meteo and © OpenStreetMap contributors." : ""}</p>`;
}

/* ---------- Profile page additions ---------- */
function profileCards(part) {
  const p = persona(); const loc = S.profile.loc; const pu = S.profile.purpose;
  const goals = (p.goals || []).map(g => (GOALS.find(x => x[0] === g) || [, g])[1]);
  const n = loc && loc.lat != null && showPrayer() && window.adhan ? nextPrayer(loc) : null;
  const about = `<a class="card pcard" href="#about"><span class="sp"><span class="kick">About you</span>
    ${p.done || p.faith || goals.length ? `<span class="pl">${esc([faithLabel(p), goals.slice(0, 3).join(", ") + (goals.length > 3 ? "…" : "")].filter(Boolean).join(" · ") || "Your answers")}</span><span class="muted small">How your Companion responds: ${esc((LEADS.find(l => l[0] === (p.lead || "book")) || [])[1] || "")}</span>`
      : `<span class="pl">Tell your Companion about yourself</span><span class="muted small">Your faith, why you’re here, and how you’d like responses to feel</span>`}</span>${svg("chev", 18)}</a>`;
  const purpose = `<a class="card pcard" href="#purpose"><span class="sp"><span class="kick">Your Entrusted identity and purpose</span>
    ${pu && pu.statement ? `<span class="pl serif" style="font-weight:500;font-size:18px">${esc(pu.identity || "I am an entrusted servant of God.")}</span><span class="muted small">Revisit it as your season changes</span>` : `<span class="pl">Write your purpose statement</span><span class="muted small">Who you answer to, how you’ll respond, and what’s in your hands now</span>`}</span>${svg("chev", 18)}</a>`;
  const rest = `<a class="card pcard" href="#place"><span class="sp"><span class="kick">Location and prayer</span>
    <span class="pl">${loc && loc.lat != null ? esc(placeName(loc) || "Your current location") : "Add your location"}</span>
    <span class="muted small">${n ? `Next: ${esc(n.label)} ${esc(ptime(loc, n.at))}` : "For prayer times, the Qibla, and your local time of day"}</span></span>${svg("chev", 18)}</a>
  ${typeof clockCard === "function" ? clockCard() : "" /* Dec 25 2026 (late): "Move the clock setting just under the location setting" */}
  <a class="card pcard" href="#community"><span class="sp"><span class="kick">My primary ${typeof cFull === "function" ? esc(cFull()) : "religious center"}</span>
    <span class="pl">${S.profile.center && S.profile.center.name ? esc(S.profile.center.name) : "Choose your primary " + (typeof cFull === "function" ? esc(cFull()) : "religious center")}</span>
    <span class="muted small">${S.profile.center && S.profile.center.address ? esc(S.profile.center.address) : "Its directions, programs and events, in Community"}</span></span>${svg("chev", 18)}</a>
  ${window.APP_PLATFORM && typeof QIDC !== "undefined" && QIDC.me && QIDC.me.configured ? `<a class="card pcard" href="#quranid"><span class="sp"><span class="kick">Quran.com</span>
    <span class="pl">${QIDC.me.connected ? "Connected" + (QIDC.me.name ? " as " + esc(QIDC.me.name) : "") : "Sign in with Quran ID"}</span>
    <span class="muted small">${QIDC.me.connected ? "Your bookmarks, notes and reading place" : "Bring your bookmarks, notes and reading place"}</span></span>${svg("chev", 18)}</a>` : ""}`;
  return part === "about" ? about : part === "purpose" ? purpose : part === "rest" ? rest : about + purpose + rest;
}

/* ---------- About you (edit) ---------- */
function viewAbout() {
  if (!S.pd) pdStart();
  return `<div class="row"><p class="muted sp">Your answers shape how your Companion speaks with you. The center never changes: the book and the Qur’an lead every response.</p></div>
  <section class="card fcol"><h2>You</h2>${secName()}</section>
  <section class="card fcol"><h2>What brings you here</h2>${secGoals()}</section>
  <section class="card fcol"><h2>Your faith</h2><p class="muted small">Entrusted is rooted in the Qur’an and written for everyone who seeks God. Everyone is welcome.</p>${secFaith()}</section>
  <section class="card fcol"><h2>How your Companion responds</h2>${secPrefs()}</section>
  <button class="btn" data-act="pd-save">Save</button>`;
}

/* ---------- Location and prayer settings ---------- */
function viewPlace() {
  const pr = prayerPrefs(); const loc = S.profile.loc; const has = loc && loc.lat != null;
  const q = has && window.adhan ? qibla(loc) : null;
  return `<section class="card fcol"><h2>Your location</h2><p class="muted small">Sets prayer times and the Qibla, and lets your Companion know your time of day.</p>${secPlace()}
    ${has ? sw("loc-auto", "1", "Update automatically", loc.mode === "auto", "Use your device’s location each time you open the app, when you’ve allowed it") : ""}</section>
  <section class="card fcol"><h2>Prayer times</h2>
    <div style="padding:0 2px">${sw("pr-show", "1", "Show prayer times in Prayers", showPrayer())}</div>
    <label class="fl" for="pr-method">Calculation method</label>
    <select id="pr-method" class="fi">${METHODS.map(([k, l]) => `<option value="${k}"${(pr.method || "auto") === k ? " selected" : ""}>${esc(l)}${k === "auto" && has ? ` (${esc(methodName(autoMethod(loc)))})` : ""}</option>`).join("")}</select>
    <p class="fl">Asr time</p><div class="chips">${tglChip("pr-asr", "standard", "Standard (Shāfiʿī, Mālikī, Ḥanbalī)", pr.asr !== "hanafi")}${tglChip("pr-asr", "hanafi", "Hanafi (later Asr)", pr.asr === "hanafi")}</div>
    <p class="note" style="text-align:left">Times are calculated on your device. Your local mosque may differ by a few minutes; follow your community.</p></section>
  ${q ? `<a class="card pcard" href="#prayer"><span class="sp"><span class="kick">Qibla</span><span class="pl">${Math.round(q.deg)}° from true north, toward the ${esc(q.dir)}</span><span class="muted small">See today’s full schedule</span></span>${svg("chev", 18)}</a>` : ""}`;
}

/* ---------- Remember: the prayer card ---------- */
/* Google's Qibla Finder (Ramsey, Dec 24 2026: "my favorite web app I use all the time for my prayers… Place a link inside the Prayer times box
   AND also include it in the Qibla" card). It opens on Google's own page, which uses the phone's compass and camera. */
var QIBLA_URL = "https://qiblafinder.withgoogle.com/";
var qiblaLink = id => `<a class="vref" id="${id}" href="${QIBLA_URL}" target="_blank" rel="noopener" style="align-self:flex-start;display:inline-flex;align-items:center;gap:6px">${svg("pin", 14)} Find the Qibla · Google’s Qibla Finder</a>`;
function prayerCard() {
  if (!showPrayer() || !window.adhan) return "";
  const loc = S.profile.loc;
  if (!loc || loc.lat == null) return `<a class="card pcard" href="#place"><span style="color:var(--ol600)">${svg("pin", 22)}</span><span class="sp"><span class="kick">Prayer times</span><span class="pl">See today’s prayer times where you are</span><span class="muted small">Add your city or use your location. The Qibla comes with it.</span></span>${svg("chev", 18)}</a>`;
  const n = nextPrayer(loc); const d = prayerDay(loc, 0);
  return `<section class="card ptimes" id="pt-card"><a class="ptimes" href="#prayer" style="color:inherit" aria-label="Prayer times for ${esc(placeName(loc))}. Next: ${esc(n.label)} at ${esc(ptime(loc, n.at))}. Open the full schedule.">
    <div class="row"><span class="kick sp">Prayer times · ${esc(loc.name || "Your location")}</span>${svg("chev", 16)}</div>
    <div class="row" style="align-items:baseline"><span class="serif" style="font-size:26px;color:var(--ink)">${esc(n.label)} ${esc(ptime(loc, n.at))}</span><span class="muted" id="pnext-in" data-at="${n.at.getTime()}">${n.tomorrow ? "tomorrow" : esc(untilText(n.at - Date.now()))}</span></div>
    <div class="prow">${d.times.filter(x => x.k !== "sunrise").map(x => `<span class="${x.k === n.k && !n.tomorrow ? "on" : x.at < Date.now() ? "past" : ""}"><b>${esc(x.label)}</b>${esc(ptime(loc, x.at))}</span>`).join("")}</div></a>${qiblaLink("pt-qibla")}</section>`;
}

/* ---------- Full prayer schedule ---------- */
function viewPrayer() {
  const loc = S.profile.loc;
  if (!loc || loc.lat == null || !window.adhan) return `<div class="empty">Add your location to see prayer times.</div><a class="btn" href="#place">Add your location</a>`;
  const d = prayerDay(loc, 0); const n = nextPrayer(loc); const q = qibla(loc); const tz = placeTZ(loc);
  const days = [0, 1, 2, 3, 4, 5, 6].map(i => prayerDay(loc, i));
  const dl = dt => dt.toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric" });
  return `<section class="card fcol"><div class="row"><span class="sp"><span class="kick">${esc(placeName(loc) || "Your location")}</span>
      <span class="serif" style="display:block;font-size:22px;color:var(--ink)">${esc(new Date().toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric", timeZone: tz }))}</span>
      <span class="muted small">${esc(hijri(loc))}</span></span><a class="mini" href="#place" style="display:inline-flex;align-items:center;text-decoration:none">Change</a></div>
    <table class="pt"><tbody>${d.times.map(x => `<tr class="${x.k === n.k && !n.tomorrow ? "on" : x.at < Date.now() ? "past" : ""}"><th scope="row">${esc(x.label)}${x.k === n.k && !n.tomorrow ? ` <span class="chip" style="min-height:22px;padding:2px 8px;font-size:11px">Next · <span id="pnext-in" data-at="${n.at.getTime()}">${esc(untilText(n.at - Date.now()))}</span></span>` : ""}</th><td>${esc(ptime(loc, x.at))}</td></tr>`).join("")}</tbody></table></section>
  <section class="card fcol"><h2>Qibla</h2>
    <div class="row" style="gap:16px;align-items:center">
      <svg viewBox="0 0 120 120" width="112" height="112" role="img" aria-label="Qibla is ${Math.round(q.deg)} degrees from true north">
        <circle cx="60" cy="60" r="54" fill="var(--ol50)" stroke="var(--ol100)" stroke-width="2"/>
        <text x="60" y="17" text-anchor="middle" font-size="11" font-weight="700" fill="var(--muted)">N</text><text x="106" y="64" text-anchor="middle" font-size="10" fill="var(--muted)">E</text><text x="60" y="112" text-anchor="middle" font-size="10" fill="var(--muted)">S</text><text x="14" y="64" text-anchor="middle" font-size="10" fill="var(--muted)">W</text>
        <g transform="rotate(${q.deg.toFixed(1)} 60 60)"><line x1="60" y1="60" x2="60" y2="22" stroke="var(--ol600)" stroke-width="4" stroke-linecap="round"/><path d="M60 14 L67 28 L53 28 Z" fill="var(--ol600)"/></g>
        <circle cx="60" cy="60" r="5" fill="var(--ol800)"/></svg>
      <div class="sp"><p class="serif" style="font-size:24px;color:var(--ink);line-height:1.15">${Math.round(q.deg)}°</p><p>from true north, toward the ${esc(q.dir)}</p>
      <p class="muted small" style="margin-top:4px">About ${Math.round(q.km).toLocaleString()} km (${Math.round(q.km * 0.621371).toLocaleString()} mi) to the Kaaba in Makkah.</p></div></div>
    <p class="note" style="text-align:left">Turn to face this angle using a compass or your phone’s compass app. North here is true north.</p>
    <a class="btn sec" id="q-finder" href="${QIBLA_URL}" target="_blank" rel="noopener">${svg("pin", 16)} Open Google’s Qibla Finder</a><p class="muted small" style="text-align:center">It points the way with your phone’s compass and camera, on Google’s own page.</p></section>
  <section class="card fcol"><h2>The week ahead</h2>
    <div style="overflow-x:auto"><table class="pt wk"><thead><tr><th></th>${d.times.filter(x => x.k !== "sunrise").map(x => `<th scope="col">${esc(x.label)}</th>`).join("")}</tr></thead>
    <tbody>${days.map(dd => `<tr><th scope="row">${esc(dl(dd.date))}</th>${dd.times.filter(x => x.k !== "sunrise").map(x => `<td>${esc(ptime(loc, x.at))}</td>`).join("")}</tr>`).join("")}</tbody></table></div></section>
  <p class="note">Calculated on your device · ${esc(methodName(d.key))} · Asr: ${prayerPrefs().asr === "hanafi" ? "Hanafi" : "Standard"} · <a href="#place">Prayer settings</a><br>Your local mosque may differ by a few minutes; follow your community.</p>`;
}

/* ---------- Your Entrusted purpose ---------- */
const P_ID = "I am an entrusted servant of God.";
const P_PRACTICE = "I am here to receive what is given, respond faithfully to what is asked, release and entrust what unfolds to Him, and return whenever I drift.";
const ROLES = ["Parent", "Spouse", "Son or daughter", "Sibling", "Friend", "Student", "Professional", "Leader", "Caregiver", "Neighbor", "Builder or maker", "Teacher", "Athlete", "Volunteer"];
const SHAPE = [["s", "Spiritual gifts", "What gifts has God placed in you? Where does serving others come naturally?"], ["h", "Heart", "What do you care about deeply? What breaks your heart or lights you up?"], ["a", "Abilities", "What skills and talents do you carry into your work and home?"], ["p", "Personality", "How are you wired? Quiet or outgoing, planner or improviser, steady or spontaneous?"], ["e", "Experiences", "What have you lived through, including the painful seasons, that others might be helped by?"]];
function ppStart() { const pu = S.profile.purpose || {}; S.pp = { identity: pu.identity || P_ID, practice: pu.practice || P_PRACTICE, roles: [...(pu.roles || [])], roleOther: "", shape: { ...(pu.shape || {}) }, season: pu.season || "", mission: pu.mission || "", vision: pu.vision || "" }; S.pstep = 0; }
const composePurpose = pp => [pp.identity, pp.practice, pp.season].filter(x => x && x.trim()).join("\n\n");
function viewPurpose() {
  const pu = S.profile.purpose;
  if (!S.pp) { if (pu && pu.statement && !S.pedit) return purposeDone(pu); ppStart(); }
  const pp = S.pp; const st = S.pstep || 0;
  const dots = `<div class="dotsrow" aria-label="Step ${st + 1} of 5">${[0, 1, 2, 3, 4].map(i => `<span class="${i === st ? "on" : i < st ? "done" : ""}"></span>`).join("")}</div>`;
  const nav = (next = "Continue") => `<div class="row">${st ? `<button class="btn sec sp" data-act="pp-back">Back</button>` : ""}<button class="btn sp" data-act="${st === 4 ? "pp-save" : "pp-next"}">${next}</button></div>`;
  if (st === 0) return `${dots}<p class="kick">Who am I answering to?</p><h2 class="serif" style="font-size:26px;font-weight:500">Begin with whom you belong to</h2>
    <div class="soft reading"><p>There is one <i>I am</i> I want to keep, because no outcome gave it to me and no outcome can take it away: I am God’s honored and entrusted servant. Everything else, I carry. My roles and performance were never my core identity. They were expressions of it.</p><p class="muted small" style="margin-top:6px">Entrusted, Chapter 4</p></div>
    <label class="fl" for="pp-identity">Your first line</label><textarea id="pp-identity" class="fi" rows="2" data-pp="identity">${esc(pp.identity)}</textarea>
    <button class="btn ghost" data-act="who" style="width:auto;align-self:flex-start">${svg("chat", 16)} Not sure yet? Talk it through in “Who am I?”</button>${nav()}`;
  if (st === 1) return `${dots}<p class="kick">How will I respond faithfully?</p><h2 class="serif" style="font-size:26px;font-weight:500">Name how you’ll carry it</h2>
    <p class="muted">Receive, respond, release, return. Keep the book’s line or put it in your own words.</p>
    <label class="fl" for="pp-practice">Your second line</label><textarea id="pp-practice" class="fi" rows="4" data-pp="practice">${esc(pp.practice)}</textarea>${nav()}`;
  if (st === 2) return `${dots}<p class="kick">What has been placed in my hands?</p><h2 class="serif" style="font-size:26px;font-weight:500">Your roles in this season</h2>
    <p class="muted">These are expressions of who you are, not proof of it. Choose any that fit and add your own.</p>
    <div class="chips">${[...new Set([...ROLES, ...pp.roles])].map(r => tglChip("pp-role", r, r, pp.roles.includes(r))).join("")}</div>
    <div class="row"><input id="pp-roleother" class="fi sp" placeholder="Add a role, like coach or caregiver for my father" aria-label="Add a role"><button class="mini" data-act="pp-addrole" style="min-height:46px">Add</button></div>${nav()}`;
  if (st === 3) return `${dots}<p class="kick">Your SHAPE</p><h2 class="serif" style="font-size:26px;font-weight:500">Notice what God has placed in you</h2>
    <p class="muted">Rick Warren’s SHAPE is a simple way to see your gifts. Answer what you can; a few words each is enough. Your gifts serve the trust. They never establish your worth.</p>
    ${SHAPE.map(([k, t, q]) => `<label class="fl" for="pp-${k}"><b style="color:var(--ol800)">${t[0]}</b>${esc(t.slice(1))}</label><p class="muted small" style="margin-top:-4px">${esc(q)}</p><textarea id="pp-${k}" class="fi" rows="2" data-pps="${k}">${esc(pp.shape[k] || "")}</textarea>`).join("")}${nav()}`;
  return `${dots}<p class="kick">This season</p><h2 class="serif" style="font-size:26px;font-weight:500">Write your purpose statement</h2>
    <p class="muted">Your third line names what has been placed in your hands now. It can change with your family, work, and capacities without changing whom you belong to.</p>
    ${S.sample ? `<button class="btn sec" data-act="pp-draft" ${S.ppBusy ? "disabled" : ""}>${svg("spark", 18)} ${S.ppBusy ? "Drafting with your Companion…" : "Draft it with my Companion"}</button>` : ""}
    <label class="fl" for="pp-season">In this season of my life, I am here to…</label><textarea id="pp-season" class="fi" rows="4" data-pp="season" placeholder="In this season of my life, I am here to support my family, carry my work with integrity, care for my body as a trust from Him, and share what passes through my hands as love.">${esc(pp.season)}</textarea>
    <label class="fl" for="pp-mission">Mission <span class="muted small">(optional) · what you do, for whom, for God’s sake</span></label><textarea id="pp-mission" class="fi" rows="2" data-pp="mission">${esc(pp.mission)}</textarea>
    <label class="fl" for="pp-vision">Vision <span class="muted small">(optional) · what you hope to see grow, as God wills</span></label><textarea id="pp-vision" class="fi" rows="2" data-pp="vision">${esc(pp.vision)}</textarea>
    <p class="note" style="text-align:left">Begin with what you understand and revise as life changes.</p>${nav("Save my statement")}`;
}
function purposeDone(pu) {
  return `<article class="card fcol" style="gap:12px"><p class="kick">My Entrusted identity and purpose</p>
    ${[pu.identity, pu.practice, pu.season].filter(Boolean).map((l, i) => `<p class="serif" style="font-size:${i ? 18 : 22}px;line-height:1.45;color:var(--ink)">${esc(l)}</p>`).join("")}
    ${pu.mission ? `<p><span class="kick" style="color:var(--ol800)">Mission</span><br>${esc(pu.mission)}</p>` : ""}${pu.vision ? `<p><span class="kick" style="color:var(--ol800)">Vision</span><br>${esc(pu.vision)}</p>` : ""}
    ${(pu.roles || []).length ? `<div class="chips">${pu.roles.map(r => `<span class="chip">${esc(r)}</span>`).join("")}</div>` : ""}
    <p class="note" style="text-align:left">Written ${esc(fmtDate(pu.at))}. Who am I answering to? How will I respond faithfully? What has been placed in my hands in this season?</p></article>
  <button class="btn sec" data-act="pp-edit">Revisit and revise</button>
  <button class="btn ghost" data-act="who">${svg("chat", 16)} Talk it through in “Who am I?”</button>`;
}
async function ppDraft() {
  if (!S.sample || S.ppBusy) return; const pp = S.pp; S.ppBusy = true; render();
  const shape = SHAPE.map(([k, t]) => pp.shape[k] ? `${t}: ${pp.shape[k]}` : "").filter(Boolean).join("\n");
  const prompt = `${RULES}\n\n${who()}\n\nHelp this person write the third line of their Entrusted purpose statement, plus an optional one-sentence mission and vision, from what they shared. The book's model third line: "In this season of my life, I am here to support my family, carry my work with integrity, care for my body as a trust from Him, and share what passes through my hands as love."\nTheir roles: ${pp.roles.join(", ") || "not given"}\nTheir SHAPE:\n${shape || "not given"}\nTheir current draft: ${pp.season || "none"}\n\nWrite in first person, plain and warm, in their own life's terms. Roles are expressions of being God's entrusted servant, never proof of worth. No promises of outcomes; "as God wills" for hopes. Never say "best version". Return JSON {"season":"In this season of my life, I am here to …","mission":"one sentence","vision":"one sentence"}.`;
  try { const r = await S.sample.json(prompt, { modelTier: "default" }); if (r && r.season) { pp.season = r.season; if (r.mission) pp.mission = r.mission; if (r.vision) pp.vision = r.vision; } }
  catch (e) { toast(aiError(e)); }
  S.ppBusy = false; render();
}

/* ---------- Welcome (first sign-in, and once for existing members) ---------- */
/* the letter, then eight steps: name, what brings you, faith, location, the default view, the primary center and others to follow,
   speakers and channels to follow, your page. (Dec 26 2026, evening: the fifth to the seventh; Dec 28 2026, night: the eighth.) */
const WSTEPS = 10; /* Jan 1 2027: a ninth step, "A place to begin" */
function welcomeNeeded() { const p = persona(); return !(p.done || p.skipped); }
function onboard() {
  if (!welcomeNeeded() || $("#onb")) return;
  pdStart(); S.ws = 0;
  const d = document.createElement("div"); d.className = "sheet"; d.id = "onb"; document.body.append(d); renderWelcome();
}
function renderWelcome() {
  const d = $("#onb"); if (!d) return; const st = S.ws || 0; const p = S.pd;
  const dots = st ? `<div class="dotsrow" aria-label="Step ${st} of ${WSTEPS - 1}">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(i => `<span class="${i === st ? "on" : i < st ? "done" : ""}"></span>`).join("")}</div>` : "";
  const nav = (next = "Continue", skip) => `<div class="row" style="margin-top:4px">${st ? `<button class="btn sec" data-act="w-back" style="flex:0 0 auto;width:auto;padding:0 22px">Back</button>` : ""}<button class="btn sp" data-act="w-next">${next}</button></div>${skip ? `<button class="btn ghost" data-act="w-next">${skip}</button>` : ""}`;
  let h = "";
  if (st === 0) h = welcomeLetter();
  if (st === 1) h = `${dots}<h2 class="serif wt">Let’s get to know you</h2>${secName()}${nav()}`;
  if (st === 2) h = `${dots}<h2 class="serif wt">What brings you here?</h2><p class="muted">Choose any that fit. It shapes what your Companion pays attention to.</p>${secGoals()}${nav()}`;
  if (st === 3) h = `${dots}<h2 class="serif wt">Where are you in your faith?</h2><p class="muted">Entrusted is rooted in the Qur’an and written for everyone who seeks God. Your answer helps your Companion speak your language. Everyone is welcome here.</p>${secFaith()}${nav()}`;
  if (st === 4) h = `${dots}<h2 class="serif wt">Where are you?</h2><p class="muted">Your location sets prayer times and the Qibla direction, and lets your Companion know your time of day.</p>${secPlace()}
    <div class="row" style="margin-top:4px"><button class="btn sec" data-act="w-back" style="flex:0 0 auto;width:auto;padding:0 22px">Back</button><button class="btn sp" data-act="w-next">${S.profile.loc ? "Continue" : "Continue without location"}</button></div>`;
  /* Step 5 (Ramsey, Dec 26 2026): how the lists open: the sources, and everyone or only those I follow. It is asked, never assumed
     from the faith step before it. */
  if (st === 5) h = `${dots}<h2 class="serif wt">What you see first</h2>${typeof dvWelcome === "function" ? dvWelcome() : ""}${nav()}`;
  /* Step 6 (Ramsey, Dec 21 2026; the fifth until Dec 26): the same chooser as the top of Community. The places nearest the location
     just given are listed first; anything can be searched for; it can be left for later. Once chosen, others near to follow. */
  if (st === 6) { const c = S.profile.center, full = typeof cFull === "function" ? cFull() : "religious center";
    h = `${dots}<h2 class="serif wt">Your primary ${esc(full)}</h2><p class="muted">Choose the ${esc(full)} you belong to, or want to belong to. It sits at the top of Community with its directions, programs and events, and your Companion starts there when you ask what is happening near you.</p>
    <div class="fcol" id="w-center" style="gap:10px">${c && c.name ? `<div class="soft row"><span style="color:var(--ol600)">${svg("people", 20)}</span><span class="sp"><b style="color:var(--ink)">${esc(c.name)}</b>${c.address ? `<br><span class="muted small">${esc(c.address)}</span>` : ""}</span><button class="mini" data-act="w-center-clear">Change</button></div>${typeof dvCenterPicks === "function" ? dvCenterPicks() : ""}` : (typeof centerChooser === "function" ? centerChooser() : "")}</div>
    <div class="row" style="margin-top:4px"><button class="btn sec" data-act="w-back" style="flex:0 0 auto;width:auto;padding:0 22px">Back</button><button class="btn sp" data-act="w-next">${c && c.name ? "Continue" : "Continue and choose later"}</button></div>`; }
  /* Step 7: speakers and channels to follow */
  if (st === 7) h = `${dots}<h2 class="serif wt">Speakers and channels to follow</h2><p class="muted">Follow the teachers and channels you already listen to. Their talks come first for you, and you are told here when something new of theirs is added. You can skip this and follow anyone later from a talk.</p>${typeof dvPeople === "function" ? dvPeople() : ""}
    <div class="row" style="margin-top:4px"><button class="btn sec" data-act="w-back" style="flex:0 0 auto;width:auto;padding:0 22px">Back</button><button class="btn sp" data-act="w-next">Continue</button></div>`;
  /* Step 8 (Ramsey, Dec 28 2026, night): "During onboarding, just let the user know they can be visible and their posts can be shared with
     everything turned on. And they can turn them off with a link." Said once, plainly, before the page exists; the link finishes the welcome
     and opens the settings. In the preview there is no page, so the step only says what the published app does. */
  if (st === 8) { const live = !!(window.APP_PLATFORM && APP_PLATFORM.api), nm = esc((p && p.name) || S.name || "you");
    h = `${dots}<h2 class="serif wt">Your page on Entrusted</h2><p class="muted">Entrusted is also a community. ${live ? "When you finish, a page is opened for you so other members can find you." : "In the published app a page is opened for you so other members can find you."} It begins with everything switched on:</p>
    <div class="soft fcol" id="w-page" style="gap:8px">${[["search", "Members can find you by name and open your page", "your name" + (typeof mePic === "function" && mePic() ? " and your picture" : "") + ", a handle chosen for you, and your primary center"], ["chat", "Any member can write to you", "you can mute or block anyone"], ["tup", "What you like and repost is listed on your page", "and who you follow: centers, speakers, channels and members"], ["repost", "What you choose to share can be shared on by others", "a talk you add, a note, a reflection you share"]].map(([ic, t, sub]) => `<div class="row" style="gap:10px;align-items:flex-start"><span style="color:var(--ol600);flex:none;margin-top:2px">${svg(ic, 18)}</span><span class="sp"><b style="color:var(--ink)">${t}</b><br><span class="muted small">${sub}</span></span></div>`).join("")}</div>
    <p class="small" id="w-page-never" style="margin:0"><b style="color:var(--ink)">Never on your page:</b> your journal, your conversations with the Companion, what you read or listen to, and your email. A reflection is shared only if you share that one yourself.</p>
    <p class="muted small" style="margin:0">You can switch any of this off, or make your page private, at any time: My Page → Privacy and page settings.</p>
    <div class="row" style="margin-top:4px"><button class="btn sec" data-act="w-back" style="flex:0 0 auto;width:auto;padding:0 22px">Back</button><button class="btn sp" data-act="w-next">Continue</button></div>
    ${live ? `<button class="btn ghost" id="w-page-off" data-act="w-done" data-go="my-page-edit">Change what my page shows now</button>` : ""}`; }
  /* Step 9 (Ramsey, Jan 1 2027): "During the onboarding, suggest a personalized development plan based on need and what it knows about
     the user. Make sure you suggest the 10 day Entrusted Journey reading guide as an option. Keep it simple. Present up to 3 options to
     choose from based on time they are willing to spend on their development." Drawn by views_stock.js. */
  if (st === 9) h = `${dots}${typeof wStepPlan === "function" ? wStepPlan() : `<h2 class="serif wt">A place to begin</h2>`}
    <div class="row" style="margin-top:4px"><button class="btn sec" data-act="w-back" style="flex:0 0 auto;width:auto;padding:0 22px">Back</button><button class="btn sp" data-act="w-done" id="w-finish">${S.wplan && typeof jrnPlan === "function" && jrnPlan(S.wplan) ? "Start with this" : "Finish"}</button></div>
    ${S.wplan ? `<button class="btn ghost" id="w-noplan" data-act="w-done" data-noplan="1">Finish without a plan for now</button>` : ""}`;
  d.classList.toggle("s0", !st); d.innerHTML = `<div role="dialog" aria-modal="true" aria-label="Welcome to Entrusted Companion">${h}</div>`;
  const box = d.firstElementChild; box.scrollTop = S.wsAt === st ? S.wsTop || 0 : 0; S.wsAt = st; /* a tap inside a step (Follow, a chip) keeps the place */
  box.addEventListener("scroll", () => { S.wsTop = box.scrollTop; }, { passive: true });
}

/* ---------- saving ---------- */
async function savePersona(extra) {
  const p = { ...S.pd, ...(extra || {}), v: 1 }; if (p.name) p.name = String(p.name).trim().slice(0, 60);
  await Store.putProfile({ persona: p }); applyPersona();
}
async function saveLoc(loc) {
  S.locRes = []; S.locMsg = ""; await Store.putProfile({ loc }); render(); renderWelcome();
}
async function locHere(silent) {
  S.locBusy = "here"; if (!silent) { S.locMsg = ""; render(); renderWelcome(); }
  try {
    const { lat, lng } = await Geo.here(); const rv = await Geo.reverse(round2(lat), round2(lng));
    await saveLoc({ lat: round2(lat), lng: round2(lng), tz: Intl.DateTimeFormat().resolvedOptions().timeZone, name: rv.name || "", admin1: rv.admin1 || "", country: rv.country || "", cc: rv.cc || (S.profile.loc || {}).cc || "", mode: "auto", at: Date.now() });
  } catch (e) { if (!silent) S.locMsg = e.message; }
  S.locBusy = ""; if (!silent) { render(); renderWelcome(); }
}
/* refresh an automatic location quietly when permission is already granted */
async function autoLocate() {
  const loc = S.profile.loc; if (!loc || loc.mode !== "auto" || Date.now() - (loc.at || 0) < 6 * 3600e3) return;
  try { const st = navigator.permissions && await navigator.permissions.query({ name: "geolocation" }); if (st && st.state === "granted") locHere(true); } catch (e) {}
}

/* ---------- events ---------- */
document.addEventListener("input", ev => {
  const t = ev.target;
  if (t.dataset.pd && S.pd) S.pd[t.dataset.pd] = t.value;
  if (t.dataset.pp && S.pp) S.pp[t.dataset.pp] = t.value;
  if (t.dataset.pps && S.pp) S.pp.shape[t.dataset.pps] = t.value;
  if (t.id === "loc-q") S.locQ = t.value;
});
document.addEventListener("keydown", ev => {
  if (ev.key !== "Enter") return;
  if (ev.target.id === "loc-q") { ev.preventDefault(); const b = $("[data-act=loc-search]"); b && b.click(); }
  if (ev.target.id === "pp-roleother") { ev.preventDefault(); const b = $("[data-act=pp-addrole]"); b && b.click(); }
});
document.addEventListener("change", async ev => {
  if (ev.target.id === "pr-method") { await Store.putProfile({ prayer: { ...prayerPrefs(), method: ev.target.value } }); render(); }
});
document.addEventListener("click", async ev => {
  const b = ev.target.closest("[data-act]"); if (!b) return; const a = b.dataset.act, v = b.dataset.v;
  const re = () => { if ($("#onb")) renderWelcome(); else render(); };
  switch (a) {
    case "pd-goal": { const g = S.pd.goals || (S.pd.goals = []); const i = g.indexOf(v); i < 0 ? g.push(v) : g.splice(i, 1); re(); break; }
    case "pd-faith": { const changed = S.pd.faith !== v; S.pd.faith = v; if (changed) { S.pd.branch = ""; Object.assign(S.pd, faithDefaults(v)); } re(); break; }
    case "pd-branch": S.pd.branch = v; if (S.pd.school && (v === "shia") !== /^jafari/.test(S.pd.school) && S.pd.school !== "unsure") S.pd.school = ""; re(); break;
    case "pd-school": S.pd.school = v; re(); break;
    case "pd-own": S.pd.own = !!v; re(); break;
    case "ci-save": { const t = String(($("#ci-text") || {}).value || "").replace(/\r/g, "").trim().slice(0, 1500); await Store.putProfile({ persona: { ...persona(), instr: t, v: 1 } }); applyPersona(); toast(t ? "Saved. Your Companion will follow this from your next message." : "Cleared."); render(); break; }
    case "pd-lead": S.pd.lead = v; re(); break;
    case "pd-inc": { const inc = { ...(S.pd.include || {}) }; if (v === "wisdom" && inc.wisdom == null) inc.wisdom = !!(inc.psych || inc.thinkers || inc.quotes); inc[v] = !inc[v]; S.pd.include = inc; re(); break; }
    case "pd-length": S.pd.length = v; re(); break;
    case "pd-tone": S.pd.tone = v; re(); break;
    case "pd-save": await savePersona({ done: persona().done || Date.now(), personalized: Date.now() }); S.pd = null; toast("Saved. Your Companion will respond with this in mind."); location.hash = "#profile"; break;
    case "loc-here": locHere(false); break;
    case "loc-search": {
      const q = (S.locQ || "").trim(); if (q.length < 2) { S.locMsg = "Type a city name first."; re(); return; }
      S.locBusy = "search"; S.locMsg = ""; re();
      try { S.locRes = await Geo.search(q); if (!S.locRes.length) S.locMsg = "No places found. Try the city with its state or country, like “Canton, Michigan.”"; }
      catch (e) { S.locMsg = e.message || "Couldn’t search right now."; S.locRes = []; }
      S.locBusy = ""; re(); break;
    }
    case "loc-pick": { const r = (S.locRes || [])[+b.dataset.i]; if (!r) return; S.locQ = ""; await saveLoc({ lat: round2(+r.lat), lng: round2(+r.lng), tz: r.tz || "", name: r.name || "", admin1: r.admin1 || "", country: r.country || "", cc: r.cc || "", mode: "manual", at: Date.now() }); break; }
    case "loc-clear": await Store.putProfile({ loc: null }); re(); break;
    case "loc-auto": { const loc = S.profile.loc; if (!loc) return; if (loc.mode === "auto") await Store.putProfile({ loc: { ...loc, mode: "manual" } }); else { await Store.putProfile({ loc: { ...loc, mode: "auto" } }); locHere(false); } re(); break; }
    case "pr-show": await Store.putProfile({ prayer: { ...prayerPrefs(), show: !showPrayer() } }); re(); break;
    case "pr-asr": await Store.putProfile({ prayer: { ...prayerPrefs(), asr: v } }); re(); break;
    case "pp-next": S.pstep = Math.min(4, (S.pstep || 0) + 1); render(); window.scrollTo(0, 0); break;
    case "pp-back": S.pstep = Math.max(0, (S.pstep || 0) - 1); render(); window.scrollTo(0, 0); break;
    case "pp-role": { const r = S.pp.roles; const i = r.indexOf(v); i < 0 ? r.push(v) : r.splice(i, 1); render(); break; }
    case "pp-addrole": { const inp = $("#pp-roleother"); const val = inp && inp.value.trim(); if (val && !S.pp.roles.includes(val)) S.pp.roles.push(val.slice(0, 60)); render(); break; }
    case "pp-draft": ppDraft(); break;
    case "pp-edit": S.pedit = true; ppStart(); render(); window.scrollTo(0, 0); break;
    case "pp-save": {
      const pp = S.pp; if (!(pp.season || "").trim()) { toast("Write your third line first, or draft it with your Companion."); return; }
      const statement = composePurpose(pp) + (pp.mission ? `\n\nMission: ${pp.mission}` : "") + (pp.vision ? `\n\nVision: ${pp.vision}` : "");
      await Store.putProfile({ purpose: { identity: pp.identity, practice: pp.practice, season: pp.season, mission: pp.mission, vision: pp.vision, roles: pp.roles, shape: pp.shape, statement, at: Date.now() } });
      S.pp = null; S.pedit = false; toast("Saved. Revisit it whenever your season changes."); render(); window.scrollTo(0, 0); break;
    }
    case "w-next": if (!(S.ws >= 1) && !ackOK()) return; if (S.ws >= 1) await savePersona(); S.ws = Math.min(WSTEPS - 1, (S.ws || 0) + 1); renderWelcome(); break;
    case "w-back": S.ws = Math.max(0, (S.ws || 0) - 1); renderWelcome(); break;
    case "w-center-clear": await Store.putProfile({ center: null }); if (typeof COMM !== "undefined") { COMM.q = ""; COMM.res = null; } renderWelcome(); break;
    case "w-skip": if (!ackOK()) return; await savePersona({ skipped: Date.now() }); await Store.putProfile({ onboarded: Date.now() }); $("#onb") && $("#onb").remove(); S.pd = null; render(); break;
    case "w-done": { const go = b.dataset.go || ""; await savePersona({ done: Date.now() }); await Store.putProfile({ onboarded: Date.now() }); $("#onb") && $("#onb").remove(); S.pd = null; S.welcomed = true;
      /* the plan chosen on the last step is taken up, and its page is where the welcome ends */
      const wplan = S.wplan && !go && !b.dataset.noplan && typeof jrnStart === "function" ? await jrnStart(S.wplan) : ""; S.wplan = "";
      if (typeof socEnsure === "function") socEnsure(true); /* the welcome's last step has just said what the page shows */
      if (go) { if (typeof SCL !== "undefined") SCL.ed = null; location.hash = "#" + go; } else if (wplan) { location.hash = "#practice-" + wplan; render(); } else if (SHAREABLE.test(location.hash.slice(1))) { clearSharedReturn(); render(); } else if (location.hash !== "#chat" && location.hash) location.hash = "#chat"; else render(); window.scrollTo(0, 0); break; }
    case "nudge-off": await savePersona({ ...persona(), nudgeOff: Date.now() }); render(); break;
    case "a2hs-off": S.a2hsOff = true; try { localStorage.setItem(A2HS_KEY, "1"); } catch (e) {} render(); break;
    case "a2hs-install": if (a2hsPrompt) { const pr = a2hsPrompt; a2hsPrompt = null; try { pr.prompt(); const c = await pr.userChoice; if (c && c.outcome === "accepted") { S.a2hsOff = true; try { localStorage.setItem(A2HS_KEY, "1"); } catch (e) {} } } catch (e) {} render(); } break;
  }
});
function wireProfile(r) {
  if (r !== "about") S.pd = $("#onb") ? S.pd : null;
  if (r !== "purpose") { S.pp = null; S.pedit = false; }
  clearInterval(S.ptick);
  if (r === "remember" || r === "prayer") S.ptick = setInterval(() => {
    const el = $("#pnext-in"); if (!el) return; const at = +el.dataset.at;
    if (at <= Date.now()) { if (!$(".sheet")) render(); } else el.textContent = untilText(at - Date.now());
  }, 30000);
}

/* ---------- home: a one-time tip to add the app to the phone's home screen (published app only) ---------- */
var A2HS_KEY = "entrusted-a2hs-off";
var a2hsPrompt = null; /* Android Chrome's install prompt, when it offers one */
window.addEventListener("beforeinstallprompt", e => { e.preventDefault(); a2hsPrompt = e; if (location.hash === "" || location.hash === "#chat") render(); });
window.addEventListener("appinstalled", () => { a2hsPrompt = null; try { localStorage.setItem(A2HS_KEY, "1"); } catch (e) {} render(); });
function a2hsPlatform() {
  const ua = navigator.userAgent || "";
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return "ios";
  if (/Android/.test(ua)) return "android";
  return "";
}
function installTip() {
  if (!window.APP_CONFIG) return ""; /* only on the published app, not inside Claude's preview */
  try { if (localStorage.getItem(A2HS_KEY)) return ""; } catch (e) {}
  if (S.a2hsOff) return "";
  const standalone = (window.matchMedia && matchMedia("(display-mode: standalone)").matches) || navigator.standalone;
  const os = a2hsPlatform(); if (standalone || !os) return "";
  const how = os === "ios"
    ? `In Safari, tap the <b style="color:var(--ink)">Share</b> button (the square with an arrow), then <b style="color:var(--ink)">Add to Home Screen</b>.`
    : a2hsPrompt ? `Tap <b style="color:var(--ink)">Add to home screen</b> below.`
    : `In Chrome, tap the <b style="color:var(--ink)">⋮</b> menu, then <b style="color:var(--ink)">Add to Home screen</b> or <b style="color:var(--ink)">Install app</b>.`;
  return `<div class="card fcol" style="border-color:var(--box)"><div class="row" style="align-items:center;gap:12px"><img src="/apple-touch-icon.png" alt="" style="width:44px;height:44px;border-radius:10px;flex:0 0 auto"><div class="sp"><p class="kick">Keep Entrusted on your home screen</p><p class="small" style="margin-top:2px">Open it with one tap, full-screen, like any app.</p></div></div>
    <p>${how}</p>
    <div class="row">${a2hsPrompt && os === "android" ? `<button class="btn sp" data-act="a2hs-install">Add to home screen</button>` : ""}<button class="btn ghost" data-act="a2hs-off" style="width:auto">${a2hsPrompt && os === "android" ? "Not now" : "Got it"}</button></div></div>`;
}
/* ---------- home: welcome line and a reminder to personalize ---------- */
function homeWelcome() {
  if (!S.welcomed) return "";
  return `<div class="soft fcol" style="gap:4px"><p class="serif" style="font-size:22px;color:var(--ink)">As-salāmu ʿalaykum${S.name ? ", " + esc(S.name) : ""}.</p><p class="muted">Peace be with you. Welcome to your Companion. Start with what’s on your heart today, and come back often.</p></div>`;
}
function personalizeNudge() {
  const p = persona(); if (!p.faith || p.faith === "muslim" || p.faith === "private" || p.personalized || p.nudgeOff) return "";
  const what = p.faith === "christian" ? "You told us you’re Christian. Choose whether responses open with the Bible and draw on it alongside the Qur’an and the book."
    : p.faith === "jewish" ? "You told us you’re Jewish. Choose whether responses open with the Hebrew Bible and draw on it alongside the Qur’an and the book."
    : "Choose whether responses draw on psychology, philosophy and the great thinkers alongside the Qur’an and the book.";
  return `<div class="card fcol" style="border-color:var(--box)"><p class="kick">Make your Companion yours</p><p>${esc(what)}</p>
    <div class="row"><a class="btn sp" href="#about">Personalize</a><button class="btn ghost" data-act="nudge-off" style="width:auto">Not now</button></div></div>`;
}
