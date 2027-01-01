import { describe, expect, it } from "vitest";
import { orbit } from "../components/cover/orbit";

const numbers = (d: string) => d.match(/-?\d+(\.\d+)?/g)!.map(Number);

describe("the drag ring", () => {
  it("leaves room for the word and stays inside its own radius", () => {
    for (const r of [64, 100, 170]) {
      const { left, right } = orbit(r, 46);
      expect(numbers(right)[0]).toBeGreaterThanOrEqual(30.9);
      expect(numbers(left)[0]).toBeCloseTo(-numbers(right)[0]!);
      const tip = numbers(right)[7]!;
      expect(tip).toBeGreaterThan(numbers(right)[0]! + 14);
      expect(tip).toBeLessThan(r);
    }
  });
  it("never draws a broken path, however small the ring", () => {
    for (const d of Object.values(orbit(20, 46))) expect(d).not.toMatch(/NaN|Infinity/);
  });
});
