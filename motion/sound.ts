import { createFoley, type Foley } from "./foley.ts";

/**
 * Everything that can be heard, and whether it may be. The storm is made live: wind is noise through filters that follow
 * the real storm, and every crack is made from small impacts and played when a piece of the year really lets go. Coins,
 * clicks and the pencil are recordings, see foley.ts. They share one limiter and one switch. Off until the reader asks.
 */

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
type Roll = () => number;

/** Seconds of wind before it repeats, and how long its end runs over into its start. */
const LOOP = 7, SEAM = 0.5;
/** How loud everything is together. */
const VOLUME = 0.7;
/** The least time between two cracks, in seconds. What breaks in between makes the next one bigger. */
const APART = 0.07;

/** Noise that is as loud in every octave, and repeats without a click. */
export function wind(rate: number, roll: Roll = Math.random): Float32Array<ArrayBuffer> {
  const long = Math.round(rate * LOOP), seam = Math.round(rate * SEAM), raw = new Float32Array(long + seam), out = new Float32Array(long);
  let a = 0, b = 0, c = 0;
  for (let i = 0; i < raw.length; i++) {
    const white = roll() * 2 - 1;
    a = 0.99765 * a + white * 0.099046; b = 0.963 * b + white * 0.2965164; c = 0.57 * c + white * 1.0526913;
    raw[i] = (a + b + c + white * 0.1848) * 0.12;
  }
  for (let i = 0; i < long; i++) { const k = i < seam ? i / seam : 1; out[i] = raw[i]! * Math.sqrt(k) + (k < 1 ? raw[long + i]! * Math.sqrt(1 - k) : 0); }
  return out;
}

/** Something hard that breaks: one snap, then splinters that come slower and softer. `heavy` is 0 for a chip, 1 for a slab. */
export function crack(rate: number, heavy: number, roll: Roll = Math.random): Float32Array<ArrayBuffer> {
  const long = 0.28 + heavy * 0.75, out = new Float32Array(Math.round(rate * long)), hits = Math.round(9 + heavy * 46);
  for (let h = 0; h < hits; h++) {
    const at = h ? long * 0.72 * roll() ** 2.3 : 0, loud = (h ? 0.5 * roll() ** 1.6 * (1 - at / long) : 1) * (roll() < 0.5 ? -1 : 1);
    // A hit rings at a few tones that do not belong together, as stone does. Large pieces ring lower and longer.
    const tones = [0, 1, 2].map(() => (260 + 3600 * roll() ** 1.7) * (1 - heavy * 0.45)), fade = 0.003 + (0.006 + heavy * 0.016) * roll(), from = Math.round(at * rate), span = Math.min(out.length - from, Math.round(fade * 7 * rate));
    for (let i = 0; i < span; i++) {
      const t = i / rate, body = tones.reduce((sum, f, n) => sum + Math.sin(6.2832 * f * t) / (n + 1.5), 0), grit = (roll() * 2 - 1) * Math.exp(-t / (fade * 0.35));
      out[from + i]! += loud * Math.exp(-t / fade) * (body * 0.5 + grit * 0.9);
    }
  }
  if (heavy > 0.4) for (let i = 0; i < out.length; i++) { const t = i / rate; out[i]! += heavy * 0.8 * Math.sin(6.2832 * (44 * t + 2.6 * (1 - Math.exp(-t * 16)))) * Math.exp(-t * 11) * Math.min(1, t * 300); }
  let top = 0;
  for (const v of out) top = Math.max(top, Math.abs(v));
  const end = Math.round(rate * 0.02);
  for (let i = 0; i < out.length; i++) out[i]! *= (0.9 / (top || 1)) * Math.min(1, (out.length - 1 - i) / end);
  return out;
}

/** How much storm there is to hear. Only the tornado counts, never the wind that carries one chart into the next. */
export const stormForce = (storm: number, wound: number) => clamp(storm * wound);

export type Gale = {
  /** How much storm there is, 0 to 1. */
  force: number;
  /** How hard it is driven by the scroll or the hand, 0 to 1. */
  rush: number;
  /** Where it stands, -1 at the left edge to 1 at the right. */
  x: number;
  /** The turning of the funnel, in radians. */
  turn: number;
};

