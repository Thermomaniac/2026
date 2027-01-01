/**
 * Bakes assets/tornado/tornado.glb into public/storm.png, a small map of the funnel by angle and height.
 * The left half is the smooth radius, the right half is the folds that stand out from it. The foot is the top row.
 * Run with `node scripts/bake-storm.ts`. It also prints the centre line, which scene/vortex.ts follows.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { crc32, deflateSync } from "node:zlib";

const WIDTH = 160, ROWS = 128, TALL = 0.952, TAU = Math.PI * 2;
/** Folds are stored as plus or minus this share of the height. */
const FOLD = 0.035, WIDEST = 0.5;

const file = readFileSync(new URL("../assets/tornado/tornado.glb", import.meta.url));
const jsonLength = file.readUInt32LE(12), json = JSON.parse(file.toString("utf8", 20, 20 + jsonLength));
const body = file.subarray(20 + jsonLength + 8), part = json.meshes[0].primitives[0];
const read = (id: number, Kind: typeof Float32Array | typeof Uint32Array, each: number) => {
  const a = json.accessors[id], v = json.bufferViews[a.bufferView], from = (v.byteOffset ?? 0) + (a.byteOffset ?? 0);
  return new Kind(body.buffer.slice(body.byteOffset + from, body.byteOffset + from + a.count * each * 4));
};
const points = read(part.attributes.POSITION, Float32Array, 3), corners = read(part.indices, Uint32Array, 1);

// Cut the mesh at every row.
const cuts: number[][] = Array.from({ length: ROWS }, () => []);
for (let i = 0; i < corners.length; i += 3) {
  const p = [0, 1, 2].map((k) => { const o = corners[i + k]! * 3; return [points[o]!, points[o + 1]!, points[o + 2]!] as const; });
  const low = Math.min(...p.map((v) => v[1])), high = Math.max(...p.map((v) => v[1]));
  for (let row = Math.max(0, Math.ceil((low / TALL) * ROWS - 0.5)); row < ROWS && ((row + 0.5) / ROWS) * TALL < high; row++) {
    const y = ((row + 0.5) / ROWS) * TALL, ends: number[] = [];
    for (let k = 0; k < 3; k++) {
      const a = p[k]!, b = p[(k + 1) % 3]!;
      if ((a[1] <= y) === (b[1] <= y)) continue;
      const f = (y - a[1]) / (b[1] - a[1]);
      // Same direction every time, so the signed area works out.
      const at = [a[0] + (b[0] - a[0]) * f, a[2] + (b[2] - a[2]) * f];
      if (a[1] <= y) ends.unshift(...at); else ends.push(...at);
    }
    if (ends.length === 4) cuts[row]!.push(...ends);
  }
}

const blur = (list: number[], size: number) => list.map((_, i) => {
  let sum = 0, weight = 0;
  for (let d = -3 * size; d <= 3 * size; d++) { const w = Math.exp(-(d * d) / (2 * size * size)); sum += w * list[Math.min(list.length - 1, Math.max(0, i + d))]!; weight += w; }
  return sum / weight;
});
const spine = cuts.map((s) => {
  let area = 0, x = 0, z = 0;
  for (let i = 0; i < s.length; i += 4) {
    const c = s[i]! * s[i + 3]! - s[i + 2]! * s[i + 1]!;
    area += c; x += (s[i]! + s[i + 2]!) * c; z += (s[i + 1]! + s[i + 3]!) * c;
  }
  return [x / (3 * area), z / (3 * area)];
});
const held = Math.floor(ROWS * 0.92);
const line = [0, 1].map((k) => blur(spine.map((_, row) => spine[Math.min(row, held)]![k]!), 3));

