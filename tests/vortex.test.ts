import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { GRAIN, HEIGHT, ORBIT, typescriptVortex, type Wind } from "../scene/vortex";
import { bloodVortex } from "../scene/vortex-blood";

const COINS = 251, GRAINS = 600;
const wind = (step: number): Wind => ({ clock: 40 + step / 60, bendX: 0.3 * Math.sin(step / 40), bendZ: 0.2 * Math.cos(step / 50), spread: 1 + 0.4 * Math.sin(step / 70) ** 2 });
const largest = (a: Float32Array, b: Float32Array) => a.reduce((worst, v, i) => Math.max(worst, Math.abs(v - b[i]!)), 0);

describe("the wind", () => {
  it("is the same in Blood and in TypeScript", async () => {
    const blood = await bloodVortex(readFileSync("public/vortex.wasm"), COINS, GRAINS), plain = typescriptVortex(COINS, GRAINS);
    for (let step = 0; step < 240; step++) {
      expect(largest(blood.orbits(wind(step)), plain.orbits(wind(step)))).toBeLessThan(1e-4);
      expect(largest(blood.dust(1 / 60, wind(step)), plain.dust(1 / 60, wind(step)))).toBeLessThan(1e-3);
    }
  });

  it("puts each day in the same place at the same time, whatever came before", () => {
    const one = typescriptVortex(COINS, 1), two = typescriptVortex(COINS, 1);
    for (let step = 0; step < 100; step++) one.orbits(wind(step));
    expect(largest(one.orbits(wind(500)), two.orbits(wind(500)))).toBe(0);
  });

  it("turns every day the same way around the core", () => {
    const vortex = typescriptVortex(COINS, 1), still: Wind = { clock: 50, bendX: 0, bendZ: 0, spread: 1 };
    const a = Float32Array.from(vortex.orbits(still)), b = vortex.orbits({ ...still, clock: 50.02 });
    let forward = 0;
    for (let o = 0; o < a.length; o += ORBIT) if (a[o]! * b[o + 2]! - a[o + 2]! * b[o]! > 0) forward++;
    // The core leans, so a few orbits pass on the far side of the origin.
    expect(forward / COINS).toBeGreaterThan(0.9);
  });

  it("keeps dust inside the storm, even after a long frame", () => {
    const vortex = typescriptVortex(1, GRAINS);
    for (let step = 0; step < 600; step++) {
      const grains = vortex.dust(step % 50 ? 1 / 60 : 0.05, wind(step));
      for (let o = 0; o < grains.length; o += GRAIN) {
        expect(Math.hypot(grains[o]!, grains[o + 2]!)).toBeLessThan(6);
        expect(grains[o + 1]!).toBeGreaterThanOrEqual(0);
        expect(grains[o + 1]!).toBeLessThanOrEqual(HEIGHT);
      }
    }
  });
});
