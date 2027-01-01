import { describe, expect, it } from "vitest";
import { landing, PIE, sinking } from "../scene/pie";

const steps = Array.from({ length: 401 }, (_, i) => i / 400);

describe.each([1, 0.8, 1.12])("a pie of size %s on its way into the ground", (size) => {
  const top = (g: number) => { const p = sinking(g, size); return p.y + PIE.height * p.size * p.rise; };

  it("stands whole at the start and is gone at the end", () => {
    expect(sinking(0, size)).toEqual({ rise: 1, size, y: 0, solid: 1 });
    expect(sinking(-3, size)).toEqual(sinking(0, size));
    expect(sinking(1, size).solid).toBe(0);
    expect(sinking(4, size)).toEqual(sinking(1, size));
  });

  it("never jumps, and never turns back", () => {
    for (let i = 1; i < steps.length; i++) {
      const a = sinking(steps[i - 1]!, size), b = sinking(steps[i]!, size);
      for (const key of ["rise", "size", "y", "solid"] as const) {
        expect(b[key]).toBeLessThanOrEqual(a[key] + 1e-9);
        expect(a[key] - b[key]).toBeLessThan(0.012);
      }
    }
  });

  it("keeps its upper face over the ground, so the ground never cuts it off while it can be seen", () => {
    for (const g of steps) expect(top(g)).toBeGreaterThan(0.015);
  });
});

it("lands a wedge with weight: faster and faster, then a small give, then still", () => {
  expect(landing(0, 0.5)).toEqual({ y: 0.5, give: 1 });
  expect(landing(1, 0.5).y).toBe(0);
  expect(landing(1, 0.5).give).toBeCloseTo(1, 9);
  const drop = steps.slice(0, 280).map((u) => landing(u, 0.5).y).map((y, i, all) => (i ? all[i - 1]! - y : 0)).slice(1);
  drop.forEach((d, i) => { if (i) expect(d).toBeGreaterThanOrEqual(drop[i - 1]! - 1e-9); });
  const least = Math.min(...steps.map((u) => landing(u, 0.5).give));
  expect(least).toBeGreaterThan(0.93);
  expect(least).toBeLessThan(0.98);
});
