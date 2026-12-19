# Dikhao

Ask in your own language, see where to look. Dikhao routes each request to the cheapest model that can answer it and shows what that cost.

**Status:** as of 16:10 IST on 19 Dec 2026 the backend is being built and no live model call has been verified yet. This line will be updated at freeze.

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
