/* ================= Sharing: invite someone, or share a virtue, a truth or a surah's study ================= */
/* Links always point at the published app, even from Claude's preview. */
var APP_URL = window.APP_CONFIG ? location.origin : "https://entrustedliving.replit.app";
/* Every screen of the book, the virtues, the Qur'an and the prayers can be shared and can take feedback. A person's own screens (journal, folders, profile, search) cannot. */
var SHAREABLE = /^(streaks|coach|reminders|centers|book|truths|truths-listen|virtues|diseases|sound-heart|quran|quran-read|remember|glossary|appendix|appendix-(visuals|frameworks|sources))$|^(virtue|truth|study|day|surah)-\d+$|^disease-D\d\d$|^tasbih$|^learn-(J|H|talk|why|niyyah|words)$|^pray-(J|H)$|^p[lg]-[\w-]+$|^ap-[a-z-]+$|^lectures(-thinkers|-health|-other)?$|^lecture-L\d{3}$|^figure-[A-Z]\d+$|^hadith-[\w-]+$|^occasion-EV\d{4}$|^event-e[0-9a-f]+$|^group-g[0-9a-f]+$|^occasions$|^events$|^practices$|^center-EL-[\w-]+$|^practice-(CAL\d{3}|std-[a-z]+|mp[0-9a-f]+)$/;
var SHARE_WORD = { book: "Share this journey", truths: "Share the Seven Truths", "truths-listen": "Share this recording", virtues: "Share the virtues", diseases: "Share the diseases of the heart", "sound-heart": "Share the sound heart", disease: "Share this lesson", quran: "Share the Qur’an study guides", "quran-read": "Share the Qur’an", remember: "Share the prayers", tasbih: "Share the Tasbīḥ counter", glossary: "Share the appendix", appendix: "Share the appendix", ap: "Share this page",
  virtue: "Share this virtue", truth: "Share this truth", study: "Share this study", day: "Share this day", surah: "Share this surah", learn: "Share this guide", pray: "Share this guide", pl: "Share this prayer", pg: "Share this sitting", lectures: "Share the talks", "lectures-thinkers": "Share the talks", "lectures-health": "Share the talks", "lectures-other": "Share the talks", lecture: "Share this talk", streaks: "Share Entrusted with someone", coach: "Share Entrusted with someone", reminders: "Share Entrusted with someone", center: "Share this page", centers: "Share this page" };
var shareKey = r => (/^listen(-|$)/.test(r) ? "book" : r === "glossary" || /^appendix(-|$)/.test(r) ? "appendix" : r); /* the Listen page is the book's own page; the Appendix is one page with four parts */
function shareLink(hash) { return APP_URL + "/" + (hash ? "#" + hash : ""); }
function clip(s, n) { s = String(s || "").replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : s; }

