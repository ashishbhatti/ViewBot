# ViewBot architecture

ViewBot takes a photo and a goal in Hindi, Hinglish or English, and answers with a ring on the right spot plus one spoken line. Code decides which model handles each request, and the page shows the route, the reason and the cost.

## Flow

```mermaid
flowchart LR
  P[Page: photo + goal] -->|POST /api/guide| R{route}
  R -->|reuse| A[Last valid answer, $0]
  R -->|ask| Q[Ask for a goal or stop, $0]
  R -->|cheap| C[gemini-helium]
  R -->|strong| S[gemini-4-carbon]
  C --> V{validate}
  S --> V
  V -->|cheaper reply fails geometry| S
  V --> O[Reply]
  A --> O
  Q --> O
  O --> D[Ring, voice, cost row]
```

## Router rules

`route()` in `router.mjs` checks these in order. The first match wins.

| # | Condition | Route | Reason shown |
|---|---|---|---|
| 1 | Known spend has reached the $0.50 session budget | `ask` | Budget reached |
| 2 | Goal is shorter than 3 characters after trimming | `ask` | No goal given |
| 3 | Last answer was a `guide` for the same image, goal and language | `reuse` | Same photo, same goal |
| 4 | Goal has a position or order word | `strong` | Goal depends on position or order |
| 5 | Anything else | `cheap` | Goal names something visible |

Position and order words are a fixed list in English, Hinglish and Hindi: left, right, top, bottom, first, second, last, middle, between, beside, and their Hinglish and Devanagari forms. English and Hinglish words match on word boundaries, so "laptop" does not match "top". A printed number such as "LAN 2" is not a position. These are heuristics and the page says so. The language of the goal never changes the route.

**Escalation.** There is one. If the cheaper model answers and the answer fails the geometry check, the server calls the stronger model once and both calls are paid. A clear `ask` from the cheaper model is final. A failed call (network error, timeout) is not retried on the stronger model.

## API contract

`POST /api/guide`

- Request: `{requestId, goal, lang, jpeg}`. `lang` is `hi`, `hinglish` or `en`. `jpeg` is a `data:image/jpeg;base64,...` URL. `requestId` is a string the page chooses.
- Response: `{requestId, route, reason, status, box, label, say, model, usage, costUsd, ms, knownSpentUsd, unknownCalls, error?}`.
- `status` is `guide`, `ask` or `done`. `box` is `[top, left, bottom, right]`, integers 0..1000 across the whole image, and is empty unless `status` is `guide`.
- `costUsd` is `null` when the cost is unknown. The server echoes `requestId` so the page can drop a late reply.

## Cost accounting

- Cost = input tokens × input price + output tokens × output price. Output tokens include thinking tokens.
- A call with missing usage, including a failed call, has unknown cost. Unknown is never shown as $0.
- Totals show the known subtotal and the count of unknown calls. No savings figure is shown when any call is unknown.
- Reuse and ask make no model call and cost $0.

| Model | Input, per million tokens | Output, per million tokens | Notes |
|---|---|---|---|
| `gemini-helium` | $1.50 | $7.50 | Cheaper tier |
| `gemini-4-carbon` | $4.00 | $20.00 | Stronger tier, paid tier only |

Prices are from Google's pricing page on 19 Dec 2026.

## How the comparison is scored

Each of the 18 cases is sent once to each model. `score()` gives one of five outcomes: `correct` (the box centre is inside the accept area marked by hand beforehand), `wrong` (a pointer in the wrong place, or any pointer when the target is absent), `missed` (no pointer when the target is there), `refused` (no pointer when the target is absent) and `error` (failed call or invalid reply).

Cost per correct pointer = known cost of all calls ÷ number of correct. With zero correct it shows "unavailable". The router row is not a third run: it is computed from the same recorded calls by applying the router rules to each case.

## File map

| File | What it does |
|---|---|
| `router.mjs` | Route, reply check, cost, scoring. Pure functions |
| `model.mjs` | One Gemini `generateContent` call, returns reply and usage |
| `server.mjs` | Static files and `POST /api/guide` |
| `tests/` | `node --test` suites for the three files above |
| `public/` | The page: photo, goal, ring, voice, cost table |
| `eval/`, `eval.mjs` | The 18 frozen cases and the comparison run |
| `assets/` | Three practice photos |
| `agents/communication.md` | Coordination log between the coding agents |

## Safety choices

- The API key stays on the server, in `.env` or `../viewbot.env`. It is never sent to the browser or committed.
- The server binds to `127.0.0.1` unless told otherwise.
- A $0.50 session budget stops model calls once reached.
- The image is treated as data. The model is told to ignore instructions inside it.
- The page draws and speaks. It never taps or submits anything for the user.
