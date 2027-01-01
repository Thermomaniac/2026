/**
 * The year as breakable matter. Every digit is cut into angular pieces once. The storm wears it down from the top,
 * and a piece that has let go is the exact piece that is missing from the digit. No DOM and no GPU, so it can be tested.
 */

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const ramp = (a: number, b: number, v: number) => { const k = clamp((v - a) / (b - a)); return k * k * (3 - 2 * k); };
const dice = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/** One digit. Lengths are shares of its height, from its top left corner. */
export type Glyph = {
  width: number;
  /** The share of a box that has ink in it. */
  ink(x0: number, y0: number, x1: number, y1: number): number;
};

export type Piece = {
  digit: number;
  x: number; y: number;
  /** Corners in order, x and y. */
  corners: number[];
  /** Pieces that share an edge with this one. */
  near: number[];
  /** Share of the piece that is ink. */
  ink: number;
  /** How worn the digit is when this piece lets go, 0 to 1. Mostly its height. */
  yields: number;
  /** Two random numbers of the slab it belongs to. Pieces of one slab leave together. */
  slab: [number, number];
  luck: number;
};

/** Pieces are longer than wide and lie at this angle, as in slate. */
const GRAIN_ANGLE = -0.62, STRETCH = 1.55;

/** Cuts one digit. `step` is the usual size of a piece. The pieces fill the plane, so the whole digit shows no seams. */
export function shatter(digit: number, glyph: Glyph, step: number, first = 0): Piece[] {
  const roll = dice(4177 + digit * 911), c = Math.cos(GRAIN_ANGLE), s = Math.sin(GRAIN_ANGLE);
  const into = (x: number, y: number) => [(x * c + y * s) / STRETCH, y * c - x * s] as const;
  const back = (u: number, v: number) => [u * STRETCH * c - v * s, u * STRETCH * s + v * c] as const;
  const rim = [into(0, 0), into(glyph.width, 0), into(0, 1), into(glyph.width, 1)];
  const lo = [0, 1].map((k) => Math.min(...rim.map((p) => p[k as 0 | 1])) - step * 2), hi = [0, 1].map((k) => Math.max(...rim.map((p) => p[k as 0 | 1])) + step * 2);
  // Some squares of the grid get a handful of crumbs and some get nothing, so large plates lie next to splinters.
  const cols = Math.ceil((hi[0]! - lo[0]!) / step), rows = Math.ceil((hi[1]! - lo[1]!) / step), grid: number[][] = [], sites: [number, number][] = [];
  for (let row = 0; row < rows; row++) for (let col = 0; col < cols; col++) {
    const chance = roll(), many = chance < 0.2 ? 0 : chance < 0.74 ? 1 : chance < 0.9 ? 2 : 4, here: number[] = [];
    for (let i = 0; i < many; i++) { here.push(sites.length); sites.push([lo[0]! + (col + roll()) * step, lo[1]! + (row + roll()) * step]); }
    grid.push(here);
  }
  const wide = step * 4.4, slabs = new Map<string, { x: number; y: number; luck: [number, number]; late: number }>();
  const slabAt = (x: number, y: number) => {
    let best = null as null | { x: number; y: number; luck: [number, number]; late: number }, least = Infinity;
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) {
      const a = Math.floor(x / wide) + i, b = Math.floor(y / wide) + j, key = `${a} ${b}`;
      let slab = slabs.get(key);
      if (!slab) { const own = dice(1 + Math.abs((a + 57) * 7919 + (b + 91) * 104729 + digit * 1299709)); own(); slabs.set(key, slab = { x: (a + own()) * wide, y: (b + own()) * wide, luck: [own(), own()], late: own() }); }
      const far = (slab.x - x) ** 2 + (slab.y - y) ** 2;
      if (far < least) { least = far; best = slab; }
    }
    return best!;
  };

  const found: (Piece & { site: number })[] = [], index = new Map<number, number>();
  for (let at = 0; at < grid.length; at++) for (const site of grid[at]!) {
    const [px, py] = sites[site]!, r = step * 2.6, col = at % cols, row = (at - col) / cols;
    let shape: [x: number, y: number, edge: number][] = [[px - r, py - r, -1], [px + r, py - r, -1], [px + r, py + r, -1], [px - r, py + r, -1]];
    for (let j = Math.max(0, row - 4); j <= Math.min(rows - 1, row + 4); j++) for (let i = Math.max(0, col - 4); i <= Math.min(cols - 1, col + 4); i++) for (const other of grid[j * cols + i]!) {
      if (other === site) continue;
      const [ox, oy] = sites[other]!, dx = ox - px, dy = oy - py, limit = (ox * ox + oy * oy - px * px - py * py) / 2;
      const side = shape.map((p) => p[0] * dx + p[1] * dy - limit);
      if (side.every((v) => v <= 0)) continue;
      const kept: typeof shape = [];
      shape.forEach((a, k) => {
        const n = (k + 1) % shape.length, b = shape[n]!, sa = side[k]!, sb = side[n]!, t = sa / (sa - sb);
        if (sa <= 0) kept.push(a);
        if (sa <= 0 !== sb <= 0) kept.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, sa <= 0 ? other : a[2]]);
      });
      shape = kept;
    }
    if (shape.length < 3) continue;
    const corners = shape.flatMap((p) => back(p[0], p[1])), xs = corners.filter((_, i) => !(i % 2)), ys = corners.filter((_, i) => i % 2);
    const ink = glyph.ink(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys));
    if (!ink) continue;
    const x = xs.reduce((a, b) => a + b) / xs.length, y = ys.reduce((a, b) => a + b) / ys.length, slab = slabAt(x, y), luck = roll();
    const yields = clamp(0.015 + 0.87 * (y * 0.4 + clamp(slab.y) * 0.6) + 0.11 * (slab.late - 0.45) + 0.045 * (luck - 0.5), 0.012, 0.99);
    index.set(site, first + found.length);
    found.push({ digit, x, y, corners, near: shape.map((p) => p[2]), ink, yields, slab: slab.luck, luck, site });
  }
  return found.map(({ site: _, ...piece }) => ({ ...piece, near: piece.near.flatMap((n) => index.get(n) ?? []) }));
}

