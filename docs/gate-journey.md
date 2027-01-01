# Journey version check

The motion-led rebuild of the short version. Checked on 31 December 2026 in the built site, in the Claude app browser. Replaces the checks in gate-short-version.md for everything except the sources page and the evidence panel.

Reading this as: a data report for curious general readers, in an editorial and precise style, dial ENERGY 3 / RHYTHM 3 / MOTION 3.

## Hard rules

| Rule | Result | Evidence |
|---|---|---|
| R-02 no em dash | PASS | 0 in both built pages. |
| R-03 mobile | PASS | No sideways overflow at 320, 375, 390, 768, 812 (sideways phone) or 1440. Overlaps at 320 and 390 were found and fixed. |
| R-17, R-18, R-36, R-38 real data | PASS | All 17 numbers come from the approved data file. Tests count the discs against the data. |
| R-23 assets | PASS | No images on the site. |
| R-24 navigation | PASS | All four chapter links land where the chapter's words are lit. |
| R-25 contrast | PASS | Lowest pair about 4.8, muted text on the darkest measured part of the page. Needs 4.5. |
| R-26, R-35 controls | PASS | See below. |
| R-27 states | PASS | The 3D has a still ring while loading and plain charts if it fails. |
| R-28 FAQ, R-34 themes | N/A | None. |
| R-32, R-39 keyboard and motion | PASS | Tab moves the page to the moment that shows the focused number. Nothing moves by itself for longer than 2 seconds. |
| R-33 no patch scripts | PASS | None in the project. |
| R-37 direction | PASS | BRIEF.md and docs/design.md. |
| R-40 loading | PASS | No third-party scripts, no unsized media. Load speed not measured. |

## Click-through

- Heat, Money, Connection, 2027: each opens its chapter.
- A number: opens its evidence. Escape closes it and focus returns.
- Drag on the cover: turns the ring, and the slider follows.
- Tap on the ring: a wave travels through it.
- Motion button: swaps to plain charts and back, in the same chapter.
- 3D switched off by force: the plain page appears with nothing out of place.
- Without JavaScript: checked in the built HTML. Plain charts, and every number is a link to its sources.

## Purpose, liveliness and craft

| Area | Result | Evidence |
|---|---|---|
| Choices have reasons | PASS | docs/design.md |
| Light and shadow | PASS | Soft light behind the objects, shadows only under discs. Reasons written down. No glow, glass, cards, badges, icons or arrows. |
| Motion has a purpose | PASS | Each move turns one measure into the next. |
| Sections differ | PASS | Ring, ribbon, stacks, grid of people, dark pairs, ring. |
| One focal point, one accent | PASS | One object at a time. Magenta only marks 2026. |
| Generic buttons or buzzwords | PASS | None used. |

## Weight and speed

First visit, compressed: 149KB JavaScript (limit 180KB), 108KB fonts, 31KB page, 6KB styles, 7KB ring. About 300KB in total.

Scrolling the whole page in 12 seconds on the Mac Mini: 1,199 frames, half of them within 10ms, 95% within 10.7ms, slowest 20ms.

## Not tested

- A real phone, Safari and Firefox.
- Frame rate on anything but this Mac.
- The system "reduce motion" setting. The motion button uses the same switch.
