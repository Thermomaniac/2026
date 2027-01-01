/**
 * The wind. One Burgers-Rott vortex carries the coins and the dust: solid turning inside the
 * core, slower air outside it, inflow at the foot and an updraft along the wall.
 * `scene/blood/src/vortex.blood` is the same maths compiled to WebAssembly. This is the fallback,
 * and a test compares the two.
 */
export const HEIGHT = 3.4;
const TAU = Math.PI * 2;
/** Circulation over 2 pi. Sets how fast the air turns at a distance from the axis. */
const CIRCULATION = 0.3;

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));

/** Funnel radius at a height from 0 (foot) to 1 (cloud). The shader has the same line. */
export function funnel(h: number): number {
  const k = clamp((h - 0.6) / 0.25);
  return HEIGHT * (0.05 + 0.135 * h + 0.22 * k * k * (3 - 2 * k));
}

const bump = (v: number) => Math.exp(-v * v);

/** Where the centre of the funnel is at a height: the S-curve of the sculpted model, a slow sway, and the lean. */
export function centre(h: number, clock: number, bendX: number, bendZ: number): [x: number, z: number] {
  const grow = 0.3 + 0.7 * h, k = clamp((h - 0.45) / 0.3);
  return [
    HEIGHT * (0.125 * bump((h - 0.365) / 0.135) - 0.04 * bump((h - 0.66) / 0.12) - 0.012 + 0.02 * Math.sin(h * 4.6 - clock * 0.31) * grow) + bendX * h * h,
    HEIGHT * (0.06 * bump((h - 0.25) / 0.2) - 0.05 * k * k * (3 - 2 * k) + 0.018 * Math.sin(h * 3.7 - clock * 0.23 + 1.9) * grow) + bendZ * h * h,
  ];
}

/** Turning speed of the air, radians a second, at distance r from the axis of a core with radius c. */
export const swirl = (r: number, c: number) => (CIRCULATION / (r * r)) * (1 - Math.exp(-(r * r) / (c * c)));

/** x y z, tilt, tilt direction, spin about its own axis. */
export const ORBIT = 6;
/** x y z, speed x y z, size, light. */
export const GRAIN = 8;
/** Random numbers each coin and each grain is born with. */
export const SEEDS = 5;

export type Wind = {
  clock: number; bendX: number; bendZ: number;
  /** 1 is the storm. Larger is the loose wind around a chart. */
  spread: number;
};

/** Every coin's place at one moment. Depends on nothing but the arguments, so time can run backwards. */
export function orbits(seeds: Float32Array, { clock, bendX, bendZ }: Wind, out: Float32Array) {
  const n = seeds.length / SEEDS;
  for (let i = 0; i < n; i++) {
    const s = i * SEEDS, o = i * ORBIT;
    const s0 = seeds[s]!, s1 = seeds[s + 1]!, s2 = seeds[s + 2]!, s3 = seeds[s + 3]!, s4 = seeds[s + 4]!;
    const rest = 0.05 + 0.86 * s0, core = funnel(rest);
    const h = rest + 0.022 * Math.sin(clock * (0.5 + 0.5 * s1) + s2 * TAU);
    const reach = core * (1.2 + 0.75 * s1 * s1) + 0.1 + 0.42 * s1 * (1 - rest);
    const turn = s3 * TAU + swirl(reach, core) * clock;
    const r = reach * (1 + 0.06 * Math.sin(clock * 0.7 + s4 * TAU));
    const [cx, cz] = centre(h, clock, bendX, bendZ);
    out[o] = cx + r * Math.cos(turn);
    out[o + 1] = h * HEIGHT;
    out[o + 2] = cz + r * Math.sin(turn);
    out[o + 3] = 0.9 + 1.5 * s2 + clock * (0.7 + 1.1 * s4);
    out[o + 4] = s1 * TAU + turn;
    out[o + 5] = clock * (0.3 + s3) + s0 * TAU;
  }
}

const next = (seed: number) => (seed * 16807) % 2147483647;

