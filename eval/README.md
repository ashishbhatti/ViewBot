# ViewBot visual pointing pilot

`cases.json` fixes six questions in English, Hindi and Roman-script Hinglish before scoring. Three synthetic views of one router provide 15 visible targets and three absent-target checks. This small development set tests pointing and refusal. It cannot measure speech recognition or generalization to real hardware. Try a fresh judge-supplied photo separately.

Each `accept` rectangle uses `[top, left, bottom, right]` on a 0–1000 scale across the full photo. I marked them by hand from the three 1536 × 1024 images. For a valid guide, the predicted box center must fall inside the rectangle. Score an explicit request for clarification on an absent target as a correct refusal. Never send expected rectangles to a model or use them to draw the live pointer.

| Case | Reference target | Approximate center in source pixels (x, y) |
|---|---|---|
| 01 | Empty blue WAN socket | 516, 501 |
| 02 | Yellow socket 2 | 895, 501 |
| 03 | Small round pinhole between the power jack and WAN socket | 366, 526 |
| 04 | Blue WAN socket holding the orange plug | 516, 501 |
| 05 | Yellow socket 3 next to the cable in socket 2 | 1056, 501 |
| 06 | No visible USB socket | — |

The pinhole in 03 is unlabeled. Its reset function is an assumption of this synthetic scene. The test scores the position of the small hole only, with about eight pixels of extra tolerance per side. It cannot establish that the hole resets a device. The other boxes cover socket faces, excluding printed labels, adjacent sockets and trailing cable.
