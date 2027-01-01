import { orbit, TILT } from "@/components/cover/orbit";
import type { Pose } from "@/scene/journey";
import type { StageRenderer, YearMoment } from "@/scene/renderer";
import { createWear, haul, shatter, takeOff, yearMesh, type Glyph, type Haul, type Wear } from "@/scene/shred";
import { place as lay, REST, TONES } from "@/scene/shine";
import { centre, funnel, HEIGHT } from "@/scene/vortex";

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const smooth = (v: number) => v * v * (3 - 2 * v);

/** Seconds the year stands whole: after the opening, and after it has been restored. */
const INTACT = 1.25, RESTORED = 2.6;
/** Seconds the light takes to pass over the year and come back to where it rests: when the digits have landed, and now and then. Then how strong it is on the way. */
const SWEEP = 1.8, GLIDE = 1.4, FULL = 1, CALM = 0.7;
/** Where the storm rests, in digits, and how far it can be pulled. 3 is the middle of the 6. */
const HOME = 2.86, REACH = [-0.08, 3.06] as const;
/** The digits stand this far in front of the storm's axis, so it wraps round behind them and comes at them from the side. */
const FRONT = 0.62;
/** Where the funnel is measured for the ring, from foot to cloud. */
const WAIST = 0.68;
/** The box round a digit, in ems from the baseline. */
const TOP = 0.69, TALL = 0.7;

type Place = (pose: Pose, view: number[], x: number, y: number, z: number) => readonly [number, number, number];
type Digit = { text: string; left: number; wide: number };

