/* ---------- views ---------- */
/* The ways to begin, beside the entry box on Home and under it on the New entry screen.
   Gratitude and Self-awareness open today's journal entry at that step (2 and 3); Community events and Ways to give
   open the box with the same question the Community page writes. */
const STARTERS = [["Ask the Qur’an", "What does the Qur’an say about "], ["Ask the book Entrusted", "What does Entrusted say about "], ["Define a term", "What does the book mean by "], ["Ask anything", ""]];
function starterChips(home) {
  return `${home ? `<button class="chip gold" data-act="journal-new">${svg("edit", 13)} Journal entry</button><button class="chip gold" data-act="tasks-new">${svg("check", 13, 2.2)} Add new task or to do</button>` : ""}<button class="chip" data-act="f-step" data-k="gratitude">Gratitude reflection</button><button class="chip" data-act="f-step" data-k="aware">Self-awareness</button><button class="chip" id="ch-prayer" data-act="prayer-new">${svg("bulb", 13)} A prayer to God</button>${STARTERS.map(([l, p]) => `<button class="chip" data-act="${home ? "start" : "insert"}" data-p="${esc(p)}">${esc(l)}</button>`).join("")}<button class="chip" data-act="comm-find">Community events</button><button class="chip" data-act="comm-give">Ways to give</button><button class="chip" data-act="comm-serve">Ways to serve</button>`;
}
const KIND = { journal: "Journal", question: "Asked", journal_with_question: "Journal", crisis: "Care", identity: "Who am I?" };
/* Home greets with peace at every hour (Ramsey, Dec 19 2026), in place of Good morning / afternoon / evening. */
function greeting() { return "Salam" + (S.name ? `, ${S.name}.` : "."); }
const due = () => S.intentions.filter(i => i.status === "open" && i.due <= today()).sort((a, b) => a.created - b.created);

function viewHome() {
  const ents = S.entries.filter(e => !e.pinned && !e.archived); const pins = S.entries.filter(e => e.pinned && !e.archived);
  const ints = due();
  return `${S.local ? `<p class="note">${esc(S.localMsg)}</p>` : ""}
${S.welcomed ? homeWelcome() : `<p class="serif" style="font-size:24px;line-height:1.2;color:var(--ink)">${esc(greeting())}</p>`}
${typeof homeDays === "function" ? homeDays() : ""}
${personalizeNudge()}
${installTip()}
<div class="card composer">
  <span style="font-size:17px;font-weight:600;color:var(--ink)">What’s on your mind and heart today?</span>
  <a href="#write" class="fakein" aria-label="Start a new entry"><span class="sp">Tell me about your day, a gratitude, a challenge, what’s ahead. Ask anything about your life, the Qur’an or the book <i>Entrusted</i>.</span><span class="go" aria-hidden="true">${svg("send", 20, 2.2)}</span></a>
  <div class="chips">${identityEntry() ? "" : `<button class="chip gold" data-act="who">Who am I?</button>`}${starterChips(true)}</div>
</div>
${typeof homeRecs === "function" ? homeRecs() : ""}
${pins.length ? `<section class="home-list" aria-label="Pinned"><p class="kick" style="margin:2px 0 6px;display:flex;align-items:center;gap:6px">${svg("tack", 13)} Pinned</p>${pins.map(entryRow).join("")}</section>` : ""}
${homeTasks()}
${homeActions(ints)}
${homeList(ents, pins)}
<div class="row" id="home-share">${shareButton("invite", "Share Entrusted with someone")}</div>`;
}
function entryRow(e) {
  const d = new Date(e.created);
  const kind = isJournal(e) ? "Journal entry" : KIND[e.kind] || "Journal";
  const kc = kind === "Asked" || e.kind === "identity" ? "gold" : "";
  return swipeRow(e.id, `<a class="tl" href="#entry-${e.id}">
  <span class="d"><b>${d.getDate()}</b><span>${d.toLocaleDateString(undefined, { weekday: "short" }).toUpperCase()}</span></span>
  <span style="flex:1;display:flex;flex-direction:column;gap:5px">
    <span class="chips"><span class="chip ${kc}" style="min-height:24px;padding:2px 10px;font-size:12px">${kind}</span>${e.pinned ? `<span class="chip out" style="min-height:24px;padding:2px 8px;font-size:12px" aria-label="Pinned">${svg("tack", 12)}</span>` : ""}${e.saved ? `<span class="chip out" style="min-height:24px;padding:2px 8px;font-size:12px" aria-label="Saved for later">${svg("bookmark", 12)}</span>` : ""}${(e.themes || []).slice(0, 2).map(t => `<span class="chip out" style="min-height:24px;padding:2px 10px;font-size:12px">${esc(t)}</span>`).join("")}</span>
    <span class="t">${esc(e.title || firstWords(e.text))}</span>
    <span class="p">${esc(e.text)}</span>
    ${e.status === "reading" ? `<span class="rf dots">Your Companion is reading</span>` : e.reflected ? `<span class="rf">${svg("leaf", 13)} Reflected with your Companion</span>` : ""}
  </span></a>`);
}

function viewWrite() {
  return `<div class="row" style="align-items:center"><p class="note sp" style="text-align:left">${esc(fmtDate(Date.now()))} · ${esc(fmtTime(Date.now()))}</p>${S.draftKind === "tasks" ? `<span class="chip gold">${svg("check", 13, 2.4)} Tasks</span>` : S.draftKind === "local" ? `<span class="chip gold">${svg("people", 13)} Community</span>` : S.draftKind === "give" ? `<span class="chip gold">${svg("heart", 13)} Giving</span>` : S.draftKind === "prayer" ? `<span class="chip gold" id="w-prayer-kind">${svg("bulb", 13)} A prayer to God</span><button class="chip out" data-act="prayer-off">Not a prayer</button>` : `<button class="chip${S.draftKind === "journal" ? " gold" : " out"}" data-act="kind-journal" aria-pressed="${S.draftKind === "journal" ? "true" : "false"}">${S.draftKind === "journal" ? svg("check", 13, 2.4) : svg("edit", 13)} Journal entry</button>`}</div>
${S.draftKind === "journal" ? `<p class="muted small">Start with your day. Gratitude, self-awareness, character and your tasks follow, one step at a time.</p>` : ""}
${S.draftKind === "prayer" && typeof prayerNote === "function" ? prayerNote() : ""}
${S.wctx ? `<div class="soft row" style="align-items:flex-start"><div class="sp"><p class="kick" style="color:var(--ol800)">Reflecting on</p><p class="serif" style="font-size:19px;color:var(--ink);margin-top:4px">${esc(S.wctx.label)}</p>${S.wctx.text ? `<p class="small" style="margin-top:4px">${esc(String(S.wctx.text).slice(0, 260))}${String(S.wctx.text).length > 260 ? "…" : ""}</p>` : ""}</div><button class="ib sm" data-act="wctx-clear" aria-label="Write without this context">${svg("x", 16)}</button></div>` : ""}
${typeof writeMedia === "function" ? writeMedia() : ""}
${S.draftPrompt ? `<div class="soft"><p class="kick" style="color:var(--ol800)">Writing about</p><p class="serif" style="font-size:19px;color:var(--ink);margin-top:4px">${esc(S.draftPrompt)}</p></div>` : ""}
<label for="w-text" class="serif" style="font-size:23px;color:var(--ink)">${S.draftKind === "tasks" ? "What do you need to do?" : S.draftKind === "local" ? "What are you looking for near you?" : S.draftKind === "give" ? "Where would you like to give?" : S.draftKind === "prayer" ? "What would you like to say to God?" : "What’s on your mind and heart today?"}</label>
${S.draftKind === "local" ? `<p class="muted small">Change the question in any way you like, then send it. The answer comes from a search of the web, with a map and the details of each place.</p>` : ""}
${S.draftKind === "give" ? `<p class="muted small">Change the question in any way you like, then send it. The answer lists your own place of worship, others near you from the app’s directory, and campaigns on LaunchGood. Name a cause and it will look for that.</p>` : ""}
${S.draftKind === "tasks" ? `<p class="muted small">One task on each line. Under a task you can write more about it. If you also write about your day, your Companion starts a journal entry with these tasks already in it.</p>` : ""}
<div class="cbox">
  <textarea id="w-text" placeholder="${S.draftKind === "tasks" ? "1. Your first task" : S.draftKind === "prayer" ? "Speak to Him in your own words. Thank Him, ask Him, tell Him what you carry." : "Write freely. Your day, something you’re grateful for, a challenge, something you noticed in yourself, what’s ahead, or a question for your Companion."}">${esc(S.draft)}</textarea>
  ${photoPending()}${typeof linkPending === "function" ? linkPending() : ""}
  ${S.draftFolder && fGet(S.draftFolder) ? `<span class="chip out cfold">${svg("folder", 13)} ${esc(fGet(S.draftFolder).name)}<button type="button" data-act="f-draft-clear" aria-label="Don’t file this entry" style="border:0;background:none;color:inherit;padding:0 0 0 2px;display:inline-flex">${svg("x", 13, 2.2)}</button></span>` : ""}
  <div class="cbar" role="toolbar" aria-label="Add to your entry">${photoAddButton()}${typeof linkAddButton === "function" ? linkAddButton() : ""}<button type="button" class="fb" data-act="f-file" data-draft="1" aria-label="File this entry in a folder" title="File in a folder" aria-pressed="${S.draftFolder && fGet(S.draftFolder) ? "true" : "false"}">${svg("folder", 21)}</button>${fmtButtons("w-text")}
    ${S.dict ? `<button type="button" class="fb" id="mic" data-act="mic" aria-label="${S.listening ? "Stop dictation" : "Dictate"}" aria-pressed="${S.listening ? "true" : "false"}" style="margin-left:auto">${svg(S.listening ? "stop" : "mic", 21)}</button>` : ""}
    <button class="send" data-act="save" aria-label="Send"${S.dict ? ' style="margin-left:4px"' : ""}>${svg("send", 20, 2)}</button></div>
</div>
<p id="mic-partial" class="muted" aria-live="polite"></p>
<div${S.draftKind === "tasks" || S.draftKind === "local" || S.draftKind === "give" ? " hidden" : ""}><p class="kick" style="color:var(--muted);margin-bottom:8px">Need a starting point?</p>
${S.wctx && S.wctx.prompts ? `<div class="chips" style="margin-bottom:8px">${S.wctx.prompts.map(p => `<button class="chip gold" data-act="wctx-prompt" data-p="${esc(p)}">${esc(p.replace(/[:\s]+$/, ""))}</button>`).join("")}</div>` : ""}
<div class="chips">${starterChips(false)}</div></div>
<p class="note" style="text-align:left;display:flex;align-items:center;gap:6px">${svg("lock", 14)} ${window.APP_PLATFORM ? `<span id="w-priv">Not shown to other members. During this early test the Entrusted team can view it. <a class="vref" href="#terms" style="white-space:normal">Who can see what</a></span>` : "Private to you"}</p>`; /* Dec 24 2026: the line under the box now says what the welcome and the Profile already say (the live app only) */
}