/** Numbers per corner: point and middle, then side, kind, digit and piece, then chances of the slab and of its own. */
export const CORNER = 12;
export type YearMesh = {
  data: Float32Array;
  /** The fronts of all pieces, for the digits that still stand. */
  fronts: Uint32Array;
  /** Everything of a piece that has let go: front, back, broken edges and its dust. In the order they let go, so what flies at one time lies close together. */
  parts: Uint32Array;
  spans: { digit: number; from: number; to: number }[];
};

export function yearMesh(pieces: Piece[], glyphs: Glyph[], dust = 12): YearMesh {
  const data: number[] = [], fronts: number[] = [], parts: number[] = [], spans: YearMesh["spans"] = [], roll = dice(90289);
  const put = (...v: number[]) => { data.push(...v); return data.length / CORNER - 1; };
  const order = pieces.map((_, i) => i).sort((a, b) => pieces[a]!.digit - pieces[b]!.digit || pieces[a]!.yields - pieces[b]!.yields);
  for (const id of order) {
    const p = pieces[id]!, n = p.corners.length / 2, from = parts.length, ring: number[] = [];
    for (const side of [0, 1]) for (let k = 0; k < n; k++) ring.push(put(p.corners[k * 2]!, p.corners[k * 2 + 1]!, p.x, p.y, side, 0, p.digit, id, ...p.slab, p.luck, 0));
    for (let k = 1; k < n - 1; k++) { const t = [ring[0]!, ring[k]!, ring[k + 1]!]; fronts.push(...t); parts.push(...t, ring[n]!, ring[n + k + 1]!, ring[n + k]!); }
    for (let k = 0; k < n; k++) { const m = (k + 1) % n; parts.push(ring[k]!, ring[n + k]!, ring[m]!, ring[m]!, ring[n + k]!, ring[n + m]!); }
    // Dust starts where there is ink, all over the piece.
    let grains = Math.round(dust * (0.5 + p.ink));
    for (let tries = grains * 3; tries && grains; tries--) {
      const k = Math.floor(roll() * n), m = (k + 1) % n, a = Math.sqrt(roll()), b = roll();
      const x = p.x + a * ((p.corners[k * 2]! - p.x) * (1 - b) + (p.corners[m * 2]! - p.x) * b), y = p.y + a * ((p.corners[k * 2 + 1]! - p.y) * (1 - b) + (p.corners[m * 2 + 1]! - p.y) * b);
      if (!glyphs[p.digit]!.ink(x, y, x, y)) continue;
      grains--;
      const size = 0.0022 + 0.0085 * roll() ** 3, turn = roll() * 6.283, own = [roll(), roll(), roll(), roll()];
      for (const q of [0, 1, 2]) { const w = turn + q * 2.1 + (own[q]! - 0.5), r = size * (q ? 1 : 1.7); parts.push(put(x + Math.cos(w) * r, y + Math.sin(w) * r, x, y, 0, 1, p.digit, id, p.slab[0] * 0.5 + own[0]! * 0.5, ...own.slice(1))); }
    }
    spans[id] = { digit: p.digit, from, to: parts.length };
  }
  return { data: new Float32Array(data), fronts: new Uint32Array(fronts), parts: new Uint32Array(parts), spans };
}