/* What a shared page says. */
function shareFor(r) {
  if (r === "invite") return {
    title: "Entrusted Companion",
    text: typeof appWord === "function" ? appWord("share") : "Entrusted Companion: a God-centered AI life companion.", /* the words are APP_WORDS in views_trust.js, or an admin's own on /admin.html */
    url: shareLink(""), label: "Entrusted Companion",
  };
  /* Dec 25 2026 (late): "On the streaks, coach, reminders put the share and feedback footers like the other modules." They share the app, never the member's own numbers. */
  if (r === "streaks" || r === "coach" || r === "reminders") return { title: "Entrusted Companion", text: typeof appWord === "function" ? appWord("share") : "Entrusted Companion: a God-centered AI life companion.", url: shareLink(""), label: ({ streaks: "My streaks and prayer beads", coach: "Entrusted Coaching", reminders: "Reminders" })[r] };
  if (r === "centers") return { title: "Find a mosque or religious center", text: "Find a mosque or religious center near you, follow it, and see its events, groups and talks in Entrusted Companion.", url: shareLink(r), label: "Find a religious center" };
  if (r.startsWith("center-") && typeof centerById === "function") { const mc = typeof myCenter === "function" ? myCenter() : null, c = centerById(r.slice(7)) || (mc && mc.id === r.slice(7) ? mc : null); if (!c) return null;
    return { title: c.name, text: `${c.name}${c.city ? ", " + c.city : ""}: its events, groups, live stream and talks, in one place in Entrusted Companion.`, url: shareLink(r), label: `Center: ${c.name}` }; }
  if (r.startsWith("practice-")) { const p = typeof prxGet === "function" ? prxGet(r.slice(9)) : null; if (!p || p.mine) return null;
    return { title: p.name, text: `${p.name}. ${clip(p.desc || p.what || "", 200)}\n\nA practice to return to God, from Entrusted Companion.`, url: shareLink(r), label: `Practice: ${p.name}` }; }
  if (r.startsWith("event-")) { const e = typeof evById === "function" ? evById(r.slice(6)) : null; if (!e || e.state !== "published") return null;
    return { title: e.name, text: `${e.name}\n${evWhen(e, true)}${evPlace(e) ? "\n" + evPlace(e) : ""}\n\nFrom the community’s events in Entrusted Companion.`, url: shareLink(r), label: `Event: ${e.name}` }; }
  if (r.startsWith("occasion-")) { const o = typeof occGet === "function" ? occGet(r.slice(9)) : null; if (!o) return null; const x = typeof occNext === "function" && calCovered(isoDay()) ? occNext(o.id) : null;
    return { title: o.t, text: `${o.t}${x ? " · " + occWhen(x) : ""} (${o.hij}). ${clip(o.why || o.what, 200)}\n\nFrom the special occasions and holidays in Entrusted Companion.`, url: shareLink(r), label: `Occasion: ${o.t}` }; }
  if (r.startsWith("group-")) { const g = typeof EVS !== "undefined" && EVS.grp[r.slice(6)] && EVS.grp[r.slice(6)].g; if (!g) return null;
    return { title: g.name, text: `${g.name} at ${g.center_name || "the center"}${g.when ? " · " + g.when : ""}.\n\nFrom Entrusted Companion.`, url: shareLink(r), label: `Group: ${g.name}` }; }
  if (r.startsWith("figure-")) { const f = typeof figGet === "function" ? figGet(r.slice(7)) : null; if (!f) return null;
    return { title: f.name, text: `${f.name}${f.study && f.study.title ? ": " + f.study.title : ""}. A short study of a life of faith, with a question to carry, from Entrusted Companion.`, url: shareLink(r), label: f.name }; }
  if (r.startsWith("hadith-")) { const h = typeof hadGet === "function" ? hadGet(r.slice(7)) : null; if (!h) return null;
    return { title: h.t, text: `${h.t}: a report cited from ${h.loc}, set beside a related source from the other tradition. A study aid from Entrusted Companion.`, url: shareLink(r), label: `Hadith compared: ${h.t}` }; }
  if (r.startsWith("virtue-")) {
    const v = VIRT.find(x => x.n === +r.slice(7)); if (!v) return null;
    return { title: `${v.en} · ${v.ar}`, text: `${v.en} (${v.ar}): ${clip(v.def, 220)}\n\nOne of the Forty Entrusted Virtues, from Entrusted Companion.`, url: shareLink(r), label: `Virtue: ${v.en}` };
  }
  if (r.startsWith("disease-")) {
    const d = typeof disById === "function" ? disById(r.slice(8)) : null; if (!d) return null;
    return { title: `${d.en} · ${d.ar}`, text: `${d.en} (${d.ar}): ${clip(d.care.meaning, 220)}\n\nA lesson from the Forty Diseases of the Heart: a mirror for my own choices, not a verdict on anyone. From the Entrusted Companion App.`, url: shareLink(r), label: `Lesson: ${d.en}` };
  }
  if (r === "sound-heart") return { title: "The Sound Heart · Qalb salīm", text: "The Sound Heart: forty virtues to form the heart, forty diseases of the heart to heal, one heart being formed before God (Qur’an 26:88–89).\n\nFrom the Entrusted Companion App.", url: shareLink(r), label: "The Sound Heart" };
  if (r === "diseases") return { title: "The Forty Diseases of the Heart", text: "The Forty Diseases of the Heart: forty lessons in five collections, each the mirror of a collection of virtues. An honest look at what draws me away from God, and a way to return.\n\nFrom the Entrusted Companion App.", url: shareLink(r), label: "The Forty Diseases of the Heart" };
  if (r.startsWith("truth-")) {
    const n = +r.slice(6), t = TRUTHS.find(x => +x.number === n); if (!t) return null;
    return { title: `Truth ${n}: ${t.title}`, text: `${t.title}. ${t.subtitle}\n\nTruth ${n} of the Seven Truths of Entrusted Living, from the Entrusted Companion App.`, url: shareLink(r), label: `Truth ${n}: ${t.title}` };
  }
  const from = "\n\nFrom the Entrusted Companion App.";
  if (r === "book") return { title: "Entrusted · 10-Day Reading and Listening Journey", text: "Read or listen to Entrusted: A Journey and Guide to Faithful Living over 10 days. Each session ends with a verse to hold, a few honest questions, and one small practice." + from, url: shareLink(r), label: "The book’s main page" };
  if (r === "truths-listen") return { title: "The Seven Truths and Declaration", text: "The Seven Truths and the Entrusted Living Declaration, read by the author of Entrusted." + from, url: shareLink(r), label: "This recording" };
  if (r === "truths") return { title: "The Seven Truths of Entrusted Living", text: "The Seven Truths of Entrusted Living:\n" + TRUTHS.map(t => `${t.number}. ${t.title}.`).join("\n") + from, url: shareLink(r), label: "The Seven Truths" };
  if (r === "virtues") return { title: "The Forty Entrusted Virtues", text: "The Forty Entrusted Virtues: forty lessons for forming character before God. Take one a day for forty days, or open any of them whenever life calls for it." + from, url: shareLink(r), label: "The Forty Entrusted Virtues" };
  if (r === "quran") return { title: "Qur’an Study and Reflection", text: "A study guide for every surah of the Qur’an: listen, read along, and bring it into your life. What it teaches, the virtue it forms, and the truth it holds." + from, url: shareLink(r), label: "Qur’an study guides" };
  if (r === "quran-read") return { title: "Read the Qur’an", text: "Read and listen to the Qur’an, surah by surah, in Arabic and English." + from, url: shareLink(r), label: "The Qur’an reader" };
  if (r === "remember") return { title: "Prayers, Remembrance, and Meditations", text: "Prayers and passages to listen to, words of remembrance with a counter, guided sittings, and a step-by-step guide to the five daily prayers." + from, url: shareLink(r), label: "The Prayers page" };
  if (r === "tasbih") return { title: "Tasbīḥ of Fāṭimah · a counter for the words of remembrance", text: "Tasbīḥ of Fāṭimah: Subḥān Allāh, al-ḥamdu lillāh and Allāhu akbar, one hundred in all, with a counter and the story as the book Entrusted tells it." + from, url: shareLink(r), label: "The Tasbīḥ counter" };
  if (r === "glossary" || r === "appendix") return { title: "Entrusted · Appendix", text: "The appendix of the book Entrusted: its glossary of terms and Arabic words, its visuals and charts, its frameworks, and its sources." + from, url: shareLink("appendix"), label: "The appendix" };
  if (r.startsWith("ap-")) {
    const p = typeof apGet === "function" && apGet(r.slice(3)); if (!p) return null;
    return { title: `${p.title} · Entrusted`, text: `${p.title}. ${p.sum}\n\nFrom the appendix of the book Entrusted: A Journey and Guide to Faithful Living, in the Entrusted Companion App.`, url: shareLink(r), label: `${AP_ONE[p.sec]}: ${p.title}` };
  }
  if (r.startsWith("surah-")) {
    const n = +r.slice(6), sn = typeof sName === "function" && sName(n); if (!(n >= 1 && n <= 114)) return null;
    const name = sn ? `Surah ${sn[2]}${sn[3] ? " (" + sn[3] + ")" : ""}` : `Surah ${n}`;
    return { title: `${name} · The Qur’an`, text: `${name}: read it and listen to it, in Arabic and English.` + from, url: shareLink(r), label: name };
  }
  if (r.startsWith("pl-")) {
    const it = typeof listenItem === "function" && listenItem(r.slice(3)); if (!it) return null;
    return { title: it.title, text: `${it.title}.${it.why ? " " + it.why : ""}\n\nListen and read along in the Entrusted Companion App.`, url: shareLink(r), label: `Prayer: ${it.title}` };
  }
  if (r.startsWith("pg-")) {
    const g = typeof GUIDED !== "undefined" && GUIDED.find(y => y.id === r.slice(3)); if (!g) return null;
    return { title: `${g.name} · Guided Remembrance and Meditations`, text: `${g.name}. ${g.about}\n\nA guided sitting with Sheikh Javad, in the Entrusted Companion App.`, url: shareLink(r), label: `Guided sitting: ${g.name}` };
  }
  if (r.startsWith("pray-")) {
    const P = typeof PATHS !== "undefined" && PATHS[r.slice(5)]; if (!P) return null;
    return { title: `Pray along · ${P.name}`, text: `Pray along · ${P.name}. A rehearsal of the dawn prayer, one movement at a time, with the words in Arabic, transliteration and English.\n\nFrom “Learn the 5 daily prayers” in the Entrusted Companion App.`, url: shareLink(r), label: `Pray along: ${P.name}` };
  }
  if (r.startsWith("day-")) {
    const d = DAYS.find(x => String(x.day) === r.slice(4)); if (!d) return null;
    return { title: `Day ${d.day}: ${d.title} · Entrusted`, text: `Day ${d.day}: ${d.title}.\n\nFrom the 10-day reading and listening journey through the book Entrusted: A Journey and Guide to Faithful Living, in the Entrusted Companion App.`, url: shareLink(r), label: `Day ${d.day} · ${d.title}` };
  }
  if (r.startsWith("learn-")) {
    const k = r.slice(6), row = typeof LEARN !== "undefined" && LEARN.find(x => x[0] === r);
    const [t, why] = row ? [row[1], row[2]] : k === "niyyah" ? ["Setting your intention", "Niyyah means intention: know in your heart which prayer you are offering, and for Whom."]
      : typeof PATHS !== "undefined" && PATHS[k] ? [`How to pray · ${PATHS[k].name}`, "Washing, intention, every movement and word of the daily prayer, step by step, with pictures and the words in Arabic, transliteration and English."] : [null];
    if (!t) return null;
    return { title: `${t} · Learn the 5 daily prayers`, text: `${t}. ${why}\n\nFrom “Learn the 5 daily prayers” in the Entrusted Companion App.`, url: shareLink(r), label: `Prayer guide: ${t}` };
  }
  if (/^lectures(-thinkers|-health|-other)?$/.test(r)) return { title: "Talks · Entrusted Companion", text: "Talks on faith and the heart, great thinkers on the inner life, and the care of the body, each set beside the Qur’an, a virtue and one practice. Write and ask as you listen or read.\n\nFrom the Entrusted Companion App.", url: shareLink(r), label: "Talks" };
  if (r.startsWith("lecture-")) {
    const l = typeof lecById === "function" ? lecById(r.slice(8)) : null; if (!l) return null;
    /* a member's own talk (Dec 23 2026, 2 pm: "share the actual entrusted app link rather than the direct youtube or whatever link. I want
       people to come back to our site"). The link opens the app on a page that holds this talk's own address and name, where the person
       who receives it can play or open it and add it to their own talks. Nothing is stored for it: the address travels in the link.
       A file or a picture is theirs alone and is not shared. */
    if (l.mine && l.ask !== "approved") { const c = typeof lecShareCode === "function" ? lecShareCode(l) : ""; if (!c) return null; const about = l.why || l.sum || "";
      return { title: l.title, text: `${l.title}${about ? ". " + clip(about, 200) : ""}\n\nOpen it in the Entrusted Companion App to listen or read, and to ask and reflect on it.`, url: shareLink("lecture-from-" + c), label: `Your talk: ${l.title}`, ask: !l.ask && window.APP_PLATFORM && APP_PLATFORM.api ? l.id : "" }; }
    return { title: `${l.title} · Talk`, text: `${l.title}${l.by.length ? ", " + l.by.join(", ") : ""}. ${clip(l.when || l.sum, 220)}\n\nA talk in the Entrusted Companion App, set beside the Qur’an, a virtue and one practice.`, url: shareLink(r), label: `Talk: ${l.title}` };
  }
  if (r.startsWith("study-")) {
    const x = typeof studyBySurah === "function" && studyBySurah(+r.slice(6)); if (!x) return null;
    return { title: `${x.name.split(" (")[0]} · Qur’an Study`, text: `Surah ${x.name}: ${clip(x.summary, 220)}\n\nA Qur’an study guide from Entrusted Companion, where you can read and listen to the whole surah.`, url: shareLink(r), label: `Surah ${x.name}` };
  }
  return null;
}

