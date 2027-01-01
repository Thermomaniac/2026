# Design decisions

Direction: 2026 felt like a tornado. A data report for curious general readers, bold and tactile. Dials: energy 4, rhythm 4, motion 4.

| Choice | Reason |
|---|---|
| The tornado is the mascot | One picture holds the year. Its pieces are the data, so it is never only decoration. |
| Each piece is one day oil traded | The storm, the calendar and the columns are the same objects, moved. |
| Pale green page, deep green ink | Light, and leaves magenta free. |
| Magenta marks what hit | Days over 5%, Kuwait, AI, and 2026 in the yearly charts. |
| Work stands on pink | One full colour change in the middle of the story. It arrives with a curved edge. Text on it is ink, never magenta. |
| 2027 stands on dark, in outline and in gaps | No data yet, so nothing is solid. |
| Giant words behind the objects | They name the chapter at a glance. Each one acts it out: Oil tips over, Gulf sinks, Prices climbs, Growth flattens, Jobs shrinks, AI swells. |
| The months wind up in a spiral | The year is caught in the storm, then the wind drops it into the calendar. |
| Round is a coin, square is a label | Coins are data or can be pressed. Labels are paper, tilted, with a punched hole. |
| Anybody for display, from condensed to extra wide | One family gives both the tall words and the wide ones. |
| Instrument Sans for reading, Martian Mono for sources | Short lines stay plain. Notes look like notes. |

## Buttons

One component, three strengths. No gradients, no white boxes.

| Variant | Look | Use |
|---|---|---|
| `solid` | Filled with the accent. The text colour runs in on hover. | The main action of a view, once. |
| `line` | A 2.5px stroke in the text colour, no fill of its own. The accent runs in on hover. | Actions beside it. |
| `ghost` | Words and a thin rule, 44px tall. The rule is drawn in the accent on hover. | Small tools: Close, notes. |

Colours come from the section, never from the caller: its text colour, `--accent` and `--field` (the ground). Words on a filled shape take the colour of the ground, so they look cut out. A new ground only has to set those three. A dark section must set all of them.

## Navbar

Three pieces on one line, none of them in a box: the year, the chapters, one solid button. They float on a veil in the colour of the section.

- The veil is the colour of the ground, blurred and see-through, and it melts away under the bar. On flat ground it cannot be seen. It only quiets what passes behind the words. At the very top of the page there is none.
- It is 64% solid on sage and blush and 76% on night, 80% on the forecasts. Those are the least that keep words at 4.5 to 1 over the worst object behind them. Without blur it is 92%.
- The ground of the forecasts is a gradient, so the veil there is the same gradient. One flat green showed as a darker band.
- Ink is deep green on sage, plum (`#3a0c2b`) on blush, pale on night. The button is the ink, not the accent, because magenta belongs to the data.
- The line under the names shows how far you have read, dashed for forecasts. It glows fully on night and about half as much on sage and blush, where more looks like a stain.
- The bar wears one colour at a time. A new one rises through it in a third of a second, so words never pass through an unreadable middle tone.
- It leaves while the page moves and comes back after 450ms of rest, already in the right colour. It stays at the top of the page, under the pointer, with keyboard focus, with the menu open, and with reduced motion. See `components/nav/hide.ts`.
- From 1000px every chapter is in view. Below that the bar names the chapter and opens the menu.
- `--rail` is where words may start. The bar ends well above it, and the hero leaves more.

## The year and the opening

| Choice | Reason |
|---|---|
| The year is flat ink with one band of light | A 3D version was built and rejected: its colours and bevels looked wrong beside the flat type. The light is defined once in `scene/shine.ts` for the hero, the card and the logo's look. |
| The light rests, sweeps on landing and after Restore, and glides every 6 to 8 seconds | It shows the surface is alive without asking for attention. |
| The logo is 20 over 26 with one gust cut between the rows | The storm is the one detail. It stays readable at 44px. |
| The opening lasts as long as loading does | It waits for the real page, never for a timer, and about 1.6 seconds when everything is cached. Any key, click or scroll ends it. |
| It plays for people who arrive | Not on chapter links, on the way back from Sources, on a reload further down, or with reduced motion. |
| Flags are coins that roll in | Coins are data everywhere else on the page. They settle once and then rest. |