/* ---------- Wear ---------- */

/** Numbers per piece for the shader: seconds since it let go (0 is still in place), how loose it is, where the storm stood, how long it flies. */
export const STATE = 4;
const COLUMNS = 9;
/** Seconds under the middle of the storm from the first crack to the last piece. */
export const WEAR = 8.4;
/** How much deeper the storm may bite in one column than in another. */
const SLANT = 0.24;
const REGROW = 0.95;

/** How hard the storm works on a digit whose middle is `away` digits from the axis. One digit away it is out of reach. */
export const pull = (away: number) => 1 - ramp(0.36, 0.84, Math.abs(away));

export type Gale = {
  /** Where the axis stands, in digits: 0 is the middle of the first one, 3 of the last. */
  at: number;
  /** 1 at rest. More in the hand of the reader. */
  force: number;
  /** Kept with each piece that lets go. */
  shift: number;
};

export function createWear(pieces: Piece[], digits = 4) {
  const n = pieces.length, state = new Float32Array(n * STATE), level = new Float32Array(digits * COLUMNS), dwell = new Float32Array(digits);
  const falls = new Float32Array(n).fill(-1), home = new Float32Array(n), wait = new Float32Array(n);
  const weight = Array.from({ length: digits }, () => 0), lost = [...weight];
  const span = Array.from({ length: digits }, (_, d) => { const own = pieces.filter((p) => p.digit === d).map((p) => p.x); return [Math.min(...own), Math.max(...own)] as const; });
  pieces.forEach((p) => { weight[p.digit]! += p.ink; });
  let flying: number[] = [], since = 1, returning = false, broke = 0;

  const loosen = (i: number, shift: number) => {
    const p = pieces[i]!, o = i * STATE;
    state[o] = 1e-3; state[o + 1] = 1; state[o + 2] = shift; state[o + 3] = 3 + 1.1 * p.slab[1] + 0.4 * p.luck;
    lost[p.digit]! += p.ink; broke += p.ink; flying.push(i); falls[i] = -1;
  };
  /** Pieces with nothing under them any more come away as one slab. */
  const settle = () => {
    const held = new Uint8Array(n), stack: number[] = [];
    for (let i = 0; i < n; i++) if (!state[i * STATE] && pieces[i]!.y > 0.9) { held[i] = 1; stack.push(i); }
    while (stack.length) for (const j of pieces[stack.pop()!]!.near) if (!held[j] && !state[j * STATE]) { held[j] = 1; stack.push(j); }
    for (let i = 0; i < n; i++) if (!held[i] && lost[pieces[i]!.digit] && !state[i * STATE] && falls[i]! < 0) falls[i] = 0.06 + 0.5 * pieces[i]!.slab[0] + 0.1 * pieces[i]!.luck;
  };

  return {
    state,
    /** Pieces in the air. */
    get flying() { return flying; },
    get returning() { return returning; },
    /** How much ink let go in the last step. A whole piece is 1. */
    get broke() { return broke; },
    /** How much of a digit has gone, 0 to 1. */
    gone: (digit: number) => clamp(lost[digit]! / (weight[digit] || 1)),
    /** Wears the digits near the storm. Without a gale only what is in the air moves on. */
    step(dt: number, gale: Gale | null) {
      broke = 0;
      if (returning) {
        returning = false;
        for (const i of flying) {
          const o = i * STATE;
          if ((wait[i]! -= dt) > 0) { returning = true; continue; }
          const k = clamp(-wait[i]! / REGROW);
          state[o] = home[i]! * (1 - k) ** 2.4;
          if (k >= 1) state.fill(0, o, o + STATE); else returning = true;
        }
        if (!returning) flying = [];
        return;
      }
      for (const i of flying) state[i * STATE]! += dt;
      flying = flying.filter((i) => state[i * STATE]! < state[i * STATE + 3]! + 0.6);
      if (!gale) return;
      for (let d = 0; d < digits; d++) {
        const force = pull(gale.at - d);
        // The longer it stays, the more it takes.
        dwell[d] = clamp(dwell[d]! + dt * (force > 0.2 ? 1 : -1), 0, 4);
        if (!force || lost[d]! >= weight[d]!) continue;
        let deepest = 0;
        for (let c = 0; c < COLUMNS; c++) {
          const x = (c + 0.5) / COLUMNS - 0.5 - (gale.at - d);
          deepest = Math.max(deepest, level[d * COLUMNS + c]! += (dt / WEAR) * force * gale.force * (0.62 + 0.38 * Math.exp(-((x / 0.36) ** 2))) * (0.75 + 0.1 * dwell[d]!));
        }
        for (let c = 0; c < COLUMNS; c++) level[d * COLUMNS + c] = Math.max(level[d * COLUMNS + c]!, deepest - SLANT);
      }
      let loose = false;
      for (let i = 0; i < n; i++) {
        const o = i * STATE, p = pieces[i]!;
        if (state[o]) continue;
        if (falls[i]! >= 0) { state[o + 1] = Math.min(1, state[o + 1]! + dt * 4); if ((falls[i]! -= dt) < 0) { loosen(i, gale.shift); loose = true; } continue; }
        const [lo, hi] = span[p.digit]!, across = clamp((p.x - lo) / (hi - lo || 1)) * (COLUMNS - 1), c = Math.min(COLUMNS - 2, Math.floor(across)), k = across - c, base = p.digit * COLUMNS;
        const left = p.yields - (level[base + c]! * (1 - k) + level[base + c + 1]! * k);
        if (left <= 0) { loosen(i, gale.shift); loose = true; } else state[o + 1] = clamp(1 - left / 0.055) * (level[base + c]! > 0 ? 1 : 0);
      }
      since += dt;
      if (loose && since > 0.08) { since = 0; settle(); }
    },
    /** Everything flies back out of the storm to where it was, the lowest pieces first. */
    restore() {
      flying = [];
      for (let i = 0; i < n; i++) {
        const o = i * STATE;
        if (!state[o]) { state[o + 1] = 0; continue; }
        home[i] = Math.min(state[o]!, state[o + 3]! * 0.97); wait[i] = (1 - pieces[i]!.yields) * 0.5 + pieces[i]!.slab[0] * 0.12; state[o] = home[i]!;
        flying.push(i);
      }
      level.fill(0); dwell.fill(0); falls.fill(-1); lost.fill(0);
      returning = flying.length > 0;
    },
  };
}
export type Wear = ReturnType<typeof createWear>;

