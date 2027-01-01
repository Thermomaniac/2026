import { SETTLED, START, type Pose } from "@/scene/journey";
import { ATLAS, facing, fall, FLAG, FLAGS, STAGGER, STILL, THICK, TOUCH } from "@/scene/flags";
import type { StageRenderer } from "@/scene/renderer";

const clamp = (v: number, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v));
const { scene, from: OPENS, to: CLOSES } = SETTLED.gulf;
/** Seconds: to clear the row, for one glint to cross one coin, and between two rounds of glints. */
const LEAVE = 0.34, GLINT = 1.15, AGAIN = 7;
/** How far a coin leans towards the pointer. */
const TILT = 0.2;

type Coin = { slot: HTMLElement; label: HTMLElement; picture: number; /** From the label's point to the middle of the coin, in pixels. */ x: number; y: number; r: number; yaw: number; nod: number; glow: number };
type Pointer = { x: number; y: number; over: number; free: boolean };

/**
 * The flag coins over the Gulf chart. Scroll only says whether the row is wanted. From there each coin runs on its own clock,
 * so it always lands facing the reader, however fast the page moves. The pictures in the labels keep the room for them.
 */
export function createFlags(renderer: StageRenderer, signal: AbortSignal, wake: () => void) {
  const coins = [...document.querySelectorAll<HTMLElement>("[data-coin]")].map((slot): Coin => (
    { slot, label: slot.closest<HTMLElement>("[data-at]")!, picture: FLAGS.indexOf(slot.dataset.coin as (typeof FLAGS)[number]), x: 0, y: 0, r: 0, yaw: 0, nod: 0, glow: 0 }
  ));
  if (!coins.length || coins.length > FLAGS.length) return null;
  const list = new Float32Array(FLAGS.length * FLAG), root = document.documentElement, done = STILL + STAGGER * (coins.length - 1);
  let ready = false, wanted = false, stale = true, age = 0, gone = 1, side: 1 | -1 = 1, glint = 0, timer = 0;

  strike(renderer, signal).then(() => { ready = true; wake(); }, (error) => {
    if (signal.aborted) return;
    // The still pictures take their place.
    root.dataset.coins = "still";
    console.warn("The faces of the flag coins did not load.", error);
  });
  signal.addEventListener("abort", () => { clearTimeout(timer); delete root.dataset.coins; });

  const measure = () => {
    stale = false;
    for (const c of coins) {
      const a = c.slot.getBoundingClientRect(), b = c.label.getBoundingClientRect();
      c.x = a.left + a.width / 2 - b.left; c.y = a.top + a.height / 2 - b.top; c.r = a.width / 2;
    }
  };

  return {
    /** The layout has changed. */
    measure() { stale = true; },
    /** Moves the coins on and returns them for the renderer, and whether they need another frame. `at` gives the screen place of a label. */
    move(dt: number, now: number, pace: number, pose: Pose, view: readonly number[], width: number, height: number, pointer: Pointer, at: (name: string) => readonly [number, number, number]): { list: Float32Array | null; moving: boolean } {
      const s = now - START[scene], was = wanted;
      wanted = ready && s > OPENS - 0.1 && s < CLOSES + 0.08;
      if (!wanted && gone === 1) return { list: null, moving: false };
      if (wanted && gone === 1) { age = 0; gone = 0; glint = TOUCH; side = pace < 0 ? -1 : 1; }
      if (stale || wanted !== was) measure();
      gone = clamp(gone + (wanted ? -dt : dt) / LEAVE);
      age += dt; glint += dt;
      if (gone === 1) return { list: null, moving: false };

      const px = (pointer.x + 1) / 2 * width, py = (pointer.y + 1) / 2 * height, ease = 1 - Math.exp(-dt * 11);
      const ca = Math.cos(pose.yaw), sa = Math.sin(pose.yaw), ce = Math.cos(pose.elevation), se = Math.sin(pose.elevation);
      let moving = age < done || gone > 0 || glint < GLINT + STAGGER * 2 * coins.length;
      list.fill(0);
      coins.forEach((c, i) => {
        const time = age - STAGGER * (side > 0 ? i : coins.length - 1 - i);
        if (time <= 0) return;
        const [lx, ly] = at(c.label.dataset.at!), f = fall(time, side, gone), cx = lx + c.x, cy = ly + c.y;
        const dx = (px - cx) / c.r, dy = (py - cy) / c.r, near = pointer.over && pointer.free && time > STILL && Math.hypot(dx, dy) < 1.35 ? 1 : 0;
        for (const [key, to] of [["yaw", near * clamp(dx, -1, 1) * TILT], ["nod", near * clamp(dy, -1, 1) * TILT], ["glow", near]] as const) {
          if (Math.abs(to - c[key]) < 0.002) c[key] = to; else { c[key] += (to - c[key]) * ease; moving = true; }
        }
        // Screen pixels to the plane through the point the camera looks at, where nothing is scaled.
        const unit = 2 / (view[0]! * width), r = c.r * unit, lift = (f.lift + c.glow * 0.16) * r, w = 1 - lift / pose.distance;
        const vx = (((cx + f.x * c.r) / width) * 2 - 1 - view[2]!) * w / view[0]!, vy = (1 - ((cy - f.y * c.r) / height) * 2 - view[3]!) * w / view[1]!;
        const y = vy * ce + lift * se, z = lift * ce - vy * se, size = r * f.size;
        const sweep = (glint - i * STAGGER * 2) / GLINT;
        list.set([
          vx * ca - z * sa + pose.x, y + pose.y, vx * sa + z * ca, size, size, size * THICK, size, 1,
          ...facing(f.turn, c.yaw, c.nod), c.picture, sweep > 0 && sweep < 1 ? -1.5 + 2.7 * sweep : -9, lift, c.glow * 0.3,
        ], i * FLAG);
      });
      if (!moving && !timer) timer = window.setTimeout(() => { timer = 0; if (wanted) { glint = 0; wake(); } }, AGAIN * 1000);
      return { list, moving };
    },
  };
}

async function strike(renderer: StageRenderer, signal: AbortSignal) {
  const response = await fetch(ATLAS.src, { signal });
  if (!response.ok) throw new Error(`${ATLAS.src}: ${response.status}`);
  const faces = await createImageBitmap(await response.blob(), { colorSpaceConversion: "none" });
  if (!signal.aborted) renderer.emboss(faces);
}
