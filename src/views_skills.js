/* ---- Dec 30 2026: skills, programs and volunteering on a member's profile ----
   Ramsey, Dec 30 2026: "In the 'Me' submodule: Let's build in capabilities to assign skills to a person. I love this capability because
   if you do that, we can match volunteerism and serve… The Islamic Institute of America has a requirement for when you want to become a
   volunteer, you have to fill out a form… let's make the IIA volunteer form more general to the entrusted profile." "We can build a
   separate database that we can manage the programs and skills related to the user. We can set that up in the admin and have an 'Other'."
   "The full edit and admin of the skills, talents, programs and interest in volunteer will be its own window. That window also be
   accessible with a back button from the Events section."
   What a member answers is theirs. The phone number and the gender are never put on their page; the rest is on it only while they
   show it (Privacy and page settings). Nothing here is sent to a center: a center's own volunteer form is still the center's. */
var VOL = { lists: null, busy: 0, ed: null, adm: null, msg: "" };
var VOL_DEF = { programs: ["Youth group", "Qur’anic study", "Kids’ programs", "Women’s club", "Interfaith programs"], skills: ["Marketing", "Event planning", "Fundraising", "Graphic design", "Social media", "Facilities or maintenance", "Audio and video", "Photography", "Open to helping where needed"] };
function volLoad(force) {
  const P = typeof socApi === "function" ? socApi() : null; if (!P) { VOL.lists = VOL.lists || VOL_DEF; return; } if (VOL.busy || (VOL.lists && !force)) return; VOL.busy = 1;
  P.api("GET", "/api/app/vol").then(d => { VOL.lists = { programs: d.programs || VOL_DEF.programs, skills: d.skills || VOL_DEF.skills }; VOL.busy = 0; if (/^(my-skills|profile|events|serve)/.test(route())) render(); }).catch(() => { VOL.busy = 0; VOL.lists = VOL.lists || VOL_DEF; });
}
var volLists = () => { if (!VOL.lists) volLoad(); return VOL.lists || VOL_DEF; };
var volMine = () => (typeof SCL !== "undefined" && SCL.me && SCL.me.vol) || null;
var volHas = v => !!v && !!((v.programs || []).length || v.progOther || (v.skills || []).length || v.skillOther || v.exp || v.why);
var volAll = (list, other) => (list || []).concat(String(other || "").split(/[;,\n]/).map(x => x.trim()).filter(Boolean));

/* ---------- matching: which of my skills a way to serve could use ---------- */
var VOL_WORDS = { "marketing": ["market", "outreach", "promot", "communicat", "newsletter"], "event planning": ["event", "organiz", "plan", "host", "coordinat", "usher", "hospitality"], "fundraising": ["fundrais", "donat", "campaign", "sponsor", "zakat", "pledge"],
  "graphic design": ["design", "graphic", "flyer", "poster"], "social media": ["social media", "instagram", "facebook", "content", "tiktok"], "facilities or maintenance": ["clean", "mainten", "repair", "facilit", "setup", "set up", "build", "landscap", "garden", "paint", "pantry", "sort", "pack", "deliver", "driv"],
  "audio and video": ["audio", "video", "record", "sound", "livestream", "live stream", "camera", "a/v"], "photography": ["photo", "camera"], "open to helping where needed": [] };
