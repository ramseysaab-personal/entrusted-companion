/* ================= Welcome letter, privacy, limits, terms, and Ramsey's letter ================= */
var ACK_V = 1; /* raise when the limits text changes in a way people should acknowledge again */

function privacyText() {
  return window.APP_PLATFORM
    ? "Your journal belongs to your account. It is never sold or published, and nothing you write leaves it unless you choose to share it. During this early test, a small Entrusted team can view saved conversations to keep the app safe and improve it."
    : "Your journal is saved privately to your account. Nothing you write is shared unless you choose to share it.";
}
var LIMITS_HTML = `<p>Entrusted Companion is a tool for reflection and study. It is not an Islamic scholar, a therapist or a doctor, and it does not replace them.</p>
  <p>The Qur’an is the guidance. The Companion’s interpretations can be mistaken, so weigh them alongside qualified Islamic scholarship and, when you need it, professional help.</p>`;
function crisisLine() { return `If you are in crisis or thinking of harming yourself, please don’t wait: ${esc(CARE.crisis_resources.US)} in the US, or ${esc(CARE.crisis_resources.default.toLowerCase())}.`; }

/* The words that introduce the app (Ramsey, Dec 24 2026, 4 pm: "update the onboarding of new users with the new intro, as well as the main share
   link… based on the new premise… a God Centered AI Life Companion app. Where can I find and edit the language"). These are the defaults, drawn
   from his own description of the app. An admin can write over any of them on /admin.html ("The welcome and the invitation"); the app reads
   those from /api/app/words. The letter further down (LETTER) is his own and is not touched by this. */
var APP_WORDS = {
  title: "Organize your life around God.",
  kicker: "A God-centered AI life companion",
  body: "Entrusted is an AI companion you can talk to and learn from about anything in your life. Like a righteous friend, it listens, answers your questions and guides you toward a faithful response. It is rooted in the Qur’an, with psychology and the great thinkers beside it, to help you grow closer to God.",
  contact: "", /* an email for corrections and rights requests; set on /admin.html, shown on Sources, affiliations and rights */
  share: "Check out the Entrusted Companion app. It’s a God-centered AI life companion that helps you organize your life around God. Like a righteous friend, it listens, answers your questions about anything in your life, and guides you toward a faithful response. It is rooted in the Qur’an, with psychology and the great thinkers beside it. In one place you can talk and journal, study the Qur’an, pray, learn from talks by scholars and thinkers, and plan your day.\n\nCenter your heart on God. Shape your character. Strive from inner peace.",
};
var APP_WORDS_SET = {}; let appWordsAt = 0;
var appWord = k => String(APP_WORDS_SET[k] || APP_WORDS[k] || "");
function appWordsLoad() { const P = window.APP_PLATFORM; if (!P || !P.api || Date.now() - appWordsAt < 10 * 60 * 1000) return; appWordsAt = Date.now();
  P.api("GET", "/api/app/words").then(d => { if (d && d.words) { APP_WORDS_SET = d.words; if ($("#onb") && typeof renderWelcome === "function" && !S.ws) renderWelcome(); } }).catch(() => {}); }
