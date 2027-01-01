/**
 * The whole page as one shot. Scroll position is time, measured in screens, and this file says
 * where the camera, the storm and every piece are at any moment. No DOM and no GPU, so it can be tested.
 */
import type { ScreenId } from "../content/types.ts";
import { landing, PIE, sinking } from "./pie.ts";
import { centre, HEIGHT, ORBIT } from "./vortex.ts";

export { PIE };

export const SCREENS = { cover: 2, energy: 2.6, world: 4, economy: 5.6, tech: 2.2, jobs: 4.2, disasters: 2.2, outlook: 4, closing: 2.5 } as const;
export type Scene = keyof typeof SCREENS;
export const SCENES = Object.keys(SCREENS) as Scene[];

export const START = Object.fromEntries(
  SCENES.map((name, i) => [name, SCENES.slice(0, i).reduce((sum, s) => sum + SCREENS[s], 0)]),
) as Record<Scene, number>;
/** When the closing screen tears open over the card studio, in screens from its start. The studio is all there at the end of the scene. */
export const RIP = { from: 1.4, to: SCREENS.closing };
export const END = SCENES.reduce((sum, s) => sum + SCREENS[s], 0);

/** When each chart stands still, in screens from the start of its scene. Words and labels are timed from these. */
export const SETTLED: Record<ScreenId, { scene: Scene; from: number; to: number }> = {
  oil: { scene: "energy", from: 0.95, to: 2.2 },
  gulf: { scene: "world", from: 0.7, to: 1.8 },
  politics: { scene: "world", from: 2.65, to: 3.75 },
  prices: { scene: "economy", from: 0.75, to: 1.75 },
  growth: { scene: "economy", from: 2.35, to: 3.35 },
  markets: { scene: "economy", from: 4.05, to: 5.2 },
  tech: { scene: "tech", from: 0.7, to: 1.85 },
  jobs: { scene: "jobs", from: 0.75, to: 1.85 },
  "ai-jobs": { scene: "jobs", from: 2.95, to: 3.65 },
  disasters: { scene: "disasters", from: 0.7, to: 1.85 },
  forecast: { scene: "outlook", from: 0.95, to: 2 },
  "forecast-more": { scene: "outlook", from: 2.75, to: 3.7 },
};
const opens = (id: ScreenId) => START[SETTLED[id].scene] + SETTLED[id].from;
const closes = (id: ScreenId) => START[SETTLED[id].scene] + SETTLED[id].to;

export type Columns = { years: number[]; values: number[] };
/** What the pieces need from the page's data. `StageData` has all of it. */
export type Values = {
  days: { date: string; week: number; weekday: number; price: number }[];
  gulf: { value: number }[];
  politics: { dem: number; rep: number; open: number };
  prices: Columns; growth: Columns; markets: Columns; tech: Columns;
  reasons: { id: string; value: number }[];
  aiCuts: [before: number, now: number];
  disasters: { total: number; insured: number }[];
  pairs: [now: number, next: number][];
  more: [now: number, next: number][];
};
export const COLUMN_CHARTS = ["prices", "growth", "markets", "tech"] as const;
export type ColumnChart = (typeof COLUMN_CHARTS)[number];
/** The values that have a rule line behind the chart. */
export const TICKS: Record<ColumnChart | "oil", number[]> = {
  oil: [50, 100, 150], prices: [2, 4, 6, 8], growth: [-2, 2, 4, 6], markets: [-20, 20], tech: [100, 200, 300, 400, 500],
};
/** Worth of one coin: tenths of a point, points, billions of dollars. */
export const PER_COIN: Record<ColumnChart, number> = { prices: 0.1, growth: 0.1, markets: 1, tech: 10 };

const TAU = Math.PI * 2;
const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const smooth = (v: number) => v * v * (3 - 2 * v);
const step = (from: number, to: number, v: number) => smooth(clamp((v - from) / (to - from)));
const mix = (a: number, b: number, k: number) => a + (b - a) * k;
const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);

/* ---------- Camera and storm ---------- */

export type Pose = {
  yaw: number; elevation: number; distance: number;
  /** World units across the shorter guide: screen height on wide screens, width on tall ones. */
  span: number;
  /** The point the camera looks at. */
  x: number; y: number;
  /** Where that point sits on screen, -1 to 1 from the centre. */
  ox: number; oy: number;
  /** How much of the storm there is, how far down the funnel reaches, and how calm it is. */
  storm: number; reach: number; calm: number;
  /** 0 is the pale page, 1 is dark, 2 is pale again. */
  wipe: number;
  /** The height of the floor that shadows fall on. */
  floor: number;
  /** Half the width of the world the shadows cover. Smaller is sharper. */
  lit: number;
};

type Key = { at: number } & Partial<Pose>;

const REST: Pose = {
  yaw: 0.15, elevation: 0.09, distance: 8.5, span: 3.8, x: 0, y: 1.66, ox: 0, oy: 0,
  storm: 1, reach: 1, calm: 0, wipe: 0, floor: 0, lit: 2.6,
};

/** The length a span is measured against. Phones also give up height to the words above and below, and squarer screens have less room beside the words. */
export const unitOf = (width: number, height: number) => (width >= height ? Math.min(height, width / 1.6) : Math.min(width * 0.93, height * 0.455));

export type Track = { times: number[]; poses: Pose[] };