// The outermost surface along every angle.
const radius = cuts.map((s, row) => {
  const out = new Float64Array(WIDTH), cx = line[0]![row]!, cz = line[1]![row]!;
  for (let i = 0; i < s.length; i += 4) {
    const ax = s[i]! - cx, az = s[i + 1]! - cz, bx = s[i + 2]! - cx, bz = s[i + 3]! - cz;
    let a = Math.atan2(az, ax), b = Math.atan2(bz, bx);
    if (b < a) [a, b] = [b, a];
    if (b - a > Math.PI) [a, b] = [b, a + TAU];
    for (let c = Math.ceil((a / TAU) * WIDTH); c <= (b / TAU) * WIDTH; c++) {
      const t = (c / WIDTH) * TAU, dx = Math.cos(t), dz = Math.sin(t), ex = bx - ax, ez = bz - az;
      const r = (ax * ez - az * ex) / (dx * ez - dz * ex), col = ((c % WIDTH) + WIDTH) % WIDTH;
      if (r > out[col]!) out[col] = r;
    }
  }
  return out;
});
// Gaps in the cap borrow from their neighbours, and the sculpture's foot gives way to the trunk above it.
for (const row of radius) {
  const mean = row.reduce((a, b) => a + b, 0) / Math.max(1, row.filter((v) => v > 0).length);
  for (let c = 0; c < WIDTH; c++) if (row[c]! < mean * 0.35) row[c] = mean * 0.7;
}
const trunk = Math.round(ROWS * 0.1);
for (let row = 0; row < trunk; row++) for (let c = 0; c < WIDTH; c++) radius[row]![c] = radius[trunk]![(c + WIDTH - Math.round((trunk - row) * 0.9)) % WIDTH]! * (0.8 + 0.2 * (row / trunk));

const at = (row: number, c: number) => radius[Math.min(ROWS - 1, Math.max(0, row))]![(c + WIDTH) % WIDTH]!;
const near = (row: number, c: number, dy: number, dc: number) => { let s = 0; for (let y = -dy; y <= dy; y++) for (let x = -dc; x <= dc; x++) s += at(row + y, c + x); return s / ((2 * dy + 1) * (2 * dc + 1)); };
const stride = WIDTH * 2 + 1, pixels = Buffer.alloc(stride * ROWS);
const byte = (v: number) => Math.round(Math.min(1, Math.max(0, v)) * 255);
for (let row = 0; row < ROWS; row++) for (let c = 0; c < WIDTH; c++) {
  // The cap is broken lumps, so only its outline is kept. Noise makes its billows.
  const wide = near(row, c, 6, 8) / TALL, cap = Math.min(1, Math.max(0, (0.76 - row / ROWS) / 0.1));
  const fold = (at(row, c) / TALL - wide) * cap;
  pixels[row * stride + 1 + c] = byte(wide / WIDEST);
  pixels[row * stride + 1 + WIDTH + c] = byte(fold / FOLD / 2 + 0.5);
}

const chunk = (name: string, data: Buffer) => {
  const all = Buffer.concat([Buffer.from(name), data]), out = Buffer.alloc(all.length + 8);
  out.writeUInt32BE(data.length, 0); all.copy(out, 4); out.writeUInt32BE(crc32(all) >>> 0, all.length + 4);
  return out;
};
const head = Buffer.alloc(13);
head.writeUInt32BE(WIDTH * 2, 0); head.writeUInt32BE(ROWS, 4); head[8] = 8;
// Each row is stored as the change from the row above, which packs far smaller.
const packed = Buffer.alloc(pixels.length);
for (let row = 0; row < ROWS; row++) { packed[row * stride] = 2; for (let i = 1; i < stride; i++) packed[row * stride + i] = pixels[row * stride + i]! - (row ? pixels[(row - 1) * stride + i]! : 0); }
const png = Buffer.concat([Buffer.from("89504e470d0a1a0a", "hex"), chunk("IHDR", head), chunk("IDAT", deflateSync(packed, { level: 9 })), chunk("IEND", Buffer.alloc(0))]);
writeFileSync(new URL("../public/storm.png", import.meta.url), png);
console.log(`storm.png ${png.length} bytes`);
for (let row = 4; row < ROWS; row += 8) {
  const mean = radius[row]!.reduce((a, b) => a + b, 0) / WIDTH;
  console.log(((row + 0.5) / ROWS).toFixed(3), (line[0]![row]! / TALL).toFixed(3), (line[1]![row]! / TALL).toFixed(3), (mean / TALL).toFixed(3));
}
