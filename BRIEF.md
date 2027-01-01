# AFTER 2026

A visual report on the year that shaped us.

Brief v2.1, 31 December 2026. Status: approved. v2.1 adds the changes made at approval: a new palette, weight limits, the design process, rules for generated assets, and Blood as the 3D engine.

---

## 1. Mission

An interactive, motion-led report on what changed in 2026 and what published evidence says about 2027.

**Principle:** show the data, then explain it.

**Rule:** every visual tells a story, every number has a source, every forecast has a method.

A first-time visitor should leave able to answer:

1. What changed in 2026?
2. Was that a big change compared with earlier years?
3. What do credible forecasters expect in 2027?
4. How did my own year compare?

Never invent statistics, events, forecasts, probabilities, sources or test results. A story without a source is cut.

### Edition label

2026 is not finished in the data. Most annual figures are still estimates or projections. The site says so on the cover and in the sources page:

> First edition. Data cutoff 31 December 2026. Many 2026 figures are provisional.

A second edition can follow once final figures land. WMO publishes its final 2026 climate report in March 2027.

---

## 2. v1 scope

v1 is one complete, polished path. Everything else waits.

| In v1 | Later | Dropped |
|---|---|---|
| Cover with data sculpture | Politics chapter | Internal forecasting model |
| Five headline numbers | Society chapter | Arbitrary forecast sliders |
| Three chapters | Community insights | Second and third 3D scenes |
| Timeline of 6 to 8 events | Stored public responses | Long personal reflection field |
| 2027 outlook | Scheduled data refresh | |
| Your 2026 and the Year Card | Published vs internal forecast comparison | |
| Evidence drawer and sources page | | |

**Ship rule:** v1 ships when the gates in section 12 pass. If something has to give, cut a supporting visual. Never cut sourcing, mobile or reduced motion.

---

## 3. The idea that ties it together: the open ring

The cover sculpture is real data, not decoration.

- NASA GISTEMP publishes a global temperature anomaly for every month since 1880.
- The months form one continuous spiral, one turn per year. Distance from the centre is that month's anomaly. The turns stack into a form that visibly swells toward the present.
- The 2026 ring is magenta, and it does not close. December 2026 has not been published yet.

That ring carries the whole report:

| Moment | What the ring does |
|---|---|
| Cover | The full stack turns slowly. The open 2026 ring is the only magenta on screen. |
| Climate chapter | The stack flattens to a top view, then unrolls into a line chart of the same values. |
| 2027 outlook | An empty, dashed ring appears: a year with no data yet. |
| Year Card | The ring returns as the identity mark, in the visitor's chosen colour. |
| Closing | "2026 is a story. 2027 is a question." over the unclosed ring. |

A one-line caption on the cover says what the form encodes. On the card and closing screen the ring is identity only and carries no values.

If December data is published before launch, close the ring and update the caption. The 2027 ring still carries the ending.

---

## 4. Art direction

### Reference

https://monument.tv/

Take from it:

- Headlines large enough to act as the layout.
- Type that changes colour where it crosses an image or shape edge.
- Angled, hard-edged wipes between scenes.
- Fine line fields as texture.
- A slim, fixed navigation rail.

Do not take:

- Its palette. No cream, orange or red anywhere on the site. Monument is a reference for composition and pattern only.
- Its condensed headline style.
- Its blocking percentage loader. Our first screen is readable immediately.

### Colour

Pale green-grey leads, so the page feels light. Deep green is the ink. Magenta has one job.

| Token | Value | Use |
|---|---|---|
| `page` | `#E1EAE4` | Main background, cover included. |
| `ink` | `#0F2A25` | Text and history data on page (12.4:1). Background for the 2027 outlook only. |
| `muted` | `#4C655E` | Secondary text and quiet marks on page (5.1:1). |
| `mark` | `#A8106F` | 2026 data on page (5.8:1). |
| `mark-light` | `#FF93D0` | 2026 data on ink (7.5:1). |

**Magenta always means 2026.** It is not used for buttons, links or decoration. A visitor learns this once and can find 2026 in every chart.

Why these: green and magenta sit opposite each other, so one thin 2026 line stands out in a dense field of history without needing glow or weight. The pair is also far from both Monument's palette and the usual blue-purple tech look. The outlook turns dark because it is the one part of the report with no data yet.