/* The phone's own share sheet when there is one; otherwise our sheet with text, email and copy. */
/* Dec 23 2026: "integrate the shared link on their social media… Facebook, Instagram, TikTok, X, LinkedIn." Our own sheet opens
   first, with the sites that take a link from a web page; the phone's own share sheet is one tap away (it is where Instagram,
   TikTok and every other app on the phone live). Instagram and TikTok take no link from a web page, so those two copy it. */
async function doShare(r) { const s = shareFor(r); if (!s) return; openShareSheet(s); }
var SHARE_SITES = [["WhatsApp", (t, u) => "https://wa.me/?text=" + encodeURIComponent(t + "\n" + u)], ["Facebook", (t, u) => "https://www.facebook.com/sharer/sharer.php?u=" + encodeURIComponent(u)], ["X", (t, u) => "https://twitter.com/intent/tweet?text=" + encodeURIComponent(clip(t, 200)) + "&url=" + encodeURIComponent(u)], ["LinkedIn", (t, u) => "https://www.linkedin.com/sharing/share-offsite/?url=" + encodeURIComponent(u)], ["Telegram", (t, u) => "https://t.me/share/url?url=" + encodeURIComponent(u) + "&text=" + encodeURIComponent(clip(t, 300))]];
function openShareSheet(s) {
  closeShareSheet();
  const body = `${s.text}\n${s.url}`;
  const d = document.createElement("div"); d.className = "sheet"; d.id = "share-sheet";
  d.innerHTML = `<div role="dialog" aria-modal="true" aria-label="Share">
    <div class="row" style="align-items:center"><h2 class="serif sp" style="font-size:24px;font-weight:500">Share</h2><button class="ib sm" data-act="share-close" aria-label="Close">${svg("x", 18)}</button></div>
    <p class="muted small">${esc(s.label)}</p>
    <p class="soft small" style="white-space:pre-line;overflow-wrap:anywhere">${esc(body)}</p>
    <p class="kick" id="share-to">Share to</p>
    <div class="chips" id="share-sites" aria-labelledby="share-to">${SHARE_SITES.map(([n, f]) => `<a class="chip" href="${esc(f(s.text.split("\n")[0], s.url))}" target="_blank" rel="noopener" data-site="${n}">${n}</a>`).join("")}<button class="chip" data-act="share-paste" data-app="Instagram" data-body="${esc(body)}">Instagram</button><button class="chip" data-act="share-paste" data-app="TikTok" data-body="${esc(body)}">TikTok</button>${navigator.share ? `<button class="chip out" id="share-native" data-act="share-native">${svg("share", 13)} More apps…</button>` : ""}</div>
    <p class="muted small">Instagram and TikTok take no link from a web page: tapping one copies the message, ready to paste there.${navigator.share ? " “More apps” opens this device’s own share sheet." : ""}</p>
    <a class="btn" href="sms:?&body=${encodeURIComponent(body)}">${svg("chat", 16)} Text message</a>
    <a class="btn sec" href="mailto:?subject=${encodeURIComponent(s.title)}&body=${encodeURIComponent(body)}">Email</a>
    <button class="btn sec" data-act="share-copy" data-body="${esc(body)}">Copy message and link</button>
    ${s.ask ? `<div class="soft fcol" id="share-ask" style="gap:6px"><p class="small">If it helped you, it may help someone else. Publish it for everyone in Talks: the Entrusted team reviews it first, and it is published without your name.</p><button class="btn sec" data-act="lec-ask" data-id="${esc(s.ask)}">${svg("people", 16)} Ask to publish it for everyone</button></div>` : ""}
    <p id="share-msg" class="note" role="status"></p></div>`;
  d.addEventListener("click", async ev => { if (ev.target === d) return closeShareSheet(); const b = ev.target.closest && ev.target.closest("[data-act]"); if (!b) return;
    if (b.dataset.act === "share-native") { try { await navigator.share({ title: s.title, text: s.text, url: s.url }); closeShareSheet(); } catch (e) { const m = $("#share-msg"); if (m && !(e && e.name === "AbortError")) m.textContent = "This device’s share sheet isn’t available here. Use one of the others, or copy the message."; } }
    else if (b.dataset.act === "share-paste") { const ok = await copyText(b.dataset.body), m = $("#share-msg"); if (m) m.textContent = ok ? `Copied. Open ${b.dataset.app} and paste it into a story, a post or a message.` : "Couldn’t copy here. Use Copy message and link."; } });
  document.body.append(d);
}
function closeShareSheet() { const d = $("#share-sheet"); if (d) d.remove(); }
async function copyText(t) {
  try { await navigator.clipboard.writeText(t); return true; } catch (e) {}
  try { const ta = document.createElement("textarea"); ta.value = t; ta.style.position = "fixed"; ta.style.opacity = "0"; document.body.append(ta); ta.select(); const ok = document.execCommand("copy"); ta.remove(); return ok; } catch (e) { return false; }
}

