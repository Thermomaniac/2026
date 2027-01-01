# Short version check

Cover, Heat, Money, Connection, 2027 outlook, closing and sources page. Checked on 31 December 2026 in the built site, in the Claude app browser.

Reading this as: a data report for curious general readers, in an editorial and precise style, dial ENERGY 3 / RHYTHM 3 / MOTION 3.

## Hard rules

| Rule | Result | Evidence |
|---|---|---|
| R-02 no em dash | PASS | Searched both built pages, 0 found. |
| R-03 mobile | PASS | No sideways overflow at 320, 375 or 1440. A 50px overflow at 320 was found and fixed. Two chapters viewed at 768. |
| R-17, R-18, R-36, R-38 real data | PASS | All 17 numbers come from the checked data file. A test fails if one is missing its source or is not shown. |
| R-23 assets | PASS | No generated images. |
| R-24 navigation | PASS | Every section link lands on its section. No broken internal links. |
| R-25 contrast | PASS | Lowest text pair on the page is 5.13 (muted on page). |
| R-26, R-35 controls work | PASS | See the click-through below. |
| R-27 states | PASS | Data is built in, so nothing loads later except the ring, which has a still image. |
| R-28 FAQ, R-34 themes | N/A | None. |
| R-32, R-39 keyboard and names | PASS | Arrow keys read the charts, Escape closes the evidence, focus returns to the number. |
| R-33 no patch scripts shipped | PASS | None in the project. |
| R-37 direction | PASS | BRIEF.md and docs/design.md. |
| R-40 loading | PASS | No third-party scripts, no unsized media. Load speed not measured. |

## Click-through

- Menu: Heat, Money, Connection and 2027 each scroll to their section.
- Motion button: changes to "Motion off", is remembered, and leaves nothing hidden.
- A number: opens its evidence. Escape and a click outside both close it.
- Heat and Money charts: pointer shows the value and date. Left arrow twice moved inflation from 2027 to 2025.
- Sources page: a link to one table scrolls to it and opens it.
- Without JavaScript: checked in the built HTML. Nothing is hidden, and each number is a link to its sources.

## Purpose, liveliness and craft

| Area | Result | Evidence |
|---|---|---|
| Choices have reasons | PASS | docs/design.md |
| No gradients, glow, glass, shadows, cards, badges, icons or arrows | PASS | None used. |
| Sections differ | PASS | Full-width line, two panels, solid shape, dark dashed rows, open ring. |
| One focal point, one accent | PASS | Magenta and its light version only mark 2026. |
| Generic buttons or buzzwords | PASS | None used. |

## Weight

First visit, compressed: 143KB JavaScript (limit 180KB), 110KB fonts, 32KB page, 7KB styles, 7KB ring. About 300KB in total.

## Not tested

- A real phone, Safari and Firefox.
- Frame rate and loading speed.
- The system "reduce motion" setting. The motion button, which uses the same switch, was tested.
