/* ===== views_rights.js · Dec 26 2026 (night) · listings, sources and rights =====
   Ramsey: "I'm concerned about legal issues with me embedding content and scraping sites. I asked Astra to give me language I can add.
   You can update as you like. I need to make sure I'm ok legally with this app." His question, in short: the app lists centers, speakers
   and channels that never agreed to be listed; a center may not want to stand beside content it disagrees with; and nobody here has
   vouched for every talk.
   What this file holds (the wording is Astra's handoff v2.0, adjusted where the app already said it better):
   - the status a listing carries, said where it is met: an independent listing (Entrusted wrote it; the center or person does not
     manage it, and being listed is not an endorsement either way), or a listing managed by an authorized representative. "Managed" is a
     fact from the server (someone was assigned or approved for that page); it is never guessed and never claims endorsement.
   - three separate doors on every listing: Manage this listing (the request of Dec 26, evening), Suggest a correction, Request removal.
   - #sources-and-listings: one page that says what a listing is, whose the talks are, what the Companion's words are, how videos play.
   - #listing-rights: the form. No account is needed (the same form is at /rights.html for someone who is not signed in). A request is
     private, changes nothing by itself and is read by the Entrusted team; the page promises a reference, not a deadline.
   - a listing an admin took out is hidden everywhere and its own page says only "This listing is no longer available."
   Nothing here is legal clearance. A notice says who wrote what; it does not create permission to copy anything. */
var RG = { f: null, sent: null, busy: 0, msg: "" };
var RG_KINDS = [["correction", "A correction"], ["optout", "Remove a listing"], ["management", "Who manages a listing"], ["copyright", "Copyright"], ["trademark", "A name or logo, or an implied affiliation"], ["privacy", "Privacy"], ["other", "Something else"]];
var rgManaged = key => typeof BR !== "undefined" && !!BR && Array.isArray(BR.managed) && BR.managed.includes(key);
var rgGone = key => typeof BR !== "undefined" && !!BR && Array.isArray(BR.gone) && BR.gone.includes(key);
var rgAdmin = () => typeof prIsAdmin === "function" && prIsAdmin();
/* is an entry (a talk, a prayer) taken out for this reader? An admin still sees it, marked. */
var rgEntryGone = x => !!x && !rgAdmin() && (rgGone("l:" + (x.id || "")) || (!!x.key && rgGone("l:" + x.key)));
var rgHow = `<a class="vref" href="#sources-and-listings">How listings work</a>`;
function listingBadge(key) {
  const man = rgManaged(key), who = /^w:/.test(key);
  return `<div class="lstb fcol" id="lst-badge" data-state="${man ? "managed" : "independent"}" style="gap:4px"><span class="lb${man ? " on" : ""}">${man ? (who ? "Managed by an authorized representative" : "Organization-managed listing") : who ? "Independent source profile" : "Independent listing"}</span>
    <p class="muted small" style="margin:0">${man ? "An authorized representative manages this listing. This does not imply endorsement of other content or views in Entrusted."
      : who ? "Created by Entrusted from public information. This profile is not managed by the featured person or organization. Inclusion does not imply affiliation or endorsement."
      : "This listing is maintained independently by Entrusted. Inclusion does not imply the center’s affiliation with or endorsement of Entrusted."} ${rgHow}</p></div>`;
}
var rgBtn = (key, label, kind, text, id) => `<button type="button" class="vref" ${id ? `id="${id}" ` : ""}data-act="rights-open" data-key="${esc(key || "")}" data-label="${esc(label || "")}" data-kind="${kind}" style="font:inherit">${text}</button>`;
/* the two doors beside "Ask to manage this page": an accuracy fix, and a removal */
function listingLinks(key, label) { return `<p class="muted small" id="lst-links" style="margin:0">${rgBtn(key, label, "correction", "Suggest a correction", "lst-fix")} · ${rgBtn(key, label, "optout", "Request removal", "lst-remove")}</p>`; }
var rgGoneNote = () => `<p class="empty" id="lst-gone">This listing is no longer available.</p><a class="btn sec" href="#chat">Home</a>`;
var rgAdminGone = key => (rgAdmin() && rgGone(key) ? `<p class="soft small" id="lst-goneadm" style="margin:0"><b style="color:var(--ink)">Removed from the app.</b> Members do not see this listing. It can be restored on the admin page.</p>` : "");
/* Talks: one line with the note under each list (the top of a Talks tab keeps his order of Dec 23: tabs, the subtitle, Pick up where
   you left off, Suggested now, Pinned), and one on a talk's own page */