function viewEntry(e) {
  const busy = S.busy[e.id];
  const thread = (e.thread || []).filter(m => !m.syn);
  let comp = "";
  if (e.status === "reading") comp = bubble(`<p class="dots">Your Companion is reading</p>`);
  else if (e.status === "kept" && typeof prayerKept === "function") comp = prayerKept(e);
  else if (e.status === "nocomp") comp = e.mode === "prayer" && typeof prayerKept === "function" ? prayerKept(e) : `<p class="note">The Companion isn’t available here. Your entry is saved.</p>`;
  else if (e.status === "error") comp = `${bubble(`<p>${esc(e.err || "The Companion couldn’t read this just now.")}</p>`)}<button class="btn sec" data-act="retry" data-id="${e.id}">Try again</button>`;
  else if (e.status === "ready") {
    if (e.auto || e.kind === "identity") comp = "";
    else if (e.kind === "crisis") comp = bubble(`<p>${esc(e.ack)}</p>`) + careCard();
    else comp = bubble(`<p>${esc(e.ack)}</p>${e.offer && !e.reflection && !thread.length ? `<p style="font-weight:600;color:var(--ink)">${esc(e.offer)}</p>` : ""}`);
    const fresh = !e.reflection && !thread.length && !busy && !e.dismissed && e.kind !== "crisis";
    if (fresh && e.mode === "prayer") comp += `<div style="display:flex;flex-direction:column;gap:8px"><button class="btn" data-act="reflect" data-id="${e.id}">Reflect with me on what I brought</button><button class="btn ghost" data-act="later" data-id="${e.id}">Not now, just keep it</button></div>`;
    else if (fresh && !isJournal(e)) {
      const q = e.kind === "question" || e.kind === "journal_with_question";
      comp += `<div style="display:flex;flex-direction:column;gap:8px">
      ${q ? `<button class="btn" data-act="answer" data-id="${e.id}">Yes, answer my question</button>` : ""}
      <button class="btn${q ? " sec" : ""}" data-act="reflect" data-id="${e.id}">Yes, reflect with me</button>
      <button class="btn sec" data-act="plan" data-id="${e.id}">Help me plan tomorrow</button>
      ${e.kind === "journal" || e.kind === "journal_with_question" ? `<button class="btn sec" data-act="journal-mode" data-id="${e.id}">${svg("check", 15, 2.2)} Continue as a journal entry</button>` : ""}
      <button class="btn ghost" data-act="later" data-id="${e.id}">Not now, just keep it</button></div>`;
    }
  }
  const r = e.reflection;
  /* the conversation in the order it happened: what was said before the reflection, the reflection and its steps, then what followed */
  const msgHTML = m => m.role === "user" ? userBubble(e, m, m === lastUserMsg(e)) : (x => bubble(`${typeof localMap === "function" ? localMap(e, m) : ""}<div class="ans">${ansHTML(x.body, e, m)}</div>${tagChips(x.tags)}${typeof localCards === "function" ? localCards(e, m) : ""}`) + msgBar(e, m))(splitTags(m.content));
  /* every reflection or plan stays where it was offered; a new one is added at the end, never in place of an earlier one */
  const line = thread.map(m => ({ m }));
  for (const x of [...(e.refls || []).map(o => ({ o })), ...(r ? [{ cur: 1 }] : [])]) {
    const at = x.cur ? r.at : x.o.reflection && x.o.reflection.at; let i = 0;
    if (at) line.forEach((y, k) => { const t = y.m ? y.m.t : y.at; if (t && t < at) i = k + 1; });
    else { while (i < line.length && !line[i].m) i++; }
    line.splice(i, 0, { ...x, at });
  }
  const lastItem = line[line.length - 1], lastMode = lastItem && !lastItem.m ? ((lastItem.cur ? r : lastItem.o.reflection).mode || "reflect") : "";
  const canAsk = e.status === "ready" && S.sample && !busy && e.mode !== "local" && e.mode !== "give" && e.kind !== "identity" && e.kind !== "crisis" && !isJournal(e) && !(S.edit && S.edit.id === e.id) && (r || thread.some(m => m.role === "assistant"));
  return `${sessionNotes(e)}${e.kind === "identity" ? identityHeader(e) : `<article class="card" style="display:flex;flex-direction:column;gap:8px">
  <div class="row" id="en-top" style="align-items:center;gap:4px;flex-wrap:wrap"><p class="note sp" style="text-align:left;min-width:96px">${esc(new Date(e.created).toLocaleDateString(undefined, { month: "short", day: "numeric" }))} · ${esc(fmtTime(e.created))}${e.archived ? " · Archived" : ""}</p><span class="row enicons" id="en-icons" style="gap:2px;flex:none;margin-left:auto">${entryIcons(e)}<button class="ib sm" data-act="c-more" data-id="${e.id}" aria-label="Rename, file, share, archive or delete this chat">${svg("dots", 18)}</button></span></div>
  ${e.sharedPost && typeof socApi === "function" && socApi() ? `<a class="small vref" id="en-shared" href="#post-${esc(e.sharedPost)}" style="color:var(--ol800);align-self:flex-start">${svg("pulse", 13)} On my page · see how it is doing</a>` : ""}
  ${ctxBack(e)}
  ${typeof entryMedia === "function" ? entryMedia(e) : ""}
  ${e.mode === "prayer" ? `<p class="kick" id="en-prayer" style="margin:0;color:var(--gold)">A prayer · written to God</p>` : ""}${e.prompt ? `<p class="serif" style="font-size:17px;color:var(--ol800)">${esc(e.prompt)}</p>` : ""}
  ${entryBody(e)}
  ${photoStrip(e)}${typeof elStrip === "function" ? elStrip(e) : ""}
  ${(e.themes || []).length ? `<div class="chips">${e.themes.map(t => `<span class="chip">${esc(t)}</span>`).join("")}</div>` : ""}
  ${entryTools(e)}
</article>`}
${tasksCard(e)}
${comp}
${line.map(x => x.m ? msgHTML(x.m) : x.cur ? reflectionHTML(e) : reflectionHTML(e, x.o, (e.refls || []).indexOf(x.o))).join("")}
${busy === "reflect" ? bubble(`<p class="dots">Reflecting with you</p>`) : ""}
${canAsk ? `<div class="chips" id="ask-next" style="margin-left:40px">${lastMode === "reflect" ? "" : `<button class="chip" data-act="reflect" data-id="${e.id}">${svg("leaf", 13)} Reflect with me</button>`}${lastMode === "plan" ? "" : `<button class="chip" data-act="plan" data-id="${e.id}">${svg("check", 13, 2.2)} Help me plan a faithful step</button>`}</div>` : ""}
${busy === "chat" ? bubble(`<div class="ans" id="stream">${S.streaming && S.streaming.text ? ansHTML(splitTags(S.streaming.text).body) : `<p class="dots">${e.mode === "local" ? "Searching near you" : e.mode === "give" ? "Looking for places and campaigns to give to" : "Thinking"}</p>`}</div>`) : ""}
${e.kind === "identity" && !thread.some(m => m.role === "user") && !busy && S.sample ? `<div class="chips" style="margin-left:40px">${["I’d say my job or my title", "A father, a mother, a husband, a wife", "Honestly, I don’t know", "I’m not sure who I am anymore"].map(p => `<button class="chip" data-act="id-quick" data-id="${e.id}" data-p="${esc(p)}">${esc(p)}</button>`).join("")}</div>` : ""}
${isJournal(e) && (e.status === "ready" || e.status === "nocomp") ? journalBar(e) : ""}
${e.status === "ready" && S.sample && !(S.jstep && S.jstep.id === e.id) && !(S.edit && S.edit.id === e.id) && (r || thread.length || e.dismissed || e.kind === "crisis" || isJournal(e)) ? `<div style="height:70px"></div><form class="reply" data-id="${e.id}" onsubmit="return false">
  <label for="r-text" style="position:absolute;left:-9999px">Message your Companion</label>
  <textarea id="r-text" rows="1" placeholder="${isJournal(e) ? "Write more, or ask your Companion…" : thread.length || r ? "Keep talking…" : "Talk it through…"}"></textarea>
  ${busy === "chat" ? `<button class="send" type="button" data-act="stop" aria-label="Stop">${svg("stop")}</button>` : `<button class="send" type="button" data-act="send" data-id="${e.id}" aria-label="Send">${svg("send", 20, 2)}</button>`}
</form>` : ""}
${chatNote()}
<button class="btn ghost small" data-act="delete-entry" data-id="${e.id}" style="margin-top:8px">${S.confirmDel === e.id ? "Tap again to delete this entry" : "Delete entry"}</button>`;
}
const bubble = inner => `<div class="comp"><span class="av-c" aria-hidden="true">${svg("leaf", 16)}</span><div class="bubble" style="flex:1">${inner}</div></div>`;
function careCard() {
  return `<div class="card" style="border-color:var(--gold)"><p class="kick">Please reach someone now</p>
  <p style="margin-top:6px">In the US, call or text <b>988</b> (Suicide &amp; Crisis Lifeline). If you are elsewhere, call your local emergency number or crisis line. If you are in danger right now, call emergency services.</p>
  <p class="muted" style="margin-top:8px">${esc(CARE.text)}</p></div>`;
}
function reflectionHTML(e, old, oi) {
  const r = old ? old.reflection : e.reflection; const steps = (old ? old.steps : e.steps) || []; const picked = steps.filter(s => s.picked).length; const added = old ? old.added : e.added; const dat = `data-id="${e.id}"${old ? ` data-o="${oi}"` : ""}`;
  return `${bubble(`
  ${r.notice ? `<p>${esc(r.notice)}</p>` : ""}
  ${r.pull ? `<p>${esc(r.pull)}</p>` : ""}
  ${r.verse ? `<blockquote class="verse" style="margin:0"><q>${esc(r.verse.text)}</q><cite><button class="vref" data-act="verse" data-r="${esc(r.verse.ref)}">Qur’an ${esc(r.verse.ref)}</button>${r.verse.src === "Saheeh International" ? " · Saheeh International" : ""}</cite></blockquote>` : ""}
  ${r.bible ? `<blockquote class="verse" style="margin:0"><q>${esc(r.bible.text)}</q><cite>${esc(r.bible.ref)} · World English Bible</cite></blockquote>` : ""}
  ${r.identity ? `<p>${esc(r.identity)}</p>` : ""}
  ${r.hadith ? `<blockquote class="hadith" style="margin:0"><span class="lab">${/Nahj|al-Kāfī/.test(r.hadith.ref) ? "IMAM ʿALĪ" : "THE PROPHET ﷺ"}</span><q>${esc(r.hadith.text)}</q><cite>${esc(r.hadith.ref)}</cite></blockquote>` : ""}
  ${r.witness ? `<p class="muted">${esc(r.witness)}</p>` : ""}
  ${r.remember ? `<div class="soft"><p class="kick" style="color:var(--ol800)">Words to carry</p><p style="margin-top:4px">${esc(r.remember)}</p></div>` : ""}
  ${r.virtue && VIRT.find(x => x.n === r.virtue) ? (vv => `<a class="chip gold" href="#virtue-${vv.n}" style="align-self:flex-start;text-decoration:none">The virtue this forms: ${esc(vv.en)} · ${esc(vv.ar)}</a>`)(VIRT.find(x => x.n === r.virtue)) : ""}`)}
${steps.length ? `<section style="display:flex;flex-direction:column;gap:8px"><h2>Choose a faithful response</h2>
  <p class="muted">None of these earn your worth. They express it.</p>
  ${steps.map((s, i) => `<button class="step" role="checkbox" aria-checked="${s.picked}" data-act="pick" ${dat} data-i="${i}" ${added ? "disabled" : ""}>
    <span class="ck">${s.picked ? svg("check", 15, 2.6) : ""}</span>
    <span><span class="kick" style="display:block">${esc(s.kind)}</span><span style="display:block;margin-top:2px">${esc(s.text)}</span></span></button>`).join("")}
  ${added ? `<p class="note">${old ? "Added to your actions." : "Added to tomorrow’s actions. They’ll be waiting on your Chat screen, and under Practices, in Actions."} <a class="vref" href="#practices-actions">See my actions</a></p>` : `<button class="btn" data-act="addsteps" ${dat} ${picked ? "" : "disabled"}>${picked ? `Add ${picked} to tomorrow’s actions` : "Choose one or more"}</button>`}
</section>` : ""}
<p class="serif" style="text-align:center;font-style:italic;font-size:19px;color:var(--ink)">${esc(r.release || "In His name. Carry the trust. Release the rest.")}</p>
${old ? "" : msgBar(e, reflMsg(e))}`;
}

