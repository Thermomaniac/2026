# Phase 2 check: the cover

Reading this as: a data report cover for curious general readers, in an editorial and precise style, dial ENERGY 3 / RHYTHM 3 / MOTION 3. RHYTHM and MOTION apply to the full page and cannot be judged on one still screen. The phase 2 review is of the look before anything moves.

## Hard rules

| Rule | Result | Evidence |
|---|---|---|
| R-02 no em dash | PASS | Searched all page files, 0 found. |
| R-03 mobile | PASS | Viewed at 320, 375, 768, 1280 and 1440 wide. No sideways overflow at 320 or 1280. |
| R-17, R-36, R-38 real data | PASS | One figure, +1.74°C, read from the checked data file and linked to NASA. |
| R-18, R-28 testimonials, FAQ | N/A | None on the page. |
| R-23 assets | PASS | No generated images or logo. The ring is drawn from the data. |
| R-24 navigation | PASS | No menu yet, because the sections do not exist. |
| R-25 contrast | PASS | Text on the ring measured at 24 angles, lowest 4.84. Page text 5.1 or higher. |
| R-26, R-35 controls work | PASS | Drag turned the ring to 81°. Arrow keys turned it on desktop and phone sizes. The NASA link has the right address, but the page itself was not opened, because NASA was refusing connections. |
| R-27 states | PASS | Still image while loading, and again if 3D is lost. Tested by forcing a loss. |
| R-32, R-39 keyboard and names | PASS | Visible focus, labelled control, one h1, page language and title set. |
| R-33 no patch scripts shipped | PASS | None in the project. |
| R-34 themes | N/A | One theme. |
| R-37 direction | PASS | BRIEF.md. |
| R-40 loading | PASS | Still image is inline, nothing third-party. Load speed not measured. |

## Purpose, liveliness and craft

| Area | Result | Evidence |
|---|---|---|
| Colour, type and layout have reasons | PASS | docs/design.md |
| No gradients, glow, glass, cards, badges, icons or arrows | PASS | None used. |
| One focal point, one accent | PASS | The ring. Magenta and its light version only mark 2026. |
| Identity motif | PASS | The open spiral. |
| Generic buttons or buzzwords | PASS | None used. |

## Not tested

- Frame rate. The preview was in the background, which slows pages down.
- A real phone.
- Safari and Firefox.

## Blood trial: passed

Blood 0.0.28 against the same maths in TypeScript, on this Mac, in Node. Middle value of 150 rounds, run twice, order shuffled.

| | TypeScript | Blood |
|---|---|---|
| Build the ring (52,505 points) | 5.4 ms | 2.3 ms |
| Recalculate the outline, each frame | 0.33 ms | 0.13 ms |
| Difference in the result | | None |
| Compiled size, compressed | | 7.2 KB |

| Whole 3D scene, compressed | Size |
|---|---|
| This site: Blood ring plus drawing code | 12.1 KB |
| Three.js 0.188 full files, before any scene code | 196 KB |

What this does and does not show:

- Blood does the maths. The material and light run on the graphics chip in its own language (GLSL), and JavaScript connects the two. Blood replaced neither.
- Most of the saving over Three.js comes from writing only what one ring needs. The TypeScript version saves about as much.
- Three.js would load less than its full files after unused parts are removed. That was not measured.
- Blender was not compared. This ring is made from numbers, so it never needed a modelling tool. A sculpted object still would.
- With the compiled file missing, the page drew the ring with TypeScript instead.