/* ---------- The hand on the storm ---------- */

/** Where the storm stands and how it leans, each with its speed. Places are in digits. */
export type Haul = { at: number; speed: number; lean: number; sway: number };

/** One step of a heavy thing on a spring. The top of the storm hangs back while it moves, and swings upright after. */
export function haul(h: Haul, to: number, dt: number, held: boolean): Haul {
  let { at, speed, lean, sway } = h;
  for (let left = Math.min(dt, 0.1); left > 1e-6; left -= 1 / 120) {
    const s = Math.min(left, 1 / 120), stiff = held ? 95 : 42;
    speed += ((to - at) * stiff - speed * 2 * Math.sqrt(stiff) * (held ? 0.82 : 0.9)) * s;
    at += speed * s;
    sway += ((clamp(-speed * 0.17, -0.6, 0.6) - lean) * 46 - sway * 5.4) * s;
    lean += sway * s;
  }
  return Math.abs(to - at) + Math.abs(speed) + Math.abs(lean) + Math.abs(sway) < 1e-4 ? { at: to, speed: 0, lean: 0, sway: 0 } : { at, speed, lean, sway };
}

/** The way each digit leaves the page as the reader scrolls on. The styles of the cover say the same. */
export function takeOff(i: number, gone: number, width: number, height: number): [x: number, y: number, turn: number] {
  const far = gone * (0.55 + i * 0.28);
  return [far * (i - 0.7) * 0.74 * width, far * (-0.58 - i * 0.26) * height, (far * (28 + i * 26) * Math.PI) / 180];
}