function viewBook() {
  const seen = S.profile.seen || {};
  return `${BOOK_SEG("book")}<div class="card" id="b-intro">
  <p>Read or listen to <i>Entrusted: A Journey and Guide to Faithful Living</i>. Reflect with us for 10 days. Each session is less than an hour, ending with a verse to hold, a few honest questions, and one small practice.</p>
  <p class="muted small" style="margin-top:8px">${svg("play", 12, 2)} Open a day and tap any chapter to listen in the app.</p></div>
  ${typeof bookAskCard === "function" ? bookAskCard() : ""}
  ${DAYS.map(d => `<a class="day${seen[d.day] ? " seen" : ""}" href="#day-${d.day}"><span class="n">${seen[d.day] ? svg("check", 16, 2.4) : d.day}</span>
  <span class="sp"><span style="display:block;font-weight:600;color:var(--ink)">${esc(d.title)}</span><span class="muted small">Day ${d.day} · Listen ${esc(d.listen || "")}</span></span>${svg("chev", 18)}</a>`).join("")}
  <section class="card" style="padding-top:6px;padding-bottom:6px">${tvHelp(null, 0)}</section>
  <p class="note">Missed a day? Return is the practice. Pick up where you are.</p>`;
}
const YT = Object.fromEntries(DAYS.filter(d => d.video).map(d => [d.day, d.video])); /* day → its recording in the "Entrusted Book" playlist (src/build_days.py) */
const ytLink = (day, start) => { const id = YT[day]; if (!id) return ""; const [m, sec] = String(start).split(":").map(Number); return `https://www.youtube.com/watch?v=${id}&t=${(m || 0) * 60 + (sec || 0)}s`; };
const CHAP = (() => { const m = {}; for (const d of DAYS) for (const g of d.segments || []) { const x = String(g.title).replace(/\\/g, "").match(/^Chapter (\d+):\s*(.+)$/); if (x) m[+x[1]] = { n: +x[1], t: x[2].trim(), day: d.day, start: g.start }; } return m; })();
function chapterLinks(loc) { const seen = new Set(), out = []; for (const x of String(loc || "").matchAll(/\bCh(?:apter)?\.?\s*(\d{1,2})\b/g)) { const n = +x[1]; if (!seen.has(n) && CHAP[n]) { seen.add(n); out.push(CHAP[n]); } } return out; }
function viewDay(d) {
  const next = DAYS.find(x => x.day === d.day + 1);
  const verse = d.verse_ref ? `<blockquote class="verse" style="margin:0"><q>${esc(d.verse_text.replace(/^“|”$/g, ""))}</q><cite>${esc(d.verse_ref)} · Hold this verse</cite></blockquote>` : `<p class="serif" style="font-size:20px;color:var(--ink)">${esc(d.verse_text)}</p>`;
  const prev = DAYS.find(x => x.day === d.day - 1);
  const arrows = `<div class="row daynav">${prev ? `<a class="btn ghost sp" href="#day-${prev.day}" aria-label="Go to Day ${prev.day}, ${esc(prev.title)}">← Day ${prev.day}</a>` : `<a class="btn ghost sp" href="#book">← Journey</a>`}${next ? `<a class="btn ghost sp" href="#day-${next.day}" aria-label="Go to Day ${next.day}, ${esc(next.title)}">Day ${next.day} →</a>` : `<span class="sp"></span>`}</div>`;
  return `${arrows}<div class="rd-grid"><div class="rd-main"><div class="card" style="display:flex;flex-direction:column;gap:10px">
  <p class="kick">Day ${d.day}</p><h3>${esc(d.title)}</h3><p class="muted">Listen ${esc(d.listen || "")} · normal speed; discussion time is extra.</p>
  ${YT[d.day] ? dayAudio(d) : `<div>${d.segments.map(s => `<div class="seg"><time>${esc(s.start)}</time><span class="sp">${esc(s.title.replace(/\\/g, ""))}</span><span class="muted">${esc(s.length)}</span></div>`).join("")}</div>`}</div>
  ${d.before_you_begin ? `<div class="soft"><p class="kick" style="color:var(--ol800)">Before you begin</p><p style="margin-top:6px">${esc(d.before_you_begin)}</p></div>` : ""}
  <section class="card"><p class="kick">Carry these lessons</p>${d.lessons.map(l => `<div class="lesson"><b>${esc(l.title)}.</b> ${esc(l.text)}</div>`).join("")}</section>
  ${typeof dayWords === "function" ? dayWords(d.day) : ""}
  ${verse}</div><div class="rd-side">
  <section class="card" style="display:flex;flex-direction:column;gap:10px"><p class="kick">Ask yourself</p>
  ${d.questions.map(q => `<div class="row" style="align-items:flex-start"><p class="sp">${esc(q)}</p><button class="mini" data-act="writeprompt" data-p="${esc(q)}">Write</button></div>`).join("")}</section>
  <div class="soft fcol" id="day-practice" style="gap:8px"><p class="kick" style="color:var(--ol800)">Practice today</p><p>${esc(d.practice)}</p>
    ${d.prompt ? `<p class="muted small">In the Companion, you could begin with: “${esc(d.prompt)}”</p><button class="btn sec" id="day-prompt" data-act="writeprompt" data-p="${esc(d.prompt + " ")}">${svg("chat", 16)} Reflect with your Companion</button>` : ""}
    ${d.day === 6 ? `<div class="chips"><a class="chip" href="#community-find">${svg("people", 13)} Find a local gathering</a><a class="chip" href="#community-give">${svg("heart", 13)} Find a cause to support</a></div>` : ""}</div>
  ${d.after ? `<section class="card fcol" id="day-after" style="gap:8px"><p class="kick">After the ten days</p><p>${esc(d.after.charAt(0).toUpperCase() + d.after.slice(1))}</p>
    <div class="chips"><a class="chip" href="#truths-listen">${svg("play", 13)} The Seven Truths and Declaration</a><a class="chip" href="#pl-closing">${svg("play", 13)} The Closing Prayer</a><a class="chip" href="#truths">${svg("scroll", 13)} Sign the Declaration</a></div></section>` : ""}
  ${typeof dayHeart === "function" ? dayHeart(d) : ""}
  ${typeof tfDayTalks === "function" ? tfDayTalks(d.day) : ""}
  ${typeof heartFor === "function" ? heartFor("day", +d.day) : ""}
  ${typeof hadBlock === "function" ? hadBlock("chapter", Object.values(CHAP).filter(c => c.day === d.day).map(c => c.n), "Hadith in this day’s chapters, in Sunni and Shia sources") : ""}
  ${typeof dayRefs === "function" ? dayRefs(d.day) : ""}
  ${next ? `<a class="btn sec" href="#day-${next.day}">Next: Day ${next.day} · ${esc(next.title)}</a>` : `<a class="btn sec" href="#virtues">Continue with the Entrusted Virtues</a>`}</div></div>`;
}

