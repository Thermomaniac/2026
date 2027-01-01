import type { Card } from "./content.ts";
import { drawCoin, faded, type Metal } from "./coin.ts";
import { drawBack, drawCard, heightAt, still, WIDTH, type Kit, type Moment } from "./draw.ts";
import { openStorm, sculpt, START_CLOCK, VIEW, type LiveStorm } from "./storm.ts";

export const calm = () => {
  const chosen = document.documentElement.dataset.motion;
  return chosen ? chosen === "off" : matchMedia("(prefers-reduced-motion: reduce)").matches;
};

/** A weight on a spring. `push` kicks it, `to` moves its rest. */
class Spring {
  at: number; to: number; speed = 0; stiff: number; drag: number;
  constructor(at: number, stiff: number, drag: number) { this.at = this.to = at; this.stiff = stiff; this.drag = drag; }
  step(dt: number) { this.speed += ((this.to - this.at) * this.stiff - this.speed * this.drag) * dt; this.at += this.speed * dt; }
  jump(to: number) { this.at = this.to = to; this.speed = 0; }
}

/** The tallest preview, in real pixels. More cannot be seen, only paid for. */
const MOST = 1900;
const FLIP = 950, INKED = 720, RING: Metal[] = ["pink", "green", "chalk"];
type Pop = { x: number; y: number; vx: number; vy: number; r: number; lean: number; roll: number; turn: number; metal: Metal };
type Parts = { frame: HTMLElement; canvas: HTMLCanvasElement; shade: HTMLElement; ring: HTMLCanvasElement; button: () => HTMLElement | null };

