# Entrusted Companion: handoff for a new chat

Read this file, then `README.md` (it explains each module in detail) before changing anything.
Last updated Dec 19 2026, at commit `7df9b79`.

## What this is

The companion app for Ramsey Saab's book *Entrusted: A Journey and Guide to Faithful Living*.
The book is *Entrusted*. "Entrusted Living" is the framework and is never the book's name.
It is a Qur'an-centered daily companion, guide and journal for people of faith (most users expected to be Sunni; built for anyone who believes in God).
It is a reflection and study tool. It is not a scholar, therapist or doctor, and it never promises outcomes.

- Live: https://entrustedliving.replit.app (hosted on Replit; Ramsey pulls from GitHub and republishes)
- Code: private repo `ramseysaab-personal/entrusted-companion`, branch `main`
- Claude preview (no server): artifact `e88f7158-bade-484b-9133-485513b5a396`, title "Entrusted Companion". It is public, so every publish needs `shared_live: "public"` and `artifact_title: "Entrusted Companion"`. Last published version `1797650510-ec36`.
- Hackathon submission (BuildGood, Quran Foundation track) is frozen on branch `buildgood-submission` (commit `087b1de`). Never change it.

## How to work

1. Clone the repo (add it to the session first), run `npm install`.
2. Edit `src/` and `server.js`.
3. If virtue or knowledge-base content changed: `python3 src/build_kb.py` then `python3 src/watch.py`.
4. Build: `python3 src/build.py` (for Replit) and `python3 src/build.py --preview /home/claude/preview/index.html` (for the Claude preview).
5. Check phone (390×844) and desktop (1440×900) widths before every push. Look at screenshots, don't only read numbers.
6. Commit and push to `main`. Tell Ramsey to pull in Replit and republish.
7. Republish the preview artifact only when the change shows without a server.

Code layout: `src/template.html` holds the core (icons `IC`, CSS, router `page(r)`, `render()`, `chat()`). `src/build.py` joins the view files in order, ending with `views_refs.js`, `views_tafsir.js`, `views_community.js`, `views_quranid.js`. App code is not on `window`; later files use `var`. The client calls the server with `window.APP_PLATFORM.api(method, url, body)`. The preview has no `APP_PLATFORM`, so every server feature must fail quietly there.

## Testing

`test/e2e/` holds stand-in servers and Playwright checks (Python). They are not wired into npm.
- Stand-ins: `mockqf.mjs` (port 8790, tafsir), `mock2.mjs` (8792, Anthropic web search, OpenStreetMap, LaunchGood), `mock3.mjs` (8793, Quran ID sign-in and User APIs: paging, saving, removing, collection-held bookmarks, notes).
- Server under test: local Postgres 16 (db `ectest`, user `ec`/`ec`), `node server.js` on 8791 with `DEV_AUTH=1`, `QF_API_URL`/`QF_AUTH_URL` pointed at the stand-in, `localStorage 'entrusted-dev-user'` set in the page.
- Preview checks serve the preview build on 8771; `shot2.py` holds the browser stub, `shot23.py` the seed entries.
- `shot44.py` is the latest Quran ID check (34 checks). `shot24.py` is out of date (tests old expanding prayer items).
- Stop every test server and Postgres when done.

## Hard rules from Ramsey (keep exactly)

- "Do not overwrite my manuscript in Google Docs, unless I explicitly ask you to." The manuscript never goes in this repo; only verse numbers taken from it.
- Never put secrets in chat, code or this repo. They live in Replit Secrets. If he pastes one, tell him to rotate it and never use it.
- Never reuse his private journal content. Pictures stay private to their owner: not in admin, not sent to the AI.
- "I don't want you to make up stories about me either." "Don't use that. Do what's real." The prophetic stories are what to bring to light.
- No paganism anywhere in the app. Christianity, Judaism and non-religious thinkers are fine. "Remembrance" comes before "meditation"; never "mindfulness".
- No bias toward Sunni or Shia on the front screens ("Putting it on the front screen seems like a shia bias"). Sunni first in lists. The intro never names either.
- No gamification: no streaks, scores or rankings pushed at the user.
- ElevenLabs generations spend his credits: never repeat a generation call to retry.
- English virtue name first, Arabic beneath. Virtue 27 is "Racing to do Good".
- Blunt, honest feedback. Content points to God, not the author.

## State of each piece (all on `main`)

- Header: Home, Folders, Community, Search, Profile. Bottom bar: Entrusted, Virtues, Chat, Prayers, Qur'an.
- Folders hold everything; saved verses show in Folders → Qur'an and Saved for Later.
- Every content screen ends with "Was this helpful?" directly above a share link for that screen.
- Study guides show tafsir from the Quran Foundation Content API (cached up to 7 days, as their terms allow). Confirmed working live.
- Community: announcements (admin), primary mosque from a directory of 13,522 centers (`public/data/centers.json`, built by `src/build_centers.py` from his Google Sheet `1LLqIkmX15OcyrSguOgwf1nZ897BX5w2iAILzPfV6A5Y`), "Find events and activities in your community" (AI web search with map and place cards), charities from LaunchGood picked in `/admin.html`.
- Quran ID (Quran.com account): sign-in confirmed live ("Connected as Ramsey Saab"). Reading place, days read, reading bookmarks, collections and notes come in. Saved verses sync both ways (`POST /api/quran-id/bookmark`); a verse is removed here only after a whole list read, two readings agreeing and ten minutes since last seen. Bookmarks held in a Quran.com collection are left there. Notes are read only. Quran.com is read without a tap on open, on the Qur'an pages and folders, and on return to the app.
- The two-way verse sync (commit `7df9b79`) is tested only against the stand-in, not yet against the real Quran.com.

## Open items

- Ramsey to test the verse sync on the real Quran.com; if it fails, ask for the `state` line from `/api/quran-id/status`.
- Ramsey to rotate the LaunchGood secret and add `LG_CLIENT_ID` / `LG_CLIENT_SECRET` in Replit Secrets.
- Master Virtue Knowledge Base sheet (`1tp2_F2OlkICZKijB4bMP0DusdTeesH3KgPAjJEoXFFY`): the connector cannot write to it. He needs Find and replace "Racing to the Good" → "Racing to do Good", or the old name returns on the next refresh.
- Feedback email needs his Resend secrets. Hadith numbers need a qualified check. Custom domain `app.entrustedliving.org` later (DNS at Cloudflare; leave email records alone).
- Not built: QuranReflect posting, writing notes or page bookmarks to Quran.com, push notifications, official "Sign in with Quran ID" artwork, a Shia scholar as a third tafsir option (deferred until his Sunni–Shia tafsir database is ready; no structural changes before then).
- Quran Foundation rules: button reads exactly "Sign in with Quran ID"; use their approved entry-card wording; never say it "syncs everything"; credit "Quran data provided by Quran Foundation".