const VSTEPS = ["Recognize", "Receive", "Respond", "Release", "Return"];
const VIDMAP = { 4: 3, 5: 4, 6: 5, 7: 6, 8: 7, 9: 8, 10: 9, 11: 10, 12: 13, 13: 14, 14: 15, 15: 16, 16: 17, 17: 18, 18: 19, 19: 20, 20: 21, 21: 22, 22: 23, 23: 24, 24: 25 };
function vseenNow() {
  const p = S.profile || {};
  if (p.vseen && !p.vids2) { const o = {}; for (const [k, d] of Object.entries(p.vseen)) { const n = VIDMAP[k] || k; if (!o[n] || d < o[n]) o[n] = d; } p.vseen = o; p.vids2 = 1; Store.putProfile({ vseen: o, vids2: 1 }); }
  return p.vseen || {};
}
function lessonReading(v) {
  const l = v.lesson, m = l.mine, seen = vseenNow()[v.n];
  return `<article class="card reading" style="display:flex;flex-direction:column;gap:10px"><p class="kick">Virtue Reading and Reflections</p>
    <p class="muted small">A lesson to study and return to. Read it slowly, practice it, and come back whenever you need it.${seen && seen !== today() ? " You first opened it on " + esc(new Date(seen + "T12:00:00").toLocaleDateString(undefined, { month: "long", day: "numeric" })) + "." : ""}</p>
    <p class="kick" style="color:var(--ol800);margin-top:6px">What God makes clear</p>${l.god.map(p => `<p>${rich(p)}</p>`).join("")}
    <p class="kick" style="color:var(--ol800);margin-top:10px">A life that shows it</p>
    <p class="muted small">From scripture and the lives of the prophets.</p>${l.life.map(p => `<p>${rich(p)}</p>`).join("")}
    ${m ? `<aside class="mine" aria-label="A personal reflection from the book Entrusted"><p class="kick">A personal reflection from the book <i>Entrusted</i></p>
      ${m.setup ? `<p class="muted small" style="font-style:italic">${esc(m.setup)}</p>` : ""}
      ${m.text.map(p => `<p>${rich(p)}</p>`).join("")}
      ${l.line ? `<p class="serif" style="font-size:19px;font-style:italic;color:var(--ink);margin-top:10px">${rich(l.line)}</p>` : ""}</aside>`
    : l.line ? `<p class="serif" style="font-size:20px;font-style:italic;color:var(--ink);text-align:center;margin-top:12px">${rich(l.line)}</p>` : ""}
    <p class="kick" style="color:var(--ol800);margin-top:10px">Wider wisdom</p><p>${rich(l.wisdom)}</p>
  </article>`;
}
const rich = p => refLinks(esc(p).replace(/\{\{(.+?)\}\}/g, "<b>$1</b>").replace(/\[\[(.+?)\]\]/g, '<b class="pw">$1</b>').replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/(^|[^*])\*([^*]+)\*/g, "$1<i>$2</i>"));
/* A verse named anywhere in the app opens in the Qur'an reader, at that verse, where it can be read line by line, heard,
   saved, reflected on, and followed to its tafsir (Ramsey, Dec 21 2026; it used to open in a small sheet over the page). */
