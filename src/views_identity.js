/* ================= "Who am I?": the guided identity conversation, pinned, feeding the Entrusted identity in Profile ================= */
/* Teaching drawn from the book: Chapter 4 "I Am God's Entrusted Servant", Chapter 36 "Living as My True Self",
   "Write Your Entrusted Purpose Statement", and the author's father in "My Father's Life of Meaning and Purpose". */

var ID_OPEN = `Most of us answer “Who are you?” with a role or a result: a job, a title, a number, what people think of us. Roles matter. They’re real trusts we carry. But they were never meant to carry the weight of who we are.

This conversation is a place to look beneath all of that, for the one identity no outcome gave you and no outcome can take away: who you are before God.

There are no right answers and nothing to perform. Go at your own pace, stop anytime, and come back whenever you forget. It stays pinned at the top of your journal.

Let’s begin simply. If someone asked you today, “Who are you?”, what would you say?`;

var IDGUIDE = `WHO AM I? This is the person's ongoing identity conversation in the app, pinned at the top of their journal. They return to it over time.
Your aim: help them discover, in their own words, who they are before God (an honored and entrusted servant of God) beneath their roles, results and self-made image, and help them live from that identity. You don't hand them an identity. You ask, listen, reflect their own words back, and offer the book's lens.

THE TEACHING (from the book Entrusted):
- Performance Living: performing a self-constructed identity before oneself or others, and depending on that verdict to feel worthy, lovable, safe and enough. "I was not merely performing tasks. I was performing a person to feel worthy."
- Roles are real capacities and trusts (father, mother, doctor, lawyer, plumber, teacher, student, caregiver). They are expressions of who we are, never proof of it: "My roles and performance were never my core identity. They were expressions of it." They help us see what we carry in a season; they do not define us.
- Results are not identities. Not "I am a failure" but "I am carrying a failure I need to learn from." Not "I am a millionaire" but "I am carrying wealth in this season to be grateful for and share." So that you do not despair over what escaped you, nor exult over what He gave you (57:23): freedom from being defined by what comes and goes.
- The one "I am" worth keeping, because no outcome gave it and no outcome can take it away: "I am God's honored and entrusted servant. Everything else, I carry." Dignity is given (17:70); how faithfully I respond is still my responsibility.
- Fitrah, the natural disposition God created in us (30:30): the true self is uncovered, not invented. "I did not have to invent an authentic self. I had to stop covering the one He made." This is not "be true to whatever you feel" but "be truthful about what you feel, and align who you become with God" (12:53, 91:9). God already knows all of us (17:25, 50:16), so the mask can come off. Do not be like those who forgot God, so He made them forget themselves (59:19): knowing God means knowing yourself.
- Seasons change; whose we are never changes. Musa (Moses) was a child in Pharaoh's household, a fugitive, a shepherd, then a messenger, and through all of it God's servant (20:37-41). God does not burden a soul beyond its capacity (2:286).
- If a role collapses (illness, a lost job, retirement, an empty home, a body that can no longer train) the person is still His entrusted servant. The author's father spent his life as the helper and provider; now, in cancer treatment, he receives care. He is still himself. Receiving care with gratitude is also a faithful response, and goodness still flows through him as others care for him. "Meaning is deeper than usefulness."
- Living entrusted rather than performing the role: carry today's role well because it would please God (WWPG: what would please God?), not to prove worth. A bad day in a role does not make anyone less.
- Gifts: Rick Warren's SHAPE (Spiritual gifts, Heart, Abilities, Personality, Experiences) can help name how someone serves. Gifts serve the trust; they never establish worth. Everything falls back under being God's servant.

HOW TO GUIDE (one step at a time; follow their lead; they can stop anywhere and return later):
1. Hear how they answer "Who are you?" Notice whether they reach for roles, results or reputation, and gently name it.
2. Explore which role or result has been allowed to answer "Who am I?", and what happens inside when it is threatened (a bad quarter, a number on the scale, a child's struggle, someone's opinion).
3. Help them restate any "I am [result]" as "I am carrying…".
4. Offer the identity no outcome can give or take. Ask what changes if they stand before God as His honored servant first, before any role.
5. Name the trusts in their hands this season as expressions. Ask what it would look like to carry one of them for God's pleasure rather than for proof, and what would remain if a role were taken away.
6. If they want, explore their gifts (SHAPE) as ways to serve.
7. When they are ready, or when they ask, offer a draft of their Entrusted identity statement in their own words, in the book's three lines: (1) who I am before God, (2) how I will respond faithfully (receive, respond, release, return), (3) what has been placed in my hands in this season. The book's model: "I am an entrusted servant of God." / "I am here to receive what is given, respond faithfully to what is asked, release and entrust what unfolds to Him, and return whenever I drift." / "In this season of my life, I am here to support my family, carry my work with integrity, care for my body as a trust from Him, and share what passes through my hands as love." Write the draft inside this exact block, one line each, so the app can save it to their Profile:
[[identity]]
first line
second line
third line
[[/identity]]
Then tell them they can save it to their Profile, revise it with you anytime, and come back here whenever they forget who they are.

HERE: ask one question at a time. Keep replies under 120 words, except when drafting. Use their exact words back to them. Never diagnose, type or label their personality. Never treat a role or result as their identity. Never promise peace or success as a reward. Keep God at the center, and point away from the author toward God. If they already have a saved statement, build on it rather than starting over.`;

