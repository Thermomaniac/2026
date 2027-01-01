import { describe, expect, it } from "vitest";
import { LEAN, place, REST, sheen, shineGlsl, STOPS, TONES } from "../scene/shine.ts";

/** How much light the stops give at a place, in widths of a digit from the edge. */
const at = (v: number) => {
  const next = STOPS.findIndex(([x]) => x > v);
  if (next <= 0) return STOPS.at(next ? -1 : 0)![1];
  const [a, from] = STOPS[next - 1]!, [b, to] = STOPS[next]!;
  return from + ((to - from) * (v - a)) / (b - a);
};
/** Year widths in heights of a digit: the narrow digits of a phone and the wide ones. */
const WIDTHS = [1.9, 3.52];

describe("the light on the year", () => {
  it("has one crisp edge in front and fades to plain ink behind it", () => {
    expect(STOPS[0]![1]).toBe(0);
    expect(STOPS.at(-1)![1]).toBe(0);
    for (let i = 1; i < STOPS.length; i++) expect(STOPS[i]![0]).toBeGreaterThanOrEqual(STOPS[i - 1]![0]);
    const behind = STOPS.filter(([v], i) => v < 0 || (v === 0 && i < STOPS.findIndex(([x]) => x === 0) + 1)).map(([, much]) => much);
    expect(behind).toEqual([...behind].sort((a, b) => a - b));
    expect(behind.at(-1)).toBeCloseTo(1);
    expect(at(0.01)).toBe(0);
  });

  it("is off the year at both ends of its way", () => {
    for (const width of WIDTHS) {
      const digit = width / 4, first = STOPS[0]![0] * digit, last = STOPS.at(-1)![0] * digit;
      expect(place(0, width) + last).toBeLessThanOrEqual(1e-9);
      expect(place(1, width) + first).toBeGreaterThanOrEqual(width + LEAN - 1e-9);
    }
  });

  it("rests over the joint of two digits, so no digit has it alone", () => {
    for (const width of WIDTHS) {
      const digit = width / 4, light = (x: number) => at((x + 0.5 * LEAN - place(REST, width)) / digit);
      expect(light(digit * 0.9)).toBeGreaterThan(0.1);
      expect(light(digit * 1.1)).toBeGreaterThan(0.3);
      expect(light(digit * 2)).toBe(0);
    }
  });

  it("is written the same way for the page", () => {
    const css = sheen(3.52, 0.69, [0.1, 0.06]);
    expect(css).toMatch(/^linear-gradient\(116\.565deg, /);
    expect(css.match(/color-mix/g)).toHaveLength(STOPS.length);
    expect(css).toContain(TONES.ink.base);
    expect(shineGlsl).not.toMatch(/NaN|undefined/);
  });
});