var talksIndependent = () => `<p class="muted small" id="l-indep" style="margin:0 4px">Speakers and publishers are independent of Entrusted unless a relationship is explicitly stated. ${rgHow}</p>`;
function talkIndependent(l) {
  if (!l) return ""; if (l.mine) return `<p class="muted small" id="l-indep" style="margin:0">Added by you. This does not imply the source’s affiliation with Entrusted.</p>`;
  return `<p class="muted small" id="l-indep" style="margin:0">${l.member ? "Added by a member and reviewed for listing by Entrusted." : "Independently selected by Entrusted."} Inclusion does not imply the speaker’s or publisher’s endorsement of Entrusted.${l.rv ? ` <span id="l-rv">It is listed for study; the Entrusted team has not yet watched it through.</span>` : ""}</p>`;
}
var entrustedReading = id => `<p class="muted small" id="${id || "l-ours"}" style="margin:0">Entrusted’s interpretation. These connections do not imply the speaker’s approval or endorsement.</p>`;

/* ---- the page: sources, affiliations and rights ---- */
function viewSources() {
  const live = !!window.APP_PLATFORM, c = typeof appWord === "function" ? appWord("contact") : "";
  /* the contact address an admin set on /admin.html (the welcome reads the same words; here the page is drawn again when they arrive) */
  if (live && !RG.words && APP_PLATFORM.api) { RG.words = 1; APP_PLATFORM.api("GET", "/api/app/words").then(d => { if (d && d.words) { APP_WORDS_SET = d.words; if (route() === "sources-and-listings") render(); } }).catch(() => {}); }
  return `<article class="card prose fcol" id="src-page" style="gap:10px"><h2>Sources, affiliations and rights</h2>
    <p>Entrusted independently organizes information about religious and community organizations, speakers, and resources for learning and reflection. Unless a relationship is expressly identified, a listing does not mean that the featured person or organization participates in, sponsors, approves, or endorses Entrusted, its framework, or other content available here.</p>
    <p class="kick">Who manages a listing</p>
    <p>An <b>Independent listing</b> is maintained by Entrusted. An <b>Organization-managed listing</b> is maintained by an authorized representative who asked to manage it and was confirmed by the Entrusted team. These statuses describe a specific role; they do not imply agreement with everything on Entrusted, and managing a listing is not an endorsement of other centers, speakers or traditions listed here. Sunni, Shia and other communities are listed side by side; none is said to endorse another.</p>
    <p class="kick">Sources and interpretation</p>
    <p>Third-party materials remain the property of their respective owners. Links and embedded players identify their original sources, and a recording plays from its publisher: Entrusted does not download, store or rehost it. Views expressed in a resource belong to the relevant speaker or publisher; inclusion does not mean that Entrusted endorses every statement or position they express, or that every resource has been reviewed in full.</p>
    <p>Entrusted’s summaries, thematic connections, and the Companion’s reflections are identified separately from source material. They do not imply the source’s approval. Your Companion says what a reflection rests on: the text it was given, an excerpt, your notes, or only a title and source details. AI can make mistakes. Check the original source for exact wording and context.</p>
    <p class="kick">Videos</p>
    <p>Videos from YouTube play in YouTube’s own player. Entrusted uses YouTube API Services; by using Entrusted, you agree to be bound by the <a href="https://www.youtube.com/t/terms" target="_blank" rel="noopener">YouTube Terms of Service</a>. See also the <a href="https://policies.google.com/privacy" target="_blank" rel="noopener">Google Privacy Policy</a>. Following a speaker or a channel in Entrusted does not subscribe you on YouTube and does not notify them.</p>
    <p class="kick">Corrections and requests</p>
    <p>Information changes. Consult the organization’s official website or the organizer for current details. You can suggest a correction, ask to manage a listing, or request removal. You do not need to claim a listing, or have an account, to raise a concern. We may ask for information needed to understand the request and to verify authority where relevant.</p>
    <div class="row" style="gap:8px;flex-wrap:wrap"><a class="btn" href="#listing-rights" data-act="rights-open" data-kind="correction" id="src-form">${svg("edit", 16)} Suggest a correction or request removal</a></div>
    ${live ? `<p class="muted small">Not signed in, or sending this to someone who is not? The same form is at <a class="vref wrapok" href="/rights.html" target="_blank" rel="noopener">${esc(location.origin)}/rights.html</a>.</p>` : ""}
    ${c ? `<p class="muted small" id="src-contact">You can also write to <a class="vref wrapok" href="mailto:${esc(c)}">${esc(c)}</a>.</p>` : ""}
    <p class="muted small">See also <a class="vref" href="#terms">Terms, privacy and care</a>.</p></article>`;
}

