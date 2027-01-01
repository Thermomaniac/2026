/** Recorded sounds for things that are touched: coins, clicks, a pencil. Where they come from is in assets/foley/README.md. */
export type Foley = "clink" | "cascade" | "click" | "tick" | "pencil";

/** `gap` is the least time between two, in milliseconds, and `voices` how many may sound at once. Ambient sounds stay under direct ones. */
export const FOLEY: Record<Foley, { clips: number; level: number; gap: number; voices: number }> = {
  clink: { clips: 5, level: 0.62, gap: 70, voices: 4 },
  cascade: { clips: 3, level: 0.3, gap: 900, voices: 1 },
  click: { clips: 4, level: 0.5, gap: 50, voices: 2 },
  tick: { clips: 1, level: 0.12, gap: 60, voices: 1 },
  pencil: { clips: 3, level: 0.32, gap: 120, voices: 4 },
};
const NAMES = Object.keys(FOLEY) as Foley[];
/** Quieter than this at the start of a clip is the padding of the file format, not the sound. */
const QUIET = 0.01;
/** How far pitch and level wander from one hit to the next. */
const DRIFT = { rate: 0.06, level: 0.15 };
const about = (most: number) => 1 + (Math.random() * 2 - 1) * most;

/** Says whether a sound may be heard now, in milliseconds. Each name keeps its own time. */
export function createGate() {
  const last = new Map<Foley, number>();
  return (name: Foley, now: number): boolean => {
    if (now - (last.get(name) ?? -Infinity) < FOLEY[name].gap) return false;
    last.set(name, now);
    return true;
  };
}

type Voice = { source: AudioBufferSourceNode; gain: GainNode };

export function createFoley(ctx: AudioContext, to: AudioNode) {
  const clips = new Map<Foley, { buffer: AudioBuffer; from: number }[]>(NAMES.map((name) => [name, []])), voices = new Map<Foley, Set<Voice>>(NAMES.map((name) => [name, new Set()]));
  const last = new Map<Foley, AudioBuffer>(), got = new Set<string>(), gate = createGate();

  const fetchOne = async (name: Foley, url: string) => {
    if (got.has(url)) return;
    got.add(url);
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`${response.status}`);
      const buffer = await ctx.decodeAudioData(await response.arrayBuffer()), data = buffer.getChannelData(0), first = data.findIndex((v) => Math.abs(v) > QUIET);
      clips.get(name)!.push({ buffer, from: Math.max(0, first) / buffer.sampleRate });
    } catch { got.delete(url); /* This one stays silent. The next time sound is turned on it is asked for again. */ }
  };

  return {
    /** Fetches what is not there yet. Nothing is fetched before the reader turns sound on. */
    async load() { await Promise.all(NAMES.flatMap((name) => Array.from({ length: FOLEY[name].clips }, (_, i) => fetchOne(name, `/foley/${name}-${i + 1}.m4a`)))); },
    play(name: Foley, x = 0) {
      const all = clips.get(name)!, now = voices.get(name)!, { level, voices: most } = FOLEY[name];
      // A phone call or a tab in the background can hold the sound back. What starts then would all burst out later.
      if (ctx.state !== "running") { void ctx.resume().catch(() => {}); return; }
      if (!all.length || now.size >= most || !gate(name, performance.now())) return;
      const others = all.filter((clip) => clip.buffer !== last.get(name)), from = others.length ? others : all, clip = from[Math.floor(Math.random() * from.length)]!;
      last.set(name, clip.buffer);
      const source = ctx.createBufferSource(), gain = ctx.createGain(), side = ctx.createStereoPanner(), voice = { source, gain };
      source.buffer = clip.buffer; source.playbackRate.value = about(DRIFT.rate);
      gain.gain.value = level * about(DRIFT.level); side.pan.value = Math.min(1, Math.max(-1, x)) * 0.4;
      source.connect(gain); gain.connect(side); side.connect(to);
      source.onended = () => { now.delete(voice); source.disconnect(); gain.disconnect(); side.disconnect(); };
      now.add(voice);
      source.start(0, clip.from);
    },
    /** Lifts it off quickly, without a click. */
    hush(name: Foley) { for (const { source, gain } of voices.get(name)!) { gain.gain.setTargetAtTime(0, ctx.currentTime, 0.015); source.stop(ctx.currentTime + 0.08); } },
  };
}