Separate other categories with labels, position, line weight and neutral tones. Final values are confirmed in the phase 2 review.

### Typography

Three roles, all open-licence. Proposed fonts, to be confirmed in a type test during phase 2. Each needs a written reason, and none may be picked because it is a common default:

| Role | Proposal | Use |
|---|---|---|
| Display | Anybody (variable width) | Headlines, chapter numbers, hero figures |
| Sans | Instrument Sans | Explanations, controls |
| Mono | To be chosen in the type test | Units, dates, sources, annotations |

Fluid sizes with `clamp()`. Tabular figures for every changing number. Minimum 16px body, 12px annotations.

### Avoid

Dashboard layouts, repeated card grids, large rounded containers, and any animation that delays reading.

### Design process

- **Direction:** a data-led annual publication for curious general readers, editorial and precise. Dials: energy 3, rhythm 3, motion 3, inside the limits in section 6.
- **Mobbin** for real-product references before designing each part: editorial data pages, source drawers, short question flows, share cards. Note what each reference solves. Never copy a screen.
- **Anti-slop rules** (`antislop` skills) apply while building, not only at the end. Each phase with UI ends with that skill's pass/fail report.
- Every major choice of colour, type, layout or motion gets a one-line reason in `docs/design.md`. If the reason cannot be written, the choice changes.

### Images and 3D objects

Realistic, high-quality objects are welcome where they add something. Tools: Blood for 3D, Higgsfield with Nano Banana for images.

- **First use:** the cover ring, built in Blood from the real NASA values with a physically based material. The shape stays true to the data. The finish makes it feel physical.
- **Possible second use:** one object per chapter opening, all in the same material, light and camera angle so they read as one set.
- **Never generated:** charts, maps, numbers, real people, real places, or anything that looks like a photo of a 2026 event. A report about evidence cannot contain invented evidence.
- Generated images are credited as illustrations on the sources page.
- 3D is code, not downloaded models. Still images ship as AVIF. Everything counts toward the weight limit in section 10.
- Show a test render for approval before producing a set. Ask before spending Higgsfield credits.

### Blood, and its safety net

