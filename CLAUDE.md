# Entrusted Companion: handoff for a new chat

Read this file, then `README.md` (it explains each module in detail) before changing anything.
Last updated Dec 19 2026 (fourth session that day), with the commit "Virtue pages: words from others with links, Reflect button, Go deeper as lessons, virtue connections".

## What this is

The companion app for Ramsey Saab's book *Entrusted: A Journey and Guide to Faithful Living*.
The book is *Entrusted*. "Entrusted Living" is the framework and is never the book's name.
It is a Qur'an-centered daily companion, guide and journal for people of faith (most users expected to be Sunni; built for anyone who believes in God).
It is a reflection and study tool. It is not a scholar, therapist or doctor, and it never promises outcomes.

- Live: https://entrustedliving.replit.app (hosted on Replit; Ramsey pulls from GitHub and republishes)
- Code: private repo `ramseysaab-personal/entrusted-companion`, branch `main`
- Claude preview (no server): artifact `e88f7158-bade-484b-9133-485513b5a396`, title "Entrusted Companion". It is public, so every publish needs `shared_live: "public"` and `artifact_title: "Entrusted Companion"`. Last published version `1797715112-8e03`. It is a multi-file artifact: `index.html` (the preview build) beside `data/`, `audio/`, `logo.svg` and `appendix/` (copies of the same folders in `public/`). Publish with `publish_files` in patch mode: `index.html`, plus any file in those folders that changed.
- Hackathon submission (BuildGood, Quran Foundation track) is frozen on branch `buildgood-submission` (commit `087b1de`). Never change it.

## How to work

1. Clone the repo (add it to the session first), run `npm install`.
2. Edit `src/` and `server.js`.
3. If virtue or knowledge-base content changed: `python3 src/build_kb.py` then `python3 src/watch.py`.
4. Build: `python3 src/build.py` (for Replit) and `python3 src/build.py --preview /home/claude/preview/index.html` (for the Claude preview).
5. Check phone (390×844) and desktop (1440×900) widths before every push. Look at screenshots, don't only read numbers.
6. Commit and push to `main`. Tell Ramsey to pull in Replit and republish.
7. Republish the preview artifact only when the change shows without a server.

Code layout: `src/template.html` holds the core (icons `IC`, CSS, router `page(r)`, `render()`, `chat()`). `src/build.py` joins the view files in order, ending with `views_refs.js`, `views_tafsir.js`, `views_community.js`, `views_quranid.js`, `views_appendix.js`, `views_centers.js`, `views_myquran.js`, `views_streaks.js`, `views_tasbih.js`, `views_bookplace.js`. New routes go in `page(r)` in the template. App code is not on `window`; later files use `var`. The client calls the server with `window.APP_PLATFORM.api(method, url, body)`. The preview has no `APP_PLATFORM`, so every server feature must fail quietly there.

## Testing