/** Each key only names what changes. Everything else carries over from the key before. */
export function camera(wide: boolean): Track {
  const at = (scene: Scene, s: number) => START[scene] + s;
  const w = <T,>(a: T, b: T) => (wide ? a : b);
  /** A chart from the moment it stands to the moment it leaves, with a slow drift between. On wide screens the words keep the left 37%. */
  const shot = (id: ScreenId, pose: Partial<Pose>, drift: Partial<Pose>): Key[] => [{ at: opens(id), ...pose }, { at: closes(id), ...drift }];
  /** Column charts share one frame, so a change of chart is a change of coins, not of place. */
  const columns = { elevation: w(0.12, 0.1), distance: 10, span: w(4.85, 4.95), ox: w(0.4, 0.09), lit: 3.1 };
  const keys: Key[] = [
    { at: 0, span: w(3.75, 2.55), y: 1.7, ox: w(0.3, 0), oy: w(-0.02, 0.06) },
    { at: at("cover", 0.95), yaw: 0.5, span: w(3.6, 2.45), oy: w(-0.02, 0) },
    // Into the storm, then over it, as the wind lets go.
    { at: at("cover", 1.75), yaw: 0.9, elevation: 0.34, span: w(2.9, 2.2), y: 1.35, ox: w(0.16, 0), oy: 0, storm: 0.8 },
    { at: at("energy", 0.35), yaw: 0.2, elevation: w(0.7, 0.6), span: w(6.2, 4.6), y: 0.5, storm: 0, lit: 3.4 },
    // The year as a calendar of towers.
    ...shot("oil", { yaw: w(-0.26, -0.14), elevation: w(0.42, 0.34), distance: 10, span: w(7.4, 5.6), y: w(1.35, 1.9), ox: w(0.4, 0.1), oy: w(-0.05, -0.07), floor: -0.05, lit: 3.6 }, { yaw: w(-0.16, -0.06), elevation: w(0.36, 0.28) }),
    // The Gulf, from just above the zero line.
    ...shot("gulf", { yaw: w(0.2, 0.12), elevation: 0.1, distance: 9, span: w(3.95, 3.25), y: -1, ox: w(0.38, 0), oy: w(0.08, -0.03), floor: w(-2.6, -2.75), lit: 2.6 }, { yaw: w(0.06, 0.03) }),
    // The House, from the public gallery.
    ...shot("politics", { yaw: 0.16, elevation: w(0.86, 1), span: w(4.9, 4.5), y: 0.25, ox: w(0.36, 0), oy: w(0.05, 0), floor: -0.02, lit: 2.6 }, { yaw: -0.06 }),
    // Economy and technology: one row of stacks, four times over.
    ...shot("prices", { ...columns, yaw: 0.16, y: w(1.35, 1.9), oy: w(0.05, 0), floor: -0.05 }, { yaw: 0.03 }),
    ...shot("growth", { ...columns, yaw: -0.14, y: w(0.57, 0.8), oy: w(0.07, 0), floor: w(-1.05, -1.6) }, { yaw: -0.03 }),
    ...shot("markets", { ...columns, yaw: 0.14, y: w(0.22, 0.4), oy: w(0.05, 0), floor: w(-1.4, -2) }, { yaw: 0.03 }),
    ...shot("tech", { ...columns, yaw: -0.14, y: w(1.35, 1.9), oy: w(0.05, 0), floor: -0.05 }, { yaw: -0.03 }),
    // Jobs: the coins melt into one great coin, cut by reason.
    ...shot("jobs", { yaw: 0.4, elevation: 0.8, distance: 8.5, span: w(3.9, 3.35), y: 0.1, ox: w(0.38, 0), oy: w(0.04, -0.02), floor: 0, lit: 2.3 }, { yaw: 0.14, elevation: 0.7 }),
    { at: at("jobs", 2.35), yaw: 0, elevation: 0.62, span: w(3.8, 3.4) },
    ...shot("ai-jobs", { yaw: -0.2, elevation: 0.44, span: w(3.75, 3.55), y: 0.22, ox: w(0.38, 0), oy: w(0.06, 0), lit: 2.2 }, { yaw: -0.08, elevation: 0.41 }),
    ...shot("disasters", { yaw: 0.28, elevation: 0.18, distance: 10, span: w(4.6, 4.7), y: w(1.13, 1.65), ox: w(0.36, 0), oy: w(0.08, 0.01), floor: -0.05, lit: 2.9 }, { yaw: 0.14 }),
    // 2027: the page turns dark once the last words of 2026 have left it.
    { at: DARK.rise[0], wipe: 0 },
    { at: DARK.rise[1], wipe: 1, yaw: 0.2, elevation: 0.26, span: w(4.4, 4.2) },
    ...shot("forecast", { yaw: -0.14, elevation: 0.15, span: w(4.35, 3.95), y: w(1, 1.3), ox: w(0.38, 0), oy: w(0.02, 0), floor: -0.05, lit: 2.9 }, { yaw: 0.04 }),
    ...shot("forecast-more", { yaw: 0.14 }, { yaw: -0.04 }),
    { at: DARK.drain[0], wipe: 1, storm: 0, reach: 0, calm: 1 },
    // Closing: the storm comes back, calmer.
    { at: DARK.drain[1], wipe: 2, yaw: 0.45, elevation: 0.2, distance: 8.5, storm: 0.7, reach: 0.4, floor: 0, y: 1.5, span: w(3.9, 2.8), ox: w(0.3, 0), oy: w(-0.02, -0.14), lit: 2.6 },
    { at: at("closing", 0.85), storm: 1, reach: 1, yaw: 0.7, elevation: 0.09, y: 1.7, span: w(4.3, 2.55), ox: w(0.42, 0), oy: w(-0.09, -0.16) },
    { at: at("closing", 1.25), yaw: 0.85 },
    // From here the page tears in two. The storm keeps turning on both halves.
    { at: at("closing", RIP.to), yaw: 1.2 },
  ];
  let pose = REST;
  const poses = keys.map(({ at: _, ...change }) => (pose = { ...pose, ...change }));
  return { times: keys.map((k) => k.at), poses };
}

const PINK = { rise: [START.jobs - 0.05, START.jobs + 0.5], drain: [START.jobs + 3.85, START.disasters + 0.35] } as const;
/** How much pink there is behind the scene, 0 to 1. A wave with a curved top rises from the foot of the page, and drains the same way. */
export const pinkAt = (t: number) => step(...PINK.rise, t) - step(...PINK.drain, t);
const DARK = { rise: [START.disasters + 2, START.outlook + 0.4], drain: [START.outlook + 3.9, START.closing + 0.25] } as const;
/** How much of the page is dark, 0 to 1. */
export const darkAt = (pose: Pose) => clamp(pose.wipe) - clamp(pose.wipe - 1);

export type Surface = "pale" | "pink" | "dark";
type Turn = [from: number, to: number];
/**
 * When each new colour passes behind the bar at the top of the page, in screens from the top of its section.
 * The wave is 34vw tall at its curve and 160vw wide, and moves by 104lvh + 34vw. The dark edge leans by 0.28 of a screen.
 */