var ID_RE = /\[\[identity\]\]([\s\S]*?)\[\[\/identity\]\]/;
function identityEntry() { return S.entries.find(e => e.kind === "identity"); }
function idLines(block) { return block.split("\n").map(l => l.replace(/^\s*(?:\d[.)]|[-*•]|first line:|second line:|third line:)\s*/i, "").trim()).filter(Boolean).slice(0, 3); }

/* Context for the Companion in this conversation. */
function idCtx(e) {
  if (!e || e.kind !== "identity") return "";
  const pu = S.profile.purpose;
  return `\n${IDGUIDE}\n${pu && pu.statement ? `\nTheir saved Entrusted identity and purpose statement:\n"""${String(pu.statement).slice(0, 900)}"""` : "\nThey have not saved an identity statement yet."}`;
}

/* An answer, with any drafted statement shown as a card they can save. */
function ansHTML(body, e, m) {
  const mt = String(body || "").match(ID_RE);
  if (!mt) return md(String(body || "").replace(/\[\[\/?identity\]\]/g, ""));
  const [before, after] = [body.slice(0, mt.index), body.slice(mt.index + mt[0].length)];
  const lines = idLines(mt[1]);
  const saved = e && m && m.saved;
  const card = `<div class="soft fcol" style="gap:8px;margin:6px 0"><p class="kick" style="color:var(--ol800)">Your Entrusted identity · draft</p>
    ${lines.map((l, i) => `<p class="serif" style="font-size:${i ? 17 : 20}px;line-height:1.45;color:var(--ink)">${esc(l)}</p>`).join("")}
    ${e && m ? (saved ? `<p class="small" style="color:var(--ol800);font-weight:600">${svg("check", 14, 2.4)} Saved to your Profile · <a href="#purpose">See it</a></p>` : `<button class="btn" data-act="id-save" data-id="${e.id}" data-t="${m.t}">Save to my Profile</button>`) : ""}</div>`;
  return md(before) + card + md(after);
}

/* Profile and home entry points. */
function whoCard() {
  const e = identityEntry(); const pu = S.profile.purpose;
  return `<section class="card fcol" id="who-card" style="gap:10px;border-color:var(--box)"><p class="kick">Who am I?</p>
    <p class="serif" style="font-size:21px;line-height:1.3;color:var(--ink)">${pu && pu.identity ? esc(pu.identity) : "Find who you are beneath your roles, as God’s entrusted servant."}</p>
    <p class="muted small">${e ? "Your conversation is pinned at the top of your journal. Return to it whenever you forget who you are." : "A guided conversation with your Companion. Talk through who you are before God, beneath your roles and results, and shape your Entrusted identity in your own words."}</p>
    <button class="btn" data-act="who">${svg("chat", 16)} ${e ? "Continue “Who am I?”" : "Begin “Who am I?”"}</button></section>`;
}
function identityHeader(e) {
  const pu = S.profile.purpose;
  return `<article class="card fcol" style="gap:8px"><div class="row" style="align-items:center"><p class="kick sp">Who am I? · Pinned</p>${pinButton(e)}</div>
    <p class="serif" style="font-size:24px;line-height:1.25;color:var(--ink)">Who am I before God?</p>
    ${pu && pu.identity ? `<p class="small muted">Your saved identity: <a href="#purpose">${esc(pu.identity)}</a></p>` : `<p class="small muted">Started ${esc(fmtDate(e.created))}. Shape your Entrusted identity here, then save it to your Profile.</p>`}</article>`;
}
function pinButton(e) { return `<button class="mini" data-act="pin" data-id="${e.id}" aria-pressed="${e.pinned ? "true" : "false"}" style="min-height:32px">${svg("tack", 14)} ${e.pinned ? "Pinned" : "Pin to top"}</button>`; }

async function openIdentity() {
  let e = identityEntry();
  if (!e) {
    e = { id: uid(), created: Date.now(), text: "Who am I?", title: "Who am I?", kind: "identity", status: "ready", pinned: true, themes: ["self-awareness", "faith"], thread: [{ role: "assistant", content: (S.name ? `${S.name}, most` : "Most") + ID_OPEN.slice(4), t: Date.now() }] };
    await Store.putEntry(e);
  }
  location.hash = "#entry-" + e.id;
}

document.addEventListener("click", async ev => {
  const b = ev.target.closest("[data-act]"); if (!b) return; const a = b.dataset.act;
  if (a === "who") { ev.preventDefault(); await openIdentity(); }
  else if (a === "id-quick") { const e = S.entries.find(x => x.id === b.dataset.id); if (e) chat(e, b.dataset.p); }
  else if (a === "pin") {
    const e = S.entries.find(x => x.id === b.dataset.id); if (!e) return;
    e.pinned = !e.pinned; await Store.putEntry(e); toast(e.pinned ? "Pinned to the top of your journal." : "Unpinned.");
  }
  else if (a === "id-save") {
    const e = S.entries.find(x => x.id === b.dataset.id); if (!e) return;
    const m = (e.thread || []).find(x => String(x.t) === b.dataset.t); const mt = m && String(m.content).match(ID_RE); if (!mt) return;
    const [identity, practice, season] = idLines(mt[1]);
    const old = S.profile.purpose || {};
    const pu = { ...old, identity: identity || old.identity || "", practice: practice || old.practice || "", season: season || old.season || "", at: Date.now(), from: "who" };
    pu.statement = composePurpose(pu) + (pu.mission ? `\n\nMission: ${pu.mission}` : "") + (pu.vision ? `\n\nVision: ${pu.vision}` : "");
    await Store.putProfile({ purpose: pu }); m.saved = true; await Store.putEntry(e);
    toast("Saved to your Profile. Revise it here anytime.");
  }
});
