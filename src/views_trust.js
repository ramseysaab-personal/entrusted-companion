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

/* Step 0 of the welcome: a short letter, then the safe space, then the limits to acknowledge. */
function welcomeLetter() {
  return `<img src="${LOGO}" alt="" style="width:76px;height:76px;align-self:center">
  <p class="kick" style="text-align:center">Entrusted Companion</p>
  <h2 class="serif" style="font-size:30px;font-weight:500;text-align:center;line-height:1.15">Bring your life to the Qur’an.</h2>
  <div class="reading fcol" style="gap:10px">
    <p>Over the past year, I went through an awakening that changed my relationship with God, with myself, and with the way I understood life. It began with honest conversations, using AI to reflect on my experiences, my struggles and how I defined success. That journey brought me back to the Qur’an.</p>
    <p>I began bringing my everyday life to it: my ambitions, my fears, my relationships, my disappointments, even the things I was afraid to admit to myself. Verses I had heard all my life began to speak to me. I recognized myself in the stories of the prophets and in the struggles of the human heart.</p>
    <p>I built this companion to share that same path with you. Bring it your day, what weighs on your heart, a question about your faith, a decision you’re facing. It answers first from the Qur’an, with the support of Islamic wisdom, psychology and the great thinkers, to help you see what is shaping your heart and how you might respond faithfully to God.</p>
    <p>Come back often: after a hard conversation, before a decision, at the end of the day. Every return counts.</p>
    <p class="serif" style="font-size:18px;color:var(--ink)">— Ramsey Saab, author of <i>Entrusted</i></p>
  </div>
  <div class="soft fcol" style="gap:6px"><p class="kick" style="color:var(--ol800)">A safe space</p>
    <p>This is a quiet place to be honest with God and with yourself. There are no right answers here and nothing to perform.</p>
    <p class="small">${esc(privacyText())}</p></div>
  <p class="serif" style="text-align:center;font-size:18px;color:var(--ink)">Chat. Study. Reflect. Journal. Pray. Return.</p>
  <p class="muted small" style="text-align:center">The Qur’an with recitation, daily prayers, your journal, and the Entrusted journey and virtues are all here when you need them.</p>
  <div class="soft fcol" style="gap:6px;border:1px solid var(--box)"><p class="kick" style="color:var(--ol800)">Please know</p>${LIMITS_HTML}<p class="small">${crisisLine()}</p>
    <label style="display:flex;gap:10px;align-items:flex-start;margin-top:4px;cursor:pointer"><input type="checkbox" id="w-ack" style="width:22px;height:22px;margin-top:1px;flex:0 0 auto;accent-color:var(--ol600)"><span>I understand that Entrusted Companion is for reflection and study, and its answers can be mistaken.</span></label>
    <details><summary class="small" style="cursor:pointer;color:var(--ol800);font-weight:600">Terms, privacy and care</summary><div class="fcol small" style="gap:8px;margin-top:8px">${termsBody()}</div></details></div>`;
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
  <p><b style="color:var(--ink)">Privacy.</b> The app saves what you give it: your name and sign-in email, your profile answers, your journal entries and conversations, your intentions, and your location if you add it. It uses them only to run the app. To write a reply, the app sends the text it needs to an AI service (Anthropic’s Claude). Nothing is sold. ${window.APP_PLATFORM ? "During this early test, a small Entrusted team can view saved conversations and feedback to keep the app safe and improve it. " : ""}If you share a conversation by link, anyone with that link can read it until you stop sharing it. You can export or delete everything from your Profile.</p>
  <p><b style="color:var(--ink)">Age.</b> Entrusted Companion is not intended for children under 13. Teenagers should use it with a parent’s or guardian’s knowledge.</p>
  <p><b style="color:var(--ink)">Your choices.</b> You remain responsible for your own decisions. The app is offered as is during this early test, without guarantees of accuracy or availability.</p>
  <p class="muted">Last updated December 2026.</p>`;
}
function viewTerms() {
  return `<article class="card fcol" style="gap:10px"><p class="kick">Terms, privacy and care</p><h2 class="serif" style="font-size:26px;font-weight:500">Please read this with care</h2>${termsBody()}</article>`;
}

/* Ramsey's letter introducing the app. */
var LETTER = [
  "Bring your life to the Qur’an and let it shape who you become.",
  "Over the past year, I went through a deeply personal awakening that changed my relationship with God, with myself and with the way I understood life.",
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
  return `<article class="card fcol reading" style="gap:12px"><p class="kick">A letter from Ramsey</p>
    <h2 class="serif" style="font-size:28px;font-weight:500;line-height:1.2">Introducing Entrusted Companion</h2>
    <p class="serif" style="font-size:19px;color:var(--ink)"><i>${it(LETTER[0])}</i></p>
    ${LETTER.slice(1).map(p => `<p>${it(p)}</p>`).join("")}
    <p class="serif" style="font-size:19px;color:var(--ink)">Center your heart on God. Shape your character. Strive from inner peace.</p>
    <p class="serif" style="font-size:19px;color:var(--ink)">Chat. Study. Reflect. Journal. Pray. Return.</p>
    <p class="serif" style="font-size:18px">— Ramsey Saab</p></article>
  <div class="row"><button class="btn sp" data-act="share" data-r="invite">${svg("share", 16)} Share the app</button><a class="btn sec sp" href="#chat">Bring your day</a></div>`;
}
function aboutAppCard() {
  return `<section class="card fcol" style="gap:8px"><h2>About Entrusted Companion</h2>
    <a class="pcard" href="#letter" style="padding:6px 0"><span class="sp"><span class="pl">A letter from Ramsey</span><span class="muted small">Why this app exists</span></span>${svg("chev", 18)}</a>
    <a class="pcard" href="#terms" style="padding:6px 0"><span class="sp"><span class="pl">Terms, privacy and care</span><span class="muted small">What the Companion is, and what it isn’t</span></span>${svg("chev", 18)}</a></section>`;
}
/* A quiet reminder under every conversation. */
function chatNote() { return `<p class="note" style="margin-top:2px">A companion for reflection, not a scholar, therapist or doctor. Its answers can be mistaken. <a href="#terms">Terms and care</a></p>`; }

document.addEventListener("click", async ev => {
  const b = ev.target.closest("[data-act]"); if (!b) return; const a = b.dataset.act;
  if (a === "ack-ok") { await Store.putProfile({ ack: { v: ACK_V, at: Date.now() } }); const d = $("#ack-sheet"); if (d) d.remove(); }
  else if (a === "ack-terms") { const d = $("#ack-sheet"); if (d) d.remove(); setTimeout(() => { if (route() === "terms") window.scrollTo(0, 0); }, 50); }
});