var VOL_PWORDS = { "youth group": ["youth", "teen", "myc", "young"], "qur’anic study": ["quran", "qur’an", "qur'an", "tajweed", "hifz", "iqra", "halaqa"], "kids’ programs": ["kid", "child", "school", "nursery"], "women’s club": ["women", "sister", "ladies"], "interfaith programs": ["interfaith", "dialogue", "outreach", "neighbor"] };
function volWordsOf(name, map) { const k = fold(name).replace(/'/g, "’"); if (map[k]) return map[k].concat([k]); if (map[fold(name)]) return map[fold(name)].concat([fold(name)]); return [fold(name)].concat(fold(name).split(/[^a-z0-9]+/).filter(w => w.length > 4)); }
/* the skills of mine that a thing's own words or its listed skills call for; "Open to helping where needed" fits anything that asks for time */
function volMatch(o) {
  const v = volMine(); if (!v) return []; const text = fold([o.name, o.desc, o.first, o.cause, o.give, o.topics, o.program].filter(Boolean).join(" ")), listed = (o.skills || []).map(fold), out = [];
  for (const s of volAll(v.skills, v.skillOther)) { const f = fold(s); if (f === "open to helping where needed") { if (!o.give || /time|organize|skills/i.test(o.give)) out.push({ s, weak: 1 }); continue; }
    if (listed.includes(f) || volWordsOf(s, VOL_WORDS).some(w => w && text.includes(w))) out.push({ s }); }
  for (const p of volAll(v.programs, v.progOther)) if (volWordsOf(p, VOL_PWORDS).some(w => w && text.includes(w))) out.push({ s: p, prog: 1 });
  return out;
}
var volScore = o => volMatch(o).reduce((n, x) => n + (x.weak ? 1 : 3), 0);
var volFits = o => volMatch(o).some(x => !x.weak);
function volWhy(o) { const m = volMatch(o).filter(x => !x.weak); return m.length ? `<span class="volfit" data-fit="1">${svg("spark", 12)} Fits ${m.some(x => !x.prog) ? "your skills" : "your interests"}: ${esc(m.slice(0, 2).map(x => x.s).join(", "))}</span>` : ""; }

/* ---------- the summary: detailed on Me, condensed on a page ---------- */
function volSummary(v, o) {
  o = o || {}; if (!volHas(v)) return ""; const progs = volAll(v.programs, v.progOther), skills = volAll(v.skills, v.skillOther), chip = t => `<span class="chip sm">${esc(t)}</span>`;
  if (o.short) return `<div class="fcol volsum short" style="gap:6px">${skills.length ? `<p class="small" style="margin:0"><b>Skills</b> · ${esc(skills.slice(0, 5).join(" · "))}${skills.length > 5 ? " · +" + (skills.length - 5) : ""}</p>` : ""}${progs.length ? `<p class="small" style="margin:0"><b>Programs of interest</b> · ${esc(progs.slice(0, 5).join(" · "))}${progs.length > 5 ? " · +" + (progs.length - 5) : ""}</p>` : ""}${v.exp ? `<p class="small muted" style="margin:0">${esc(clip(String(v.exp).replace(/\s+/g, " "), 150))}</p>` : ""}<p class="small" style="margin:0;color:var(--ol800)">${svg("hand", 13)} ${v.open !== false ? "Open to volunteering" : "Not volunteering just now"}${v.before === true ? " · has volunteered before" : ""}</p></div>`;
  return `<div class="fcol volsum" style="gap:10px">${progs.length ? `<div class="fcol" style="gap:4px"><span class="fl">Programs of interest</span><div class="chips">${progs.map(chip).join("")}</div></div>` : ""}${skills.length ? `<div class="fcol" style="gap:4px"><span class="fl">Skills and talents</span><div class="chips">${skills.map(chip).join("")}</div></div>` : ""}
    ${v.exp ? `<div class="fcol" style="gap:2px"><span class="fl">Skills and experience</span>${String(v.exp).split(/\n\n+/).map(t => `<p class="small" style="margin:0">${esc(t)}</p>`).join("")}</div>` : ""}${v.why ? `<div class="fcol" style="gap:2px"><span class="fl">Why I want to volunteer</span>${String(v.why).split(/\n\n+/).map(t => `<p class="small" style="margin:0">${esc(t)}</p>`).join("")}</div>` : ""}
    <p class="small" style="margin:0;color:var(--ol800)">${svg("hand", 13)} ${v.open !== false ? "Open to volunteering" : "Not volunteering just now"}${v.before === true ? " · I have volunteered before" : v.before === false ? " · this would be my first time" : ""}</p></div>`;
}
/* Me: under My primary center, the fuller summary and the way in */
function volMeCard() {
  if (typeof socApi !== "function" || !socApi()) return `<section class="card fcol" id="me-vol" style="gap:8px"><p class="kick">My skills, programs and service</p><p class="muted small" style="margin:0">Your skills and the programs you care about are kept in the published app, not in this preview.</p></section>`;
  if (SCL.me === undefined) { socLoad(); return `<section class="card" id="me-vol"><p class="muted dots">Opening</p></section>`; }
  const v = volMine(), has = volHas(v);
  return `<section class="card fcol" id="me-vol" style="gap:10px"><div class="row" style="align-items:center;gap:8px"><p class="kick sp">My skills, programs and service</p><a class="ib sm" id="me-vol-pen" href="#my-skills" aria-label="Edit my skills, programs and interest in volunteering">${svg("edit", 16)}</a></div>
    ${has ? volSummary(v) + `${v.phone || v.gender ? `<p class="muted small" style="margin:0">${[v.phone ? "Phone " + esc(v.phone) : "", v.gender ? (v.gender === "female" ? "Female" : "Male") : ""].filter(Boolean).join(" · ")} · kept for you, never on your page</p>` : ""}` : `<p class="muted" style="margin:0">Say what you are good at and which programs you care about. Ways to serve and groups that fit are then put first for you.</p>`}
    <a class="btn sec" id="me-vol-edit" href="#my-skills">${svg(has ? "edit" : "plus", 16)} ${has ? "Edit my skills and programs" : "Add my skills and programs"}</a></section>`;
}
/* a page: condensed, under the primary center and the message button; the owner has a pencil */
function volPageCard(d, self) {
  const v = self ? volMine() || d.vol : d.vol; if (!volHas(v)) return self ? `<a class="chrow" id="u-vol" href="#my-skills" style="text-decoration:none"><span class="ldi" style="flex:none">${svg("hand", 18)}</span><span class="sp" style="min-width:0"><span class="cht" style="white-space:normal">Add my skills and the programs I care about</span><span class="chm" style="white-space:normal">So ways to serve that fit you come first</span></span>${svg("chev", 18)}</a>` : "";
  const hidden = self && SCL.me && SCL.me.show && SCL.me.show.skills === false;
  return `<div class="fcol" id="u-vol" style="gap:6px"><div class="row" style="align-items:center;gap:8px"><p class="kick sp" style="margin:0">Skills, programs and service</p>${self ? `<a class="ib sm" id="u-vol-pen" href="#my-skills" aria-label="Edit my skills, programs and interest in volunteering">${svg("edit", 16)}</a>` : ""}</div>${volSummary(v, { short: 1 })}${hidden ? `<p class="muted small" id="u-vol-hidden" style="margin:0">Only you see this: it is switched off under <a class="vref" href="#my-page-edit">Privacy and page settings</a>.</p>` : ""}</div>`;
}

/* ---------- the window: the whole of it, edited in one place ---------- */
function volEdStart() { const v = volMine() || {}; VOL.ed = { phone: v.phone || "", gender: v.gender || "", programs: (v.programs || []).slice(), progOther: v.progOther || "", skills: (v.skills || []).slice(), skillOther: v.skillOther || "", exp: v.exp || "", before: v.before == null ? null : !!v.before, why: v.why || "", open: v.open !== false, busy: 0, msg: "" }; }
function volEdKeep() { const e = VOL.ed; if (!e || !document.getElementById("vol-form")) return; const g = id => { const x = document.getElementById(id); return x ? x.value : null; };
  for (const [k, id] of [["phone", "vol-phone"], ["progOther", "vol-prog-other"], ["skillOther", "vol-skill-other"], ["exp", "vol-exp"], ["why", "vol-why"]]) { const x = g(id); if (x != null) e[k] = x; } }
function viewMySkills() {
  if (typeof socApi !== "function" || !socApi()) return `<p class="empty">Your skills and programs are kept in the published app, not in this preview.</p>`;
  if (SCL.me === undefined) { socLoad(); return `<p class="muted dots">Opening</p>`; }
  if (!SCL.me) { if (typeof socEnsure === "function") socEnsure(); return `<p class="muted dots">Opening your page</p>`; }
  const L = volLists(); if (!VOL.ed) volEdStart(); const e = VOL.ed;
  const ch = (act, k, lab, on) => `<button type="button" class="chip${on ? " gold" : " out"}" data-act="${act}" data-k="${esc(k)}" aria-pressed="${!!on}">${on ? svg("check", 13, 2.4) + " " : ""}${esc(lab)}</button>`;
  const extra = (mine, list) => mine.filter(x => !list.some(y => fold(y) === fold(x))); /* something I chose that the admins since took off the list stays mine */
  const adm = SCL.isAdmin ? `<section class="soft fcol" id="vol-admin" style="gap:10px"><p class="kick" style="color:var(--ol800)">Entrusted administrator · the two lists everyone chooses from</p>
    ${VOL.adm ? `<div class="fcol" style="gap:4px"><label class="fl" for="vol-adm-programs">Programs of interest <span class="fopt">one a line</span></label><textarea id="vol-adm-programs" class="fi" rows="6">${esc(VOL.adm.programs)}</textarea></div>
      <div class="fcol" style="gap:4px"><label class="fl" for="vol-adm-skills">Skills and talents <span class="fopt">one a line</span></label><textarea id="vol-adm-skills" class="fi" rows="9">${esc(VOL.adm.skills)}</textarea></div>
      ${VOL.adm.msg ? `<p class="small" role="alert" style="color:#8a2b1f;margin:0">${esc(VOL.adm.msg)}</p>` : ""}<div class="row" style="gap:8px"><button class="btn sec sp" type="button" data-act="vol-adm-x">Cancel</button><button class="btn sp" type="button" id="vol-adm-save" data-act="vol-adm-save">Save the lists</button></div>
      <p class="muted small" style="margin:0">“Other” is always offered under each list. Taking a line off does not change what a member already chose.</p>` : `<p class="small" style="margin:0">${L.programs.length} programs and ${L.skills.length} skills are offered to every member.</p><button class="btn sec" type="button" id="vol-adm-open" data-act="vol-adm-open">${svg("edit", 16)} Edit the lists</button>`}</section>` : "";
  return `<form class="fcol" id="vol-form" style="gap:14px" onsubmit="return false"><p class="muted" id="vol-lead" style="font-size:15px;margin:0">What you are good at and what you care about, kept with your profile. It puts the ways to serve and the groups that fit you first, and shows on your page as a short summary unless you switch that off.</p>
    <section class="card fcol" id="vol-programs" style="gap:10px"><p class="kick">Programs of interest</p><div class="chips" role="group" aria-label="Programs of interest">${L.programs.concat(extra(e.programs, L.programs)).map(p => ch("vol-prog", p, p, e.programs.some(x => fold(x) === fold(p)))).join("")}</div>
      <div class="fcol" style="gap:4px"><label class="fl" for="vol-prog-other">Other <span class="fopt">any other program you would like to be part of</span></label><input id="vol-prog-other" class="fi" maxlength="160" value="${esc(e.progOther)}" autocomplete="off"></div></section>
    <section class="card fcol" id="vol-skills" style="gap:10px"><p class="kick">Skills and talents</p><div class="chips" role="group" aria-label="Skills and talents">${L.skills.concat(extra(e.skills, L.skills)).map(p => ch("vol-skill", p, p, e.skills.some(x => fold(x) === fold(p)))).join("")}</div>
      <div class="fcol" style="gap:4px"><label class="fl" for="vol-skill-other">Other <span class="fopt">separate several with commas</span></label><input id="vol-skill-other" class="fi" maxlength="160" value="${esc(e.skillOther)}" autocomplete="off"></div>
      <div class="fcol" style="gap:4px"><label class="fl" for="vol-exp">Skills and experience <span class="fopt">optional · in your own words</span></label><textarea id="vol-exp" class="fi" rows="4" maxlength="600">${esc(e.exp)}</textarea></div></section>
    <section class="card fcol" id="vol-serve" style="gap:10px"><p class="kick">Volunteering</p>
      <div class="fcol" style="gap:6px"><span class="fl">Are you open to volunteering?</span><div class="chips" id="vol-open" role="radiogroup">${ch("vol-open", "1", "Yes, I am open to it", e.open)}${ch("vol-open", "0", "Not just now", !e.open)}</div></div>
      <div class="fcol" style="gap:6px"><span class="fl">Have you volunteered before?</span><div class="chips" id="vol-before" role="radiogroup">${ch("vol-before", "1", "Yes", e.before === true)}${ch("vol-before", "0", "No", e.before === false)}</div></div>
      <div class="fcol" style="gap:4px"><label class="fl" for="vol-why">Why do you want to volunteer? <span class="fopt">optional</span></label><textarea id="vol-why" class="fi" rows="3" maxlength="600">${esc(e.why)}</textarea></div></section>
    <section class="card fcol" id="vol-private" style="gap:10px"><p class="kick">Kept for you · never on your page</p>
      <div class="fcol" style="gap:4px"><label class="fl" for="vol-phone">Phone number <span class="fopt">optional</span></label><input id="vol-phone" class="fi" type="tel" inputmode="tel" maxlength="30" value="${esc(e.phone)}" autocomplete="tel"></div>
      <div class="fcol" style="gap:6px"><span class="fl">Gender <span class="fopt">optional · some groups are for sisters or for brothers</span></span><div class="chips" id="vol-gender" role="radiogroup">${ch("vol-gender", "female", "Female", e.gender === "female")}${ch("vol-gender", "male", "Male", e.gender === "male")}${ch("vol-gender", "", "Rather not say", !e.gender)}</div></div>
      <p class="muted small" style="margin:0">Neither is shown on your page or sent to anyone. A center’s own volunteer form is still the center’s: when you sign up there, you give it what it asks for yourself.</p></section>
    <section class="card fcol" style="gap:10px">${e.msg ? `<p class="small" role="alert" style="color:#8a2b1f;margin:0">${esc(e.msg)}</p>` : ""}<div class="row" style="gap:8px"><button class="btn sec sp" type="button" data-act="vol-cancel">Cancel</button><button class="btn sp" type="button" id="vol-save" data-act="vol-save"${e.busy ? " disabled" : ""}>Save</button></div>
      <p class="muted small" style="margin:0">Shown on your page as a short summary: your programs, skills, experience and whether you are open to volunteering. Switch that off any time under <a class="vref" href="#my-page-edit">Privacy and page settings</a>.</p></section>${adm}</form>`;
}
document.addEventListener("click", async ev => {
  const b = ev.target.closest && ev.target.closest("[data-act^='vol-']"); if (!b) return; const a = b.dataset.act, e = VOL.ed, P = typeof socApi === "function" ? socApi() : null;
  if (!/^vol-(prog|skill|open|before|gender|cancel|save|adm-open|adm-x|adm-save)$/.test(a)) return; ev.preventDefault(); volEdKeep();
  const tog = (arr, k) => { const i = arr.findIndex(x => fold(x) === fold(k)); if (i >= 0) arr.splice(i, 1); else arr.push(k); };
  if (a === "vol-prog" && e) { tog(e.programs, b.dataset.k); render(); }
  else if (a === "vol-skill" && e) { tog(e.skills, b.dataset.k); render(); }
  else if (a === "vol-open" && e) { e.open = b.dataset.k === "1"; render(); }
  else if (a === "vol-before" && e) { const v = b.dataset.k === "1"; e.before = e.before === v ? null : v; render(); }
  else if (a === "vol-gender" && e) { e.gender = b.dataset.k || ""; render(); }
  else if (a === "vol-cancel") { VOL.ed = null; history.length > 1 ? history.back() : (location.hash = "#profile"); }
  else if (a === "vol-save" && e && P) { e.busy = 1; e.msg = ""; render();
    try { const d = await P.api("PUT", "/api/social/vol", { vol: { phone: e.phone, gender: e.gender, programs: e.programs, progOther: e.progOther, skills: e.skills, skillOther: e.skillOther, exp: e.exp, before: e.before, why: e.why, open: e.open } });
      if (SCL.me) SCL.me.vol = d.vol; SCL.u = {}; VOL.ed = null; toast("Saved."); history.length > 1 ? history.back() : (location.hash = "#profile"); }
    catch (x) { e.busy = 0; e.msg = (x && x.message) || "That didn’t save. Try again."; render(); } }
  else if (a === "vol-adm-open") { const L = volLists(); VOL.adm = { programs: L.programs.join("\n"), skills: L.skills.join("\n"), msg: "" }; render(); }
  else if (a === "vol-adm-x") { VOL.adm = null; render(); }
  else if (a === "vol-adm-save" && P && VOL.adm) { const g = id => (document.getElementById(id) || {}).value || ""; VOL.adm.programs = g("vol-adm-programs"); VOL.adm.skills = g("vol-adm-skills");
    try { const d = await P.api("POST", "/api/admin/app/vol", { programs: VOL.adm.programs.split(/\n/), skills: VOL.adm.skills.split(/\n/) }); VOL.lists = { programs: d.programs, skills: d.skills }; VOL.adm = null; toast("The lists are saved."); render(); }
    catch (x) { VOL.adm.msg = (x && x.message) || "That didn’t save."; render(); } }
});

/* ---------- Me: the summary under the primary center, and the way to My Life ---------- */
function meLifeCard() {
  return `<section class="card fls" id="me-life" aria-label="My Life"><p class="kick">My life, bookmarks and folders</p>
    <a class="fl-row" id="me-life-life" href="#folders"><span class="fl-ic">${svg("edit", 18)}</span><span class="sp fl-n">My Life: journal entries, actions and what I follow</span>${svg("chev", 16)}</a>
    <a class="fl-row" id="me-life-folders" href="#folders-mine"><span class="fl-ic">${svg("folder", 18)}</span><span class="sp fl-n">My Folders and bookmarks</span>${svg("chev", 16)}</a>
    <a class="fl-row" id="me-life-search" href="#search"><span class="fl-ic">${svg("search", 18)}</span><span class="sp fl-n">Search everything</span>${svg("chev", 16)}</a></section>`;
}
var _viewProfileK = viewProfile;
viewProfile = function () {
  const h = _viewProfileK(), i = h.indexOf('<section class="soft" id="me-care"'), add = volMeCard() + meLifeCard();
  return i < 0 ? h + add : h.slice(0, i) + add + "\n  " + h.slice(i);
};
var _gaExtraPageK = gaExtraPage;
gaExtraPage = function (r) {
  if (r === "my-skills") return ["My skills", "#profile", "", viewMySkills()];
  return _gaExtraPageK(r);
};
SEG_SUB["my-skills"] = "";

/* the pages that show what fits my skills are drawn again once my own page's data has arrived */
var _socOnK = socOn; socOn = r => _socOnK(r) || /^(events|serve|my-skills|centers|group-)/.test(r || route());
window.addEventListener("hashchange", () => { if (route() !== "my-skills") { VOL.ed = null; VOL.adm = null; } });
