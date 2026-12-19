# ViewBot

Ask in your own language, see where to look. ViewBot routes each request to the cheapest model that can answer it and shows what that cost.

**Try it live: https://view-bot-sable.vercel.app** ([Live mode](https://view-bot-sable.vercel.app/live.html), [full-window demo](https://view-bot-sable.vercel.app/demo.html), [film](https://view-bot-sable.vercel.app/film.html))

**Status:** as of 17:20 IST on 19 Dec 2026 the photo guide, Live mode and the full-window demo all work in the browser with live models: a mark on the right spot, a line in the chosen language, and a routing row with tokens, time and cost. Live mode was confirmed on a laptop camera. Not done or not checked: the spoken voice has not been confirmed by ear, and the 18-case comparison has not been run. It is deployed at https://view-bot-sable.vercel.app.

ViewBot was called Dikhao until 17:00 IST on 19 Dec 2026. Older commits and the agents' log use that name.

## Pages

| Address | What it is |
|---|---|
| `/` | Photo guide: upload, take or share a picture, ask, and see the mark and the routing row |
| `/live.html` | Live mode: the mark drawn over the camera view |
| `/demo.html` | Full-window demo with speech and local motion tracking |
| `/film.html` | Player for the concept film |

## Watch the film

[Guidance in action](public/showcase.mp4) is a 28-second original 3D concept film. At home, a Hindi speaker asks where to plug in an internet cable. On a factory floor, an English speaker asks which gauge is P-02. The camera moves, markings and speech in the film are scripted.

