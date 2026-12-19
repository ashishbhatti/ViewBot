# ViewBot demo

## Pitch

A support call often begins with "कहाँ दबाऊँ?" ViewBot shows the answer on the photo in the customer's language, and shows what each correct answer cost and when the stronger model was worth paying for.

## Opening film

Open [the player](http://localhost:5180/film.html) and press Play film. The Hindi router scene runs first, followed by the English factory example at about 12 seconds. The film uses original rendered objects, scripted marks and synthesized voices. Present it as a concept film. Each chapter links to its own interactive still, where the model has to locate the object. The player itself makes no model requests.

## 90-second script

1. Pick the "open" photo and ask in Hindi where the internet cable goes. A ring lands on the WAN port, the Hindi line is spoken, and the cost table shows a cheaper-model row.
2. Ask the same thing again. The row says `reuse`, $0.
3. Ask for "LAN 2". It stays on the cheaper model, because a printed number is a label. Then ask for the second yellow port from the left. That row shows the stronger model and the reason.
4. Ask for the USB port. No ring appears, and it says it can't see one.
5. A judge photographs something with ports or buttons and asks for one of them.
6. Scroll to Routing activity. Each row shows the route, the reason, the model, tokens, time and cost, with the known total above. Point at the cheaper and stronger rows side by side: about $0.004 and 2 seconds against about $0.012 and 6 seconds.

All of steps 1 to 4 were run in the browser with live models at 16:17 IST on 19 Dec 2026.

## Before the demo

- Restart the server (`npm start`). Each run has a $0.50 spending cap, and a restart resets it. A cheaper-model request costs about $0.005 and a stronger one about $0.012.
- To let a judge use their own phone on the same Wi-Fi, start with `HOST=0.0.0.0 npm start` and open `http://<this laptop's IP>:5180` on the phone. By default the server only answers on this laptop.
- Check that the laptop has a Hindi voice installed. Without one the Hindi line still shows as text.

## Live mode and phones

`/live.html` shows the camera with the ring drawn over it. It sends a frame only when the view or the question changes, so a still view costs nothing. The ring is not anchored to the object: it hides when the view moves and returns with the next answer, about 2.5 seconds later on the cheaper model and about 6 on the stronger one.

`/live.html` was confirmed with a laptop camera at 16:37 IST on 19 Dec 2026.

`/demo.html` is the full-window version: animated annotations, speech, and local motion tracking that follows small movements between answers. The mark is a holographic drawing by default; the sparkle button in the toolbar switches to hand-drawn ink. The hologram is a 2D drawing that turns on screen: it does not know the depth of the scene. The laptop camera test showed tracking loss during movement. Use a still image for the live pitch. If it misbehaves, use `/live.html`. Its pipe photo is licensed CC BY 2.0 and credited on the page.

Browsers only allow a live camera on `localhost` or HTTPS. That is why it works on the laptop and not on a phone that opens the laptop's Wi-Fi address. Two ways to use a phone, neither tried yet:

- **Android over USB:** turn on USB debugging, run `adb reverse tcp:5180 tcp:5180` on the laptop, then open `http://localhost:5180/live.html` in Chrome on the phone.
- **Any phone:** put the server behind an HTTPS address. The repo now has a Vercel setup for this; see "Deploy on Vercel" in the [README](../README.md). It has not been deployed or tried. Anyone with that address can spend up to the $0.50 cap, and on Vercel the cap restarts whenever a fresh copy starts.

Without either, the phone still works in photo mode: Take photo opens the phone's own camera app.

## What is live, what is synthetic, what is not built

| Part | State |
|---|---|
| Model calls | Live. Both models verified at 16:11 IST |
| Routing and the reason shown | Live. Verified through the server at 16:14 IST |
| Cost per request and running total | Live. Computed from the token counts each call returns |
| Hindi voice | The browser's built-in voice. Check it on the demo machine before the demo |
| The three router photos | Synthetic. They are AI-generated practice images |
| On-device practice mode | Fixed colour and shape rules for the sample router photos. No model call and no cost. It is for trying the page without a key, and the page labels it |
| The 18-case comparison | Not in the page and not run yet. `npm run eval` runs it from the command line on those same three photos |
| Router row in the comparison | Computed from the same recorded calls as the other two rows |
| Android overlay | Not built |
| Maya voice | Not built |
| Helper takeover | Not built |
| Paper-bill reading | Not built |

## Likely questions

**Who has this problem?**
Support teams serving customers in several languages. They pay for every model call, and the customer's first question is usually where to look or press.

**What was the hardest part?**
Deciding in code when the cheaper model is enough, and never showing an unknown cost as a saving.

**How is this different from Kaelo and Microsoft Copilot Vision highlights?**
Both point at controls. Neither publishes cost per correct step.

**Why not always use the stronger model?**
On our test requests it cost $0.008 to $0.012 a call and took 5 to 7 seconds. The cheaper model at low thinking cost about $0.004, took about 2.5 seconds, and was correct on the cases we tried. Most goals name something printed in the photo.

**What surprised you?**
The cheaper-per-token model cost more per call than the stronger one at default settings: $0.0101 against $0.0086 on the same request. It spent about 900 tokens thinking, and thinking is billed as output. We only saw it because we log token counts for every call. A price list is not the cost of a task.

**What happens when the target is not in the photo?**
It says so and draws nothing. That answer is final and does not trigger a costlier retry.

**Does the language change the route?**
No. The same goal in Hindi, Hinglish and English takes the same route, and a test checks it.

**What was written before the event?**
Ideas and throwaway feasibility tests only. No code from them is in this repo.

**Is the comparison proof?**
No. It is a pilot of 18 cases on the same photos used while building. A judge's own photo is the unseen test.