/* Buttons the views use. */
function shareButton(r, label) { if (r === "invite" && typeof appWordsLoad === "function") appWordsLoad(); /* so the invitation is the admins' wording by the time it is tapped */ return `<button class="btn sec" data-act="share" data-r="${esc(r)}">${svg("share", 16)} ${esc(label)}</button>`; }
/* The foot of every shareable screen: the feedback form, and the link to share that screen right under it. */
function pageFoot(r0) {
  const r = shareKey(r0); if (!SHAREABLE.test(r)) return ""; const s = shareFor(r); if (!s) return "";
  const beta = r === "book" ? `<div class="soft row" style="align-items:flex-start;gap:12px">${svg("info", 18)}<p class="sp" style="font-size:14px;line-height:1.5">The <i>Entrusted</i> book and companion app is still in beta and draft mode. Thank you for joining us early. Please provide your feedback and ideas to help shape the book and app to benefit others.</p></div>` : "";
  return `${beta}${typeof pageFbRow === "function" ? pageFbRow(r, s.label) : ""}<div class="row">${shareButton(r, SHARE_WORD[r] || SHARE_WORD[r.split("-")[0]] || "Share this page")}</div>`;
}
function inviteCard() {
  return `<section class="card fcol"><h2>Share Entrusted</h2>
    <p class="muted">Know someone who would find peace in this? Send them the app by text, email or any app on your phone.</p>
    ${shareButton("invite", "Invite someone")}</section>`;
}