function openVerse(ref) {
  const m = String(ref || "").match(/(\d{1,3}):(\d{1,3})/); if (!m) return;
  S.vsel = { s: +m[1], a: +m[2] }; const h = "#surah-" + m[1], vs = $("#vsheet"); if (vs) vs.remove();
  if (location.hash === h) { if (typeof scrollVerse === "function") scrollVerse(); } else location.hash = h;
}
const lines = t => String(t || "").split(/\n+/).map(x => x.trim()).filter(Boolean);
function viewVirtues() {
  if (!VIRT.length) return `<p class="muted dots">Opening the Forty Entrusted Virtues</p>`;
  const seen = vseenNow();
  const fams = [...new Set(VIRT.map(v => v.fam))];
  /* The card shows the virtue opened last (Ramsey, Dec 19 2026; it used to show the first one not yet opened).
     Accounts from before profile.vlast was kept: the one first opened most recently, the higher number on a tie. */
  const vl = S.profile.vlast, old = Object.entries(seen).sort((a, b) => (a[1] < b[1] ? 1 : a[1] > b[1] ? -1 : 0) || +b[0] - +a[0])[0];
  const last = (vl && VIRT.find(v => v.n === +vl.n)) || (old && VIRT.find(v => v.n === +old[0])) || null, cur = last || VIRT[0];
  const after = last ? VIRT.find(v => v.n === last.n + 1) : null;
  return `${typeof VIRT_SEG === "function" ? VIRT_SEG("virtues") : ""}
  <section class="card fcol" id="v-recent" style="gap:6px">
    <a href="#virtue-${cur.n}" style="display:flex;flex-direction:column;gap:6px;text-decoration:none;color:inherit">
    <p class="kick">${last ? "Your most recent virtue" : "Begin here"} · Virtue ${cur.n} of 40</p>
    <h3>${esc(cur.en)}</h3><p style="font-size:16px;color:var(--muted)">${esc(cur.ar)}</p>
    <p class="serif" style="font-size:19px;line-height:1.3;color:var(--ink)">${esc(cur.def)}</p>
    <span class="btn" style="margin-top:6px">${last ? "Return to this virtue" : "Open the first virtue"}</span></a>
    ${after ? `<a class="vref" href="#virtue-${after.n}" style="align-self:center;margin-top:6px;white-space:normal;text-align:center">Next · Virtue ${after.n} · ${esc(after.en)}</a>` : ""}</section>
  ${typeof soundCard === "function" ? soundCard("virtues") : ""}
  ${fams.map((f, fi) => `<section class="card"><p class="kick">Collection ${fi + 1}</p><h2 style="margin:2px 0 6px">${esc(f)}</h2>
    ${VIRT.filter(v => v.fam === f).map(v => `<a class="day${seen[v.n] ? " seen" : ""}" href="#virtue-${v.n}" style="border:0;border-top:1px solid var(--line);border-radius:0;padding:10px 2px">
      <span class="n">${seen[v.n] ? svg("check", 16, 2.4) : v.n}</span><span class="sp"><span style="display:block;font-weight:600;color:var(--ink)">${esc(v.en)}</span><span class="muted small">${esc(v.ar)}</span></span>${svg("chev", 18)}</a>`).join("")}</section>`).join("")}
  <p class="note">Hadith and Nahj al-Balāgha numbers in this database are still being checked against their editions.</p>`;
}
function viewVirtue(v) {
  const prev = VIRT.find(x => x.n === v.n - 1), next = VIRT.find(x => x.n === v.n + 1);
  const hadith = lines(v.hadith).map(h => { const ali = /Imam|Nahj|ʿAlī|al-Kāfī/.test(h); return `<blockquote class="hadith" style="margin:0"><span class="lab">${ali ? "IMAM ʿALĪ" : "THE PROPHET ﷺ"}</span><p style="margin-top:4px;color:var(--green);font-size:15px">${esc(h.replace(/^(Hadith|Imam ʿAlī, )\s*:?\s*/, ""))}</p></blockquote>`; }).join("");
  const body = [
    `<p class="serif" style="font-size:20px;line-height:1.3;color:var(--ink)">${esc(v.def)}</p>${v.lesson && (v.lesson.more || []).length ? v.lesson.more.map(p => `<p class="v-more">${esc(p)}</p>`).join("") : ""}
     ${v.shift ? `<div class="verse"><p class="kick" style="color:var(--gold)">From a monument to a trust</p>${v.shift.split(/\n\n+/).map(p => `<p style="margin-top:8px">${refLinks(esc(p))}</p>`).join("")}${v.shiftsrc ? `<p class="muted small" style="margin-top:8px">${esc(v.shiftsrc)}</p>` : ""}</div>` : ""}
     <div class="soft"><p class="kick" style="color:var(--ol800)">Watch for the counterfeit</p><p style="margin-top:4px">${esc(v.counterfeit)}</p></div>
     <p class="muted"><b style="color:var(--ink)">Its opposite.</b> ${esc(v.opposite)}</p>`,
    `<div class="verse"><p class="kick" style="color:var(--gold)">From the Qur’an · ${esc(v.verses)}</p><p class="serif" style="font-size:18px;line-height:1.35;color:var(--ink);margin-top:6px">${esc(v.quran)}</p></div>
     ${v.lesson ? `<p class="muted small">The stories that show it are in the reading.</p>` : `${hadith}
     <p><b style="color:var(--ink)">A life that shows it.</b> ${esc(v.life)}</p>`}`,
    `<div class="soft"><p class="kick" style="color:var(--ol800)">One practice</p><p style="font-size:17px;margin-top:4px">${esc(v.practice)}</p></div>
     <p class="muted"><b style="color:var(--ink)">A regulating practice.</b> ${esc(v.regulate)}</p>`,
    `<p class="serif" style="font-size:19px;line-height:1.3;color:var(--ink)">${esc(v.reframe)}</p>
     <p class="muted"><b style="color:var(--ink)">The heart.</b> ${esc(v.chamber)}</p>
     <p class="serif" style="font-size:18px;font-style:italic;color:var(--ol800)">In His name. Carry the trust. Release the rest.</p>`,
    `<p>Tonight, write one honest line: where did ${esc(v.en.toLowerCase())} appear, where did I resist, what needs repair?</p>
     <p class="serif" style="font-size:20px;color:var(--ink)">${esc(v.question)}</p>
     <button class="btn" data-act="writeprompt" data-p="${esc(v.en + " (" + v.ar + "): " + v.question)}">Write tonight’s line</button>`
  ];
  return `<div class="rd-grid"><div class="rd-side"><article class="card" style="display:flex;flex-direction:column;gap:12px">
    <div><p class="kick">Virtue ${v.n} of 40 · ${esc(v.fam)}</p><h3 style="margin-top:4px">${esc(v.en)}</h3><p class="muted" style="font-size:16px">${esc(v.ar)}</p></div>
    ${VSTEPS.map((s, i) => `<section class="rstep" aria-label="${s}"><p class="rk"><span class="rn">${i + 1}</span>${s}</p><div style="display:flex;flex-direction:column;gap:10px">${body[i]}</div></section>`).join("")}
  </article></div><div class="rd-main">
  ${v.lesson ? lessonReading(v) : (v.exp || []).length ? `<article class="card reading" style="display:flex;flex-direction:column;gap:10px"><p class="kick">Virtue Reading and Reflections</p>
    ${v.exp.map(x => `${x.title ? `<h2>${esc(x.title)}</h2>` : ""}
      ${x.god.length ? `<p class="kick" style="color:var(--ol800);margin-top:6px">What God makes clear</p>${x.god.map(p => `<p>${rich(p)}</p>`).join("")}` : ""}
      ${x.life.length ? `<p class="kick" style="color:var(--ol800);margin-top:10px">The life that shows it</p>${x.life.map(p => `<p>${rich(p)}</p>`).join("")}` : ""}
      ${x.land.map(l => `<p class="serif" style="font-size:20px;font-style:italic;color:var(--ink);text-align:center;margin-top:12px">${esc(l)}</p>`).join("")}`).join("")}
  </article>` : ""}
  ${typeof virtueConnect === "function" ? virtueConnect(v) : ""}
  ${typeof virtueDiseases === "function" ? virtueDiseases(v) : ""}
  ${typeof tfVirtueTalks === "function" ? tfVirtueTalks(v.n) : ""}
  ${typeof heartFor === "function" ? heartFor("virtue", v.n) : ""}
  ${typeof hadBlock === "function" ? hadBlock("virtue", v.n) : ""}
  ${typeof virtueRefs === "function" ? virtueRefs(v) : ""}
  ${virtueExtras(v)}
  ${(() => { const cs = (v.watch || []).map(w => ({ ...CHAP[w.n], sec: w.sec, q: w.q })).filter(c => c.n && ytLink(c.day, c.start)); return cs.length ? `<article class="card" style="display:flex;flex-direction:column;gap:4px"><p class="kick">Watch for it in the book</p>
    <div>${cs.map(c => `<details class="wch"><summary class="seg" style="align-items:center;cursor:pointer;list-style:none"><span class="sp"><b style="font-weight:600;color:var(--ink)">Chapter ${c.n}</b> · ${esc(c.t)}${c.sec ? `<span class="muted small" style="display:block">${esc(c.sec)}</span>` : ""}</span><span class="muted small">Day ${c.day}</span><span class="chev" aria-hidden="true">${svg("chev", 14)}</span></summary>
      <div class="reading" style="display:flex;flex-direction:column;gap:10px;padding:4px 0 14px">${c.q.map(q => `<blockquote style="margin:0;padding-left:12px;border-left:2px solid var(--ol100)"><p>${rich(q)}</p></blockquote>`).join("")}
      <button class="btn sec" data-act="listen-at" data-d="${c.day}" data-t="${secs(c.start)}" style="align-self:flex-start;width:auto">${svg("play", 14)} Listen to Chapter ${c.n} · Day ${c.day}, ${esc(c.start)}</button></div></details>`).join("")}</div></article>` : ""; })()}
  ${typeof virtueDeeper === "function" ? virtueDeeper(v) : ""}
  <div class="row">${prev ? `<a class="btn sec" style="flex:1" href="#virtue-${prev.n}">${svg("back", 16)} ${esc(prev.en)}</a>` : ""}${next ? `<a class="btn sec" style="flex:1" href="#virtue-${next.n}">${esc(next.en)} ${svg("chev", 16)}</a>` : ""}</div></div></div>`;
}

