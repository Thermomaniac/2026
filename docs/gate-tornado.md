# Tornado version check

Checked on 31 December 2026 on the production build, in Chrome on one Mac. Replaces gate-journey.md.

Reading this as: a data report for curious general readers, in a bold editorial style, dial ENERGY 3 / RHYTHM 3 / MOTION 3.

## Hard rules

| Rule | Result | Evidence |
|---|---|---|
| R-02 no em dash | PASS | 0 in both built pages. |
| R-03 mobile | PASS | No sideways overflow at 320 and 390 with motion on, or at 390 and 1440 with motion off. 768 checked by eye. Label overlaps at 320 were found and fixed. |
| R-17, R-18, R-36, R-38 real data | PASS | 21 numbers from 9 sources, all approved by the site owner. Release check: 0 errors, 0 warnings. |
| R-23 assets | PASS | The tornado was requested by the site owner. The closing screen says the storm is an illustration. |
| R-24 navigation | PASS | All 31 different link addresses checked. Every one inside the site has a real target. Outside links were not opened. |
| R-25 contrast | PASS | Lowest palette pair is 5.13, muted text on the page colour. Needs 4.5. Text over the moving 3D was judged by eye, not measured. |
| R-26, R-35 controls | PASS | See the click-through. |
| R-27 states | PASS | If the 3D is lost, the page switches to the plain charts. Tested by forcing it. |
| R-28 FAQ, R-34 themes | N/A | None. |
| R-32, R-39 keyboard and motion | PASS | First 34 Tab stops were all visible on screen. Reduced motion gives the plain page with no 3D. The Motion button pauses everything. |
| R-33 no patch scripts | PASS | None in the project. |
| R-37 direction | PASS | BRIEF.md, docs/pivot.md and docs/design.md. |
| R-40 loading | PASS | No third-party scripts. Images have sizes. The still storm loads late on purpose, because the moving page never shows it. Load speed not measured. |

## Purpose, life and craft

- Gradients, glow, glass, badges, card grids and stock icons: none used as decoration. PASS
- Shadows: only under 3D objects, to seat them on the ground. PASS
- Motion: each piece in the storm is one trading day, and it lands as that day in the calendar. PASS
- One focus per screen: one object and one large number. PASS
- Accent: magenta marks the figure each chart is about. PASS
- Motif: coins and wind, from the cover to the closing screen. PASS
- Sections differ: calendar, hanging coins, coin columns, pie, slices, paired stacks. PASS
- Buttons say what they do: "See what it hit", "Check every source". PASS

## Click-through, 1440 and 390 wide

- Shock, Money, Work, 2027: each lands with its own headline showing.
- Spin the storm, Read any day, Read any reason: arrow keys move them. The day and reason readouts change.
- Mouse over an oil day, a price column and the AI slice: each shows its own value (1440 only).
- A number: Enter opens the evidence, Escape closes it, focus returns (1440 only).
- Motion button: off removes the 3D, on brings it back (1440 only).
- Sources page: 21 numbers, and the first evidence block opens.

## Measured

- First visit: 334KB. JavaScript 168KB, fonts 109KB.
- Frames at 1440x900, double density: middle 16.7ms, worst 17.8ms, on the cover, dive, calendar and pie.
- Types clean, 70 of 70 tests pass.

## Not checked

- A real phone, Safari, Firefox.
- Load speed on a slow connection.
- The sliders inside the plain page charts.
