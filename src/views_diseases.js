/* ================= Diseases of the Heart, and the Sound Heart =================
   The Virtues module has two tabs (Ramsey, Dec 21 2026), split the way the Entrusted page is split between the book
   and the Seven Truths:   #virtues  Entrusted Virtues   ·   #diseases  Diseases of the Heart
   Both open with the same card, the Sound Heart (#sound-heart): what all forty virtues help form, and what the
   forty diseases keep from forming. It is an entry of its own (SH01 in the master sheet), not a forty-first virtue.

   A disease has a page (#disease-D01 … D40) that is studied the way a virtue is: it can be pinned, saved, filed,
   shared, searched, reflected on and asked about, it has its own folder, and it links to the virtues that answer
   it, to the Qur'an and to the book. The words of each lesson are the master sheet's tab "Disease Lessons", word
   for word (Ramsey, Dec 22 2026: the lessons were rewritten at the length of the virtue lessons, each with the
   virtues that heal it, healing through prayer, and the 5Rs); the pages around them are the Google Doc "Study
   Edition 2" (src/content/disease_lessons.json); the meanings, boundaries, virtue links and reviewed notes are the
   sheet's too (public/data/diseases.json, built by src/build_diseases.py, which keeps the sheet's import rules).
   Since Dec 22 2026 the two lists are tabs of the Entrusted module (Study Guide, Seven Truths, Virtues, Diseases).

   Rules kept everywhere (the sheet's "Read Me Diseases"):
     * a disease is found by its ID; the number 1 to 40 is only the reading order, and a virtue and a disease that
       share a number are not a pair. They are joined through the sheet's link table, many to many
     * these are patterns of conduct and intention to examine in oneself. Nothing here is a score, a rank, a
       streak, a completion target or a diagnosis, and the Companion never tells a person which disease they have
   Kept on the profile: dseen {id: day first opened}, dlast {id, at}. */
var DIS = null, DIS_BUSY = null;
function disLoad() {
  if (DIS) return Promise.resolve(DIS); if (DIS_BUSY) return DIS_BUSY;
  return (DIS_BUSY = fetch("data/diseases.json").then(r => r.json()).then(d => { DIS = d; DIS_BUSY = null; if (S.loaded && /^(chat$|reminders$|virtues|diseases|sound-heart|disease-|virtue-|study-|surah-|day-|search|folder-)/.test(route())) render(); return d; })
    .catch(() => { DIS_BUSY = null; return null; }));
}
var disById = id => (DIS ? DIS.list.find(d => d.id === String(id).toUpperCase()) : null);
var disFam = n => (DIS ? DIS.families.find(f => f.n === n) : null);
var VIRT_SEG = cur => BOOK_SEG(cur); /* the Virtues and Diseases tabs now sit beside Study Guide and Seven Truths (Dec 22 2026) */
var dVirt = n => VIRT.find(v => v.n === +n);
var dSeen = () => (S.profile && S.profile.dseen) || {};
var ROLE_WORD = { opposite: "its opposite", counterfeit: "what it can pass for", primary_practice: "a practice that answers it", supporting_practice: "also helps" };

/* marks in the lessons: **bold**, *italic*, a verse [20:14](https://quran.com/20/14), a report [Bukhārī 6407](https://sunnah.com/…),
   a virtue lesson [3 · Name](virtue:3), a page of the app [words](go:virtues) */
function dRich(t) {
  let h = esc(t).replace(/\[([^\]]+)\]\(((?:virtue|go):[A-Za-z0-9-]+|https?:\/\/[^)\s]+)\)/g, (m, lab, to) => {
    if (to.startsWith("virtue:")) return `<a class="vref" href="#virtue-${to.slice(7)}">${lab}</a>`;
    if (to.startsWith("go:")) return `<a class="vref" href="#${to.slice(3)}">${lab}</a>`;
    const q = to.match(/^https?:\/\/quran\.com\/(\d{1,3})\/(\d{1,3})(?:-(\d{1,3}))?$/);
    if (q) return `<button class="vref" data-act="verse" data-r="${q[1]}:${q[2]}${q[3] ? "–" + q[3] : ""}">${lab}</button>`;
    return `<a class="vref" href="${to}" target="_blank" rel="noopener">${lab}</a>`;
  });
  return h.replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/(^|[^*\w])\*(?!\s)([^*\n]+?)\*(?!\w)/g, "$1<i>$2</i>");
}
var dCap = t => String(t || "").replace(/^([a-z])/, m => m.toUpperCase());
var dPlain = t => String(t || "").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/\*+/g, "");
var dVChip = n => { const v = dVirt(n); return v ? `<a class="chip" href="#virtue-${v.n}">${svg("leaf", 13)} ${v.n} · ${esc(v.en)}</a>` : ""; };
var dChip = d => `<a class="chip" href="#disease-${d.id}">${svg("pulse", 13)} ${esc(d.en)}</a>`;
/* a verse set out in full (Saheeh International, as everywhere in the app); filled in once the Qur'an is open */
var dVerseBox = ref => `<blockquote class="verse dvq" data-r="${esc(ref)}" style="margin:0"><q class="dots"></q><cite><button class="vref" data-act="verse" data-r="${esc(ref)}">Qur’an ${esc(ref)}</button></cite></blockquote>`;
async function dFillVerses() {
  for (const b of document.querySelectorAll(".dvq")) { const q = b.querySelector("q"); if (!q || !q.classList.contains("dots")) continue;
    try { const vs = await getVerses(b.dataset.r); q.className = ""; q.textContent = vs.map(v => v[3]).join(" "); } catch (e) { q.className = ""; } }
}

/* ---------- the Sound Heart: the card on both tabs, and its page ----------
   Where the card sits (Ramsey): first on both lists (Dec 21), then last (Dec 21, evening: "put it at the bottom of the list"), and since
   the afternoon of Dec 22 at the top again, just before Family 1 ("Let's move the sound heart entry back to the top… Then get into the
   families"). Each tab's card speaks for its own list: "Forty virtues to form the heart." on Virtues, "Forty diseases of the heart to heal."
   on Diseases, each followed by "One heart being formed before God." */