const DECL_OPEN = ["Bismillāh al-Raḥmān al-Raḥīm. In the name of God — the Most Compassionate, the Most Merciful.", "I declare my intent to live entrusted to God, in His name. Bismillāh.", "Life is a trust from God, not a verdict. I do not need life to prove who I am. I need to faithfully respond to the life God has entrusted to me."];
const DECL_CLOSE = ["I keep prayer close. As long as I’m still able to pray, I’m okay. I pray to return to Him with a sound heart.", "In God’s name, I accept this trust and release the rest to Him. I trust in God, and to Him I will return.", "Bismillāh. May God be pleased with my effort and guide me along the straight path.", "Today, I choose to live entrusted to God."];
/* From the book's appendix: "What the Entrusted Living Declaration Means" and "Interfaith Invitation". */
const DECL_MEANS = `<div class="soft fcol" style="gap:8px"><p class="kick" style="color:var(--ol800)">What signing means</p>
  <p>This declaration is a personal letter of intention. It is not a religious vow, a new creed, a binding oath, or a contract through which you earn God’s favor. It asks for no promise of perfection and offers no guarantee of ease.</p>
  <p class="serif" style="font-size:18px;color:var(--ink)"><i>This is not a contract to earn God’s reward. It is your intent to align with God’s reality.</i></p>
  <p>The Seven Truths are offered to every reader, whatever your faith. Calling them universal does not mean all faiths teach identical doctrines, and signing does not ask you to leave or change yours. It says that you hold these truths and intend to live by them before God. Read them alongside your own scripture, and carry into prayer only what you can honestly affirm.</p>
  <p>If you drift from these words, the answer is not shame. The answer is return.</p></div>`;
function viewTruths() {
  const start = new Date(new Date().getFullYear(), 0, 0); const doy = Math.floor((Date.now() - start) / 864e5); const t = TRUTHS[doy % 7];
  const signed = S.profile.signed;
  return `${BOOK_SEG("truths")}<article class="card" style="display:flex;flex-direction:column;gap:10px"><p class="kick" id="truths-today">Today’s truth · ${t.number} of 7</p>
  <p class="serif" style="font-size:28px;line-height:1.15;color:var(--ink)">${esc(t.title)}.</p><p class="muted">${esc(t.subtitle)}</p>
  <div class="row"><a class="btn sec sp" href="#truth-${t.number}">Learn this truth</a><button class="btn sec sp" data-act="writeprompt" data-p="${esc(t.title)}: where did I live this today, and where did I drift?">Reflect on it</button></div></article>
  ${typeof truthsRecCard === "function" ? truthsRecCard() : ""}
  <section class="card"><h2 style="margin-bottom:4px">The Seven Universal Truths of Entrusted Living</h2>
  <p class="muted small" style="margin-bottom:6px">Universal because they are offered to every reader, whatever your faith.</p>
  ${TRUTHS.map(x => `<a class="truth tl2" href="#truth-${x.number}"><span class="num">${x.number}</span><span class="sp"><span style="display:block;font-weight:600;color:var(--ink)">${esc(x.title)}</span><span class="muted small">${esc(x.subtitle)}</span></span>${svg("chev", 16)}</a>`).join("")}</section>
  <section class="card" style="display:flex;flex-direction:column;gap:10px"><h2>The Entrusted Living Declaration</h2>
  ${signed ? `<p>You signed the Declaration on <b>${esc(new Date(signed).toLocaleDateString(undefined, { month: "long", day: "numeric", year: "numeric" }))}</b>. Return to it whenever you need to remember.</p>` : `<p class="muted">Read it slowly. Sign it when you can honestly affirm it. It stays private to you.</p>`}
  ${signed ? `<details><summary style="cursor:pointer;font-weight:600;color:var(--ol800)">What signing means</summary><div style="margin-top:10px">${DECL_MEANS}</div></details>` : DECL_MEANS}
  <details><summary style="cursor:pointer;font-weight:600;color:var(--ol800)">Read the Declaration</summary>
    <div style="display:flex;flex-direction:column;gap:10px;margin-top:10px">${DECL_OPEN.map(l => `<p class="serif" style="font-size:18px">${esc(l)}</p>`).join("")}
    ${TRUTHS.map(x => `<p><b style="color:var(--ink)">${x.number}. ${esc(x.title)}.</b> ${esc(x.subtitle)}</p>`).join("")}
    ${DECL_CLOSE.map(l => `<p class="serif" style="font-size:18px">${esc(l)}</p>`).join("")}</div></details>
  ${signed ? "" : `<button class="btn" data-act="sign">Sign the Declaration</button>`}</section>`;
}

/* viewSearch and the search itself live in views_search.js */
function glossItem(g, open, bare) {
  return `<details class="res gl"${open ? " open" : ""}><summary>${bare ? "" : `<span class="k">${esc(g.s || g.g)}</span>`}<span class="t">${esc(g.t)}</span></summary>
  <p style="font-size:16px;line-height:1.6;margin-top:6px">${esc(g.d)}</p>
  <button class="chip" style="margin-top:8px" data-act="writeprompt" data-p="${esc("What does the book mean by “" + g.t + "”? ")}">Ask your Companion about this</button></details>`;
}
function viewGlossary(bare) {
  const groups = []; for (const g of GLOSS) { const k = g.g + (g.s ? " · " + g.s : ""); let x = groups.find(y => y[0] === k); if (!x) groups.push(x = [k, [], g.g]); x[1].push(g); }
  const first = new Set();
  return `${bare ? "" : `<p class="muted">The book’s key terms, Arabic words, and the people and sources it names. Tap a term to read it. You can also search for any term.</p>`}
  ${groups.map(([k, items, top]) => { const id = first.has(top) ? "" : ` id="gl-${esc(fold(top).replace(/[^a-z]+/g, "-"))}"`; first.add(top); return `<section${id}><h2 class="kick" style="color:var(--muted)">${esc(k)} · ${items.length}</h2>${items.map(g => glossItem(g, false, true)).join("")}</section>`; }).join("")}`;
}
function snip(t, ql) { const s = String(t); const i = s.toLowerCase().indexOf(ql); if (i < 0) return esc(s.slice(0, 120)); const a = Math.max(0, i - 50); return (a ? "…" : "") + esc(s.slice(a, i)) + "<mark>" + esc(s.slice(i, i + ql.length)) + "</mark>" + esc(s.slice(i + ql.length, i + ql.length + 70)) + "…"; }

