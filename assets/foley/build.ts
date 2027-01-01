/**
 * Cuts the recordings into the clips in public/foley. Needs macOS for `afconvert`.
 * Download the five WAV files named in README.md into one folder, then: `node assets/foley/build.ts <folder>`
 */
import { execFileSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const from = process.argv[2];
if (!from) throw new Error("Say where the WAV files are.");
type Cut = { file: string; at: number; loud?: number; later?: number };
type Clip = { name: string; long: number; rise: number; fall: number; /** Takes the rumble off, in hertz. */ low: number; /** Takes the edge off. */ high?: number; cuts: Cut[] };

const clink = (at: number, i: number): Clip => ({ name: `clink-${i + 1}`, long: 0.6, rise: 0.002, fall: 0.25, low: 200, cuts: [{ file: "0193", at }] });
const cascade = (at: number, hits: number[], i: number): Clip => ({ name: `cascade-${i + 1}`, long: 1, rise: 0.12, fall: 0.5, low: 220, high: 7000, cuts: [{ file: "0194", at }, ...hits.map((hit, n) => ({ file: "0193", at: hit, loud: 0.4, later: 0.1 + n * 0.17 }))] });
const click = (at: number, i: number): Clip => ({ name: `click-${i + 1}`, long: 0.09, rise: 0.001, fall: 0.04, low: 120, cuts: [{ file: "0321", at }] });
const pencil = (at: number, i: number): Clip => ({ name: `pencil-${i + 1}`, long: 0.56, rise: 0.03, fall: 0.14, low: 300, cuts: [{ file: "0221", at }] });
const CLIPS = [
  ...[5.58, 7.37, 12.12, 18.62, 20.66].map(clink),
  ...([[38.75, [14.85, 23.16, 24.67]], [39.2, [5.58, 20.92, 12.12]], [39.45, [7.5, 24.8, 4.12]]] as const).map(([at, hits], i) => cascade(at, [...hits], i)),
  ...[0.79, 1.26, 1.75, 2.35].map(click),
  { name: "tick-1", long: 0.05, rise: 0.0005, fall: 0.03, low: 200, cuts: [{ file: "2191", at: 0.005 }] },
  ...[25.68, 20.87, 9.8].map(pencil),
];

const files = new Map<string, { rate: number; data: Float64Array }>();
/** The first channel of a WAV file of 16 or 24 bits. */
function read(name: string) {
  const known = files.get(name);
  if (known) return known;
  const b = readFileSync(join(from!, `${name}.wav`));
  let at = 12, rate = 0, channels = 0, bytes = 0;
  while (b.toString("latin1", at, at + 4) !== "data") { if (b.toString("latin1", at, at + 4) === "fmt ") { channels = b.readUInt16LE(at + 10); rate = b.readUInt32LE(at + 12); bytes = b.readUInt16LE(at + 22) / 8; } at += 8 + b.readUInt32LE(at + 4) + (b.readUInt32LE(at + 4) % 2); }
  const start = at + 8, step = channels * bytes, count = Math.floor(Math.min(b.readUInt32LE(at + 4), b.length - start) / step);
  const made = { rate, data: Float64Array.from({ length: count }, (_, i) => b.readIntLE(start + i * step, bytes) / 2 ** (bytes * 8 - 1)) };
  files.set(name, made);
  return made;
}

const work = mkdtempSync(join(tmpdir(), "foley-"));
let total = 0;
for (const { name, long, rise, fall, low, high, cuts } of CLIPS) {
  const { rate } = read(cuts[0]!.file), out = new Float64Array(Math.round(long * rate));
  for (const { file, at, loud = 1, later = 0 } of cuts) {
    const { data } = read(file), start = Math.round((at - 0.006) * rate), shift = Math.round(later * rate);
    for (let i = shift; i < out.length; i++) out[i]! += (data[start + i - shift] ?? 0) * loud;
  }
  // Two gentle filters, one pole each.
  const a = Math.exp((-2 * Math.PI * low) / rate), c = high ? Math.exp((-2 * Math.PI * high) / rate) : 0;
  let slow = 0, soft = 0, top = 0;
  for (let i = 0; i < out.length; i++) { slow = a * slow + (1 - a) * out[i]!; soft = c * soft + (1 - c) * (out[i]! - slow); out[i] = soft; }
  for (let i = 0; i < out.length; i++) { const t = i / rate; out[i]! *= Math.min(1, t / rise) * Math.min(1, (long - t) / fall) ** 1.5; top = Math.max(top, Math.abs(out[i]!)); }
  const wav = Buffer.alloc(44 + out.length * 2);
  wav.write("RIFF", 0); wav.writeUInt32LE(36 + out.length * 2, 4); wav.write("WAVEfmt ", 8); wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(rate, 24); wav.writeUInt32LE(rate * 2, 28); wav.writeUInt16LE(2, 32); wav.writeUInt16LE(16, 34); wav.write("data", 36); wav.writeUInt32LE(out.length * 2, 40);
  out.forEach((v, i) => wav.writeInt16LE(Math.round((v / top) * 0.9 * 32767), 44 + i * 2));
  const draft = join(work, `${name}.wav`), made = new URL(`../../public/foley/${name}.m4a`, import.meta.url).pathname;
  writeFileSync(draft, wav);
  execFileSync("afconvert", ["-f", "m4af", "-d", "aac", "-b", "64000", draft, made]);
  total += readFileSync(made).length;
}
rmSync(work, { recursive: true });
console.log(`${CLIPS.length} clips, ${Math.round(total / 1024)} KB`);
