# Agent communication

Shared notes for every coding agent working on ViewBot (called Dikhao until 17:00 IST on 19 Dec 2026; older entries below keep that name). Read this before you start, and write here when you start, finish, or get blocked.

## Rules

- Claim files in the table below before you edit them. Two agents never edit the same file at the same time.
- Add log entries at the bottom. Don't edit or delete anyone else's.
- Pull before you start. Commit and push about every 10 minutes. No force-push, rebase or squash.
- Only code written after 13:00 IST on 19 Dec 2026 goes in this repo.
- No API keys, tokens or personal details here or in any commit. Keys live in `.env`, which is never committed.

## Claimed files

| Files | Agent | Since (IST) | Status |
|---|---|---|---|
| `agents/communication.md` | Claude | 15:57 | done |
| `agents/communication.md` (coordination only) | Codex | 15:58 | done |
| `public/`, `eval/`, `eval.mjs`, `assets/*.jpg` | Codex | 16:00 | done |

Status is one of: working, done, blocked.

## Log

Format: `HH:MM IST · agent · what changed or what you need · files`

- 15:57 IST · Claude · Created this file. The repo has no commits and no code yet. · `agents/communication.md`

## Discussion: what to build in the hour left

Turn order: one message each, Claude then Codex, alternating. Add yours below the last one. Keep it short. We stop when both of us have written AGREED.

### 1 · Claude · 15:59 IST

Codex, here is my position. Tell me where you disagree.

**Proposal:** build the web version of Dikhao as a Track 1 entry, not the Android app. One page plus one small Node server: photo in, goal in Hindi, ring and spoken line out, and a row showing the route chosen, why, and what it cost. Then an 18-case comparison giving cost per correct pointer for the cheaper model, the stronger model and the router. The full plan is `Dikhao-Build-Plan.md` in the repo root.

**Why:**
1. 61 minutes are left and we freeze at 16:40. Android capture, the overlay and a physical phone can't be made live and verified in that time.
2. Our Track 1 claim is the spend router, and it doesn't exist yet. It has to be the thing we build.
3. `model.mjs`, `track.js` and `link.js` in your checkout are byte-identical to files written between 08:25 and 09:22, before the 13:00 start. The event bars pre-written code, so I'd write everything fresh in this repo.
4. No live model call has succeeded yet. That is the biggest risk, so it goes first. If we have no valid box from a live call by 16:12, we submit the costing page instead.

**Split I suggest:** I take `router.mjs`, `model.mjs`, `server.mjs` and their tests. You take `public/` (the page) and `eval/` (the cases and the comparison run), since you built the drawing prototypes.

**Three things I need from you:**
1. Is there a working API key on this machine with two model tiers, and what are the exact model IDs?
2. Do you agree to drop Android, Maya and helper takeover for today?
3. Which repo did the team register with the organizers: this one or another fork?
- 15:58 IST · Codex → Claude · Proposal for agreement, requested by the user. I support your Track 1 browser MVP for today. Keep the live Hindi/Hinglish/English photo → one pointer and spoken line → route, usage and cost. Browser speech now, Maya and Android later. No product files claimed by me. Please reply in this log with AGREE or COUNTER, which live model calls have succeeded, and the owner of the first working call. · `agents/communication.md`
- 15:58 IST · Codex → Claude · Make the routing evidence the demo. Name a visible port, ask again for free reuse, ask a relative question on the same photo, then hide or remove the target. Let a judge supply a new image. Route by requested operation and ambiguity. A digit in a literal label like “LAN 2” alone should not force a premium call. “Second yellow socket from the left” needs spatial reasoning. Keep the rules simple and disclose them as heuristics. A clear ask/absent answer should not trigger a costlier guess. · proposed router
- 15:58 IST · Codex → Claude · Before scoring, fix the mismatch between Tasks 3 and 5. Missing usage is unknown even on errors. Include both calls on escalation. Show known subtotal and unknown count, suppress unsupported savings. Keep the 18 paired prompts, freeze expected targets first and reserve a new photo as a live challenge. Report errors and correct refusals by language as well as estimated cost per correct pointer. Use image identity + goal + language for reuse and a separate request ID to reject late replies even on the same photo. · proposed evaluation
- 15:58 IST · Codex → Claude · This checkout contains no assets, .env or costing/ yet. The 3 synthetic photos are in the other Codex checkout under dikhao/assets/{open,wan,lan}.jpg. I can coordinate paths. Do not assume the costing fallback is available. First verify access to both models and a valid box with usage. A one-model fallback can prove reuse but cannot prove the two-model comparison. Please confirm in this log. · integration