/* ---- the form ---- */
function rgStart(o) { RG.f = { kind: (o && o.kind) || "correction", key: (o && o.key) || "", label: (o && o.label) || "", url: "", scope: "", body: "", name: S.name || "", email: "", relation: "" }; RG.sent = null; RG.msg = ""; }
function rgKeep() { const F = RG.f; if (!F) return; const g = id => { const e = document.getElementById(id); return e ? e.value : null; };
  for (const [k, id] of [["label", "rg-label"], ["url", "rg-url"], ["scope", "rg-scope"], ["body", "rg-body"], ["name", "rg-name"], ["email", "rg-email"], ["relation", "rg-rel"]]) { const v = g(id); if (v != null) F[k] = v; } }
function viewRights() {
  if (!RG.f && !RG.sent) rgStart(); const F = RG.f, live = !!window.APP_PLATFORM;
  if (RG.sent) return `<section class="card fcol" id="rg-done" style="gap:10px"><h2>We received your request</h2><p>Your reference is <b id="rg-ref" style="color:var(--ink)">${esc(RG.sent)}</b>. We will review the affected material and contact you if we need more information.</p><p class="muted small">Keep the reference: quote it if you write to us about this request.</p><div class="row" style="gap:8px;flex-wrap:wrap"><button class="btn sec" data-act="rights-open" data-kind="correction">Send another</button><a class="btn sec" href="#sources-and-listings">Sources, affiliations and rights</a></div></section>`;
  const inp = (id, lab, v, ph, type) => `<label class="fl" for="${id}">${lab}</label><input id="${id}" class="fi" type="${type || "text"}" value="${esc(v || "")}" placeholder="${esc(ph || "")}" autocomplete="off">`;
  return `<form class="card fcol" id="rg-form" style="gap:10px" onsubmit="return false"><h2>Corrections, rights and removal</h2>
    <p class="muted" style="margin:0">Use this form to request a correction, raise a rights or privacy concern, or ask us to remove a listing or resource. You do not need to claim a listing to submit a request. We may ask for information needed to verify your authority and understand the affected material.</p>
    <span class="fl">What is it about?</span><div class="chips" id="rg-kinds" role="radiogroup">${RG_KINDS.map(([k, l]) => `<button type="button" class="chip${F.kind === k ? " gold" : " out"}" data-act="rights-kind" data-k="${k}" role="radio" aria-checked="${F.kind === k}">${l}</button>`).join("")}</div>
    ${inp("rg-label", "The listing or resource", F.label, "The center, speaker, channel, talk or prayer")}
    ${inp("rg-url", "Its link, if you have one", F.url, "https://", "url")}
    <label class="fl" for="rg-body">What should change, and why</label><textarea id="rg-body" class="fi" rows="5" placeholder="${F.kind === "optout" ? "Which listing should be removed, and whether that covers its events, talks and pictures too" : "What is wrong, and what would be right"}">${esc(F.body)}</textarea>
    ${inp("rg-rel", "Your relationship to it · optional", F.relation, "A board member, the speaker, a member of the congregation, a reader")}
    ${inp("rg-name", "Your name", F.name, "")}
    ${inp("rg-email", "An email where we can answer you", F.email, "name@example.org", "email")}
    ${RG.msg ? `<p class="small" role="alert" style="color:var(--warn,#9a3412);margin:0">${esc(RG.msg)}</p>` : ""}
    ${live ? `<button class="btn" type="button" id="rg-send" data-act="rights-send"${RG.busy ? " disabled" : ""}>${RG.busy ? "Sending" : "Send the request"}</button>` : `<p class="soft small" style="margin:0">Requests are sent from the published app, not from this preview.</p>`}
    <p class="muted small" style="margin:0">Your request is private: only the Entrusted team reads it. Sending it changes nothing by itself. Please do not include passwords, identity documents or anything you would not want kept with the request.</p></form>`;
}
document.addEventListener("click", async ev => {
  const b = ev.target.closest && ev.target.closest("[data-act^='rights-']"); if (!b) return; const a = b.dataset.act; ev.preventDefault();
  if (a === "rights-open") { rgStart({ kind: b.dataset.kind, key: b.dataset.key, label: b.dataset.label }); if (route() === "listing-rights") render(); else location.hash = "#listing-rights"; }
  else if (a === "rights-kind") { rgKeep(); RG.f.kind = b.dataset.k; render(); }
  else if (a === "rights-send") { rgKeep(); const P = window.APP_PLATFORM, F = RG.f; if (!P || !P.api || RG.busy) return;
    if (!F.label.trim() && !F.url.trim() && !F.key) { RG.msg = "Tell us which listing or resource this is about: its name or its link."; return render(); }
    RG.busy = 1; RG.msg = ""; render();
    try { const d = await P.api("POST", "/api/rights", F); RG.busy = 0; RG.sent = (d && d.ref) || "received"; RG.f = null; render(); window.scrollTo(0, 0); }
    catch (e) { RG.busy = 0; RG.msg = (e && e.message) || "It couldn’t be sent just now. Please try again."; render(); } }
});
