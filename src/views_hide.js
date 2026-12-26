/* ================= Putting a section away, with a reason for the admins (Ramsey, Dec 22 2026) =================
   "Can you add an X to each subsection so they can hide them. You can keep it on screen just hide the entries… It will
    look similar to a single pinned entry… you can get feedback similar to how Facebook does it. You don't need a timer,
    just a feedback so we know why as admins."

   hidable(id, title, body, domId) draws a section of the Prayers page with an X beside its title. Once hidden it is one
   line with its name and a Show button; nothing is deleted. Right after hiding, a small sheet asks why, with one tap per
   reason and a way to show it again. A reason is optional: closing the sheet leaves the section hidden and sends nothing.
   The reason goes to the same place as every other piece of feedback (POST /api/feedback, rating "hide"), so it shows in
   /admin.html under "Feedback from members". In the Claude preview (no server) it is kept on the profile, like other feedback.

   The Talks module uses the same sheet when a member removes a talk from their own lists (whySheet with kind "lecture").
   Kept on the profile: phide { id: { at, why } }  the sections of the Prayers page that are put away. */
var HIDE_WHY = {
  section: ["I already know this", "Not for me right now", "Too much on my screen", "It doesn’t fit my practice", "Something else"],
  lecture: ["Not what I’m looking for", "I already know it", "It doesn’t fit my tradition", "Something in it concerns me", "Something else"]
};
var phide = () => (S.profile && S.profile.phide) || {};
function hidable(id, title, body, domId) {
  /* Dec 25 2026: "Now that you have the filter options I don't think we need the X hide section button in the prayers window". The sections are
     always shown; one a member had put away comes back. (The sheet that asks why is still used when a talk is removed from a member's lists.) */
  return `<section class="card" id="${domId}"><div class="row sechead" style="align-items:flex-start;gap:8px"><p class="kick sp">${esc(title)}</p></div>${body}</section>`;
  if (phide()[id]) return `<section class="card row sechid" id="${domId}" data-hidden="1" style="align-items:center;gap:10px"><span class="sp" style="font-weight:600;color:var(--ink)">${esc(title)}</span><button class="mini" data-act="sec-show" data-id="${esc(id)}" aria-label="Show ${esc(title)}">Show</button></section>`;
  return `<section class="card" id="${domId}"><div class="row sechead" style="align-items:flex-start;gap:8px"><p class="kick sp">${esc(title)}</p><button class="ib xs sec-x" data-act="sec-hide" data-id="${esc(id)}" data-title="${esc(title)}" aria-label="Hide ${esc(title)}">${svg("x", 16)}</button></div>${body}</section>`;
}
async function whySend(ref, label, why) {
  const payload = { entryId: ref, t: null, rating: "hide", category: why, note: "", excerpt: label, question: "" };
  if (window.APP_PLATFORM) await APP_PLATFORM.api("POST", "/api/feedback", payload);
  else await Store.saveProfile({ feedback: (S.profile.feedback || []).slice(-49).concat([{ ...payload, at: Date.now() }]) });
}
/* the sheet: why, and the other steps a person can take */
function whySheet(o) {
  S.why = o;
  sheet("why-sheet", `<div class="row" style="align-items:center"><h2 class="serif sp" style="font-size:24px;font-weight:500">${esc(o.head)}</h2>${closeX("why-sheet")}</div>
    <p class="muted small">${esc(o.sub)}</p>
    <div class="chips" id="why-chips">${HIDE_WHY[o.kind].map(c => `<button class="chip" data-act="why-pick" data-c="${esc(c)}">${esc(c)}</button>`).join("")}</div>
    <p class="kick" style="margin-top:6px">Other steps you can take</p>
    <button class="med" data-act="why-undo" style="border-top:0">${svg("refresh", 18)}<span class="sp" style="font-weight:600;color:var(--ink)">${esc(o.undo)}</span></button>
    ${o.more ? `<button class="med" data-act="why-more">${svg("chat", 18)}<span class="sp" style="font-weight:600;color:var(--ink)">Tell the Entrusted team more</span></button>` : ""}`);
}
document.addEventListener("click", async ev => {
  const b = ev.target.closest && ev.target.closest("[data-act=sec-hide],[data-act=sec-show],[data-act=why-pick],[data-act=why-undo],[data-act=why-more]"); if (!b) return; ev.preventDefault();
  const a = b.dataset.act, close = () => { const d = $("#why-sheet"); if (d) d.remove(); };
  if (a === "sec-hide") {
    const id = b.dataset.id, title = b.dataset.title;
    await Store.putProfile({ phide: { ...phide(), [id]: { at: Date.now(), why: "" } } });
    whySheet({ kind: "section", ref: "hide:prayers-" + id, label: "Prayers · " + title, head: "Why are you hiding this?", sub: `“${title}” is put away. It stays on the Prayers page as one line, and you can show it again at any time. Telling us why is optional, and helps us shape the app.`,
      undo: "Show it again", onUndo: () => secShow(id), onPick: why => Store.saveProfile({ phide: { ...phide(), [id]: { ...(phide()[id] || { at: Date.now() }), why } } }) });
  } else if (a === "sec-show") { await secShow(b.dataset.id); toast("Shown again."); }
  else if (a === "why-pick") {
    const o = S.why; if (!o) return close(); b.disabled = true;
    try { await whySend(o.ref, o.label, b.dataset.c); if (o.onPick) await o.onPick(b.dataset.c); } catch (e) {}
    close(); toast("Thank you. The Entrusted team will see why.");
  } else if (a === "why-undo") { const o = S.why; close(); if (o && o.onUndo) await o.onUndo(); toast("Brought back."); }
  else if (a === "why-more") { const o = S.why; close(); if (o && typeof openPageFeedback === "function") openPageFeedback(o.ref.replace(/^[a-z]+:/, ""), o.label, "down"); }
});
async function secShow(id) { const h = { ...phide() }; delete h[id]; await Store.putProfile({ phide: h }); }