export function turns(width: number, height: number, bar = 66): Record<"jobs" | "disasters" | "outlook" | "closing", Turn> {
  /** Undoes `smooth`. */
  const back = (v: number) => 0.5 - Math.sin(Math.asin(1 - 2 * v) / 3);
  const when = ([from, to]: readonly [number, number], v: number) => from + (to - from) * back(clamp(v));
  const curve = 0.34 * width, travel = 1.04 * height + curve;
  // The crest meets the lower edge of the bar first. The sides of the wave reach the top of the page last.
  const crest = (1.04 * height - bar) / travel, sides = (1.04 * height + curve * (1 - Math.sqrt(1 - (50 / 80) ** 2))) / travel;
  const lean = (1 - bar / height) / 1.28;
  const from = (scene: Scene, ...times: Turn): Turn => [times[0] - START[scene], times[1] - START[scene]];
  return {
    jobs: from("jobs", when(PINK.rise, crest), when(PINK.rise, sides)),
    disasters: from("disasters", when(PINK.drain, 1 - sides), when(PINK.drain, 1 - crest)),
    outlook: from("outlook", when(DARK.rise, lean), DARK.rise[1]),
    closing: from("closing", when(DARK.drain, lean), DARK.drain[1]),
  };
}
/** What is behind most of that bar. */
export function surfaceAt(t: number, width: number, height: number): Surface {
  const at = turns(width, height), past = (scene: keyof typeof at) => t >= START[scene] + (at[scene][0] + at[scene][1]) / 2;
  return past("closing") ? "pale" : past("outlook") ? "dark" : past("disasters") ? "pale" : past("jobs") ? "pink" : "pale";
}

/**
 * Whether every piece has all but reached its place, for labels that should wait for that. The storms count as landed.
 * It turns on later than it turns off, so resting the scroll on the border never makes a label blink.
 */
export function landedAt(t: number, was: boolean): boolean {
  const early = was ? 0.1 : 0.04, late = was ? 0.12 : 0.05;
  return t < MOVES[0]!.start + late || t > MOVES.at(-1)!.end - early
    || Object.values(SETTLED).some(({ scene, from, to }) => t > START[scene] + from - early && t < START[scene] + to + late);
}

/** The pose between two keys. Every move eases in and out, so the camera never jerks. */
export function poseAt(track: Track, t: number): Pose {
  const { times, poses } = track;
  let i = 0;
  while (i < times.length - 2 && t >= times[i + 1]!) i++;
  const k = smooth(clamp((t - times[i]!) / (times[i + 1]! - times[i]!)));
  const a = poses[i]!, b = poses[i + 1]!, out = { ...a };
  for (const name of Object.keys(out) as (keyof Pose)[]) out[name] = mix(a[name], b[name], k);
  return out;
}

/** Screen position of a point, -1 to 1 with y up, before the screen's own proportions. Same maths as the shader. */
export function look(p: Pose, x: number, y: number, z: number): { x: number; y: number; w: number } {
  const ca = Math.cos(p.yaw), sa = Math.sin(p.yaw), ce = Math.cos(p.elevation), se = Math.sin(p.elevation);
  const dx = x - p.x, dy = y - p.y;
  const rx = dx * ca + z * sa, rz = z * ca - dx * sa;
  const w = 1 - (dy * se + rz * ce) / p.distance;
  return { x: rx / w, y: (dy * ce - rz * se) / w, w };
}

/* ---------- Pieces ---------- */

/**
 * x y z, half width, half depth, thickness, corner radius, coin (1) or tile (0),
 * tilt, tilt direction, spin, chance, r g b, glow.
 * A corner radius equal to the half width makes a circle, so one outline covers coins, tiles and slabs.
 */
export const PIECE = 16;
const RX = 3, RZ = 4, H = 5, CORNER = 6, TILT = 8, DIR = 9, SPIN = 10;
export const GLOW = 15;

type Rgb = [number, number, number];
const rgb = (hex: string) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2) as Rgb;
export const INK = rgb("#12463B"), MARK = rgb("#A00A66"), LIGHT = rgb("#E23C98"), CHALK = rgb("#F1F5F1");
const PALE = rgb("#D3E3DA"), BLUSH = rgb("#F3B4D6"), DEEP = rgb("#0B3229"), MIST = rgb("#A5CBBB");

/** In the growth, inflation and unemployment pairs one coin is a tenth of a point. Forecast stacks show every third coin, so they read as dashed. */
export const PER_POINT = 10;
export const DASH = 3;
/** One coin in the second set of pairs: dollars a barrel, trillions of dollars. */
export const PER_MORE = [2.5, 0.1];
/** One block of disaster losses, in billions of dollars, and how many lie in a layer. */
export const PER_BLOCK = 5;
const LAYER = 4;
/** Seats needed to control the House. The aisle runs here. */
export const MAJORITY = 218;
/** Days at this price or above are marked. */
export const DEAR = 100;
const tenths = (v: number) => Math.round(Math.abs(v) * PER_POINT);

/** Pale to deep green as oil gets dearer, magenta from $100. Mixed in logs, so the steps look even. */
export function heat(price: number): Rgb {
  if (price >= DEAR) return MARK;
  const k = clamp((price - 58) / (DEAR - 58)) ** 0.9;
  return PALE.map((v, i) => Math.exp(mix(Math.log(v), Math.log(INK[i]!), k))) as Rgb;
}

/** A fixed shuffle, so the page looks the same on every visit. */
const chance = (i: number) => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };

export type Kind = "day" | "gulf" | "seat" | "coin" | "reason" | "block";
export type Chart = ColumnChart | "pairs" | "more";
/** What a piece stands for. Coins also say which chart they are in. A seat's index is its party: 0 Democrats, 1 Republicans. */
export type Meaning = { kind: Kind; chart?: Chart; index: number };
type Layout = { kind: Kind; chart?: Chart; data: Float32Array; delay: Float32Array; group: Int16Array };

/** One slice of the pie: its angles, place, scale, how far it has risen (0 to 1), how solid it is (0 to 1, its shadow too), and its colour. */
export type Slice = { from: number; to: number; x: number; y: number; z: number; size: number; rise: number; solid: number; tone: Rgb };

export type Pieces = {
  count: number;
  /** Coins that fly in the storm: one per trading day. */
  flying: number;
  /** Fills the instance list for one moment. `orbits` is where the wind has each day right now. */
  write(t: number, orbits: Float32Array, out: Float32Array): void;
  /** Slices in the order of the reasons, then the 2025 twin once it stands there. */
  slices(t: number): Slice[];
  /** What a piece stands for at one moment, or null while it is on the move. */
  meaning(t: number, piece: number): Meaning | null;
  /** The chart that stands at one moment, or null during a change. */
  standing(t: number): { kind: Kind; chart?: Chart } | null;
  /** Named points that labels hang from. */
  anchor(name: string, t: number, clock?: number, pose?: Pose): [number, number, number];
};

