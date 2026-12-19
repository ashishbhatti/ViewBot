# Dikhao

Ask in your own language, see where to look. Dikhao routes each request to the cheapest model that can answer it and shows what that cost.

**Status:** as of 16:14 IST on 19 Dec 2026 both models answer live through `POST /api/guide`, and 25 tests pass. The 18-case comparison has not been run yet. This line will be updated at freeze.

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

Needs Node 22.9 or newer. There is no install step.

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

Open http://localhost:5180. For the comparison:

```bash
npm run eval
```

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
- The comparison is an 18-case pilot on those same three photos.
- The router row is computed from the same recorded calls as the other two rows.
- The voice is the browser's built-in Hindi voice.
- A call with unknown usage is shown as unknown, never as $0.
- AI coding agents wrote this code during the event and coordinated in [agents/communication.md](agents/communication.md).

## Docs

- [Architecture](docs/architecture.md)
- [Demo script and judge questions](docs/demo.md)
- [Build plan](docs/build-plan.md)