## Scrolling in the evidence panel

- A coin rolls down a ruler in place of the browser's bar. It looks like the page's sliders, and the ticks it has passed turn magenta. A fade at the foot says there is more.
- The browser still does the scrolling, so wheel, touch and keys are as usual. The coin can be dragged, and a press on the ruler brings it there.
- It is gone when everything fits. Less motion: it slides and does not roll. Forced colours: the system's bar comes back.

## Sound

- The page can be heard, but only when the reader turns it on. Browsers do not let a page start sound by itself. The choice is remembered, and comes back with the first click or key of the next visit.
- Every sound has something on screen that makes it. The storm is heard only where the tornado stands, never in the wind between two charts.
- The storm is made live in `motion/sound.ts`, because it has to follow the scroll and the hand. A break is heard when a piece of the year really lets go, and a slab sounds heavier than a chip.
- Coins, clicks and the pencil are recordings, free of rights: see `assets/foley/README.md`. They are fetched when sound is turned on, not before. Levels and limits are in `motion/foley.ts`.
- A tap on standing coins rings. A change of chart is one soft cascade, at most every 900ms. Controls click, and tick softly under a real pointer. Each pen stroke in the evidence panel scratches as it is drawn.
- Wind lies under everything, then cascades, then what the reader touches. One limiter holds it all.
- Charts at rest are silent. So are hidden tabs and the plain page, which has no button. In the card studio only the controls are heard.
- The button is in the navbar. On small screens it stands on the cover and in the menu.

## Movement

| Choice | Reason |
|---|---|
| Scroll is the clock | Camera, pieces, words and colour read the same time, so nothing drifts apart. |
| One main object per screen | The eye knows where to look, and the words can be short. |
| Full sentences live in the evidence panel | The page keeps the number and a few words. |
| Everything pressable lifts, gives and settles | 80 to 220ms, transform and opacity only, and it can be interrupted. Hover effects only where there is a real pointer. |
| A coin with a plus sits beside each number | It shows the number opens. |
| One label follows the pointer | It swings on a small spring. Sliders and plain charts say the same facts for keyboard and touch. |
| Motion follows the system setting | With "reduce motion" on, the plain page is the page. There is no switch of our own. |
| No animation library | One clock drives everything and the page stays light. |

## Plain page

For motion off, no JavaScript, no 3D and very short screens. The cover storm is drawn from the same 251 days. The calendar is flat, the Gulf hangs below zero, and reasons are one stacked bar, because lengths compare better than angles.

## References

Looked at on Mobbin for how they solve a problem, not for their style:

- [Retool, State of Engineering Time](https://mobbin.com/sites/sections/4e8c7583-5be1-4673-89c5-417432ec6784): the subject of the report becomes the hero object, with type on top of it.
- [Exa](https://mobbin.com/sites/sections/41ef3672-4014-448d-a89b-393c7e0d18c9): a data picture leads, with short facts set quietly beside it.
- [V7](https://mobbin.com/sites/sections/24d565e5-a318-4782-9de0-18ca43295ff7): label above number, no card around it.
- [KODE Immersive](https://mobbin.com/sites/sections/4e3f95e7-be97-44a7-8ce8-362ff79c959a): one object in the centre, tiny labels at the edges.
- [Berd](https://mobbin.com/sites/sections/6d1a3e38-0ee6-40fc-a51e-435f64d7b654): short text set to the sides of the object.

Studied for motion, principles only:

- [Boolean Sequence](https://booleansequence.niceunderground.xyz/): scroll as a camera, one living field, pinned scenes where one thing changes.
- [premotio](https://premotio.com/): objects that rearrange into a new form instead of being replaced.
- [rngs](https://rngs.co/): hard edges and full colour changes between chapters.

Principles also came from [Sweet Tape](https://sweet-tape.com/) and premotio: huge words behind the object, small tilted labels, type on a curve, full colour changes with curved edges. No look, words or files were copied.

The tornado reference (Nano Banana) and its model (Hunyuan 3D) were made with Higgsfield. See `assets/tornado/README.md`.