function soundCard(tab) {
  if (!DIS) { disLoad(); return `<section class="card" id="sound-card"><p class="muted dots">Opening the sound heart</p></section>`; }
  const s = DIS.sound;
  return `<a class="card fcol sound" id="sound-card" href="#sound-heart" style="gap:8px;text-decoration:none;color:inherit">
    <p class="kick" style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">${svg("heart", 14)} Where all forty lead · The Sound Heart · <span style="text-transform:none;letter-spacing:0">${esc(s.ar)}</span></p>
    <p class="serif" id="sound-line" style="font-size:24px;line-height:1.2;color:var(--ink)">${tab === "diseases" ? "Forty diseases of the heart to heal." : "Forty virtues to form the heart."} One heart being formed before God.</p>
    <p class="muted">${tab === "diseases" ? "The opposite of a sound heart is a diseased heart. See how the Qur’an describes both, how a heart becomes tainted through our responses, and how it is healed." : "This is what every virtue is for: to return to God with a sound heart. See how the Qur’an describes it, why it matters, and what stands against it."}</p>
    <span class="btn sec" style="align-self:flex-start;width:auto">${svg("heart", 16)} Read about the sound heart</span></a>`;
}
/* a list of the Qur'an's own words for the heart: the Arabic, its sense, one line, and the verses (each opens the reader) */
function shTerms(list) {
  return list.map(t => `<div class="shterm"><p class="sht"><span lang="ar">${esc(t.ar)}</span><span><b>${esc(t.en)}</b> <span class="muted small">· ${esc(t.tr)}</span></span></p>
    <p style="font-size:15px">${refLinks(esc(t.x))}</p>
    <div class="chips">${t.r.map(r => `<button class="chip" data-act="verse" data-r="${esc(r)}">${svg("quran", 12)} ${esc(r)}</button>`).join("")}</div></div>`).join("");
}
var shSteps = steps => steps.map((x, i) => `<section class="rstep" aria-label="${esc(x.t)}"><p class="rk"><span class="rn">${i + 1}</span>${esc(x.t)}</p><p>${rich(x.x)}</p></section>`).join("");
/* ---------- "A sound heart is a united heart" (Ramsey, Dec 22 2026) ----------
   "The biggest insight of the book is in chapter 24, 25 and 26 … when I speak of the divided heart. A sound heart is a united
    heart. Bring the visuals … from those chapters into that entry and help people see and understand the lessons of entrusted
    living as part of the movement to shaping a sound heart unified on God as the center."
   The words are src/content/sound_heart_united.json; the chamber rows are the master sheet's (build_diseases.py). The two
   pictures are the book's own, already in the Appendix (public/appendix), and open there at full size. */