const LAYOUTS: { kind: Kind; chart?: Chart }[] = [
  { kind: "day" }, { kind: "day" }, { kind: "gulf" }, { kind: "seat" },
  { kind: "coin", chart: "prices" }, { kind: "coin", chart: "growth" }, { kind: "coin", chart: "markets" }, { kind: "coin", chart: "tech" },
  { kind: "reason" }, { kind: "block" }, { kind: "coin", chart: "pairs" }, { kind: "coin", chart: "more" }, { kind: "day" },
];
const STORM = 0, DAYS = 1, GULF = 2, SEATS = 3, PRICES = 4, GROWTH = 5, MARKETS = 6, TECH = 7, MELT = 8, BLOCKS = 9, PAIRS = 10, MORE = 11, CALM = 12;
type Move = { from: number; to: number; start: number; end: number; /** Carried around the axis. */ swept: boolean; bulge: number; lift: number };
const change = (from: number, to: number, start: number, end: number, swept: boolean, bulge: number, lift: number): Move => ({ from, to, start, end, swept, bulge, lift });
/** Every change starts just after one chart has been read and ends as the next one's words are in. */
export const MOVES: Move[] = [
  change(STORM, DAYS, START.cover + 1.15, opens("oil"), true, 0.7, 0.5),
  change(DAYS, GULF, closes("oil") + 0.03, opens("gulf"), true, 0.5, 1.1),
  change(GULF, SEATS, closes("gulf") + 0.03, opens("politics"), true, 0.5, 0.9),
  change(SEATS, PRICES, closes("politics") + 0.03, opens("prices"), true, 0.6, 0.9),
  change(PRICES, GROWTH, closes("prices") + 0.03, opens("growth"), false, 0, 0.25),
  change(GROWTH, MARKETS, closes("growth") + 0.03, opens("markets"), true, 0.4, 0.6),
  change(MARKETS, TECH, closes("markets") + 0.03, opens("tech"), true, 0.5, 0.8),
  change(TECH, MELT, closes("tech") + 0.03, START.jobs + 0.5, true, 0.4, 0.9),
  change(MELT, BLOCKS, closes("ai-jobs") + 0.03, opens("disasters"), true, 0.6, 1),
  change(BLOCKS, PAIRS, closes("disasters") + 0.03, opens("forecast"), true, 0.5, 0.9),
  change(PAIRS, MORE, closes("forecast") + 0.03, opens("forecast-more"), true, 0.4, 0.6),
  change(MORE, CALM, closes("forecast-more") + 0.03, START.closing + 0.9, true, 0.6, 0.7),
];

/** The change of chart that began between two moments, scrolling either way, or -1. */
export const moveEntered = (was: number, now: number): number => MOVES.findIndex((m) => now > m.start && now < m.end && !(was > m.start && was < m.end));

/** The loose wind that carries a change, 0 to 1. */
export function gust(t: number): number {
  const move = MOVES.find((m) => t > m.start && t < m.end);
  return move ? Math.sin(((t - move.start) / (move.end - move.start)) * Math.PI) * (move.swept ? 1 : 0.45) : 0;
}

/** Flat things that belong to a chart and not to its numbers: trays and the rule lines behind them. */
const SLABS = 8;
/** Trays are this thick. Their top is zero. */
const TRAY = 0.05;
const RULE = rgb("#A9BCB3");

