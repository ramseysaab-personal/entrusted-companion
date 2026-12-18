/* ================= Sharing: invite someone, or share a virtue, a truth or a surah's study ================= */
/* Links always point at the published app, even from Claude's preview. */
var APP_URL = window.APP_CONFIG ? location.origin : "https://entrustedliving.replit.app";
var SHAREABLE = /^(virtue|truth|study|day)-\d+$|^learn-(J|H|talk|why|niyyah|words)$/;
var FB_PAGES = /^(virtue|truth|study)-\d+$|^learn-(J|H|talk|why|niyyah|words)$/; /* a day carries its feedback inside the page */
function shareLink(hash) { return APP_URL + "/" + (hash ? "#" + hash : ""); }
function clip(s, n) { s = String(s || "").replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n - 1).replace(/\s+\S*$/, "") + "…" : s; }

/* What a shared page says. */
function shareFor(r) {
  if (r === "invite") return {
    title: "Entrusted Companion",
    text: "Check out the Entrusted Companion App. It’s a Qur’an-centered AI companion for spiritual reflection and faithful living. It allows you to bring your life to the Qur’an so you can become closer to God. You can ask it anything about what’s going on in your life, how you’re feeling, and your faith. It responds based on the Qur’an, psychology, and great thinkers. It guides your actions to grow closer to God, purify your heart, and strive from inner peace.\n\nChat. Study. Reflect. Journal. Pray. Return.",
    url: shareLink(""), label: "Entrusted Companion",
  };
  if (r.startsWith("virtue-")) {
    const v = VIRT.find(x => x.n === +r.slice(7)); if (!v) return null;
    return { title: `${v.en} · ${v.ar}`, text: `${v.en} (${v.ar}): ${clip(v.def, 220)}\n\nOne of the Forty Entrusted Virtues, from Entrusted Companion.`, url: shareLink(r), label: `Virtue: ${v.en}` };
  }
  if (r.startsWith("truth-")) {
    const n = +r.slice(6), t = TRUTHS.find(x => +x.number === n); if (!t) return null;
    return { title: `Truth ${n}: ${t.title}`, text: `${t.title}. ${t.subtitle}\n\nTruth ${n} of the Seven Truths of Entrusted Living, from the Entrusted Companion App.`, url: shareLink(r), label: `Truth ${n}: ${t.title}` };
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
  if (r.startsWith("study-")) {
    const x = typeof studyBySurah === "function" && studyBySurah(+r.slice(6)); if (!x) return null;
    return { title: `${x.name.split(" (")[0]} · Qur’an Study`, text: `Surah ${x.name}: ${clip(x.summary, 220)}\n\nA Qur’an study guide from Entrusted Companion, where you can read and listen to the whole surah.`, url: shareLink(r), label: `Surah ${x.name}` };
  }
  return null;
}

/* The phone's own share sheet when there is one; otherwise our sheet with text, email and copy. */
async function doShare(r) {
  const s = shareFor(r); if (!s) return;
  if (navigator.share) {
    try { await navigator.share({ title: s.title, text: s.text, url: s.url }); return; }
    catch (e) { if (e && e.name === "AbortError") return; } /* cancelled, or blocked here: fall through to our sheet */
  }
  openShareSheet(s);
}
function openShareSheet(s) {
  closeShareSheet();
  const body = `${s.text}\n${s.url}`;
  const d = document.createElement("div"); d.className = "sheet"; d.id = "share-sheet";
  d.innerHTML = `<div role="dialog" aria-modal="true" aria-label="Share">
    <div class="row" style="align-items:center"><h2 class="serif sp" style="font-size:24px;font-weight:500">Share</h2><button class="ib sm" data-act="share-close" aria-label="Close">${svg("x", 18)}</button></div>
    <p class="muted small">${esc(s.label)}</p>
    <p class="soft small" style="white-space:pre-line">${esc(body)}</p>
    <a class="btn" href="sms:?&body=${encodeURIComponent(body)}">${svg("chat", 16)} Text message</a>
    <a class="btn sec" href="mailto:?subject=${encodeURIComponent(s.title)}&body=${encodeURIComponent(body)}">Email</a>
    <button class="btn sec" data-act="share-copy" data-body="${esc(body)}">Copy message and link</button>
    <p id="share-msg" class="note" role="status"></p></div>`;
  d.addEventListener("click", ev => { if (ev.target === d) closeShareSheet(); });
  document.body.append(d);
}
function closeShareSheet() { const d = $("#share-sheet"); if (d) d.remove(); }
async function copyText(t) {
  try { await navigator.clipboard.writeText(t); return true; } catch (e) {}
  try { const ta = document.createElement("textarea"); ta.value = t; ta.style.position = "fixed"; ta.style.opacity = "0"; document.body.append(ta); ta.select(); const ok = document.execCommand("copy"); ta.remove(); return ok; } catch (e) { return false; }
}

/* Buttons the views use. */
function shareButton(r, label) { return `<button class="btn sec" data-act="share" data-r="${esc(r)}">${svg("share", 16)} ${esc(label)}</button>`; }
/* The foot of a guide page: the feedback form, then the link to share it. */
function pageFoot(r) {
  const s = SHAREABLE.test(r) || FB_PAGES.test(r) ? shareFor(r) : null; if (!s) return "";
  const word = r.startsWith("virtue-") ? "virtue" : r.startsWith("truth-") ? "truth" : r.startsWith("study-") ? "study" : r.startsWith("day-") ? "day" : "guide";
  return `${FB_PAGES.test(r) && typeof pageFbRow === "function" ? pageFbRow(r, s.label) : ""}${SHAREABLE.test(r) ? `<div class="row" style="margin-top:6px">${shareButton(r, "Share this " + word)}</div>` : ""}`;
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

/* A link shared into the app should still open its page after sign-in and the first-time welcome. */
(function keepSharedPage() {
  const KEY = "entrusted-return", h = (location.hash || "").slice(1);
  try {
    if (SHAREABLE.test(h)) localStorage.setItem(KEY, JSON.stringify({ h, at: Date.now() }));
    else if (!h) {
      const saved = JSON.parse(localStorage.getItem(KEY) || "null");
      if (saved && Date.now() - saved.at < 30 * 60 * 1000 && SHAREABLE.test(saved.h)) location.hash = "#" + saved.h;
      localStorage.removeItem(KEY);
    }
  } catch (e) {}
})();
function clearSharedReturn() { try { localStorage.removeItem("entrusted-return"); } catch (e) {} }