/** The page's own font at one exact width, for a canvas, which only knows a few named widths. */
async function cutFont(family: string, stretch: string, weight: string, signal: AbortSignal) {
  const name = family.split(",")[0]!.replace(/["']/g, "").trim();
  for (const sheet of document.styleSheets) {
    let rules: CSSRuleList;
    try { rules = sheet.cssRules; } catch { continue; }
    for (const rule of rules) {
      if (!(rule instanceof CSSFontFaceRule)) continue;
      const read = (key: string) => rule.style.getPropertyValue(key), range = read("unicode-range");
      if (read("font-family").replace(/["']/g, "").trim() !== name || (range && !/U\+0{0,4}-0{0,2}FF/i.test(range))) continue;
      const path = /url\(["']?([^"')]+)/.exec(read("src"))?.[1];
      if (!path) continue;
      const face = new FontFace(`Year ${stretch}`, `url("${new URL(path, sheet.href ?? location.href).href}")`, { weight, stretch });
      await face.load();
      if (!signal.aborted) document.fonts.add(face);
      return face.family.replace(/["']/g, "");
    }
  }
  throw new Error(`No font file for ${name}.`);
}

/**
 * The year on the cover: what the storm has done to it, and the hand that moves the storm.
 * Until the pieces are cut and the digits have landed, the page's own digits stand in.
 */
export function createYear(canvas: HTMLCanvasElement, renderer: StageRenderer, section: HTMLElement, place: Place, stop: AbortSignal, wake: () => void) {
  const root = document.documentElement, on = { signal: stop, passive: true }, cover = section.firstElementChild as HTMLElement;
  const type = section.querySelector<HTMLElement>("[data-year] > *"), live = section.querySelector<HTMLElement>("[data-year-said]");
  const again = section.querySelector<HTMLElement>("[data-restore]"), slider = section.querySelector<HTMLInputElement>("[data-move]"), grip = section.querySelector<HTMLElement>("[data-grip]");
  if (!type) return null;

  let digits: Digit[] = [], first = 0, pitch = 1, size = 0, base = 0, stretch = "", print = "", shape = "", width = 1, height = 1, tall = 1, lead = 0, word = 0, ways = { right: 0, bottom: 0 };
  let wear: Wear | null = null, ready = false, landed = false, front = 4, stirred = true, hold = INTACT, beat = 0, off = false, asked = false;
  /** The light on the digits: how far it is on a pass, or -1, and where that began. */
  let pass = -1, began = 0, pace = SWEEP, strong = 0, calm = 0, hand = 0, leaning = 0, warm = 0;
  let h: Haul = { at: HOME, speed: 0, lean: 0, sway: 0 }, goal = HOME, clock = 0, tip = 0;
  let seen: { pose: Pose; view: number[]; now: number } | null = null;
  let held: { id: number; x: number; y: number; from: number; sure: boolean; far: boolean } | null = null;
  let ring: { x: number; y: number; r: number } | null = null;
  const boxes = new Float32Array(16), turns = new Float32Array(16), cuts = new Float32Array(16), pivots = new Float32Array(8);
  const ink = (/[\d.]+/g[Symbol.match](getComputedStyle(type).color) ?? ["15", "42", "37"]).slice(0, 3).map((v) => Number(v) / 255) as [number, number, number];
  const middle = (i: number) => first + i * pitch;

  const measure = () => {
    width = canvas.clientWidth; height = canvas.clientHeight; tall = cover.offsetHeight;
    const style = getComputedStyle(type), box = type.getBoundingClientRect(), page = cover.getBoundingClientRect();
    // On low phones the canvas is taller than the page and stands higher.
    lead = (height - (document.querySelector<HTMLElement>("[data-behind]")?.clientHeight ?? height)) / 2;
    size = parseFloat(style.fontSize); stretch = style.fontStretch;
    const gap = parseFloat(style.letterSpacing) || 0, nodes = [...type.children] as HTMLElement[];
    let x = box.left - page.left;
    digits = nodes.map((node) => { const wide = parseFloat(getComputedStyle(node).width), made = { text: node.textContent!, left: x, wide }; x += wide; return made; });
    first = digits[0]!.left + (digits[0]!.wide - gap) / 2; pitch = (digits.at(-1)!.left - digits[0]!.left) / (digits.length - 1);
    base = box.top - page.top + lead;
    // Where the buttons stand over the year, the ring slides down the storm to pass under them.
    const last = section.querySelector("[data-ways] > :last-child")!.getBoundingClientRect(), bottom = last.bottom - page.top;
    ways = bottom < tall / 2 ? { right: last.right - page.left, bottom: bottom + lead } : { right: -1e4, bottom: 0 };
    ring = null; if (grip) word = parseFloat(getComputedStyle(grip.querySelector("text")!).fontSize) * 2.9;
    engrave().catch((error) => { off = true; if (!stop.aborted) console.warn("The year could not be cut, so it stays whole.", error); });
  };

  const engrave = async () => {
    const ratio = canvas.width / width, key = [ratio, size, base, stretch, ...digits.map((d) => d.left)].join(" ");
    if (key === print) return;
    print = key;
    const face = await cutFont(getComputedStyle(type).fontFamily, stretch, getComputedStyle(type).fontWeight, stop);
    if (stop.aborted || key !== print) return;
    const pen = document.createElement("canvas").getContext("2d", { alpha: false })!, font = `800 ${size}px "${face}"`;
    // The browser lays text out in pixels of the screen, with whole ones for the font's height, the baseline and a layer's edge.
    const z = devicePixelRatio, line = parseFloat(getComputedStyle(type.children[0]!).height), unit = TALL * size;
    pen.font = `800 ${size * z}px "${face}"`;
    const m = pen.measureText("2"), up = Math.round(m.fontBoundingBoxAscent), down = Math.round(m.fontBoundingBoxDescent);
    const baseline = Math.round(base * z + Math.floor((line * z - up - down) / 2) + up) / z;
    digits = digits.map((d) => ({ ...d, left: Math.round(d.left * z) / z }));

    // A white on black print of each digit, on exactly the pixels where the page has it.
    const room = 3, tops = Math.floor((baseline - TOP * size) * ratio) - room, rows = Math.ceil(unit * ratio) + room * 2 + 2;
    let across = 0;
    const cells = digits.map((d) => { const from = Math.floor(d.left * ratio) - room, wide = Math.ceil(d.wide * ratio + size * 0.03 * ratio) + room * 2, at = across; across += wide; return { from, at, wide }; });
    pen.canvas.width = across; pen.canvas.height = rows;
    pen.fillStyle = "#fff";
    digits.forEach((d, i) => {
      const { from, at, wide } = cells[i]!;
      pen.setTransform(1, 0, 0, 1, 0, 0); pen.save(); pen.beginPath(); pen.rect(at, 0, wide, rows); pen.clip();
      pen.setTransform(ratio, 0, 0, ratio, at - from, -tops); pen.font = font; pen.fillText(d.text, d.left, baseline); pen.restore();
      boxes.set([d.left, baseline - TOP * size, unit, 1], i * 4);
      cuts.set([at - from, -tops, at + 1, at + wide - 1], i * 4); pivots.set([d.left + d.wide / 2, base + line / 2], i * 2);
    });

    // The pieces only depend on the shapes, so a new size keeps the damage.
    let mesh = null;
    const form = `${stretch} ${digits.map((d) => d.text).join("")}`;
    if (form !== shape) {
      shape = form;
      const rough = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!, SIDE = 240, glyphs = new Map<string, Glyph>();
      const read = (d: Digit): Glyph => {
        const wide = Math.ceil((d.wide / unit) * SIDE) + 8;
        rough.canvas.width = wide; rough.canvas.height = SIDE + 8;
        rough.font = `800 ${SIDE / TALL}px "${face}"`; rough.fillText(d.text, 0, (TOP / TALL) * SIDE);
        const { data } = rough.getImageData(0, 0, wide, SIDE + 8), solid = (x: number, y: number) => (x < 0 || y < 0 || x >= wide || y >= SIDE + 8 ? 0 : data[(y * wide + x) * 4 + 3]!);
        return { width: d.wide / unit, ink(x0, y0, x1, y1) {
          if (x0 === x1) return solid(Math.floor(x0 * SIDE), Math.floor(y0 * SIDE)) > 160 ? 1 : 0;
          let sum = 0, all = 0;
          for (let y = Math.floor(y0 * SIDE); y <= Math.floor(y1 * SIDE); y++) for (let x = Math.floor(x0 * SIDE); x <= Math.floor(x1 * SIDE); x++) { all++; if (solid(x, y) > 2) sum++; }
          return sum / (all || 1);
        } };
      };
      for (const d of digits) if (!glyphs.has(d.text)) glyphs.set(d.text, read(d));
      const list = digits.map((d) => glyphs.get(d.text)!), pieces: ReturnType<typeof shatter> = [];
      list.forEach((glyph, i) => { for (const p of shatter(i, glyph, unit < 220 ? 0.05 : 0.037, pieces.length)) pieces.push(p); });
      mesh = yearMesh(pieces, list, unit < 220 ? 9 : 14); wear = createWear(pieces, digits.length);
    }
    renderer.engrave(mesh, pen.canvas);
    ready = stirred = true; wake();
  };

  /** Where the funnel is on the page at a height of the page, and how wide. */
  const near = (x: number, y: number) => {
    if (!seen || seen.now > 0.3) return false;
    if (ring && !grip!.hasAttribute("data-used") && Math.abs(x - ring.x) < ring.r + 8 && Math.abs(y - ring.y) < ring.r * TILT + 14) return true;
    const { pose, view } = seen, up = (pose.y + (1 - (y / height) * 2 - view[3]!) / view[1]!) / HEIGHT;
    if (up < -0.06 || up > 1.02) return false;
    const [cx, cz] = centre(clamp(up), clock, tip * Math.cos(pose.yaw), tip * Math.sin(pose.yaw)), [px] = place(pose, view, cx, up * HEIGHT, cz);
    return Math.abs(x - px) < (funnel(clamp(up)) * 1.3 + (up < 0.2 ? 0.35 : 0.06)) * view[0]! * width / 2 + 10;
  };
  const say = (state: "" | "near" | "held") => { if ((root.dataset.grab ?? "") !== state) { if (state) root.dataset.grab = state; else delete root.dataset.grab; } };
  const own = (target: EventTarget | null) => !!(target as Element | null)?.closest?.("a, button, input, label, summary, dialog, nav");
  const aim = (to: number) => { goal = clamp(to, ...REACH); if (slider) { slider.value = String(clamp(goal, 0, 3)); slider.setAttribute("aria-valuetext", `Over the ${digits[Math.round(clamp(goal, 0, 3))]?.text}, digit ${Math.round(clamp(goal, 0, 3)) + 1} of 4`); } wake(); };
  const used = () => { grip?.setAttribute("data-used", ""); };

  section.addEventListener("pointerdown", (event) => {
    if (event.button || !event.isPrimary || own(event.target) || !near(event.clientX, event.clientY)) return;
    const sure = event.pointerType === "mouse";
    held = { id: event.pointerId, x: event.clientX, y: event.clientY, from: h.at, sure, far: false };
    say(sure ? "held" : "near");
  }, on);
  addEventListener("pointermove", (event) => {
    if (held?.id !== event.pointerId) { if (event.pointerType === "mouse" && !held) say(!own(event.target) && near(event.clientX, event.clientY) ? "near" : ""); return; }
    const dx = event.clientX - held.x, dy = event.clientY - held.y;
    // A finger that goes up or down scrolls the page. Only a sideways one takes the storm.
    if (!held.sure) { if (Math.hypot(dx, dy) < 7) return; if (Math.abs(dx) < Math.abs(dy)) { held = null; say(""); return; } held.sure = true; held.x = event.clientX; held.from = h.at; say("held"); return; }
    aim(held.from + dx / pitch); if (Math.abs(dx) > 12) held.far = true;
  }, on);
  addEventListener("pointermove", (event) => { if (event.pointerType === "mouse") hand = event.clientX / innerWidth - 0.5; }, on);
  const release = (event: PointerEvent) => {
    if (held?.id !== event.pointerId) return;
    // It is let go with the speed it had, and comes to rest a little further on.
    if (held.sure && event.type === "pointerup") aim(h.at + (goal - h.at) * 0.6 + h.speed * 0.12);
    // The ring goes with the storm to the end of the first real drag.
    if (held.far) used();
    held = null; say(event.pointerType === "mouse" && near(event.clientX, event.clientY) ? "near" : "");
  };
  addEventListener("pointerup", release, on); addEventListener("pointercancel", release, on);
  addEventListener("selectstart", (event) => { if (held) event.preventDefault(); }, { signal: stop });
  if (slider) { slider.disabled = false; slider.addEventListener("input", () => { aim(Number(slider.value)); used(); }, on); }
  again?.addEventListener("click", () => {
    if (!wear) return;
    if (again.contains(document.activeElement)) slider?.focus({ preventScroll: true });
    again.hidden = true; wear.restore(); hold = RESTORED;
    // The ring may come back once.
    if (!asked && grip?.hasAttribute("data-used")) { asked = true; grip.removeAttribute("data-used"); }
    if (live) live.textContent = "2026 is whole again.";
    wake();
  }, on);
  aim(HOME);

  return {
    measure,
    get held() { return !!held?.sure; },
    /** How much of the year broke away in this frame. */
    get broke() { return wear?.broke ?? 0; },
    /** Moves the storm for this frame. It only leaves the place the script gives it while the cover is in view. */
    move(dt: number, now: number, pose: Pose) {
      const stay = 1 - smooth(clamp((now - 0.04) / 0.8));
      h = haul(h, goal, dt, !!held?.sure);
      if (!stay) return { lean: 0, trail: 0 };
      const view = renderer.view(pose);
      let axis = 0;
      for (const up of [0.2, 0.34, 0.48]) { const [cx, cz] = centre(up, 0, 0, 0); axis += place(pose, view, cx, up * HEIGHT, cz)[0] / 3; }
      const to = middle(h.at);
      pose.ox += (stay * (to - axis) * 2) / width;
      // Near the side of the page the cloud leans in, so it stays on the page.
      return { lean: stay * (h.lean - (to / width - 0.5) * (width > height ? 0.55 : 1.5)), trail: stay * clamp(-h.speed * 0.13, -0.4, 0.4) };
    },
    /** What the storm does to the digits in this frame. */
    wear(dt: number, now: number, open: boolean, pose: Pose, view: [number, number, number, number], time: number, lean: number): YearMoment | null {
      seen = { pose, view, now }; clock = time; tip = lean;
      const under = String(width > height ? h.at < 1.75 : width > 720);
      if (root.dataset.under !== under) root.dataset.under = under;
      const gone = smooth(clamp((now - 0.06) / 0.8));
      if (grip && gone < 1) {
        // It keeps one size while the page does, whatever the camera is up to.
        const r = ring?.r ?? Math.round(clamp(funnel(WAIST) * 1.2 * view[0] * width / 2, 60, Math.min(180, width * 0.2)));
        if (!ring) { const parts = orbit(r, word); for (const path of grip.querySelectorAll<SVGPathElement>("[data-part]")) path.setAttribute("d", parts[path.dataset.part as keyof typeof parts]); }
        // It hangs just over the year, where the funnel is narrow and in full view. `place` speaks in pixels of the canvas, and near() does too.
        const high = (boxes[2] ? boxes[1]! : base) - r * TILT - word * 0.24 - 4, up = clamp((pose.y + (1 - (high / height) * 2 - view[3]) / view[1]) / HEIGHT);
        const [cx, cz] = centre(up, time, tip * Math.cos(pose.yaw), tip * Math.sin(pose.yaw)), x = clamp(place(pose, view, cx, up * HEIGHT, cz)[0], r + 8, width - r - 8);
        const low = Math.max(high, ways.bottom + r * TILT + 24);
        ring = { r, x, y: high + (low - high) * smooth(clamp((ways.right + r + 90 - x) / 90)) };
        grip.style.transform = `translate(${ring.x.toFixed(1)}px,${(ring.y - lead).toFixed(1)}px) rotate(${(-4 + clamp(h.speed * 3, -9, 9)).toFixed(2)}deg)`;
        grip.toggleAttribute("data-away", gone > 0.4);
      }
      if (off || !ready || !wear) return null;
      if (!landed) {
        if (type.getAnimations({ subtree: true }).some((a) => a.playState !== "finished")) return null;
        landed = true; root.dataset.cut = "true"; pass = 0; strong = FULL;
      }
      // The pieces take over in front of everything, where nobody can tell, and then step back into the wind.
      front += (FRONT - front) * (1 - Math.exp(-dt * 7)); if (front - FRONT < 0.004) front = FRONT;
      const here = now < 0.3 && open && !wear.returning;
      if (here && front === FRONT) hold = Math.max(0, hold - dt);
      beat += dt;
      const back = wear.returning;
      wear.step(dt, here && !hold ? { at: h.at, force: 1 + (held?.sure ? 0.8 : 0) + Math.min(1.2, Math.abs(h.speed) * 0.3), shift: view[2] } : null);
      // The light waits for an opening screen. It passes over the year, leaves it at the right, and comes back from the left to where it rests.
      if (!root.hasAttribute("data-intro")) {
        if (back && !wear.returning) { pass = 0; began = REST; pace = SWEEP; strong = FULL; }
        else if (pass < 0 && (calm -= dt) < 0) { pass = 0; began = REST; pace = GLIDE; strong = CALM; }
        if (pass >= 0 && (pass += dt / pace) >= 1) { pass = -1; calm = 6 + Math.random() * 2; }
      }
      // At rest it follows the hand and the storm a little, and is brighter while it does.
      const pull = hand * 0.1 + (h.at - HOME) * 0.05 - leaning, still = TONES.ink.still, way = pass < 0 ? REST : (began + (1 + REST - began) * smooth(pass)) % 1;
      leaning += pull * (1 - Math.exp(-dt * 3.5)); warm += (Math.min(1, Math.abs(pull) * 14) - warm) * (1 - Math.exp(-dt * 6));
      const last = digits.at(-1)!, long = (last.left + last.wide - digits[0]!.left) / boxes[2]!, rest = still + (0.8 - still) * warm;
      const gloss: YearMoment["gloss"] = [lay(way + leaning * (pass < 0 ? 1 : 1 - Math.sin(Math.PI * pass)), long), pass < 0 ? (strong ? rest : 0) : Math.max(began ? rest : 0, still + (strong - still) * Math.sin(Math.PI * pass)), long / 4];
      const stirs = !!wear.flying.length || (here && !hold), changed = stirs || stirred; stirred = stirs;
      const eaten = digits.map((_, i) => wear!.gone(i));
      if (again) { const show = eaten.some((v) => v > 0.7) && !wear.returning; if (again.hidden === show) { again.hidden = !show; if (show && live) live.textContent = ""; } }
      if (gone >= 1) return null;
      digits.forEach((_, i) => {
        const [dx, dy, turn] = takeOff(i, gone, width, tall), c = Math.cos(turn), s = Math.sin(turn), x = pivots[i * 2]!, y = pivots[i * 2 + 1]!;
        turns.set([x + dx - (x * c - y * s), y + dy - (x * s + y * c), c, s], i * 4);
        boxes[i * 4 + 3] = Math.min(1, (1 - gone) * 7);
      });
      return { boxes, turns, cuts, gloss, paper: [width, height, canvas.width / width, front], state: wear.state, changed, flying: wear.flying, standing: wear.returning || eaten.some((v) => v < 1), beat, ink };
    },
    dispose() { for (const name of ["cut", "grab", "under"]) delete root.dataset[name]; if (slider) slider.disabled = true; if (again) again.hidden = true; grip?.removeAttribute("style"); },
  };
}
