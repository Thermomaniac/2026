# Tornado pivot: build spec

One contract for every agent. Read this, then only the files you own. If the contract is wrong, change nothing outside your files and say so in your report.

## Idea

2026 felt like a tornado. The tornado is the mascot, not weather. Every piece of debris in the wind is one day oil traded in 2026. As the reader scrolls, the wind drops those pieces into charts, picks them up again, and at the end the storm re-forms.

Kept: the scroll-driven story, the pink and green palette, the short words with evidence behind each number.
Gone: the ring, every temperature, the WMO and NASA sources, renewables, and the Connection chapter (its AI figure moves to Work).

Palette: page `#E1EAE4`, ink `#0F2A25`, muted `#4C655E`, mark `#A8106F`, mark-light `#FF93D0`. Objects: INK `#12463B`, MARK `#A00A66`, LIGHT `#E23C98`, CHALK `#F1F5F1`. No new hues. Magenta marks the thing that hit.

## Story

Times are in screens from the start of the chapter.

| Chapter | Screens | What the 3D does |
|---|---|---|
| `cover` | 2 | Live tornado, about 250 coins orbiting. From 1.0 the camera moves in and the wind starts to let go. |
| `shock` | 5 | 0 to 0.9 pieces fly out and flatten into tiles. 0.9 to 2.6 calendar heat map: weeks across, Monday to Friday down, one tile per trading day, tile height and colour from the size of the move, magenta above 5%. 2.6 to 3.1 tiles become coins. 3.1 to 4.5 seven coin columns sink below a zero line, 1 coin = 1 point: Kuwait, Iraq, Qatar, Bahrain, Iran, UAE, Saudi Arabia. |
| `money` | 4 | As today: price columns, then growth columns, 1 coin = 0.1 points. |
| `work` | 4.2 | 0 to 0.6 coins fuse into a thick bevelled pie of stated reasons for US job cuts. 0.6 to 1.9 whole pie. 1.9 to 2.4 the AI slice pulls out, turns magenta and rises. 2.4 to 3.6 it stands next to its smaller 2025 self, volumes in true proportion. |
| `outlook` | 3 | As today's three pairs, 2026 solid and 2027 with gaps. Dark page. |
| `closing` | 2.2 | The tornado re-forms with the coins in it, calmer. |

A small wind (dust, a few coins) should carry every change between charts, so the tornado never fully leaves.

## Data contract (`lib/stage-data.ts`, owned by Data)

```ts
export type StageData = {
  /** One per 2026 trading day, oldest first. move is the change from the previous close, in tenths of a percent. */
  days: { date: string; week: number; weekday: number; price: number; move: number }[];
  /** 2026 growth, percent, in the story order. */
  gulf: { id: string; name: string; value: number }[];
  /** Stated reasons, January to November 2026, largest first, the tail folded into "Other". */
  reasons: { id: string; name: string; value: number }[];
  /** AI-cited cuts, same months: [2025, 2026]. */
  aiCuts: [number, number];
  inflation: number[];
  growth: number[];
  pairs: [number, number][];
};
export function stageData(report: Report): StageData;
```

Metric ids. New sentences ship with `approved_by: null`. The owner approves them, nobody else.

- shock: `oil-swing-days-2026`, `oil-peak-2026`, `oil-low-2026`, `oil-average-2026`, `kuwait-2026`, `iran-2026`
- money: unchanged
- work: `ai-cuts-2026`, `ai-cuts-change-2026`, `cuts-2026`, `cuts-change-2026`, `tech-cuts-2026`, `tech-layoffs-2026`, `ai-adoption-2025`
- outlook: unchanged

Honesty: announced US job cuts FELL 41% in total. AI-cited and tech cuts ROSE. Never imply that all layoffs surged. Stated reasons are what employers said, not proven causes.

## Scene contract (owned by Scene)

`SCREENS` and the chapter names above are exported from `scene/journey.ts`. `<Stage data={StageData} behind={ReactNode} />`.

Layers, back to front: page colour, `behind` (a fixed layer for giant type), the canvas (transparent except for objects, their shadows and the dark wipe), the page's words. So the tornado really stands in front of the title.

Anchors for `data-at` labels:
`day:<i>`, `month:<0..11>`, `gulf:<i>`, `gulf:<i>:foot`, `gulf:zero`, `prices:<i>[:base|:foot]`, `growth:<i>[:base|:foot]`, `reason:<i>`, `ai:0`, `ai:1`, `pair:<i>`, `place:<i>`, `tornado:top`, `tornado:foot`.

Hover: the scene raises one event, so words can answer it: `CustomEvent("piece", { detail: { kind: "day" | "gulf" | "reason" | "coin", index: number, x: number, y: number } | null })` on `document`. The hovered piece lifts and catches light. Touch works by tap.

CSS variables written to `<html>`: `--c` (cover leaving, 0 to 1), `--t` (screens from the top), `--wind` (0 to 1), `--px` and `--py` (pointer, -1 to 1). Existing beat variables stay.

## Budgets and rules

- First visit under 500KB compressed, JavaScript under 180KB, 3D code and assets under 150KB.
- 60fps on this Mac, and a lighter path for phones (fewer steps, smaller buffer, less dust). Drop quality by itself when frames run long.
- The loop runs only while something visible moves: it stops when the tab is hidden, when the chart on screen is still, and when motion is off. The Motion button in the rail is the pause control.
- Plain page (`data-stage="off"`) must stay complete: no motion, no WebGL2, context lost, short screens.
- No new npm packages. No Three.js. Blood (`~/.blood/toolchains/v0.0.28/blood`, see `scene/blood/build.sh`) does the vortex maths, with a TypeScript fallback that a test compares.
- No em dashes in any text. Plain comments that say why, only where needed.
- Read `node_modules/next/dist/docs/` before touching Next.js APIs.
- Not a git repository: look before you delete. Remove only files this spec retires, and only once nothing imports them.

## File ownership

| Agent | Owns |
|---|---|
| Data | `pipeline/**`, `data/**`, `lib/**`, `tests/{report,parse,evidence}.test.ts`, `docs/{numbers,methodology}.md`, `app/sources/**` |
| Asset | `assets/tornado/**` |
| Scene | `scene/**`, `motion/**`, `components/stage/Stage.tsx`, `app/lab/**`, `public/**`, `scripts/**`, `tests/{journey,ring,blood,vortex}.test.ts` |
| Page | `app/{page,layout}.tsx`, `app/globals.css`, `components/**` except `Stage.tsx`, `README.md`, `docs/design.md` |

Servers: `site` (dev, port 3026) is already running and shared. Do not stop it or start another on that port. Open your own browser tab and pass its tabId.
