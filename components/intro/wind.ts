import type { Outline } from "./digits";

export type Sky = { w: number; h: number; z: number; digits: Outline[]; gap: number };
/** Where the year has to land: its left edge, baseline and em on the page, and the point the ground opens from. */
export type Landing = { x: number; y: number; em: number; eye: [number, number]; rate: number };
export type Wind = { play(ms: number): boolean; leave(to: Landing | null): void };

/**
 * Draws the opening: the year in a funnel of torn strokes that breaks it and puts it together again.
 * This function is sent to the browser as text and may run in a worker, so it can only use what is inside it.
 */
export function wind(canvas: HTMLCanvasElement | OffscreenCanvas, { w, h, z, digits, gap }: Sky): Wind {
  const GROUND = "#071512", PALE = "#e1eae4", MARK = "#a8106f", TAU = Math.PI * 2, { sin, cos, min, max, hypot } = Math;
  const c = canvas.getContext("2d") as CanvasRenderingContext2D;
  canvas.width = Math.round(w * z); canvas.height = Math.round(h * z);

  const clamp = (v: number) => min(1, max(0, v)), ease = (v: number) => (v = clamp(v), v * v * (3 - 2 * v)), out = (v: number) => 1 - (1 - clamp(v)) ** 4;
  const mix = (a: number, b: number, k: number) => a + (b - a) * k;
  /** A fixed random number from 0 to 1 for two whole numbers. */
  const rnd = (a: number, b: number) => { const v = sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };

  // The year in ems from its left edge and baseline. 2, 0, 2, 6.
  const order = [0, 1, 0, 2].map((i) => digits[i]!), tall = 0.68;
  let wide = 0;
  const year = new Path2D(), at = order.map(([step, path]) => { const x = wide; wide += step + gap; year.addPath(new Path2D(path), new DOMMatrix([1 / 2000, 0, 0, 1 / 2000, x, 0])); return x; });
  wide -= gap;

  const flat = w > h, small = ((flat ? 0.4 : 0.6) * w) / wide, half = (small * wide) / 2, cx = w / 2, cy = h * (flat ? 0.53 : 0.5);
  /** The funnel, from the foot at 0 to the cloud at 1. */
  const foot = cy + half * (flat ? 0.95 : 1.6), high = min(half * (flat ? 2 : 3.5), foot - h * 0.03), TILT = 0.2;
  const reach = (v: number) => half * (0.1 + 1.25 * v ** 0.8 + 0.5 * v ** 5), level = (y: number) => clamp((foot - y) / high);

  // Slanted pieces, like slate. Each one is a row, a place in the row, and its corners in ems.
  const SLANT = -0.2, ROWS = 11, pieces: { x: number; y: number; row: number; id: number; quad: number[] }[] = [];
  for (let row = -2; row < ROWS + 3; row++) for (let x = -0.1, i = 0; x < wide; i++) {
    const long = 0.12 + 0.26 * rnd(row, i), y = -tall + (row * tall) / ROWS, deep = tall / ROWS, lean = 0.16 * (rnd(i, row) - 0.25);
    const quad = [x, y + x * SLANT * 0.5, x + long, y + (x + long) * SLANT * 0.5, x + long - lean, y + deep + (x + long) * SLANT * 0.5, x - lean, y + deep + x * SLANT * 0.5];
    pieces.push({ x: x + long / 2, y: y + deep / 2 + (x + long / 2) * SLANT * 0.5, row, id: pieces.length, quad });
    x += long;
  }

  const layer = (typeof OffscreenCanvas === "undefined" ? document.createElement("canvas") : new OffscreenCanvas(1, 1)) as HTMLCanvasElement, m = layer.getContext("2d")!;

  const shape = (on: CanvasRenderingContext2D, points: number[]) => { on.moveTo(points[0]!, points[1]!); for (let i = 2; i < points.length; i += 2) on.lineTo(points[i]!, points[i + 1]!); on.closePath(); };

  /** The funnel leans and sways, more at the top. */
  const axis = (v: number, t: number) => cx + half * (0.16 * sin(v * 3.4 - t * 2.1) * v + 0.1 * (v - 0.35));

  /** A torn stroke that climbs round the funnel, thin at both ends. Only its near or its far side. */
  const stroke = (near: boolean, t: number, v: number, grow: number, from: number, span: number, thick: number, climb: number, rough: number) => {
    const n = 34, side = (i: number) => sin(from + (i / n) * span) > 0 === near; let upper: number[] = [], lower: number[] = [];
    const close = () => { if (upper.length > 2) { for (let i = lower.length - 2; i >= 0; i -= 2) upper.push(lower[i]!, lower[i + 1]!); shape(c, upper); } upper = []; lower = []; };
    for (let i = 0; i <= n; i++) {
      const s = i / n, a = from + s * span, d = sin(a), u = v + climb * (s - 0.5), r = reach(max(0, u)) * grow, y = foot - u * high + r * TILT * d, x = axis(u, t) + r * cos(a);
      const k = thick * sin(Math.PI * s ** 0.55) ** 1.3 * (0.7 + 0.5 * d);
      // One step over the edge, so that the two sides meet.
      if (!side(i) && !side(i - 1) && !side(i + 1)) { close(); continue; }
      upper.push(x, y - k * (1 + rough * (rnd(i, from) - 0.5))); lower.push(x, y + k * (1 + rough * (rnd(from, i) - 0.5)));
    }
    close();
  };

  let now = 0, before = 0, left = -1, to: Landing | null = null;

  const play = (ms: number) => {
    // A frame that took too long does not skip the motion.
    if (before) now += min(0.07, (ms - before) / 1000);
    before = ms;
    const t = now, tick = Math.floor(t * 13), e = left < 0 ? -1 : (t - left) * (to?.rate ?? 1);
    const BEAT = 1.15, born = 0.42, run = t - born - 0.16, beat = Math.floor(run / BEAT), calm = 1 - ease(e / 0.2);

    // The way to the page: a pause, a rush, and a hard stop.
    const fly = to ? (e < 0.06 ? 0 : 1 - (1 - ease((e - 0.06) / 0.4)) ** 2) : 0, em = mix(small, to?.em ?? small, fly) * (1 + 0.06 * (1 - out((t - born) / 0.2)) * (t > born ? 1 : 0));
    const ox = mix(cx - (em * wide) / 2, to?.x ?? 0, fly), oy = mix(cy + (em * tall) / 2, to?.y ?? 0, fly);
    const burst = t < born ? 1 - out(t / born) : 0, blow = ease((e - 0.05) / 0.5);

    c.setTransform(z, 0, 0, z, 0, 0); c.globalCompositeOperation = "source-over";
    c.fillStyle = GROUND; c.fillRect(0, 0, w, h);

    const strokes = (near: boolean) => {
      for (let i = 0; i < 46; i++) {
        const v = ((i * 0.618) % 1) ** 0.9, bold = i % 5 === 0, hot = i === 35, hairs = hot ? 14 : bold ? 7 : 2;
        const grow = (0.9 + 0.3 * rnd(i, 1) ** 2) * (1 + burst * 2.4 + blow * 2.6), turn = rnd(i, 2) * TAU + (t + blow * 0.4) * (6.4 - 3 * v) + burst * 2.5;
        const span = (bold ? 1.5 : 0.9 + 1.2 * rnd(i, 3)) * (0.4 + 0.6 * out(t / 0.5)), thick = half * (bold ? 0.034 : 0.006 + 0.01 * rnd(i, 4)) * (0.45 + 0.9 * v) * (hot ? 0.8 : bold && v > 0.3 && v < 0.62 ? 0.5 : 1) * (1 - 0.7 * blow), climb = 0.07 + 0.1 * rnd(i, 5);
        // A wide stroke cuts what it passes, and keeps a dark edge.
        if (near && bold) { c.beginPath(); c.fillStyle = GROUND; stroke(near, t, v, grow, turn - 0.1, span + 0.3, thick * (hot ? 4 : 2.6), climb, 0.35); c.fill(); }
        c.beginPath(); c.fillStyle = hot ? MARK : near ? (bold ? PALE : "#9db8ae") : bold ? "#2b4b43" : "#48695f";
        stroke(near, t, v, grow, turn, span, thick, climb, 0.35);
        // Loose bristles beside it. They jump with the slow clock, like frames cut by hand.
        for (let j = 0; j < hairs; j++) stroke(near, t, v + (rnd(i * 9 + j, 6) - 0.5) * (hot ? 0.09 : bold ? 0.13 : 0.05), grow, turn - 0.7 * rnd(i * 9 + j, tick) * span, span * (0.5 + rnd(i * 9 + j, 8)), half * (hot ? 0.004 + 0.009 * rnd(j, 10) : 0.0045) * (0.5 + v), climb, 0);
        c.fill();
      }
    };
    // Everything leans into the wind until the year flies home.
    const tip = -0.09 * (1 - fly), scene = () => { c.setTransform(z, 0, 0, z, 0, 0); c.translate(cx, cy); c.rotate(tip); c.translate(-cx, -cy); };
    scene();
    strokes(false);

    // Which pieces are in the air, and where.
    const force = beat < 0 ? 0 : [0.36, 0.62, 0.28, 0.5][beat % 4]!, flying: [typeof pieces[number], number, number, number, number][] = [];
    for (const p of pieces) {
      const k = t < born ? 0.45 + 0.55 * out((t - 0.1 * rnd(p.id, 9)) / (born - 0.1)) : beat < 0 || rnd(p.id, beat) > force ? 1 : clamp((run - beat * BEAT - 0.16 * (1 - p.x / wide) - 0.12 * rnd(p.id, 5)) / 0.84);
      const away = (k < 1 ? ease(k / 0.3) * (1 - ease((k - 0.62) / 0.38)) : 0) * calm;
      if (away < 0.002) continue;
      const hx = ox + p.x * em, hy = oy + p.y * em, r = reach(level(hy)) * (1 + 0.8 * rnd(p.id, 6)), home = Math.acos(max(-1, min(1, (hx - cx) / r))), a = home + ease(k) * TAU;
      flying.push([p, hx + (cx + r * cos(a) - hx) * away, hy + (r * TILT * sin(a) - half * 0.2 * rnd(p.id, 7)) * away, away * (rnd(p.id, 8) - 0.5) * 5 * sin(k * Math.PI), sin(a) * away]);
    }
    const chips = (near: boolean) => {
      for (const [p, x, y, turn, depth] of flying) {
        // Far off it is dim. Close to home it has the colour of the year again.
        if (depth > -0.25 !== near) continue;
        const s = em * (1 + 0.45 * depth), a = cos(turn) * s, b = sin(turn) * s;
        c.save(); c.transform(a, b, -b, a, x, y); c.translate(-p.x, -p.y);
        c.beginPath(); shape(c, p.quad); c.clip(); c.fillStyle = near ? PALE : "#6c8a80"; c.fill(year); c.restore();
      }
    };
    chips(false);

    // The year itself on its own sheet: bands that slip along the grain, holes where pieces left, and scratches.
    const grit = fly ? calm * 0.5 : t < born ? 0 : 0.35 + 0.65 * (beat < 0 ? 0.6 : sin(Math.PI * clamp((run - beat * BEAT) / BEAT)));
    const pad = half * 0.24, lx = Math.floor((ox - pad) * z), ly = Math.floor((oy - tall * em - pad) * z), lw = Math.ceil((wide * em + pad * 2) * z), lh = Math.ceil((tall * em + pad * 2) * z);
    if (layer.width !== lw || layer.height !== lh) { layer.width = lw; layer.height = lh; } else { m.setTransform(1, 0, 0, 1, 0, 0); m.clearRect(0, 0, lw, lh); }
    m.setTransform(em * z, 0, 0, em * z, ox * z - lx, oy * z - ly); m.fillStyle = "#fff"; m.globalCompositeOperation = "source-over";
    if (grit < 0.02) m.fill(year);
    else for (let i = -3; i < 13; i++) {
      const a = -tall + (i * tall) / 10, b = a + tall / 10, tilt = wide * SLANT * 0.5, slip = rnd(i, tick) > 0.55 ? (rnd(i, tick + 99) - 0.5) * 0.12 * grit : 0;
      m.save(); m.beginPath(); shape(m, [-1, a - tilt / wide, wide + 1, a + tilt + tilt / wide, wide + 1, b + tilt + tilt / wide + 0.002, -1, b - tilt / wide + 0.002]); m.clip(); m.translate(slip, slip * SLANT * 0.5); m.fill(year); m.restore();
    }
    m.globalCompositeOperation = "destination-out";
    if (flying.length) { m.beginPath(); for (const [p] of flying) shape(m, p.quad); m.fill(); }
    if (grit > 0.02) {
      m.beginPath();
      for (let i = 0; i < 90; i++) {
        const x = rnd(i, tick) * wide, y = -tall * rnd(i, tick + 7), long = (0.06 + 0.5 * rnd(i, 11) ** 3) * (0.5 + grit), thick = (0.003 + 0.016 * rnd(i, tick + 3) ** 3) * grit;
        shape(m, [x - long, y - long * SLANT * 0.5, x, y - thick, x + long * 0.4, y + long * 0.4 * SLANT * 0.5, x - long * 0.1, y + thick]);
      }
      m.fill();
    }
    m.globalCompositeOperation = "source-in"; m.fillStyle = PALE; m.setTransform(1, 0, 0, 1, 0, 0); m.fillRect(0, 0, lw, lh);
    if (tip) c.drawImage(layer, lx / z, ly / z, lw / z, lh / z); else { c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(layer, lx, ly); scene(); }
    chips(true);
    strokes(true);

    c.setTransform(z, 0, 0, z, 0, 0);

    // The ground is torn open round the eye of the real storm. What is under it is the page, with the same year in the same place.
    if (e > 0.36) {
      const [x, y] = to?.eye ?? [cx, cy], k = clamp((e - 0.36) / 0.58), far = max(hypot(x, y), hypot(w - x, y), hypot(x, h - y), hypot(w - x, h - y)), R = far * 2 * k ** 1.9, spin = k * 2.6, ARMS = 15, n = 12;
      const put = (on: number[], r: number, a: number) => on.push(x + r * cos(a), y + r * 0.9 * sin(a));
      const hole: number[] = [];
      for (let i = 0; i < ARMS; i++) {
        const a = ((i + 0.5 * rnd(i, 13)) / ARMS) * TAU + spin, next = ((i + 1 + 0.5 * rnd((i + 1) % ARMS, 13)) / ARMS) * TAU + spin, long = 0.72 + 0.5 * rnd(i, 12);
        for (let j = 0; j < n * 2; j++) {
          const s = j < n ? j / n : 2 - j / n, r = R * mix(0.55, long, s) * (1 + 0.012 * (rnd(i * 40 + j, tick) - 0.5));
          put(hole, r, mix(j < n ? a : next, a, s) - 1.25 * s ** 0.8);
        }
      }
      c.globalCompositeOperation = "destination-out"; c.beginPath(); shape(c, hole); c.fill(); c.globalCompositeOperation = "source-over";
      // Shreds of the ground go round in the hole, one of them in magenta.
      for (let i = 0; i < 26; i++) {
        const shred: number[] = [], a = rnd(i, 14) * TAU + spin * (1.2 + 0.5 * rnd(i, 15)), q = 0.3 + 0.5 * rnd(i, 16), span = 0.35 + 0.8 * rnd(i, 17), thick = R * (i ? 0.004 + 0.022 * rnd(i, 18) ** 3 : 0.014) * (1 - k);
        for (let j = 0; j <= n * 2; j++) { const s = j < n ? j / n : 2 - j / n; put(shred, R * (q + 0.16 * s) + (j < n ? 1 : -1) * thick * sin(Math.PI * s ** 0.6), a - span * s); }
        c.beginPath(); c.fillStyle = i ? GROUND : MARK; shape(c, shred); c.fill();
      }
      if (k >= 1) { c.clearRect(0, 0, w, h); return false; }
    }
    return true;
  };
  return { play, leave(landing) { to = landing; left = now; } };
}