/** Keeps the preview alive: it draws the card, tilts it, turns it over, and sends coins round the save button. */
export function player({ frame, canvas, shade, ring, button }: Parts, kit: Kit, first: Card) {
  const ctx = canvas.getContext("2d")!, over = ring.getContext("2d")!;
  let card = first, next: Card | undefined, before: Card | undefined, inkedAt = 0, flipAt = 0, loop = 0, last = 0, seen = false, clock = START_CLOCK, spin = 0, count = 0, gone = false;
  let live: LiveStorm | null = null, opening = false, slow = 0, level = 0, spot = { x: 0, y: 0, wide: 0, high: 0 };
  /** On phones and tablets, the controls that no coin may lie on. Empty on a desktop, where coins pass in front of the button. */
  let shields: (typeof spot)[] = [];
  /** The card on the preview, in pixels. Around it is the room for loose coins, which the styles set. */
  let sky = 0, room = 0;
  const storm = new Spring(first.storm, 60, 11), tall = new Spring(first.shape === "story" ? 1 : 0, 130, 15), sway = new Spring(0, 90, 7), snap = new Spring(0, 260, 13);
  const tiltX = new Spring(0, 70, 11), tiltY = new Spring(0, 70, 11), lift = new Spring(1, 240, 15), pops: Pop[] = [];

  const size = () => {
    const held = matchMedia("(max-width: 1199px), (hover: none)").matches, target = button();
    // A phone or tablet keeps all its pixels: saving power it runs at half the frames, and that must not leave the card soft for good.
    const ratio = Math.min(devicePixelRatio, 2, MOST / Math.max(1, canvas.clientHeight)) * (held ? 1 : [1, 0.8, 0.62][level]!);
    sky = -canvas.offsetTop * ratio; room = frame.clientHeight * ratio;
    const where = (node: HTMLElement) => ({ x: node.offsetLeft - ring.offsetLeft, y: node.offsetTop - ring.offsetTop, wide: node.offsetWidth, high: node.offsetHeight });
    if (target) spot = where(target);
    // The share button stands right under the save button, inside the ring of coins.
    shields = held && target ? [target, target.nextElementSibling].filter((node): node is HTMLElement => node instanceof HTMLElement && node !== ring).map(where) : [];
    canvas.width = Math.round(canvas.clientWidth * ratio); canvas.height = Math.round(canvas.clientHeight * ratio);
    ring.width = Math.round(ring.clientWidth * Math.min(devicePixelRatio, 2)); ring.height = Math.round(ring.clientHeight * Math.min(devicePixelRatio, 2));
    if (live) { const high = Math.min(860, Math.round(room * [0.72, 0.6, 0.5][level]!)); live.resize(Math.round((high * VIEW.wide) / VIEW.tall), high); live.draw(clock, 0, 1); }
    if (!loop) paint(performance.now());
  };

  /** The last of the room fades out on all four sides, so not even a large coin can show a straight cut. */
  function feather(side: number, below: number) {
    const { width: w, height: h } = canvas;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.globalCompositeOperation = "destination-out";
    for (const [x, y, wide, high, x0, y0, x1, y1] of [[0, 0, side, h, 0, 0, side, 0], [w - side, 0, side, h, w, 0, w - side, 0], [0, 0, w, sky, 0, 0, 0, sky], [0, h - below, w, below, 0, h, 0, h - below]] as const) {
      const soft = ctx.createLinearGradient(x0, y0, x1, y1);
      for (const [at, a] of [[Math.min(0.28, 5 / Math.max(1, x1 - x0, x0 - x1, y1 - y0, y0 - y1)), 1], [0.3, 0.82], [0.55, 0.36], [0.8, 0.06], [0.95, 0]] as const) soft.addColorStop(at, `rgb(0 0 0 / ${a})`);
      ctx.fillStyle = soft; ctx.fillRect(x, y, wide, high);
    }
    ctx.globalCompositeOperation = "source-over";
  }

  function paint(now: number) {
    if (!canvas.width || !room) return;
    const moving = !calm(), turned = flipAt ? Math.min(1, (now - flipAt) / FLIP) : 0;
    // Slow at both ends and a little past the mark, like a card flicked with a thumb.
    const eased = turned ? 1 + 1.9 * (turned - 1) ** 3 + 0.9 * (turned - 1) ** 2 : 0, angle = eased * 360;
    const back = Math.cos((angle * Math.PI) / 180) < 0;
    if (next && angle > 90) { card = next; next = undefined; storm.to = card.storm; snap.speed += 9; }
    if (turned === 1) flipAt = 0;

    const drift = moving ? now / 1000 : 0, rx = tiltX.at + Math.sin(drift * 0.7) * (moving ? 1.3 : 0), ry = tiltY.at + Math.sin(drift * 0.5) * (moving ? 2.6 : 0);
    const shape = moving ? tall.at : still(card).tall, high = heightAt(shape), scale = room / high, wide = WIDTH * scale, below = canvas.height - sky - room;
    const air = { side: (canvas.width - wide) / 2 / scale, top: sky / scale, bottom: below / scale };
    const moment: Moment = moving
      ? { storm: Math.max(0, storm.at), tall: tall.at, spin, sway: sway.at, snap: snap.at, air, light: (ry + rx * 0.5) / 16 }
      : { ...still(card), air, light: -0.12 };
    const live_ = moving && live ? { ...kit, storm: live.canvas } : kit;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    const flip = back ? -1 : 1;
    ctx.setTransform(scale * flip, 0, 0, scale, canvas.width / 2 - (wide / 2) * flip, sky);
    if (back) drawBack(ctx, card, moment.tall);
    else {
      const p = before ? Math.min(1, (now - inkedAt) / INKED) : 1;
      if (before && p < 1 && moving) {
        // New ink rises over the old card.
        drawCard(ctx, before, live_, moment);
        const top = high * (1.2 - (1 - (1 - p) ** 2.4) * 1.45);
        ctx.save();
        ctx.beginPath(); ctx.moveTo(-200, top + 160); ctx.quadraticCurveTo(WIDTH / 2, top - 240 * (1 - p), WIDTH + 200, top + 160 * (1 - p)); ctx.lineTo(WIDTH + 200, high + 200); ctx.lineTo(-200, high + 200); ctx.closePath(); ctx.clip();
        // Half faded coins must not lie on themselves.
        for (const [x, y, w, h] of [[-air.side, -air.top, air.side, high + 400], [WIDTH, -air.top, air.side, high + 400], [0, high, WIDTH, air.bottom]] as const) ctx.clearRect(x, y, w, h);
        drawCard(ctx, card, live_, moment);
        ctx.restore();
      } else { before = undefined; drawCard(ctx, card, live_, moment); }
    }
    feather((canvas.width - wide) / 2, below);

    const pose = moving ? `perspective(1300px) rotateX(${rx.toFixed(2)}deg) rotateY(${(ry + angle).toFixed(2)}deg) scale(${(lift.at * (1 - 0.1 * Math.sin(Math.PI * turned))).toFixed(4)})` : "none";
    canvas.style.transform = pose;
    shade.style.transform = `translate(${(-ry * 1.4).toFixed(1)}px, ${(shade.clientHeight * 0.035 + rx * 1.4).toFixed(1)}px) ${pose === "none" ? "" : pose} scaleX(${(wide / (room * 0.8)).toFixed(4)})`;
    paintRing(now, moving);
  }

  /** Coins that circle the save button, behind it and in front of it, and jump out when a card is saved. */
  function paintRing(now: number, moving: boolean) {
    over.setTransform(1, 0, 0, 1, 0, 0);
    over.clearRect(0, 0, ring.width, ring.height);
    if (!spot.wide || !ring.width) return;
    const ratio = Math.min(devicePixelRatio, 2), w = ring.width / ratio, h = ring.height / ratio, { x, y, wide, high } = spot;
    const coin = (c: Omit<Pop, "vx" | "vy" | "roll">, there = 1) => {
      // A coin on its side is a little longer than its radius says.
      const side = c.r * 1.3, show = Math.min(1, Math.max(0, Math.min(c.x, w - c.x, c.y, h - c.y) - side) / 26) * there, r = c.r * (0.7 + 0.3 * show);
      faded(over, c.x, c.y, r, show * show * (3 - 2 * show), (on) => drawCoin(on, c.x, c.y, r, c.lean, c.turn, c.metal));
    };
    over.setTransform(ratio, 0, 0, ratio, 0, 0);
    const coins = RING.map((metal, i) => {
      const a = (moving ? now / 5200 : 0.36) * Math.PI * 2 + (i / RING.length) * Math.PI * 2 + i * 0.35, front = Math.sin(a);
      return { metal, front, x: x + wide / 2 + Math.cos(a) * (wide / 2 + 6), y: y + high / 2 + front * (high / 2 + 3) + Math.cos(a) * 5, r: 11 + i * 1.5 + front * 2, lean: moving ? Math.sin(now / 900 + i * 2) * 1.15 : 0.5 + i * 0.3, turn: -0.4 + i * 0.4 };
    });
    over.save();
    over.beginPath(); over.rect(0, 0, w, h);
    for (const b of shields.length ? shields : [spot]) over.rect(b.x, b.y, b.wide, b.high);
    over.clip("evenodd");
    for (const c of coins) if (c.front < 0 || shields.length) coin(c);
    // They jump out from behind the button and are gone by its foot, so they never lie on the words under it.
    for (const c of pops) coin(c, Math.min(1, Math.max(0, (y + high - c.y) / (high * 0.7))));
    over.restore();
    if (!shields.length) for (const c of coins) if (c.front >= 0) coin(c);
  }

  /** On the page, and not still hidden behind a closing screen that has not torn yet. */
  const awake = () => seen && document.documentElement.dataset.rip !== "shut";
  function tick(now: number) {
    loop = 0;
    if (!awake() || document.hidden || calm() || gone) { last = 0; return; }
    const passed = last ? (now - last) / 1000 : 0.016, dt = Math.min(passed, 0.05);
    last = now;
    // A slow graphics chip gets fewer pixels, not fewer frames.
    // While the page tears, two more scenes share the chip. That says nothing about the studio on its own.
    const tearing = document.documentElement.dataset.rip === "open";
    if (!tearing) slow = passed > 0.026 && passed < 0.2 ? slow + 1 : Math.max(0, slow - 0.5);
    if (slow > 24 && level < 2) { slow = 0; level++; size(); }
    for (let i = 0; i < 3; i++) for (const s of [storm, tall, sway, snap, tiltX, tiltY, lift]) s.step(dt / 3);
    // A wild storm spins about seven times as fast as a calm one.
    const force = Math.max(0, storm.at) / 4, wind = 0.35 + force * force * 1.7 + Math.min(2.5, Math.abs(storm.speed) * 0.35) + (flipAt ? 2 : 0);
    clock += dt * wind; spin = (spin + dt * wind * 0.034) % 1;
    count++;
    if (live && count % (tearing ? 4 : 2) === 0) live.draw(clock, Math.min(1, force * 0.35 + Math.abs(storm.speed) * 0.08), 0.5);
    for (const c of pops) { c.vy += 1500 * dt; c.x += c.vx * dt; c.y += c.vy * dt; c.lean += c.roll * dt; }
    while (pops.length && pops[0]!.vy > 0 && pops[0]!.y > spot.y + spot.high) pops.shift();
    if (!tearing || count % 2) paint(now);
    loop = requestAnimationFrame(tick);
  }
  const wake = () => { if (!loop && !gone && awake() && !calm()) loop = requestAnimationFrame(tick); else if (!loop && !gone) { settle(); paint(performance.now()); } };
  /** Without motion everything is already where it is going. */
  const settle = () => { if (next) { card = next; next = undefined; } before = undefined; flipAt = 0; pops.length = 0; for (const s of [storm, tall, sway, snap, tiltX, tiltY, lift]) s.jump(s.to); storm.jump(card.storm); tall.jump(card.shape === "story" ? 1 : 0); };

  async function open() {
    if (opening || calm()) return;
    opening = true;
    const phone = matchMedia("(max-width: 720px)").matches, made = await openStorm(phone ? 60 : 84, phone ? 64 : 128).catch(() => null);
    if (!made) return;
    await sculpt(made).catch(() => {});
    if (gone) { made.stop(); return; }
    // If the chip takes this storm away again, the still picture stands in.
    made.canvas.addEventListener("webglcontextlost", () => { live = null; });
    live = made;
    size();
    for (let i = 0; i < 4; i++) live.draw(clock, 0, 0.5);
  }

  const watch = new ResizeObserver(size), view = new IntersectionObserver(([entry]) => { seen = !!entry?.isIntersecting; if (seen) { void open(); wake(); } }, { rootMargin: "10% 0px" });
  const mode = new MutationObserver(() => { if (seen) void open(); wake(); });
  const point = (e: PointerEvent) => {
    if (e.pointerType !== "mouse" || !awake()) return;
    const r = frame.getBoundingClientRect(), x = (e.clientX - r.left - r.width / 2) / r.width, y = (e.clientY - r.top - r.height / 2) / r.height, near = Math.max(Math.abs(x), Math.abs(y)) < 1.1;
    tiltY.to = near ? Math.max(-1, Math.min(1, x * 1.6)) * 13 : 0; tiltX.to = near ? Math.max(-1, Math.min(1, y * 1.6)) * -9 : 0;
  };
  const leave = () => { tiltX.to = tiltY.to = 0; };
  watch.observe(canvas); watch.observe(ring); view.observe(frame);
  mode.observe(document.documentElement, { attributes: true, attributeFilter: ["data-motion", "data-rip"] });
  addEventListener("pointermove", point, { passive: true });
  document.documentElement.addEventListener("pointerleave", leave);
  document.addEventListener("visibilitychange", wake);

  return {
    /** Draws once more, for when a font or the storm came late. A card in motion does so by itself. */
    refresh() { if (!loop && !gone) paint(performance.now()); },
    show(to: Card, flip = false) {
      const from = next ?? card;
      if (calm() || !awake()) { card = to; next = undefined; settle(); paint(performance.now()); return; }
      tall.to = to.shape === "story" ? 1 : 0;
      if (to.shape !== from.shape) { sway.speed += 9; lift.speed -= 0.9; }
      if (flip) { next = to; flipAt = performance.now(); sway.speed += 7; }
      else if (next) next = to;
      else {
        if (to.color !== from.color) { before = card; inkedAt = performance.now(); lift.speed -= 0.7; }
        if (to.word !== from.word || to.name !== from.name) snap.speed += 6;
        if (to.storm !== from.storm) { storm.to = to.storm; sway.speed += (to.storm - from.storm) * 5; }
        card = to;
      }
      wake();
    },
    /** The card is pressed like a stamp, and coins jump out of the button. */
    pop() {
      if (calm() || !spot.wide) return;
      lift.speed -= 1.6; sway.speed += 5;
      for (let i = 0; i < 9; i++) pops.push({ x: spot.x + spot.wide * (0.15 + 0.7 * (i / 8)), y: spot.y + 8, vx: (i - 4) * 26 + (Math.random() - 0.5) * 50, vy: -270 - Math.random() * 100, r: 8 + Math.random() * 8, lean: Math.random() * 3, roll: 6 + Math.random() * 8, turn: (Math.random() - 0.5) * 1.6, metal: (["pink", "green", "chalk", "deep"] as const)[i % 4]! });
      wake();
    },
    stop() {
      gone = true; cancelAnimationFrame(loop);
      watch.disconnect(); view.disconnect(); mode.disconnect(); live?.stop();
      removeEventListener("pointermove", point); document.documentElement.removeEventListener("pointerleave", leave); document.removeEventListener("visibilitychange", wake);
    },
  };
}
