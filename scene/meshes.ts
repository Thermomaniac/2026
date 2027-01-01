import { PIE } from "./journey.ts";

export type Mesh = { data: Float32Array<ArrayBuffer>; indices: Uint32Array<ArrayBuffer>; /** Numbers per point, in groups. */ groups: number[] };

const rad = (degrees: number) => (degrees * Math.PI) / 180;

/**
 * The profile of a coin and of a tile, ring by ring from the middle of the top to the middle of the bottom.
 * scale, share of the bevel cut away, height (2 to 3 counts bevels down from the top, 5 is the recess), angle of the surface.
 */
function profile(dish: number): [coin: number[], tile: number[]][] {
  const field = 5, lip = dish + (1 - dish) * 0.25;
  const top: [number[], number[]][] = [
    [[0, 1, field, 90], [0, 1, field, 90]],
    [[dish, 1, field, 90], [0.8, 1, 1, 90]],
    [[dish, 1, field, 140], [0.8, 1, 1, 90]],
    [[lip, 1, 1, 140], [0.85, 1, 1, 90]],
    [[lip, 1, 1, 90], [0.85, 1, 1, 90]],
  ];
  for (const degrees of [90, 64, 40, 18, 0]) {
    const a = rad(degrees), ring = [1, 1 - Math.cos(a), 2 + 1 - Math.sin(a), degrees];
    top.push([ring, ring]);
  }
  const under = top.map((pair) => pair.map(([scale, cut, height, degrees]) => [scale!, cut!, -height!, -degrees!]) as [number[], number[]]).reverse();
  return [...top, ...under];
}

/** One piece, whose size, corners and coin or tile form come from the instance. `dish` is where the rim of a coin begins, as a share of its radius. */
export function pieceMesh(sides: number, dish = 0.8): Mesh {
  const rings = profile(dish), data: number[] = [], indices: number[] = [];
  rings.forEach(([coin, tile], r) => {
    for (let s = 0; s < sides; s++) {
      const q = ((s + 0.5) / sides) * Math.PI * 2;
      data.push(Math.cos(q), Math.sin(q), coin[0]!, coin[1]!, coin[2]!, rad(coin[3]!), tile[0]!, tile[1]!, tile[2]!, rad(tile[3]!));
      if (r === rings.length - 1) continue;
      const n = (s + 1) % sides, o = r * sides;
      indices.push(o + s, o + n, o + sides + s, o + n, o + sides + n, o + sides + s);
    }
  });
  return { data: new Float32Array(data), indices: new Uint32Array(indices), groups: [2, 4, 4] };
}

/** A slice of a great coin: raised rim, round edges, and a narrow gap to its neighbours. */
export function sliceMesh(from: number, to: number): Mesh {
  const { radius, height } = PIE, span = to - from;
  const bevel = Math.min(0.03, span * 0.1), inset = bevel + 0.006, rim = 0.022;
  const outer = radius - bevel, inner = Math.max(0.165, Math.min(inset / Math.sin(Math.min(span, Math.PI) / 2), outer * 0.7));
  const radii = [inner, ...[0.3, 0.5, 0.7].map((v) => v * radius).filter((v) => v > inner * 1.1), radius * 0.895, radius * 0.915, outer];
  const topAt = (r: number) => height - (r < radius * 0.9 ? rim : 0);
  const off = (r: number) => Math.asin(Math.min(1, inset / r));
  const data: number[] = [], indices: number[] = [];
  const point = (x: number, y: number, z: number, nx: number, ny: number, nz: number) => data.push(x, y, z, nx, ny, nz) / 6 - 1;

  // The face.
  const across = Math.max(2, Math.ceil(span / 0.045));
  let last: number[] = [];
  for (const r of radii) {
    const a0 = from + off(r), a1 = to - off(r), row: number[] = [];
    for (let i = 0; i <= across; i++) { const a = a0 + ((a1 - a0) * i) / across; row.push(point(Math.cos(a) * r, topAt(r), Math.sin(a) * r, 0, 1, 0)); }
    for (let i = 0; last.length && i < across; i++) indices.push(last[i]!, last[i + 1]!, row[i]!, last[i + 1]!, row[i + 1]!, row[i]!);
    last = row;
  }

  // The walls: walk the outline once, and round it over from top to bottom at every step.
  const path: { r: number; a: number; n: number }[] = [];
  const left = from - Math.PI / 2, right = to + Math.PI / 2;
  for (const r of radii) path.push({ r, a: from + off(r), n: left });
  for (let i = 1; i < 5; i++) path.push({ r: outer, a: from + off(outer), n: left + ((from + off(outer) - left) * i) / 5 });
  for (let i = 0; i <= across; i++) { const a = from + off(outer) + ((span - 2 * off(outer)) * i) / across; path.push({ r: outer, a, n: a }); }
  for (let i = 1; i < 5; i++) path.push({ r: outer, a: to - off(outer), n: to - off(outer) + ((right - to + off(outer)) * i) / 5 });
  for (const r of [...radii].reverse()) path.push({ r, a: to - off(r), n: right });
  for (let i = 1; i < 6; i++) path.push({ r: inner, a: to - off(inner) - (span - 2 * off(inner)) * (i / 6), n: right + ((left + Math.PI * 2 - right) * i) / 6 });
  const bends = [90, 60, 30, 0, 0];
  const start = data.length / 6;
  path.forEach(({ r, a, n }) => bends.forEach((degrees, k) => {
    const b = rad(degrees), nx = Math.cos(n), nz = Math.sin(n), out = Math.cos(b) * bevel;
    point(Math.cos(a) * r + nx * out, k === 4 ? 0 : topAt(r) - bevel + Math.sin(b) * bevel, Math.sin(a) * r + nz * out, nx * Math.cos(b), Math.sin(b), nz * Math.cos(b));
  }));
  const each = bends.length;
  for (let i = 0; i < path.length; i++) for (let k = 0; k < each - 1; k++) {
    const o = start + i * each + k, p = start + ((i + 1) % path.length) * each + k;
    indices.push(o, p, o + 1, p, p + 1, o + 1);
  }
  return { data: new Float32Array(data), indices: new Uint32Array(indices), groups: [3, 3] };
}