/* Step 0 of the welcome: a short letter, then the safe space, then the limits to acknowledge. */
function welcomeLetter() {
  appWordsLoad();
  return `<div class="w0">
  <div class="w0top"><img src="${LOGO}" alt="" style="width:52px;height:52px">
    <p class="kick" id="w0-kick" style="color:var(--ol800);font-size:11px;margin:0">${esc(appWord("kicker"))}</p>
    <h2 class="serif" id="w0-title" style="font-size:27px;font-weight:500;line-height:1.15">${esc(appWord("title"))}</h2></div>
  <p id="w0-body">${esc(appWord("body"))}</p>
  <p class="soft small" style="padding:10px 12px"><b style="color:var(--ink)">A safe space.</b> Be honest with God and with yourself; there’s nothing to perform here. ${esc(shortPrivacy())}</p>
  <p class="serif" style="text-align:center;font-size:17px;line-height:1.35;color:var(--ink)">Center your heart on God. Shape your character. Strive from inner peace.</p>
  <p class="kick w0tag" style="text-align:center;color:var(--ol800);font-size:11px">Chat · Study · Reflect · Journal · Pray · Return</p>
  </div>
  <div class="w0foot">
    <label style="display:flex;gap:10px;align-items:flex-start;cursor:pointer;font-size:14px;line-height:1.4"><input type="checkbox" id="w-ack" style="width:22px;height:22px;margin-top:0;flex:0 0 auto;accent-color:var(--ol600)"><span>I understand this is for reflection and study, not an Islamic scholar, therapist or doctor, and it can be mistaken. <a href="#" data-act="w-terms" style="color:var(--ol800);font-weight:600">Terms and care</a></span></label>
    <p class="muted" style="font-size:12px;line-height:1.4">${crisisLine()}</p>
    <button class="btn" data-act="w-next">Let’s begin</button>
    <button class="btn ghost" data-act="w-skip" style="min-height:36px;font-size:14px">Skip the questions for now</button>
  </div>`;
}
function shortPrivacy() {
  return window.APP_PLATFORM ? "Your journal is never sold or published; during this early test, a small Entrusted team can view conversations to keep the app safe." : "Your journal is private to your account.";
}
function ackOK() { const c = $("#w-ack"); if (c && !c.checked) { toast("Please check “I understand” to continue."); c.focus(); return false; } if (c) Store.putProfile({ ack: { v: ACK_V, at: Date.now() } }).catch(() => {}); return true; }

/* For members who joined before the limits were added: show them once. */
function ackNeeded() { const a = S.profile.ack; return !welcomeNeeded() && !(a && a.v >= ACK_V); }
function ackSheet() {
  if (!S.loaded || !ackNeeded() || $("#ack-sheet") || $("#onb")) return;
  const d = document.createElement("div"); d.className = "sheet"; d.id = "ack-sheet";
  d.innerHTML = `<div role="dialog" aria-modal="true" aria-label="Please know"><p class="kick">Before you continue</p><h2 class="serif" style="font-size:24px;font-weight:500">Please know</h2>
    ${LIMITS_HTML}<p class="small">${crisisLine()}</p><p class="small muted">${esc(privacyText())}</p>
    <a class="btn ghost" href="#terms" data-act="ack-terms" style="width:auto;align-self:flex-start">Read the terms, privacy and care notes</a>
    <button class="btn" data-act="ack-ok">I understand</button></div>`;
  document.body.append(d);
}

function termsBody() {
  return `<p><b style="color:var(--ink)">What this is.</b> Entrusted Companion is a companion for reflection and study, built on the Qur’an and the book <i>Entrusted: A Journey and Guide to Faithful Living</i>. It does not give religious rulings (fatwas), or medical, psychological, legal or financial advice.</p>
  <p><b style="color:var(--ink)">The Qur’an is the guidance.</b> The Companion’s replies are written by AI. They can be wrong, incomplete, or apply a verse in a way scholars would not. Weigh them alongside qualified Islamic scholarship. For your health, your mind and your safety, see qualified professionals. Faith and professional care are not enemies.</p>
  <p><b style="color:var(--ink)">In a crisis.</b> ${crisisLine()} The Companion cannot call for help or know where you are.</p>
  <p><b style="color:var(--ink)">Privacy.</b> The app saves what you give it: your name and sign-in email, your profile answers, your journal entries and conversations, your intentions, and your location if you add it. It also keeps simple totals of which study pages you open and how long you listen. It uses these only to run and improve the app. To write a reply, or to search by meaning, the app sends the text it needs to an AI service (Anthropic’s Claude). A search sends only the words you typed, never your journal. Pictures you add to an entry are kept privately with that entry: they are not sent to the AI service, do not appear in the team’s review screen, and are not included when you share a conversation by link. Nothing is sold. ${window.APP_PLATFORM ? "During this early test, a small Entrusted team can view saved conversations and feedback to keep the app safe and improve it. " : ""}If you share a conversation by link, anyone with that link can read it until you stop sharing it. You can export or delete everything from your Profile.</p>
  <p><b style="color:var(--ink)">Age.</b> Entrusted Companion is not intended for children under 13. Teenagers should use it with a parent’s or guardian’s knowledge.</p>
  <p><b style="color:var(--ink)">Your choices.</b> You remain responsible for your own decisions. The app is offered as is during this early test, without guarantees of accuracy or availability.</p>
  <p class="muted">Last updated December 2026.</p>`;
}
function viewTerms() {
  return `<article class="card fcol" style="gap:10px"><p class="kick">Terms, privacy and care</p><h2 class="serif" style="font-size:26px;font-weight:500">Please read this with care</h2>${termsBody()}<p class="muted small" id="terms-site" style="margin:0">Entrusted Companion is the companion to the book <i>Entrusted</i>. More about the book and the Entrusted Living framework: ${siteLink("", "terms-site-link")}.</p></article>`;
}

