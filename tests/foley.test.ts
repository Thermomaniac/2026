import { afterEach, expect, test, vi } from "vitest";
import { createFoley, createGate, FOLEY } from "../motion/foley.ts";

test("a sound that comes too soon is left out, and does not hold up another", () => {
  const gate = createGate();
  let heard = 0;
  for (let i = 0; i < 20; i++) if (gate("cascade", i * 25)) heard++;
  expect(heard).toBe(1);
  expect(gate("click", 480)).toBe(true);
  for (let i = 0; i < 10; i++) expect(gate("clink", i * 80)).toBe(true);
});

/** Just enough of Web Audio to see what is started, and what is taken apart again. */
function desk() {
  const sources: { buffer: { url: string } | null; rate: number; gain: number; ended?: () => void; loose: number }[] = [];
  const param = (value: number) => ({ value, setValueAtTime() {}, linearRampToValueAtTime() {}, setTargetAtTime() {}, cancelScheduledValues() {} });
  let loose = 0;
  const node = (more: object) => ({ connect() {}, disconnect() { loose++; }, ...more });
  const gains: { gain: { value: number } }[] = [];
  const ctx = {
    currentTime: 0, sampleRate: 1000, state: "running", resume: async () => {},
    createGain: () => { const made = node({ gain: param(1) }) as never; gains.push(made); return made; },
    createStereoPanner: () => node({ pan: param(0) }),
    createBuffer: (_: number, length: number) => ({ length, copyToChannel() {} }),
    createBufferSource: () => { const made = node({ buffer: null, playbackRate: param(1), onended: null, start() { sources.push(this as never); }, stop() {} }); return made; },
    decodeAudioData: async (bytes: { url: string }) => ({ url: bytes.url, length: 4, sampleRate: 1000, duration: 0.004, getChannelData: () => new Float32Array([0, 0.5, 0.2, 0]) }),
  };
  return { ctx: ctx as unknown as AudioContext, sources: sources as unknown as (AudioBufferSourceNode & { playbackRate: { value: number } })[], gains, loose: () => loose };
}
const serve = (bad = "") => vi.stubGlobal("fetch", async (url: string) => ({ ok: !bad || !url.includes(bad), status: 404, arrayBuffer: async () => ({ url }) }));
const time = (ms: number) => vi.spyOn(performance, "now").mockReturnValue(ms);
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

test("a clip that is missing leaves the others playing", async () => {
  serve("clink");
  const { ctx, sources } = desk(), foley = createFoley(ctx, {} as AudioNode);
  await foley.load();
  foley.play("clink"); expect(sources).toHaveLength(0);
  foley.play("click"); expect(sources).toHaveLength(1);
});

test("what was asked for before the clips are in is not made up for later", async () => {
  serve();
  const { ctx, sources } = desk(), foley = createFoley(ctx, {} as AudioNode), loading = foley.load();
  foley.play("click");
  await loading;
  expect(sources).toHaveLength(0);
});

test("the same coin never rings twice in a row, and no two hits are quite alike", async () => {
  serve();
  const { ctx, sources, gains } = desk(), foley = createFoley(ctx, {} as AudioNode);
  await foley.load();
  for (let i = 0; i < 40; i++) { time(i * 200); foley.play("clink"); sources.at(-1)!.onended?.(new Event("ended")); }
  expect(sources).toHaveLength(40);
  for (const [i, s] of sources.entries()) {
    expect(Math.abs(s.playbackRate.value - 1)).toBeLessThanOrEqual(0.06);
    expect(Math.abs(gains[i]!.gain.value / FOLEY.clink.level - 1)).toBeLessThanOrEqual(0.15);
    if (i) expect(s.buffer).not.toBe(sources[i - 1]!.buffer);
  }
  expect(new Set(sources.map((s) => s.playbackRate.value)).size).toBeGreaterThan(30);
});

test("no more voices than allowed, and every node is let go when its sound ends", async () => {
  serve();
  const { ctx, sources, loose } = desk(), foley = createFoley(ctx, {} as AudioNode);
  await foley.load();
  for (let i = 0; i < 12; i++) { time(i * 100); foley.play("clink"); }
  expect(sources).toHaveLength(FOLEY.clink.voices);
  for (const s of sources) s.onended?.(new Event("ended"));
  expect(loose()).toBe(FOLEY.clink.voices * 3);
  time(5000); foley.play("clink");
  expect(sources).toHaveLength(FOLEY.clink.voices + 1);
});

test("nothing piles up while the browser holds the sound back", async () => {
  serve();
  const { ctx, sources } = desk(), foley = createFoley(ctx, {} as AudioNode);
  await foley.load();
  Object.assign(ctx, { state: "suspended" });
  foley.play("clink");
  expect(sources).toHaveLength(0);
  Object.assign(ctx, { state: "running" });
  foley.play("clink");
  expect(sources).toHaveLength(1);
});
