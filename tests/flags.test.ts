import { existsSync, statSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { facing, fall, FLAGS, STILL, TOUCH } from "../scene/flags.ts";

/** Turns a direction on the coin into one on the screen: right, up, towards the reader. */
const seen = (time: number, from: 1 | -1, [x, y, z]: [number, number, number]) => {
  const [qx, qy, qz, w] = facing(fall(time, from, 0).turn), tx = qy * z - qz * y + w * x, ty = qz * x - qx * z + w * y, tz = qx * y - qy * x + w * z;
  return [x + 2 * (qy * tz - qz * ty), y + 2 * (qz * tx - qx * tz), z + 2 * (qx * ty - qy * tx)] as const;
};

describe("flag coins", () => {
  it.each([1, -1] as const)("come to rest face up, upright and not mirrored, from side %i", (from) => {
    for (const time of [STILL, STILL + 5]) {
      expect(seen(time, from, [0, 1, 0])[2]).toBeGreaterThan(0.85);
      expect(seen(time, from, [0, 0, -1])[1]).toBeGreaterThan(0.85);
      expect(seen(time, from, [1, 0, 0])[0]).toBeGreaterThan(0.95);
      expect(fall(time, from, 0)).toMatchObject({ size: 1, lift: 0 });
      expect(Math.hypot(fall(time, from, 0).x, fall(time, from, 0).y)).toBe(0);
    }
  });

  it("never jump, not even where they touch the page", () => {
    for (let t = 0.01; t < STILL + 0.1; t += 0.002) {
      const a = fall(t, 1, 0), b = fall(t + 0.002, 1, 0);
      expect(Math.hypot(a.x - b.x, a.y - b.y, a.lift - b.lift)).toBeLessThan(0.06);
      expect(Math.abs(a.turn.reduce((sum, v, i) => sum + v * b.turn[i]!, 0))).toBeGreaterThan(0.999);
    }
    expect(fall(TOUCH, 1, 0).lift).toBeLessThan(0.6);
  });

  it("have a small picture each for the plain page", () => {
    for (const id of FLAGS) {
      const file = new URL(`../public/flags/${id}.webp`, import.meta.url);
      expect(existsSync(file) && statSync(file).size).toBeLessThan(14 * 1024);
    }
  });
});