document.addEventListener("click", async ev => {
  const b = ev.target.closest("[data-act]"); if (!b) return; const a = b.dataset.act;
  if (a === "share") { ev.preventDefault(); await doShare(b.dataset.r || route()); }
  else if (a === "share-close") closeShareSheet();
  else if (a === "share-copy") { const ok = await copyText(b.dataset.body || ""); const m = $("#share-msg"); if (m) m.textContent = ok ? "Copied. Paste it into any message." : "Couldn’t copy here. Press and hold the text above to copy it."; }
});

/* A link shared into the app should still open its page after sign-in and the first-time welcome. A talk a member shared
   (its address is in the link) or one the admins made public (its id begins with "u") returns the same way. */
var SHARE_BACK = h => SHAREABLE.test(h) || /^lecture-(from-[A-Za-z0-9_-]{8,1600}|u[a-z0-9]{6,40})$/.test(h) || /^practice-(from-[A-Za-z0-9_-]{8,9000}|jp-[A-Z0-9]{2,12})$/.test(h); /* Jan 1 2027: a practice a member shared, or one of the library's */
(function keepSharedPage() {
  const KEY = "entrusted-return", h = (location.hash || "").slice(1);
  try {
    if (SHARE_BACK(h)) localStorage.setItem(KEY, JSON.stringify({ h, at: Date.now() }));
    else if (!h) {
      const saved = JSON.parse(localStorage.getItem(KEY) || "null");
      if (saved && Date.now() - saved.at < 30 * 60 * 1000 && SHARE_BACK(saved.h)) location.hash = "#" + saved.h;
      localStorage.removeItem(KEY);
    }
  } catch (e) {}
})();
function clearSharedReturn() { try { localStorage.removeItem("entrusted-return"); } catch (e) {} }
