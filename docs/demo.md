# Dikhao demo

## Pitch

A support call often begins with "कहाँ दबाऊँ?" Dikhao shows the answer on the photo in the customer's language, and shows what each correct answer cost and when the stronger model was worth paying for.

## 90-second script

1. Pick the "open" photo and ask in Hindi where the internet cable goes. A ring lands on the WAN port, the Hindi line is spoken, and the cost table shows a cheaper-model row.
2. Ask the same thing again. The row says `reuse`, $0.
3. Ask for "LAN 2". It stays on the cheaper model, because a printed number is a label. Then ask for the second yellow port from the left. That row shows the stronger model and the reason.
4. Ask for the USB port. No ring appears, and it says it can't see one.
5. A judge photographs something with ports or buttons and asks for one of them.
6. Scroll to the comparison: cost per correct pointer for the cheaper model, the stronger model and the router, split by language.

## What is live, what is synthetic, what is not built

| Part | State |
|---|---|
| Model calls | Live once verified at the first-call checkpoint |
| Routing and the reason shown | Live once verified |
| Cost rows and totals | Live once verified |
| Hindi voice | Live once verified. It is the browser's built-in voice |
| The three router photos | Synthetic. They are AI-generated practice images |
| The comparison | An 18-case pilot on those same three photos |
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
It costs more per token, and most goals name something printed in the photo. The comparison shows whether the extra spend bought more correct pointers.

**What happens when the target is not in the photo?**
It says so and draws nothing. That answer is final and does not trigger a costlier retry.

**Does the language change the route?**
No. The same goal in Hindi, Hinglish and English takes the same route, and a test checks it.

**What was written before the event?**
Ideas and throwaway feasibility tests only. No code from them is in this repo.

**Is the comparison proof?**
No. It is a pilot of 18 cases on the same photos used while building. A judge's own photo is the unseen test.
