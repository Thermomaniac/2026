/**
 * How every pie comes and goes, as a pure function of the scroll. It sinks into the ground, flattens, draws in a little and
 * fades, all from one number, so scrolling back plays the same thing in reverse. No DOM and no GPU, so it can be tested.
 */
const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const smooth = (v: number) => v * v * (3 - 2 * v);
const mix = (a: number, b: number, k: number) => a + (b - a) * k;

export const PIE = { radius: 1.3, height: 0.42 };

/** Height and size as shares of the whole, `y` from the ground, and how solid it is. The renderer fades its shadow by the same `solid`. */
export type Presence = { rise: number; size: number; y: number; solid: number };

/** The upper face stops just above the ground, where the last of it fades. If it went under, it would go out all at once. */
const SKIN = 0.02;

/** A pie on its way into the ground. `gone` is 0 (it stands) to 1 (nothing is left), and `size` is its size while it stands. */
export function sinking(gone: number, size = 1): Presence {
  const k = smooth(clamp(gone / 0.86)), rise = mix(1, 0.5, k), now = size * mix(1, 0.93, k), top = mix(PIE.height * size, SKIN, k);
  return { rise, size: now, y: gone <= 0 ? 0 : top - PIE.height * now * rise, solid: 1 - smooth(clamp((gone - 0.34) / 0.65)) };
}

/** A wedge coming down from `from` units up. It speeds up as it falls, and gives a little when it lands, as something heavy does. */
export function landing(u: number, from: number): { y: number; give: number } {
  const HIT = 0.72, fall = clamp(u / HIT), after = clamp((u - HIT) / (1 - HIT));
  return { y: from * (1 - fall * fall), give: 1 - 0.06 * Math.sin(after * Math.PI) * (1 - after) };
}
