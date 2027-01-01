import { expect, test } from "vitest";
import { CORNER, createWear, haul, pull, shatter, STATE, takeOff, WEAR, yearMesh, type Gale, type Glyph } from "../scene/shred.ts";

/** Four plain slabs with a hole in each, so there is something that can hang loose. */
const slab: Glyph = { width: 0.85, ink: (x0, y0, x1, y1) => (x1 < 0 || y1 < 0 || x0 > 0.85 || y0 > 1 || (x0 > 0.3 && x1 < 0.55 && y0 > 0.2 && y1 < 0.5) ? 0 : 1) };
const cut = () => { let all: ReturnType<typeof shatter> = []; for (let d = 0; d < 4; d++) all = [...all, ...shatter(d, slab, 0.05, all.length)]; return all; };
const area = (c: number[]) => { let a = 0; for (let i = 0; i < c.length; i += 2) a += c[i]! * c[(i + 3) % c.length]! - c[(i + 2) % c.length]! * c[i + 1]!; return Math.abs(a) / 2; };
const over: Gale = { at: 3, force: 1, shift: 0 };
const run = (wear: ReturnType<typeof createWear>, seconds: number, gale: Gale | null, each = () => {}) => { for (let t = 0; t < seconds; t += 1 / 60) { wear.step(1 / 60, gale); each(); } };

test("the pieces fill a digit without gaps or overlap, and differ in size", () => {
  const wide: Glyph = { width: 0.85, ink: () => 1 }, pieces = shatter(0, wide, 0.05);
  for (let i = 0; i < 400; i++) {
    const x = 0.85 * ((i * 0.618) % 1), y = (i + 0.5) / 400;
    const inside = pieces.filter(({ corners: c }) => { let sign = 0; for (let k = 0; k < c.length; k += 2) { const s = (c[(k + 2) % c.length]! - c[k]!) * (y - c[k + 1]!) - (c[(k + 3) % c.length]! - c[k + 1]!) * (x - c[k]!); if (sign && Math.sign(s) !== sign) return false; sign ||= Math.sign(s); } return true; });
    expect(inside).toHaveLength(1);
  }
  const sizes = pieces.map((p) => area(p.corners)).sort((a, b) => a - b);
  expect(sizes[Math.floor(sizes.length * 0.9)]! / sizes[Math.floor(sizes.length * 0.1)]!).toBeGreaterThan(5);
});

test("neighbours know each other, and the mesh names every piece", () => {
  const pieces = cut();
  pieces.forEach((p, i) => { for (const j of p.near) { expect(pieces[j]!.digit).toBe(p.digit); expect(pieces[j]!.near).toContain(i); } });
  const mesh = yearMesh(pieces, [slab, slab, slab, slab], 4);
  expect(mesh.spans).toHaveLength(pieces.length);
  expect(Math.max(...mesh.parts)).toBeLessThan(mesh.data.length / CORNER);
  expect(mesh.data.every(Number.isFinite)).toBe(true);
});

test("a resting storm takes the last digit from the top down in about ten seconds, and nothing else", () => {
  const pieces = cut(), wear = createWear(pieces);
  const middle = (from: number) => { const gone = pieces.filter((p, i) => p.digit === 3 && wear.state[i * STATE]).map((p) => p.y).slice(from); return gone.reduce((a, b) => a + b, 0) / gone.length; };
  run(wear, 2.5, over); const early = middle(0);
  expect(early).toBeLessThan(0.3); expect(wear.gone(3)).toBeGreaterThan(0.05); expect(wear.gone(3)).toBeLessThan(0.45);
  run(wear, WEAR * 0.35, over); expect(middle(0)).toBeGreaterThan(early); expect(wear.gone(3)).toBeLessThan(0.9);
  run(wear, 12 - 2.5 - WEAR * 0.35, over); expect(wear.gone(3)).toBe(1);
  expect([0, 1, 2].map((d) => wear.gone(d))).toEqual([0, 0, 0]);
  run(wear, 5, over); expect(wear.flying).toHaveLength(0); expect(wear.gone(3)).toBe(1);
});

test("a sliver at the rim holds on as long as its neighbours do", () => {
  const thin: Glyph = { width: 0.85, ink: (x0, _y0, x1) => (x1 > 0.8 ? 0.02 : x0 < 0 ? 0.05 : 1) }, pieces = [0, 1, 2, 3].reduce<ReturnType<typeof shatter>>((all, d) => [...all, ...shatter(d, thin, 0.05, all.length)], []), wear = createWear(pieces);
  run(wear, 3, over);
  expect(pieces.some((p, i) => p.digit < 3 && wear.state[i * STATE])).toBe(false);
});

test("the edge is never flat", () => {
  const pieces = cut(), wear = createWear(pieces);
  run(wear, 4, over);
  const top = Array.from({ length: 12 }, (_, c) => Math.min(...pieces.filter((p, i) => p.digit === 3 && !wear.state[i * STATE] && Math.abs(p.x - (c + 0.5) * 0.07) < 0.05).map((p) => p.y)));
  expect(Math.max(...top) - Math.min(...top)).toBeGreaterThan(0.08);
});

test("a held storm works faster, and a passing one leaves only a scar", () => {
  const rest = createWear(cut()), held = createWear(cut()), pass = createWear(cut());
  run(rest, 3, { ...over, at: 1 }); run(held, 3, { at: 1, force: 1.8, shift: 0 });
  expect(held.gone(1)).toBeGreaterThan(rest.gone(1) * 1.4);
  let t = 0; run(pass, 1.2, over, () => { t++; }); for (let at = 3; at > 0; at -= 0.05) pass.step(1 / 60, { at, force: 2, shift: 0 });
  expect(pass.gone(2)).toBeLessThan(0.3); expect(pull(1)).toBe(0); expect(pull(0.1)).toBe(1);
});

test("damage waits while the cover is away, and Restore brings every piece home", () => {
  const wear = createWear(cut());
  run(wear, 5, over); const gone = wear.gone(3);
  run(wear, 6, null); expect(wear.gone(3)).toBe(gone);
  wear.restore(); expect(wear.returning).toBe(true);
  run(wear, 2, null); expect(wear.returning).toBe(false); expect(wear.state.every((v) => v === 0)).toBe(true); expect(wear.gone(3)).toBe(0);
});

test("the storm is heavy: it lags, leans back, and settles upright where it was put", () => {
  let h = { at: 3, speed: 0, lean: 0, sway: 0 }, least = 0, most = 0;
  h = haul(h, 0, 1 / 60, true); expect(h.at).toBeGreaterThan(2.9);
  for (let i = 0; i < 40; i++) { h = haul(h, 0, 1 / 60, true); most = Math.max(most, h.lean); }
  expect(most).toBeGreaterThan(0.2);
  for (let i = 0; i < 240; i++) { h = haul(h, 0, 1 / 60, false); least = Math.min(least, h.lean); }
  expect(h.at).toBeCloseTo(0, 2); expect(h.lean).toBeCloseTo(0, 2); expect(least).toBeGreaterThan(-0.3);
});

test("a digit at rest has not moved", () => { expect(takeOff(2, 0, 1440, 900).map(Math.abs)).toEqual([0, 0, 0]); });