/** Puts one grain back on the ground, where the inflow will pick it up. */
function settle(state: Float32Array, dice: Uint32Array, i: number, spread: number, anywhere: boolean) {
  const o = i * GRAIN;
  let d = dice[i]!;
  const roll = () => { d = next(d); return d / 2147483647; };
  const a = roll() * TAU, far = roll(), up = roll(), size = roll(), light = roll();
  const h = anywhere ? up * up : up * 0.05;
  const r = (funnel(h) * (1.1 + 0.9 * far) + 0.7 * far * far * (1 - h)) * spread;
  state[o] = r * Math.cos(a); state[o + 1] = h * HEIGHT; state[o + 2] = r * Math.sin(a);
  state[o + 3] = 0; state[o + 4] = 0; state[o + 5] = 0;
  state[o + 6] = 0.25 + 0.75 * size * size * size; state[o + 7] = light;
  dice[i] = d;
}

/** Moves the dust one step. Positions are measured from the swaying centre line, so grains follow the funnel. */
export function dust(state: Float32Array, dice: Uint32Array, dt: number, { clock, spread }: Wind) {
  const n = dice.length;
  for (let i = 0; i < n; i++) {
    const o = i * GRAIN;
    if (state[o + 6] === 0) settle(state, dice, i, spread, true);
    const x = state[o]!, y = state[o + 1]!, z = state[o + 2]!, own = state[o + 7]!;
    const h = clamp(y / HEIGHT), core = funnel(h) * spread;
    const r = Math.max(Math.sqrt(x * x + z * z), 0.02);
    const omega = swirl(r / spread, funnel(h)) * (1.1 + 0.5 * own);
    const wall = core * (1.08 + 0.7 * own);
    // Inflow is strongest near the ground. Higher up the wall opens and takes the grain out with it.
    const inflow = (wall - r) * (h < 0.12 ? 0.9 : 1.6);
    const near = (r - wall) / (core * 0.8 + 0.05);
    const rise = (0.12 + 0.75 * Math.exp(-near * near)) * (0.5 + 0.8 * own);
    const gust = 0.14 * Math.sin(clock * 2.3 + own * 40 + y * 3);
    // The turn is exact, so a long frame cannot throw a grain outward.
    const a = omega * dt, c = Math.cos(a), s = Math.sin(a), grow = 1 + ((inflow + gust) * dt) / r;
    const nx = (x * c - z * s) * grow, nz = (x * s + z * c) * grow, ny = y + (rise + gust * 0.6) * dt;
    if (ny > HEIGHT * (0.8 + 0.2 * own) || ny < 0) { settle(state, dice, i, spread, false); continue; }
    const per = 1 / Math.max(dt, 0.001);
    state[o] = nx; state[o + 1] = ny; state[o + 2] = nz;
    state[o + 3] = (nx - x) * per; state[o + 4] = (ny - y) * per; state[o + 5] = (nz - z) * per;
  }
}

/** The seeds are made here once and shared, so both versions start from the same dice. */
export function seeds(count: number, each: number): Float32Array<ArrayBuffer> {
  const out = new Float32Array(count * each);
  let d = 20261;
  for (let i = 0; i < out.length; i++) { d = next(d); out[i] = d / 2147483647; }
  return out;
}
export function dice(count: number): Uint32Array<ArrayBuffer> {
  const out = new Uint32Array(count);
  let d = 7919;
  for (let i = 0; i < count; i++) { d = next(d); out[i] = d; }
  return out;
}

/** What the stage needs from either version. The arrays are only good until the next call. */
export type Vortex = {
  orbits(wind: Wind): Float32Array;
  dust(dt: number, wind: Wind): Float32Array;
};

export function typescriptVortex(coins: number, grains: number): Vortex {
  const born = seeds(coins, SEEDS), places = new Float32Array(coins * ORBIT);
  const state = new Float32Array(grains * GRAIN), rolls = dice(grains);
  return {
    orbits(wind) { orbits(born, wind, places); return places; },
    dust(dt, wind) { dust(state, rolls, dt, wind); return state; },
  };
}