/* Ramsey's letter introducing the app. */
var LETTER = [
  "Bring your life to the Qur’an and let it shape who you become.",
  "I recently went through a deeply personal awakening that changed my relationship with God, with myself and with the way I understood life.",
  "My journey to God began by using AI chats to reflect on my experiences, my emotions, my struggles and how I defined success in life. I explored modern psychology, philosophy and the wisdom of some of the world’s great thinkers.",
  "That journey ultimately brought me back to the Qur’an and closer to God. The Qur’an helped me understand who I am, why I’m here, and how to find peace in my heart in relationship with God.",
  "I began bringing the circumstances of my everyday life to the Qur’an. My ambitions. My fears. My relationships. My disappointments. My responsibilities. Even the things I was afraid to admit to myself.",
  "Verses I had heard throughout my life began to carry a meaning I had never fully appreciated. I began to recognize myself in the stories of the prophets, the struggles of the human heart and the guidance God had already given us.",
  "I documented the lessons I learned about the reality of life taught in the Qur’an in a book called *Entrusted: A Journey and Guide to Faithful Living*.",
  "And now, I have built an AI companion to share the same process that helped me. I hope it can help you too.",
  "The Entrusted Companion app is designed to help you draw closer to God through the everyday experiences of your life.",
  "You can write about your day, share what is weighing on your heart, ask a question about your faith or reflect on a decision you are facing.",
  "Grounded first in the Qur’an, supported by Islamic wisdom, modern psychology, philosophy and the insights of great thinkers, your Entrusted Companion helps you examine what may be shaping your heart and consider how you might respond faithfully to God.",
  "You can study the Qur’an, listen to its recitation verse by verse, explore its teachings in a study guide, and reflect on how they relate to your own circumstances. You can journal, practice remembrance and prayer, set daily intentions and develop the virtues that shape your character before God.",
  "The app also includes the 10-day guided journey through *Entrusted*, the full audiobook, a study guide, and forty virtues to practice in everyday life.",
  "My hope is that we become people who carry the guidance of the Qur’an into our homes, our workplaces, our relationships, our ambitions and the quiet moments of our lives.",
  "That we recognize what is happening within our hearts, respond faithfully to what God has entrusted to us, release what belongs to Him and return whenever we drift.",
  "Imagine what our families, communities and ultimately our world might look like if the technology we use every day helped us become more patient, more truthful, more compassionate, more grateful and more conscious of God.",
  "That is why I built Entrusted Companion: to keep us grounded in reality and mindful of God in all we do.",
];
function viewLetter() {
  const it = s => esc(s).replace(/\*(.+?)\*/g, "<i>$1</i>");
  return `<article class="card fcol reading" style="gap:12px"><p class="kick">About the App · A letter from Ramsey Saab</p>
    <h2 class="serif" style="font-size:28px;font-weight:500;line-height:1.2">Introducing Entrusted Companion</h2>
    <p class="serif" style="font-size:19px;color:var(--ink)"><i>${it(LETTER[0])}</i></p>
    ${LETTER.slice(1).map(p => `<p>${it(p)}</p>`).join("")}
    <p class="serif" style="font-size:19px;color:var(--ink)">Center your heart on God. Shape your character. Strive from inner peace.</p>
    <p class="serif" style="font-size:19px;color:var(--ink)">Chat. Study. Reflect. Journal. Pray. Return.</p>
    <p class="serif" style="font-size:18px">— Ramsey Saab</p>
    <p class="muted small" id="letter-site" style="margin:0">More about the book and the framework: ${siteLink("", "letter-site-link")}</p></article>
  <div class="row"><button class="btn sp" data-act="share" data-r="invite">${svg("share", 16)} Share the app</button><a class="btn sec sp" href="#chat">Bring your day</a></div>`;
}
/* Jan 1 2027: "now that we finished the draft of the entrustedliving.org website… start linking to www.EntrustedLiving.org throughout." */
var WEBSITE = "https://www.entrustedliving.org", WEBSITE_NAME = "EntrustedLiving.org";
function siteLink(label, id) { return `<a class="vref wrapok"${id ? ` id="${id}"` : ""} href="${WEBSITE}" target="_blank" rel="noopener">${label || WEBSITE_NAME}</a>`; }
function aboutAppCard() {
  return `<section class="card fcol" style="gap:8px"><h2>About the App</h2>
    <a class="pcard" href="#letter" style="padding:6px 0"><span class="sp"><span class="pl">Why Entrusted Companion exists</span><span class="muted small">A letter from Ramsey Saab, author of <i>Entrusted</i></span></span>${svg("chev", 18)}</a>
    <a class="pcard" href="#terms" style="padding:6px 0"><span class="sp"><span class="pl">Terms, privacy and care</span><span class="muted small">What the Companion is, and what it isn’t</span></span>${svg("chev", 18)}</a>
    <a class="pcard" id="about-sources" href="#sources-and-listings" style="padding:6px 0"><span class="sp"><span class="pl">Sources, affiliations and rights</span><span class="muted small">Who manages a listing, whose the talks are, and how to ask for a correction or a removal</span></span>${svg("chev", 18)}</a>
    <a class="pcard" id="about-site" href="${WEBSITE}" target="_blank" rel="noopener" style="padding:6px 0"><span class="sp"><span class="pl">${WEBSITE_NAME}</span><span class="muted small">The book <i>Entrusted</i>, the Entrusted Living framework, and the author</span></span>${svg("chev", 18)}</a></section>`;
}
/* A quiet reminder under every conversation. */
function chatNote() { return `<p class="note" style="margin-top:2px">A companion for reflection, not a scholar, therapist or doctor. Its answers can be mistaken. <a href="#terms">Terms and care</a></p>`; }

document.addEventListener("click", async ev => {
  const b = ev.target.closest("[data-act]"); if (!b) return; const a = b.dataset.act;
  if (a === "w-terms") { ev.preventDefault(); sheet("terms-sheet", `<div class="row" style="align-items:center"><h2 class="serif sp" style="font-size:24px;font-weight:500">Terms, privacy and care</h2>${closeX("terms-sheet")}</div><div class="fcol small" style="gap:8px">${termsBody()}</div>`); }
  else if (a === "ack-ok") { await Store.putProfile({ ack: { v: ACK_V, at: Date.now() } }); const d = $("#ack-sheet"); if (d) d.remove(); }
  else if (a === "ack-terms") { const d = $("#ack-sheet"); if (d) d.remove(); setTimeout(() => { if (route() === "terms") window.scrollTo(0, 0); }, 50); }
});
