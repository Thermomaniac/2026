import { describe, expect, it } from "vitest";
import { line, parted, reachOf, ripMeets, slit, when } from "../motion/rip";
import { RIP, SCREENS } from "../scene/journey";

const steps = Array.from({ length: 101 }, (_, i) => i / 100);

describe("the tear between the closing screen and the card studio", () => {
  it("starts shut, ends with both halves out of sight, and never turns back on the way", () => {
    expect(parted(0)).toBe(0);
    expect(slit(0, 0.5)).toBe(0);
    expect(parted(1)).toBe(1);
    for (const p of steps.slice(1)) {
      expect(parted(p)).toBeGreaterThanOrEqual(parted(p - 0.01));
      expect(slit(p, 0.5)).toBeGreaterThanOrEqual(slit(p - 0.01, 0.5));
    }
    // The ragged edge and the white paper fit in the room past the window.
    const reach = reachOf(422, 900);
    for (const x of steps) expect(reach - (900 - 422)).toBeGreaterThan(Math.abs(line(x, 1440)) + 9);
  });

  it("opens in the middle before the halves leave", () => {
    expect(parted(0.04)).toBe(0);
    expect(slit(0.04, 0.5)).toBeGreaterThan(0);
    for (const x of [0, 1]) expect(slit(0.5, x)).toBeCloseTo(0);
  });

  it("knows when the upper edge passes a point", () => {
    for (const p of [0.1, 0.4, 0.75, 1]) expect(when(parted(p))).toBeCloseTo(p);
    const [start, end] = ripMeets({ top: 12, bottom: 66 }, 1000, 900, 900);
    expect(start).toBeGreaterThan(1000 + RIP.from * 900);
    expect(end).toBeGreaterThan(start);
    expect(end).toBeLessThan(1000 + RIP.to * 900);
  });

  it("leaves time to read the last words first and is over when the scene is", () => {
    expect(RIP.from).toBeGreaterThan(1.2);
    expect(RIP.to).toBe(SCREENS.closing);
  });
});
