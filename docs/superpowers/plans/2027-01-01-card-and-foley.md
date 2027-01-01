# Card fix and foley: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans, in the main session. Steps use checkboxes.

**Goal:** The card always shows on phones, and every sound has a visible cause.

**Architecture:** `loadKit` stops depending on fonts that may not exist. `motion/sound.ts` stays the one audio manager: it owns the context, limiter and on/off state. A new `motion/foley.ts` loads and plays recordings through that limiter, and `motion/press.ts` listens for controls.

**Tech stack:** Next.js 16, React 19, Web Audio, Vitest. No new dependency. macOS `afconvert` encodes the clips.

**Spec:** `docs/superpowers/specs/2027-01-01-card-and-foley-design.md`

## Global constraints
- No change to layout, colour or motion, on desktop or phone.
- Sound is off until asked for. Nothing is downloaded before that.
- Foley plays only while `html[data-stage="on"]`, so there is always a visible mute button.
- All clips together: at most 150 KB. CC0 only, credited in `assets/foley/README.md`.
- Read the matching guide in `node_modules/next/dist/docs/` before touching Next code (AGENTS.md).
- Commits stay local on branch `card-and-foley`. No push and no deploy without the owner's yes.

## Review focus
1. A font or picture that never answers: the card still shows within 4s. (Task 1)
2. Scrolling back and forth over one chart change: one cascade, not a burst. (Tasks 3, 4)
3. Sound turned off while clips still download: nothing plays when they arrive. (Task 3)
4. A clip that fails to load: that sound is silent, the rest work, no uncaught error. (Task 3)
5. Drawer closed mid-stroke: the pencil stops. (Task 5)

### Task 1: The card always shows
**Files:** modify `components/card/draw.ts` (`loadKit`); test `tests/card.test.ts`.
**Produces:** `loadKit(displayOn: Element, sansOn: Element, stormUrl: string): Promise<Kit>`, unchanged, now never rejects.

- [ ] Branch `card-and-foley`. Failing tests, with `document.fonts`, `Image` and `getComputedStyle` stubbed and the module freshly imported each time:
  - "a phone without Arial still gets its card": `fonts.load` rejects when the list contains `Fallback`; expect the kit to resolve and no call to contain `Fallback`.
  - "a font that fails or never answers does not keep the card away": one load rejects, one never settles; with fake timers, expect the kit after 4000ms.
- [ ] Run `npx vitest run tests/card.test.ts`. Expect both to fail.
- [ ] Load only the first family of each list, wrap the waits in `Promise.allSettled`, and race them and `fonts.ready` against 4000ms. `Kit.display` and `Kit.sans` keep the full lists for drawing.
- [ ] Tests pass. Build, then run the Arial-less probe against `localhost:3027` at 360, 390 and 430px: `data-ready` is `true` and opacity is `1`.
- [ ] In the same probe: change word, storm, all three colours and both shapes, and compare canvas pixels before and after each. Save returns PNGs of 1080x1350 and 1080x1920 that are not blank. Commit.

### Task 2: The storm keeps to the tornado
**Files:** modify `motion/stage.ts:224`, `motion/sound.ts` (`turn`), `content/copy.ts:158`; test `tests/sound.test.ts`.
**Produces:** `stormForce(storm: number, wound: number): number` in `motion/sound.ts`, clamped 0 to 1.

- [ ] Failing test: `stormForce(0, 1)` and `stormForce(-0.1, 1)` are 0, `stormForce(0.8, 1)` is 0.8. With `poseAt` from `scene/journey.ts`, the force is 0 at the middle of every `MOVES` entry except the first and the last, in wide and narrow layouts.
- [ ] Use it in `stage.ts` with `pose.storm` in place of `live`. The picture keeps using `live`.
- [ ] Remove the "one gust passes" greeting in `turn`; the button answers with a click from Task 5. Label becomes `"Sound"`.
- [ ] Tests pass. Commit.