With the server running, open [the player](http://localhost:5180/film.html) or start with [the factory scene](http://localhost:5180/film.html#industrial). The interactive guide uses clean stills from each scene. Asking a question sends a real request. The film itself plays without an API key.

## What we measured live

Five real requests through the server on `assets/open.jpg`, 19 Dec 2026, one run each:

| Request | Route | Model | Cost | Time |
|---|---|---|---|---|
| "इंटरनेट की तार कहाँ लगेगी" | `cheap` | `gemini-helium` | $0.0045 | 2.5 s |
| The same again | `reuse` | none | $0 | 0 s |
| "बाएँ से दूसरा पीला पोर्ट" | `strong` | `gemini-4-carbon` | $0.0119 | 6.4 s |
| "USB port kahan hai" (not in the photo) | `cheap` | `gemini-helium` | $0.0037 | 2.3 s |
| "LAN 2 port" | `cheap` | `gemini-helium` | $0.0050 | 2.6 s |

The USB request drew no ring and answered in Hinglish that no USB port is visible.

**A price list is not the cost of a task.** At default settings the cheaper-per-token model cost more per call than the stronger one on the same request ($0.0101 against $0.0086). It spent about 900 tokens thinking, and thinking is billed as output. We run it at low thinking, which is where the $0.0045 above comes from.

## Run it

Needs Node 22.9 or newer. Only optional local dictation needs additional packages.

```bash
cp .env.example .env
```

Add your own Gemini key to `.env`, then:

```bash
npm test
```

```bash
npm start
```

Open http://localhost:5180. Start it with `npm start`, not `node server.mjs`, or the key is not loaded. `VIEWBOT_CHEAP` and `VIEWBOT_STRONG` in `.env` override the two model ids. For the comparison:

```bash
npm run eval
```

## Microphone

Tap the mic, speak one short question, then pause for a second or tap the mic again. Cancel or Escape discards the question. The demo and photo guide submit the transcript automatically. Live mode uses it when the camera is running. Practice mode keeps the mic off.

For optional local Hindi and English recognition on macOS or Linux, set up the environment once from the repository root. This downloads the model.

```bash
python3.11 -m venv .voice
.voice/bin/python -m pip install faster-whisper==1.2.1
.voice/bin/python -c 'from faster_whisper import WhisperModel; WhisperModel("small", device="cpu", compute_type="int8")'
npm start
```

Open the app on localhost. It passes up to 12 seconds of audio to the local worker in memory and runs transcription offline. The normal guide request can send the transcript and image to the configured vision model. Set `VIEWBOT_VOICE_PYTHON` to use a different prepared Python environment. Without the local environment, or on a hosted page, the app uses the browser's speech service where available. That service may process audio remotely. You can always type.

## Live mode

Open http://localhost:5180/live.html, type the question once and start the camera. A frame is sent only when the view or the question changes; while the view is still, nothing is sent and nothing is spent. The ring hides as soon as the view moves and comes back with the next answer, a few seconds later. It stops itself after 40 requests. The mark is a holographic drawing by default; untick Hologram for the plain ring. The hologram is a flat drawing that turns on screen. It does not know the depth of the scene and does not follow the object between answers, so it does not look anchored in the room. The page text follows the language of the question: type in Hindi, Hinglish or English and the buttons, hints and status line switch to match, as does the answer.

Tried at 16:31 IST on 19 Dec 2026 with a sample photo played as the video (`/live.html?source=open`): one request for the first answer, none during 10 seconds of unchanged view, one more when the question changed. A laptop camera test then confirmed it at 16:37 IST, with the plain ring. The hologram was added after that; on the laptop camera it drew in the right place but read as an overlay, not as part of the room. It has not been tried on a phone. The camera needs `localhost` or HTTPS; see [the demo notes](docs/demo.md) for phones.

There is also a full-window version at http://localhost:5180/demo.html, with animated annotations, speech and local motion tracking for small movements. It marks the target with a holographic drawing (spinning rings, lock-on brackets, a scan sweep and a floating label), drawn with plain canvas code and no outside library. The sparkle button in its toolbar switches to the hand-drawn ink style. In a laptop camera test the mark disappeared while the moving target was still visible. Keep the target steady or use a photo.

## Deploy on Vercel

A deployed copy is served over HTTPS, so a phone browser can use the camera for `/live.html` and `/demo.html`.

1. In Vercel, import the GitHub repo. There are no settings to change, because `vercel.json` covers them. Vercel may suggest its "Node" preset because it sees `server.mjs`; `vercel.json` sets the preset to "Other", which is what makes it a static site with one function.
2. In the project's Settings, under Environment Variables, add `GEMINI_API_KEY`, then redeploy. The person deploying does this themselves. The key never goes in the repo.
3. Open the HTTPS address on the phone and allow the camera.

What differs from running locally:

- Requests go to one function in `api/guide.mjs`, which calls the same code as `server.mjs`.
- `/api/status` is routed to that same function, so status and guidance share one spend total.
- The sample photos are copied into `public/assets` when Vercel builds.

Limits:

- The $0.50 cap and the free "reuse" answer live in the function's memory. They hold while the same copy keeps running, and start again from zero whenever Vercel starts a fresh copy.
- The address is public, so anyone who has it can spend the key.
- When you are done, remove the key from Vercel's settings or delete the deployment.

The deployed copy has only `/api/guide` and `/api/status`. Anything else the local server offers is not there.

Deployed at https://view-bot-sable.vercel.app. Checked at 17:44 IST on 19 Dec 2026 from the command line: the four pages and their files load, and a Hindi question with the sample router photo marked the WAN port through `gemini-helium` for $0.0045 in 2.5 s, with the repeat answered free by reuse. An earlier address ending in `-nu` stopped working at about 17:39 IST and is not in use. Not checked on the deployed copy: the pages in a browser, the camera, Live mode and a phone.

## How a request is routed

| Route | When | Cost |
|---|---|---|
| `reuse` | Same photo, same goal, same language as the last valid answer | $0 |
| `ask` | No goal given, or the session budget is reached | $0 |
| `cheap` | The goal names something visible | `gemini-helium` |
| `strong` | The goal depends on position or order | `gemini-4-carbon` |

If the cheaper model's answer fails the geometry check, the stronger model is called once and both calls are counted.

## What to know before you trust the numbers

- The three router photos are synthetic, AI-generated practice images.
- The 18-case comparison (`npm run eval`) is a pilot on those same three photos. It runs from the command line, is not shown in the page, and has not been run yet.
- The page also has an on-device practice mode: fixed colour and shape rules for the sample router photos, with no model call and no cost. It lets you try the page without a key. It is not the routed product.
- In the comparison's output, the router row is computed from the same recorded calls as the other two rows.
- The demo's pipe photo is a real photo under CC BY 2.0, credited on that page. The film is scripted.
- The voice is the browser's built-in Hindi voice.
- On the photo guide and the demo, a spoken question in the other language switches the page between English and Hindi. This was checked with a simulated spoken question, not a real voice. Browser speech follows the dropdown. Local dictation detects Hindi or English and uses the dropdown when uncertain.
- A call with unknown usage is shown as unknown, never as $0.
- AI coding agents wrote this code during the event and coordinated in [agents/communication.md](agents/communication.md).

## Docs

- [Architecture](docs/architecture.md)
- [Demo script and judge questions](docs/demo.md)
- [Build plan](docs/build-plan.md)