function createStorm(ctx: AudioContext) {
  const buffer = (data: Float32Array<ArrayBuffer>) => { const made = ctx.createBuffer(1, data.length, ctx.sampleRate); made.copyToChannel(data, 0); return made; };
  const gain = (value: number, to: AudioNode) => { const node = ctx.createGain(); node.gain.value = value; node.connect(to); return node; };
  const filter = (type: BiquadFilterType, frequency: number, q: number, to: AudioNode) => { const node = ctx.createBiquadFilter(); node.type = type; node.frequency.value = frequency; node.Q.value = q; node.connect(to); return node; };

  const out = gain(0, ctx.destination), limit = ctx.createDynamicsCompressor();
  limit.threshold.value = -8; limit.ratio.value = 12; limit.attack.value = 0.004; limit.release.value = 0.2; limit.connect(out);
  // The wind stays well under the breaks, the coins and the clicks, so they are heard over it.
  const air = gain(0.26, limit), pan = ctx.createStereoPanner(); pan.connect(air);
  // Small speakers have no lows, so the body carries the storm there and the rumble is only felt on large ones.
  const rumble = gain(0, air), body = gain(0, pan), howl = gain(0, pan), grit = gain(0, pan);
  const low = filter("lowpass", 120, 0.6, rumble), mid = filter("bandpass", 340, 0.55, body), first = filter("bandpass", 520, 11, howl), second = filter("bandpass", 790, 15, howl), high = filter("highpass", 2600, 0.4, grit);
  const noise = buffer(wind(ctx.sampleRate));
  // Two readings of the same noise at different speeds never line up, so the loop cannot be heard.
  for (const [speed, offset, ends] of [[1, 0, [mid, high]], [0.81, 3.1, [low, first, second]]] as const) {
    const source = ctx.createBufferSource(); source.buffer = noise; source.loop = true; source.playbackRate.value = speed;
    for (const end of ends) source.connect(end);
    source.start(0, offset);
  }
  const chips = Array.from({ length: 6 }, () => buffer(crack(ctx.sampleRate, 0.1))), slabs = Array.from({ length: 4 }, () => buffer(crack(ctx.sampleRate, 1)));
  let broken = 0, next = 0;

  return {
    /** Where every other sound goes in, so the limiter and the switch hold for it too. */
    input: limit as AudioNode,
    fade(to: number, seconds: number) { out.gain.cancelScheduledValues(ctx.currentTime); out.gain.setTargetAtTime(to * VOLUME, ctx.currentTime, seconds / 3); },
    blow({ force, rush, x, turn }: Gale) {
      const now = ctx.currentTime, set = (param: AudioParam, value: number, lag = 0.14) => param.setTargetAtTime(value, now, lag);
      // Gusts come and go at their own pace. Once a turn the thick side of the funnel passes the reader.
      const gust = 0.72 + 0.2 * Math.sin(now * 0.43) + 0.12 * Math.sin(now * 1.07 + 2), near = 0.5 + 0.5 * Math.sin(turn), hard = clamp(gust * 0.55 + rush * 0.7), f = force ** 0.8;
      set(rumble.gain, f * (1.1 + hard * 0.9)); set(body.gain, f * (0.5 + hard * 0.75 + near * 0.14)); set(howl.gain, f * (0.25 + hard * 1.5)); set(grit.gain, f * (0.05 + hard * 0.12 + near * 0.06));
      set(mid.frequency, 240 + hard * 420 + near * 60); set(first.frequency, 380 + hard * 340 + 50 * Math.sin(now * 0.9), 0.3); set(second.frequency, 620 + hard * 520 + 80 * Math.sin(now * 0.61 + 1), 0.3);
      set(pan.pan, clamp(x, -1, 1) * 0.6);
    },
    /** `ink` is how much broke away since the last frame: about 1 for a whole piece. */
    smash(ink: number, x: number) {
      broken += ink;
      const now = ctx.currentTime;
      if (broken < 0.25 || now < next) return;
      const size = clamp(broken / 9), heavy = broken > 4.5, from = heavy ? slabs : chips, source = ctx.createBufferSource(), side = ctx.createStereoPanner();
      source.buffer = from[Math.floor(Math.random() * from.length)]!; source.playbackRate.value = (heavy ? 0.78 : 0.7) + Math.random() * (heavy ? 0.4 : 0.75);
      side.pan.value = clamp(x * 0.7 + (Math.random() - 0.5) * 0.5, -1, 1); side.connect(limit);
      source.connect(gain((heavy ? 0.5 : 0.2) + size * 0.4 + Math.random() * 0.12, side)); source.start();
      source.onended = () => { source.disconnect(); side.disconnect(); };
      broken = 0; next = now + APART * (heavy ? 2.4 : 0.8 + Math.random() * 1.2);
    },
  };
}

