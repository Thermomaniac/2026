import { dice, GRAIN, ORBIT, SEEDS, seeds, type Vortex } from "./vortex.ts";

type Exports = {
  memory: WebAssembly.Memory;
  __wasm_call_ctors?: () => void;
  blood_alloc(bytes: number, align: number): number;
  vortex_orbits(seeds: number, sn: number, clock: number, bendX: number, bendZ: number, out: number, on: number): void;
  vortex_dust(state: number, stn: number, dice: number, dn: number, dt: number, clock: number, spread: number): void;
};

/** The wind, running in Blood. Coins and dust live in its memory and go to the graphics chip from there. */
export async function bloodVortex(source: string | BufferSource, coins: number, grains: number): Promise<Vortex> {
  const bytes = typeof source === "string" ? await fetch(source).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`${source}: ${r.status}`)))) : source;
  const { instance } = await WebAssembly.instantiate(bytes, {});
  const wind = instance.exports as unknown as Exports;
  wind.__wasm_call_ctors?.();

  const reserve = (count: number) => {
    const pointer = wind.blood_alloc(count * 4, 16) >>> 0;
    if (!pointer) throw new Error("The wind ran out of memory.");
    return pointer;
  };
  const born = reserve(coins * SEEDS), places = reserve(coins * ORBIT), state = reserve(grains * GRAIN), rolls = reserve(grains);
  // Nothing is reserved after this, so the memory cannot grow and these views stay good.
  const floats = (pointer: number, count: number) => new Float32Array(wind.memory.buffer as ArrayBuffer, pointer, count);
  floats(born, coins * SEEDS).set(seeds(coins, SEEDS));
  floats(state, grains * GRAIN).fill(0);
  new Uint32Array(wind.memory.buffer as ArrayBuffer, rolls, grains).set(dice(grains));
  const placed = floats(places, coins * ORBIT), moved = floats(state, grains * GRAIN);

  return {
    orbits({ clock, bendX, bendZ }) {
      wind.vortex_orbits(born, coins * SEEDS, clock, bendX, bendZ, places, coins * ORBIT);
      return placed;
    },
    dust(dt, { clock, spread }) {
      wind.vortex_dust(state, grains * GRAIN, rolls, grains, dt, clock, spread);
      return moved;
    },
  };
}