### Task 3: Recordings and the engine that plays them
**Files:** create `assets/foley/build.sh`, `assets/foley/README.md`, `public/foley/*.m4a`, `motion/foley.ts`; modify `motion/sound.ts`; test `tests/foley.test.ts`.
**Produces:**
- `type Foley = "clink" | "cascade" | "click" | "tick" | "pencil"`
- `createGate(): (name: Foley, now: number) => boolean` (pure)
- `createFoley(ctx: AudioContext, to: AudioNode): { load(): Promise<void>; play(name: Foley, x?: number): void; hush(name: Foley): void; stop(): void }`
- `sound.play(name: Foley, x?: number): void`, `sound.hush(name: Foley): void`

| Name | Source, clips | Level | Least gap | Voices |
|---|---|---|---|---|
| clink | 0193, 5 single hits | 0.34 | 70ms | 4 |
| cascade | 0194, 3 pieces of about 0.9s | 0.16 | 900ms | 1 |
| click | 0321, 4 | 0.26 | 50ms | 2 |
| tick | 2191, 1 | 0.07 | 60ms | 1 |
| pencil | 0221, 3 strokes of 0.56s | 0.2 | 120ms | 3 |

- [ ] After the owner's yes, download the five WAVs (9.4 MB) to the scratchpad. Find the hits by level, cut, fade the ends, encode as mono AAC. Write file, source and licence of each to the README.
- [ ] Failing tests for `createGate`: 20 cascades within 500ms give 1; clinks 80ms apart all pass; one name does not hold up another.
- [ ] Failing tests with a stub context: a clip that gives 404 leaves the others playing; `play` after sound went off does nothing, also when loading ends later; no clip plays twice in a row; rate stays within 0.94 to 1.06 and gain within 15%; `onended` disconnects every node.
- [ ] Implement. Trim leading silence after decoding, so AAC padding does not delay a hit. Connect to the storm's existing limiter, so mute and hidden tabs already fade foley.
- [ ] Tests pass, clips total at most 150 KB. Commit.

### Task 4: Coins
**Files:** modify `scene/journey.ts`, `motion/stage.ts`; test `tests/journey.test.ts`.
**Produces:** `moveEntered(was: number, now: number): number`, the index in `MOVES` that was entered, from either side, or -1.

- [ ] Failing test: entering each move forwards and backwards gives its index; staying inside or outside gives -1.
- [ ] In `play`, call `sound.play("cascade")` when it is not -1 and `cut` is false.
- [ ] In the click handler that starts `waveAt`, call `sound.play("clink", x)` when `cast.standing(now)` is something other than `reason` and the storm is below 0.3. Those are the pieces that visibly bounce.
- [ ] Tests pass. Commit.

### Task 5: Controls and the pencil
**Files:** create `motion/press.ts`; modify `motion/stage.ts` (start and stop it), `components/sources/Panel.tsx`; test `tests/press.test.ts`.
**Produces:** `listenForPresses(signal: AbortSignal): void`, `soundOf(target: Element | null): "click" | null`.

- [ ] Failing test for `soundOf`: button, link, summary and radio give `click`; text field, `[data-turn]`, `[data-move]` and bare page give null.
- [ ] One `click` listener on the document, ignoring the synthetic second click a label sends to its input. `input` on other sliders plays `tick`. `pointerover` plays `tick` only when entering a new control with `(hover: hover) and (pointer: fine)`.
- [ ] In `Panel.tsx`, `onAnimationStart` on a `mark` plays `pencil`, so each scratch starts with its stroke. `onClose` calls `sound.hush("pencil")`.
- [ ] Tests pass. Commit.

### Task 6: See and hear it work
**Files:** modify `docs/design.md` (Sound section).

- [ ] `npm run typecheck`, `npx vitest run` and `npm run build`, all clean. Typecheck runs after the build has written `next-env.d.ts`.
- [ ] In Chrome at 360, 390, 430 and 1440px: count played sounds during slow scroll, fast scroll there and back, 20 quick taps and the drawer opened and closed. No storm between chapters, no count above its limits, no console errors.
- [ ] Turn sound on, reload, click once: it comes back. Turn it off, reload: it stays off. Hide the tab: silence.
- [ ] Record the output during 20 quick taps plus a cascade: peak below 1.0.
- [ ] Desktop screenshots of each chapter against the live site: no difference beyond the moving storm.
- [ ] One final review by a fresh helper, model and effort from the token policy. Commit.
- [ ] Left for the owner: how it sounds, and one run on a real iPhone and the Android phone from the screenshot.
