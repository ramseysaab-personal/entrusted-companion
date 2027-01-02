# Entrusted Companion — Replit build

The full app (Book, Virtues, Chat, Remember, Truths, journal, search, Qur'an) with:

- **Accounts.** Sign-in with Google, Apple, or email and password, through Clerk (Replit's built-in "Clerk Auth").
- **A real database.** Each person's journal entries, Companion conversations, intentions and progress are kept in Replit's PostgreSQL database. Every request is checked against the signed-in person, so no one can read another person's journal.
- **The Companion on the server.** AI calls go through this server to Anthropic, so the API key never reaches the browser. There's a daily limit per person, and usage is counted per person.
- **An admin console** at `/admin`: everyone who has signed up, their entries and full Companion conversations, intentions, reading progress and AI use. You can pause access, make someone an admin, export one person's data as JSON, delete their journal data, or delete their account (which also removes them from Clerk).

## Files

| File | What it is |
|---|---|
| `server.js` | The server: database tables (created on first run), sign-in checks, journal storage, Companion relay, admin API |
| `public/index.html` | The app itself (same as the Claude version) |
| `public/platform.js` | Connects the app to this server: sign-in screen, storage, Companion, dictation, read-aloud |
| `public/admin.html` | The admin console |
| `public/data/` | The book, the 40 virtues, and the Qur'an (Arabic + Saheeh International) |

## Virtue lessons: where the words come from

What a reader studies on a virtue page comes from one table, the **Lessons** tab of the "Forty Entrusted Virtues — Knowledge Base" Google Sheet: one row per virtue.

1. `src/content/lessons.json` is a copy of that tab. `src/content/kb/knowledge_base_tabs.json` is a copy of the other tabs (research, situations, quotes, truths, Qur'an study).
2. `python3 src/build_kb.py` then `python3 src/watch.py` turn those copies into `public/data/virtues.json` and `public/data/kb.json`. Lessons win over the Virtues tab wherever both have a field.
3. `python3 src/build.py` builds the app. The virtue text ships as files with the app. It is not stored in PostgreSQL, which holds only people's own data (journal, conversations, progress).

So a change in the sheet reaches the app when the copies are refreshed and the app is rebuilt and republished. Marks in the text: `{{ }}` Qur'an, `[[ ]]` the Prophet ﷺ and the Imams, `* *` italics.

The virtues were renumbered in December 2026 (two pairs merged, Tafakkur and Tadhakkur added). `VIDMAP` in `src/views.js` moves each person's saved progress to the new numbers the first time they open Virtues.

## Set it up on Replit

1. **Import.** Create a new Replit App and upload this folder (or the zip), or push it to a private GitHub repo and import that. Keep the repo private: it contains the unpublished manuscript.
2. **Database.** Open **Tools → Database** and add a PostgreSQL database. Replit sets `DATABASE_URL` for you. The tables are created the first time the server starts.
3. **Sign-in.** Ask Replit Agent:
   > Add Clerk Auth to this app. Enable Google, Apple and email/password sign-in. Make the publishable key available as the environment variable `CLERK_PUBLISHABLE_KEY` and the secret key as `CLERK_SECRET_KEY`. Don't change the app code; server.js and public/platform.js already use Clerk.

   Then check **Tools → Users & Auth → Configure**: Google, Apple and Email should show as enabled. Until you add your own Google and Apple credentials (Production only), the consent screens show Replit's branding. That's fine for testing. Your own Apple sign-in later needs an Apple Developer account.
4. **Secrets** (Tools → Secrets):
   - `ANTHROPIC_API_KEY`: your key from console.anthropic.com
   - `ADMIN_EMAILS`: your email, comma-separated if more than one (for example `you@gmail.com`). These accounts can open `/admin`.
   - Optional: `DAILY_AI_LIMIT` (Companion calls per person per day, default 300), `MODEL_QUICK`, `MODEL_DEFAULT`, `MODEL_COMPLEX` (defaults: `claude-haiku-5-5`, `claude-sonnet-5-5`, `claude-opus-5-5`).
5. **Run.** Press Run (`npm start`). Sign in, then open `/admin`.
6. **Publish.** Use an Autoscale deployment. Replit creates a separate production database when you publish, so test accounts and entries made in the workspace don't carry over.

**Trying it before sign-in is set up:** run `npm run dev` (sets `DEV_AUTH=1`). The app then shows a test sign-in that asks only for an email. The server refuses `DEV_AUTH` on a published app.

## Good to know

- **Privacy.** The sign-in screen tells testers the Entrusted team can see what they save. Keep that notice until there's a real privacy policy. Before opening the app to the public, decide whether admins should read journals at all.
- **Cost.** Each Companion reply sends the book's rules and core content (about 40,000 tokens) with the question. The server marks that part for Anthropic's prompt caching, which makes repeats much cheaper. Watch "Tokens, last 30 days" in the admin console.
- **Qur'an from Quran Foundation.** With `QF_CLIENT_ID` and `QF_CLIENT_SECRET` in Replit Secrets, the server fetches the Uthmani text and Saheeh International (translation 20) for all 114 surahs from the Quran Foundation Content API, keeps them in Postgres (`app_cache`), refreshes weekly, and serves them at `/data/quran.json`. The reader, verse cards and the Companion's Qur'an tools all read from it. Check `/api/quran/status`. Until the first fetch finishes, or without the keys, the bundled `public/data/quran.json` is served. Optional: `QF_ENV=prelive` (Surahs 1–2 only), `QF_TRANSLATION_ID`.
- **Qur'an translation.** Saheeh International is copyrighted. It's included with credit for free, non-commercial use. Before any paid or app-store release, get the publisher's permission or switch to a public-domain translation.
- **Dictation and read-aloud** use the browser's built-in speech features: they work in Chrome, Edge and Safari, and the mic button is hidden where they aren't available.
- **What lives where:** tables `app_users`, `app_docs` (one row per entry, intention or profile, stored as JSON) and `app_ai_usage`. You can browse them in Replit's Database tool.

## Making changes

- The app's screens and logic live in `src/template.html` (styles, shell, Companion logic) and `src/views.js` (screens and buttons). The reading guide, truths, verses, hadith and appendix are in `src/content/` and `src/appendix.txt`.
- `public/index.html` is **generated**. Don't edit it by hand: run `python3 src/build.py` from the repo root to rebuild it.
- `src/watch.py` regenerates the "Watch for it in the book" passages in `public/data/virtues.json`.
- Sign-in loads Clerk v6 and its separate UI package (`@clerk/ui`) in `public/platform.js` and `public/admin.html`. On the published app, Clerk's traffic goes through this server at `/api/__clerk`, the path Replit's published Clerk setup registers (set `CLERK_PROXY=1` or `0`, or `CLERK_PROXY_PATH`, to override). The published setup also sends people to `/sign-in` and `/sign-up` (returning from Google or Apple, email codes); `public/auth.html` serves those pages.
- **Prayer times and the Qibla** are calculated on the device with the open-source `adhan` library (MIT, bundled from `src/vendor/`), so they need no network call and work offline. City search uses Open-Meteo's geocoding API (free for non-commercial use; GeoNames data), and "use my location" names the place with OpenStreetMap's Nominatim. Both are called from the server and cached. Set `CONTACT_EMAIL` so Nominatim knows who is calling. A paid or commercial launch needs an Open-Meteo API key.
- **The person's profile** (`profile.persona`, `profile.loc`, `profile.prayer`, `profile.purpose`) shapes the Companion through `personaBlock()` in `src/persona.js`. The book and the Qur'an always lead; faith and preferences only change emphasis, witnesses, length and tone.
- **Knowledge base:** `src/content/kb/` holds snapshots of the Forty Entrusted Virtues knowledge base (Virtues, Situation map, Famous quotes, Remembrance words, Seven Truths, Go deeper, Virtue connections) and the Guided Remembrance workbook (recording plan and scripts). `python3 src/build_kb.py` turns them into `public/data/kb.json` and refreshes `public/data/virtues.json`; then run `python3 src/watch.py` and `python3 src/build.py`. To update content, re-export the sheets into those snapshot files.
- **The Bible:** `public/data/bible.json` is the complete World English Bible (public domain, ebible.org), 31,103 verses. The Companion quotes the Bible only through its `get_bible` and `search_bible` tools.
- Server code is `server.js`; the sign-in screen and the bridge to the server are `public/platform.js`; the admin console is `public/admin.html`.
- Replit's own files (`.replit`, `replit.md`, `package-lock.json`) are not tracked, so Replit and GitHub don't fight over them.

## Home-screen app
`public/manifest.webmanifest` and the icons in `public/` (`apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `favicon-32.png`, made from `logo.svg` on the cream background) let people add the app to an iPhone or Android home screen, where it opens full-screen with the logo. `src/build.py` adds the tags to the Replit build only.

## Sharing
`src/views_share.js`: "Share this virtue / truth / study" buttons, "Invite someone" (Profile) and "Share Entrusted with someone" (home). Phones open their own share sheet; elsewhere a sheet offers text message, email and copy. Shared links open that page, including after sign-in and the first-time welcome. `src/build.py` adds link-preview tags (`og-image.png`) so a pasted link shows the logo and title; set `SITE_URL` when the app moves to its own domain.

## Who am I?
`src/views_identity.js`: a guided identity conversation (Profile → "Who am I?", or the gold chip on home) grounded in the book's Chapter 4 and Chapter 36. It is pinned to the top of the journal (any entry can be pinned), and when the Companion drafts the three-line Entrusted identity statement in an `[[identity]]…[[/identity]]` block, the person can save it to Profile with one tap.

## Trust and care
`src/views_trust.js`: the welcome letter (Qur'an first, privacy, limits, "I understand"), a one-time "Please know" sheet for earlier members, `#terms` and `#letter` pages. `src/views_actions.js`: under each reply, copy, read aloud (device voice on Replit), feedback with a category and note (stored in `app_feedback`, listed in the admin console), share by public link (`app_shares`, page at `/s/:id`, stop anytime), pin and delete. The Companion's rules start every person at zero and track which Entrusted concepts they have met (`profile.met`).

## What the app never draws on (December 16)

Ramsey's rule: nothing from Hindu, Buddhist, Taoist, Confucian, Zen or other Eastern religions, and nothing pagan, polytheist or mythological, anywhere in the app or the master sheet. Christian, Jewish and non-religious sources are fine.

- `src/build_kb.py` stops with an error if any such name or term reaches `virtues.json` or `kb.json` (see `BANNED` there). Add to that list when a new term turns up.
- The Companion's instructions (`SOURCES` in `src/template.html`) tell it the same, and to say remembrance, reflection or prayer, never "meditation".
- The Virtues column once called "Regulating practice (with Eastern parallels)" is now "Regulating practice": one plain practice of remembrance, prayer or wuḍūʾ per virtue.
- Kept on purpose, pending Ramsey's word: the Greek and Roman philosophers the book itself cites (Socrates, Plato, Aristotle, Marcus Aurelius, Epictetus, Cicero, Plutarch).

## Virtue page (December 16)

- A prophetic story is told once: in the reading. The Receive step shows the anchor verse only, and "Words from others" leaves out any line the reading already quotes (`virtueExtras` in `src/views_kb.js`).
- Each personal reflection can carry a short line of context for someone who has not read the book (`mine.setup`, the Lessons column "Personal reflection · context shown above his words"). Ramsey's own sentences stay word for word from the manuscript.
- "Words from others": each line opens. Scripture shows the verses around it from the app's own Qur'an and World English Bible. Poems and speeches show the fuller passage from the Famous quotes column "Longer passage" (public-domain texts only).

## Virtue page: words from others, the Reflect button, Go deeper (December 19, fourth session)

- **Words from others** shows no Qur'an lines (the page has "Qur'an verses that teach this virtue" for those). It shows hadith, Imam ʿAlī, Rūmī, al-Ghazālī, the Bible and the great thinkers. Every virtue shows at least three (`virtueExtras` in `src/views_kb.js`; the Qur'an rows stay in the sheet for the Companion). An opened line has up to three links: "Read the source" (Source URL), "About …" (Learn more link, named by Learn more about) and "Watch and listen" (Watch or listen link). Those are three columns of the **Famous quotes** tab. Sixty quotes were added (Q139 to Q198), all from public-domain texts.
- **"Reflect on this Virtue with your Companion"** is a green button with the chat icon (`#v-reflect`), right under "In real moments". It replaces "Talk it through with your Companion".
- **Go deeper** (`virtueDeeper`, `#deeper`) is headed like the other sections and reads as lessons: a name, one or two sentences of what it teaches, and a link. Six parts, each opening on tap:
  - Torah, Psalms and Gospel: the "Bible & Torah" cell of the **Virtues** tab, one passage a line, written "Reference — lesson". Each opens on Bible Gateway (World English Bible). A closing aside in brackets is left out. Shown to a reader whose profile includes the Bible, like the Christian voices.
  - Harvard Classics and Western thinkers, Christian voices, Modern psychology, Islamic psychology: the **Go deeper** tab, one row a lesson (Virtue #, Virtue, Section, Who or what, The lesson, Wikipedia title, Link). The Section must be one of those four names. Link can be any website or YouTube address; if it is blank the app builds a Wikipedia link from the Wikipedia title.
  - The Seven Truths: the "Seven Truths" cell of the Virtues tab. These open the truth inside the app (`#truth-N`).
- **Virtue connections** tab: where a virtue is lived inside the app. One row a virtue: a heading, the text (one paragraph a line), a button and a second link (`virtueConnect`, card `#v-connect`). "Button opens" is a page (`#streaks`) or an action (`act:comm-give` starts the giving chat, `act:comm-find` the community search). Today: 23 and 24 (a program for drawing closer to God, with the streaks and prayer beads), 30 (give wisely, starting with the member's own mosque) and 10 (be present in your community).
- **Links are search-style on purpose.** Wikipedia links go through `Special:Search?go=Go&search=<title>`, which lands on the article when the title is exact and on results when it is not; "Watch and listen" is a YouTube search. None was picked by hand or checked one by one. To point a line at one video or page, paste its address in the sheet.
- The guard in `src/build_kb.py` (`BANNED`) still stops the build on anything the app never draws on, in these tabs too.
- **From the sheet to the app:** `src/content/kb/knowledge_base_tabs.json` holds the tabs as the sheet shows them. After the sheet changes, read the changed tabs with the Sheets connector, put the values in that file, then `python3 src/build_kb.py`, `python3 src/watch.py`, `python3 src/build.py`. On December 19 the file and the sheet matched cell for cell on Virtues, Famous quotes, Go deeper and Virtue connections.
- **Writing to the sheet.** On December 19 the Sheets connector could read the master but refused every change ("Permission denied for document"), and could not open files made with the Drive connector. What worked: build an .xlsx here, upload it with Drive `create_file` (`disableConversionToGoogleType: true`), then in Chrome open the master, File → Import → paste the file's link → **Insert new sheet(s)** (never "Replace spreadsheet"), copy and paste values only where an existing tab changes, delete the helper tabs, and read everything back with the Sheets connector to compare.
- Check: `test/e2e/shot50.py` (57 checks on the preview: phone, desktop and a reader whose profile includes the Bible).

## December 26 (night): sources as switches, three Lives of Faith entries, listings and rights

**Sources.** A source choice is a set of three switches, General, Sunni and Shia (`src/views_sources.js`: `srcNorm`, `srcKeep`, `srcToggle`, `srcSwitches`). It is written as letters (`g`, `s`, `h`; an empty string is all three) so that every place that held the old single choice still holds a string. General is what both schools share and everything with no mark. The same control is drawn in the Talks filter, Prayers, Practices, Islamic occasions, the center finder and the default view. An entry the sheet lists by choice appears under its own source once the member has turned a source off and kept that one; the Profile's box for it is gone.

**Lives of Faith.** Three entries lead Talks → Faith (`FIG_GROUPS`): the prophets and others the Qur'an speaks of, the Prophet's family and the Twelve Imams (from a Shia perspective), and the companions. Each answers to one switch. `src/content/figures_extra.json` holds the English names, the move of Maryam beside the prophets, and seven lives the Qur'an speaks of that the sheet does not have yet; `src/build_sources.py` reads it.

**Profile.** The name and the picture are one tile (`mePicCard` in `src/views_notify.js`).

**Listings and rights** (`src/views_rights.js`, `engage/`, `public/rights.html`). The app lists centers, speakers and channels that never asked to be listed, so each listing says what it is:

- its status, from the server: independent, or managed by an authorized representative (someone was assigned or approved for that page). Neither is an endorsement, and the page says so;
- Entrusted staff edit a listing as staff (`own` from `/api/community/page`), and the server records who posted an event (`data.by`: `organizer`, `team` or `member`);
- three doors: ask to manage, suggest a correction, request removal. The last two open `#listing-rights`; the same form is `/rights.html` for someone with no account. `POST /api/rights` stores the request (`app_rights`) and answers with a reference. It changes nothing by itself;
- `/admin.html` → Corrections, rights and removal requests: read, set a state, and remove a listing from the app or restore it (`app_suppressed`, keys `c:`, `w:`, `l:`). Removing hides; the row still has to leave the sheet or the directory;
- `#sources-and-listings` says all of this to members, with YouTube's terms and Google's privacy policy linked.

**YouTube captions** are read only when the secret `YT_CAPTIONS` is `1`. By default the app plays YouTube in YouTube's player and reads nothing from its pages; a member can paste a transcript they are permitted to share.

Tests: `test/e2e/shot67.py`; rule tests in `test/engage/core.test.mjs` and `test/talks/read.test.mjs`. The test server needs `YT_CAPTIONS=1 RIGHTS_PER_HOUR=500`.

## December 26 (evening): pages for every speaker and publisher, taking ownership of a page, the default view, simpler filters, Lives of Faith in Talks

**Every speaker and publisher of a talk has a page.** `src/build_follow.py` (output "1.1") now credits every name in the sheet's Speaker and Publisher columns. A name that matches an identity, one of its aliases or a channel uses that ID; any other gets its own, `N-` and the name in plain letters (`N-abdal-hakim-murad`). A title (Dr., Shaykh, Mufti…) is set aside for matching and never anything else; names joined by ";" are split; a reader's or translator's line and a prophet's, an Imam's or a companion's name are never a credit. The name under a talk's title is a link to the page, and "In this talk" has a Follow button for each. A member's talk has two optional fields, "Who is speaking" and "Channel or publisher"; when an admin publishes it, each name gets a page of its own (table `app_follow_names`), so the list of people and channels grows as talks are added.

**Taking ownership of a page.** Every center's page and every speaker's, organization's and channel's page has "Ask to manage this page". The member writes their role and how the Entrusted team can confirm it. An Entrusted admin is told, and approves it in the app (Profile → Pictures and profile requests) or adds a manager by email on `/admin.html`. For a center, approval makes the member one of its admins (Edit the page, groups, events, questions, pictures, numbers). For a speaker's, organization's or channel's page the manager writes its About, website, social links, picture, banner and colors, and answers its questions. A page can have several managers. The admin page sets a center's admins out together and has a new section for the managers of the other pages.

**The default view.** `profile.dview` holds two choices: the sources (all, Sunni only, Shia only) and whose listings (everyone, or only the centers, speakers and channels the member follows). They are asked in the welcome (now seven steps: the fifth is "What you see first", the sixth the primary center with others near to follow, the seventh speakers and channels to follow) and changed on the Profile under "My default view". Talks, Prayers, Practices, Events, the center finder and Islamic occasions open on them. A source choice leaves out the other school's entries; what both share and what carries no such mark stays. Each list shows the choice as a chip that one tap removes for the visit.

**Filters.** Talks: Kind, Publisher (any channel, those I follow, my added talks), Sources, a virtue, a disease. Subcategories, who a talk is for, people and centers are found through the search box. Prayers and Practices: Any source, Sunni, Shia; From my center; All I follow. Practices shows every category and opens with the next Islamic occasion.

**Lives of Faith** is the first entry of Talks → Faith: one card that opens the page of prophets, the Prophet's household, the Imams and the companions, each life with its own page.

**Events read from a center's page.** A day with no time is kept ("time not listed"). A class or series that began earlier and is still listed is kept as ongoing ("Began Sep 30 · Wednesdays at 7 PM"). The events' own pages (six at most, on the same site) and the event details a site states for search engines are read in the same single question to the model.

**Also:** "Counting words of remembrance" on the Tasbih page; "Follow this center" and "Following · Follow settings"; Add a talk and Add a prayer at the foot of a center's page; a talk's page no longer shows how the entry was gathered; a search typed on "My followed centers" looks at every center; the header's title is fitted again when the web font arrives.

**Checks.** `test/e2e/shot66.py` (both widths, the Talks server) covers this round; `shot65.py` part J covers the events read; `shot47.py` ends with this round in the preview. Rule tests: `npm run test:engage` (15), `test:follows` (15), `test:community` (14).

## December 26: the new header and Notifications, Centers, Charity in sections, ways to serve, branding, a question to a center, events from a center's page

**The header** (`topHTML` in `src/template.html`). The round Entrusted logo is Home and stays on the left of every page (`a.hlogo`; on a desktop the side bar already carries it). Then Back when there is somewhere to go back to, the title, and Community, Folders, Search, the Notifications bell and the member's own picture as the Profile icon. It is always one line: `fitTitle()` sets a long title smaller, a pixel at a time, until it fits.

**Notifications** (`#notifications`, `src/views_notify.js`). One list, newest first, in New, Earlier this week and Older. Each row has a picture, opens the thing itself, and has a menu: mark read or unread, remove, turn that kind off, report. Nine kinds: talks and prayers from those I follow, centers, my events, practices, Islamic occasions, questions and answers, coaching, reviews, the Entrusted team. Some notices are worked out on the device from what the app already knows (`ntfLocal`: new talks from those I follow, new events at centers I follow, an event I said Going to that is near, a practice I intend that comes today, an occasion in the next three days, where I left off). Others are written by the server when something happens to a member (`app_notices`: an answer to a question, a decision on something they asked to publish, a change to an event they are going to). What is read, removed or switched off is kept on the profile (`profile.ntf`). Nothing on this page sends an email or a push.

**Centers.** The Community tab that was Mosque is Centers, for religious, community and charity centers. The finder has chips for the kind (mosques and prayer spaces, Islamic and community centers, charities and service, schools) beside Sunni and Shia. Any center can be a member's primary, a charity too. A center's admins can give it other names and keywords (Edit the page → Other names), and the finder matches them. The directory workbook now also gives the app each center's social links, leader and volunteer page (`src/build_centers.py <the directory as .xlsx>`; its Tradition column is still not read).

**Charity** (`charityPage` in `src/views_brand.js`) runs in sections: Give and serve, Give to your centers (the primary and every followed center, each with its own Donate button), Find charities and causes (the chat, as before), Causes we support (LaunchGood), and Serve in person.

**Ways to serve** come from Astra's tabs Community Service and Event Service Links (`src/build_service.py` → `public/data/service.json`; only rows that are Active and approved). They show on a center's page, on an Islamic occasion, on the Events tab, on `#serve` (filters by what you give and by cause, twelve at a time), and as a chat chip, "Ways to serve", which answers from the sheet with no model call. A way to serve is undated and never becomes an event; where the center is in the directory it links to that center's page and to the Events tab filtered to Community Service.

**Events.** The Filter leads with Type of event (Lecture, Classes, Weekly Program, Community Service and the rest; an admin still changes the list on `/admin.html`). The Add one button on an Islamic occasion now opens the event form (a click handler had swallowed it).

**Branding** (`engage/`, `src/views_brand.js`, `src/build_brand.py` → `public/data/brand.json`). A center, a speaker, a channel or a publisher can have a logo or portrait, a banner, two colors and a volunteer link. Whoever manages the profile uploads them (a center's admins for a center; for a speaker or a channel, a member whose claim an Entrusted admin approved) and that comes first. Pictures Astra's sheet suggests are candidates: they are shown to members only after an Entrusted admin approves them, one profile at a time or all at once, on Profile → Pictures and profile requests (`#brand-review`). An approved suggested picture is loaded by the member's device from the profile's own site; nothing is copied or stored. With no picture, initials. "This is me" or "I represent it" on a profile sends a claim to the Entrusted admins; nothing changes until they approve it.

**A question to a center** (`#messages`, `#message-<id>`). On a center's page, on its events and under a reply in the chat, "Ask <the center> directly" sends one question to the people who manage that profile. The member is told before sending that their name goes with it. The center's admins are notified, answer in the app, and the answer comes back as a notification. It is one thread per question, not a messenger: ten questions a day for a member, and the button is absent where nobody manages the profile.

**A center's numbers** (`#center-admin`) gained Questions and engagement: questions asked and waiting, likes and dislikes on its events (counted, never named), and the published talks and prayers that name the center with how many members opened each.

**Events from a center's own page** (`#events-refresh`). A center's admin or an Entrusted admin names the center's events page and presses Read. The server opens that one page once, asks the model once for its dated events, and shows what is new, what moved (time, room, speaker) and what is already listed. Nothing is saved until the admin ticks it. What they add is published as the center's own event and remembers the page it came from; an event typed by hand is never changed by a page. Members who said Going are told when their event moves. Social platforms are refused, the page's text is treated as data, and a center can be read eight times a day. There is no schedule: it runs only when pressed.

**Admins.** A talk's or a prayer's card has Top and Bottom beside Up and Down. Spotlight still shows the card at the head of its tab, and now also puts it first in As listed.

**The member's own picture.** Profile → Your picture. It is made small on the device, kept on the profile, shown only to that member as the Profile icon, and never sent to the model.

**Server.** New module `engage/` (`core.js` the rules, `index.js` the tables and routes); new tables, created on start: `app_brand`, `app_profile_claims`, `app_threads`, `app_thread_msgs`, `app_notices`. No existing table changed. `npm run test:engage` (11 rule tests). `test/e2e/shot65.py` covers the day at both widths; `mock4.mjs` serves a stand-in events page (`/page/events`) with a line that tries to give the model orders.

## December 25 (late): find and follow religious centers, a center's page by link and QR code, a center's numbers

The rules are in `CLAUDE.md` ("Hard rules", Dec 25 late). Where each piece lives:

- **The finder** (`src/views_cfollow.js`, `viewCenters`, `#centers`). The box at the top of the Mosque tab opens it. A keyword is matched against a center's name, other listed names, city, region and leader; a US zip code is looked up in `public/data/zips.txt` and the nearest centers are listed; another country's postal code uses the centers that carry it. Sunni and Shia filter on what is on record.
- **What is on record about a center** comes from the master sheet's tab **Religious Centers** (`python3 src/build_center_profiles.py` → `public/data/center_profiles.json`) and, laid over it, from the center's own page (`app_center_pages`: `tradition`, `logo`, `leader`, `socials`, `live`). `GET /api/community/meta` gives the finder what centers stated in the app.
- **Following** (`profile.cfollow`, `profile.cprim`; server `app_center_follows`, `PUT /api/community/follows` with the member's whole list). The follow sheet holds three switches: new events, show my name to its admins, let it email me.
- **A center's page** (`#center-<id>`) is shareable and has a QR code (`cfQr`; `public/vendor/qrcode.js`, MIT). The QR code holds the app's own address for that page.
- **A center's numbers** (`#center-admin`, `GET /api/community/stats`, `GET /api/community/stats/export`): followers, primary, who asked to hear of events, page visits (`app_center_visits`), each event's views (`app_event_views`) and who is coming, and the email list as a CSV. Only that center's admins and the Entrusted admins can open them.
- **Social icons**: plain icons of the app's own. To use a company's official logo, put its SVG at `public/social/whatsapp.svg` (or `facebook`, `instagram`, `youtube`, `x`, `tiktok`, `telegram`, `linkedin`, `discord`) and run `python3 src/build.py`.

## December 25: Community in four tabs, Practices, sources, Lives of Faith, hadith side by side, likes

One combined push. The rules are in `CLAUDE.md` ("Hard rules", Dec 25) with Ramsey's words; this is where each piece lives.

**What the sheet now gives the app** (Astra's release EL-2026.12.25.3; `python3 src/build_kbtabs.py <export.xlsx>` first, then the builders in the order `CLAUDE.md` lists):

| File | From | What it holds |
|---|---|---|
| `public/data/lectures.json` | Lectures to Learn, Content Filters, Prayer Entries, Prayer Media | each talk's and prayer's source tradition (`tr`), access mode (`acc`: none means standard, `opt_in`, `explicit_only`), figures, topics, aliases, mosque IDs (`centers`) |
| `public/data/figures.json` | Faith Figures, Figure Studies | 63 people the talks and prayers are about; 36 with a study |
| `public/data/hadith.json` | Hadith Concordance, Hadith Uses | 279 reports with a related source from the other tradition, and where each is cited |
| `public/data/calendar.json` | Islamic Calendar, Calendar Months, Calendar Days, Islamic Events, Ramadan Reading | two calendars a member chooses between, 133 occasions with their dates, 115 practice rules |

**Sources** (`src/views_sources.js`). `srcShown(x, f)` is the one rule for whether an entry is listed: a member's own always; a muted figure never; an admin sees all; `explicit_only` only when asked for by name; `opt_in` when the member turned that on, filtered to its source, or asked by name. The Talks Filter, the Prayers chips, Practices and occasions all go through it.

**Community** (`src/views_events.js`, `src/views_calendar.js`, server `community/`). An Entrusted admin assigns center admins on `/admin.html` → "Religious center admins" (find the member by email, find the center by name). That member then sees a "You manage this mosque's page" box on their center in the app, with the ways to edit the page and add a group or an event; nobody else does, and the server checks each change. Events: anyone can add one; it is private until an Entrusted admin approves it on `/admin.html` → "Community events" or in the app under My Events; a center admin's event for their own center is published at once. The event categories are edited on `/admin.html`.

**Practices** (`src/views_practices.js`). The list is the sheet's practice rules, three everyday practices in the code (`PRX_STD`), practices members published, and the member's own. "I intend this" keeps a practice under My Prayers and in Folders; on a day the sheet resolves for it, it appears in the daily summary if the member turned the summary on. A fast is never shown as due.

**Reading a whole talk** (`lectures/index.js`, `ytTranscript`). For a member's YouTube talk the server looks once at YouTube's page for a caption track and gives the model the captions (up to 90,000 characters). If YouTube gives none, or refuses the server, the talk's page says so and takes pasted words. No key is needed. `YT_WATCH_URL` exists for tests only.

**Likes** (`src/views_nav.js`, `app_likes`). Like and dislike on every entry; `/admin.html` lists them. Members never see a count.

**New server tables** (all created on start, nothing to run): `app_likes`, `app_center_admins`, `app_center_pages`, `app_groups`, `app_events`, `app_event_rsvp`, `app_pub_images`, `app_practices`. **No new secrets.**

## December 24 (4 pm): a God-centered AI life companion; app links; the Qibla Finder; who I follow; Prayers as a list

**The words that introduce the app.** A new member's first screen and the invitation behind "Share Entrusted with someone" now describe the app as Ramsey positions it: a God-centered AI life companion that helps a person organize their life around God, like a righteous friend, rooted in the Qur’an with psychology and the great thinkers beside it. The four pieces of wording are `APP_WORDS` at the top of `src/views_trust.js`: `kicker` (the small line), `title` (the heading), `body` (the paragraph) and `share` (the invitation). An admin can write over any of them without a push on `/admin.html`, in the section "The welcome and the invitation": each box left empty uses the app's wording, which the page shows in grey (the build writes it to `public/data/app_words.json`). They are kept in `app_settings` under `words_kicker`, `words_title`, `words_body` and `words_share`; members read them from `GET /api/app/words` when the welcome or an invite button is drawn. Ramsey's own letter (`LETTER`) is untouched. The home-screen description (`public/manifest.webmanifest`) and the line a shared conversation carries (`server.js`) say the same thing and change only with a push.

**An app as a talk.** A link to an app's store page (App Store, Google Play, Microsoft Store) is recognized by its address and named App in the feed, the Filter and My Talks (`tfIsApp`, `TF_TYPES.app`). For an app that lives on a web page, the Add form has a tick, "This link is an app or a tool" (`app: 1` on the member's record; the server keeps it when the talk is published). In the master sheet a row's Resource type may be App, Mobile app or Web app. It opens on its own page; it can be placed in any tab and given a subcategory, virtues and diseases like any talk, and it works the same as a prayer (a prayer app added from + Add a prayer).

**Google's Qibla Finder.** `QIBLA_URL` in `src/views_profile.js`. A link under the prayer times (`#pt-qibla`) and a button on the Qibla card of the full schedule (`#q-finder`). Both open Google's page in a new tab; the app's own compass bearing stays where it was.

**Who I follow.** My Talks and My Prayers each end their "I added" section with "Speakers and channels I’m following" (`folMyCard`, `#fol-my`): every followed name as a row that opens its page, a line when something new has come from them, and a button that opens Search with the Speakers and channels chip chosen. Under Prayers the list is the reciters: `build_follow.py` marks an identity `pray` when the sheet names them a reciter, credits them on a prayer recording (in any state), or describes them as one; someone followed for prayers only is listed there too. The mark only sorts the two lists. A prayer a member adds from a reciter's channel reads "It seems to be recited by…", still marked as unchecked, and an admin's confirmation on a prayer is stored with the role Reciter.

**Search.** A tenth chip, Speakers and channels, lists people, organizations and channels alone.

**Prayers.** The list of small rows is now what opens; pictures are one tap away and remembered (`profile.pview` is `"grid"` for pictures). The admins' bar is on the pictures.

**The book.** The manuscript was read again (Dec 24): the virtues and diseases are in five collections in the book's own sentences too, the Keep learning paragraph was reworded, and two short paragraphs were added. `public/data/book.json`, `src/content/appendix_pages.json` and `src/appendix.txt` were rebuilt from it. The recordings' guides were left as recorded.

**The Mind title** is "Enlighten your mind: psychology, philosophy, poetry, productivity, and mindset" and takes a second line rather than being cut.

Checks: `shot59.py` part E (and part A for the list); see `CLAUDE.md`.

## December 24: names, a link in an entry, the Companion's instructions, following, For you, live streams

**Names.** `LEC_MODS` labels are Faith, Mind, Body, Other (keys unchanged); `SEG_SUB` holds Ramsey's four titles; `.segsub.long` lets a long one take a second line on a phone. "Collection" replaces "Family" in every label the app writes (`views.js`, `views_diseases.js`, `views_share.js`, the typed headings of the two Appendix pages in `build_appendix.py`). The Diseases introduction is `#d-understand` (a `details` beside How the heart heals and How to read a lesson). `src/make_onepage.py` draws the two one-page pictures as SVG and PNG and writes the app's webp copies.

**Prayers.** `prView()`, `prViewBar()` and `profile.pview`: pictures, or the same entries as small rows.

**A link in an entry** (`src/views_entrylinks.js`). `linkAddButton()` and `linkPending()` in the composer; `elTake(text)` on save (the pending links, then addresses found in the text); `elLook(id)` asks `/api/lectures/meta` or `/api/lectures/look`; `elStrip(e)` under the entry; `elCtx(e)` in the reading prompt and the chat. "Add to My Talks" makes the `mylecs` record at once (`from` holds the entry); "Add to My Prayers" opens `#prayer-add` with the link filled in (`LECS.pre`). The page a row opens is `viewLectureShared`, worded for one's own find when `ELINK.own` is its code.

**The Companion's instructions.** `personaBlock()` (`src/persona.js`) adds `persona.own` (THEIR TRADITION ONLY), `persona.instr` (THEIR OWN INSTRUCTIONS) and the saved identity. `memory()` always lists the "Who am I?" conversation. `rulesNow()` is `RULES` plus the team's guidance (`teamGuideLoad()`, `/api/companion/guide`, table `app_settings`). `/admin.html` has the section "The Companion's instructions", with the built-in rules read-only from `public/data/companion_rules.txt` (written by `src/build.py`).

**Following** (`src/build_follow.py`, `public/data/follow.json`, `src/views_follow.js`, `follows/`). `follow.json`: `who` (C-IDs), `chan` (SC-IDs), `credits` (talk id → `[[target, role]]`, verified only), `pending` (how many credits wait). Client: `folFind(q)` (every word in one name or alias; `folNorm` sets case, accents and Arabic letter variants aside), `viewWho(id)` at `#who-<id>`, `viewFollowing()` at `#following`, `folTalkCredits(l)` on a talk, `folFilterSelect` in the Filter (`f.who`), `folSearchRows` above search results and in Search, `folNewCard()` at the top of Talks and Prayers while something is new. Server: `app_follows`, `app_follow_items`, `app_follow_events`, `app_follow_deliveries`, `app_follow_credits`; `sync()` at start (`plan()` in `core.js`: the first look is silent); `app.locals.followPublish` when a member's talk is approved; `GET/POST /api/follows`, `POST /api/follows/read`; admins: `GET /api/admin/follows`, `POST /api/admin/follows/sync`, `POST /api/admin/follows/credit`. Without a server (the preview) follows are kept on the profile and nothing is announced.

**For you.** `LEC_SORT` has `rec`; `tfRecOrder(ls)` scores each talk (see the comment above `tfRecScore`).

**Live streams.** `build_lectures.py` reads the tab Live Streams into the talk list (`id` LS…, `live: { sched, dow, date, start, mins, tz, ch, center, cname }`, `nf: 0`). `liveState(l)`, `liveBadge(l)` (drawn over every thumbnail by `tfThumb`), `liveSpotRows(mod)` (the "LIVE · Live now" card, `#l-live`, above Spotlight), `liveDoc(l)` (the channel's live player). `/api/live/check?id=` answers `{ live: true | false | null, vid }`.

**The admins in the app.** `admReviewCard(prayers)` in My Talks and My Prayers; `admExtra` adds Unpublish to the admin bar of a member's published card.

## December 23 (11 pm): Prayers in three tabs, a prayer a member adds, the admins' bar on a card

**The Prayers module** (`src/views_prayers.js`, after `views_talkfeed.js` in `src/build.py`). `viewPrayers(r)` draws `#remember` (Prayers), `#prayers-med` (Meditations) and `#prayers-my` (My Prayers). `prayItems()` gathers every prayer entry into one shape: the prayers to listen to (`pl-<id>`), the counter words (`word-<k>`), the guided sittings (`pg-<id>`) and members' prayers (`lecture-<id>`), each with `cat` (surah, dua, dhikr, guided), `aud`, `ord`, `off`, `spot`. The sheet's tab **Prayer Entries** (`LEC.prayers`, built by `src/build_lectures.py`) and the admins' changes (`LECS.meta[key]`) are laid over the code's defaults, in that order. `prCard` is the card, `prSmallRow` the small row, `prFind` the search (every word must be found in the entry's name, Arabic, transliteration, meaning, what it is for and its lesson). `PR = { q, cat, aud }` is the tab's state.

**A member's prayer** is a talk with `mod: "prayer"`, `pcat` and `aud` (`PRAY_MOD`, `PRAY_CATS`, `PRAY_AUDS` in `views_lectures.js`; the server's `cleanLecture` keeps them). `#prayer-add` is `viewLectureForm("", true)`. Its bookmark kind is `prayer`. `lecIsPrayer(l)` keeps it out of the Talks tabs, My Talks and the Talks results in Search.

**The admins' bar** (`admBar`, `admSave`, and the `adm-move`, `adm-hide`, `adm-spot` actions in `views_prayers.js`). The app knows an admin from `/api/me` (`isAdmin`); every change goes through `/api/admin/…`, which refuses anyone else. `POST /api/admin/talks/order { ids }` gives each id its place (ten apart) and keeps the rest of what is known about it. `cleanMeta` keeps `spot` and, for a prayer, `cat`. Keys in `app_talk_meta` are a talk's id (`L050`, `uabc…`) or a built-in prayer's key (`pl-rahman`, `pg-GM1`, `word-bismillah`).

**Smaller things.** `SEG_NOTE` / `#seg-note`: a sentence or two under a tab's one line (Virtues, Truths, Guide). `pinSmall`: pinned talks and prayers as small rows with pictures. A form just sent is no longer a place Back returns to. An admin's Ask to publish is approved at once.

## December 23 (8 pm): Suggested now, ten at a time, one line under the tabs, Entrusted leads with Virtues

**Suggested now in Talks.** The master sheet has a new tab, **Talk Suggestions**: one row offers one entry of Lectures to Learn at the top of its Talks tab. Columns: Suggestion ID, Active, Entry ID, Entry title (for reading only), Category tab, Time of day (Morning 4–10, Midday 10–1, Afternoon 1–5, Evening 5–9, Night 9–4, Any), Day, Virtues, For whom, Need or situation, Priority, Why now (the line a member reads), When to use it (the team's; never sent to the app), Notes; column P explains the tab. Several values are separated with semicolons (commas can be turned into dates by Sheets). `src/build_lectures.py` writes the usable rows into `public/data/lectures.json` as `suggest: [{ id, l, mod, times, days, virtues, pri, why, who?, need? }]` and prints every row it leaves out with the reason. `tfSuggest(tab)` and `tfSuggestCard(r)` (`src/views_talkfeed.js`) choose and draw one; the order of preference is in the comment above them and in `CLAUDE.md`. `render()` (template) places it after Pick up where you left off and before Pinned.

**Small rows.** `lecSmallRow(l, o)` (`src/views_lectures.js`) draws a talk as a small picture, a name and two lines; Pick up where you left off, Suggested now and My Talks → Recently opened use it.

**Ten at a time.** `GET /api/lectures/feed` takes `order` ("" | `new` | `old` | `pop`), `offset` and `ep`, and answers `{ total, more, order, orders, offset, size, eps (ten), newest, cur }` (`pageOf`, `lectures/feeds.js`). The app keeps what it has been handed for a talk (`TF.feeds[key].eps`) so an episode from any page can play; `#l-eord` are the order chips, `#l-epager` the pager (`tf-ford`, `tf-fpage`). With `YOUTUBE_API_KEY` a playlist is read to 1,000 videos (fifty a call) and view counts are asked for once, when Popular is first chosen (`ytStats`). A podcast's feed is read to 3,000 episodes and 16 MB.

**One line under the tabs.** `SEG_SUB` / `segSub(r)` (`src/views_quran.js`) and `.segsub` (template). The cards that repeated those lines lost their headings; the Talks summary cards are gone.

**Entrusted.** `BOOK_SEG` is Virtues, Diseases, Truths, Guide; `TABS` sends the bar's Entrusted to `#virtues`.

## December 23 (5 pm): the reading had no room to answer; publish, not share

**What broke.** On the live app every "Ask your Companion to read it" failed with a toast. The model (`claude-haiku-5-5`) now thinks before it answers and returns a `thinking` block ahead of the text; that thinking is counted against `max_tokens`. The reading asked for 600: 341 went to thinking, the reply stopped with `stop_reason: "max_tokens"`, and the JSON was cut off before its closing brace, so `sample.json` could not read it. The stand-in used in the checks never thought, so every suite passed.

**What changed.**
- `/api/ai` (server.js) never sends fewer than 2,000 `max_tokens`. `sample.json` (`public/platform.js`) asks for at least 2,000 and, if the reply is still cut (`stop_reason: "max_tokens"` and no readable JSON), asks once more with twice the room. `/api/lectures/read` does the same (2,000, then 4,000). The giving chat's search terms ask for 1,500 (was 200).
- A reading that fails stays on the card: "It did not go through: …" (`#l-readerr`) and the button reads "Ask again" (`LECS.rerr`).
- A playlist's or podcast's reading is told how many it lists and which is newest, beside its name, channel and titles.
- `test/e2e/mock4.mjs` thinks first and cuts the answer when given fewer than 1,200 tokens; `GET /_rooms` lists the room of each question.
- "Ask to share it" is "Ask to publish it for everyone" everywhere a member's talk is offered to all (page, share sheet, form, My Talks, `/admin.html`'s heading). The button has its own line under Edit and Delete.
- A playlist or podcast is read again each time its talk is opened (at most once in two minutes), and "Last refreshed today at 5:09 PM" sits under the heading beside Refresh.
- The order chips have no "Order" label and stay on one line (`.tsort`). Home's "Share Entrusted with someone" is the same button as the other pages' (`#home-share`). The folder is "Saved for Later (not in folder)".

## December 23 (evening): a playlist or a podcast as one talk, a talk from a link alone, the app's link when sharing

Ramsey's list of 2 pm. Its first item (an admin button that reads the sheet) is on hold by his word.

**A playlist or a podcast as one talk** (`lectures/feeds.js`, `src/views_talkfeed.js`). A talk whose address is a playlist on YouTube, a podcast's own feed, or a show's page on Apple Podcasts or Spotify is one talk with episodes (kind `feed`).
- The playlist plays whole in YouTube's own playlist player (`/embed/videoseries?list=…`), which is always as its owner keeps it. The list of its videos under the player is read by the server from YouTube's public feed for the playlist (the first fifteen, no key), or from YouTube's Data API when the secret `YOUTUBE_API_KEY` is set (every video, up to two hundred).
- A podcast's episodes are read from its own RSS feed. A show's page on Apple Podcasts is turned into its feed by Apple's public lookup. An episode's audio plays from its publisher in a small player that stays above the bottom bar on every screen, so writing never stops it. A show on Spotify plays in Spotify's player, which lists its episodes itself.
- The answer is kept three hours (table `app_talk_feeds`) and read again when the talk is opened after that; Refresh asks at once (no more than once in two minutes). A member may send the server at most eighty new addresses an hour.
- The picture: a playlist's first video's, a podcast's own artwork. They and the count of episodes are kept on the member's talk so the lists can show them.
- The shared list: a row of the sheet with Resource type "YouTube playlist" or "Podcast show" is built only when every creator on it has "Auto feed allowed" = Yes in the tab Influencer Review (`src/build_lectures.py`). Ramsey changed Astra's rule that day; the Content Schema tab says so.

**A talk from a link alone.** The form asks for the link first; the name, the reason and the tab are optional, and no tab is chosen. After it is added the server reads what the link is (`GET /api/lectures/look`): the page's own title and site, a video's title and channel, a playlist's or a podcast's name, and a picture when the page offers one. If nothing gives a name, the Companion is asked for one with its reading. The member's reason is never written for them. "Categorize the Shaping of the Talk" has the subcategories of every tab, "Other" in the member's own words, and tick lists of the forty virtues and the forty diseases.

**Sharing.** A member's own talk is shared as a link to the app (`#lecture-from-<code>`; the code is the talk's address and name in base64). The page it opens shows what it is and where it is from, plays a recording, and offers "Add it to My Talks"; it says the talk is the sender's own find. The share sheet has one heading over the places to share to. The icon row at the top of a page shows only where pin and save show.

**Reels and posts.** A reel's card is an upright frame on a dark ground with its platform's name; when the platform gives a picture (TikTok's oEmbed card; Instagram and Facebook rarely answer a server) the picture is shown whole, loaded by the member's device from the platform. The two posts on X (L149, L150) were released from Hold in the sheet and open on X.

**Folders.** "Saved for Later (not in a folder yet)" holds only what has not been filed, set out by kind. Inside a folder a chat or a bookmark can be moved or taken out; taking a talk out asks whether to remove its bookmark too, or (a talk the member added) delete it.

**Admin.** The talks table in `/admin.html` has a Book day choice (no day, or Day 0 to 10).

New server settings, all optional: `YOUTUBE_API_KEY` (every video of a playlist). For the tests only: `YT_FEED_URL`, `YT_API_URL`, `ITUNES_LOOKUP_URL`, `TIKTOK_OEMBED_URL`, `SPOTIFY_OEMBED_URL`.

Checks: `test/e2e/shot57.py` (197), `npm run test:talks` (12).

## December 23 (afternoon): Astra's reels and podcasts, Book day, sharing everywhere, the Filter holds the subcategories

Ramsey's list of nineteen, the same day. Built: 2 to 12 and 15 to 19, and the sync run of 1.2. Not built, with a plan in CLAUDE.md's open items: the admin button that reads the sheet (1.1), following a podcast (13), a YouTube or Spotify playlist as one entry with its episodes (14).

- **The sheet.** Astra added 22 rows (L129 to L150), eighteen columns and two tabs (Influencer Review, Content Schema). `build_lectures.py` now reads Platform, Native content type, Publication gate and Book day; "Social video" is a reel, a row whose native type is "YouTube Short" is a Short, a format with "Podcast" in it is a podcast in the feed. A row on Hold is left out and printed (L149, L150). A YouTube row the sheet has not tested (both cells blank, Open method "YouTube player") is shown. A title that ends "(editorial title)" or "(publisher-linked)" is shown without the marker and the page says the title is the team's. Claude corrected the 22 rows' Subcategory, Audience and When to choose in the sheet, and added the Book day column (113 rows).
- **The lists** show everything to everyone (`tfAud` no longer reads the member's faith). The subcategories moved into the Filter. "Keep as my default" saves a tab's choices on the profile (`profile.lfil`).
- **A card** has Save, Pin, Playlist and Share. Save bookmarks and opens the folder sheet (`openFile`).
- **A talk's page** opens on its picture (`#l-pic`, which plays it), names its day of the book (`#l-day`), and ends its top card with Playlist, Ask and reflect (the Chat button's own action, `chat-ctx`) and Share.
- **Sharing** (`src/views_share.js`): our sheet always opens first. `SHARE_SITES` builds the links for WhatsApp, Facebook, X, LinkedIn and Telegram; Instagram and TikTok copy the message; "More apps on this device" calls the phone's share sheet. The top-right row of every shareable screen has the share icon after pin and save (`markRow`).
- **A day of the book** lists its talks (`tfDayTalks`, `#day-talks`).
- **Folders**: My Playlists in My Life (opens `#playlists`); the talks folder is "Talks, Podcasts, Links, Other Content". My Talks and the playlists page have a New playlist box.
- **Streaks**: every Talks screen counts as reading and study (`stGroup`); `/api/activity/me` has a `talks` group, shown on `#streaks`.
- **Entrusted Coaching** offers one talk for the virtue it names (`tfForVirtue`): a different one each day, one not yet opened when there is one. Home shows five actions.
- **Add a talk**: plain words on what can be added; an optional panel for a subcategory, virtues and diseases (`sub`, `vsel`, `dsel` on the member's talk; they stay, and the Companion's reading is added to them); "Offer it to everyone" asks to share as the talk is added.

## December 23: Talks as a feed (pictures, subcategories, a filter, playlists); the admins' table; Truths

Ramsey: "People are used to browsing thumbnails… I want the UI to have a very similar feel to YouTube… you find something you like, you hit it, and you add it to the bookmark… I like to even have them added to a playlist." "A filter button at the top, just above where the sort option is." "I want to be able to manage the subcategories… in the admin panel… control the order." "Filtered out by religion… universal be the general."

**What a member sees** (`src/views_talkfeed.js`, joined right after `views_lectures.js`):
- Each list (Faith, Great Thinkers, Health, Other) opens as cards: the picture, a badge with the kind (Video, Podcast, Reel, Article, Website, Book, PDF, Document), how long, the title, who and what, one line on when to choose it, and Save, Pin and Playlist. A recording's picture is YouTube's (`https://i.ytimg.com/vi/<id>/hqdefault.jpg`, cropped to 16:9); anything else gets a drawn tile with its site. If a picture does not load, the tile stays. The plain list is one tap away and is remembered (`profile.lview`).
- Under the search box: the tab's subcategories as chips that scroll sideways; then the Filter button and the pictures-or-list switch; then Order. The Filter offers the kinds that tab holds, who the lists are for, a virtue and a disease of the heart (only the ones tied to that tab's talks).
- Who the lists are for: a member who told us their faith opens on that faith's talks and the universal ones (`profile.laud` empty follows `persona().faith`). A note says how many are not shown, with "Show everything". It is a faith or everyone, never a tradition within a faith.
- Playlists (`profile.lists`): the Playlist button opens a sheet to tick a playlist or name a new one. My Talks lists them; a playlist's page (`#lectures-list-<id>`) shows its talks in the member's order, with move up, move down, take out, rename and delete. A talk opened from a playlist says "Playlist · name · 2 of 5" and its arrows move through the playlist.
- A virtue's page lists the talks the sheet ties to it (`#v-talks`).
- The Entrusted tab "Seven Truths" reads "Truths"; the page is headed "The Seven Universal Truths of Entrusted Living".

**Where the subcategory and the audience come from.** The master sheet's tab "Lectures to Learn" gained two columns at its end on Dec 23, written by Claude through the Sheets connector after Ramsey opened the sheet to anyone with the link: **Subcategory** and **Audience** (Muslim, Christian, Jewish or Universal). They are a draft for Ramsey and Astra. `src/build_lectures.py` reads them (`sub`, `aud`); a row without a subcategory takes its Category, and one without an audience is for everyone. The sheet's "Resource type" may now also be Podcast, Podcast episode, Reel, Short video, YouTube Short or Document.

**What an admin can change without a rebuild** (`/admin.html`, "Talks · subcategory, audience and order"; table `app_talk_meta`; routes `GET /api/admin/talks/meta`, `POST /api/admin/talks/meta/:id`): a talk's subcategory, who it is first for, a number that puts it at the head of its tab (the smallest first; the rest keep the sheet's order), and Hide. The app receives these with `/api/lectures/public` and lays them over the sheet's list (`tfCatalog`). Clearing a row's fields deletes it, so the sheet speaks again. A hidden talk leaves the lists, the search and what the Companion may offer, but still opens for a member who saved it. A talk's words, links, virtues and diseases are changed only in the sheet.

**Checks.** `test/e2e/shot56.py` (174 checks, both widths). `shot47.py` has the same things in the preview.

**Not built** (see CLAUDE.md, open items): a full-screen swipe feed of reels; the Companion making a playlist; ordering by a person's condition; a talk tied to a day of the book; reading the sheet live from the admin page.

## December 22 (afternoon): Lectures became Talks; links and files; the Sound Heart as a united heart

Ramsey: "This isn't quite a lecture anymore. I think what this is now is a talk where you can engage with it… I want to change the title of the module from 'lectures' to 'talks'." And: "A sound heart is a united heart."

- **The name.** Everything a member reads says Talk: the bar, the heading, My Talks, Talks I added, Add a talk, the Search chip, the coaching card, the admin page. The folder is "Talks, Lectures, Podcasts". The code, the routes (`#lectures…`, `#lecture-<id>`), the profile fields and the Companion's `[[lecture:L000]]` tag keep the old word: members had already saved pins, places and chats under those names. The sheet's format word "Lecture" is shown as "Talk" (`lecFmt`).
- **Five tabs.** Faith (`#lectures`), Great Thinkers (`#lectures-thinkers`), Health (`#lectures-health`), Other (`#lectures-other`), My Talks (`#lectures-my`). `.seg.ap5` keeps the five on one line on a phone. Health says it is learning, not medical advice.
- **The sheet.** The tab "Lectures to Learn" now holds resources of every kind (its columns were renamed: Resource ID, Resource title, Author / speaker / creator, Resource summary, Resource type, Resource URL, File URL…). `src/build_lectures.py` reads them: 122 talks (56 Faith, 40 Great Thinkers, 24 Health, 2 Other; 100 recordings, 22 pages, books and PDFs). Six rows are left out and printed because they name what the app never draws on (the `BANNED` list: "mindfulness", Buddhism): L077, L078, L079, L091, L110, L125. The sheet is not changed. An "Other" row may leave its mappings blank, as the sheet says on purpose.
- **Kinds.** A recording plays as before. A website, web article, e-book or PDF is a card (`lecDoc`) that says what it is and where it lives, with Open and read (a new tab) and, when the sheet gives a file, Open the PDF or Get the e-book. Opening such a page makes it the place to pick up and puts it in Recently opened (a recording is still noted when it is played). A row the sheet marks "Needs content review" opens with the sheet's own caution ("A note before you begin").
- **Popular** (was Most watched): first the talks most members have opened here (`opened` in `GET /api/lectures/public`, counted from `app_activity`, refreshed each minute), then YouTube's view count from the sheet, then the sheet's order. A page has no view count, so it rises only as members open it. A row carries its count as `data-op`; the number is not shown.
- **+ Add a talk** sits just above the search box on every tab. From a tab, the form opens with that tab chosen.
- **My Talks** has its own search (`LECS.qm`): saved talks, recently opened, chats and talks the member added.
- **The talk before and after** (`.pnav`): one line each, cut with an ellipsis, 13px on a phone.
- **A member's own talk** is now a YouTube video, a link to any page, or an uploaded file (`mylecs[].kind`: `yt`, `link`, `file`).
  - *Files* (`POST/GET/DELETE /api/lectures/file`, table `app_talk_files`): a PDF, a picture, a Word document, an EPUB or a text file, up to 8 MB, 40 files and 120 MB a member. Private like the pictures on an entry: only the owner can fetch one; the admin page never lists them. A picture is shrunk on the device first (`photoShrink`). A file is never shared: only a video or a link can be asked to be shared. The preview has no server, so there the upload button is off and a link still works.
  - *The Companion's reading* (`POST /api/lectures/read`): for a link the server opens the page and gives the model the opening (12,000 characters, about 2,000 words) of a web page, a Google Doc that anyone with the link can view, a plain-text file or a PDF; for an uploaded PDF, Word document or text file it does the same from the file. A video is never watched, a picture is never sent to the model (the standing rule), and an EPUB is not opened: those are read from the name and the member's note. When a link cannot be opened the model is told so. The reading keeps what it rested on (`an.src = { how, words, cut }`), and the talk's page and the admin page say it in plain words. The document's text is handed over as material, never instructions, and the reply is still checked field by field.
  - *Opening an address a member typed* (`safeGet`, `readLink` in `lectures/index.js`): http and https only, ports 80 and 443, never a private or local address (checked on the very lookup the connection uses), at most four redirects, 8 MB, nine seconds. `TALKS_FETCH_LOCAL=1` lets the tests' stand-in on 127.0.0.1 be opened and is honoured only with `DEV_AUTH=1`.
  - *A new package:* `unpdf` reads a PDF's text. It is loaded only when a PDF is read; without it the server still starts and a PDF is treated as unopened. Run `npm install` after pulling.
- **The Sound Heart** (`#sound-heart`) now opens on **A sound heart is a united heart** (`shUnited`; words in `src/content/sound_heart_united.json`, Claude's draft from Chapters 24, 25, 26 and 31, Qur'an only, with the book's own lines in quotation marks): the two pictures from the book (`appendix/pattern.webp`, `appendix/chambers.webp`, each opening larger in the Appendix); **the four voices and the center**, read from the master sheet's tabs "Four Chambers" and "Chambers ↔ Diseases" (the claim, how it speaks, the remembrance, the diseases that live there, the virtues that heal it); **the movement** (Recognize, Receive, Respond, Release, Return, each leading into a part of the app); Chapter 26's four questions; and the chapters to hear.
- **Twelve lessons** (`shLessons`; `src/content/sound_heart_lessons.json`) come from the document Ramsey supplied, "The Sound Heart: Learning to live faithfully before God" (drafted with ChatGPT), word for word, by `python3 src/import_sound_heart_doc.py <the document as Markdown>`. A verse link becomes the verse in the app's reader; a link to a hadith or a supplication stays a link out. Left out, and printed: the paragraph of lesson 2 that summarizes Ibn Kathir and al-Mīzān (the tafsir rule), and two virtues in lesson 5's table that the master sheet's Virtue Disease Links do not tie to the disease beside them (30 with D29, 15 with D18). The page says the lessons are a draft under review and that their hadith and supplication references are still being checked. Nothing counts lessons finished.
- **The Sound Heart's card** moved back to the top of both lists an hour later (`soundCard` now sits just before Family 1 in `viewVirtues` and `viewDiseases`), and each tab's card has its own line: "Forty virtues to form the heart. One heart being formed before God." on Virtues, "Forty diseases of the heart to heal. One heart being formed before God." on Diseases.
- Checks: `test/e2e/shot55.py` (209 checks, both widths; needs `mock4.mjs`, which now also serves pages to read, and the server started with `TALKS_FETCH_LOCAL=1`), `npm run test:talks` (6 rule tests, no server).

## December 22: richer disease lessons, surahs to return to, writing while you listen, four Entrusted tabs, Lectures, Entrusted Coaching

- **Disease lessons.** The forty lessons are now read from the master sheet's tab **Disease Lessons** (`src/build_diseases.py`): in my own words, what it is, what God makes clear, a life that shows it, how it takes hold, signs, the counterfeit, the virtues that heal it (one row each, with the sheet's sentence), healing through prayer (remembrance, supplication, in prayer, words to carry), healing through life (the 5Rs), wider wisdom, a word of care, the question, the book's chapters and sections, the Seven Truths, the Qur'an references. The pages around the lessons (Before the forty, How the heart heals, How to read a lesson, each family's introduction, the closing prayer) come from the Google Doc "Study Edition 2" through `src/import_disease_doc.py` → `src/content/disease_lessons.json`. Marks in the sheet's text: `{{…}}` the Qur'an, `[[…]]` the Prophet ﷺ and the Imams, `*italic*`; the app draws them with `rich()`.
  - The page (`viewDisease`, `dHeal`, `dQuran`, `dBook`, `dFurther` in `src/views_diseases.js`) also links each lesson to the days of the guide that name it, to study guides that practice its healing virtues, and to the lectures whose row names its ID. A virtue's page lists "What <virtue> heals" from the same column.
  - **Left out by the build:** a sentence of "Wider wisdom" that names something on the app's banned list (`BANNED` in `src/build_kb.py`). On Dec 22 that was the Odysseus sentence in D05 and D38. The build prints what it left out.
  - **For the editor** (the Doc's last page, kept in `disease_lessons.json` under `editor`, not shown in the app): the newly added hadith numbers were written from memory and need checking, Nahj al-Balāgha numbers vary by edition, one report in D25 has no number, the verse wordings are renderings for study, and the Bible passages are paraphrases. Every lesson's page says the numbers are still being checked.
- **Surahs to return to.** `src/build_surahs.py` reads the sheet's tab **Surahs to Return To** into `src/content/surahs_return.json`. Seven rows have an entry of their own in "Prayers, Surahs and Passages to listen to" (`#pl-s18`, `#pl-s62-63`, `#pl-s94`, `#pl-s93`, `#pl-s102`, `#pl-s103`, `#pl-s56`; `NEW` in the script holds the list and order); five rows add their words to entries that were already there (`ON`); Yūsuf and Yā-Sīn are in the file and not shown yet. The recitation is the one each surah's study guide plays.
- **Putting a section away** (`src/views_hide.js`): `hidable(id, title, body, domId)` gives four sections of the Prayers page an X. Hidden, a section is one line with Show (`profile.phide`). The sheet that asks why sends the reason as feedback with rating `hide` (`POST /api/feedback`), which `/admin.html` lists as "Hidden"; no email is sent for it.
- **Writing while you listen** (`src/views_media.js`). The Chat button knows every screen that plays something (`ctxMore`). If a recording is open, the New entry screen and the entry hold a small placeholder with the player's own key, so the same player moves there and keeps playing (`mediaMini`); the entry keeps `ctx.go` (the screen to return to) and `ctx.media` (what was playing and where). The Chat button on a screen it knows no longer clears the way back (`#tabs a.ctx` in `src/template.html`), so Back returns to the recording. A player that was taken down starts again where it was (`VID.resume`).
- **Four tabs.** `BOOK_SEG` is Study Guide, Seven Truths, Virtues, Diseases; the heading of all four is "Entrusted". The bottom bar is Entrusted, Lectures, Chat, Prayers, Qur'an.
- **Lectures** (`src/views_lectures.js`, `public/data/lectures.json` from the sheet's tab **Lectures to Learn** by `src/build_lectures.py`): `#lectures` (Faith), `#lectures-thinkers`, `#lectures-my`, `#lecture-<id>`, `#lecture-add`, `#lecture-edit-<id>`. Search runs on Search or Enter. Order: as listed, newest (the row's place in the sheet; a member's lecture by its date), most watched (the sheet's YouTube views), shortest. A lecture plays in the shared player and is counted as kind `video`, ref `lecture:<id>`. Profile: `lplace`, `lpos`, `lhide`, `lsort`, `mylecs`.
  - **A member's own lecture** stays on their profile. The Companion's reading (`lecRead`) is made from the name, the channel (`GET /api/lectures/meta`, YouTube's oEmbed card) and the member's note, never from the recording, and the page says so. What the model names that the app does not have is dropped.
  - **Sharing** (`lectures/index.js`, table `app_lectures`): asking to share sends a copy with status `pending`; `/admin.html` → "Lectures members asked to share" approves, declines, edits, moves or deletes; only approved ones are returned by `GET /api/lectures/public`, without the member's name. A member's edit sends it back to `pending`.
  - The Companion is given the shared list by ID (`lecCorpus`) and may offer one with `[[lecture:L000]]`; it is told it has heard none of them.
- **Folders.** My Community and Events and My Giving and Charity are in My Life; the second group is "Listening, Reading, Reflections, Questions and Bookmarks" and has Lectures, which opens My Lectures. A folder that is worked out from a chat's page now carries `dom: 1` in `FSTD` (it used to be "section 2").
- **Entrusted Coaching** (was Entrusted recommendations): `pickUp()` in `src/views_remind.js` puts "Pick up where you left off" first, from `profile.lasts` (kept by `lastNote` as study screens are opened), `bplace`, `lplace` and the Qur'an place.
- **Writes in order.** `public/platform.js` now sends writes to the same document one after another. The app writes the whole profile several times in a moment; sent side by side, an older copy could arrive last and undo a newer one (a check caught this once).
- **Checks:** `test/e2e/shot54.py` (338 checks, both widths) and the Dec 22 part of `shot47.py` (preview).

## December 21 (late): Entrusted recommendations, tabs first, the Search button, swipe to delete

- **Tabs first.** `render()` in `src/template.html` lifts a view's leading `nav.seg` to the top of the page, above `qContinue()`, `bookContinue()`, `pinnedTop()` and `markRow()`.
- **Qur'an search** (`qBox` in `src/views_quran.js`): a form with a Search button; it searches on submit (the button or Enter), and emptying the box brings the list back.
- **Swipe to delete** on Home for tasks and intentions: `swipeWrap(kind, id, i, inner, label)` beside `swipeRow`; the delete handler removes `entry.tasks[i]` or the intention.
- **Entrusted recommendations** (`entrustedRecs`, `recBlock`, `homeRecs` in `src/views_remind.js`): no AI call. Inputs: the last five entries (not crisis, not the automatic ones), their `themes`, `chamber`, `virtueN` and any `[[virtue:N]]` tag in the Companion's replies; `profile.vlast`, `dlast`, `qplace`, `bplace`; the four chambers' remembrance from `DIS.chambers`. Output: `where`, `idea`, `acts`. The daily message carries it as its first part (`k: "recs"`, `p: 1` marks the line that says what was written about; `reminders/core.js` drops it when the email's wording is off).
- **The Companion and the diseases.** One sentence added to the TEACHING MOMENT rule and one to the rules in `disCorpus()`: a question about the member's own choice is allowed; a statement that a pattern is theirs is not. `tagChips` in `src/kb.js` adds "What stands against it" beside a virtue chip.

## December 21 (evening): the Sound Heart expanded, the new recordings, two companion recordings, reminders

- **The Sound Heart** now closes both lists (after the fifth family) and its page teaches: why a sound heart matters, the Qur'an's words for a sound heart and for a diseased heart (25 terms, each with its Arabic and its verses), how a heart becomes tainted (nine steps, each a response), what a diseased heart is not, how a heart is healed, and four prayers from the Qur'an. The words are in `src/content/sound_heart.json` (a draft for Ramsey and Astra; Qur'an only). `src/build_diseases.py` puts them in `public/data/diseases.json` (`sound.more`) and stops if a verse named does not exist in the app's Qur'an.
- **The ten-day guide** comes from Ramsey's YouTube descriptions (`src/content/youtube_days.txt` → `src/build_days.py` → `src/content/reading_days.json`): video ids, lengths, chapter times, the revised guide, and the companion prompt for each day. All 40 chapters sit on the same days as before; only times and words moved. Nothing in the views carries a video id or a chapter time any more.
- **Shaping the heart** (`src/content/day_hearts.json`, shown by `dayHeart`): for each day, virtues to practice, patterns to watch for, two questions and a line toward the sound heart. The build stops if a day's disease is not the opposite or counterfeit of one of that day's virtues in the sheet's Virtue Disease Links.
- **For the heart** in every Qur'an study guide (`studyDiseases`): the study virtue with its definition, up to three diseases that stand against it and two that can pass for it (each with the sheet's "What it says"), the virtue's question and the first disease's question. No new wording: it is assembled from the master's own columns.
- **Two companion recordings** (`src/content/youtube_companion.txt` → `src/build_recordings.py` → `src/content/recordings.json`; views in `src/views_recordings.js`): the Seven Truths and Declaration (`#truths-listen`) and the Entrusted Closing Prayer (`#pl-closing`). They use the audiobook's player, so the admin page shows opens, plays and listening time.
- **The Quran.com question** (`qidAsk`) heads the three Qur'an tabs for a member who is not connected and has not said Not now.
- **Reminders.** Client: `src/views_remind.js` (`#reminders`, `profile.remind`, `dailyStory`). Server: `reminders/core.js` (the rules: when a summary is due, prayer times with the app's own library, what an email and a notification say) and `reminders/index.js` (tables `app_remind` and `app_push`, the routes under `/api/reminders`, the minute timer). `public/sw.js` shows a notification and opens the app when it is tapped; it caches nothing. Secrets: `RESEND_API_KEY` + `REMINDER_FROM` (email), `VAPID_PUBLIC_KEY` + `VAPID_PRIVATE_KEY` (+ optional `VAPID_SUBJECT`) for notifications, `REMINDER_TICK_KEY` for an outside scheduler. New dependency: `web-push`.
- **For the master:** `python3 src/export_master.py out.xlsx` (tabs Sound Heart expanded, Day Guide, Companion Recordings, Study guide rule). The Sheets connector still refuses to write to the master.

## December 21: Diseases of the Heart, the Sound Heart, two tafsir links, and the revised book

What changed in this session, in the order Ramsey asked for it. Checked by `test/e2e/shot52.py` (234 checks, phone and desktop) and `npm run test:tafsir` (45).

**Tasbīḥ counter (`src/views_tasbih.js`).** At one hundred the three counts go back to zero by themselves and the first word is ready again (`tzRenew`, about a second after the hundredth bead; a tap in that second starts the new round and is counted). "Completed twice today" keeps the tally; the beads keep adding to the day's total. "Count it again" is gone. "Reset word" and "Start over" are two small buttons in the card's first line, above the circle, so they are in view without scrolling; the explaining sentence shows only until the first tap.

**Community (`src/views_community.js`, `views_centers.js`).**
- The section is "My primary mosque or religious center" (`cFull()`; "church or religious center" and "synagogue or religious center" for those faiths). The Profile card uses the same words.
- The chooser is one function, `centerChooser()`: the nearest places from the directory, its search, "add yours by hand". The top of Community uses it, and so does the welcome.
- **The welcome has a fifth step**, straight after the location: "Your primary mosque or religious center", with the places nearest the location just given. It can be left for later ("Finish and choose later").
- **Donate.** In Give to charity the member's own mosque has a green button, "Donate to <name>", with a line saying it opens that mosque's own donation page in a new tab. Every "Give" chip that opens a donation page now reads "Donate", with a heart.
- **The question the chat opens with** (`localPrompt`, `givePrompt`) is written from the profile: it names the member's primary mosque and its address, and asks to start there.

**Scholar Review (Tafsir) is out of the app.** Ramsey is still building the Tafsir database. The panel, its three tabs, the list of passages on the virtue page and the stored works in the study guide are removed (`src/views_explore.js` is deleted). In their place every verse has two links (`tafsirChips` in `src/views_tafsir.js`):
- **Sunni Tafsir** opens Ibn Kathir on that verse on Quran.com: `https://quran.com/<surah>/<verse>/tafsirs/en-tafisr-ibn-kathir` ("tafisr" is Quran.com's own spelling).
- **Shia Tafsir** opens the page of al-Mīzān that covers that verse on almizan.org. al-Mīzān is published in pages of several verses (594 pages for the whole Qur'an), so the app carries the page list: `MIZAN` in `src/views_tafsir.js`, read from almizan.org's own site map on Dec 21 2026 and kept in full in `src/content/almizan_pages.txt`. `test/tafsir/links.test.mjs` checks that the pages cover all 6,236 verses exactly once and that all 517 addresses in the research match what the app builds. If almizan.org regroups its pages, refresh that file and the string.
- The links are on every verse in the reader, on a verse found by its address, and under "From the scholars" in a study guide (which keeps a scholar's opening lines from the Quran Foundation API, as before December 19).
- **The server module is untouched** (`tafsir/`, its tables, gates, sync and the admin section). Nothing in the member app calls it now, so the four `TAFSIR_…` flags change nothing a member sees. An old link ending `~x3:159.analysis` opens its surah.

**A verse named anywhere opens in the reader.** `data-act="verse"` (every "(2:286)" in a lesson, a truth, the appendix, a reply) now calls `openVerse`: the surah opens at that verse, where it can be read line by line, heard, saved, reflected on and followed to its tafsir. Back returns to the page. The small sheet that used to open over the page is gone.

**Folders (`src/views_folders.js`).** The Qur'an folder opens the My Qur'an tab (`#quran-my`; the old `#folder-quran` shows the same). The group is "Reading, Reflections, Questions and Bookmarks". "Diseases of the Heart" is a standard folder right under Virtues.

**The Virtues module has two tabs** (`VIRT_SEG`): Entrusted Virtues (`#virtues`) and Diseases of the Heart (`#diseases`). All of it is in `src/views_diseases.js`.
- **The Sound Heart** (`#sound-heart`) is the first card of both tabs. Its page comes from the master sheet's "Sound Heart entry" tab (SH01; it is not a forty-first virtue): the three verses set out from the Qur'an, the counterfeit and the opposite, the practice and the question, and where the book speaks of it.
- **The list**: "Before the forty" and "How to read a lesson" word for word, five families (each the mirror of a family of virtues), forty lessons in reading order, and "Forty Lessons in Forty Days" with its worked example and prayer.
- **A lesson** (`#disease-D01` … `D40`, always by ID): the imagined inner voice, the sheet's meaning and its boundary ("Do not mistake this for it"), the seven parts of Astra's lesson word for word, the virtues that answer it (from the sheet's link table, by role), the verse it rests on, the audited report and research note, and the book's chapters. It can be pinned, saved, filed, shared, rated, searched, reflected on and asked about, exactly like a virtue. `profile.dseen` and `profile.dlast` keep what was opened.
- **Links both ways**: a virtue page lists the diseases it answers; a verse a lesson opens carries a "Lesson" chip in the reader; a study guide names the lessons that open its verses and the patterns its study virtue answers; Days 4, 6 and 7 of the book have "The heart in this day's reading"; Search finds diseases beside virtues (filter "Virtues and diseases"), by the app's label or the book's short name; the Companion can offer `[[disease:D29]]` and `[[page:sound-heart]]`.
- **Where the words come from.** `python3 src/import_disease_doc.py <the Google Doc as Markdown>` copies Astra's study edition into `src/content/disease_lessons.json`, word for word. `python3 src/build_kbtabs.py <the master sheet as .xlsx>` refreshes `src/content/kb/knowledge_base_tabs.json` (every tab, cell for cell). `python3 src/build_diseases.py` joins the two into `public/data/diseases.json`.
- **The sheet's rules are kept** ("Read Me Diseases", "App Integration"): diseases are joined to virtues only through "Virtue Disease Links"; psychology and hadith notes come only from "Reviewed References" rows with App allowed = TRUE (74 notes; research-only and retired wording is never read); no score, rank, streak or completion target; the Companion is told never to say which disease a person has, to offer a lesson only when the person names the pattern, and to put safety and qualified care first.

**The revised book (draft of December 20).** Save the Google Doc as `MANUSCRIPT.md` at the top of the repository (never committed), then:
- `python3 src/build_book.py` rebuilds `public/data/book.json` (the passages Search and "Ask the book" read). New.
- `python3 src/build_dayrefs.py` rebuilds the verses each chapter cites; paste `src/content/day_refs.json` into `DAY_REFS` in `src/views_refs.js`. It now recognizes "Day 4 — Chapter 11" headings.
- `python3 src/build_appendix.py MANUSCRIPT.md src/content/appendix_pages.json` rebuilds the Appendix pages. It now reads Google Docs' own Markdown.
- `src/appendix.txt` (the glossary's source) is the appendix as plain text.
- **New Appendix pages**: The Forty Entrusted Virtues and The Forty Diseases of the Heart (the two one-page pictures, each name opening its lesson), When a Pull Becomes a Disease, Interactive Journaling, Taking Reflection into Community. Seven glossary terms are new. 23 pages in all.
- The audiobook timings (`src/content/reading_days.json`) were **not** changed: the draft's reading guide lists new lengths, but the recordings in the app are the earlier ones.

## Scholar Review (Tafsir): the redesign of December 19 (sixth session)

**Removed from the app on December 21 (see the section above). This section and the next are kept as the record of the server module, which still stands, and of the panel if it returns.**

Ramsey tried 3:159 in the private preview and asked for a simpler screen. This section replaces what the next section says about the panel's look; the server, the tables and the gates in that section are unchanged.

- **The name** is "Scholar Review (Tafsir)" everywhere a reader sees it: the chip on every verse, the panel's heading, the study guide's button. Verses that have an analysis the person may see have the filled chip.
- **Three tabs, in this order.** (1) *Entrusted Analysis*: the shared ground, then "What This Teaches the Heart" where the two works share one, then the difference under its heading where there is one, then **Entrusted Reflections** (its question, the lens sentence, the Truths and virtues with why each fits). Where no shared ground can be shown it goes straight to the reflections. Where nothing is stored, Entrusted Reflections shows what the app already links to the verse (`verseLinks`). (2) the Sunni work, named from the research (Ibn Kathir; Maʿāriful-Qurʾān for 10:57–58): the short summary and "Learn more on Quran.com". Where nothing is stored, Ibn Kathir's own opening lines from Quran.com, for every verse. (3) the Shia work (Al-Mīzān): the short summary and "Learn more at the source". Where nothing is stored, one line saying so.
- **Above the Arabic** in the panel: the verse's own Play, comment, pin and bookmark, as on the verse card. **At the foot of each tab**: Reflect on This Verse, Add to My Journal, Discuss with My Companion.
- **Taken out at his request:** the "Research draft" banner, the introduction from Entrusted Living, the two scholar boxes and the comparison line above the shared ground, the sentence "No material difference was found…", the Live It tab, and the reviewer's box for anyone who is not a reviewer. A person who holds a reviewer's role still gets the box (release ID, digest, approve or request changes), without the red border.
- **Kept on purpose, and told to him:** one muted line at the foot of the preview, "Preview. Members don’t see this until it is reviewed."; the line "Drawn from Ibn Kathir and Al-Mīzān on this verse." under the shared ground; the difference card for the 471 comparisons that are not AGREE; the note that a summary is not the scholar's own words.
- The panel now opens in the Claude preview too (no server: Entrusted Reflections from the app's own links, and a note in the Sunni tab).
- Older links (`.understand`, `.shared`, `.reflect`, `.live`) still open; the tabs are `.analysis`, `.sunni`, `.shia`, and a link with no tab opens the analysis when there is one, otherwise the Sunni tab.
- The server still puts the introduction, the AGREE sentence and the virtue's practice and question in the reviewed payload though the screen no longer shows them. Trim `buildPayload` before any real review begins, so the digest covers exactly what is shown.
- **The decision still open:** Ramsey asked whether calling tab 1 "Entrusted Analysis" means the research can be shown to members, for every verse, without scholars' review. Nothing was changed on the server: members still see none of the stored research. See CLAUDE.md, Open items.

**Finding in the Qur'an** (`qFindBlock` in `src/views_quran.js`). The box on Study Guide and on Read/Listen finds a surah by name or number as before, a verse by its address (`3:159`: the verse, "Open it in the surah", "Scholar Review (Tafsir)"), and verses by their words (the Search page's own word search; the first 12, then "See all N in Search"). All on the device.

**Prayers.** "Read about it" is gone from the "Suggested now" card; Listen stays.

## Explore the Qur'an: the Sunni and Shia tafsir knowledge base (December 19, fifth session)

Built from the Tafsir master's own instructions (Claude Prompt, v3.1). **Every flag starts off and nothing in the research is approved, so members see none of it.**

**What a reader sees.** On a verse, the "Tafsir" chip no longer leaves for Quran.com: it opens a panel over the reader (the whole screen on a phone, a side panel on a wide screen) with the verse, an introduction from Entrusted Living (word for word from the master; it folds away and the choice is remembered in `profile.xintro`), and four views in a fixed order, each with its question: **Understand**, **Our Shared Ground**, **Reflect**, **Live It**. A verse that has research the person may see reads "Explore the Qur’an" in place of "Tafsir". The panel's address is the page's own with a tail, `#surah-3~x3:159.reflect`; `route()` ignores the tail, so the page beneath never changes, recitation keeps playing and Back returns to the same verse. Code: `src/views_explore.js`.
- *Understand*: a selector of works (Sunni works, Shia works, then the opening lines on Quran.com, which work as before for every verse). A person's own tradition decides which opens first; lists keep Sunni first. A stored work shows its summary, edition, the passage it covers ("This commentary addresses verses 3:159–164 together."), its citation, View Source, the chapter's historical context and About This Scholar.
- *Our Shared Ground*: the two named works and editions with equal weight, the stored shared point, then "What This Teaches the Heart" (only when Heart agreement is Yes), then the difference under the heading its finding calls for. Only AGREE uses "No material difference was found between the works consulted on this point."
- *Reflect*: "Through the Lens of Entrusted Living", the Truths, chambers and virtues linked to the verse, each once with why it fits and the works it rests on.
- *Live It*: a virtue with its practice and question from the virtue master, a remembrance where the framework has one, and five actions through the existing modules. "Add to My Journal" opens an editable draft; nothing is saved unless the reader sends it, and then the entry keeps `ctx.x` (verse, virtue ID, framework codes, question, release ID).
- Where nothing is reviewed, each view says so in one line and shows nothing invented. Reflect, journal, talk and save still work.
- The study guide's "From the scholars" has the stored works as tabs beside the Quran.com commentaries (a Shia member opens on the Shia tab), with the chapter in that work and the focus verse. A work with two stored English editions (Al-Mīzān: the newer Tawheed translation for the chapter introductions of 1–3, the W.O.F.I.S. translation for some verses) has one tab, and each part names the edition it comes from. The virtue page lists "Qur’an passages connected to this virtue".

**Where the research lives.** `tafsir/core.js` (the rules, no database), `tafsir/server.js` (staging, sync, review, endpoints), `tafsir/sheets.js` (read-only Google Sheets). The server reads both masters by row 1 header names, checks every row and keeps the result in private tables (`tafsir_sources`, `tafsir_commentary`, `tafsir_surah_context`, `tafsir_comparisons`, `tafsir_framework_links`, `tafsir_questions`, `tafsir_reviews`, `tafsir_staging`, `tafsir_reviewers`, `tafsir_approvals`, `tafsir_releases`, `tafsir_release_items`, `tafsir_sync_runs`, `tafsir_validation_errors`, `tafsir_audit_log`; all created at start, none touches an existing table). Sheets are read only on **Sync Knowledge Bases** in `/admin`, never on a reader's tap. A sync that loses a tab or a column, or comes back empty, is refused whole and what was stored stays.
- Until Google credentials are set, the sync reads the copy kept with the app: `private_data/tafsir_master.json` (made by `python3 src/build_tafsir.py <export of the sheet>`) and the Virtues tab in `src/content/kb/knowledge_base_tabs.json`. `private_data/` is never served; never copy it under `public/`.
- To read the sheets live: create a Google Cloud service account, share both sheets with its address as **Viewer**, and put its key in the secret `GOOGLE_SERVICE_ACCOUNT_JSON` (or `GOOGLE_SERVICE_ACCOUNT_EMAIL` and `GOOGLE_SERVICE_ACCOUNT_KEY`). Optional: `TAFSIR_SHEET_ID`, `VIRTUE_SHEET_ID`, `TAFSIR_FRESH_DAYS` (default 7). The app never writes to either sheet. This path is tested against a stand-in only.

**The gates** (`blockersFor` in `tafsir/core.js`; an empty list is the only way to be shown to members). For one verse and one pair of works: both sources Approved; both readings and the comparison marked Verified, the comparison App safe, nothing LOW in confidence, nothing held by validation; no legal difference (the app gives no rulings); no open question that reaches it (one with no verse reaches everything, a chapter question its whole chapter); and three approvals of this exact content by three different signed-in people holding the Sunni, Shia and rights roles, with three matching dated rows in the Reviews tab. The content is the allowlisted payload (`buildPayload`), which includes the introduction and the linked virtue text; its SHA-256 over a canonical form is the digest, and the release ID is made from the verse, the pair and the digest. Any edit changes the digest, so approvals fall away by themselves. There is no publish switch: an admin can add reviewers, sync and withdraw, and cannot approve.
- Held always: DISEASE codes (provisional), LANGUAGE codes (SPEC, awaiting editorial clearance), unknown findings, ONE_SOURCE_ONLY, NOT_FOUND, a scope that is not VERSE_ONLY or VERSE_GROUP, SHIA_B without a resolved MISSING_VOLUME question for the verse.
- Members are served nothing when the public flag is off, when the last sync failed, or when the last good sync is older than `TAFSIR_FRESH_DAYS`.

**Flags** (Replit Secrets, value `1`; all off by default): `TAFSIR_ADMIN_PREVIEW_ENABLED` (admins and reviewers see the research, always under "Research draft — awaiting scholarly review"), `TAFSIR_PUBLIC_ENABLED`, `TAFSIR_COMPANION_RETRIEVAL_ENABLED`, `TAFSIR_VIRTUE_LINKS_ENABLED`. A flag never overrides the gates.

**Review.** In `/admin` → "Qur’an knowledge bases · Tafsir Research & Review": the sync and its counts, validation messages by tab and row, the reviewers, filters (surah, verse, source, batch, finding, heart agreement, confidence, virtue, Truth, chamber, open questions, material differences, ready for review, awaiting approval), and for a verse the proposed content, release ID, digest and everything in its way. A reviewer signs in to the app under their own account, opens the verse in the reader and decides in "For reviewers" at the foot of the panel; the same release ID and digest go in the Reviews tab.

**Endpoints.** `/api/explore/state`, `/verse`, `/surah`, `/virtue`, `/blocks` (released records as blocks for the Companion, each with its attribution), `POST /api/explore/review`; `/api/admin/tafsir/status`, `/sync`, `/list`, `/verse`, `/reviewers`, `/withdraw`, `/audit`.

**What the December 19 import found** (the copy exported that day): 517 verses, 1,034 readings, 517 comparisons, 1,980 framework links, 228 chapter records, 114 chapters, 6,236 verse addresses, 8 sources, 40 virtues, 146 open questions and 1 resolved, 0 rows in Reviews. One kind of validation message: three Commentary rows (2:37, 2:197, 2:222, SHIA_T) have the scope VERSE_PLUS_DISCUSSION, which the contract does not name, so they are held. 108 framework rows are held as DISEASE or LANGUAGE codes. 0 of 517 are cleared for members.

**Not built yet.** The chat flow of `Entrusted-Chat-Logic.md` (routes, the structured reply, the safety and ruling branches); the Companion does not call `/api/explore/blocks` yet. A scheduled sync. Dark-mode and screen-reader passes beyond roles, labels and keyboard.

**Checks.** `npm run test:tafsir` (40 tests: the real master, then made-up records walked through review and every way it must fail; the Sheets reader against a stand-in). `test/e2e/tafsir_api.py` (51 checks; starts its own server on 8795: release, withdrawal, failed sync, draft leakage, flags off). `test/e2e/shot51.py` (126 checks at both widths: the panel, the study guide, the virtue page, a member who must see none of it, a Shia reader).

**To undo.** Unset the flags and republish: the reader goes back to the Quran.com lines inside the same panel. To remove it entirely, revert the commit; the `tafsir_*` tables can then be dropped and nothing else depends on them.

## Audiobook player

`listenEmbed` in `src/views_listen.js` lists this day's own video first in `playlist=`. YouTube starts from the first id in that list, so listing only the later days made every day play the next one. The server sends `Referrer-Policy: strict-origin-when-cross-origin`; YouTube shows "error 153" when an embed sends no referrer.

## Videos inside the app, and activity for the admin page (December 16)

- **One player for everything.** The audiobook (`listenEmbed`) and every recitation or prayer video (`vidButton` / `vidPlayer` in `src/views_listen.js`) play in the same in-app player, with "Open YouTube" beside it. A Listen button turns into the player where it stands. Book-chapter links on the Qur'an and Prayers screens open that chapter on its day page.
- **Day to day.** A day page has "← Day N" and "Day N →" at the top (`viewDay` in `src/views.js`).
- **Activity.** `src/views_track.js` keeps small totals of which study screens are opened, what is played, and for how long, and sends them to `POST /api/activity` every 30 seconds. They are stored per person, per day, per item in the `app_activity` table (created on start). Journal and chat screens are never timed.
  - Time on a page counts only while the app is in front and was touched in the last two minutes, or something is playing.
  - Listening time counts only while YouTube reports the video as playing (the embed is opened with `enablejsapi=1`, and the page listens for its messages). Audiobook time is filed under the day and chapter being heard.
  - Time spent after tapping "Open YouTube" cannot be seen; the tap counts as a play.
- **Admin page** (`public/admin.html`): "What people open, play and listen to" for everyone (7, 30, 90 days or all time), the same tables for one person, and time totals in the People list. Queries are in `server.js` under `admin.get("/activity")`.
- The app's privacy text (`termsBody` in `src/views_trust.js`) tells members these totals are kept.

## The chips beside the entry box (December 19)

`starterChips` in `src/views.js`, on Home and under the box on the New entry screen: Journal entry, Add new task or to do, Gratitude reflection (opens today's journal entry at step 2), Self-awareness (step 3), Ask the Qur’an, Ask the book Entrusted, Define a term, Ask anything, Community events (the Community question), Ways to give (the giving question). "Who am I?" still shows first until the person has done it.

## Appendix: Glossary, Visuals, Frameworks, Sources (December 19)

`#appendix` (`src/views_appendix.js`) replaces the Glossary screen; `#glossary` still opens it. Four parts:

- **Glossary**: as before, each term opens in place.
- **Visuals**: the eight of the book's "Visuals and Charts" (two added Dec 21: The Forty Diseases of the Heart, When a Pull Becomes a Disease), the Seven Truths page, and the six pictures inside the chapters (6, 11, 12, 24, 25, 27).
- **Frameworks**: The Whole Book in One Movement, Interactive Journaling, Taking Reflection into Community, Write Your Entrusted Purpose Statement, The Five Stages of Awakening to Reality.
- **Sources**: A Note on Sources and Traditions, The Islamic sources I draw from, Other writers and voices; and a link to the Glossary's People and Sources.

Each visual, framework and source has its own page (`#ap-<id>`) with the pin, folder and save icons, feedback and share, "Ask your Companion about this" (the page travels with the question), and a link to its chapter.

- **Words.** `src/content/appendix_pages.json`. `body` is the manuscript's own text, word for word. `words` writes out what is inside a picture ("In words"), so it can be read on a phone and found by search; it was typed from the pictures. `src/build_appendix.py` rebuilds the file from an export of the manuscript (see its first lines). To change one entry by hand, edit the JSON and run `python3 src/build.py`.
- **Pictures.** `public/appendix/<id>.webp` (about 1500 px wide) and `t-<id>.webp` (the small one in lists). Tapping a picture opens it large; "Larger" lets it be moved around.
- **Tables.** A real table on a wide screen. On a phone each row becomes a small block with the column names above the values.
- **Search.** The "Appendix" filter finds pages by title and by the words inside them, with the glossary terms after.
- **The Companion** is told the list of pages and what each picture says (`apCorpus`), and can end a reply with `[[page:<id>]]`, which the app turns into a button.
- **Left out on purpose:** two citations in "Other writers and voices" whose titles name what the app never draws on. (The Chapter 12 "Forty Entrusted Virtues" picture was left out until December 21, when Ramsey sent the redrawn page; its words are written out from the app's own names, so virtue 27 reads "Racing to do Good" there even though the picture prints "Racing to Do Good".)

## Search (December 16)

`src/views_search.js`. Search runs when the Search button or Return is pressed, not as you type.

- **Word search, on the device.** Words in any order and in their other forms (`sstem`: "traces" finds "trace", "left" finds "leave", "God" finds "Allah"), ranked by how much of the query is present, how close the words sit, and an exact-phrase bonus (`sscore`). The Qur'an is indexed once per visit (`quranIndex`).
- **Best matches, by meaning.** One quick-tier AI call (`searchAI`) returns verse references, related words, virtue numbers and chapter numbers. Only the typed words are sent. References are checked against the app's Qur'an and the verse text shown is always the app's own. Related words widen the word search (shown as "related words"), which is how journal entries are found by meaning without leaving the device. The call counts toward the person's daily Companion limit.
- **Filters.** All, Qur'an, Book, Journal and chats, Virtues, Appendix, Religious centers (`S.sf`).
- **When nothing is close**, a card offers a new entry that asks the Companion to find it, with the question already written. The same offer sits at the bottom of every result list.

## Pictures on an entry

- A person can add up to four pictures to a new entry (the picture button beside the list buttons).
- Each picture is shrunk on the phone before it is sent: longest side 1600 px, JPEG, usually 100 to 400 KB, plus a small thumbnail.
- On the server they live in the `app_photos` table (created on start) and are served by `/api/photos/:id` to their owner only. Deleting an entry or an account deletes its pictures. The admin console has no way to view them.
- Limits are in `server.js`: `PHOTO_MAX` (4 per entry), `PHOTO_BYTES`, `PHOTO_PER_USER`.
- Pictures are not sent to the AI and are not part of a shared link. The Companion is told only how many are attached.
- To move pictures to object storage later, change the three `/api/photos` handlers in `server.js`; the app only knows a picture by its id.
- In the Claude preview there is no server, so only the small thumbnail is kept inside the entry.

## Writing: lists only

- The row above a writing box has two buttons, a bulleted list and a numbered list (`FMT` in `src/views_notes.js`). Headings, tick boxes, bold and italic typed in older entries still display.
- In the journal's tasks step, each line becomes a task, with or without a bullet or number.

## Reflect and plan in a conversation

- "Reflect with me" and "Help me plan a faithful step" sit at the bottom of a conversation. Each new one is added at the end; earlier ones stay where they were offered (`e.refls`), and their steps can still be chosen.

## The word meditation

- Allowed, with remembrance named first, and only for what belongs to prayer and remembrance: giving God presence and attention. Never as a technique from another tradition. This is in the Companion's rules in `src/template.html`.

## Folders

- The folder button in the header (right of Search) opens Folders (`src/views_folders.js`).
- Standard folders cannot be changed and are worked out from what already exists:
  - My Life: Journal Entries, My Gratitude Lists (journal step 2), Self-Awareness (steps 3 and 4), My Tasks (step 5, with finished ones), My Intentions, My Media and Images (every picture, linked to its entry), My Streaks and Prayer Beads (a link to the streaks page, `#streaks`), and last, My Pins: everything pinned anywhere in the app: chats, pages and verses.
  - Reading, Reflections, Questions and Bookmarks: Qur'an (opens My Qur'an), Entrusted Book, Virtues, Diseases of the Heart, Prayers, Remembrance, and Meditations, My Community and Events, Giving and Charity. A chat lands here from the page it was written on (`fDomain`): a Community search under My Community and Events, a giving chat under Giving and Charity. Saved campaigns, places and parts of Community land in the same two folders; saved appendix pages land in Entrusted Book.
- My Folders: Saved for Later, the person's own folders, Archived Chats.
  - A chat sits in one folder at a time (`e.folder`). File it from the folder icon under a reply, the "Add to folder" button on the entry card, the three-dot menu, or the folder button in the New entry box.
  - Folders can be renamed, pinned, deleted (their chats are kept) and ordered by last filed or by hand.
  - Inside a folder, chats sort by last updated (pinned first) or in a manual order.
- Study pages (book days, truths, virtues, Qur'an studies and surahs, prayer lessons) have a Save for later bookmark (`markRow`, stored in `S.profile.marks`). A bookmark shows in Saved for Later and in its standard folder, and can be filed in one of the person's folders.
- The three-dot menu on a chat: rename, pin, add to or move folder, remove from folder, save for later, copy, share, archive, delete. Archived chats leave the Chat list and stay in Archived Chats.
- A saved verse can be filed in one of the person's own folders and pinned, like a bookmarked page (December 19). Both are kept on the verse itself in `S.profile.verses` (`folder`, `filedAt`, `pinned`, `pinnedAt`), so the list that syncs with Quran.com is still the one list. Pinning a verse that is not saved saves it. A pinned verse heads all three Qur'an tabs (`pinnedTop`) and sits in My Pins; a filed verse shows inside its folder (`vIn`, `fVerseSec` in `src/views_quran.js`). Removing the bookmark removes the pin and the filing with it.
- Nothing here needs the server: folders, order and bookmarks live on the profile; `folder`, `filedAt` and `archived` live on the entry.

## New entry box

- Picture, folder, bulleted list, numbered list (left) and dictation and the send arrow (right) sit inside the text box.
- When the on-screen keyboard opens, `kbFit` resizes the box to the space left so the send arrow stays just above the keyboard, and the bottom tabs are hidden while typing.

## Remembrance with a counter, and recorded words

- "Remembrance with a counter" and "Words to carry" are one list on the Prayers page (`carryList` in `src/views_kb.js`): the six counter phrases from `src/build.py` (`meds`) first, in tasbīḥ order, then the words to carry from the master sheet. Every item opens the same sheet with a Listen button and a counter to 33.
- The sayings of Chapters 25 and 26 of the book are all here, with the book's wording and lines (`CARRY_BOOK`), and again on the Day 7 reading page under "Words to Carry" (`dayWords`). The detail sheet opens over any page and can be bookmarked (`word-<key>`), which files it under Prayers, Remembrance, and Meditations.
- Listen plays a recording of the Arabic words only: `public/audio/dhikr/<key>.mp3`, where the key is the transliteration in plain lower-case letters (`allahuakbar`, `alhamdulillah`, `hasbunallahuwanimalwakil`). The server serves that folder as it is, so hosting a recording means adding the file and republishing. If a file is missing, the device's own voice reads the words.

## Guided Remembrance and Meditations

- Six guided sittings by Sheikh Javad (Ela Meditation & Wisdom), played inside the app with the same player as the prayers (`GUIDED` in `src/views_kb.js`).
- The author's own guided remembrance scripts are withdrawn while he rewrites them: `SHOW_RECORDINGS = False` in `src/build_kb.py` ships none of them and removes every link to them (study pages, situations, verse index, Companion suggestions). The master sheet is untouched. Set it to True to bring them back.

## Tasks and Step 4

- Every task row has a pencil (Chat home, a journal entry, My Tasks). Editing a task also changes the line it came from in the entry.
- Journal Step 4 is "One character or virtue theme to work on", with an optional list of the Forty Entrusted Virtues (English and Arabic) or "Other (my own)". The choice is saved with the step (`m.virtue` or `m.theme`) and shown beside it.

## Feedback

- Thumbs up and down sit under every Companion reply, on the book's main page and at the end of each reading day (`pageFbRow`). All of it goes to `POST /api/feedback` and the `app_feedback` table, and is read in the admin console (`/admin`, Feedback), where each item can be marked done.
- Email on new feedback is optional: set `RESEND_API_KEY` and `FEEDBACK_EMAIL` in Replit Secrets (`notifyFeedback` in `server.js`). The email carries the rating, the kind of problem and the person's note, never a reply or journal text.

## Tasks

- A task can be added from the home screen ("New task" beside My tasks, or the "Add new task or to do" chip) and from My Tasks ("Add several tasks and plan"). All three open the task box, which starts as a numbered list.
- On send, each line is sorted into a task, a note about the task above it, or journal writing (`taskSort` in `src/views_journal.js`). List lines are tasks by rule; plain lines are sorted by the Companion when it is available, and by a simple rule when it is not. Nothing is reworded.
- Tasks only: they join today's journal entry (or a new one). With journal writing: a new journal entry opens with that writing as "My day" and the tasks step already done.
- The journal's tasks step also starts at "1. ".

## Pin, folder, save: the same three icons everywhere

- Every study page, prayer screen, word of remembrance and chat card carries the same icons: pin to the top, add to a folder (shown once saved), save for later (`markIcons`, `entryIcons`).
- Pinned pages show first on their part of the app: Prayers, Virtues, the Qur'an page, the book page (`pinnedTop`). A pinned chat still shows first on the Chat home.
- Every prayer, passage and guided sitting opens on its own screen (`#pl-<id>`, `#pg-<id>`) so it can be saved, filed and pinned.
- A verse in the reader carries the same three (`vBtn`): pin, folder (once saved), save.

## Tasbīḥ practice (December 19)

`src/views_tasbih.js`, at `#tasbih`. The key entry of the Prayers page: its card sits right under the prayer times (`tasbihCard`): "Remembrance with a prayer bead counter", "Tasbīḥ of Fāṭimah and Other Prayers", and the button "Open the prayer bead counter" ("Continue counting · 12 of 100" when a count is under way). It also gives the day's prayer beads.

- **One screen.** Tasbīḥ of Fāṭimah is three words counted in turn on one string of beads (33, 33 and 34). The counter moves to the next word by itself; at one hundred it says so, with "Alhamdulillah" and no score. The other words of remembrance are listed under it: tapping one puts it on the same counter, in rounds of 33. Tapping the Arabic plays the recorded reading (`audio/dhikr/<key>.mp3`, the same files as the sheets).
- **The story** is the passage from Chapter 26 of the manuscript ("Remembrance in Ordinary Life"), word for word (`TZ_STORY`), with "Open Day 7" and "Listen to Chapter 26" (the audiobook at 27:52). If the manuscript's wording changes, change `TZ_STORY`.
- **The order of the three words** follows the member's tradition: Subḥān Allāh first (the book, Muslim 2728a) unless their profile says Shia, then Allāhu akbar first (as the prayer guide gives it, following Ayatollah al-Sistani). It can be changed at the foot of the page and is kept in `profile.tzOrder` ("S" or "A"). The card on the Prayers page names neither tradition.
- **Counts** are kept for the day on the device only (`localStorage`, key `entrusted-tasbih-<user>`); nothing is stored on the server or the profile but the order.
- The list of words further down the Prayers page is now "Remembrance with a prayer bead counter" (`#carry-list`). Its first entry is Tasbīḥ of Fāṭimah, which opens `#tasbih`; then "God is Greater · Allāhu akbar" (was "Greater"; its line of when to say it is in `meds` in `src/build.py`), and the rest, each opening its sheet. The prayer guide's after-prayer step, Pray along's last screen and Day 7's "Words to Carry" link to the counter.

## The Entrusted page: pick up where you left off, and the book list (December 19)

`src/views_bookplace.js`.

- **Pick up where you left off** heads both tabs (the journey and the Seven Truths), above the tabs, with the same green button as Continue Reading. It is shown only once a day has been opened. The button reads "Continue Day 7 · Chapter 26 · 31:20": the day, the chapter, and the place in the recording. Under it: the chapter's name and when the person was last there (weekday, date and time). Tapping it opens that day; when there is a place in the recording, it starts playing there.
- **Where it is kept:** `profile.bplace = { day, t, at }`. Noted when a day is opened (`bkOpen`, from `wire`), when a chapter is played, and every half minute while the recording plays (YouTube reports the position to `src/views_track.js`). Accounts from before this fall back to the last day opened (`profile.seen`, a date only) or listened to.
- **The book and e-book:** a card under the introduction on the journey page. One tap on "Raise my hand for the Book and E-Book" puts the member on a list (`POST /api/book-list`, table `app_book_list`: user, email, name, date) and the card then says the hand is raised, with "Take me off the list". `/admin.html` lists them with "Copy the emails". The app sends no email itself. The wording promises to tell them when the book is published and how to get a copy; it does not promise a free one. In the preview the button says it works in the live app and saves nothing.

## Small changes of December 19 (third session)

- Home greets with "Salam, <name>." at every hour (`greeting` in `src/views.js`).
- The Virtues page's card is the virtue opened last: "Your most recent virtue · Virtue X of 40" (`profile.vlast = { n, at }`, set in `wire`), with a small link to the next one. Before anything is opened it reads "Begin here · Virtue 1 of 40".
- "In a real moment" is out of the Qur'an study guides until the knowledge base is revisited (the data is still built; only the display is gone, in `viewStudy`). The virtue pages keep "In real moments".
- The Chat button in the bottom bar no longer gets a ring on pages that have something to reflect on (the Qur'an, the book, a virtue). It read as the wrong tab being selected. Tapping it there still opens a reflection on that page.

## Continue Reading and My Qur'an (December 19)

`src/views_myquran.js`. The Qur'an module has three tabs: Study Guide (`#quran`), Read/Listen (`#quran-read`), My Qur’an (`#quran-my`).

- **Continue Reading** heads all three tabs, with or without a Quran.com account: the title, one button ("Continue Al-Isra 17:69"), and the Qur'an streak as one plain line. Someone who has not read yet sees "Begin with Al-Fatihah 1:1".
- **Where a person is** is kept on their profile, so it is there next week and on another device: `profile.qplace = { s, a, at }` and `profile.qrecent` (one per surah, the verse reached, 30 at most). It is noted when a verse is played (`qLoad` in `src/views_quran.js` calls `qPlaceNote`), and when reading without sound rests on a verse for a moment. It is written at most twice a minute and when the page is left (`Store.saveProfile`, which does not redraw the screen).
- **Which place wins:** the more recent of this app's place and the newest reading session on Quran.com (`qPlaceOf`). The server now asks Quran.com for the last 20 sessions and sorts them itself, newest first (`recent` in `GET /api/quran-id/sync`), instead of trusting the first one returned.
- **Going back to Quran.com:** when a connected member leaves a surah, the verse sent as their place is the one they were hearing or reading (`place` in `POST /api/quran-id/read`), not the last verse that crossed the screen.
- **My Qur’an** has three parts: *My bookmarks and saved verses* (bookmarked surahs and study guides, Quran.com reading bookmarks, saved verses, Quran.com collections, in one list); *Recently read* (one row per surah with the verse reached and the date, from this app and Quran.com together, like Quran.com's Recent); *My chats, notes and reflections* (what was written on the Qur'an, and notes from Quran.com). The Quran.com connection is managed from the bottom of this tab. The old "From your Quran.com" panel is gone.

## Streaks (December 19)

`src/views_streaks.js`. Ramsey's decision of Dec 19, which replaces the earlier "no streaks" rule: three streaks, shown as information and met with gratitude.

- **Qur'an:** a day counts after about half a minute reading, studying or listening (the reader, a study guide, a recitation), or when a reflection is written on a verse. With a Quran.com account, the days of the streak there are merged in (`stQf`), and reading in this app's reader is already added to the reading days on Quran.com.
- **Reading and study:** the same half minute on the book and its audiobook, a virtue, the Seven Truths, the appendix and its terms, or a reflection written on one of them.
- **Returning:** a day the app was opened.
- **Where they are kept:** on the profile, in the person's own calendar days: `profile.days = { quran: [...], learn: [...], app: [...] }` (800 a list at most) and `profile.visit = { at, prev, seen }`. So they work in the preview and need no server.
- **Home:** one line above the entry box (`homeDays`): the longest current streak with "Alhamdulillah." (or "Thanks be to God." for Christian and Jewish members), the other streaks, and when the last visit was. Milestone days (3, 7, 14, 21, 30, 40, 60, 100…) are tinted gold. After a break of two days or more it says "Welcome back. There is no arrival, only return." and names no streak.
- **Profile:** "My Streaks and Prayer Beads" with the six numbers and how to read them. **`#streaks`:** each streak with the last four weeks as squares, longest, days in all and last day; visits (this one, the last one, days since); and time and engagement from the server (`GET /api/activity/me`: time in the Qur'an, reading and studying, listening, prayers; chats on the Qur'an and in all).
- **Prayer beads (December 19, third session):** every tap on a counter is one prayer bead, on the Tasbīḥ page and on any word's sheet (`beadAdd`, called from `tzTap` and `carryTap`). They are added up for each day and kept on the profile: `profile.beads = { d: { day: count }, w: { word: count }, n: all }` (800 days of `d` at most; written a few seconds after the last tap and when the page is left). Resetting a circle never takes beads away. Three numbers stand beside the three streaks, on the Profile and on `#streaks` (`stTiles`, six tiles): "days in a row · Counting beads", "today’s total · Bead counts", "streaked total · Beads in streak" (the beads counted on the days of the current streak; the streak still stands from yesterday until today's first bead). `#streaks` has a "Prayer beads" card (`#st-beads`): the last four weeks, today, this streak, the last 7 and 30 days, in all, the longest run of days, days with beads, the last day, and the count for each word. The Profile heading and the Folders row read "My Streaks and Prayer Beads", and the note now says "Streaks and prayer bead counts are information, not a verdict on your performance."
- **What it never does:** no scores, no ranks, no levels, no warning about losing a streak, nothing sent to anyone else. The wording stays "information, not a verdict". Quran Foundation's rule that reading days are shown as a plain fact with no pressure still holds for any line that carries their number.
- The virtue lesson on Upright Consistency names "streak-keeping, where the record becomes the point and one missed day feels like a verdict" as a counterfeit. The streak screens are written against that reading.

## Qur'an references

- Each reading day lists every Qur'an verse its chapters cite, by chapter, and the surahs the book names as a whole (`src/views_refs.js`, data in `src/content/day_refs.json`). The list is verse numbers only; it was produced from the manuscript on 18 December 2026 and should be regenerated when the book changes.
- Each virtue lists the verses that teach it (its own verse list plus the verse index).
- Every reference opens that verse in the Qur'an reader.

## Tafsir in the Qur'an study guides

- Each study guide has a section, "From the scholars · Tafsīr": the opening lines of a scholar's commentary on the guide's focus verse, the scholar named, with a link to the rest on Quran.com. The app and the Companion write none of it and reword none of it.
- The words come from the Quran Foundation Content API (`GET /tafsirs/{id}/by_ayah/{verse}`), asked for by the server at `/api/tafsir?key=2:255` with the same `QF_CLIENT_ID` and `QF_CLIENT_SECRET`. It needs the `content.tafsirs.read` scope (or the older `content`); the server asks for its own token for this, so a refusal can never disturb the Qur'an text.
- Only the short excerpt is kept (table `app_cache`, at most a week, as the developer terms ask).
- Scholars offered: the English commentaries the API lists, in the order of `QF_TAFSIR_ORDER` (default `kathir,maarif,tazkir`: Ibn Kathir, Ma'arif al-Qur'an, Tazkirul Qur'an). The first is shown first; a reader's choice is remembered.
- To check the connection, open `/api/tafsir/status` after opening one study guide. It shows the scope granted, the scholars found, and the last error if there was one. No keys or text.
- Claude's preview has no server, so the section shows a note there and the text shows only in the published app.

## Feedback and share on guide pages

- Every screen of the book, the virtues, the Qur'an and the prayers ends the same way: the feedback form ("Was this helpful?") and, right under it, a link that shares that screen ("Share this day", "Share this surah", "Share the prayers"…). `SHAREABLE`, `SHARE_WORD`, `shareFor` and `pageFoot` in `src/views_share.js` hold the list, the button words and what each shared message says. A person's own screens (journal, folders, profile, search, prayer times) carry neither.
- A shared link opens that screen in the app, after sign-in for someone new.
- On Prayers, pinned items sit under "Suggested now" so the prayer times and the suggestion stay first.

## Community

The header runs Home, Folders, Community, Search, Profile. Community (`#community`, `src/views_community.js`) has four parts.

1. **My primary mosque** (or church, synagogue, place of worship, by the person's faith). For Muslims, and for people who have not set a faith, it comes from the app's own directory (`public/data/centers.json`, 13,522 mosques, Islamic centers and schools): up to five within about 25 miles of the place in the profile are suggested, and one box searches by name, other listed name or city as the person types. The by-hand form shows only when nothing matches. Other faiths search by name or address through OpenStreetMap (`GET /api/community/places`), or add theirs by hand. Kept in the profile as `center`, and shown at the top of the page and in the Profile. Its programs, events and activities show under it without a tap (see "The master list of places" below).
2. **News and announcements.** Written in `/admin.html`, stored in `app_news`, read at `GET /api/news`. A dot on the Community button shows until the person has opened the page.
3. **Find events and activities in your community.** A short call from the Qur'an to take part, then a button that opens the entry box with the question already written. Sending it makes a chat entry (`mode: "local"`) that is answered by `POST /api/community/find`: a map first, a few plain sentences, then a card for each place with address, phone, hours, Friday prayer, programs, and Map, Website, Call and Give links. Follow-up questions go to the same search.
4. **Give to charity.** The person's own mosque (its donation page when the lookup found one), a button "Find charities and causes to give to" (see "Ways to give" below), then the LaunchGood campaigns an admin chose in `/admin.html` (`app_charity`). Giving happens on the organisation's page or on LaunchGood, never in the app.

Each of the four parts, and each campaign card, carries the pin and save icons. A saved part opens Community at that part (`#community-center`, `#community-news`, `#community-find`, `#community-give`). Pinned ones show in a "Pinned" card under the person's own place.

### The master list of places (December 19)

What was found about a place (its programs, events and activities) is kept once for everyone, in the table `app_centers`: one row per place, keyed by its directory id (`kb:<id>`) or, for a place typed in by hand, by its name and address.

- **Reading costs nothing.** Opening Community or a place's page reads the row (`GET /api/community/center`). No search, no AI.
- **The web is searched only** when a place has no row yet (the first time anyone chooses it or asks for its programs), when a member presses Refresh, and when an admin refreshes it. `POST /api/community/center` does this; two people opening the same new place share one search.
- **Choosing a place looks it up at once**, with no second tap, and says what it is doing: "Checking the latest events, programs and activities at …".
- **Refresh and the date** sit at the top of what was found ("Revised Dec 19, 2026"). A member can refresh a place once in `CENTER_REFRESH_HOURS` (24 by default); a second try the same day shows the saved record and says when it can be checked again. A search counts toward the person's daily local-search limit.
- **Admin page**: "Mosques and centers: programs and events (the master list)" lists every row with how many times it was chosen, when it was last checked, and Refresh and Remove buttons (`/api/admin/centers`). There is no automatic weekly refresh yet: nothing spends AI unless someone asks.
- The person's own place also keeps the newest record on their profile (`center.info`), so it shows the moment the page opens.

### Ways to give (December 19)

"Find charities and causes to give to" (Community, and the "Ways to give" chip on Home) opens the entry box with the question written. Sending it makes a chat (`mode: "give"`) answered by `POST /api/community/give`:

1. The person's own place first, then up to five others near the place in their profile, from the app's directory, each with its Give link when the directory has one, its website, and a link to its page in the app.
2. Campaigns from LaunchGood's search: for the causes the person named, and on the first question also for their own place's name and their town.
3. The campaigns the Entrusted team chose in `/admin.html`.

Nothing in the answer is written from memory. The quick AI model is used only to turn the person's words into one to three search terms (their own words are used if the AI is unavailable). Follow-up questions ("what about orphans?") search LaunchGood again. These chats are filed under Giving and Charity.

### What the local search needs

- It uses Claude with Anthropic's web search tool (`web_search_20250305`; set `WEB_SEARCH_TOOL` to change it). Web search is on by default for an Anthropic organisation; an admin can turn it off or on at https://platform.claude.com/settings/capabilities. If it is off, the chat says local search isn't switched on.
- A place is listed only when a search was really run. A first answer with no search behind it is thrown away.
- Each person gets `LOCAL_SEARCH_DAILY_LIMIT` searches a day (default 12), on top of the Companion's daily limit. The same first question for the same city is kept three days, so it is paid for once.
- The map is a Google Maps frame. With `GOOGLE_MAPS_EMBED_KEY` (the free Maps Embed API) it uses the official address; without it, the plain `maps?q=…&output=embed` address. A link to open the map is always under it.

### What LaunchGood needs

- In LaunchGood: Settings → Developer apps → create an app. In Replit Secrets: `LG_CLIENT_ID` and `LG_CLIENT_SECRET`. The server swaps them for a 15-minute token (`POST /oauth/token`, client credentials) and reads public campaigns (`GET /campaigns`).
- In `/admin.html`: search or paste a campaign link, Add. The numbers (raised, days left) refresh from LaunchGood at most once an hour.

### Checking

`/api/community/status` shows whether local search and LaunchGood are connected and the last error from each. No keys.

### A place's own page (December 19)

Search has a "Religious centers" filter. Before anything is typed it lists the places near the profile's location; typing searches the directory by name, other listed name or city. A result opens `#center-<id>` (`viewCenter` in `src/views_centers.js`): directions, website, call, email (when the directory has one), events calendar, give; its saved programs and events, or a button to look them up; "Ask a question about it" (a Community chat with the place named); "Make this my primary mosque"; and the pin, folder and save icons. A center search uses no AI.

The directory has no email column today. `src/build_centers.py` reads a column named Email, Email address or Contact email when the sheet has one.

### Prayers

"Pray along" is no longer on the Prayers front page. Each tradition's guide has its own. A person who has not chosen a tradition is no longer sent to one by default: the first in the list is used.

### The directory of mosques, Islamic centers and schools

- The source of truth is the Google Sheet "Entrusted Companion | Mosques, Islamic Centers and Schools", tab "Directory". The app carries a copy of the fields it shows: name, other listed names, city, region, country, type, coordinates, street, postal code, website, phone, donation page and events calendar.
- To refresh the copy after the sheet changes: download the sheet as .xlsx and run `python3 src/build_centers.py path/to/the.xlsx`, then build and push. The .xlsx is not kept in this repository.
- Search is by name, other listed name and city (a US state can be typed in full). Postal codes are not searched. The "Tradition" column is not shown, because most of its entries rest on the listing name alone.

## Quran ID: a member's own Quran.com account

A member can connect their Quran.com account from Profile → Quran.com (`#quranid`, `src/views_quranid.js`). Sign-in to the app itself is unchanged.

**How it works.** OAuth2 Authorization Code with PKCE, with this server as a confidential client. "Sign in with Quran ID" → Quran.com's own screen → back to `/api/quran-id/callback`. The member's tokens are kept encrypted in `app_qf_links` (AES-256-GCM, key derived from `QF_CLIENT_SECRET`) and never reach the browser. Access tokens are refreshed when they run out; refresh tokens rotate and the new one replaces the old.

**What comes in** (`GET /api/quran-id/sync`, each only if the member approved it): their recent reading sessions (where they left off), the days they have read in a row, bookmarks (verses and surahs), collections, notes. These are merged into Continue Reading and the My Qur’an tab (see "Continue Reading and My Qur'an"); each bookmark and note opens its verse in the reader.

**What goes back** (`POST /api/quran-id/read`): when a connected member reads in the Qur'an reader for 30 seconds or more, the server sends their place (`/reading-sessions`) and the verses that were on screen with the time the page was in view (`/activity-days`). The member can switch this off. Journal entries and chats are never sent.

**Saved verses are one list in two places.** Each verse in the reader has a bookmark (`v-mark`, `src/views_quran.js`); saved verses live in `profile.verses` and show in Folders → Qur’an and Saved for Later, with or without a Quran.com account. With an account connected (`qidMerge` in `src/views_quranid.js`):

- *In:* every verse saved on Quran.com is saved here. The server reads each list to its end (20 bookmarks or 50 notes a page, up to a ceiling) and says whether it got the whole list (`marksAll`).
- *Out:* a verse saved or removed here is saved or removed there (`POST /api/quran-id/bookmark`), only while "Keep Quran.com up to date from here" is on. A verse saved while Quran.com was unreachable, or while the switch was off, goes up at the next reading.
- *Removed there:* it is removed here only when the whole list was read, two readings in a row agree, and the verse was last known to be there more than ten minutes ago. A short list, an error or one odd answer never removes anything.
- *Kept there:* Quran.com does not delete a bookmark that sits in one of the member's collections. The app leaves it, tells the member, and remembers not to bring it back (`profile.qfGone`).

**When Quran.com is read.** Without a tap: when the app opens, when the Qur’an pages or the folders are opened, and when the app comes back into view (no more than once every 3 minutes on those pages, 15 elsewhere). Refresh on the Quran.com page reads at once.

**Notes** written on Quran.com are read, never changed: they show in Folders → Qur’an and under their verse in the reader.

**Not built yet:** writing notes to Quran.com, page bookmarks (a surah or study guide) going to Quran.com, collection contents, goals, and posting to QuranReflect.

**Set-up in the Quran Foundation console**

1. Open `/api/quran-id/status` on the app. `returnAddressToRegister` is the address to add under Redirect URIs.
2. Under Permissions, the app needs: `openid`, `offline_access`, `user`, `bookmark`, `collection`, `reading_session`, `activity_day`, `streak`, `note`. If only some are granted, set `QF_USER_SCOPES` in Replit Secrets to exactly the granted list (space-separated); asking for one that is not granted makes the sign-in fail.
3. Optional: `QF_REDIRECT_URI` fixes the return address (useful once the app has its own domain).

**Rules from Quran Foundation that the app follows:** the button reads exactly "Sign in with Quran ID"; the entry card uses their approved wording; each permission's purpose is explained before consent; "Quran data provided by Quran Foundation" is shown on the connection page; the reading-days line is a plain fact with no pressure. Their kit asks for their own button artwork, which still needs to be added.



## December 27: six sources, pages, the four chambers and the stories

Ramsey's message of Dec 27 2026, with Astra's releases EL-2026.12.27.1 and .2 of the master sheet.

- **Sources are six switches**: General Muslim, Sunni, Shia, Christian, Other Faiths, Non-Religious (`src/views_sources.js`: `SRC_CHIPS`, `srcCode`, `srcOf`, `srcNorm`, `srcUp`, `srcNarrow`). The builders give every talk and prayer a letter (`fg`) from the sheet's Content Filters column "Faith group". The default view keeps the choice (`profile.dview`, `sv: 2`); an older three-letter choice is read as it was meant. The Companion is told the choice (`src/persona.js`, "THEIR SOURCES").
- **`src/build_heart.py` → `public/data/heart.json`**: nine tabs of the sheet (chambers, stories, lives, links, bridges, comparisons, media, practice paths, the guide), every ID checked. Run it after `build_lectures.py` and `build_sources.py`.
- **`src/views_heart.js`**: the pages. A chamber (`#chamber-CH1`…), a story (`#story-HS-…`), One Life. Four Chambers. One Center. (`#heart-yusuf`), How Faith Forms Our Character (`#faith-character`), the shelf of pages in Talks and Kind → Pages, and `heartFor`, the block a virtue, a disease, a day, a surah's study and a talk each carry so the links run both ways.
- **Lives of Faith** has a fourth group, Muslim Contributors Through History, and an address per group (`#figures-quran`, `-family`, `-companions`, `-history`). A life's page lists its stories first.
- **Special Occasions and Holidays** replaces "Islamic Occasions" on every member page.
- To add a page later: add it to `pagesFor()` and give its route a `markFor`, `shareFor` and `ctxFor` in `views_heart.js`, and a line in `page(r)` in the template.

Check: `python3 test/e2e/shot68.py` (the Talks server; see CLAUDE.md, Testing).

## December 27 (afternoon): a member's own page, what a center recommends, prayer times, the invitation

Ramsey's message of Dec 27 2026 (15:28), with Astra's community-architecture handoff as reference and the master sheet at release EL-2026.12.27.6. `CLAUDE.md` holds the rules; this is the map.

- **The model.** One account per person. A *page* is what an account speaks as: `u:<user id>` (a member's own), `c:<center ID>`, `w:<speaker, organization or channel ID>`. A *post* is one thing a page shares; a center's or a speaker's post is its recommendation. `social/core.js` holds the rules (`cleanHandle`, `cleanMember`, `canActAs`, `cleanPost`, `canSee`, `canOpen`), `social/index.js` the six tables and the routes under `/api/social/`. The server checks who may speak as a page on every request.
- **`src/views_social.js`** (state `SCL`): My page on the Profile and `#my-page`; another member's page `#u-<handle>`; a post `#post-<id>`; `#people`; the share sheet (`socShareOpen`), reached from "Share on my page" under an entry's icons, from any Share sheet and from a conversation's; "Recommend" for someone who manages a page; a page's recommendations (`socPageRecs`); the Substack block on a talk (`subBlock`).
- **`src/views_cong.js`** (state `CG`): a center's congregational prayer table and hours (`congCard`, edited at `#center-times`), its own name and About, Fill from our website (`cgFillBox`; server route `POST /api/community/page/fill` in `engage/index.js`, rules `fillFromHtml` and `fillFromModel` in `community/core.js`), the invitation and its flyer (`#center-invite`, `cgFlyerHtml`), the page an invitation opens (`#join-<center ID>`), and the Friday prayer chat (`fridayChat`, no model call).
- **Talks.** The pages are ordinary entries of Faith (`pageMerge` in `src/views_heart.js`; a `div[role=article][data-page]`, moved by the admins' bar under ids `PG-…`). The list view leads each row with its picture. The Publisher chips are Any channel, Created by those I follow, Recommended by those I follow, My added talks. Substack is a kind; `build_lectures.py` joins the sheet's **Substack Readings** onto its talks (`ss`).
- **Lives of Faith.** `build_sources.py` gives every figure `life` (Figure Studies column D, paragraphs kept); the page shows it whole above the stories.
- **Practices.** `std-jumuah` (the Friday Congregational Prayer) is second in `PRX_STD`; each practice names its source group.
- To let another kind of page be shared or recommended: add its route to `SOC_RECABLE` and make sure it has a `markFor` or a `shareFor` (or a case in `socPostOf`); add its kind to `KINDS` in `social/core.js` if it is new.

Check: `python3 test/e2e/shot69.py` (the Talks server; see CLAUDE.md, Testing) and `npm run test:social`.

## December 27 (night): My Page, the repost icon, likes as feedback, a center's programs

Ramsey's message of Dec 27 2026 (23:33), with Substack's creator page as the model. `CLAUDE.md` holds the rules; this is the map. Nothing was written to the master sheet.

- **The Profile's tabs** are My Page, Streaks, Reminders, Me (`PROF_SEG` in `src/views_nav.js`). Streaks now holds the coaching too (`coachBlocks()`, drawn by `viewStreaks`); `#coach` opens the same page at the coaching.
- **`src/views_mypage.js`** (joined right after `views_social.js`; state `PG`): `viewMyHome` (`#my-page`) and `viewUser` (`#u-<handle>`), one drawing for the owner and for a visitor: the header (`#u-head`), the owner's numbers and `+ Create`, the search and kind chips, and four tabs, Added, Liked, Reposts, Following (`#u-tabs`, `#u-list`). `viewMyFeedback` (`#my-feedback`) and `pgCsv` (the export). `socPicSync` puts the Profile picture on the page. `fbWhere` says where a like goes. `brandClaimTop` is the claim button near the top of a center's page. `socSearchRows` is Members in Search.
- **`src/views_social.js`**: the page's settings are `viewMyPageEdit` (`#my-page-edit`: handle, name, bio, who can see the page, what the page shows, contact, links, streaks, replies, the usual choice for feedback). The repost icon is added to the icon row by the `markRow` wrapper (`#mk-repost`); the sheet posts to every page ticked (`SCL.form.to`).
- **Server.** `social/core.js`: `cleanShow`, `SHOWS`, `wholeEmail`, `own` on a post. `social/index.js`: `PUT /api/social/pic`, `PUT /api/social/bio`, `GET /api/social/feedback`; `GET /api/social/u` also returns the center, the managed pages, the contact, what was liked and who is followed, each only when shown; `app.locals.likeGiven` tells the managers of the pages an entry is credited to. `app_likes` and `app_post_likes` have `anon`. `community/core.js`: `cleanPrograms`, `cfEmail`, and `fillFromHtml` / `fillFromModel` return an email hidden from robots, `programs` and `imam`; a page keeps `programs` and `logoUrl`.
- **A center's programs** are entered on the times form and shown by `progTable` under the prayer times (`src/views_cong.js`).
- To show another kind of thing under a page's tabs: give it a case in `socKindOfRef` and `pgHit` (`src/views_mypage.js`).

Check: `python3 test/e2e/shot70.py` (the Talks server; see CLAUDE.md, Testing), `python3 test/e2e/shot69.py` and `npm run test:social`.

## December 28: members and messaging, one card for every list

Ramsey's message of Dec 28 2026 (14:53), with Substack's feed and its "⋯" menu as the model. `CLAUDE.md` holds the rules; this is the map. Nothing was written to the master sheet. This is the first of that day's two pushes; the second is the section after this one.

- **Messages** are `social/dm.js` (tables `app_dm_threads`, `app_dm_msgs`, `app_member_blocks`; routes under `/api/dm/…`) and `src/views_dm.js` (state `DM`). One thread for each pair of members, one for each member with the Entrusted team. The rules a message must pass are `cleanDm` and `dmProblem` in `social/core.js`: read those first. `viewDm(key)` draws a conversation (`key` is a thread id, `to-<handle>` or `support`); `viewDmHome` is the Messages tab; `viewDmNew` finds who to write to. `dmGo(handle, ref)` opens a conversation from anywhere, with `ref` (an address in the app) carried as the message's link. Mute and block are one route, `POST /api/dm/block`; the server applies them in `/api/dm/send`, `/api/social/u`, `/api/social/follow`, `/api/social/feed`, `/recs` and `/community` (`blockOf`, `hiddenFor`).
- **Notifications has two tabs** (`NTF_SEG` in `src/views_notify.js`; the routes are in `socExtraPage`, `src/views_social.js`). The kinds are chips that can be several at once (`NTF_CHIPS`); a new kind of notice needs an entry in `NTYPES` (`engage/core.js`), in `NTF_TYPES`, and a chip in `NTF_CHIPS`.
- **`src/views_feed.js` is the card.** `fdOf(ref)` says what an address is (its kind, its type, its shape, its name, its picture); `fdCard(x, o)` draws it wide, upright, square or as text; `fdActs(x, o)` is the row of icons; `fdPostCard(p, o)` is the same for something a page shared. To give a new kind of thing a card: a case in `fdOf` (and a name in `FD_NAME`), and `markFor` / `shareFor` / `ctxFor` for its address if it should be saved, shared or talked about. Talks' own card (`tfCard`, `src/views_talkfeed.js`) and a page entry (`pageEntry`, `src/views_heart.js`) use the same shapes and icons and keep their old classes. `fdCommunity` is Talks → From members.
- **My Page** (`src/views_mypage.js`): `viewUser` is the header, the row of buttons, the search with `+`, the tabs and the lists; the three sheets are `pgMenuSheet`, `pgContactSheet`, `pgCreateSheet`; a row of Following is `pgFolRow`; `fbAdminBlock` is the admins' part of the feedback page.
- **Prayers and Practices** share `fromChips` (`src/views_prayers.js`); what each chip keeps is `prFrom` and `prxFrom`. The raised hand is `prHand` (prayers) and inside `prxRow` (practices).
- A conversation's icons are `entryIcons` (`src/views_journal.js`); the row under a reply is `msgBar` (`src/views_actions.js`).

Check: `python3 test/e2e/shot71.py` (the Talks server; see CLAUDE.md, Testing) and `npm run test:social`.

## December 28 (second push): centers, events and giving

The second half of Ramsey's message of Dec 28 2026. `CLAUDE.md` holds the rules; this is the map. Nothing was written to the master sheet.

- **An event that repeats.** The rule is one small file, `community/recur.js`, used by both sides: the server imports it (`cleanRec` inside `cleanEvent`, `community/core.js`), and `src/build.py` puts the same text into the page with its `export` words taken off, just before `views_events.js`. Change the rule there and nowhere else; `npm run test:community` runs its tests (`test/community/recur.test.mjs`). An event keeps its **first** day and its rule (`data.rec`); nothing is stored per date. On the page, `evRecApply` (in `evLoad`) turns each repeating event's day and time into those of the next time it is held (`e.first` and `e.firstEnd` keep the first), so every list, "upcoming", the reminders and the notices read it as any other event. The form's box is `evRecForm` in `src/views_gather.js`; the event's page line is `evRecLine`; a calendar gets the first day and an RRULE (`evCalSpan`). Going, Maybe and Not going are for the series.
- **Events are cards.** `evCard` in `src/views_events.js` (an event with a picture leads with it; one without is its date tile and its words), with Going and Not going inside and the feed's row of icons (`fdActs`). `evListHtml` always draws cards (`.fdfeed.evfeed`, two across on a wide screen); `evRow(e, { plain: 1 })` or `{ row: 1 }` keeps the compact row for small lists (last viewed, saved, search). There is no list switch: `profile.evview` is no longer read.
- **A center's row of icons** is `gaCenterIcons(c)` in `src/views_gather.js`: on the primary center's card (`#center #c-icons`) and, through the `markRow` wrapper there, at the top of a center's own page. Chat is a question to the center when someone answers for it (`askCan`), otherwise the Companion with the center as its subject (`ctxFor`, kind `center`).
- **The times form** (`viewCenterTimes`, `src/views_cong.js`): `cgSecHead` gives each section its Fill from our website button and its save icon; `cgTfillApply(part, found)` puts one section of what the site listed into the form; the read is the same `/api/community/page/fill` as the page's own Fill, kept in `CG.tfill` while the form is open. The page's own form gets its save icons from the last lines of `viewCenterEdit`. A save icon carries `data-stay`: it saves the whole form and stays on it.
- **Ways to serve**: `svcCard` (`src/views_brand.js`) now has "I'll serve" and "Not now" (`svcGo`, `profile.serving`) and the row of icons; `#serve-<id>` is one way's own page (`viewServeOne`, routed by `gaExtraPage`); My Events lists what I serve (`svcMine`).
- **Causes**: `lgCard` (`src/views_centers.js`) ends with `lgActs`. `GET /api/charity/one?id=` (in `server.js`) gives one campaign by its number, so a cause a member reposted opens for everyone (`lgOneLoad`, `LG1`).
- **Two new kinds of post**, `cause` and `serve` (`KINDS` in `social/core.js`; `socKindOfRef`, `PG_KIND`, `PG_ICON` in `src/views_mypage.js`; `fdOf` in `src/views_feed.js`). To add another kind, those are the five places.
- **Testing**: `test/e2e/shot72.py`. It needs the LaunchGood stand-in (`mock2.mjs` on 8792) and the server started with `LG_API_URL`, `LG_CLIENT_ID` and `LG_CLIENT_SECRET`. The preview suites take `EC_PREVIEW` (where the preview build is served).

## December 28 (night): alerts, open pages, the members page, feed boxes, playlists

Ramsey's message of Dec 28 2026, 11:43 pm. `CLAUDE.md` holds the rules; this is the map. Nothing was written to the master sheet.

- **Alerts.** `src/views_alerts.js` (after `views_gather.js` in `build.py`). The bell's number is `alNote() + alMsg()` (unread notices that are not about a message, plus conversations with something new); the two tabs under the bell are drawn by its `ntfSeg`, each with its own red number (`.segn`). `alPulse` asks `GET /api/pulse` (in `social/dm.js`: the newest notice's number, how many conversations are unread, when the newest message came) every thirty seconds and when the app is looked at again; when either moved, `alRefresh` reads the lists and `alShow` drops the newest in at the top (`#alertbar`), for eight seconds. Nothing leaves the app: no email, no push.
- **A page for every member.** `socEnsure(told)` in `src/views_social.js` asks `POST /api/social/open` once the welcome is done; the server (`openPage` in `social/index.js`) makes the page only when there is none, with `defaultMember` and a handle from `autoHandles` (both in `social/core.js`). The welcome's eighth step (`src/views_profile.js`, `#w-page`) is where someone new is told; someone who was here before is told by one notice instead, and what they liked and who they follow stay hidden for them.
- **The members page, for Entrusted admins.** `src/views_members.js`: `#admin-members` and `#admin-member-<id>`. Server: `GET /api/admin/members`, `GET /api/admin/members/:id`, `POST /api/admin/members/:id/page` (the rule for what may change is `adminPatch` in `social/core.js`; every change is written to `app_admin_log` and told to the member), and `POST /api/dm/support-for` (the team's conversation with one member). The way in is under Your data on Me, at the foot of My Page, on Members, and where a search for someone to write to finds nobody.
- **My Page and Me.** `viewUser` in `src/views_mypage.js`: the owner's name and handle open the settings, `#u-settings` is the "+ Update page settings" button, `#u-av` is the picture button, `pgAccount()` is the account block at the foot. Following is a switch: `pg-follow` follows in one tap, `pg-following` opens `pgUnfollowSheet` (the question), `pg-unf-go` unfollows. The settings form's order is in `viewMyPageEdit` (`src/views_social.js`). Me's order is in `viewProfile` (`src/views.js`): Share, then Your data last.
- **Each entry in its own box** is CSS only (`src/template.html`: `.fdfeed>.fd`, `.tgrid>.tcard`). The like is `IC.tup` everywhere a heart was.
- **A playlist whose list YouTube does not give.** `lectures/feeds.js`: when YouTube's feed for a playlist fails, `fetchFeed` asks YouTube's oEmbed card for its name, owner and first picture (`nolist: true`); a publisher that failed is not asked again for a minute (`failed`). On the page (`src/views_talkfeed.js`) a failed feed is not asked for again on every draw (`st.failAt`), which is what had kept the talk from settling. With `YOUTUBE_API_KEY` in Replit Secrets the list comes from YouTube's Data API instead and does not depend on that feed.
- **Captions** are read again unless the secret `YT_CAPTIONS` is `0` (`ytCaptionsOn` in `lectures/index.js`).
- **A reflection is shared whole.** `socShareOpen` for an entry (`src/views_social.js`) always takes the whole conversation, with what it was started from (`socEntryAbout`) and the entry's links; `cleanPost` keeps `snap.about` (an address inside the app) and `snap.links` (three at most). The post's page draws them with `socAboutRow`.
- **Two repairs.** The change listener in `src/views_social.js` now hears the boxes of "Repost to" (they carry no id, and were ignored before, so a tick never registered). `dvFollowed` in `src/views_dview.js` asks for `follow.json` and the member's follows itself, so a list opened straight on "those I follow" is not empty.
- **Testing**: `test/e2e/shot73.py` (the Talks server, with `mock2.mjs` and `mock4.mjs`). `mock4.mjs` answers 503 for a playlist feed whose id begins `PLDOWN` or `PLGONE`, gives a playlist's card at `/oembed` (none for `PLGONE…`), and counts feed requests at `GET /_feedasks`.

## December 29: the envelope, ways to serve with review, Settings, sub-tabs for Prayers and Practices, Actions, the Talks hand and X

Three new view files, joined after `views_members.js` in `src/build.py`, in this order: `views_devote.js`, `views_serving.js`, `views_tidy.js`. Two new server files: `community/serve.js` and `lectures/reader.js`.

- **Every search button is an icon** (`button.btn.sico`, named "Search" for a screen reader), and a plus leads the bar wherever something can be added (`.ubar`: `a.uplus`, the form, the icon button). `plusBar` in `src/views_devote.js` draws it for Talks (`#l-bar2`, `#l-add`), Prayers (`#pr-bar2`, `#pr-add`) and Practices (`#prx-bar`, `#prx-add`); Events (`#ev-bar`, `#ev-add`), Ways to serve (`#sv-bar`, `#sv-add`) and Home (`#hl-bar`, `#hl-add`) follow the same line. On Notifications and Messages the leading button is an envelope with a plus (`newMsgBtn`, `IC.mailplus` in `src/views_tidy.js`), which opens `#dm-new`.
- **Prayers** (`viewPrayers` in `src/views_devote.js`): four sub-tabs under the bar (`nav.subseg#pr-sub`): Supplicate (`#remember`), Remember (`#prayers-remember`), Meditate (`#prayers-med`), How to (`#prayers-how`), each with a title in capitals (`#sub-title`) and a line (`#sub-note`). Every entry is the feed card (`dvPrayCard`: `article.fd.tcard.prc[data-pr]`) with the hand as a pill inside it (`handBtn`, act `pr-intend`). Sources, centers, Viewed and Not viewed are folded under one Filter button (`foldFilter`, `#pr-filter`); My intended stays beside it (`#pr-mine6`). The prayer-times card ends with "Open the prayer bead counter" (`#pt-beads`) on every Prayers tab.
- **Practices** (`viewPractices`): Faith (`#practices`), Health (`#practices-health`), Life (`#practices-life`), Actions (`#practices-actions`). `PRX_TABOF` says which category belongs to which tab (a practice from the sheet's calendar is always on Faith, `prxTabOf`); `PCATS` in `community/core.js` gained `mind`, `work`, `community`, `hobby`. A practice is a card (`article.fd.prxc`) with the hand and the X inside it. The plus opens the form with the tab's first category chosen (`pxadd`).
- **Actions** (`viewActions`): the faithful responses chosen in reflections (the same `intentions` records as before; only the name changed). Each card (`article.actc[data-int]`) links to the conversation it came from (`a.actwhy`), with Done and Not yet. Chips: To do, Today, Coming, Done. A member can add one of their own (`actAddSheet`). Home's card is `homeActions` ("Today’s faithful actions").
- **What was viewed** is kept on the profile (`profile.seen`, a route and the time, 1,500 at most; `seenNote` runs from `wireDevote` when a talk, a prayer, a word of remembrance or a practice is opened). `seenOf(ref)` feeds the Viewed and Not viewed chips in Talks, Prayers and Practices.
- **Talks**: the hand is first in a card's icons (`tfHand`, act `tk-intend`, `profile.lintent`); the Filter has My intended, Viewed, Not viewed (`#lf-mine`); the X opens a sheet of reasons (`tkSheet`, `#tk-sheet`): remove it from my intended, remove it from my view, leave out this speaker, leave out this channel or publisher (`profile.lmute`, undone from My Talks, `#myl-muted`), report. The header Search puts the hand beside each talk it lists (`tkSearchHands`). A reflection a member shared with everyone is found by the Talks search box (`tdReflRows`, `#l-refl`) and stays under Filter → Publisher → From members.
- **Ways to serve a member adds** (`community/serve.js`, `src/views_serving.js`): tables `app_serves` and `app_serve_rsvp`; routes `GET`/`POST /api/serve`, `PUT`/`DELETE /api/serve/:id`, `POST /api/serve/:id/rsvp`, `POST /api/serve/:id/review`. It is private until its owner asks, then waits for an Entrusted admin or an admin of the center it names (`canReview` in `community/core.js`), and is published without the member's name. `POST /api/community/events/:id/review` gives events the same reviewers. The form is `#serve-add` / `#serve-edit-<id>` (`viewServeForm`): a standing way to serve, or a program or campaign with an end date. "I’ll serve" on a member-added way is told to its hosts with the member's name, as Going is for an event; on a listing from the sheet it is still a note for the member alone.
- **Charity near me** (`giveNearBlock` in `src/views_serving.js`): giving pages are ranked by distance; those of my centers or within 100 miles are listed, the rest folded under "Farther away, giving online".
- **The profile's tabs** are My Page, Me, Streaks, Settings (`PROF_SEG`, `viewSettings`, `viewProfile` in `src/views_tidy.js`). `#settings` holds location and clock, privacy (the most used switches, with a link to the whole form), the reminders, Quran.com, the default view, the Companion's instructions and memory, About, Share, Your data. `#reminders` opens the same page.
- **Home**: the coaching folds to one line (`rec-fold`, `rec-show`; `profile.recHide` holds the day, so it is open again the next day); the list of reflections has a search box, kind chips and an order (`homeList`, `HL`; on a wide screen the same in the left column, `convList`).
- **The members page** has an account card (`admAcctCard`): make or remove an Entrusted admin, pause and open again, delete. Rules in `social/core.js` (`accountProblem`, `accountCan`), routes `GET`/`POST /api/admin/members/:id/account` in `server.js`.
- **An outside reader** (`lectures/reader.js`): when the secret `READER_URL` is set, a YouTube talk whose captions could not be read is sent once to that service for its words (`how: "reader"`). `READER_KEY`, `READER_KEY_HEADER`, `READER_METHOD`, `READER_TEXT_PATH`, `READER_KINDS` (default `youtube`; `page`, `pdf`, `substack` can be added), `READER_TIMEOUT_MS`. A picture is never sent.
- **Testing**: `test/e2e/shot74.py` (the Talks server with the reader's three variables; `mock4.mjs` answers `/reader` and `GET /_reader`). Rule tests: `test/community/serve.test.mjs`, `test/social/account.test.mjs`, `test/talks/reader.test.mjs`.

## December 29 (night): My Worship, sub-tabs for Events, folders in the same theme, a playlist's picture on a page

Two new view files, joined after `views_tidy.js` in `src/build.py`: `views_worship.js`, then `views_shelves.js`. No server file changed.

- **My Worship** (was My Prayers; `viewMyPrayers` in `src/views_worship.js`): the third tab of Prayers. Its line in capitals and its summary are `SEG_SUB` and `SEG_NOTE`. Under the bar (`#pr-bar2`: the plus `#mw-add`, the box `#pr-q`, the icon) are four sub-tabs (`nav.subseg#mw-sub`, `MW_SUB`): Prayers (`#prayers-my`: `#myp-intent`, `#myp-mine`, the reciters I follow `#fol-my`), Practices (`#prayers-my-practices`: `#myp-practices`, `#mw-prxmine`), Actions (`#prayers-my-actions`: `viewActions()`), Bookmarks (`#prayers-my-marks`: `#myp-saved`, `#myp-chats`). Each sub-tab says how many are intended (actions: how many are due). The plus opens a sheet (`mwAddSheet`, `#mw-sheet`): a prayer, a practice, an action.
- **One search for all of it**: on My Worship the box looks through my prayers, practices, actions, bookmarks and chats at once (`#mw-f-prayers`, `#mw-f-practices`, `#mw-f-actions`, `#mw-f-marks`, `#mw-f-chats`) and through who recites and publishes (`#mw-people`). The Prayers and Practices searches list the same people (`wsWhoRows`: `#pr-people`, `#prx-people`), each as a row with its picture or initials, what it is, and Follow (`wsWhoRow`, `.wsrow`). The "Find a speaker or a channel" button inside My Prayers is gone.
- **Intend**: `.hand` has no border and no fill until it is raised (CSS in `src/template.html`); raised, it is the green button as before. A practice's own page has the hand on its button (`#prx-intend`).
- **Events in three sub-tabs** (`viewEvents(r)` in `src/views_events.js`; `EV_SUB`): Events (`#events`), Volunteer (`#events-volunteer`; `#serve` opens it), Occasions (`#events-occasions`; `#occasions` opens it). Above them, in this order: what is new at followed centers, what I pinned among events, ways to serve and occasions (`evPinned`, `#ev-pinned`), Recommended events (`#ev-rec`), today's occasions folded to one line (`occTodayCard`, `details#occ-sum`, `#occ-line`), then the bar (`#ev-bar`: the plus, the box, the icon; it adds and searches whatever the sub-tab holds) and the sub-tabs (`nav.subseg#ev-sub`). `viewServe({bare:1})` and `viewOccasions({bare:1})` draw without their own title and bar. The ways-to-serve strip on Events is gone. A giving page or a campaign (it asks for money) is listed in Volunteer when Money is chosen under "What you give", or when a search names it.
- **Charity** (`charityPage` in `src/views_brand.js`): the near-you listing and the Serve in person section are gone; "Find charities and causes" keeps its chat and gains two links out, LaunchGood's site and its iPhone app (`#give-lg-site`, `#give-lg-app`; `LG_SITE`, `LG_APP_IOS`), with the line that Entrusted is not part of LaunchGood and never handles a payment. `#give-to-serve` opens Volunteer.
- **Folders**: My Life's names (`FSTD` in `src/views_folders.js`): "My Saved Events Searches", "My Saved Charity Searches", "My Intended Worship, Prayers & Practices"; the My Playlists row is gone (`#playlists` still opens). Every folder page (`fList` in `src/views_shelves.js`) is the bar (`#fl-bar`: a plus that fits the folder, `#fl-q`, the icon), chips (`#fl-f`: All, Chats, Bookmarks, Pinned, Reflected, Saved, as the folder holds them), Newest or Oldest (`#fl-sort`), My order (`#fl-manual`), a count (`#fl-count`), and each entry in its own box with its icons inside (`flEntryCard`: `article.fd.flc[data-entry]` with pin, folder, save, share; `flMarkCard`: `article.fd.flc[data-mark]`). A chat still swipes to delete.
- **My Page and Me**: the account block left My Page (`pgAccount` answers nothing) and the My page and Settings link cards left Me; Settings holds privacy, the account and Sign out.
- **A playlist's picture on a page**: a member's own talk is shared as the app's link (`#lecture-from-<code>`), which carried only the address and the name. Now (`src/views_worship.js`): the owner's own record gives the picture; a new share's code also carries the picture (`p`, a YouTube id, or `i`, an https address); for an older share the playlist's or podcast's card is asked for once (`shpAsk`, `GET /api/lectures/feed`).
- **Talks → My intended, Viewed, Not viewed**: the pages are left out (`pageItems` in `src/views_heart.js`); a page has no hand and is not marked as viewed, so it used to stay in every such list.

Checked by `test/e2e/shot75.py`.

## December 30: Search holds Folders, skills and volunteering, My Page as Posted / Going / Shared / Following, Community reordered, groups followed and joined

Three new view files, joined after `views_shelves.js` in `src/build.py`: `views_hub.js`, `views_skills.js`, `views_commons.js`. One new table, `app_group_members`.

- **The header** has no Folders icon: Home, Back, the title, Community, Search, Notifications, My page. The Search icon is lit on Search, My Life and My Folders. The Community icon opens `#events`.
- **The Search module** (`src/views_hub.js`; `HUB_SEG`): three tabs, Search (`#search`), My Life (`#folders`), My Folders (`#folders-mine`; `#folders-marks` draws it too). Search begins with the ask card (`hubAsk`, `#s-askcard`: "Not what you were looking for?"), then the box and its chips as before. My Folders is the bookmarks (`#fold-marks`: "Listening, Reading, Reflections, Questions and Bookmarks", now with a Practices folder, `FSTD.prx`, for bookmarks whose address begins `practice-`) and the member's own folders (`#fold-mine`). My Worship still lists saved practices among its bookmarks (`fMarks("prayer+")`).
- **The Appendix** left Search for the Guide: a card `#b-appx` on `#book`, above Day 0, labelled "Entrusted Living Appendix of Concepts" (the page's heading `#ap-head` reads the same; the header's short title is "Appendix of Concepts"; Back goes to the Guide). The page has its own search (`form#ap-search`, `#ap-q`) with chips All, Terms, Visuals, Frameworks, Sources (`#ap-f`); it finds glossary terms and pages (`#ap-terms`, `#ap-pages`, `#ap-none`). Search still finds appendix pages under its Appendix chip.
- **Skills, programs and volunteering** (`src/views_skills.js`; server: `cleanVol`, `volPublic` in `social/core.js`): `vol` on the member holds a phone number, gender, programs of interest and Other, skills and Other, experience, whether they volunteered before, why, and whether they are open to volunteering. **The phone number and the gender are never sent to another member.** The two lists belong to the Entrusted admins (`app_settings` keys `vol_programs`, `vol_skills`; `GET /api/app/vol`, `POST /api/admin/app/vol`) and are edited by an admin on the skills window itself (`#vol-admin`). The window is `#my-skills` (`viewMySkills`, `form#vol-form`); Save and Cancel go back to where the member came from. Me shows a summary under My primary center (`#me-vol`) and a card of links into My Life (`#me-life`); My Page shows a short summary with the owner's pencil (`#u-vol`), unless "My skills and volunteering" is switched off on the page's settings (`show.skills`).
- **Matching** (`volMatch`): rules on the device, no AI. A way to serve or a group fits when its own words or its listed skills call for one of the member's skills or programs (`VOL_WORDS`, `VOL_PWORDS`). What fits is listed first on Serving and says why (`.volfit`); the chip "Fits my skills" keeps only those.
- **My Page** (`src/views_mypage.js`): the tabs are line tabs (`nav.subseg#u-tabs`, `PG_TABS`): Posted (the member's own: talks, prayers, practices, events, reflections, notes), Going (events they said Going to, upcoming and past; ways they serve; groups and programs they follow or asked to join; `[data-gsec=up|serve|group|past]`), Shared (reposts and likes together), Following (centers, speakers and channels, members, groups and programs; `[data-fsec]`).
- **What comes onto a page by itself** (`pgAutoSync`): when the owner opens My Page, what they added that is not on it yet is posted, eight at a time, to whoever the page is open to. Two switches on the page's settings (`#sf-auto`: `feed.posted`, `feed.going`; `PUT /api/social/feed`), both on unless switched off. An entry taken off with its X stays off (`profile.pgoff`). Never by itself: a journal entry, a conversation, a reflection, a note, a file, a picture, a practice merely intended, or anything while the page is private.
- **Community** (`src/views_commons.js`): the tabs run Events, Centers, Charity, My Events (`comSeg`).
- **Events**: from the top, my primary center as one row (`#ev-mycenter`), what is new at followed centers, pinned, recommended, today's occasions as one line that opens the Occasions sub-tab (`a#occ-sum`), the find row (`#ev-find`: Unlisted events, Ways to serve), the bar, the sub-tabs Upcoming, Serving, Occasions. Upcoming and Serving have chips for My primary center, All centers (those I follow) and Groups I follow (`#ev-from`, `#sv-from`); Serving adds I'll serve and Fits my skills, and lost the cause filter. Each listing is its own white box on the page's background. Under the ways to serve, the groups a member can be part of (`#sv-groups`).
- **Groups and programs** (server: `community/index.js`; table `app_group_members`): a member can follow a group (`POST /api/community/groups/:id/follow`) and raise a hand to be part of it (`…/hand`). A raised hand carries the member's name to the admins of the group's center, and the sheet says so before the hand is raised (`grpHandSheet`); the admins are told once and welcome them on the group's page (`#grp-hands`; `…/members`). A group and an event each have a "program" line (`#gf-program`, `#evf-program`). Anyone may add an event for a group from its page (`#grp-addev`); it is listed on the group's and the center's pages only once that center's admins or the Entrusted team approve it.
- **The event form** asks for a center (none, my primary, those I follow), a group and a program (`#evf-rel`).
- **Centers** has three sub-tabs under the finder (`CEN_SUB`, `#cen-sub`): My Primary (`#community`), Other Centers (`#centers`; each row opens the center, with Follow or Following on the right, `cenRow`), Following (`#centers-following`: centers and groups; `#centers-mine` opens it).
- **A center's page**: the QR code is a chip among the contact links (`#c-qr`); the admins' box is the last block (`#cx-admin`).
- **Congregational prayer at the prayer's own time** (`src/views_cong.js`): the times form has a tick for each daily prayer (`#cgf-dyn`) and a note (`#cgf-dynnote`); `cong.dyn` on the center's page. A ticked prayer with no clock time shows "≈" and about when that prayer comes in today, by calculation for the center's own coordinates (`cgDynTimes`), and the table says it is by calculation and not a time the center set (`#cg-dynnote`). It is shown only for a center within 500 km of the member's saved place; elsewhere it reads "At the prayer's time". The Islamic Institute of America's form opens with Fajr, Dhuhr and Maghrib ticked to look over (`CG_DYN0`); nothing shows until an admin saves.
- **A page of the site for each section** (`page.urls`: cong, jumuah, programs, hours; `#cgf-url-<key>`): Fill in a section reads that section's own page when it has one. Reading the home page offers a page for each section, chosen by the link's own words (`found.urls` from `POST /api/community/page/fill`), into the empty boxes. Nothing runs on a schedule and reading still saves nothing.

Checked by `test/e2e/shot76.py`.

## December 30 (night): the How-to pages repaired, highlights above the bar, clearing a search, My Coach with freezes and pauses, Me's private details, Maybe, group cards, Home in four sub-tabs

Two new view files, joined after `views_commons.js` in `src/build.py`: `views_coach.js`, `views_home.js`. No new table; one new field on the server (`vol.email`).

- **How to pray was broken** ("This screen couldn't open. Cannot read properties of undefined (reading 'HD')"). Two files each kept a global named `PR`: the prayer guide's data (`views_prayer.js`, Dec 19) and the Prayers module's state (`views_prayers.js`, Dec 23). The second wrote over the first, so the guide never loaded its data. The guide's is now `PRD`. Back from a How-to page goes to `#prayers-how`. No suite opened those pages; `shot77.py` part B opens all ten and every link on How to.
- **What is put forward sits above the bar** (his rule for every module: the search bar, the sub-tabs, the sub-tab's line, chips and filters, then the listings; "anything that we want to highlight goes above the search line"). `leadBox(id, html)` in `src/views_devote.js`. Prayers: `#pr-lead` holds the spotlight, Suggested now and the pinned row on Supplicate, and the Tasbih card on Remember, between the prayer times and `#pr-bar2`. Practices: `#prx-lead` holds the season card (`#prx-occ-fold`, Faith only) and "My intended here" (`#prx-mine`) on Faith, Health and Life, above `#prx-bar`. While a search is in force the lead is not drawn.
- **Clearing a search** (first part of `src/views_home.js`): after every draw `sclrPaint()` gives each `form input[type=search]` a small X inside the box (`button.sclr`, shown while the box holds anything) and, while a search is in force (the value the page drew the box with), one line under its bar: "Showing what matches “…” · Clear search" (`p.sclrline`, `[data-act=sclear-line]`). Both empty the box and run the box's own search (`sclrRun`: `requestSubmit`, or the form's own button where an older box searches from a button or the Enter key; the Centers box `#cfind-form` clears `CF.q` and stays). Nothing page by page was rewritten: 30 boxes were tried at both widths.
- **My Coach** (`src/views_coach.js`): the Profile's third tab reads My Coach (`PROF_SEG`; the address is still `#streaks`, and `#coach` opens it at the coaching). "Today's Insights and Activities" is gone from My Coach. The daily message still carries its own summary, and what it would carry right now can be looked at where the summary is switched on: Settings → Reminders → "What it carries" → **Preview today's message** (`details#rm-preview`, closed until opened; the words are in `#rm-story`; `rmPreviewIn`).
- **Freezes, a repair, pauses** (same file; `profile.stk = {have, month, upto, frz: {day: 1}, rep: {day: 1}, repMonth, pauses: [{a, b}]}`), after the screen he sent: a day on which the app was not opened at all uses a freeze by itself, so the days in a row carry on and the frozen day is not added; five at a time, two new ones each month (`STK_MAX`, `STK_MONTH`); with none left the days in a row begin again, and up to seven missed days (`STK_REPAIR`) can be repaired once a month, which brings every streak that broke in that stretch back in full; a pause, begun now or set for a first and last day (120 days at most, `STK_PAUSE`), holds every day inside it. `stCalc` is replaced: held days (frozen, repaired, inside a pause) are stepped over, never counted. `stkTick()` runs once a day with the visit (`stVisit`), grants the month's freezes and uses them from the day after `upto` to yesterday; the first run freezes nothing behind it. The card is `#stk-card` on My Coach (tiles `#stk-have`, `#stk-rephave`, `#stk-state`; `#stk-recent`; `#stk-pause`, `#stk-plan`, the form `#stk-form` with `#stk-a`, `#stk-b`, `#stk-add`, `#stk-err`; `#stk-paused` with `#stk-resume`; `#stk-ahead` with `stk-drop`; `#stk-repair` with `#stk-rep`; `details#stk-details` holding `#stk-how`) and a short one in Settings under the heading `#set-h-streaks` (`#stk-set`). Held days are marked in the four-week squares (`.stdots i.held`). All on the member's own profile: nothing is sent anywhere, and nothing warns or blames.
- **Me** has a card "About me · for me alone" (`#me-contact`): Gender, Phone number, Email (`#mec-v-gender`, `#mec-v-phone`, `#mec-v-email`; the pencil `#me-contact-pen` opens the form: `#mec-gender` chips, `#mec-phone`, `#mec-email`, `#mec-save`, `#mec-err`). The email starts as the one the member signs in with. All three are kept with the volunteer record (`PUT /api/social/vol`; `cleanVol` now keeps `email`) and **none is ever sent to another member or to a center** (`volPublic`). The skills window no longer asks for the phone number or the gender (`#vol-private` is gone; `#vol-me-note` says where they are) and keeps them when it saves. Save and Cancel there return inside the app (`volBack`, by the app's own trail) and no longer through the browser's history, which could leave the app when the window was opened by its address.
- **Maybe** is on an event's card between Going and Not going (`evRsvpMini`).
- **A center's groups are cards** (`grpRow` now draws `grpCard(g, {here: 1})`: `article.svc.grpc.grprow[data-grprow]`): Follow at the top right, one tap; under the words a wide button "Raise my hand to participate" (then "Hand raised" or "Part of this group"). The group's own page has the same two (`#grp-acts.grpbig`). The sheet before a hand is raised is unchanged (the center's admins see the name).
- **Home** (second part of `src/views_home.js`; `viewHome` is replaced). Routes: `#chat` (Today), `#home-chats`, `#home-intended`, `#home-continue` (`isHomeRoute`, used by the template for the Chat button, the wide layout and the header, which shows no Back arrow on any of them). From the top: the greeting (`#home-greet`) and the days line (`#home-days`); the entry box (`#home-compose`: the question, then `a#home-ask` with the sparkle `.spk`, his sentence and the send square; no chips); three highlights (`#home-high`: `#hm-coach` → `#coach`, `#hm-pickup` with a talk's small picture → where it was left, `#hm-occ` → the occasion's page; `hmRow`); the bar (`#home-bar`: `button#home-add`, `form#home-search`, `#home-q`); the sub-tabs (`nav.subseg#home-sub`); the sub-tab's line (`#sub-title`, `#sub-note`); chips (`#home-f [data-act=hm-f][data-t][data-k]`); the body (`#home-body[data-tab]`).
  - The plus opens `#home-plus` with his nine, in his order (`.hmadd`: `#hp-chat`, `#hp-task`, `#hp-grat`, `#hp-aware`, `#hp-talk`, `#hp-prayer`, `#hp-practice`, `#hp-event`, `#hp-serve`).
  - **Today** ("plan your day"): the coaching card (`#home-recs`, without its own pick-up block on Home, with one practice beside its talk, `hmPracticePick`, and "Open My Coach"), Practices planned for today (`#home-prx`, `#home-prxlist`: the practices I intend that are due today, `prxDue`), My tasks (`#home-tasks`), Today's faithful actions (`#home-actions`). Chips All, Coach, Practices, Tasks, Actions. Its search looks through the page as drawn (`hmFilterDom`; `#home-none`).
  - **Chats**: every conversation in its own box with its icons (`#home-list > article.flc[data-entry]`, `flEntryCard`), pinned first, the kinds (`#hl-f`) and the order (`#hl-sort`), Show more (`#hl-more`).
  - **Intended**: Practices I intend (`#hi-practices`), Prayers I intend (`#hi-prayers`), Talks I raised my hand for (`#hi-talks`), Events I am going to, or maybe (`#hi-events`, `#hi-evlist`), Ways to serve I raised my hand for, with the groups (`#hi-serving`, `#hi-svlist`). Chips All, Practices, Prayers, Talks, Events, Ways to serve.
  - **Continue**: the last ten things opened to learn, chat or reflect (`hmRecent`: `profile.seen`, `profile.lasts`, the places in a talk, the book and the Qur'an, and the conversations by when they were last written in), each as the card its kind already has (`#home-cont`). Chips All, Talks, Prayers and practices, Qur'an, Entrusted, Chats.
  - The lists rest on several files and server answers; `hmWatch()` draws Home again when one arrives. On a wide screen the conversations stay in the left column on all four.
  - **Home is a front screen**, so it leads with neither school: the occasion it highlights (`hmOccRow`) and the practice the coach offers (`hmPracticePick`) are never from Sunni sources alone or Shia sources alone, unless the member narrowed their own sources to that school (`srcNarrow(code, dvSrc())`) or, for the occasion, an Entrusted admin put it in the spotlight. The occasion list itself follows the member's source switches (`occList({src: dvSrc()})`). The Events and Practices pages are unchanged.
- The New entry screen keeps its ways to begin (the chips left Home only).
- **A repair found in testing**: a part of the daily summary switched on or off in Settings now gathers an open preview again (`rm-part` draws once more while `RMD.prevOpen`).
- **Another**: Save and Cancel on the skills window go back by the app's own trail (`volBack`), not the browser's history, which left the app when the window had been opened by its address.

Testing: `test/e2e/shot77.py` (see CLAUDE.md). `ONLY=GH python3 shot77.py phone` runs chosen parts (letters B to I).

## December 31: sub-tabs keep the search row, Practice and My Program, Home's entry box and search, full-line listings, Centers with adding and a setup guide, practices as plans, the welcome

Four new view files, joined after `views_home.js` in `src/build.py`: `views_flow.js`, `views_centerset.js`, `views_plans.js`, `views_welcome.js`. Two new tables (`app_new_centers`, `app_group_admins`) and one new column (`app_center_admins.lead`), all created on start. One new picture, `public/welcome/sunrise.jpg`.

- **Moving between sub-tabs** (`src/views_flow.js`): a tap on any `nav.subseg a` marks the moment; after the page is drawn, `flowHop()` scrolls so the `.ubar` just above the sub-tabs (or the sub-tabs themselves where a page has no bar) sits six pixels under the sticky header. It holds for 3.5 seconds so a list that arrives late does not move the page, and ends at once on any other tap, a wheel, a touch or a key. Home, My Page, Prayers, Practices, My Program, Events and Centers all use it without a line of their own.
- **Names**: the bottom bar and the side menu say Practice (`TABS` keeps the key "Prayers"); the module's third tab says My Program everywhere a member reads it.
- **Home's entry box** (`homeCompose` in `src/views_home.js`): `#home-box` is a real composer with `textarea#w-text`, the New entry screen's tools and `button#home-send[data-act=save]`, so an entry written on Home is saved by the same code as one written on New entry. The star (`.cspk`) is on both boxes. 108 px tall on a phone, 74 px on a wide screen, growing to 240 px as it is typed in. Ctrl or Cmd with Enter sends. A leftover draft kind from the plus sheet is cleared when Home is opened.
- **Home's search** on the Today sub-tab is `hmSearchAll(q)`: Today's own sections filtered (`hmTodayFound`), the conversations (`hlText`), what is intended (`hmIntData`, `hmIntSecs`) and what was opened lately (`hmRecent`), under chips All, Today, Chats, Intended, Continue with their numbers and one order chip. The other three sub-tabs keep their own search.
- **Full-line listings**: the two-column rule for `.evfeed` at 900 px is gone, so an event is one line on Events, Home's Intended, a center's page, a group's page, My Events and the occasion pages. A center's Ways to serve no longer repeats the Volunteer chip.
- **Centers** (`src/views_centerset.js`): `cenBar(k)` draws the plus, the box and the search icon on the page for all three sub-tabs; `#cen-choose` ("Choose Primary Center") opens the chooser, whose rows (`csPickRow`) have "Learn about it" and "Select as primary" and which lists the fifteen nearest (`csNear`); Other Centers' filters and Following's chips are under the sub-tabs. On a center's page and the primary card, Ask, Make primary, Follow and the tradition come before the prayer times, programs and hours.
- **Adding a center**: `#center-new` → `POST /api/community/centers/new` (cleaned by `cleanNewCenter`; the city is geocoded once on the device for its place on the map). It is `pending` and visible to its creator and the Entrusted admins only; `#centers-review` lists what waits; `POST …/review {state}` approves (the creator becomes its admin, marked `lead`) or declines (the creator can correct it and `POST …/ask` again). Added centers are merged into the app's own list (`csMerge`), so the finder, a center's page, groups, events, the times form, the invitation and everything else work for them unchanged; their ids are `EC-<10 hex>`.
- **The setup guide**: `#center-setup-<id>` walks ten steps and opens the existing form for each (`#center-edit`, `#center-times`, the tradition bar, `#group-add`, `#event-add`, `#serve-add`, the center's recommendations, `#center-invite`, the admins box). While a guide is open each of those forms carries a line back to it (`#cs-back`).
- **Admins**: `GET`/`POST /api/community/admins` (add by whole email, name the primary, remove; only the primary admin or an Entrusted admin; `leadOf`, `canAdmins`), `POST /api/community/groups/:id/admins` (a center's admins name a group's admins; `app_group_admins`). The group routes accept a group's admin for editing the group, answering hands and posting its events.
- **Practices** (`src/views_plans.js`; `cleanRhythm` on the server): optional `start` and `end`; a fifth rhythm, `plan`, with `plan.unit` and `plan.steps`. `planNow(p)` says where a member is (by the calendar when there is a first day, otherwise the first step not marked). `prxDue` respects the dates. `planRead(id)` asks the model once for `{shape, virtues, quran}` and keeps only virtues that exist and verses found in the app's Qur'an (`QURAN.map`); the page then draws `hadBlock("virtue", …)`, the sheet's quotes for those virtues and a talk. `profile.pplan` holds the marks; nothing counts them.
- **The prayer-guide lookup** in the chat was broken by the same `PR` collision as the How-to pages and was repaired by the Dec 30 (night) push. `test/e2e/mock4.mjs` can now stream a tool call (a user message containing PRAYERGUIDETEST gets a `tool_use` for `search_prayer_guide`, and after the tool's result one line, `GUIDE-OK <n> passages` or `GUIDE-ERROR …`).
- **The welcome** (`src/views_welcome.js`): `welcomeLetter` is replaced (the sunrise, the three things the app is, the same acknowledgment and crisis line); `renderWelcome` is wrapped to draw steps 1 to 3 as cards and to turn the dots into a bar; steps 4 to 8 are the old ones. `personaBlock` is wrapped to add up to three lines (focus, what weighs, how to help). `mcCard()` is the Settings card. The sample reply (`wSample`, `wLens`) is rules on the device.
- **Rule tests**: `test/community/newcenter.test.mjs` (7): a new center's cleaning and who may change it, the primary admin, a practice's dates, a plan's steps and links, the Coach's reading cleaned on a published practice.
- **Repairs found in testing**: three new CSS classes collided with old ones (`.pt` is the prayer-times table, so a plan's titles were centered and bold; the plan's classes are now `.plt`, `.plk`, `.pld`, `.plcard`, `.plnum`); a sub-tab's hop pulled a module tab tapped within 3.5 seconds back to the search row (any other tap now ends it); the "Go deeper" link under a practice's reading overflowed a phone (`vref wrapok`).

## January 1 2027: Share on every entry, the plan picker's chips, plans from the library, My Coach as a coach, a place to begin, taking stock and looking back

Two new view files, joined after `views_welcome.js` in `src/build.py`: `views_journeys.js`, `views_stock.js`. One new builder, `src/build_journeys.py`, and its output `public/data/journeys.json`. One new server module, `journeys/`, with one table (`app_eval`, created on start and left empty unless the secret `EVAL_ON` is `1`).

- **Share** (`src/views_journeys.js`): `markRow` is wrapped so that any route `shareFor` answers gets the share button in its row of icons. A member's own practice is shared as `#practice-from-<code>`; the code is the practice itself (`jrnShareCode`: name, aim, rhythm, minutes, the plan's steps with their links, never a link beginning `entry-`), and `viewPracticeShared` draws it for whoever opens the link, with "Add it to my practices" (`jp-take`).
- **The link picker** (`planPickSheet` in `src/views_plans.js`): twelve kind chips (All and the eleven of `PLAN_KINDS`) and four orders (`PLAN_SORTS`). `planFind(q, kind)` searches what the device holds for that kind; `planPickWarm` loads the data a kind needs (the Qur'an, the lectures, the figures, events, ways to serve, centers, groups, people) and draws the sheet again as it arrives. A verse is typed as `surah:verse` or `surah:verse-verse` and is offered only when `QURAN.map` has it. Popular uses `GET /api/popular` (`journeys/core.js` `popMap`: opens per page from `app_activity`, cached for a minute); in the preview it falls back to the member's own Viewed marks. After a pick the cursor goes to the next step's title.
- **The plan form**: `#pf-dates` is a column; `planMinsField` adds the minutes a day (`mins`); `PLAN_UNITS` has quarter and year (`planAdd` steps by three months or a year); the button on a step reads Mark complete and then Completed.
- **A plan's page** (`planSteps`, `planSection`): today's step is open; the others fold their smaller step, question and links in `details.pmore`; a step's minutes show as `.pmin`. `planSteps(p, {brief, from, to, cur, id})` draws a slice for My Coach.
- **The library** (`src/build_journeys.py` → `data/journeys.json`; `jrnPractice` turns each row into a practice `jp-<ID>`): 19 plans with dated steps and 37 practices with a rhythm (daily, on days, times a week, monthly, quarterly, yearly: `jrnLongText`, `jrnLongDue`). `prxAll` is wrapped to list them after the everyday practices; `viewPractice` is wrapped to draw what to do, the verse, the smaller step, the question, the time and the links (`jrnDoCard`). Links resolve through `planRefOk`, so a link to something the member's own sources leave out is not drawn.
- **Home**: `hmHighlights` is wrapped to put `#hm-plan` first: the plan in process opened most recently (`jrnActive`).
- **My Coach**: `viewStreaks` is wrapped to lead with `coToday`, `coPlans`, `coOthers`, `coStockCard`, `coRecommend`, then the page as it was under the kick `#co-days`.
- **A place to begin**: `jrnSuggest(persona, minutes, skip)` returns up to three library plans or practices, the book's ten days always among them. It is the welcome's ninth step (`wStepPlan` in `src/views_stock.js`) and My Coach's `#co-rec`. `persona.time` holds the answer to the one time question.
- **Taking stock** (`viewTakeStock`, route `#take-stock`): six screens drawn from `journeys.json`'s `checkin` (14 questions, 18 paths). The answers live in `TS` only; `tsSave` writes what was ticked: `profile.stock.me`, one practice (with `stock: <path>`), `profile.stock.base` and `next` (three months on). The care screen's three exits call `tsExit`, which clears `TS`.
- **Looking back** (`viewLookBack`, route `#look-back`): `lbFinish` appends to `profile.stock.looks`, sets the next date or `noreview`, lets a paused or finished practice go, and posts to `/api/eval` only when the server has the evaluation on and the member ticked `profile.evalok`.
- **The evaluation** (`journeys/`): `evalOn(env)` is `EVAL_ON === "1"`. `cleanEval` accepts only four words from fixed lists; `evalReport` groups by quarter and hides a quarter with fewer than twenty answers. `/admin.html` has the section Evaluation.
- **Rule tests**: `npm run test:journeys` (6): the switch off unless the secret says 1; four words from fixed lists and nothing else; the quarter and never a finer time; a group under twenty reported only as small; the popular order counting only the app's own study pages; a plan in quarters or years that keeps its minutes and never links its owner's journal.
- **Repairs found in testing**: the plan-length box's `change` fired during a render and threw (it is applied on the next tick); a verse that does not exist was offered while the Qur'an was still loading; on a plan begun earlier "Continue here" sat on Day 1 while today was Day 3.

## January 1 2027 (a small push): Check the services, and a reader that collects a job

Ramsey added his secrets in Replit and asked for a quick way to test them without a full round.

- `/admin.html` → **Check the services** (`checks/index.js`, admins only). Eight lines say which switches the running app can see (Evaluation, YouTube key, Captions, Reading service, Daily summary email, Feedback email, Notifications, the minute timer). It never shows a key. Under them: test the reading service with one link, the YouTube key with one playlist, the two emails, and a notification. Each test reports the outside service's own short answer when it refuses, with any key struck out. Each kind is limited to thirty tests an hour.
- `lectures/reader.js`: `outsideReadDetail` tells the whole call (words, status, seconds, why it failed) and collects a job when a service answers a long recording with HTTP 202 and a job id (Supadata does). Optional secrets: `READER_JOB_URL` (with `{id}`), `READER_JOB_WAIT_MS`.
- Secrets are set in Replit → Tools → Secrets and read when the server starts; the admin page only reports them. For Supadata: `READER_URL=https://api.supadata.ai/v1/transcript?url={url}&text=true&mode=native`, `READER_KEY`, `READER_KEY_HEADER=x-api-key`.
- `/admin.html` fits a phone.
- Tests: `test/e2e/shot80.py` (54 checks; see its first lines for the server's variables), `npm run test:talks` (24), `npm run test:checks` (2). No file under `src/` changed.

## January 1 2027 (the WhatsApp push): announcements a center forwards on WhatsApp

Ramsey asked for the WhatsApp integration and chose: a forwarded announcement is published at once; the AI may read a forwarded flyer picture; the picture is shown to members when the admin confirms.

How it works:

1. A center's admin registers the WhatsApp numbers its announcements come from (the center's page → Edit the page → Announcements from WhatsApp). Only the center's admins ever see them.
2. One of those numbers forwards an announcement, as words or as a flyer picture, to Entrusted's WhatsApp number.
3. Meta calls `POST /api/whatsapp/webhook`. The server checks Meta's signature, finds the center by the sender's number, asks the reader once what the message announces, cleans the answer, and posts it at once: an **event** of that center when the message gives a day people can come, otherwise **news** under "Announcements" on the center's page.
4. The sender is answered in WhatsApp with what was posted and two buttons: **Show the flyer** (until then the picture reaches no member) and **Take it down**. The words SHOW, HIDE, UNDO, RESTORE and HELP do the same.
5. The center's admins see everything posted, and the same buttons, at the center's page → **WhatsApp posts** (`#center-whatsapp`).

Files: `whatsapp/core.js` (the rules; read its first lines), `whatsapp/index.js` (the webhook, the tables `app_wa_inbox` and `app_wa_items`, the routes), `src/views_whatsapp.js` (the two screens), `checks/index.js` and `public/admin.html` (the ninth line of Check the services, and two tests: ask Meta which number is connected; read a pasted announcement or a flyer as a trial, posting nothing).

Secrets (Replit → Tools → Secrets; the module is off and the webhook answers 404 until the first three are set):

| Key | What it is |
|---|---|
| `WA_VERIFY_TOKEN` | A word of your own making. Meta repeats it when the webhook address is saved. |
| `WA_APP_SECRET` | The Meta app's secret (App settings → Basic). Every call Meta makes is signed with it. |
| `WA_TOKEN` | The access token the app answers with: a system user's token, or the 24-hour one while testing. |
| `WA_PHONE_ID` | The **phone number ID** from Meta's API Setup page (not the phone number). Optional, and worth setting. |
| `WA_NUMBER` | The number as people dial it, shown to a center's admins. Optional: otherwise Meta is asked. |

The webhook address to give Meta is `https://<the published app>/api/whatsapp/webhook`, with the field `messages` subscribed.

Tests: `npm run test:whatsapp` (10 rule tests), `test/e2e/shot81.py` (see its first lines for the server's variables; `mock4.mjs` stands in for Meta's Graph API at `/graph/…` and for the reader).

## January 1 2027 (night): Practices first, plans that wait, the pencil and the copy, a tour, a prayer to God, one summary, a deeper reading

Ramsey's list of that night, in one push. The handoff file (`CLAUDE.md`, "Jan 1 2027 (night)") holds his words and the rules; this is the short map.

- **Practices first.** The bar's Practice opens `#practices`; the module's tabs are Practices, Prayers, My Program, and its header reads Practices (`TABS` in `src/template.html`, `PR_TABS` in `src/views_prayers.js`).
- **A plan waits for its member** (`src/views_plans.js`). On a dated plan a step not yet marked stays open ("Still open"). The switch "Move the days with me" (`profile.pplan[id].flex`) makes the first unmarked step today's and dates the rest from today. A verse or a range typed in a step's name (`2:153`, `2:153-157`) is linked when the practice is saved, once the app's Qur'an confirms it; the form can spread a whole surah over the steps. Each plan can have its own reminder (`profile.remind.plans`): one notification a day that names no step (`plansDue`, `planPush` in `reminders/core.js`; `app_remind.plan_sent`), and the step is a part of the summary.
- **The pencil and the copy** (`src/views_tools.js`): `editFor(route)` and `copyFor(route)` lead an entry's row of icons. The pencil opens the form that already existed, only where the server would accept the change. The copy opens the Add form filled from the entry and saves nothing by itself. A new kind of page needs one line in each function.
- **Age range, gender, profession.** Asked in the welcome's first step and on Me; kept in the member's private record (`vol.age`, `vol.work`, `vol.gender`; `cleanVol`, `AGES`, `aboutPublic` in `social/core.js`) and told to the coach through the persona. On a page only while `show.about` is on (off by default). Groups that are for the member come first under Serving (`tlGroupFit`).
- **A snapshot of you now.** The take-stock card and page under their new name, with a day to look again (`profile.stock.remind`) and a share of the way in.
- **The tour** (`src/views_tour.js`): one dimmed layer, a spotlight laid over each feature and a callout with its arrow. Offered once when the welcome ends; Settings → A tour of the app; `#tour`. Edit `TOUR_STEPS` to change a stop: `sel` is the element lit (the first visible match), `t` and `d` its words.
- **A prayer written to God.** A chip on the New entry screen. Saved as an entry with `mode: "prayer"`, `status: "kept"`: no model call, and left out of `memory()`. Its page says nothing reads or answers it. "Reflect on it with my Companion" (two taps) runs the usual reading with `prayerRule(e)` added: never in God's place, never a promise.
- **One message from those I follow.** The summary can be daily, weekly or monthly (`remind.daily.every`, `.wd`; `dailyDue`), and carries a part "From those you follow" (`parts.pages`, from `/api/social/feed`).
- **The admin page in tabs** (`public/admin.html`): To approve, Talks, Settings, Members, Everything. `ATAB_OF` says which section is on which tab; a new section needs one entry there. `/admin.html#talks=<id>` shows one talk (the app's pencil on a shared talk).
- **A deeper reading** (`lectures/deep.js`): `POST /api/lectures/deep {vid}`. The transcript is fetched once (captions, otherwise the reading service) into `app_transcripts`; the model reads it once and the answer is cleaned and kept in `app_deep_reads`; after that `GET /api/lectures/deep?vid=` and every POST answer from the database. The prompt is written on the server and the transcript is never sent to the page. `DEEP_MODEL` and `DEEP_PER_DAY` are optional.
- **The website.** `WEBSITE` in `src/views_trust.js` (About the App, the terms, the letter's foot, the book card), the summary email's foot, `/rights.html`, the admin header.

Checks: `test/e2e/shot82.py` (both widths; the Talks server as for `shot74.py`), `node test/e2e/push_check.mjs` (a plan's reminder up to the push service), `npm run test:talks` (the deeper reading's rules), `npm run test:reminders` (the cadence and the plan reminder), `npm run test:social` (age, gender, profession). Older suites open the admin page as `/admin.html#all`, and close the tour's offer after they finish the welcome.