/* ---------- On and off ---------- */

const KEY = "sound", watchers = new Set<() => void>();
const CALM: Gale = { force: 0, rush: 0, x: 0, turn: 0 };
let gale = CALM;
let ctx: AudioContext | null = null, storm: ReturnType<typeof createStorm> | null = null, foley: ReturnType<typeof createFoley> | null = null, on = false, sleep = 0;
const keep = (value: "on" | "off") => { try { localStorage.setItem(KEY, value); } catch { /* Private windows do not remember. */ } };
const rest = (seconds: number) => { clearTimeout(sleep); storm?.fade(0, seconds); sleep = window.setTimeout(() => void ctx?.suspend(), seconds * 1000 + 150); };
const rouse = (seconds = 0.9) => { clearTimeout(sleep); storm?.fade(1, seconds); return ctx?.resume().catch(() => {}); };

/** Has to run inside a click or a key press: browsers do not let a page make noise by itself. */
function turn(to: boolean, asked: boolean) {
  if (to === on) return;
  try { if (to) { ctx ??= new AudioContext({ latencyHint: "interactive" }); storm ??= createStorm(ctx); foley ??= createFoley(ctx, storm.input); } } catch (error) { console.warn("This browser cannot play sound.", error); return; }
  on = to;
  if (on) {
    // Fast, or the click that answers the button would be lost in the fade.
    const ready = Promise.all([foley!.load(), rouse(asked ? 0.06 : 0.9)]);
    storm!.blow(gale);
    // The button never answers with silence, also where no storm is in sight. Sound that comes back by itself has nothing to answer.
    if (asked) void ready.then(() => sound.play("click"));
  } else rest(0.35);
  for (const tell of watchers) tell();
}

export const sound = {
  get on() { return on; },
  toggle() { turn(!on, true); keep(on ? "on" : "off"); },
  watch(tell: () => void) { watchers.add(tell); return () => { watchers.delete(tell); }; },
  blow(next: Gale = CALM) { gale = next; if (on) storm!.blow(next); },
  smash(ink: number, x: number) { if (on && ink) storm!.smash(ink, x); },
  /** A recorded sound, `x` from -1 at the left to 1 at the right. The plain page has no sound button, so it stays silent. */
  play(name: Foley, x = 0) { if (on && !document.hidden && document.documentElement.dataset.stage === "on") foley!.play(name, x); },
  hush(name: Foley) { foley?.hush(name); },
  /** Someone who had it on last time gets it back with their first click or key. Until then it is off, and the button says so. */
  recall(signal: AbortSignal) {
    document.addEventListener("visibilitychange", () => { if (on) { if (document.hidden) rest(0.1); else void rouse(); } }, { signal });
    // The stage can start again while the page was away, and then nobody else wakes the sound.
    if (on && !document.hidden) void rouse();
    let last = null;
    try { last = localStorage.getItem(KEY); } catch { /* Nothing is remembered. */ }
    if (last !== "on") return;
    const first = new AbortController();
    signal.addEventListener("abort", () => first.abort());
    for (const type of ["click", "keydown"]) addEventListener(type, (event) => {
      const key = (event as KeyboardEvent).key;
      if (key === "Escape" || key === "Tab") return;
      first.abort();
      // The button answers for itself.
      if (!(event.target as Element | null)?.closest?.("[data-sound]")) turn(true, false);
    }, { signal: first.signal, capture: true });
  },
};