export function pieces(values: Values, wide: boolean): Pieces {
  const w = <T,>(a: T, b: T) => (wide ? a : b);
  const flying = values.days.length, track = camera(wide);

  type Put = { x: number; y: number; z: number; r: number; rz?: number; h: number; corner?: number; coin?: number; tone: Rgb; delay?: number; group?: number; tilt?: number; dir?: number };
  type Slab = { x: number; y?: number; z: number; rx: number; rz: number; h?: number; tone?: Rgb; tilt?: number };

  /** A stack for one value. A whole coin is worth `per`, and the last coin is cut thinner to hit the exact figure. */
  const stack = (value: number, per: number, thin: number, coin: (j: number) => Omit<Put, "y" | "h">, fill = 0.93): Put[] => {
    const size = Math.abs(value) / per, sign = value < 0 ? -1 : 1, base = value < 0 ? -TRAY : 0;
    return Array.from({ length: Math.ceil(size - 1e-6) }, (_, j) => {
      const part = Math.min(1, size - j);
      return { ...coin(j), y: base + sign * (j + part / 2) * thin, h: Math.max(part * thin * fill, 0.006) };
    });
  };
  const rule = (y: number, from: number, to: number, z: number): Slab => ({ x: (from + to) / 2, y, z, rx: (to - from) / 2, rz: 0.004, h: 0.009, tone: RULE });

  /* Column charts. */
  type Bars = { list: number[]; unit: number; radius: number; foot: number; thin: number; front: number; left: number; right: number; x(c: number): number };
  const bars = Object.fromEntries(COLUMN_CHARTS.map((name): [string, Bars] => {
    const list = values[name].values, count = list.length, low = Math.min(0, ...list), high = Math.max(...list);
    const width = w(4.18, 4.2), pitch = width / count, radius = Math.min(pitch * w(0.4, 0.42), name === "tech" ? 0.18 : 0.155);
    // With columns on both sides of zero, the years line up below the deepest one and leave room for its value.
    const room = low < 0 ? w(0.24, 0.36) : 0, unit = (w(2.65, 3.7) - room) / (high - low), foot = low * unit - TRAY - room;
    return [name, { list, unit, radius, foot, thin: PER_COIN[name] * unit, front: radius + 0.07, left: -width / 2 - 0.1, right: width / 2 + 0.04, x: (c) => (c - (count - 1) / 2) * pitch }];
  })) as Record<ColumnChart, Bars>;

  const gulfMost = Math.max(...values.gulf.map((g) => Math.abs(g.value)));
  const gulfUnit = w(2.05, 2.2) / gulfMost, gulfPitch = w(0.5, 0.445), gulfRadius = w(0.19, 0.17);
  const gulfAt = (c: number) => (c - (values.gulf.length - 1) / 2) * gulfPitch;
  const gulfWorst = values.gulf.reduce((worst, g, i) => (g.value < values.gulf[worst]!.value ? i : worst), 0);

  /* The pairs. `more` has a scale for each pair, since dollars a barrel and trillions do not compare. */
  type PairSet = "pairs" | "more";
  const pairTall = w(2, 2.6), pairGap = w(0.52, 0.54), pairThin = pairTall / tenths(Math.max(...values.pairs.flat()));
  const pairSets = { pairs: { list: values.pairs, pitch: w(1.3, 1.24) }, more: { list: values.more, pitch: w(1.9, 1.8) } };
  const pairAt = (set: PairSet, i: number) => (i - (pairSets[set].list.length - 1) / 2) * pairSets[set].pitch;
  const pairX = (set: PairSet, c: number) => pairAt(set, c >> 1) + (c % 2 ? 0.5 : -0.5) * pairGap;
  const pairTop = (set: PairSet, c: number) => {
    const pair = pairSets[set].list[c >> 1]!, value = pair[c % 2]!;
    if (set === "more") return (value / Math.max(...pair)) * pairTall;
    return (c % 2 ? Math.ceil(tenths(value) / DASH) * DASH : tenths(value)) * pairThin;
  };
  const pairCoins = (set: PairSet): Put[] => pairSets[set].list.flatMap((pair, i) => pair.flatMap((value, k) => {
    const c = i * 2 + k, coin = { x: pairX(set, c), z: 0, r: 0.18, tone: k ? CHALK : LIGHT, group: c };
    const late = (j: number, of: number) => (c / (pairSets[set].list.length * 2)) * 0.45 + (j / of) * 0.55;
    if (set === "more") {
      const per = PER_MORE[i]!, most = Math.max(...pair);
      // Forecast coins are half as thick, so the stack shows gaps and still has one coin for each step.
      return stack(value, per, (per / most) * pairTall, (j) => ({ ...coin, delay: late(j, most / per) }), k ? 0.5 : 0.93);
    }
    const thin = k ? pairThin * DASH : pairThin, total = k ? Math.ceil(tenths(value) / DASH) : tenths(value);
    return Array.from({ length: total }, (_, j) => ({ ...coin, y: (j + 0.5) * thin, h: pairThin * 0.93, delay: late(j, 55) }));
  }));

  /* Disaster losses: square towers, four blocks to a layer, insured blocks first. */
  const blockHalf = w(0.15, 0.17), blockPitch = w(1.22, 1.15), blockTall = w(2.4, 3.2) / (Math.max(...values.disasters.map((d) => d.total)) / PER_BLOCK / LAYER);
  const blockAt = (i: number) => (i - (values.disasters.length - 1) / 2) * blockPitch - w(0.2, 0.42);
  const blocks = values.disasters.flatMap(({ total, insured }, i): Put[] => {
    const size = total / PER_BLOCK, covered = Math.round(insured / PER_BLOCK), now = i === values.disasters.length - 1;
    return Array.from({ length: Math.ceil(size - 1e-6) }, (_, j) => {
      const h = Math.min(1, size - j) * blockTall, side = j % 2 ? 1 : -1, near = j % LAYER < 2 ? 1 : -1;
      return {
        x: blockAt(i) + side * blockHalf, y: Math.floor(j / LAYER) * blockTall + h / 2, z: near * blockHalf, r: blockHalf - 0.006, h: h - 0.01, corner: 0.02, coin: 0,
        tone: j < covered ? (now ? MARK : INK) : now ? BLUSH : MIST, group: i, delay: (i / 3) * 0.3 + (j / 60) * 0.7,
      };
    });
  });

  const house = chamber(values.politics);

  const melted = 300;
  const charts: [layout: number, list: Put[], slabs: Slab[]][] = [
    [GULF, values.gulf.flatMap(({ value }, c) => stack(value, 1, gulfUnit, (j) => ({
      x: gulfAt(c), z: 0, r: gulfRadius, tone: c === gulfWorst ? MARK : INK, group: c, delay: (c / values.gulf.length) * 0.55 + (1 - j / gulfMost) * 0.45,
    }), 0.94)), [{ x: 0, z: 0, rx: (values.gulf.length / 2) * gulfPitch + 0.03, rz: gulfRadius + 0.07 }]],
    [SEATS, house.seats.map((s, n) => ({
      x: s.x, y: s.y, z: s.z, r: house.radius, h: 0.03, tone: [MARK, DEEP, CHALK][s.party]!, group: s.party, tilt: house.slope, dir: -TAU / 4, delay: (n / house.seats.length) * 0.75 + s.row * 0.02,
    })), [house.aisle]],
    ...COLUMN_CHARTS.map((name): [number, Put[], Slab[]] => {
      const { list, thin, radius, x, front, left, right, unit } = bars[name], most = Math.max(...list) / PER_COIN[name];
      return [LAYOUTS.findIndex((l) => l.chart === name), list.flatMap((value, c) => stack(value, PER_COIN[name], thin, (j) => ({
        x: x(c), z: 0, r: radius, tone: c === list.length - 1 ? MARK : INK, group: c, delay: (j / most) * 0.65 + (c / list.length) * 0.35,
      }))), [{ x: 0, z: 0, rx: right, rz: front }, ...TICKS[name].map((v) => rule(v * unit - (v < 0 ? TRAY : 0), left, right, -front - 0.05))]];
    }),
    // Coins laid out like seeds in a sunflower, then swallowed by the rising pie.
    [MELT, Array.from({ length: melted }, (_, n) => {
      const r = Math.sqrt((n + 0.5) / melted) * PIE.radius * 0.93, a = n * 2.39996;
      return { x: r * Math.cos(a), y: 0.03 + (n % 3) * 0.05, z: r * Math.sin(a), r: 0.085, h: 0.028, tone: n % 9 ? INK : MARK, delay: 1 - r / PIE.radius };
    }), []],
    [BLOCKS, blocks, [{ x: blockAt(1), z: 0, rx: blockPitch + blockHalf * 2 + 0.12, rz: blockHalf * 2 + 0.1 }]],
    ...(["pairs", "more"] as const).map((set): [number, Put[], Slab[]] => [set === "pairs" ? PAIRS : MORE, pairCoins(set),
      pairSets[set].list.map((_, i) => ({ x: pairAt(set, i), z: 0, rx: pairGap / 2 + 0.27, rz: 0.27, tone: rgb("#1E5548") }))]),
  ];

  const pool = Math.max(flying, ...charts.map(([, list]) => list.length)), count = pool + SLABS;
  const layouts = LAYOUTS.map((l): Layout => ({ ...l, data: new Float32Array(count * PIECE), delay: new Float32Array(count), group: new Int16Array(count).fill(-1) }));
  const put = (layout: number, i: number, p: Put) => {
    const l = layouts[layout]!, coin = p.coin ?? 1;
    l.data.set([p.x, p.y, p.z, p.r, p.rz ?? p.r, p.h, p.corner ?? p.r, coin, p.tilt ?? 0, p.dir ?? chance(i) * TAU, coin ? (chance(i + 3) - 0.5) * 1.4 : 0, chance(i + 1), ...p.tone, 0], i * PIECE);
    l.delay[i] = p.delay ?? 0;
    l.group[i] = p.group ?? -1;
  };
  /** Deals a chart's coins out in a shuffled order, so every part of the last picture feeds every part of the next. */
  const deal = (layout: number, list: Put[]) => {
    const order = [...Array(pool).keys()].sort((a, b) => chance(a * 3 + layout) - chance(b * 3 + layout));
    list.forEach((p, n) => put(layout, order[n]!, p));
    // The rest leave with the wind.
    for (let n = list.length; n < pool; n++) {
      const i = order[n]!, a = chance(i + 5) * TAU, r = 1.6 + chance(i + 6) * 1.6;
      put(layout, i, { x: r * Math.cos(a), y: 2.6 + chance(i + 7) * 1.6, z: r * Math.sin(a), r: 0, h: 0, tone: i % 4 ? INK : CHALK, delay: chance(i) * 0.8 });
    }
  };
  const slabs = (layout: number, list: Slab[]) => {
    if (list.length > SLABS) throw new Error(`Room for ${SLABS} slabs, not ${list.length}.`);
    for (let n = 0; n < SLABS; n++) {
      const s = list[n], near = s ?? list.at(-1) ?? { x: 0, y: -TRAY, z: 0, tone: CHALK };
      put(layout, pool + n, {
        x: near.x, y: near.y ?? (s ? -TRAY / 2 : -TRAY), z: near.z, r: s?.rx ?? 0, rz: s?.rz ?? 0, h: s ? s.h ?? TRAY : 0, corner: s ? Math.min(0.07, s.rx, s.rz) : 0,
        coin: 0, tone: near.tone ?? CHALK, tilt: s?.tilt, dir: -TAU / 4, delay: 0.06 * n,
      });
    }
  };

  // The storm. Places come from the wind. Colours are each day's own.
  for (const layout of [STORM, CALM]) {
    for (let i = 0; i < pool; i++) {
      const day = values.days[i], big = chance(i + 2) ** 3;
      put(layout, i, day
        ? { x: 0, y: 0, z: 0, r: 0.034 + 0.06 * big, h: 0.012 + 0.016 * big, tone: heat(day.price), group: i, delay: layout === CALM ? chance(i) : (i / flying) * 0.6 + chance(i) * 0.4 }
        : { x: Math.cos(i) * 2, y: 3.6, z: Math.sin(i) * 2, r: 0, h: 0, tone: INK, delay: chance(i) });
    }
    slabs(layout, []);
  }

  /* The calendar: a column for each week, a row for each weekday, as tall as the price. Phones get half a year on each of two shelves. */
  const weeks = values.days.map((d) => d.week), firstWeek = Math.min(...weeks), lastWeek = Math.max(...weeks), shelves = w(1, 2);
  const perShelf = Math.ceil((lastWeek - firstWeek + 1) / shelves), cell = w(0.114, 0.165), dearest = Math.max(...values.days.map((d) => d.price));
  const dollar = w(2.95, 1.6) / dearest, shelfRise = 2.35;
  const shelfOf = (week: number) => Math.floor((week - firstWeek) / perShelf), shelfY = (shelf: number) => (shelves - 1 - shelf) * shelfRise;
  const cellAt = (week: number, weekday: number): [x: number, y: number, z: number] =>
    [(((week - firstWeek) % perShelf) - (perShelf - 1) / 2) * cell, shelfY(shelfOf(week)), (weekday - 2) * cell];
  const trayDepth = 2.85 * cell, yearLeft = -(perShelf / 2 + 0.35) * cell - w(0.28, 0.2), yearRight = (perShelf / 2 + 0.35) * cell;
  for (let i = 0; i < pool; i++) {
    const day = values.days[i];
    if (!day) { put(DAYS, i, { x: Math.cos(i) * 3, y: 3.4, z: Math.sin(i) * 3, r: 0, h: 0, tone: INK }); continue; }
    const [x, y, z] = cellAt(day.week, day.weekday), h = day.price * dollar;
    put(DAYS, i, { x, y: y + h / 2, z, r: cell * 0.44, h, corner: cell * 0.12, coin: 0, tone: day.price === dearest ? LIGHT : heat(day.price), group: i, delay: (i / flying) * 0.75 + chance(i) * 0.25 });
  }
  const shelfList = [...Array(shelves).keys()];
  slabs(DAYS, [
    ...shelfList.map((shelf): Slab => {
      // The last shelf is as long as the weeks it holds.
      const held = Math.min(perShelf, lastWeek - firstWeek + 1 - shelf * perShelf);
      return { x: ((held - perShelf) / 2) * cell, y: shelfY(shelf) - TRAY / 2, z: 0, rx: (held / 2 + 0.35) * cell, rz: trayDepth };
    }),
    // Rule lines run through the middle of the week, so they are true for the days in front and behind alike.
    // The top line of the lower shelf would run through the months of the upper one, and nothing there reaches it.
    ...shelfList.flatMap((shelf) => TICKS.oil.filter((v) => !shelf || v <= DEAR).map((v) => rule(shelfY(shelf) + v * dollar, yearLeft, yearRight, 0))),
  ]);

  for (const [layout, list, flat] of charts) { deal(layout, list); slabs(layout, flat); }

  /* The pie. The AI slice faces the reader, and the rest follow in order of size. */
  const total = sum(values.reasons.map((r) => r.value)), ai = values.reasons.findIndex((r) => r.id === "ai");
  const spans = values.reasons.map((r) => (r.value / total) * TAU);
  const before = (i: number) => sum(spans.slice(0, i));
  /** Angle 0 points right, and a quarter turn points at the reader. */
  const zero = TAU * 0.2 - before(ai) - spans[ai]! / 2;
  /** The same shape at this scale holds the 2025 cuts, volume for volume. */
  const twin = Math.cbrt(values.aiCuts[0] / values.aiCuts[1]);

  const slices = (t: number): Slice[] => {
    const s = t - START.jobs;
    if (s < 0 || t > START.disasters + 0.25) return [];
    // The slice blamed on AI lifts out, the rest sinks into the ground under it, and the two years come down side by side.
    const pull = step(1.88, 2.25, s), stand = step(2.3, 2.84, s), base = sinking((s - 1.95) / 0.8);
    const ends = (s - SCREENS.jobs + 0.55) / 0.79, now = landing((s - 2.36) / 0.53, pull * 0.3), then = landing((s - 2.42) / 0.5, 0.5);
    const list = spans.map((span, i): Slice => {
      const from = zero + before(i), middle = from + span / 2, cx = Math.cos(middle), cz = Math.sin(middle), late = 0.25 * (i / spans.length);
      const up = step(0.12 + late, 0.5 + late, s), solid = clamp(up * 6);
      if (i !== ai) return { from, to: from + span, size: base.size, rise: up * base.rise, x: 0, z: 0, y: base.y, solid: solid * base.solid, tone: INK.map((v) => v * (i % 2 ? 2.3 : 1.25) * (1 + 0.03 * i)) as Rgb };
      const size = 1 + 0.12 * stand, leaves = sinking(ends, size);
      return {
        from, to: from + span, size: leaves.size, rise: up * leaves.rise * now.give, solid: solid * leaves.solid,
        // Standing alone, the slice is centred on its own middle.
        x: mix(cx * pull * 0.42, 0.72 - cx * 0.75 * leaves.size, stand), z: mix(cz * pull * 0.42, -cz * 0.75 * leaves.size, stand), y: now.y + leaves.y,
        tone: MARK,
      };
    });
    const own = list[ai]!, middle = (own.from + own.to) / 2, leaves = sinking(ends, 1.12 * twin), size = leaves.size;
    if (s > 2.42) list.push({ ...own, size, x: -0.9 - Math.cos(middle) * 0.75 * size, z: -Math.sin(middle) * 0.75 * size, y: then.y + leaves.y, rise: leaves.rise * then.give, solid: step(2.42, 2.66, s) * leaves.solid, tone: INK.map((v) => v * 1.5) as Rgb });
    return list;
  };

  const wrap = (a: number) => a - Math.round(a / TAU) * TAU;
  const current = (t: number) => { let move = MOVES[0]!; for (const m of MOVES) if (t >= m.start) move = m; return move; };
  const resting = (t: number) => {
    const { from, to, start, end } = current(t);
    return t > start + 0.05 && t < end - 0.12 ? null : layouts[t <= start + 0.05 ? from : to]!;
  };

  return {
    count, flying, slices,
    write(t, orbits, out) {
      const { from, to, start, end, swept, bulge, lift } = current(t);
      const k = clamp((t - start) / (end - start));
      const pin = () => {
        // A coin in the middle of the pie holds the slices together.
        const s = t - START.jobs, up = step(0.45, 0.75, s) * (1 - step(1.86, 2.02, s));
        if (up <= 0) return;
        out.set([0, (PIE.height + 0.035) * up / 2, 0, 0.155, 0.155, (PIE.height + 0.035) * up, 0.155, 1, 0, 0, 0.4, 0.3, ...CHALK, 0], (count - 1) * PIECE);
      };
      if (to === MELT && k === 1) { out.fill(0); pin(); return; }
      for (const layout of [from, to]) {
        if (layout !== STORM && layout !== CALM) continue;
        const { data } = layouts[layout]!;
        for (let i = 0; i < flying; i++) {
          // A few ride far out, so they sweep past close to the reader.
          const o = i * PIECE, from = i * ORBIT, out = i % 19 === 4 ? Math.max(1.01, (1.35 + chance(i) * 0.45) / Math.hypot(orbits[from]!, orbits[from + 2]!)) : 1;
          for (let f = 0; f < 3; f++) { data[o + f] = orbits[from + f]! * (f === 1 ? 1 : out); data[o + TILT + f] = orbits[from + 3 + f]!; }
          if (out > 1) data.set([0.125, 0.125, 0.034, 0.125], o + RX);
        }
      }
      const p = layouts[from]!.data, q = layouts[to]!.data, { delay } = layouts[to]!;
      for (let d = 0; d < count; d++) {
        const o = d * PIECE, u = clamp(k * 1.6 - delay[d]! * 0.6);
        // Most of the time is travel. The last part is the landing.
        const e = smooth(clamp(u / 0.86));
        for (let f = 0; f < PIECE; f++) out[o + f] = mix(p[o + f]!, q[o + f]!, e);
        if (d >= pool) continue;
        const born = p[o + RX]! < 1e-4, dies = q[o + RX]! < 1e-4;
        if (born && dies) { out[o + RX] = 0; continue; }
        // Pieces that join or leave change size out in the wind, not in the chart.
        if (born || dies) {
          const s = born ? q : p, size = born ? step(0.02, 0.35, u) : 1 - step(0.45, 0.9, u);
          for (const f of [RX, RZ, H, CORNER]) out[o + f] = s[o + f]! * size;
        }
        if (e <= 0 || u >= 1) continue;
        const arc = Math.sin(e * Math.PI), own = chance(d + 9);
        out[o + 1]! += arc * lift * (0.35 + 0.9 * own);
        if (swept) {
          // Around the axis with the wind, never against it.
          const ra = Math.hypot(p[o]!, p[o + 2]!), rb = Math.hypot(q[o]!, q[o + 2]!), ta = Math.atan2(p[o + 2]!, p[o]!);
          let sweep = wrap(Math.atan2(q[o + 2]!, q[o]!) - ta);
          if (sweep < 0.6) sweep += TAU;
          const angle = ta + sweep * e, r = mix(ra, rb, e) + arc * bulge * (0.3 + own);
          out[o] = r * Math.cos(angle); out[o + 2] = r * Math.sin(angle);
        } else out[o + 2]! += arc * 0.5 * (own - 0.3);
        // Whole somersaults, so it always lands flat.
        out[o + TILT] = mix(wrap(p[o + TILT]!), wrap(q[o + TILT]!), e) + (swept ? TAU * (1 + Math.round(own)) * e : 0);
        out[o + SPIN] = mix(wrap(p[o + SPIN]!), wrap(q[o + SPIN]!), e);
        // A flat piece has no direction of its own, so it takes the one it will land with.
        out[o + DIR] = Math.abs(p[o + TILT]!) < 1e-4 ? q[o + DIR]! : p[o + DIR]!;
        if (u > 0.86) out[o + 1]! += Math.sin(((u - 0.86) / 0.14) * Math.PI) * 0.035 * (to === GULF ? -1 : 1);
      }
      if (to === MELT) pin();
    },
    standing(t) {
      const l = resting(t);
      return l && { kind: l.kind, chart: l.chart };
    },
    meaning(t, piece) {
      const l = resting(t), index = l?.group[piece] ?? -1;
      return l && index >= 0 ? { kind: l.kind, chart: l.chart, index } : null;
    },
    anchor(name, t, clock = 0, pose = poseAt(track, t)) {
      const [kind, which = "0", edge = "cap"] = name.split(":"), c = Number(which);
      /** A point nearer to the reader by `by`, still exactly in line with the axis of its column on screen. */
      const near = (x: number, y: number, by: number): [number, number, number] => {
        const ca = Math.cos(pose.yaw), sa = Math.sin(pose.yaw), side = (-by * Math.cos(pose.elevation) * (x - pose.x) * ca) / (pose.distance * look(pose, x, y, 0).w);
        return [x - by * sa + side * ca, y, by * ca + side * sa];
      };
      // Labels stand above the far rim of a top and below the near rim of a foot, so none of them touches its piece.
      switch (kind) {
        case "tornado": {
          const h = which === "top" ? 1 : 0, [x, z] = centre(h, clock, 0, 0);
          return [x, h * HEIGHT, z];
        }
        case "day": {
          const day = values.days[c]!, [x, y, z] = cellAt(day.week, day.weekday);
          return [x, y + day.price * dollar, z];
        }
        case "month": {
          // A month is named under its middle, so one that crosses two shelves goes where most of it stands.
          const inside = values.days.filter((d) => Number(d.date.slice(5, 7)) === c + 1), middle = inside[inside.length >> 1];
          if (!middle) return [0, -9, 0];
          const [x, y] = cellAt(middle.week, 4);
          return [x, y - TRAY, trayDepth];
        }
        // oil:tick:<dollars>. On phones it is on the first shelf, and oil:tick2:<dollars> is on the second.
        case "oil": return [yearLeft, shelfY(which === "tick2" ? shelves - 1 : 0) + Number(edge) * dollar, 0];
        case "gulf": {
          const { value } = values.gulf[c]!, tip = value * gulfUnit - (value < 0 ? TRAY : 0);
          return edge === "foot" ? near(gulfAt(c), Math.min(tip, -TRAY), gulfRadius) : near(gulfAt(c), Math.max(tip, 0), -gulfRadius - 0.07);
        }
        case "seats": return house.named[which as keyof typeof house.named];
        case "disaster": {
          if (which === "insured" || which === "uninsured") {
            const last = values.disasters.length - 1, { total, insured } = values.disasters[last]!, middle = which === "insured" ? insured / 2 : (insured + total) / 2;
            return [blockAt(last) + blockHalf * 2 + 0.08, (middle / PER_BLOCK / LAYER) * blockTall, blockHalf * 2];
          }
          if (edge === "base") return near(blockAt(c), -TRAY, blockHalf * 2 + 0.1);
          return near(blockAt(c), Math.ceil(values.disasters[c]!.total / PER_BLOCK / LAYER) * blockTall, -blockHalf * 2);
        }
        case "pair": case "more": {
          const set = kind === "pair" ? "pairs" : "more";
          return edge === "base" ? near(pairX(set, c), -TRAY, 0.27) : near(pairX(set, c), pairTop(set, c), -0.18);
        }
        case "place": case "more-place": return near(pairAt(kind === "place" ? "pairs" : "more", c), -TRAY, 0.27);
        case "reason": case "ai": {
          // ai:0 is 2025, ai:1 is 2026.
          const list = slices(clamp(t, START.jobs + (kind === "ai" ? 3 : 0.8), START.jobs + 3.5));
          const slice = kind === "reason" ? list[c] : c === 1 ? list[ai] : list.at(-1);
          if (!slice) return [0, 0, 0];
          // Thin slices are named from outside, by a line that ends on their rim.
          const a = (slice.from + slice.to) / 2, inside = kind === "ai" || slice.to - slice.from > 0.5;
          const r = PIE.radius * slice.size * (kind === "ai" ? 0.6 : inside ? 0.66 : 0.94);
          return [slice.x + Math.cos(a) * r, slice.y + PIE.height * slice.size, slice.z + Math.sin(a) * r];
        }
        default: {
          const chart = bars[kind as ColumnChart];
          if (!chart) throw new Error(`No anchor called ${name}.`);
          if (which === "tick") { const v = Number(edge); return [chart.left, v * chart.unit - (v < 0 ? TRAY : 0), -chart.front - 0.05]; }
          if (edge === "base") return near(chart.x(c), chart.foot, chart.front);
          const tip = chart.list[c]! * chart.unit;
          return edge === "foot" ? near(chart.x(c), Math.min(tip, 0) - TRAY, chart.radius) : near(chart.x(c), Math.max(tip, 0), -chart.radius);
        }
      }
    },
  };
}