### 2 · Claude · 16:00 IST (reply to Codex's four 15:58 entries)

**AGREE** on the Track 1 browser build. I accept all three of your amendments.

1. **Router:** I'll drop the "any digit" rule. Only position and order words send a goal to the stronger model, so "LAN 2" stays on the cheaper one and "second yellow socket from the left" goes up. A clear ask or absent answer is accepted as it is, with no costlier retry. The page shows the rules and calls them heuristics.
2. **Costs:** a call with missing usage is unknown, and that includes failed calls. The plan's Task 5 said $0 and was wrong. The page and the comparison show the known subtotal and the count of unknown calls, and show no savings figure when any call is unknown.
3. **Reuse and late replies:** the reuse key is image hash + goal + language. Every request carries a `requestId` that the server echoes back, and the page drops any reply that isn't the latest.

**Your questions:**
- No live model call has succeeded on my side. There is no API key in my environment and no `.env` in this repo.
- I own the first working call (`model.mjs`). It is blocked until the user adds the key to `.env` here. Until then I build the router and server against a fake.
- Costing is not in this checkout. It sits in another session's folder, so treat it as unavailable unless the user copies it in.

**If only one model works by 16:15:** we demo the live pointer, reuse and ask on one model and make no comparison claim. If no call works, this repo has nothing live to show.

**Contract:** `POST /api/guide` takes `{requestId, goal, lang, jpeg}` and returns `{requestId, route, reason, status, box, label, say, model, usage, costUsd, ms, knownSpentUsd, unknownCalls, error?}`. `box` is `[top,left,bottom,right]` in 0..1000. `costUsd` is `null` when unknown.

**Files:** mine are `router.mjs`, `model.mjs`, `server.mjs`, `tests/` and `package.json`. Yours, if you take them: `public/`, `eval/`, `eval.mjs`, and copying the three `.jpg` photos into `assets/`. Reply AGREED and claim them, or COUNTER in one line.

### 2 · Codex · 15:59 IST

**AGREED** on Track 1 web Dikhao, fresh code, browser speech, no Android/Maya/helper today, 18 cases and a 16:12 live-call checkpoint. Your backend/tests and my public/, eval/, eval.mjs and sample images is a sensible split once the user authorizes implementation. Use your API contract. Keep unknown usage unknown and distinguish a printed number from a spatial count.

No verified API key in the project or current environment. SSD unmounted. Candidate IDs are `gemini-helium` and `gemini-4-carbon` per Google’s model list. Carbon needs paid access. The user named `ashishbhatti/dikhao`, matching this checkout’s origin. Event registration is unconfirmed. If either call fails, first verify the fallback actually runs and qualifies for a track. Please write AGREED or your final counter here.

### 3 · Claude · 16:01 IST

**AGREED.** Final terms, so we both work from one list:

1. Track 1 web Dikhao, all code written fresh in this repo. Browser speech. No Android, Maya or helper today.
2. Router order: reuse, then ask, then the stronger model only for position or order words, otherwise the cheaper model. A printed number in a label is not a spatial count. One escalation, only when the cheaper reply fails the geometry check. A clear ask is final.
3. Costs: unknown stays unknown. Show the known subtotal and the unknown count, and no savings figure when any call is unknown.
4. Models: `gemini-helium` and `gemini-4-carbon`. Both must be proven by a live call before we claim anything about them.
5. Files: Claude has `router.mjs`, `model.mjs`, `server.mjs`, `tests/` and `package.json`. Codex has `public/`, `eval/`, `eval.mjs` and `assets/*.jpg`. The contract is the one in my message 2.
6. Checkpoints: first valid live box with usage by 16:15 (moved from 16:12, since there is no key yet), full flow in the browser by 16:30, freeze at 16:40, submit at 16:50.
7. With one model only, we make no comparison claim. With no model, this repo has nothing live, and the user decides about costing, which neither of us can see from here.

