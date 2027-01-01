# Card fix and foley: design

Approved by the owner on 2027-01-01, from the conversation. The third change in the brief was blank, so there are two.

## Why
The card is the thing people share, and on Android it is blank. The storm is heard between chapters where no tornado stands, which makes the sound feel arbitrary.

## Card
- Cause, reproduced on the live site at 360px: `loadKit()` gives `document.fonts.load()` the whole font list. Next.js adds `"… Fallback"` faces made from `local(Arial)`. Without Arial that face rejects, nothing catches it, and `.stage` stays at `opacity: 0`. From the code, saving and sharing wait for the same promise.
- Fix: ask only for the real family, and let no font or picture keep the card away.

## Sound
| Moment | Sound |
|---|---|
| Tornado on screen or dragged | The present live wind, following `pose.storm` only. Never the gusts between charts |
| Tap on standing coins | Recorded clink, varied in pitch and level |
| Charts changing shape | One soft coin cascade |
| Buttons, links, choices, sliders | Dry click. Hover tick only with a fine, hovering pointer |
| Drawer underlines | Pencil scratch, started by each stroke and 0.56s long |

- Off until the reader turns it on. The choice is remembered. The present speaker button stays, called "Sound".
- The plain page and `/sources` stay silent, as today.
- Non-goals: music, a volume slider, a new sound panel, any visual change.
- Would be a failure: machine-gun repeats, a sound with no visible cause, any change to the desktop look.

## Approaches
1. **Recorded clips and the live wind. Chosen.** Real material, small download after sound is turned on.
2. Everything synthesised: no download, likely to sound fake.
3. Everything recorded: a loop cannot follow the storm under the hand.

## Costs and sources
$0. All recordings are by Joseph Sardin, BigSoundBank, CC0, checked 2027-01-01: [0193](https://bigsoundbank.com/coins-1-s0193.html), [0194](https://bigsoundbank.com/coins-2-s0194.html), [0221](https://bigsoundbank.com/pencil-s0221.html), 0321 and 2191 (https://bigsoundbank.com/s0321.html, https://bigsoundbank.com/s2191.html).

## For the owner to answer
1. What is the core need?
2. What is the simplest version that delivers it?
3. What would embarrass me if it shipped as is?