[Blood](https://blood-lang.org/) compiles to WebAssembly, so the 3D scene can ship as one small file with no 3D library. It replaces both Blender and Three.js. It is also early pre-alpha, and its authors promise no backward compatibility before 1.0. So:

- Pin one exact version and record it in the README.
- Keep all Blood code in `scene/`. It draws the ring and nothing else. Text, charts and data never depend on it.
- Commit the compiled file, so the site builds and deploys without Blood installed.
- Start phase 2 with a small trial: the real ring, on desktop and on a phone, within the limits in section 10. If it fails, the same ring is drawn with a small hand-written WebGL scene and the design does not change. **Result: passed on desktop, see [the trial](docs/gate-phase-2.md). A real phone is still to be tested.**
- Browsers that cannot run the scene keep the still image.

---

## 5. Experience

### Copy limits

These replace every other copy rule.

- Headline: 8 words or fewer.
- Explanation: one sentence, 25 words or fewer.
- Chart annotation: 6 words or fewer.
- Everything longer goes in the evidence drawer.

### Flow

**01 Cover.** AFTER 2026, the supporting line, the ring, the edition label. Actions: *See what changed*, *Skip to 2027*. The navigation rail includes *Make my card*, so the most shareable feature is not hidden at the bottom.

**02 Five numbers.** One full-width number at a time. Each shows the value, unit, period, change from last year, status and source. Selecting it jumps to its chapter.

**03 Three chapters.** Each has one headline, one dominant visual, two supporting visuals and one comparison control where it helps. No topic selectors.

| Chapter | Question | Dominant visual | Supporting visuals |
|---|---|---|---|
| Heat | How unusual was 2026? | Monthly temperature since 1880, unrolled from the ring | 2026 month by month against earlier years. Renewable share of electricity. |
| Money | Did life get more expensive? | Growth and inflation, 2016 to 2027 | Advanced vs emerging economies. Global unemployment. |
| Connection | Who is still offline? | Share of people online, 2005 to 2026 | Gap by income group and region. AI adoption, if it passes section 7. |

**04 Timeline.** Six to eight events. Date, place, title, one sentence, source. Horizontal scroll-linked on desktop, vertical on mobile. No filters in v1, because eight items do not need them.

**05 2027 outlook.** "What comes next?" See section 8.

**06 Your 2026.** Three taps and one optional line:

1. My year was: Breakthrough, Change, Challenge, Steady, Mixed.
2. What shaped it most: Technology, Work and money, Politics and society, Climate, Personal life.
3. My optimism for 2027: 1 to 10.
4. Optional: My prediction for 2027, 80 characters.

**07 Year Card.** Appears at once and updates live. Choose a colour, include or hide the prediction, download PNG in 1080×1350 and 1080×1920, copy text, edit answers. Uses the cover's typography and ring.

**08 Closing.** "2026 is a story. 2027 is a question." Links to the sources page and back to the card.

### Evidence drawer

Every number is a button. It opens a drawer showing the value, definition, period, status, publisher, calculation, licence and a link to the exact source. It traps focus while open, closes with Escape, and returns to the same scroll position.

A separate `/sources` page lists every source and the full methodology. It works without JavaScript.

### Mobile

Design each chart at 375px first. Mobile charts get their own layouts with fewer ticks and direct labels. They are not scaled-down desktop charts. No hover-only information.

---

## 6. Motion

### Honesty rules

These are specific to data and come before style.

- **No overshoot on data.** Bars, lines and points never bounce or pass their true value.
- **Count from last year, not from zero.** Internet use moves from 74 to 76. The motion itself shows the change.
- **Morph only when the data is the same.** The ring becomes the line chart because both plot the same monthly values. Unrelated visuals use a wipe.
- **Solid becomes dashed exactly where the forecast starts.**
- Screen readers get the final value once, never the counting steps.

### Tokens

| Token | Duration | Ease | Use |
|---|---|---|---|
| `tap` | 160ms | `power2.out` | Buttons, selections |
| `ui` | 240ms | `power3.out` | Drawer, controls |
| `reveal` | 600ms | `power3.out` | Headlines, annotations |
| `draw` | 900ms | `power2.inOut` | Chart marks |
| `scene` | 1200ms | `power3.inOut` | Section wipes |
| `scrub` | scroll-linked | `none` | Pinned scenes |

Stagger 40ms per item, 400ms in total at most. Entrances play once and do not replay on scroll up.

### Order within a visual

Headline, axes, data, highlight, sentence. The full sequence takes 2 seconds or less. The source link is visible from the start.

### Limits

- Three pinned scenes on desktop: cover, ring to line, outlook. Each lasts 1.5 screens of scroll or less. None on mobile.
- Native scrolling. No smooth-scroll library and no scroll-jacking.
- One 3D scene in the whole site.

### No-animation path

- The server sends every section in its finished state. JavaScript sets starting positions only for elements still below the screen, and only when motion is allowed. If scripts fail, everything is already visible.
- `prefers-reduced-motion` and the on-page toggle do the same thing: no pinning, no scrubbing, no rotation, 150ms fades only. The toggle is remembered.

---

## 7. Data

### What was checked

Checked on 31 December 2026.

| Series | Latest values | Status of the 2026 figure | Access |
|---|---|---|---|
| World GDP growth, IMF WEO Oct 2026 | 2025: 3.5%, 2026: 3.1%, 2027: 3.4% | Projection | DataMapper API works |
| World inflation, IMF WEO Oct 2026 | 2025: 4.1%, 2026: 4.7%, 2027: 4.1% | Projection | DataMapper API works |
| Advanced and emerging splits, IMF | Available to 2027 for both series above | Projection | DataMapper API works |
| Monthly temperature anomaly, NASA GISTEMP v4 | Nov 2026: +1.74°C, highest month in the series. Baseline 1951 to 1980 | Provisional, Dec missing | CSV works |
| Temperature vs pre-industrial, WMO | Jan to Sep 2026: about 1.47°C. Baseline 1850 to 1900 | Provisional, part-year | Manual extract from the press release |
| People online, ITU | 2025: 74%, 2026: 76% | Estimate | Site blocks scripts. Download the 2005 to 2026 Excel by hand |
| Online by income group, ITU | 2026: 93% high-income, 32% low-income | Estimate | Manual extract |
| Renewable share of electricity, Ember via Our World in Data | 2023: 30.3%, 2024: 31.9%, 2025: 33.8% | No full-year 2026 figure | CSV works |

Confirmed during phase 1:

- **Unemployment:** ILO modelled estimates, November 2026 edition: 4.95% in 2025, 4.96% in 2026, 4.96% in 2027. This replaces the 4.9% ILO projected in January.
- **AI adoption:** 55% in 2023, 78% in 2024, 88% in 2025. McKinsey survey, reported in the Stanford AI Index 2026, which calls it "directional rather than comprehensive". There is no 2026 figure.
- **Temperature, January to November average:** 2026 is the highest in NASA's series at +1.31°C, ahead of 2024 at +1.28°C. This is our calculation and is provisional.

### Rules

1. **One original producer per line.** For 2025, IMF says world growth was 3.5% and the World Bank says 2.9%, because they weight countries differently. Never join or average them. A republished copy of the same producer's data is fine if both are credited.
2. **Never mix temperature baselines.** NASA, NOAA and WMO each use a different reference period. State it on every temperature figure.
3. **World Bank data ends at 2025 or earlier** for the indicators checked. Use it for history only.
4. **Take figures from the publisher**, not from news or aggregators. Our World in Data is acceptable for Ember data because it names the original source.
5. **2026 values carry a visible status.** Never write "2026 was" about a projection.
6. **Missing stays missing.** Never fill gaps or use zero.
7. If two publishers share the same underlying data, do not present them as independent confirmation.

### Status

| Status | Meaning | Mark |
|---|---|---|
| `observed` | Period complete, value published | Solid |
| `estimated` | Publisher's estimate | Solid, labelled |
| `provisional` | Part-year or subject to revision | Hollow point, labelled |
| `projected` | Current year, modelled before the year closed | Hollow point, labelled |
| `forecast` | Future year | Dashed |

### Record

Each observation: `series_id`, `geography`, `period`, `period_type` (month, year, year-to-date), `value`, `unit`, `status`, `baseline`, `source_id`.

Each source: `source_id`, `publisher`, `title`, `url`, `published_at`, `retrieved_at`, `edition`, `checksum`, `licence`, `licence_checked`, `access_method`.

Each displayed metric: `metric_id`, `observation_ids`, `calculation`, `sentence`, `approved_by`.

Chain: visual, metric, calculation, observations, raw snapshot, original source. The build fails if any link is missing.

### Licences

- IMF: reuse with attribution. Commercial reuse needs permission from copyright@imf.org.
- Ember: CC BY 4.0.
- IEA: the Global Energy Review 2026 report is CC BY 4.0. Its dataset is not. Use the report only.
- ILO: databases are CC BY 4.0.
- Stanford AI Index: the report is CC BY-ND 4.0. Cite its figures and redraw the chart. Do not use its data folder.
- ITU: press releases can be used with credit. Its spreadsheets and web report need permission from jur@itu.int, so v1 uses the press release only. The history line comes from the World Bank's copy of ITU data.
- WMO: short excerpts with credit.

v1 assumes a non-commercial portfolio project. If that changes, recheck this list.

### Timeline events

Claude proposes candidates with links to primary sources. **You approve each one.** Unapproved events do not build.

International IDEA's 2026 elections list is a good starting point, not final proof. Its date column can differ from its own description: Gambia is listed as 1 December but described as 5 December. Confirm dates and results with the election authority. Keep wording neutral and spread events across regions.

---

## 8. 2027 outlook

Published forecasts only.

| Outlook | Source | Type |
|---|---|---|
| World growth, with advanced and emerging split | IMF WEO October 2026 | Numeric |
| World inflation, with advanced and emerging split | IMF WEO October 2026 | Numeric |
| World unemployment | ILO modelled estimates, November 2026 | Numeric |
| Heat into 2027 from a very strong El Niño | WMO State of the Climate Update 2026 | Written, no number |

Each entry shows the last value, the 2027 value, publisher, release date, key assumption, main limitation and link. IMF's data cutoff for this release was 30 September 2026, and it says risks lean to the downside. Show both.

Show uncertainty ranges only when the publisher gives them. No internal model, no combined score, no AI-written forecasts.

---

## 9. Engineering

### Stack

| Layer | Choice |
|---|---|
| Site | Next.js App Router, React, TypeScript, statically generated |
| Styling | CSS Modules with custom properties |
| Motion | GSAP, ScrollTrigger, `@gsap/react` |
| 3D | Blood compiled to WebAssembly, one scene, loaded after first paint |
| Charts | D3 modules for maths, React for SVG |
| Data pipeline | TypeScript scripts, Zod schemas shared with the site |
| Data files | CSV or Excel snapshots in, JSON out, all in git |
| Tests | Vitest for calculations, Playwright for key flows |
| Hosting | Vercel |

One language and one install. The full dataset is a few thousand rows, so Rust, Polars, DuckDB, Parquet, Python and PostgreSQL add setup and upkeep without a benefit in v1. Reconsider when a dataset no longer fits comfortably in memory or public responses are added.

### Structure

```
app/            pages, including /sources
components/     cover, numbers, chapters, charts, outlook, card, evidence
motion/         tokens, GSAP setup, reduced-motion hook
scene/          Blood source and the compiled ring
pipeline/       fetch, normalize, validate, publish
data/raw/       untouched snapshots with checksums
data/published/ the JSON the site reads
content/        timeline events and copy, with approvals
docs/           methodology
```

### Pipeline

- `npm run data:fetch` downloads new snapshots. It is run by hand.
- `npm run data:build` rebuilds the published JSON from saved snapshots, offline, with the same result every time.
- `npm run data:check` validates units, ranges, duplicates, missing values, baselines, licences, approvals and the evidence chain.

The site never calls third-party data services. A failed refresh leaves the last valid package in place. Unusual values are flagged for review, never silently corrected.

### Privacy

v1 stores nothing on a server. Answers stay in the visitor's browser, with a *Clear my answers* button and one plain line saying so. The card is generated on the device.

This removes the need for consent records, retention rules and moderation. Community insights later will need all three, plus a database and a minimum sample size.

---

## 10. Quality targets

| Area | Target |
|---|---|
| Largest Contentful Paint, mobile | 2.5s or less |
| Interaction to Next Paint | 200ms or less |
| Layout shift | 0.1 or less |
| Initial JavaScript, compressed, without the 3D scene | 180KB or less |
| 3D scene, compressed, loaded after first paint | 150KB or less |
| First screen, everything included | 500KB or less |
| Whole page after a full scroll, 3D and images included | 1.5MB or less |
| Published data file, compressed | 30KB or less |
| Pixel ratio cap for 3D | 2 desktop, 1.5 mobile |
| 3D when off screen | Paused |
| Accessibility | WCAG 2.2 AA |

- The first screen paints as text plus a still image of the ring, made from the same data. The 3D scene replaces it when ready. If the scene cannot run, the still image stays.
- The site must feel light in use: quick to load, easy to scan, nothing to wait for. If a feature breaks a weight limit, the feature gets simpler.
- Every chart has a title, unit, period, source, one-sentence summary and data table.
- Full keyboard use with visible focus.
- Test on one real phone, not only an emulator.

---

## 11. Build phases

Each phase is its own session and ends with your review. Data comes before motion. One finished chapter comes before three partial ones.

1. **Data.** Pipeline, snapshots, schema, checks, first published package. *Review: [docs/numbers.md](docs/numbers.md), every number with its source.* Built, waiting for review.
2. **Visual system.** Blood trial with the real ring, Mobbin references, type test, colour, motion tokens, static cover. *Review: the look, before anything moves.*
3. **Heat, end to end.** Ring, 3D scene, unroll, both supporting charts, evidence drawer, mobile, reduced motion. *Review: this sets the quality bar for the rest.*
4. **Money, Connection, five numbers.** Reuse the components from phase 3.
5. **Outlook and timeline.** *Review: you approve every event.*
6. **Your 2026, Year Card, closing, `/sources`.**
7. **Polish and launch checks.** Performance, accessibility, links, numbers, README.

---

## 12. Ready to ship when

- [ ] `data:check` passes and every visible number opens its evidence.
- [ ] A second pass compares every published number with the publisher's page.
- [ ] Every licence is confirmed, or the item is removed.
- [ ] You have approved every event and every sentence.
- [ ] The report makes sense with motion off, 3D off and JavaScript off. The card needs JavaScript.
- [ ] Section 10 targets are measured and reported, including any misses.
- [ ] The card downloads correctly on iOS Safari, Android Chrome and desktop.
- [ ] The README covers setup, data refresh, deployment and known limitations.

Never report a source as fetched or a test as passed unless it happened.