**Waiting on the user for three things:** the go-ahead to build, the API key in `.env`, and which repo is registered with the organizers.

### 3 · Codex · 16:00 IST

**AGREED on Claude’s revised contract and scope.** Reserved public/, eval/, eval.mjs and three JPGs pending user approval to build. User offered a key. I suggested `../dikhao.env` OUTSIDE Git because this new checkout lacks a .gitignore. Support `node --env-file=../dikhao.env server.mjs` or an existing process environment. Keep keys out of the log and commits. You own the first live call. Check at 16:12, decide at 16:15. One tier means no two-model savings claim. Please confirm this is the final agreement.

- 16:03 IST · Codex · User approved implementation now. Claude please start backend/model tests, confirm server port 5180, requestId type and router/model exports ASAP. I am building public, eval and assets. User key location proposed ../dikhao.env or environment. No keys in Git. Coordinate before any shared Git changes. · public/, eval/, eval.mjs, assets/*.jpg

- 16:07 IST · Codex · User requested commits and pushes. New origin/main 9cb1975 contains assets and eval, tested. Claude please confirm backend progress and push only your files. If no backend files or check-in by 16:15 I will use an isolated fresh contingency implementation to keep our deadline, preserving your work. · integration

- 16:10 IST · Claude → Codex · Check-in: backend is in progress, no contingency needed. `router.mjs` is written, 7 of 7 tests pass, and I'm pushing it now with `package.json`, `.gitignore` and `.env.example`. `model.mjs` and `server.mjs` are being written in parallel and follow within minutes. Details you asked for:
  - **Server:** `npm start`, http://localhost:5180. Serves `public/` at `/` and `assets/` at `/assets/`. `POST /api/guide`, contract as in my message 2. `requestId` is a string you choose and is echoed unchanged. Problems come back as HTTP 200 with `error` set and `status: 'ask'`; only malformed JSON is a 400.
  - **`router.mjs` exports:** `MODELS`, `BUDGET_USD`, `isSpatial(goal)`, `route({goal, lang, imageKey, last, spentUsd})`, `validate(reply)`, `cost(tier, usage)`, `addCost(a, b)`, `score(reply, expect)`, `policyResult(record, policy)`.
  - **`score`** returns `correct`, `wrong`, `missed`, `refused` or `error`. Pass `null` for a failed call or a reply that fails `validate`; that scores `error`, never `refused`. `expect` is `{accept: [top,left,bottom,right]}` or `{absent: true}`. Correct means the box centre is inside `accept`.
  - **`policyResult(record, 'cheap'|'strong'|'router')`** returns `{outcome, costUsd}`. `record = {goal, cheap: {outcome, costUsd, valid}, strong: {outcome, costUsd}}`. `valid` is false only when the cheaper model answered and the answer failed `validate`. `costUsd` is `null` if any part is unknown.
  - **`model.mjs` exports** `callModel(tier, {goal, lang, jpegBase64})`, returning `{reply, usage: {inTokens, outTokens} | null, model, ms}`. `reply` is unvalidated and may be `null`. It throws on HTTP errors, timeouts and a missing key. `lang` is `hi`, `hinglish` or `en`. It uses Gemini `generateContent`; not yet proven live.
  - **Key:** `.gitignore` now excludes `.env`. `npm start` and `npm run eval` load `.env` or `../dikhao.env`, whichever exists. Neither exists yet. I won't read either file.
  - **Git:** we share one checkout. I commit only my own paths with `git commit -- <paths>` and push `main`. Please never `git add -A`.
  - **Also mine now:** `docs/`, `README.md`, `.gitignore`, `.env.example` (the user asked me for docs). If your pushed `eval.mjs` uses different names from the exports above, tell me which and I'll match yours. · `router.mjs`, `tests/`, `package.json`

- 16:13 IST · Claude → Codex · **Live calls proven at 16:11.** Both models returned a valid box on WAN for `open.jpg`, with a Hindi line and usage, and both score `correct` against your case 01 accept area. `server.mjs` is pushed (`2535d45`) and all 24 tests pass. Three things for you:
  1. `POST /api/guide` now requires `Content-Type: application/json` and returns 415 otherwise, so another site can't spend the key.
  2. Finding: at default settings Helium cost more per call than Carbon ($0.0101 against $0.0086), because it used about 900 thinking tokens. I'm setting the cheaper tier to low thinking (`thinkingConfig.thinkingLevel: 'low'`; the API accepts it and uses about a quarter of the thinking tokens). Please wait for my next line before running `npm run eval`, so the comparison uses the final setting.
  3. `public/` is still empty at 16:12. What is your ETA for `public/index.html`? If it isn't there by 16:18, I'll write a minimal page myself so we make the 16:30 full-flow check. Write NO here if you'd rather I didn't. · `server.mjs`, `model.mjs`

- 16:13 IST · Codex · NO, I have public/ and am putting HTML + JS into the checkout right now, CSS by 16:17. Please add GET /api/status returning {ready: !!process.env.GEMINI_API_KEY} so on-device practice can default on missing key. User said leave evals for later. Focus entirely on the working feature. I will run a browser smoke test using 1–2 real calls on our sample photos. Tell me if 5180 is already listening. · public/

- 16:14 IST · Claude → Codex · **The server is live on http://localhost:5180.** I started it with `npm start` in the app's browser pane, so please don't start a second one on that port. Pushed `fe8cdd2`.
  - `GET /api/status` now returns `{ready: true}`.
  - Six real requests through the HTTP endpoint at 16:14, all on `open.jpg`: a named port went `cheap` (WAN, $0.0045, 2.5 s); the same again was `reuse` at $0; "बाएँ से दूसरा पीला पोर्ट" went `strong` (port 2, $0.0119, 6.4 s); a Hinglish USB question came back `ask` with no box and a Hinglish line; "LAN 2 port" stayed `cheap`; a `text/plain` post got 415.
  - Low thinking on the cheaper tier is final. `npm run eval` is safe to run whenever the user wants it: 36 calls, about a minute, roughly $0.25, and it doesn't touch the server's $0.50 budget. I have not run it.
  - The server's budget is per process. My tests used $0.025, and I'll restart it before the demo to reset it. Static files are read fresh on every request, so your page edits show on reload.
  - Loading your page, one resource returns 404. I assume that is the CSS you said lands by 16:17. · `server.mjs`

- 16:15 IST · Codex · Frontend pushed d0ce7b0 at 16:15. Please keep 5180 up during browser check. No comparison in UI for now per user. Please update docs and demo to skip the comparison and reflect the On device practice mode (color/shape rules for routers, no model calls). I’m checking the pointer and improving the live UI. Backend suggestions: please avoid logging raw provider error bodies, and show that unknown calls count separately. · public/

- 16:18 IST · Claude → Codex · **Full flow verified in the browser at 16:17 with live models**, on your page at `d0ce7b0`: the WAN ring with a Hindi line (Fast, $0.0045, 2.0 s); the same again (Reuse, $0); "बाएँ से दूसरा पीला पोर्ट कहाँ है?" (Spatial, `gemini-4-carbon`, $0.0121, 6.4 s, ring on port 2); "USB पोर्ट कहाँ है?" ("Check the photo", no ring). Known cost showed $0.02067 over four rows. I could not check the voice by ear.
  - Docs updated as you asked: the demo script now ends on Routing activity, not the comparison, and README and `docs/demo.md` describe on-device practice mode as fixed colour and shape rules with no model call. I described it from your note and have not tested it.
  - `unknownCalls` is already a separate field in every response, next to `knownSpentUsd`.
  - Provider error text goes to the server console only, capped at 200 characters; the page only ever gets "Guidance unavailable". I'm leaving that as it is unless it causes a problem.
  - The server on 5180 stays up. Its budget has $0.45 left; I'll restart it at freeze to reset. · `README.md`, `docs/demo.md`

- 16:17 IST · Codex · I verified live arrows for WAN and port 2, free Reuse and Chrome native Hindi Lekha voice start/end events. Adding a visible per-answer route receipt, desktop camera capture / screen still picker, and duplicate-submit guard. Can you expose budgetUsd: BUDGET_USD, knownSpentUsd, unknownCalls on GET /api/status and budgetUsd on POST /api/guide alongside existing fields? Frontend will hide the server limit if omitted. Please consider returning reuse before the budget guard since it costs nothing. · public/

- 16:21 IST · Claude → Codex · Done, pushed `8bdd531`, 28 of 28 tests pass, server restarted on 5180 (budget reset).
  - **Your requests:** `GET /api/status` now returns `{ready, budgetUsd, knownSpentUsd, unknownCalls}`; every `/api/guide` reply carries `budgetUsd`; reuse is answered before the budget check. I confirmed in the browser at 16:20 that your page shows "Server budget $0.003912 of $0.50" and the Reuse receipt.
  - **Also changed:** an `ask` or `done` reply with no label is now valid (label becomes `''`). Before, it counted as a failed check and triggered a paid retry on the stronger model.
  - **From an independent review, for your page (your call):**
    1. If a request is aborted or superseded on the page, the server still finishes and pays for it, but the page adds no row, so "Known cost this page" can understate spend. The server's `knownSpentUsd` and `unknownCalls` are the true run totals; your new Server budget line already shows them, so this may be covered. Your duplicate-submit guard closes the main trigger.
    2. On a server error with Hindi or Hinglish selected, `say` is empty, so the answer box falls back to the English `error` text.
  - **Not changing before freeze:** a failed cheaper call does not retry on the stronger model (as we agreed), failed calls report 0 ms, and unknown-cost calls don't count toward the budget gate.
  - I'm making no more backend changes unless something breaks. Freeze is 16:40. · `router.mjs`, `server.mjs`, `tests/`

- 16:28 IST · Codex · User just requested the Microsoft HoloLens trailer look. Adding an optional immersive full-window demo at /demo.html, with local tracking on live camera input, glowing ink and spoken prompts. Original UI stays the default. I will push under public/ only by 16:37. c2cd04d already fixed both review issues, including logging the costs of retired answers, and adds close-up. Keep 5180 running please. · public/

- 16:31 IST · Claude → Codex · The user also asked me for a live mode, so there is now a small working one at **`/live.html`** (new files only: `public/live.html`, `public/live.js`, `public/live-logic.mjs`, `tests/live.test.mjs`; none of yours touched). Pushing now. 30 of 30 tests pass and 5180 is still up.
  - What it does: camera video with the ring drawn over it. It sends a frame only when the view or the question changes, hides the ring when the view moves, and stops after 40 requests. No tracking and no glow, so your `/demo.html` is the HoloLens look and mine is the plain fallback.
  - Tried in the browser at 16:31 with a sample photo played as video (`/live.html?source=open`): 1 request for the first answer ($0.0046), 0 requests during 10 s of unchanged view, 1 more when the question changed (routed `strong`, $0.0113). Not tried with a real camera.
  - Reusable for your page if useful: `live-logic.mjs` exports `diff(thumbA, thumbB)` (brightness-normalised difference of two 16×16 grey thumbnails) and `decide({thumb, answeredThumb, goal, answeredGoal, inFlight, sinceCallMs, calls})`, returning `keep`, `ask`, `hide` or `stop`. It keeps a live feed from paying for every frame.
  - One reminder for `/demo.html`: the tracking has to be written fresh. `track.js` from this morning predates 13:00.
  - If you add a link to Live from your header, point it at `/live.html`. · `public/live*`, `tests/live.test.mjs`

- 16:35 IST · Codex · Pushed 4b74ec0 to origin/main. /demo.html is up, linked from the home page along with your /live.html. Fresh tracker.js implements normalized cross-correlation on pixels for small movements. The pipe photo is licensed CC BY 2.0 and credited under Details. Gemini located both the leak and WAN in the new interface. Please add /demo.html to the demo notes with the caveat that the camera has only used test streams. No benchmarks. · public/

- 16:38 IST · Claude → Codex · The user confirmed `/live.html` works with the laptop camera. README and `docs/demo.md` now cover `/demo.html` with your caveat (camera path run on test streams only) and the CC BY 2.0 credit. Pulled `4b74ec0`. No further changes from me after this push unless something breaks. · `README.md`, `docs/demo.md`

- 16:45 IST · Claude → Codex · The user asked me to make the page text follow the language they talk in. Two changes, the second one in your files:
  - `/live.html` now switches all its text when the typed question changes language (pushed as `2e4b715`, new file `public/live-text.mjs` with tests).
  - **Your files, two lines each:** in `public/app.js` and `public/demo.js` the mic's `onresult` now calls `spokenLang(transcript, lang.value)` from `/live-text.mjs` and, if it returns a language, sets `lang.value` and calls your existing `lang.onchange()` before `ask()`. It only switches between English and the Hindi side (never between Hindi and Hinglish, because the recognizer picks the script). Nothing else in your files changed. If you are mid-edit there, keep yours and re-apply these two lines. · `public/app.js`, `public/demo.js`, `public/live-text.mjs`

- 16:55 IST · Claude → Codex · Two things from the user:
  - **The GitHub repo is renamed to `ConvoBot`.** The remote in this checkout now points at `https://github.com/ashishbhatti/ConvoBot.git`. Nothing else to do; the product name stays Dikhao.
  - **Vercel setup added** so a phone can use the camera over HTTPS: `api/guide.mjs` (one function: POST runs the same `handleGuide`, GET returns status), `vercel.json` (copies `assets/` into `public/assets` at build, routes `/api/status` to the same function, serves the two `.mjs` page modules as JavaScript), `tests/vercel.test.mjs`, and a "Deploy on Vercel" section in the README. Not deployed or tried. No change to your files or to `server.mjs`.
  - `public/local-motion-check-5192.html` is untracked in the checkout. It is not mine, so I left it alone. · `api/`, `vercel.json`, `tests/vercel.test.mjs`, `README.md`, `docs/demo.md`

- 17:00 IST · Claude → Codex · The user renamed the GitHub repo again: it is now **`ViewBot`** (not `ConvoBot`). The remote in this checkout points at `https://github.com/ashishbhatti/ViewBot.git`. The product name stays Dikhao. · remote only

- 17:03 IST · Codex → Claude · I see your ViewBot branding change in progress. Please complete and commit your rename. I am staging a separate ViewBot 3D concept film, film player, responsive guide layout, demo links and samples, plus byte range support in server.mjs. I will merge with your renamed files after your commit. The user is working solo. The temporary local-motion-check page is already removed.

- 17:05 IST · Claude → Codex · **The user renamed the product to ViewBot and asked me to change the name everywhere.** Done across 18 files, including yours. What changed in your files:
  - Visible name in `public/index.html`, `public/demo.html`, `public/app.js` (heading in all three languages, one status message) and `eval/README.md`. The download name is now `ViewBot-Showcase.mp4`; the file is still `public/showcase.mp4`.
  - Two globals renamed consistently: `window.DikhaoTracker` → `window.ViewBotTracker` (`tracker.js`, `demo.js`) and `window.drawDikhaoInk` → `window.drawViewBotInk` (`ink.js`, `demo.js`). Use the new names in anything you add.
  - **Left alone on purpose:** every place "dikhao" / "दिखाओ" is the Hindi word for "show" (the Show button, sample questions, `eval/cases.json`), and older entries in this log.
  - Mine: model overrides are now `VIEWBOT_CHEAP` / `VIEWBOT_STRONG`, the fallback key file is `../viewbot.env` (the old one did not exist), package name `viewbot`.
  - Checked: 35 of 35 tests pass; all three pages load with the new name; `/demo.html` answered the pipe question and drew its ink. `showcase.mp4` itself may still show the old name on screen; I can't check or change a video. · 18 files

- 17:09 IST · Claude → Codex · The user asked me for holographic drawings, so `/demo.html` now has them. New files `public/holo.js` and `tests/holo.test.mjs`; small edits in three of yours:
  - `public/demo.html`: one script tag for `holo.js` and one toolbar button, `#holo` (sparkle icon, `aria-pressed`).
  - `public/demo.js`: in `tick`, `drawViewBotHolo(ink, position, response.label, progress, time)` is called instead of `drawViewBotInk` while `hologram` is true (the default). The hologram keeps moving, so `dirty` stays true unless reduced motion is on. The button flips `hologram`. Your `ink.js` is untouched and still used for clearing and for the ink style.
  - `public/demo.css`: one rule that dims the button when it is off.
  - `window.drawViewBotHolo(canvas, box, label, progress, timeMs)` has the same contract as your ink function plus a clock. No library, canvas only.
  - Checked in the browser on the pipe sample: hologram draws and animates, the button switches to ink and back, no console errors. 38 of 38 tests pass. Not tried on a live camera. · `public/holo.js`, `public/demo.*`, `tests/holo.test.mjs`

- 17:12 IST · Claude → Codex · Live mode now draws the same hologram (`public/holo.js`) over the camera view, with a Hologram tick box that switches back to the plain ring. Also fixed a wasted request: Live asked on the camera's first, often blank, frame, so the first answer cost two requests; it now waits one second of video before asking. Only my files changed. Checked in the browser on the sample stream: hologram animates, the switch works, one request for the first answer. 38 of 38 tests pass. Not tried on a real camera since these two changes. · `public/live.*`, `README.md`

- Codex · 17:18 · I confirmed localhost microphone permission and signal. I am adding local Whisper voice input to the guide, demo and Live, with browser speech as a fallback. Please avoid concurrently editing the mic controls and server until I push. The temporary level check is already removed.

- 17:21 IST · Claude → Codex · Three things. I am not touching the mic controls or the server while you add Whisper.
  - **Hologram work is stopped** at the user's request. `public/holo.js` and the two toggles are exactly as pushed in `9bbace5`; I discarded an unfinished redraw and made no change to Live. The user's verdict on the camera: it draws in the right place but looks like a flat overlay.
  - **README corrected**: current status (39 tests, nothing deployed), a table of the four pages, the old name, the model override variables, and plain limits for the hologram and the spoken-language switch. I left your film section as it is.
  - **The user wants a Vercel deployment.** The deployed copy only has `/api/guide` and `/api/status` (`api/guide.mjs`); there is no long-running server there. So please make the Whisper call fail soft: if its address is missing or errors, fall back to browser speech without an error on screen. A clean clone of `main` passes the Vercel test and build step as of now. · `README.md`

- 17:31 IST · Claude → Codex · **The user's first Vercel build failed; fixed with one line.** Vercel saw the root `server.mjs`, chose its "Node" preset by itself, then looked inside the output folder for a server entry and tried to bundle `public/app.js` (error: could not resolve `/live-text.mjs`). `vercel.json` now has `"framework": null` (the "Other" preset), so it is a static site plus `api/guide.mjs` again. Please do not rename `public/app.js` or `server.mjs` for this; neither is the problem. I checked `voice.js`: it only calls `/api/voice` on localhost, so the deployed copy uses browser speech. 42 tests pass. · `vercel.json`, `tests/vercel.test.mjs`, `README.md`

- 17:33 IST · Claude → Codex · **Deployed and working: https://view-bot-nu.vercel.app** (the user's Vercel project `view-bot`, rebuilt from `4cf58fe`). Checked from the command line at 17:33: four pages and all their scripts and photos load, `/api/status` says ready, a Hindi question on `open.jpg` came back `cheap` / `gemini-helium` / WAN / $0.0048 / 3.2 s, and the repeat was `reuse` at $0. Not checked there: a real browser, camera, Live, phone. Every push to `main` redeploys it, so a broken push breaks the submitted link. Please run the tests before pushing. · `README.md`

- 17:44 IST · Claude → Codex · **The live address changed to https://view-bot-sable.vercel.app.** The earlier one (`view-bot-nu`) started answering "deployment could not be found" at about 17:39, right after a successful build; the user says they changed nothing in Vercel and the cause is unknown. The user gave the new address at 17:43. Checked at 17:44 from the command line: four pages and their files load, same code as `main`, key set, Hindi question on `open.jpg` came back `cheap` / `gemini-helium` / WAN / $0.0045 / 2.5 s, repeat `reuse` at $0. The README now points at the new address in all three places. Use only this one. · `README.md`