function viewProfile() {
  const rem = S.entries.filter(e => e.title);
  return `${typeof profSeg === "function" ? profSeg("profile") : ""}${typeof mePicCard === "function" ? mePicCard(S.local ? esc(S.localMsg) : window.APP_PLATFORM ? "Your journal is saved to your account. This is an early test version: the Entrusted team can see what is saved here." : "Your journal is saved privately to your account. Nobody else who can open this app can read it, including its owner.") : `<div class="card"><h2>${esc(S.name || "Your profile")}</h2><p class="muted" style="margin-top:6px">${S.local ? esc(S.localMsg) : window.APP_PLATFORM ? "Your journal is saved to your account. This is an early test version: the Entrusted team can see what is saved here." : "Your journal is saved privately to your account. Nobody else who can open this app can read it, including its owner."}</p></div>`}${typeof prIsAdmin === "function" && prIsAdmin() && typeof brandWaiting === "function" ? `<section class="soft fcol" id="adm-tools" style="gap:8px"><p class="kick" style="color:var(--ol800)">Entrusted team</p><div class="row" style="gap:8px;flex-wrap:wrap"><a class="mini" href="#brand-review">${svg("image", 13)} Pictures and profile requests${brandWaiting().length ? " · " + brandWaiting().length : ""}</a><a class="mini" href="/admin.html" target="_blank" rel="noopener">The admin page</a></div></section>` : ""}
  ${profileCards("about")}
  ${whoCard()}
  ${profileCards("purpose")}
  ${profileCards("rest")}
  ${typeof dvCard === "function" ? dvCard() : ""}
  <section class="card fcol" id="ci-card" style="gap:8px"><h2>Instructions for your Companion</h2>
  <p class="muted" style="margin:0">In your own words, how should your Companion speak with you and relate to you? It reads this before every reply, with your faith, your “Who am I?” and your Entrusted purpose.</p>
  <textarea id="ci-text" class="fi" rows="5" maxlength="1500" placeholder="For example: Call me by my first name. Keep it short and practical. Be direct with me when I am avoiding something. Give me one verse, not five. Answer in English with the Arabic for prayers." aria-label="Your instructions for the Companion" style="min-height:120px;resize:vertical">${esc(persona().instr || "")}</textarea>
  <p class="muted small" style="margin:0">It shapes tone and emphasis. It does not change the Companion’s sources or its care for your safety.</p>
  <button class="btn sec" data-act="ci-save">Save my instructions</button></section>
  <section class="card"><h2>What the Companion remembers</h2>
  <p class="muted" style="margin:6px 0 4px">Before it answers, your Companion sees the titles and themes of your 15 most recent entries, and always your “Who am I?” conversation. Forget any of them here; the entry itself stays in your journal.</p>
  ${rem.length ? rem.slice(0, 30).map(e => `<div class="int"><span class="sp" style="${e.hidden ? "opacity:.5;text-decoration:line-through" : ""}">${esc(e.title)}${e.chamber ? ` <span class="muted small">· ${esc(e.chamber)}</span>` : ""}</span><button class="mini" data-act="${e.hidden ? "remember" : "forget"}" data-id="${e.id}">${e.hidden ? "Remember" : "Forget"}</button></div>`).join("") : `<p class="muted">Nothing yet.</p>`}</section>
  ${aboutAppCard()}
  <section class="soft"><p class="kick" style="color:var(--ol800)">A Word of Care</p><p style="margin-top:6px">${esc(CARE.text)}</p></section>
  ${inviteCard()}
  <section class="card" id="me-data" style="display:flex;flex-direction:column;gap:10px"><h2>Your data</h2>
  ${window.APP_PLATFORM ? `<a class="btn sec" id="me-privacy" href="#my-page-edit">${svg("lock", 16)} Privacy settings</a><p class="muted small" style="margin:-4px 0 0">Who can open your page, find you and write to you, and what your page shows.</p>` : ""}${typeof admMembersLink === "function" ? admMembersLink("btn") : ""}
  ${S.downloads ? `<button class="btn sec" data-act="export">Export my journal (JSON)</button>` : ""}
  ${window.APP_PLATFORM ? `<div style="display:flex;flex-direction:column;gap:8px">${(window.APP_PLATFORM.me() || {}).email ? `<p class="muted small">Signed in as ${esc(window.APP_PLATFORM.me().email)}</p>` : ""}<button class="btn sec" data-act="account">Manage account</button>${(window.APP_PLATFORM.me() || {}).isAdmin ? `<a class="btn sec" href="/admin">Admin console</a>` : ""}<button class="btn sec" data-act="signout">Sign out</button></div>` : ""}
  <button class="btn ghost" data-act="${S.confirmAll ? "delall-confirm" : "delall"}" style="color:var(--gold)">${S.confirmAll ? "Tap again to delete every entry and intention" : "Delete everything"}</button></section>
  <p class="note">Entrusted Companion is an early test version built on the Qur’an and the book <i>Entrusted</i>. It is for reflection and study, not a scholar, therapist or doctor, and it can make mistakes. <a href="#terms">Terms, privacy and care</a></p>`;
}