var shLink = t => t.replace(/⟦([^|⟧]+)\|(https:\/\/[^⟧\s"<>]+)⟧/g, (m, w, u) => `<a class="vref" href="${u}" target="_blank" rel="noopener">${w}</a>`);
var shRich = t => shLink(rich(t));
function shChapter(n, sec) { const ch = CHAP[n]; return ch ? `<a class="pcard" href="#day-${ch.day}" data-act="listen-at" data-d="${ch.day}" data-t="${secs(ch.start)}" style="border-top:1px solid var(--line);padding-top:10px"><span style="color:var(--ol600)">${svg("play", 18)}</span><span class="sp"><span class="pl">Chapter ${n} · ${esc(ch.t)}</span><span class="muted small">${sec ? "“" + esc(sec) + "” · " : ""}Listen from Day ${ch.day}, ${esc(ch.start)}</span></span>${svg("chev", 16)}</a>` : ""; }
function shPic(p) {
  return `<figure class="shfig" id="sh-pic-${esc(p.id)}"><a href="#ap-${esc(p.id)}" aria-label="Open this picture at full size in the Appendix"><img src="${esc(p.src)}" width="${p.w}" height="${p.h}" alt="${esc(p.alt)}" loading="lazy"></a>
    <figcaption><b>Chapter ${p.ch} of <i>Entrusted</i>.</b> ${esc(p.cap)} <a class="vref" href="#ap-${esc(p.id)}">Open it larger</a></figcaption></figure>`;
}
function shChamber(c, lab) {
  const vs = c.virtues.map(n => VIRT.find(v => v.n === n)).filter(Boolean), ds = c.home.map(disById).filter(Boolean), center = c.id === "CENTER";
  return `<details class="shch${center ? " ctr" : ""}" data-ch="${esc(c.id)}"${typeof dOpen === "function" ? dOpen("shch-" + c.id, false) : ""}><summary><span class="sp"><span class="shn">${esc(center ? "The center" : c.name)}</span><span class="shv">${center ? "“What am I living for?”" : c.claim.map(x => "“" + esc(x) + "”").join(" ")}</span></span><span class="shd">${esc(c.dhikr)}</span>${svg("chev", 14)}</summary>
    <div class="fcol" style="gap:10px;padding:4px 0 12px">
      <p><b style="color:var(--ink)">${esc(lab.ego)}.</b> ${refLinks(esc(c.ego))}</p>
      <p><b style="color:var(--ink)">${esc(lab.dhikr)}.</b> <i>${esc(c.dhikr)}</i>${center ? "" : ` <a class="vref" href="#tasbih">Practice it</a>`}</p>
      ${center ? "" : `<a class="btn sec shopen" href="#chamber-${esc(c.id)}" data-ch="${esc(c.id)}">Open the full study of this chamber</a>`}
      <div><p class="muted small" style="margin-bottom:6px">${esc(lab.home)}</p><div class="chips">${ds.map(d => `<a class="chip out" href="#disease-${d.id}">${svg("pulse", 12)} ${esc(d.en)}</a>`).join("")}</div></div>
      <div><p class="muted small" style="margin-bottom:6px">${esc(lab.heal)}</p><div class="chips">${vs.map(v => `<a class="chip" href="#virtue-${v.n}">${svg("leaf", 12)} ${esc(v.en)}</a>`).join("")}</div></div>
    </div></details>`;
}
function shUnited(u) {
  return `<article class="card reading fcol" id="sh-united" style="gap:12px"><p class="kick">${esc(u.title)}</p>
    <p class="serif" style="font-size:20px;line-height:1.35;color:var(--ink)">${rich(u.lead)}</p>${(u.verses || []).map(dVerseBox).join("")}
    ${u.paras.map(p => `<p>${rich(p)}</p>`).join("")}
    ${shPic(u.pics[0])}
    ${u.after.map(p => `<p>${rich(p)}</p>`).join("")}
    ${shPic(u.pics[1])}</article>
  <article class="card fcol" id="sh-voices" style="gap:6px"><p class="kick">${esc(u.voices.title)}</p><p class="muted" style="margin-bottom:4px">${esc(u.voices.intro)}</p>
    ${u.chambers.map(c => shChamber(c, u.voices.labels)).join("")}
    <p class="serif" style="font-size:20px;color:var(--ink);text-align:center;margin-top:10px">${esc(u.voices.close)}</p>
    ${u.whole.map(p => `<p style="margin-top:6px">${rich(p)}</p>`).join("")}
    <p class="muted small">The four chambers are the author’s own way of noticing. They are a lens for reflection, never a diagnosis.</p></article>
  ${typeof heartDoors === "function" ? heartDoors() : ""}
  <article class="card reading fcol" id="sh-move" style="gap:10px"><p class="kick">${esc(u.move.title)}</p><p>${rich(u.move.intro)}</p>
    ${u.move.steps.map((x, i) => `<section class="rstep" aria-label="${esc(x.t)}"><p class="rk"><span class="rn">${i + 1}</span>${esc(x.t)}</p><p>${rich(x.x)}</p><div class="chips" style="margin-top:8px">${x.links.map(([h, ic, lab]) => `<a class="chip" href="#${esc(h)}">${svg(ic, 13)} ${esc(lab)}</a>`).join("")}</div></section>`).join("")}
    <div class="soft" id="sh-ask" style="margin-top:6px"><p class="kick" style="color:var(--ol800)">${esc(u.ask.title)}</p><p class="muted small" style="margin:4px 0 8px">${esc(u.ask.from)} Tap one to write your answer.</p>
      <div class="chips">${u.ask.qs.map(q => `<button class="chip out" data-act="writeprompt" data-p="${esc(q + " ")}">${esc(q)}</button>`).join("")}</div></div>
    <p class="kick" style="color:var(--ol800);margin-top:8px">Hear it in the book</p>${u.chapters.map(n => shChapter(n)).join("")}</article>`;
}
/* ---------- the twelve lessons (src/content/sound_heart_lessons.json; the document Ramsey supplied, word for word) ---------- */
function shBlock(b) {
  if (b.p) return `<p>${shRich(b.p)}</p>`;
  if (b.h) return `<p class="kick" style="color:var(--ol800);margin-top:6px">${esc(b.h)}</p>`;
  if (b.prayer) return `<div class="soft"><p class="serif" style="font-size:18px;line-height:1.45;color:var(--ink)">${shRich(b.prayer)}</p></div>`;
  if (b.ol) return `<ol class="shol">${b.ol.map(x => `<li>${shRich(x)}</li>`).join("")}</ol>`;
  if (b.pairs) return `<div class="shtab">${b.pairs.map(r => { const ds = r.dis.map(disById).filter(Boolean), vs = r.virtues.map(n => VIRT.find(v => v.n === n)).filter(Boolean);
    return `<div class="shrow"><div class="chips">${ds.map(d => `<a class="chip out" href="#disease-${d.id}">${svg("pulse", 12)} ${esc(d.en)}</a>`).join("")}</div>${r.note ? `<p class="muted small">${esc(r.note)}</p>` : ""}
      <p class="muted small" style="margin-top:8px">Virtues to practice</p><div class="chips">${vs.map(v => `<a class="chip" href="#virtue-${v.n}">${svg("leaf", 12)} ${esc(v.en)}</a>`).join("")}</div>
      <p style="margin-top:8px"><span class="muted small">One faithful response</span><br>${shRich(r.response)}</p></div>`; }).join("")}</div>`;
  if (b.table) { const h = b.table.head; return `<div class="shtab">${b.table.rows.map(r => `<div class="shrow"><p style="font-weight:600;color:var(--ink)">${shRich(r[0])}</p>${r.slice(1).map((c, i) => `<p style="margin-top:6px"><span class="muted small">${esc(h[i + 1] || "")}</span><br>${shRich(c)}</p>`).join("")}</div>`).join("")}</div>`; }
  return "";
}
function shLessons(L) {
  return `<article class="card fcol" id="sh-lessons" style="gap:8px"><p class="kick">Twelve lessons for shaping the heart</p>
    <p class="serif" style="font-size:19px;line-height:1.4;color:var(--ink)">${esc(L.short)}</p>
    ${L.intro.slice(0, 2).map(p => `<p>${shRich(p)}</p>`).join("")}
    <p class="muted">${shRich(L.intro[L.intro.length - 1])}</p>
    ${L.lessons.map(x => `<details class="card qs shl" id="sh-l${String(x.n).padStart(2, "0")}"${typeof dOpen === "function" ? dOpen("shl-" + x.n, false) : ""}><summary><span class="n" aria-hidden="true">${x.n}</span><span class="sp" style="font-weight:600;color:var(--ink)">${esc(x.title)}</span></summary>
      <div class="reading fcol" style="gap:10px;padding-top:10px">${x.blocks.map(shBlock).join("")}
        ${x.practice ? `<div class="soft"><p class="kick" style="color:var(--ol800)">Practice</p><p style="font-size:17px;margin-top:4px">${shRich(x.practice)}</p></div>` : ""}
        <button class="btn sec" data-act="writeprompt" data-p="${esc("On “" + x.title + "”: ")}">${svg("chat", 16)} Reflect on this lesson</button></div></details>`).join("")}
    ${L.close.map(p => `<p class="serif" style="font-size:18px;line-height:1.45;color:var(--ink);margin-top:6px">${shRich(p)}</p>`).join("")}
    <p class="muted small">${esc(L.sources[0])} ${esc(L.sources[L.sources.length - 1])}</p>
    <p class="muted small">These twelve lessons are a teaching draft the Entrusted team is still reviewing. The hadith and supplication references in them are still being checked. Nothing here counts lessons finished, scores a heart or diagnoses anyone.</p></article>`;
}
function viewSoundHeart() {
  if (!DIS) { disLoad(); return `<p class="muted dots">Opening the sound heart</p>`; }
  const s = DIS.sound, m = s.more, vb = rs => (rs || []).map(dVerseBox).join("");
  const bk = (s.chapters || []).map(c => { const ch = CHAP[c.ch]; return ch ? `<a class="pcard" href="#day-${ch.day}" data-act="listen-at" data-d="${ch.day}" data-t="${secs(ch.start)}" style="border-top:1px solid var(--line);padding-top:10px"><span style="color:var(--ol600)">${svg("play", 18)}</span><span class="sp"><span class="pl">Chapter ${c.ch} · ${esc(ch.t)}</span><span class="muted small">${c.sec ? "“" + esc(c.sec) + "” · " : ""}Listen from Day ${ch.day}, ${esc(ch.start)}</span></span>${svg("chev", 16)}</a>` : ""; }).join("");
  return `<div class="rd-grid"><div class="rd-side"><article class="card fcol" id="sh-top" style="gap:12px">
    <div><p class="kick">${esc(s.fam)}</p><h3 style="margin-top:4px">${esc(s.en)}</h3><p class="muted" style="font-size:16px">${esc(s.ar)} · <span lang="ar" style="font-size:20px">قَلْب سَلِيم</span></p></div>
    <p class="serif" style="font-size:22px;line-height:1.25;color:var(--ink)">${esc(s.line)}</p>
    ${m.def.map(p => `<p class="serif" style="font-size:18px;line-height:1.4;color:var(--ink)">${rich(p)}</p>`).join("")}
    <div class="soft"><p class="kick" style="color:var(--ol800)">Watch for the counterfeit</p><p style="margin-top:4px">${esc(s.counterfeit)}</p></div>
    <p class="muted"><b style="color:var(--ink)">Its opposite: the diseased heart.</b> ${esc(s.opposite)}</p>
    <nav class="fcol" id="sh-jump" aria-label="On this page" style="gap:6px;border-top:1px solid var(--line);padding-top:12px"><p class="kick">On this page</p><div class="chips">${[["sh-united", "A united heart"], ["sh-voices", "The four voices"], ["sh-chambers", "Open a chamber"], ["sh-move", "The movement"], ["sh-lessons", "Twelve lessons"], ["sh-why", "Why it matters"], ["sh-sound", "In the Qur’an"], ["sh-how", "How it is tainted"], ["sh-heal", "How it is healed"]].map(([id, lab]) => `<button class="chip out" data-act="sh-jump" data-to="${id}">${lab}</button>`).join("")}</div></nav>
  </article></div><div class="rd-main">
  ${s.united ? shUnited(s.united) : ""}
  ${s.lessons ? shLessons(s.lessons) : ""}
  <article class="card reading fcol" id="sh-why" style="gap:10px"><p class="kick">${esc(m.why.title)}</p>${vb(m.why.verses)}
    ${m.why.paras.map(p => `<p>${rich(p)}</p>`).join("")}</article>
  <article class="card fcol" id="sh-sound" style="gap:4px"><p class="kick">${esc(m.sound_terms.title)}</p><p class="muted small" style="margin-bottom:4px">${esc(m.sound_terms.intro)}</p>${shTerms(m.sound_terms.terms)}</article>
  <article class="card reading fcol" id="sh-opp" style="gap:10px"><p class="kick">${esc(m.opposite.title)}</p>${vb(["2:10"])}
    ${m.opposite.paras.map(p => `<p>${rich(p)}</p>`).join("")}</article>
  <article class="card fcol" id="sh-dis" style="gap:4px"><p class="kick">${esc(m.opposite.terms_title)}</p><p class="muted small" style="margin-bottom:4px">${esc(m.opposite.intro)}</p>${shTerms(m.opposite.terms)}</article>
  <article class="card reading fcol" id="sh-how" style="gap:10px"><p class="kick">${esc(m.how.title)}</p><p>${rich(m.how.intro)}</p>${vb(m.how.verses)}
    ${shSteps(m.how.steps)}<p style="margin-top:6px;color:var(--ink)">${rich(m.how.close)}</p></article>
  <article class="card reading fcol" id="sh-not" style="gap:10px"><p class="kick">${esc(m.not.title)}</p>${m.not.paras.map(p => `<p>${rich(p)}</p>`).join("")}</article>
  <article class="card reading fcol" id="sh-heal" style="gap:10px"><p class="kick">${esc(m.heal.title)}</p><p>${rich(m.heal.intro)}</p>${vb(m.heal.verses)}
    ${shSteps(m.heal.steps)}
    <p class="kick" style="color:var(--ol800);margin-top:10px">${esc(m.heal.prayers_title)}</p>
    ${m.heal.prayers.map(p => `<p class="small" style="font-weight:600;color:var(--ink);margin-bottom:-4px">${esc(p.t)}</p>${dVerseBox(p.r)}`).join("")}</article>
  <article class="card reading fcol" id="sh-life" style="gap:10px"><p class="kick">A life that shows it</p><p>${refLinks(esc(s.life))}</p>
    <p class="kick" style="color:var(--ol800);margin-top:10px">Wider wisdom</p><p>${esc(s.wisdom)}</p></article>
  <article class="card fcol" style="gap:10px"><p class="kick">The practice</p><p style="font-size:17px">${esc(s.practice)}</p>
    <p class="serif" style="font-size:20px;color:var(--ink)">${esc(s.question)}</p>
    <button class="btn" id="sh-reflect" data-act="writeprompt" data-p="${esc("One moment from today, and the heart I brought to it: ")}">${svg("chat", 16)} Reflect on the sound heart with your Companion</button></article>
  <article class="card fcol" style="gap:4px" id="sh-book"><p class="kick">In the book <i style="text-transform:none;letter-spacing:0">Entrusted</i></p>
    <p class="muted small">Where the book speaks of the sound heart, the virtues that form it and the patterns that need healing.</p>${bk}
    <div class="chips" style="margin-top:10px"><a class="chip" href="#ap-pattern">${svg("image", 13)} The Pattern Beneath My Performance</a><a class="chip" href="#ap-chambers">${svg("image", 13)} Four Chambers, One Center</a><a class="chip" href="#ap-forty-virtues">${svg("image", 13)} The Forty Entrusted Virtues, on one page</a><a class="chip" href="#ap-forty-diseases">${svg("image", 13)} The Forty Diseases of the Heart, on one page</a><a class="chip" href="#ap-pull-disease">${svg("scroll", 13)} When a Pull Becomes a Disease</a><a class="chip" href="#pl-closing">${svg("play", 13)} The Closing Prayer</a></div></article>
  <p class="note" style="text-align:left">The sound heart is where both lists lead. It is not a forty-first virtue, and nothing in this app scores a heart. The short explanations on this page stay with the wording of the verses; to study how scholars explain a verse, open it and use its two tafsir links. The four chambers, the five Rs and the pairings of virtues with diseases are Entrusted Living’s own teaching aids, not revealed lists.</p>
  </div></div>`;
}

/* ---------- the list: five families, each the mirror of a family of virtues ---------- */
function viewDiseases() {
  if (!DIS) { disLoad(); return `${VIRT_SEG("diseases")}<p class="muted dots">Opening the Forty Diseases of the Heart</p>`; }
  const seen = dSeen(), dl = S.profile.dlast, last = dl && disById(dl.id), cur = last || DIS.list[0], after = last ? DIS.list.find(d => d.no === last.no + 1) : null;
  return `${VIRT_SEG("diseases")}
  <section class="card fcol" id="d-recent" style="gap:6px">
    <a href="#disease-${cur.id}" style="display:flex;flex-direction:column;gap:6px;text-decoration:none;color:inherit">
    <p class="kick">${last ? "Your most recent lesson" : "Begin here"} · ${cur.no} of 40</p>
    <h3>${esc(cur.en)}</h3><p style="font-size:16px;color:var(--muted)">${esc(cur.ar)}</p>
    <p class="serif" style="font-size:19px;line-height:1.3;color:var(--ink)">${esc(cur.care.meaning)}</p>
    <span class="btn" style="margin-top:6px">${last ? "Return to this lesson" : "Open the first lesson"}</span></a>
    ${after ? `<a class="vref" href="#disease-${after.id}" style="align-self:center;margin-top:6px;white-space:normal;text-align:center">Next · ${after.no} · ${esc(after.en)}</a>` : ""}</section>
  <section class="card fcol" id="d-before" style="gap:10px">
    <details class="dmore" id="d-understand"><summary>Understanding the Forty Diseases of the Heart ${svg("chev", 14)}</summary><div class="reading fcol" style="gap:10px;margin-top:8px"><p>${esc(DIS.sub)}. Forty lessons in five collections, each the mirror of a collection of virtues. Every lesson names the virtues that heal it, a way to bring it into prayer, and one faithful response at a time. Open any of them when a moment calls for it: a mirror, not a verdict.</p>${DIS.before.map(p => `<p>${rich(p)}</p>`).join("")}</div></details>
    <details class="dmore" id="d-heals"><summary>How the heart heals ${svg("chev", 14)}</summary><div class="reading fcol" style="gap:10px;margin-top:8px">${DIS.heals.map(p => `<p>${rich(p)}</p>`).join("")}</div></details>
    <details class="dmore" id="d-how"><summary>How to read a lesson ${svg("chev", 14)}</summary><div class="reading fcol" style="gap:8px;margin-top:8px">${DIS.how.map(p => `<p>${rich(p)}</p>`).join("")}</div></details></section>
  ${soundCard("diseases")}
  ${DIS.families.map(f => `<section class="card dfam" id="d-fam-${f.n}"><p class="kick">Collection ${f.n} · mirrors ${esc(f.mirror)}</p><h2 style="margin:2px 0 4px">${esc(f.name)}</h2>
    <p class="muted" style="margin-bottom:8px">${f.intro.map(rich).join(" ")}</p>
    ${f.ids.map(disById).map(d => `<a class="day${seen[d.id] ? " seen" : ""}" href="#disease-${d.id}" style="border:0;border-top:1px solid var(--line);border-radius:0;padding:10px 2px">
      <span class="n">${seen[d.id] ? svg("check", 16, 2.4) : d.no}</span><span class="sp"><span style="display:block;font-weight:600;color:var(--ink)">${esc(d.en)}</span><span class="muted small">${esc(d.ar)}</span></span>${svg("chev", 18)}</a>`).join("")}</section>`).join("")}
  <section class="card fcol" id="d-prayer" style="gap:10px"><p class="kick">A closing prayer</p>
    <div class="reading fcol" style="gap:10px">${DIS.prayer.map(p => `<p${/^\*[^*]/.test(p) ? ' class="serif" style="font-size:19px;line-height:1.4;color:var(--ink)"' : ""}>${rich(p)}</p>`).join("")}</div>
    <p class="kick" style="text-align:center">${esc(DIS.close)}</p></section>
  <p class="note" style="text-align:left">These five families and forty selections are a study guide from Entrusted Living, not an official or complete list. Verse wordings in the lessons are renderings for study; tap a verse to read it in the Qur’an. Hadith and Nahj al-Balāgha numbers are still being checked against their editions. This is for reflection on your own choices: it is not a way to judge another person, and it is not medical or mental-health care.</p>`;
}

/* ---------- one lesson ---------- */
function dNotes(d) {
  const r = d.refs || {}; if (!r.report && !r.psych) return "";
  const one = (x, head, tail) => `<div class="fcol" style="gap:4px"><p class="kick" style="color:var(--ol800)">${head}</p><p>${esc(x.t)}</p>
    <p class="muted small">${x.src ? esc(x.src) + ". " : ""}${esc(x.grade)}${/[.!?]$/.test(x.grade) ? "" : "."} ${tail}</p>
    ${x.urls.length ? `<div class="chips">${x.urls.map(u => `<a class="chip out" href="${esc(u)}" target="_blank" rel="noopener">${esc(cHost(u))}</a>`).join("")}</div>` : ""}</div>`;
  return `<details class="card dmore" id="d-notes"><summary><span class="kick">Go deeper · the sources</span> ${svg("chev", 14)}</summary><div class="fcol" style="gap:14px;margin-top:10px">
    ${r.report ? one(r.report, "A report", "A paraphrase, not a quotation.") : ""}
    ${r.psych ? one(r.psych, "A note from research", "A comparison that may help, not proof of a teaching and not a description of you.") : ""}
    <p class="muted small">${esc(d.care.status)}. ${esc(d.care.attr)}.</p></div></details>`;
}
/* A lesson is set out the way a virtue is (Ramsey, Dec 22 2026: "as rich as you helped me build the virtues"): what it is and
   how it shows beside the reading; then how it heals, by the three means every lesson gives (the virtues, prayer, the 5Rs);
   then where it lives in the Qur'an, the book, the Seven Truths, the study guides and the lectures. */
function dHeal(d) {
  const sup = d.support.map(dVirt).filter(Boolean);
  return `<article class="card fcol" id="d-heal" style="gap:10px"><p class="kick">How it heals</p>
    <p class="muted small">Healing belongs to God. Our part is to bring the heart to Him honestly, by three means: the virtues, prayer and remembrance, and one faithful response at a time.</p>
    <section class="rstep" id="d-virtues" aria-label="The virtues that heal it"><p class="rk"><span class="rn">1</span>The virtues that heal it</p>
      ${d.heal.map(h => { const v = dVirt(h.n); return `<a class="pcard hrow" href="#virtue-${h.n}"><span style="color:var(--ol600)">${svg("leaf", 18)}</span><span class="sp"><span class="pl">${esc(v ? v.en : h.name)}${v ? ` <span class="muted small" style="font-weight:400">· ${esc(v.ar)}</span>` : ""}</span><span class="small" style="display:block;color:var(--body);line-height:1.5">${rich(dCap(h.t))}</span></span>${svg("chev", 16)}</a>`; }).join("")}
      ${sup.length ? `<div class="fcol" style="gap:6px"><p class="muted small">These also help</p><div class="chips" id="d-opp">${sup.map(v => dVChip(v.n)).join("")}</div></div>` : ""}
      <p class="muted small">One pattern may call for several virtues, and one virtue can answer several patterns. They are not paired by number.</p></section>
    <section class="rstep" id="d-pray" aria-label="Healing through prayer"><p class="rk"><span class="rn">2</span>Healing through prayer</p>
      <div class="reading"><p><b style="color:var(--ink)">Remembrance.</b> ${rich(d.pray.dhikr)}</p><p><b style="color:var(--ink)">Supplication.</b> ${rich(d.pray.dua)}</p><p><b style="color:var(--ink)">In prayer.</b> ${rich(d.pray.in)}</p></div>
      <div class="soft row" style="align-items:center;gap:10px"><span class="sp"><span class="kick" style="color:var(--ol800)">Words to carry</span><span class="serif" style="display:block;font-size:19px;color:var(--ink);margin-top:2px">${esc(d.pray.short)}</span></span><a class="mini" href="#tasbih" style="text-decoration:none;display:inline-flex;align-items:center;gap:5px">${svg("beads", 13)} Counter</a></div></section>
    <section class="rstep" id="d-r5" aria-label="Healing through life"><p class="rk"><span class="rn">3</span>Healing through life · the 5Rs</p>
      ${d.r5.map(([k, t], i) => `<div class="row" style="align-items:flex-start;gap:10px"><span class="r5n" aria-hidden="true">${i + 1}</span><p class="sp"><b style="color:var(--ink)">${esc(k)}.</b> ${rich(t)}</p></div>`).join("")}
      <p class="serif" style="font-size:17px;font-style:italic;color:var(--ol800)">There is no arrival, only return.</p></section>
  </article>`;
}
function dQuran(d) {
  const first = d.quran.slice(0, 2), rest = d.quran.slice(2);
  return `<article class="card fcol" id="d-quran" style="gap:10px"><p class="kick">In the Qur’an · ${d.quran.length} passage${d.quran.length === 1 ? "" : "s"}</p>
    ${first.map(dVerseBox).join("")}
    ${rest.length ? `<details class="dmore"><summary>The other ${rest.length === 1 ? "passage" : rest.length + " passages"} this lesson opens ${svg("chev", 14)}</summary><div class="fcol" style="gap:10px;margin-top:10px">${rest.map(dVerseBox).join("")}</div></details>` : ""}
    <p class="muted small">Set out here in the app’s own translation. Tap a reference to read the passage around it, hear it, save it, and follow it to its tafsir.</p></article>`;
}
function dBook(d) {
  const days = Object.entries(DIS.dayHearts || {}).filter(([, h]) => (h.diseases || []).some(([id]) => id === d.id)).map(([n]) => +n).sort((a, b) => a - b);
  const sec = t => String(t || "").split(/;\s*/).map(x => x.replace(/^\*|\*$/g, "").trim()).filter(Boolean);
  return `<article class="card fcol" id="d-book" style="gap:8px"><p class="kick">In the book <i>Entrusted</i></p>
    ${d.book.map(b => { const c = CHAP[b.ch]; return c ? `<a class="pcard hrow" href="#day-${c.day}" data-act="listen-at" data-d="${c.day}" data-t="${secs(c.start)}"><span style="color:var(--ol600)">${svg("play", 18)}</span><span class="sp"><span class="pl">Chapter ${b.ch} · ${esc(c.t)}</span>${b.sec ? `<span class="small" style="display:block;color:var(--body)">${sec(b.sec).map(x => `<i>${esc(x)}</i>`).join(" · ")}</span>` : ""}<span class="muted small">Listen from Day ${c.day}, ${esc(c.start)}</span></span>${svg("chev", 16)}</a>` : ""; }).join("")}
    <p class="kick" style="color:var(--ol800);margin-top:6px">The truth it forgets</p>
    ${d.truths.map(n => { const t = TRUTHS.find(x => +x.number === n); return t ? `<a class="pcard hrow" href="#truth-${n}"><span class="num">${n}</span><span class="sp"><span class="pl">${esc(t.title)}</span><span class="muted small">${esc(t.subtitle)}</span></span>${svg("chev", 16)}</a>` : ""; }).join("")}
    <div class="chips" style="margin-top:6px">${days.map(n => `<a class="chip" href="#day-${n}">${svg("book", 13)} Day ${n} · Shaping the heart</a>`).join("")}<a class="chip" href="#sound-heart">${svg("heart", 13)} The Sound Heart</a><a class="chip" href="#ap-forty-diseases">${svg("image", 13)} All forty, on one page</a><a class="chip" href="#ap-pull-disease">${svg("scroll", 13)} When a pull becomes a disease</a></div></article>`;
}
function dFurther(d) {
  const st = typeof KB !== "undefined" && KB ? d.primary.flatMap(n => (KB.study || []).filter(x => +x.virtue === n).slice(0, 2).map(x => [x, dVirt(n)])).slice(0, 4) : [];
  const lec = typeof lecById === "function" && typeof LEC !== "undefined" && LEC ? (d.lectures || []).map(lecById).filter(Boolean).slice(0, 4) : [];
  if (typeof LEC !== "undefined" && !LEC && typeof lecLoad === "function" && (d.lectures || []).length) lecLoad();
  if (!st.length && !lec.length) return "";
  return `<article class="card fcol" id="d-further" style="gap:8px"><p class="kick">Go further</p>
    ${st.length ? `<p class="kick" style="color:var(--ol800)">Study it in the Qur’an</p>${st.map(([x, v]) => `<a class="pcard hrow" href="#study-${x.surah}"><span style="color:var(--ol600)">${svg("quran", 18)}</span><span class="sp"><span class="pl">${esc(x.name)}</span><span class="muted small">A study guide that practices ${esc(v ? v.en : "its virtue")}</span></span>${svg("chev", 16)}</a>`).join("")}` : ""}
    ${lec.length ? `<p class="kick" style="color:var(--ol800);margin-top:6px">A talk to listen to or read</p>${lec.map(l => `<a class="pcard hrow" href="#lecture-${l.id}"><span style="color:var(--ol600)">${svg("lecture", 18)}</span><span class="sp"><span class="pl">${esc(l.title)}</span><span class="muted small">${esc([l.by.join(", "), lecLong(l)].filter(Boolean).join(" · "))}</span></span>${svg("chev", 16)}</a>`).join("")}
      <p class="muted small">Chosen by theme. A talk is linked for study; its speaker or author did not write this lesson.</p>` : ""}</article>`;
}
function viewDisease(d) {
  const f = disFam(d.fam), i = DIS.list.indexOf(d), prev = DIS.list[i - 1], next = DIS.list[i + 1];
  const part = (head, ps) => `<p class="kick" style="color:var(--ol800);margin-top:10px">${head}</p>${ps.map(p => `<p>${rich(p)}</p>`).join("")}`;
  return `<div class="rd-grid"><div class="rd-side"><article class="card fcol" style="gap:12px">
    <div><p class="kick">Disease of the heart ${d.no} of 40 · ${esc(f.name)}</p><h3 style="margin-top:4px">${esc(d.en)}</h3><p class="muted" style="font-size:16px">${esc(d.ar)}${d.simple ? ` · ${esc(d.simple)}` : ""}</p></div>
    <blockquote class="dvoice"><p class="serif">${esc(d.voice)}</p><p class="muted small">In my own words · an imagined inner voice</p></blockquote>
    <div class="fcol" id="d-what" style="gap:6px"><p class="kick" style="color:var(--ol800)">What it is</p><div class="reading">${d.what.map(p => `<p>${rich(p)}</p>`).join("")}</div></div>
    <div class="fcol" id="d-signs" style="gap:6px"><p class="kick" style="color:var(--ol800)">Signs I might notice</p><ul class="apl">${d.signs.map(x => `<li>${rich(x)}</li>`).join("")}</ul></div>
    <div class="soft" id="d-fake"><p class="kick" style="color:var(--ol800)">The counterfeit</p><p style="margin-top:4px">${rich(d.counterfeit)}</p></div>
    <div class="soft" id="d-not"><p class="kick" style="color:var(--ol800)">A word of care</p><p style="margin-top:4px">${rich(d.word)}</p></div>
    <p class="muted small"><b style="color:var(--ink)">The heart.</b> ${esc(d.chamber)}. <a class="vref" href="#ap-pull-disease">When a pull becomes a disease</a></p>
  </article></div><div class="rd-main">
  <article class="card reading fcol" id="d-lesson" style="gap:6px"><p class="kick">The lesson</p>
    <p class="muted small">Begin with a moment you recognize. Read it slowly, and leave it if it only invites you to keep checking yourself for faults.${dSeen()[d.id] && dSeen()[d.id] !== today() ? " You first opened it on " + esc(new Date(dSeen()[d.id] + "T12:00:00").toLocaleDateString(undefined, { month: "long", day: "numeric" })) + "." : ""}</p>
    ${part("What God makes clear", d.god)}${part("A life that shows it", d.life)}${part("How it takes hold", d.root)}</article>
  ${dHeal(d)}
  <article class="card fcol" id="d-practice" style="gap:10px"><p class="kick">The question</p>
    <p class="serif" style="font-size:22px;line-height:1.3;color:var(--ink)">${esc(d.question)}</p>
    <button class="btn" id="d-reflect" data-act="writeprompt" data-p="${esc(d.question + " ")}">${svg("chat", 16)} Reflect on this with your Companion</button>
    <div class="chips"><button class="chip" data-act="writeprompt" data-p="${esc("A moment when I recognized this in myself: ")}">A moment I recognized</button><button class="chip" data-act="writeprompt" data-p="${esc("My question about " + d.en.toLowerCase() + ": ")}">Ask about it</button><button class="chip" data-act="writeprompt" data-p="${esc("One faithful response to " + d.en.toLowerCase() + " I will try today: ")}">One response to try</button></div></article>
  ${dQuran(d)}
  <article class="card reading fcol" id="d-wisdom" style="gap:6px"><p class="kick">Wider wisdom</p>
    <p class="muted small">Scholars, Imam ʿAlī, Christian and Jewish voices and modern research, as witnesses beside the Qur’an.</p>${d.wisdom.map(p => `<p>${rich(p)}</p>`).join("")}</article>
  ${dNotes(d)}
  ${typeof heartFor === "function" ? heartFor("disease", d.id) : ""}
  ${typeof hadBlock === "function" ? hadBlock("disease", d.id) : ""}
  ${dBook(d)}
  ${dFurther(d)}
  <div class="row">${prev ? `<a class="btn sec" style="flex:1" href="#disease-${prev.id}">${svg("back", 16)} ${esc(prev.en)}</a>` : ""}${next ? `<a class="btn sec" style="flex:1" href="#disease-${next.id}">${esc(next.en)} ${svg("chev", 16)}</a>` : ""}</div>
  <p class="note" style="text-align:left">This describes a pattern of conduct and intention, for examining your own choices. Grief, anxiety, illness, an unwanted thought or a need for help cannot establish a spiritual fault. If you are being harmed, seek safety and support; the wrongdoing belongs to the person causing it. Hadith and Nahj al-Balāgha numbers in these lessons are still being checked against their editions.</p>
  </div></div>`;
}

/* ---------- on a virtue's page: the patterns this virtue answers ---------- */
function virtueDiseases(v) {
  if (!DIS) { disLoad(); return ""; }
  const ls = DIS.byVirtue[String(v.n)] || []; if (!ls.length) return "";
  const pick = role => ls.filter(([, roles]) => roles.includes(role)).map(([id]) => disById(id)).filter(Boolean).sort((a, b) => a.no - b.no);
  const opp = pick("opposite"), cf = pick("counterfeit"), has = new Set([...opp, ...cf].map(d => d.id));
  const rest = ls.map(([id]) => disById(id)).filter(d => d && !has.has(d.id)).sort((a, b) => a.no - b.no);
  const row = (head, ds) => ds.length ? `<div class="fcol" style="gap:6px"><p class="muted small">${head}</p><div class="chips">${ds.map(dChip).join("")}</div></div>` : "";
  /* what each lesson says this virtue does for it (the sheet's "The virtues that heal it") */
  const heals = DIS.list.map(d => [d, (d.heal || []).find(h => h.n === v.n)]).filter(x => x[1]);
  return `<section class="card fcol" id="v-diseases" style="gap:10px"><div><p class="kick">Diseases of the heart this virtue answers</p>
      <p class="muted small" style="margin-top:4px">Patterns to examine in yourself, with mercy. A virtue and a disease are linked by what they do, not by their numbers.</p></div>
    ${heals.length ? `<div class="fcol" id="v-heals" style="gap:0"><p class="kick" style="color:var(--ol800)">What ${esc(v.en.toLowerCase())} heals</p>${heals.map(([d, h]) => `<a class="pcard hrow" href="#disease-${d.id}"><span style="color:var(--ol600)">${svg("pulse", 18)}</span><span class="sp"><span class="pl">${esc(d.en)}</span><span class="small" style="display:block;color:var(--body);line-height:1.5">${rich(dCap(h.t))}</span></span>${svg("chev", 16)}</a>`).join("")}</div>` : ""}
    ${row("What stands against " + esc(v.en.toLowerCase()), opp)}${row("What can pass for it: its look, with another motive", cf)}${row("Patterns its practice helps heal", rest)}
    <a class="vref" href="#sound-heart" style="align-self:flex-start">${svg("heart", 13)} Both serve one hope: the sound heart</a></section>`;
}
/* ---------- in a study guide: the patterns its virtue answers, and the lessons that open a verse of this surah ---------- */
function studyDiseases(x) {
  if (!DIS) { disLoad(); return ""; }
  const v = dVirt(x.virtue), links = v ? (DIS.byVirtue[String(v.n)] || []) : [];
  const pick = role => links.filter(([, r]) => r.includes(role)).map(([id]) => disById(id)).filter(Boolean).sort((a, b) => a.no - b.no);
  const opp = pick("opposite"), cf = pick("counterfeit").filter(d => !opp.includes(d));
  const cited = Object.entries(DIS.verses).filter(([k]) => +k.split(":")[0] === x.surah).sort((a, b) => +a[0].split(":")[1] - +b[0].split(":")[1]);
  const seenRef = new Set(), rows = [];
  for (const [k, ids] of cited) for (const id of ids) { const d = disById(id); if (!d || seenRef.has(id)) continue; seenRef.add(id); rows.push(`<a class="pcard hrow" href="#disease-${d.id}"><span style="color:var(--ol600)">${svg("pulse", 18)}</span><span class="sp"><span class="pl">${esc(d.en)}</span><span class="muted small">Its lesson opens Qur’an ${esc(k)}</span></span>${svg("chev", 16)}</a>`); }
  if (!v && !rows.length) return "";
  const dRow = d => `<a class="pcard hrow" href="#disease-${d.id}"><span style="color:var(--ol600)">${svg("pulse", 18)}</span><span class="sp"><span class="pl">${esc(d.en)}</span><span class="muted small">${esc(d.says || d.care.meaning)}</span></span>${svg("chev", 16)}</a>`;
  const qs = v ? [v.question, opp[0] && opp[0].question].filter(Boolean) : [], nm = (x.name || "").split(" (")[0];
  return `<section class="card fcol" id="study-diseases" style="gap:8px"><p class="kick">For the heart · a virtue and its diseases to ponder</p>
    ${v ? `<a class="pcard hrow" href="#virtue-${v.n}" style="border-top:0;padding-top:0"><span style="color:var(--ol600)">${svg("leaf", 18)}</span><span class="sp"><span class="kick">The virtue this passage practices</span><span class="pl">${esc(v.en)} · ${esc(v.ar)}</span><span class="muted small">${esc(v.def)}</span></span>${svg("chev", 16)}</a>
    ${opp.length ? `<p class="kick" style="color:var(--ol800);margin-top:4px">What stands against it</p>${opp.slice(0, 3).map(dRow).join("")}` : ""}
    ${cf.length ? `<p class="kick" style="color:var(--ol800);margin-top:4px">What can pass for it</p>${cf.slice(0, 2).map(dRow).join("")}` : ""}
    ${qs.length ? `<div class="soft fcol" style="gap:8px"><p class="kick" style="color:var(--ol800)">Ponder as you read</p>${qs.map(q => `<div class="row" style="align-items:flex-start"><p class="sp">${esc(dPlain(q))}</p><button class="mini" data-act="writeprompt" data-p="${esc(`Reading ${nm}, on ${v.en.toLowerCase()}: ${dPlain(q)} `)}">Write</button></div>`).join("")}</div>` : ""}` : ""}
    ${rows.length ? `<p class="kick" style="color:var(--ol800);margin-top:4px">Lessons that open a verse of this surah</p>${rows.join("")}` : ""}
    <p class="small">Each response while reading forms the heart a little. <a class="vref" href="#sound-heart">The sound heart</a> is where the virtue leads.</p>
    <p class="muted small">A link for study. A surah does not diagnose anyone, and neither does this app.</p></section>`;
}
/* ---------- on a day of the reading guide: "Shaping the heart" (src/content/day_hearts.json), for every day ---------- */
function dayHeart(d) {
  if (!DIS) { disLoad(); return ""; }
  const h = (DIS.dayHearts || {})[d.day]; if (!h) return "";
  const chs = [12, 22, 24, 25].filter(n => CHAP[n] && CHAP[n].day === d.day);
  const chamber = chs.includes(25) ? DIS.chambers.map(c => { const ds = DIS.list.filter(x => x.chambers.some(([n, sc]) => n === c.n && sc === "primary")); return ds.length ? `<div class="fcol" style="gap:6px"><p class="small"><b style="color:var(--ink)">${esc(c.name)}</b> <span class="muted">· ${esc(/^[“"]/.test(c.claim) ? c.claim : "“" + c.claim.replace(/\.$/, "") + "”")}</span></p><div class="chips">${ds.map(dChip).join("")}</div></div>` : ""; }).join("") : "";
  const row = (href, icon, name, t) => `<a class="pcard hrow" href="${href}"><span style="color:var(--ol600)">${svg(icon, 18)}</span><span class="sp"><span class="pl">${esc(name)}</span><span class="muted small">${esc(t)}</span></span>${svg("chev", 16)}</a>`;
  return `<section class="card fcol" id="day-heart" style="gap:8px"><p class="kick">Shaping the heart · Day ${d.day}</p>
    <p style="color:var(--ink)">${rich(h.lead)}</p>
    <p class="kick" style="color:var(--ol800);margin-top:4px">Virtues to practice</p>
    ${h.virtues.map(([n, t]) => { const v = dVirt(n); return v ? row("#virtue-" + n, "leaf", v.en, t) : ""; }).join("")}
    <p class="kick" style="color:var(--ol800);margin-top:6px">Patterns to watch for in myself</p>
    ${h.diseases.map(([id, t]) => { const x = disById(id); return x ? row("#disease-" + id, "pulse", x.en, t) : ""; }).join("")}
    <div class="soft fcol" style="gap:8px;margin-top:4px"><p class="kick" style="color:var(--ol800)">Ponder</p>${h.ponder.map(q => `<div class="row" style="align-items:flex-start"><p class="sp">${esc(q)}</p><button class="mini" data-act="writeprompt" data-p="${esc(`Day ${d.day} of Entrusted: ${q} `)}">Write</button></div>`).join("")}</div>
    <p><b style="color:var(--ink)">Toward a sound heart.</b> ${rich(h.sound)}</p>
    <div class="row" style="flex-wrap:wrap;gap:8px"><a class="btn sec sp" href="#sound-heart" style="min-width:150px">${svg("heart", 16)} The Sound Heart</a>${chs.length ? `<a class="btn sec sp" href="#diseases" style="min-width:150px">${svg("pulse", 16)} Diseases of the Heart</a>` : ""}${chs.includes(12) ? `<a class="btn sec sp" href="#virtues" style="min-width:150px">${svg("leaf", 16)} Entrusted Virtues</a>` : ""}</div>
    ${chamber ? `<details class="dmore" id="day-chambers"><summary>The four chambers, and the patterns each pull can feed ${svg("chev", 14)}</summary><div class="fcol" style="gap:10px;margin-top:10px"><p class="muted small">A lens for reflection, not a diagnosis.</p>${chamber}</div></details>` : ""}
    <p class="muted small">A guide for reflecting on my own choices. It is never a label for anyone.</p></section>`;
}
/* ---------- on a verse in the reader: the lessons that open it ---------- */
function verseDiseases(s, a) {
  const ids = DIS && DIS.verses[s + ":" + a]; if (!ids) return "";
  return ids.map(disById).filter(Boolean).map(d => `<a class="chip" href="#disease-${d.id}">${svg("pulse", 13)} Lesson · ${esc(d.en)}</a>`).join("");
}
/* what the Companion may know: the forty names and meanings, and how to hold them */
function disCorpus() {
  if (!DIS) return "";
  const m = DIS.sound.more, terms = l => l.map(t => `${t.tr} (${t.en}): ${dPlain(t.x)} [${t.r.join(", ")}]`).join("\n");
  return "\n\nTHE SOUND HEART (qalb salīm, SH01) AND ITS OPPOSITE, THE DISEASED HEART. " + m.def.map(dPlain).join(" ") + " " + m.opposite.paras.map(dPlain).join(" ")
    + "\nThe Qur’an’s words for a sound heart:\n" + terms(m.sound_terms.terms) + "\nThe Qur’an’s words for a diseased heart:\n" + terms(m.opposite.terms)
    + "\nHow a heart becomes tainted: " + m.how.steps.map(x => x.t + ". " + dPlain(x.x)).join(" ") + "\nWhat a diseased heart is not: " + m.not.paras.map(dPlain).join(" ")
    + "\nHow a heart is healed: " + m.heal.steps.map(x => x.t + ". " + dPlain(x.x)).join(" ")
    + (DIS.sound.united ? "\nA SOUND HEART IS A UNITED HEART (the book's largest insight, Chapters 24 to 26). " + DIS.sound.united.paras.concat(DIS.sound.united.after, DIS.sound.united.whole).map(dPlain).join(" ")
      + " The four chambers and the center, each a lens for the person's own reflection and never a diagnosis: " + DIS.sound.united.chambers.map(c => `${c.id === "CENTER" ? "The center" : c.name} (“${c.id === "CENTER" ? "What am I living for?" : c.claim[0]}”; remembrance ${c.dhikr})`).join("; ")
      + ". The movement the whole app serves: " + DIS.sound.united.move.steps.map(x => x.t + ". " + dPlain(x.x)).join(" ") : "")
    + (DIS.sound.lessons ? "\nThe Sound Heart page also holds twelve lessons the person can open: " + DIS.sound.lessons.lessons.map(x => x.n + " " + x.title).join("; ") + "." : "")
    + "\nOffer [[page:sound-heart]] when someone asks about the heart."
    + "\n\nTHE FORTY DISEASES OF THE HEART (ID label (Arabic): meaning. Not this: boundary). A study guide for a person's own reflection, beside the forty virtues. RULES: never tell someone they have a disease of the heart, never classify their hidden heart, never offer a score. A feeling, fear, grief, an unwanted thought, a diagnosis or a disability is not a spiritual fault, and sincere questions deserve patient answers. A situation may suggest a virtue; it must never be assigned a disease. Offer one of these lessons, with its [[disease:D00]] tag, only when the person themselves names or recognizes the pattern, or asks about it. You may help them look: after naming a virtue, one question about what they chose or did in this moment, set beside what stands against that virtue or passes for it, is welcome; a statement that the pattern is theirs is not. When they recognize it, then give one proportionate faithful response, and include repair where harm was done. Do not prescribe fasting, food restriction, stopping a medicine, losing sleep or abrupt withdrawal; support qualified care for addiction, eating difficulties, persistent distress and religious scrupulosity. Safety and human help come first. The sound heart (qalb salīm, Qur'an 26:88-89) is where both lists lead: [[page:sound-heart]].\n"
    + DIS.list.map(d => `${d.id} ${d.en} (${d.ar}): ${d.care.meaning} Not this: ${d.care.not} Healed by virtues ${d.primary.join(", ")}; words to carry: ${d.pray.short}.`).join("\n");
}

function wireDiseases(r) {
  if (/^(virtues|diseases|sound-heart|disease-|virtue-|study-|day-)/.test(r) && !DIS) disLoad();
  if (/^(sound-heart|disease-|pl-s)/.test(r)) dFillVerses();
  const m = /^disease-(D\d\d)$/i.exec(r), d = m && disById(m[1]);
  if (d) { const seen = dSeen(), dl = S.profile.dlast;
    if (!dl || dl.id !== d.id || Date.now() - dl.at > 60e3) Store.saveProfile({ dlast: { id: d.id, at: Date.now() } });
    if (!seen[d.id]) Store.putProfile({ dseen: { ...seen, [d.id]: today() } }); }
}
/* open the data quietly once the app is up, so a verse in the reader can point to its lesson */
setTimeout(() => { try { disLoad(); } catch (e) {} }, 1500);

/* "On this page" on the Sound Heart: the address stays #sound-heart; the screen moves to the part asked for */
document.addEventListener("click", ev => {
  const b = ev.target.closest && ev.target.closest("[data-act='sh-jump']"); if (!b) return; ev.preventDefault();
  const el = document.getElementById(b.dataset.to); if (!el) return; if (el.tagName === "DETAILS") el.open = true;
  window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - 76);
});