/** The House as a half circle of rows, raked like a real chamber. The aisle has 218 seats on its left, so a party that crosses it has the majority. */
function chamber({ dem, rep, open }: Values["politics"]) {
  const total = dem + rep + open, rows = 10, inner = 0.78, outer = 2, rise = 0.5, radius = 0.05, gap = 0.1, back = 0.85;
  const lengths = Array.from({ length: rows }, (_, row) => inner + ((outer - inner) * row) / (rows - 1)), around = sum(lengths);
  const up = (r: number) => 0.06 + ((r - inner) / (outer - inner)) * rise;
  const side = (seats: number, sign: 1 | -1) => {
    let given = 0, length = 0;
    return lengths.flatMap((r, row) => {
      // Longer rows get more seats, and the rounding never loses one.
      length += r;
      const n = Math.round((seats * length) / around) - given, from = gap / r;
      given += n;
      return Array.from({ length: n }, (_, i) => {
        const angle = TAU / 4 + sign * (from + (i / (n - 1)) * (TAU / 4 - from));
        return { x: r * Math.cos(angle), y: up(r), z: back - r * Math.sin(angle), row, angle };
      });
    });
  };
  const seats = [...side(MAJORITY, 1), ...side(total - MAJORITY, -1)].sort((a, b) => b.angle - a.angle)
    .map((s, n) => ({ ...s, party: n < dem ? 0 : n < dem + open ? 2 : 1 }));
  const middle = (inner + outer) / 2, slope = Math.atan2(rise, outer - inner), foot = back + radius + 0.05;
  const named: Record<"dem" | "rep" | "majority", [number, number, number]> = { dem: [-middle, 0, foot], rep: [middle, 0, foot], majority: [0, up(outer + 0.16), back - outer - 0.16] };
  return { seats, radius, slope, named, aisle: { x: 0, y: up(middle) + 0.03, z: back - middle, rx: 0.009, rz: (outer - inner) / 2 / Math.cos(slope) + 0.16, h: 0.014, tone: INK, tilt: slope } };
}
