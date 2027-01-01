import { afterEach, beforeEach, expect, test, vi } from "vitest";

/** The sound switch on a page without a screen. `heard` lists the clips that start, and `resumed` counts how often the sound is woken. */
async function page(remembered: "on" | "off") {
  vi.resetModules();
  const heard: string[] = [], state = { resumed: 0 }, listeners = new Map<string, (event: unknown) => void>();
  const param = () => ({ value: 0, setTargetAtTime() {}, cancelScheduledValues() {} });
  const node = (more = {}) => ({ connect() {}, disconnect() {}, ...more });
  class AudioContext {
    state = "suspended"; currentTime = 0; sampleRate = 800; destination = node();
    createGain() { return node({ gain: param() }); }
    createStereoPanner() { return node({ pan: param() }); }
    createBiquadFilter() { return node({ frequency: param(), Q: param() }); }
    createDynamicsCompressor() { return node({ threshold: param(), ratio: param(), attack: param(), release: param() }); }
    createBuffer() { return { copyToChannel() {} }; }
    createBufferSource() { const made = { connect() {}, disconnect() {}, playbackRate: param(), buffer: null as null | { url?: string }, start() { if (made.buffer?.url) heard.push(made.buffer.url); }, stop() {} }; return made; }
    async decodeAudioData(bytes: { url: string }) { return { url: bytes.url, sampleRate: 800, getChannelData: () => new Float32Array([1]) }; }
    async resume() { state.resumed++; this.state = "running"; }
    async suspend() { this.state = "suspended"; }
  }
  vi.stubGlobal("AudioContext", AudioContext);
  vi.stubGlobal("window", globalThis);
  vi.stubGlobal("fetch", async (url: string) => ({ ok: true, arrayBuffer: async () => ({ url }) }));
  vi.stubGlobal("localStorage", { getItem: () => remembered, setItem() {} });
  vi.stubGlobal("document", { hidden: false, documentElement: { dataset: { stage: "on" } }, addEventListener() {} });
  vi.stubGlobal("addEventListener", (type: string, run: (event: unknown) => void) => listeners.set(type, run));
  const { sound } = await import("../motion/sound.ts");
  return { sound, heard, state, listeners };
}
const settle = () => vi.advanceTimersByTimeAsync(50);
beforeEach(() => { vi.useFakeTimers(); });
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

test("the button answers with a click, every time it turns sound on", async () => {
  const { sound, heard } = await page("off");
  sound.toggle(); await settle();
  expect(heard).toHaveLength(1);
  sound.toggle(); await vi.advanceTimersByTimeAsync(1000);
  sound.toggle(); await settle();
  expect(heard).toHaveLength(2);
});

test("sound that comes back by itself does not click for no reason", async () => {
  const { sound, heard, listeners } = await page("on");
  sound.recall(new AbortController().signal);
  listeners.get("keydown")!({ key: "a", target: null }); await settle();
  expect(sound.on).toBe(true);
  expect(heard).toHaveLength(0);
});

test("a stage that starts again wakes sound that was on", async () => {
  const { sound, state } = await page("off");
  sound.toggle(); await settle();
  const before = state.resumed;
  sound.recall(new AbortController().signal);
  expect(state.resumed).toBe(before + 1);
});