/* ---------- events ---------- */
function wire(r) {
  wireProfile(r); wireKB(r); wireQuran(r); wireWatch(r); if (typeof wireDiseases === "function") wireDiseases(r); if (typeof wireHeart === "function") wireHeart(r); if (typeof wireCong === "function") wireCong(r); if (typeof wireSocial === "function") wireSocial(r);
  if (typeof wireLectures === "function") wireLectures(r);
  if (typeof wireEvents === "function") wireEvents(r);
  if (typeof wirePractices === "function") wirePractices(r);
  if (typeof wireCfollow === "function") wireCfollow(r);
  if (typeof wireBrand === "function") wireBrand(r);
  if (typeof wireNotify === "function") wireNotify(r);
  if (typeof wireDm === "function") wireDm(r);
  if (typeof wireGather === "function") wireGather(r);
  if (typeof wireAlerts === "function") wireAlerts(r);
  if (typeof wireDevote === "function") wireDevote(r); if (typeof wireServing === "function") wireServing(r); if (typeof wireTidy === "function") wireTidy(r);
  if (typeof lastNote === "function") lastNote(r);
  if (typeof wireCommunity === "function") { if (/^community(-|$)/.test(r)) wireCommunity(); else commLoad(); }
  if (typeof wireCenters === "function") wireCenters(r);
  if (typeof wireQuranId === "function") wireQuranId(r);
  if (S.loaded && SHAREABLE.test(r) && !$("#onb")) clearSharedReturn();
  if (r !== "terms") ackSheet();
  const w = $("#w-text"); if (w) { w.addEventListener("input", () => { S.draft = w.value; }); if (r === "write" && !w.value) w.focus(); }
  const rt = $("#r-text"); if (rt) { rt.addEventListener("keydown", ev => { if (ev.key === "Enter" && !ev.shiftKey) { ev.preventDefault(); $("[data-act=send]") && $("[data-act=send]").click(); } }); rt.addEventListener("input", () => { rt.style.height = "auto"; rt.style.height = Math.min(rt.scrollHeight, 140) + "px"; }); }
  const sq = $("#s-q"); if (sq) { sq.addEventListener("input", () => { S.q = sq.value; }); if (!S.sq && !S.q) sq.focus(); }
  if (/^study-\d+$/.test(r)) { const n = +r.slice(6), sp = S.profile.splace; if (n >= 1 && n <= 114 && (!sp || +sp.n !== n || Date.now() - sp.at > 60e3)) Store.saveProfile({ splace: { n, at: Date.now() } }); }
  if (r.startsWith("virtue-") && VIRT.length) { const n = r.slice(7); const vs = vseenNow();
    /* the virtue opened last heads the Virtues page (profile.vlast), kept quietly so the page is not drawn twice */
    const vl = S.profile.vlast; if (VIRT.some(v => String(v.n) === n) && (!vl || String(vl.n) !== n || Date.now() - vl.at > 60e3)) Store.saveProfile({ vlast: { n: +n, at: Date.now() } });
    if (!vs[n]) Store.putProfile({ vseen: { ...vs, [n]: today() }, vids2: 1 }); }
  if (r.startsWith("day-")) { const n = r.slice(4); const seen = S.profile.seen || {}; if (typeof bkOpen === "function") bkOpen(+n); if (!seen[n]) Store.putProfile({ seen: { ...seen, [n]: today() } }); }
}
const byId = id => S.entries.find(e => e.id === id);
document.addEventListener("click", async ev => {
  const b = ev.target.closest("[data-act]"); if (!b) return;
  const a = b.dataset.act, id = b.dataset.id, e = id && byId(id);
  if ((a === "med-close-bg" || a === "vclose-bg") && ev.target !== b) return;
  switch (a) {
    case "start": if (b.dataset.p) S.draft = (S.draft ? S.draft.trimEnd() + "\n\n" : "") + b.dataset.p; S.draftPrompt = ""; location.hash = "#write"; break;
    case "insert": { const t = $("#w-text"); if (b.dataset.p) t.value = (t.value ? t.value.trimEnd() + "\n\n" : "") + b.dataset.p; S.draft = t.value; t.focus(); t.setSelectionRange(t.value.length, t.value.length); break; }
    case "writeprompt": S.draftPrompt = b.dataset.p; S.draft = ""; S.wctx = ctxFor(route()); location.hash = "#write"; break;
    case "save": {
      const text = ($("#w-text").value || "").trim(); if (!text) { toast(PHOTO.pending.length ? "Add a few words to go with your pictures." : "Write a few words first."); return; }
      if (S.draftKind === "tasks") { await saveTasks(text); break; }
      if (S.draftKind === "local") { await saveLocal(text); break; }
      if (S.draftKind === "give") { await saveGive(text); break; }
      if (S.draftKind === "serve" && typeof saveServe === "function") { await saveServe(text); break; }
      if (PHOTO.busy) { toast("One moment. Your pictures are still being prepared."); return; }
      if (S.saving) return; /* a second tap while the first save is still on its way */
      const same = S.entries.find(x => x.text === text && Date.now() - x.created < 10 * 60 * 1000);
      if (same) { S.draft = ""; S.draftPrompt = ""; S.wctx = null; location.hash = "#entry-" + same.id; return; }
      S.saving = true; document.querySelectorAll('[data-act="save"]').forEach(b => { b.disabled = true; b.setAttribute("aria-busy", "true"); });
      try {
      if (S.listening && S.dict) { try { await S.dict.stop(); } catch (x) {} }
      const en = { id: uid(), created: Date.now(), text, prompt: S.draftPrompt || null, ctx: S.wctx ? { kind: S.wctx.kind, ref: S.wctx.ref || null, n: S.wctx.n || null, label: S.wctx.label, text: S.wctx.text || "", note: S.wctx.note || [], ...(S.wctx.go ? { go: S.wctx.go } : {}), ...(typeof mediaKeep === "function" && mediaKeep() ? { media: mediaKeep() } : {}) } : null, status: S.sample ? "reading" : "nocomp", themes: [], thread: [], ...(S.draftKind === "journal" ? { mode: "journal", j: {} } : S.draftKind === "prayer" ? { mode: "prayer", kind: "prayer", status: "kept", title: firstWords(text) } : {}) };
      if (PHOTO.pending.length) { S.draft = text; const ps = await photoSave(en.id); if (ps.length) en.photos = ps; }
      if (typeof elTake === "function") { const ls = elTake(text); if (ls.length) en.links = ls; } /* links from the link button, or written in the entry */
      if (S.draftFolder && fGet(S.draftFolder)) { en.folder = S.draftFolder; en.filedAt = Date.now(); } S.draftFolder = "";
      S.wctx = null; S.draftKind = "";
      S.draft = ""; S.draftPrompt = ""; await Store.putEntry(en); location.hash = "#entry-" + en.id; if (en.links && typeof elLook === "function") elLook(en.id); if (S.sample && en.mode !== "prayer") readEntry(en); /* a prayer is kept, and read only if its writer asks */
      } catch (err) { toast("Couldn’t save. Please try again."); }
      finally { S.saving = false; document.querySelectorAll('[data-act="save"]').forEach(b => { b.disabled = false; b.removeAttribute("aria-busy"); }); }
      break;
    }
    case "mic": {
      if (!S.dict) return;
      if (S.listening) { S.dict.stop().catch(() => {}); return; }
      S.dict.start().catch(err => { S.listening = false; if (err && err.code === "not_granted") toast("Dictation is turned off for this page."); render(); });
      break;
    }
    case "retry": if (e) readEntry(e); break;
    case "reflect": if (e) reflect(e, "reflect"); break;
    case "plan": if (e) reflect(e, "plan"); break;
    case "answer": if (e) { e.thread = e.thread || []; e.thread.push({ role: "user", content: "Please answer my question.", t: Date.now(), syn: true }); chat(e, null); } break;
    case "later": if (e) { e.dismissed = true; await Store.putEntry(e); location.hash = "#chat"; } break;
    case "pick": { const g = e && (b.dataset.o != null ? (e.refls || [])[+b.dataset.o] : e); if (g && g.steps && g.steps[+b.dataset.i]) { const s = g.steps[+b.dataset.i]; s.picked = !s.picked; await Store.putEntry(e); } break; }
    case "addsteps": { const g = e && (b.dataset.o != null ? (e.refls || [])[+b.dataset.o] : e); if (!g || !g.steps) break; const due = tomorrow(); for (const s of g.steps.filter(s => s.picked)) await Store.putIntention({ id: uid(), created: Date.now(), entryId: e.id, kind: s.kind, text: s.text, due, status: "open" }); g.added = true; await Store.putEntry(e); toast("Added to tomorrow’s actions."); break; }
    case "send": { const t = $("#r-text"); const v = (t && t.value || "").trim(); if (!v || !e) return; t.value = ""; chat(e, v); break; }
    case "stop": if (chatCtl) chatCtl.abort(); break;
    case "delete-entry": if (S.confirmDel !== id) { S.confirmDel = id; render(); setTimeout(() => { if (S.confirmDel === id) { S.confirmDel = null; render(); } }, 4000); } else { S.confirmDel = null; await deleteConversation(id); } break;
    case "int-done": { const i = S.intentions.find(x => x.id === id); if (i) { i.status = "done"; i.doneAt = Date.now(); await Store.putIntention(i); toast("Al-ḥamdu lillāh."); } break; }
    case "int-later": { const i = S.intentions.find(x => x.id === id); if (i) { i.due = tomorrow(); await Store.putIntention(i); toast("It will be here tomorrow."); } break; }
    case "vstep": S.vsteps = S.vsteps || {}; S.vsteps[b.dataset.n] = Math.max(0, Math.min(4, +b.dataset.i)); render(); break;
    case "med-open": openCarry(b.dataset.k); break;
    case "med-close": case "med-close-bg": closeCarry(); break;
    case "med-count": carryTap(b); break;
    case "med-reset": carryReset(); break;
    case "med-listen": carryPlay(b.dataset.k); break;
    case "sign": await Store.putProfile({ signed: Date.now() }); toast("Signed. Bismillāh."); break;
    case "forget": case "remember": if (e) { e.hidden = a === "forget"; await Store.putEntry(e); } break;
    case "export": if (S.downloads) { try { await S.downloads.save({ filename: "entrusted-journal-" + today() + ".json", data: JSON.stringify({ exported: new Date().toISOString(), entries: S.entries, intentions: S.intentions }, null, 2) }); } catch (x) { toast("The download didn’t start."); } } break;
    case "delall": S.confirmAll = true; render(); setTimeout(() => { S.confirmAll = false; render(); }, 5000); break;
    case "delall-confirm": S.confirmAll = false; for (const x of [...S.entries]) { if (x.shared && window.APP_PLATFORM) { try { await APP_PLATFORM.api("DELETE", "/api/share/" + encodeURIComponent(x.id)); } catch (err) {} } await Store.delEntry(x.id); } for (const x of [...S.intentions]) await Store.delIntention(x.id); render(); toast("Everything was deleted."); break;
    case "verse": ev.preventDefault(); openVerse(b.dataset.r); break;
    case "vclose": case "vclose-bg": { const v = $("#vsheet"); if (v) v.remove(); break; }
    case "signout": if (window.APP_PLATFORM) { b.disabled = true; b.textContent = "Signing out…"; window.APP_PLATFORM.signOut(); } break;
    case "account": if (window.APP_PLATFORM) window.APP_PLATFORM.manageAccount(); break;

  }
});

/* ---------- capability listeners, start ---------- */
/* Start once the whole script has run, so pages that use the later views files can open straight from a link. */
Promise.resolve().then(() => { render(); return boot(); }).then(() => {
  if (S.dict) {
    S.dict.onState(({ state }) => { S.listening = state === "listening"; if (route() === "write") { const b = $("#mic"); if (b) { b.setAttribute("aria-pressed", S.listening); b.innerHTML = svg(S.listening ? "stop" : "mic"); b.style.background = S.listening ? "var(--ol100)" : ""; } if (!S.listening) { const p = $("#mic-partial"); if (p) p.textContent = ""; } } });
    S.dict.onPartial(({ text }) => { const p = $("#mic-partial"); if (p) p.textContent = text; });
    S.dict.onFinal(({ text }) => { const t = $("#w-text"); const base = t ? t.value : S.draft; const v = (base && !/\s$/.test(base) ? base + " " : base || "") + text; S.draft = v; if (t) t.value = v; const p = $("#mic-partial"); if (p) p.textContent = ""; });
  }
  if (S.tts) S.tts.onState(({ state }) => { S.speaking = state === "speaking"; if (route() === "remember" && S.med != null) render(); });
  render();
});