`test/e2e/` holds stand-in servers and Playwright checks (Python). They are not wired into npm.
- Stand-ins: `mockqf.mjs` (port 8790, tafsir), `mock2.mjs` (8792, Anthropic web search, OpenStreetMap, LaunchGood), `mock3.mjs` (8793, Quran ID sign-in and User APIs: paging, saving, removing, collection-held bookmarks, notes).
- Server under test: local Postgres 16 (db `ectest`, user `ec`/`ec`), `node server.js` on 8791 with `DEV_AUTH=1`, `QF_API_URL`/`QF_AUTH_URL` pointed at the stand-in, `localStorage 'entrusted-dev-user'` set in the page.
- Preview checks serve the preview build on 8771; `shot2.py` holds the browser stub, `shot23.py` the seed entries.
- `shot44.py` is the latest Quran ID check (34 checks). `shot24.py` is out of date (tests old expanding prayer items). `shot38.py` is out of date at its by-hand form step.
- `shot46.py` (150 checks, both widths, needs `mock2.mjs` and the server on 8791 with `ADMIN_EMAILS=admin@example.com`, `LG_API_URL`, `ANTHROPIC_BASE_URL` and `NOMINATIM_URL` pointed at 8792) covers the Dec 19 work: saved programs for a place, icons across Community, the giving chat, the chips, religious centers in Search, the Appendix, the new folders. It seeds its own users through `/api/docs` and empties the master list first. `shot47.py` (38 checks) does the same in the preview: serve `/home/claude/preview` on 8771 with `data`, `appendix`, `audio` and `logo.svg` linked from `public/`.
- `shot48.py` (76 checks, both widths) covers Continue Reading, My Qur’an, the reading place and the streaks. It needs `mock3.mjs` too, and the server started with `QF_CLIENT_ID=testid QF_CLIENT_SECRET=testsecret QF_AUTH_URL=http://127.0.0.1:8793 QF_API_URL=http://127.0.0.1:8793`. `shot44.py` reads the database with `psql` on the default port (5432) and needs its member (`test@example.com`) to have a finished profile; run it once from a clean start (restart `mock3.mjs` and the server first), because its ten-minute rules do not survive a second run.
- `shot49.py` (201 checks, both widths, needs only the server on 8791 with `ADMIN_EMAILS=admin@example.com`) covers the third session of Dec 19: Tasbih practice, pick up where you left off, the book list (and its admin list), pin and file for a verse, the most recent virtue, My Streaks in Folders, the Salam greeting, the Chat button's ring, and no "In a real moment". It seeds a profile only while no page is open (`seed`), because the app writes its whole profile when a page is left. Its part 10 covers prayer beads. `shot47.py` now has 76 checks (the same things in the preview). `shot44.py` takes the database port from `PGPORT` (default 5432): run it as `PGPORT=5433 python3 shot44.py`. `shot46.py` needs `LG_CLIENT_ID` and `LG_CLIENT_SECRET` set to anything, or its giving-chat check fails.
- `shot50.py` (57 checks, preview only, phone, desktop and a reader whose profile includes the Bible) covers the virtue page of the fourth session: Words from others (no Qur'an lines, at least three, links), the Reflect button, Go deeper, the connection cards of virtues 10, 23, 24 and 30. Serve `/home/claude/preview` on 8771 as for `shot47.py`.
- Postgres in this sandbox runs as the `postgres` user: `initdb -D /tmp/pgdata -A trust -U postgres`, `pg_ctl -D /tmp/pgdata -o '-p 5433 -k /tmp' start`, then create user `ec` and database `ectest`. Start `node server.js` with absolute paths; `cd` does not carry between commands the way it seems to.
- Stop every test server and Postgres when done.

## Hard rules from Ramsey (keep exactly)

- "Do not overwrite my manuscript in Google Docs, unless I explicitly ask you to." The manuscript never goes in this repo; only verse numbers taken from it.
- Never put secrets in chat, code or this repo. They live in Replit Secrets. If he pastes one, tell him to rotate it and never use it.
- Never reuse his private journal content. Pictures stay private to their owner: not in admin, not sent to the AI.
- "I don't want you to make up stories about me either." "Don't use that. Do what's real." The prophetic stories are what to bring to light.
- No paganism anywhere in the app. Christianity, Judaism and non-religious thinkers are fine. "Remembrance" comes before "meditation"; never "mindfulness".
- No bias toward Sunni or Shia on the front screens ("Putting it on the front screen seems like a shia bias"). Sunni first in lists. The intro never names either.
- Streaks are in, by his decision of Dec 19 2026 ("I love the idea of streaks. Let's keep that in." "I want the user to celebrate it"). This replaces the earlier "no streaks" rule. Keep them as he framed them: information, not a verdict. Still never: scores, rankings, levels, a warning about losing a streak, or blame for a missed day. A break is met with "there is no arrival, only return".
- ElevenLabs generations spend his credits: never repeat a generation call to retry.
- English virtue name first, Arabic beneath. Virtue 27 is "Racing to do Good".
- Blunt, honest feedback. Content points to God, not the author.

## State of each piece (all on `main`)

- Header: Home, Folders, Community, Search, Profile. Bottom bar: Entrusted, Virtues, Chat, Prayers, Qur'an.
- Chips beside the entry box (Home and New entry): Journal entry, Add new task or to do, Gratitude reflection (journal step 2), Self-awareness (step 3), Ask the Qur’an, Ask the book Entrusted, Define a term, Ask anything, Community events, Ways to give.
- Folders hold everything. My Life ends with My Intentions, My Media and Images, My Streaks and Prayer Beads (opens `#streaks`), My Pins (everything pinned: chats, pages and verses; Ramsey asked for My Pins last). The second group ends with My Community and Events and Giving and Charity. Saved verses show in Folders → Qur'an and Saved for Later.
- Every content screen ends with "Was this helpful?" directly above a share link for that screen.
- Study guides show tafsir from the Quran Foundation Content API (cached up to 7 days, as their terms allow). Confirmed working live.
- Community: announcements (admin); primary mosque from a directory of 13,522 centers (`public/data/centers.json`, built by `src/build_centers.py` from his Google Sheet `1LLqIkmX15OcyrSguOgwf1nZ897BX5w2iAILzPfV6A5Y`, which the Sheets connector could not open on Dec 19); "Find events and activities in your community" (AI web search with map and place cards); "Find charities and causes to give to" (a chat: his mosque, mosques near him from the directory, LaunchGood search; no AI text); charities from LaunchGood picked in `/admin.html`. Pin and save icons on every part and every campaign.
- The master list of places (`app_centers`): what was found about a place is saved once for everyone and shown without a search. Searched only on a first look, a member's Refresh (once in 24 hours per place) or an admin's Refresh in `/admin.html`. No automatic weekly refresh: Ramsey wants no AI spent unless asked. A weekly or on-demand job is the next step when he asks for it.
- Search: filters All, Qur'an, Book, Journal and chats, Virtues, Appendix, Religious centers. A center has its own page (`#center-<id>`).
- Appendix (`#appendix`, was Glossary): Glossary, Visuals (12), Frameworks (3), Sources (3). Pages at `#ap-<id>`; words in `src/content/appendix_pages.json` (word for word from the manuscript of Dec 5; pictures' words typed from the pictures); pictures in `public/appendix/`. The Companion can offer a page with `[[page:<id>]]`.
- The Qur'an module: three tabs (Study Guide, Read/Listen, My Qur’an). "Continue Reading" heads all three for everyone: the more recent of the app's own place (`profile.qplace`, kept as a verse is heard or read) and Quran.com's newest reading session. My Qur’an holds bookmarks and saved verses, Recently read, and chats, notes and reflections, with Quran.com's merged in. The old "From your Quran.com" panel is gone.
- Streaks: Qur'an, Reading and study, Returning. Kept on the profile (`profile.days`, `profile.visit`), shown on Home (one line with the last visit), Profile ("My streaks") and `#streaks` (details, visits, time totals from `GET /api/activity/me`). Quran.com's streak days are merged into the Qur'an streak.
- Prayer beads (Ramsey, Dec 19: "Every time they press on the Counter, I want to call it a Prayer Bead… counted and summed daily"): every counter tap is one, kept by day on the profile (`profile.beads`). Six tiles on the Profile and `#streaks`: the three streaks, then days in a row counting beads, today's total, and the beads in that streak; `#streaks` has a Prayer beads card with the details. The same framing as the streaks holds: information, never a score, a rank, a level or a goal to hit. He sees the counter as what keeps people coming back; an Apple Watch version would need a native app and is not built.
- Prayers: the card "Remembrance with a prayer bead counter · Tasbīḥ of Fāṭimah and Other Prayers" sits right under the prayer times and opens `#tasbih` ("Open the prayer bead counter"): Tasbīḥ of Fāṭimah on one counter (33, 33, 34), the other words of remembrance on the same screen, the story from Chapter 26 word for word with links to Day 7, and how to practice. The order of the three words follows the member's tradition and can be changed on the page; the card on the Prayers page names no tradition. The list of words further down is "Remembrance with a prayer bead counter": Tasbīḥ of Fāṭimah first (opens `#tasbih`), then "God is Greater · Allāhu akbar".
- The Entrusted page: "Pick up where you left off" heads both tabs once a day has been opened (`profile.bplace`: day, place in the recording, when), with the day, chapter and time on a green button. Under the introduction, "Raise my hand for the Book and E-Book" puts a member on the list in `/admin.html` (table `app_book_list`); the app sends no email itself.
- A saved verse can be pinned and filed in a folder (kept on the verse in `profile.verses`). Pinned verses head all three Qur'an tabs and sit in My Pins.
- The virtue page (fourth session of Dec 19, README "Virtue page: words from others…"): Words from others shows no Qur'an lines and at least three per virtue, each with links (Famous quotes columns "Learn more link", "Learn more about", "Watch or listen link"; 198 quotes, Q139 to Q198 new). "Reflect on this Virtue with your Companion" is a green button under "In real moments". Go deeper is lessons with links: the master sheet's new **Go deeper** tab (498 rows) plus the Virtues tab's Bible and Seven Truths cells. The new **Virtue connections** tab drives the cards on virtues 23 and 24 (a program, the streaks), 30 (the giving chat) and 10 (Community).
- The master sheet (`1tp2_F2OlkICZKijB4bMP0DusdTeesH3KgPAjJEoXFFY`) and `src/content/kb/knowledge_base_tabs.json` matched cell for cell on Dec 19 for Virtues, Famous quotes, Go deeper and Virtue connections. The Sheets connector reads the master but refused to write to it that day; the README says how the change was made through Chrome and checked.
- Virtues: the top card is the virtue opened last ("Your most recent virtue · Virtue X of 40", `profile.vlast`). Home greets with "Salam, <name>." "In a real moment" is out of the Qur'an study guides until Ramsey revisits the knowledge base (he dislikes the current ones; the virtue pages keep theirs). The Chat button has no ring on pages with context: Ramsey read it as a bug.
- Quran ID (Quran.com account): sign-in and the two-way verse sync are confirmed live by Ramsey (Dec 19). Reading place, days read, reading bookmarks, collections and notes come in. Saved verses sync both ways (`POST /api/quran-id/bookmark`); a verse is removed here only after a whole list read, two readings agreeing and ten minutes since last seen. Bookmarks held in a Quran.com collection are left there. Notes are read only. Quran.com is read without a tap on open, on the Qur'an pages and folders, and on return to the app.
- LaunchGood is connected and working live (Dec 19).

## Open items

- The links under Words from others and Go deeper are Wikipedia and YouTube searches built from a title, not pages picked by hand, and none was opened to check. Ramsey can paste a specific address in the sheet (Go deeper "Link", Famous quotes "Learn more link" and "Watch or listen link"); then refresh the repo copy and rebuild.
- Of the 60 new quotes, 36 are Bible verses (King James). If Ramsey wants more great thinkers and fewer verses, swap rows in Famous quotes and keep at least three non-Qur'an quotes for each virtue.
- The Go deeper lessons and the 60 quotes were written from knowledge of the works, not checked against the editions. Ramsey reviews them in the sheet. Lessons that summarize modern authors are paraphrases.
- In the master sheet the Virtues tab still spells virtue 27 "Racing to Do Good" and virtue 12 "Openness of Heart and Receptivity"; the app takes its names from the Lessons tab. The second editorial workbook named in Read Me (`1Y4Nq…`) was not touched.
- Two Go deeper Bible lines in the Virtues tab are sentences, not "Reference — lesson" (virtues 3 and 25), so their lessons read a little stiffly ("Invites remembrance throughout the day."). Rewrite those cells in the sheet when convenient.
- Ramsey to review each Appendix entry (he said he will go through them and ask for adjustments). Two things were left out on purpose and he has been told: the Chapter 12 "Forty Entrusted Virtues" picture (old numbering, "Racing to the Good"; the manuscript picture itself needs redrawing), and two citations whose titles name what the app never draws on.
- The Dec 19 server changes (`app_centers`, `/api/community/give`) are tested only against the stand-ins, not yet against the real web search and LaunchGood. If the giving chat lists odd campaigns for a town name, drop the town from the first search in `server.js` (`/api/community/give`).
- The directory has no email column. If he adds one to the sheet (Email), rebuild with `src/build_centers.py` and the center pages show it.
- Continue Reading, My Qur’an and the streaks are tested against the stand-ins only. On the live app, check that Continue shows the newest Quran.com session (on Dec 19 the old panel showed Al-Isra 17:69 while Quran.com's Recent showed Ash-Shu'ara 26:2 first; the server now sorts the sessions itself), and that the Qur'an streak agrees with Quran.com's. If Quran.com's streak has no start and end dates in its real answer, the app falls back to its day count.
- The third session's work is tested against the stand-ins only. Live, check: the place in the recording follows the audiobook while it plays (it depends on YouTube reporting the position to the page, which the sandbox cannot reach); a hand raised shows in `/admin.html`; a verse pinned here stays pinned after a Quran.com sync.
- When the book is published, Ramsey writes to the book list himself (Copy the emails in `/admin.html`). Sending from the app would need `RESEND_API_KEY` and a sender on his domain. The card promises word of the release and how to get a copy, not a free copy: change the wording in `bookAskCard` (`src/views_bookplace.js`) if he means to give copies away.
- Ramsey will rewrite the "In a real moment" entries in the Knowledge base master file; put the block back in `viewStudy` (`src/views_quran.js`, `sitById(x.chat)`) when he does.
- Notifications ("you last read N days ago") are not built; `profile.visit` and `profile.days` hold what they would need, but only on the profile, so a server job would have to read profiles.
- Ramsey decided not to rotate the LaunchGood secret (Dec 19); he was told the reason the handoff asked for it.
- Feedback email needs `RESEND_API_KEY` and `FEEDBACK_EMAIL` in Replit Secrets (he asked about this on Dec 19; without them feedback still shows in `/admin`). Hadith numbers need a qualified check. Custom domain `app.entrustedliving.org` later (DNS at Cloudflare; leave email records alone).
- Not built: a weekly background refresh of the master list of places, QuranReflect posting, writing notes or page bookmarks to Quran.com, push notifications, official "Sign in with Quran ID" artwork, a Shia scholar as a third tafsir option (deferred until his Sunni–Shia tafsir database is ready; no structural changes before then).
- Quran Foundation rules: button reads exactly "Sign in with Quran ID"; use their approved entry-card wording; never say it "syncs everything"; credit "Quran data provided by Quran Foundation".
