import { expect, test } from "vitest";
import { crack, stormForce, wind } from "../motion/sound.ts";
import { camera, MOVES, poseAt } from "../scene/journey.ts";
import { createWear, shatter, type Glyph } from "../scene/shred.ts";

const RATE = 16000;
const dice = (seed: number) => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const power = (data: Float32Array, from: number, to: number) => Math.sqrt(data.slice(from, to).reduce((sum, v) => sum + v * v, 0) / (to - from));

test("the wind repeats without a click or a dip, and never clips", () => {
  const noise = wind(RATE, dice(7)), steps = noise.slice(1).map((v, i) => Math.abs(v - noise[i]!));
  expect(Math.max(...noise.map(Math.abs))).toBeLessThan(1);
  expect(Math.abs(noise[0]! - noise.at(-1)!)).toBeLessThan(Math.max(...steps));
  const all = power(noise, 0, noise.length);
  expect(power(noise, 0, RATE / 2)).toBeGreaterThan(all * 0.6); expect(power(noise, 0, RATE / 2)).toBeLessThan(all * 1.5);
});

test("a break starts at once, dies away and ends in silence, and a slab lasts longer than a chip", () => {
  const chip = crack(RATE, 0.1, dice(3)), slab = crack(RATE, 1, dice(3));
  for (const sound of [chip, slab]) {
    expect(sound.every(Number.isFinite)).toBe(true);
    expect(Math.max(...sound.map(Math.abs))).toBeCloseTo(0.9, 1);
    expect(Math.abs(sound.at(-1)!)).toBe(0);
    expect(power(sound, 0, RATE / 20)).toBeGreaterThan(power(sound, Math.floor(sound.length * 0.8), sound.length) * 4);
  }
  expect(slab.length).toBeGreaterThan(chip.length * 2);
});

test("the storm tells how much broke, and is quiet when nothing does", () => {
  const plain: Glyph = { width: 0.85, ink: () => 1 }, pieces = [0, 1, 2, 3].reduce<ReturnType<typeof shatter>>((all, d) => [...all, ...shatter(d, plain, 0.05, all.length)], []), wear = createWear(pieces);
  let heard = 0;
  for (let t = 0; t < 14; t += 1 / 60) { wear.step(1 / 60, { at: 3, force: 1, shift: 0 }); heard += wear.broke; }
  expect(heard).toBeCloseTo(pieces.filter((p) => p.digit === 3).reduce((sum, p) => sum + p.ink, 0), 3);
  wear.step(1 / 60, null); expect(wear.broke).toBe(0);
  wear.restore(); wear.step(1 / 60, null); expect(wear.broke).toBe(0);
});

test("the storm is heard only where the tornado stands", () => {
  expect(stormForce(0, 1)).toBe(0); expect(stormForce(-0.1, 1)).toBe(0); expect(stormForce(0.8, 1)).toBe(0.8);
  for (const wide of [true, false]) {
    const track = camera(wide);
    for (const move of MOVES.slice(1, -1)) for (const k of [0, 0.25, 0.5, 0.75, 1]) expect(stormForce(poseAt(track, move.start + (move.end - move.start) * k).storm, 1)).toBe(0);
    expect(stormForce(poseAt(track, 0).storm, 1)).toBe(1);
  }
});
