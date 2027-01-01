import { SITE } from "../../content/card.ts";
import { SIZE, type Card, type Color } from "./content.ts";
import { drawCoin, faded, type Metal } from "./coin.ts";
import { LEAN, STOPS, TONES } from "../../scene/shine.ts";
import { canSpace, fitText, loud, type Measure } from "./text.ts";

type Ctx = CanvasRenderingContext2D;
export type Kit = { display: string; sans: string; storm: CanvasImageSource | null; /** Settles when everything has come, also what came too late for the first drawing. */ late?: Promise<void> };
/** Where the card is between two choices. The finished card, which is what gets saved, is `still`. */
export type Moment = {
  storm: number;
  /** 0 is a post, 1 is a story. */
  tall: number;
  /** How far the coins have flown, in turns. */
  spin: number;
  sway: number;
  /** A shake of the ticket after its word changed. */
  snap: number;
  /** Only on screen: how far coins may leave the card before they have to be gone, and light that slides over it. */
  air?: Air;
  light?: number;
};
export type Air = { side: number; top: number; bottom: number };
export const still = (card: Card): Moment => ({ storm: card.storm, tall: card.shape === "story" ? 1 : 0, spin: 0, sway: 0, snap: 0 });

export const WIDTH = SIZE.post.width;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const heightAt = (tall: number) => mix(SIZE.post.height, SIZE.story.height, tall);

const PALE = "#e1eae4", INK = "#0f2a25", MARK = "#a8106f", LIGHT = "#ff93d0";
/** The dark card is deeper than the ground it lies on, or the two would melt together. */
const DEEP = "#071613";
export type Look = { page: string; year: string; paper: string; onPaper: string; stub: string; onStub: string };
export const LOOK: Record<Color, Look> = {
  pale: { page: PALE, year: INK, paper: MARK, onPaper: "#ffffff", stub: INK, onStub: PALE },
  pink: { page: LIGHT, year: INK, paper: PALE, onPaper: INK, stub: MARK, onStub: "#ffffff" },
  dark: { page: DEEP, year: PALE, paper: LIGHT, onPaper: INK, stub: PALE, onStub: INK },
};

type Width = "ultra-condensed" | "extra-condensed" | "condensed" | "semi-condensed" | "normal" | "semi-expanded" | "expanded" | "extra-expanded";
const WIDTHS: Width[] = ["ultra-condensed", "extra-condensed", "condensed", "semi-condensed", "normal", "semi-expanded", "expanded", "extra-expanded"];
type Face = { family: string; weight: number; width?: Width; spacing?: number };

function setFont(ctx: Ctx, face: Face, size: number, text: string) {
  // Safari has no fontStretch, but reads the same word inside the font line.
  ctx.font = `${face.weight} ${face.width ?? "normal"} ${size}px ${face.family}, sans-serif`;
  if ("fontStretch" in ctx) ctx.fontStretch = face.width ?? "normal";
  if ("letterSpacing" in ctx) ctx.letterSpacing = face.spacing && canSpace(text) ? `${face.spacing * size}px` : "0px";
}

/** Measuring is slow and the same texts come back every frame, so each is measured once at 100px. */
type Size = { wide: number; left: number; right: number; up: number; down: number };
const sizes = new Map<string, Size>();
function sizeOf(ctx: Ctx, face: Face, text: string): Size {
  const key = `${face.family}|${face.weight}|${face.width}|${face.spacing}|${text}`;
  let size = sizes.get(key);
  if (!size) {
    setFont(ctx, face, 100, text);
    const m = ctx.measureText(text);
    size = { wide: m.width, left: m.actualBoundingBoxLeft, right: m.actualBoundingBoxRight, up: m.actualBoundingBoxAscent, down: m.actualBoundingBoxDescent };
    if (sizes.size > 400) sizes.clear();
    sizes.set(key, size);
  }
  return size;
}
const measurer = (ctx: Ctx, face: Face): Measure => (text) => sizeOf(ctx, face, text).wide;

function write(ctx: Ctx, face: Face, text: string, size: number, x: number, y: number, color: string) {
  setFont(ctx, face, size, text);
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

/** A card is mostly seen small, so its light is stronger than that of the opening. */
const STRONG = 1.4;
/** The colour of the year at every stop of the light. A crisp edge gets half a pixel on both sides, or it would have steps. */
const shone = ({ base, light, still }: (typeof TONES)["ink" | "pale"]) => {
  const [a, b] = [base, light].map((hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)));
  return STOPS.map(([at, much], i) => ({ at, soft: STOPS[i + 1]?.[0] === at ? -0.6 : STOPS[i - 1]?.[0] === at ? 0.6 : 0, color: `rgb(${a!.map((v, k) => Math.round(mix(v, b![k]!, much * Math.min(1, still * STRONG)))).join(" ")})` }));
};
const INKS = { pale: shone(TONES.ink), pink: shone(TONES.ink), dark: shone(TONES.pale) } satisfies Record<Color, unknown>;
/**
 * The light of the opening as a fill that crosses the whole year. Every digit takes its own part of it, however it is turned and squeezed.
 * `from` is where the edge of the light meets the top of the card, and `digit` is the width of one digit.
 */
function shineFill(ctx: Ctx, color: Color, from: number, digit: number, at: { x: number; y: number; turn: number; wide: number; high: number }) {
  const c = Math.cos(at.turn), s = Math.sin(at.turn), ax = (c + LEAN * s) * at.wide, ay = (LEAN * c - s) * at.high, l = ax * ax + ay * ay;
  const start = STOPS[0]![0] * digit, long = STOPS.at(-1)![0] * digit + 1 - start, u = (d: number) => (d + from - at.x - LEAN * at.y) / l;
  const fill = ctx.createLinearGradient(ax * u(start), ay * u(start), ax * u(start + long), ay * u(start + long));
  for (const stop of INKS[color]) fill.addColorStop(Math.min(1, Math.max(0, (stop.at * digit + stop.soft - start) / long)), stop.color);
  return fill;
}

/** A steady stream of numbers, so the same card always has the same coins. */
function stream(seed: number) {
  let s = seed;
  return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const METAL: Metal[] = ["green", "deep", "pink", "chalk", "green", "deep", "pink"], COUNT = 56;
const COINS = (() => {
  const next = stream(77);
  return Array.from({ length: COUNT }, (_, i) => ({
    // The storm strength at which this coin takes off.
    from: 4 * Math.pow(i / COUNT, 0.62) - 0.35,
    up: 0.06 + next() * 0.86, out: 1.1 + next() * 1.15, at: next() * Math.PI * 2, size: 13 + Math.pow(next(), 2.4) * 56,
    // Every coin makes whole turns, some two, so a full round ends where it began.
    laps: next() < 0.3 ? 2 : 1, tumble: next() < 0.5 ? 2 : 3,
    lean: next() * 1.45, turn: (next() - 0.5) * 2.2, metal: METAL[i % METAL.length]!,
  }));
})();
/** Half the width of the funnel and its middle at a height from 0 to 1, as shares of the picture's height. Read off storm.webp. */
const funnel = (up: number) => ({ half: up < 0.14 ? 0.2 : 0.075 + Math.pow(up, 2) * 0.25, mid: 0.055 * Math.sin((up - 0.12) * 5) });

const ease = (from: number, to: number, x: number) => { const t = Math.min(1, Math.max(0, (x - from) / (to - from))); return t * t * (3 - 2 * t); };

/** A coin `past` the edge of the paper slows down and fades, so it is gone before its `room` ends and nothing has to cut it. */
export function dissolve(past: number, room: number): { at: number; show: number } {
  const limit = Math.max(room, 1) * 0.8;
  return { at: past <= 0 ? past : (past * limit) / (past + limit), show: 1 - ease(limit * -0.4, limit * 2.4, past) };
}

/** Draws one card, in units of the saved image. The preview and the saved file both come from here. */
export function drawCard(ctx: Ctx, card: Card, kit: Kit, moment: Moment = still(card)) {
  const W = WIDTH, H = heightAt(moment.tall), look = LOOK[card.color], tall = moment.tall, force = moment.storm / 4, blow = ease(0.6, 4, moment.storm);
  ctx.textAlign = "left"; ctx.textBaseline = "alphabetic"; ctx.direction = "ltr";
  ctx.imageSmoothingQuality = "high";

  const inside = () => { ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, H); ctx.clip(); };
  inside();
  ctx.fillStyle = look.page;
  ctx.fillRect(0, 0, W, H);

  /* The ticket sets how much room the year has. */
  const paper = { width: W - 72, height: 306 }, ticketTop = H - mix(70, 210, tall) - paper.height - (card.name ? 54 : 0);

  /* The year: one row on a post, two on a story. A strong storm pushes it down and knocks its digits about. */
  const yearTop = mix(mix(96, 300, blow), mix(170, 490, blow), tall), yearEnd = ticketTop + mix(56, 30, tall), side = 46, gap = 20;
  const knocks = [[-3.2, -4, 12], [2.4, 4, -22], [-3.4, 6, 10], [4.6, 8, -14]] as const;
  const cell = { w: mix((W - side * 2 - gap * 3) / 4, (W - side * 2 - gap) / 2, tall), h: mix(yearEnd - yearTop, (yearEnd - yearTop - gap) / 2, tall) };
  // The edge of the light crosses the middle of the year near its centre, and slides when the card sways.
  const from = W * (0.53 + moment.sway * 0.14) + (LEAN * (yearTop + yearEnd)) / 2;
  const year = (i: number) => {
    const row = i >> 1, column = i & 1, { w, h } = cell;
    const x = mix(side + (w + gap) * i, side + (w + gap) * column, tall), y = yearTop + mix(0, (h + gap) * row, tall);
    // Squeezed letters lose the holes in 0 and 6 when they are too heavy.
    const d = "2026"[i]!, weight = Math.round(mix(66, 90, ease(0.26, 0.6, w / h))) * 10;
    // The cut of the letter whose own shape is nearest to the room it has.
    const face = (width: Width): Face => ({ family: kit.display, weight, width });
    const off = (width: Width) => { const m = sizeOf(ctx, face(width), "0"); return Math.abs(Math.log((m.left + m.right) / (m.up + m.down) / (w / h))); };
    const best = WIDTHS.reduce((a, b) => (off(b) < off(a) ? b : a)), m = sizeOf(ctx, face(best), d), [angle, dx, dy] = knocks[i]!;
    ctx.save();
    const at = { x: x + w / 2 + dx * blow, y: y + h / 2 + dy * blow, turn: ((angle * blow + moment.sway * (i % 2 ? 3 : -3)) * Math.PI) / 180, wide: w / (m.left + m.right) / 4, high: h / (m.up + m.down) / 4 };
    ctx.translate(at.x, at.y);
    ctx.rotate(at.turn);
    ctx.scale(at.wide, at.high);
    setFont(ctx, face(best), 400, d);
    ctx.fillStyle = shineFill(ctx, card.color, from, cell.w, at);
    ctx.fillText(d, (m.left - (m.left + m.right) / 2) * 4, (m.up - (m.up + m.down) / 2) * 4);
    ctx.restore();
  };
  [0, 1, 2, 3].forEach(year);

  /* The storm stands at the bottom of the card and grows with its strength. */
  const foot = H + mix(26, 6, tall), stormHeight = mix(mix(760, 1000, tall), mix(1590, 2200, tall), Math.pow(force, 0.85)), middle = W * mix(0.7, mix(0.5, 0.52, tall), blow);
  const coins = COINS.map((c) => {
    const f = funnel(c.up), a = c.at + moment.spin * Math.PI * 2 * c.laps, away = c.out * (0.8 + 0.5 * force) * f.half * stormHeight + 24, near = Math.sin(a);
    const grown = ease(0, 0.5, moment.storm - c.from);
    return { ...c, near, x: middle + f.mid * stormHeight + Math.cos(a) * away, y: foot - 90 - c.up * stormHeight * 0.86 + near * away * 0.2, show: 1, r: c.size * (0.86 + near * 0.26) * grown * (0.7 + 0.3 * force), lean: c.lean + moment.spin * Math.PI * 2 * c.tumble };
  }).map((c) => {
    if (!moment.air) return c;
    const { side, top, bottom } = moment.air, left = c.x < W / 2, high = c.y < H / 2, x = dissolve(left ? -c.x : c.x - W, side), y = dissolve(high ? -c.y : c.y - H, high ? top : bottom), show = x.show * y.show;
    return { ...c, x: left ? -x.at : W + x.at, y: high ? -y.at : H + y.at, show, r: c.r * (0.7 + 0.3 * show) };
  }).filter((c) => c.r > 1);
  const fly = (c: (typeof coins)[number]) => faded(ctx, c.x, c.y, c.r, c.show, (ctx) => {
    if (c.r > 9) {
      ctx.save();
      ctx.translate(c.x + c.r * 0.2, c.y + c.r * 0.5); ctx.rotate(c.turn); ctx.scale(1.25, 1.25 * Math.max(0.25, Math.abs(Math.cos(c.lean))));
      const soft = ctx.createRadialGradient(0, 0, c.r * 0.45, 0, 0, c.r);
      soft.addColorStop(0, "rgb(8 26 22 / 0.3)"); soft.addColorStop(1, "rgb(8 26 22 / 0)");
      ctx.fillStyle = soft; ctx.fillRect(-c.r, -c.r, c.r * 2, c.r * 2);
      ctx.restore();
    }
    drawCoin(ctx, c.x, c.y, c.r, c.lean, c.turn, c.metal);
  });
  // The saved image ends at the paper. On screen the coins do not.
  if (moment.air) ctx.restore();
  coins.filter((c) => c.near < 0).forEach(fly);
  if (moment.air) inside();
  if (kit.storm) {
    const w = stormHeight * STORM_RATIO;
    ctx.save();
    ctx.translate(middle, foot);
    ctx.rotate(((-1 + force * 4 + moment.sway * 4) * Math.PI) / 180);
    ctx.drawImage(kit.storm, -w * 0.5, -stormHeight, w, stormHeight);
    ctx.restore();
  }
  // It winds in front of the first digits and behind the last ones, so the year and the storm hold each other. A story has less room beside it, so its 0 comes forward too.
  const front = ease(1.3, 1.45, moment.storm);
  for (const [i, shown] of [[1, front * ease(0.4, 0.6, tall)], [2, front], [3, front]] as const) if (shown > 0) { ctx.globalAlpha = shown; year(i); }
  ctx.globalAlpha = 1;
  if (!moment.air) coins.filter((c) => c.near >= 0).forEach(fly);
  ctx.restore();
  if (moment.air) coins.filter((c) => c.near >= 0).forEach(fly);

  ticket(ctx, card, kit, look, { x: 36, y: ticketTop, ...paper, angle: -1.4 - force * 2.2 + moment.sway * 4 + moment.snap * 7, grow: 1 + moment.snap * 0.05 });

  if (moment.light !== undefined) {
    // A lamp above the desk: a band of light that slides as the card tilts.
    inside();
    const x = W * (0.5 + moment.light * 1.3), band = ctx.createLinearGradient(x - 420, 0, x + 420, 360);
    for (const [at, a] of [[0, 0], [0.36, 0.05], [0.47, 0.3], [0.52, 0.34], [0.56, 0.1], [0.7, 0.04], [1, 0]] as const) band.addColorStop(at, `rgb(255 255 255 / ${a * (card.color === "dark" ? 0.45 : 1)})`);
    ctx.fillStyle = band; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = card.color === "dark" ? "rgb(255 147 208 / 0.75)" : "rgb(255 255 255 / 0.6)"; ctx.lineWidth = 6; ctx.strokeRect(0, 0, W, H);
    ctx.restore();
  }
}
/** Width over height of storm.webp. */
const STORM_RATIO = 1535 / 1700;

type Box = { x: number; y: number; width: number; height: number; angle: number; grow: number };
/** The reader's own words, on a paper ticket with a real hole punched in it. A name hangs under it on a stub of its own. */
function ticket(ctx: Ctx, card: Card, kit: Kit, look: Look, box: Box) {
  const { width: w, height: h } = box, hole = 62, left = 128, room = w - left - 62, bold: Face = { family: kit.sans, weight: 700 };
  const shadow = () => { const { a, b } = ctx.getTransform(), scale = Math.hypot(a, b); ctx.shadowColor = "rgb(8 26 22 / 0.42)"; ctx.shadowBlur = 34 * scale; ctx.shadowOffsetY = 16 * scale; };
  ctx.save();
  ctx.translate(box.x + hole, box.y + h / 2);
  ctx.rotate((box.angle * Math.PI) / 180);
  ctx.scale(box.grow, box.grow);
  ctx.translate(-hole, -h / 2);

  if (card.name) {
    const name = fitText(card.name, room - 90, 50, 32, measurer(ctx, bold)), m = sizeOf(ctx, bold, name.text), wide = (m.wide * name.size) / 100 + 76, high = 104;
    const fits = Math.min(1, 70 / (((m.up + m.down) * name.size) / 100)), up = (m.up * name.size * fits) / 100, down = (m.down * name.size * fits) / 100;
    ctx.save();
    ctx.translate(w - 74 - wide, h - 26);
    ctx.rotate((3.2 * Math.PI) / 180);
    ctx.save(); shadow(); ctx.fillStyle = look.stub; ctx.fillRect(0, 0, wide, high); ctx.restore();
    write(ctx, bold, name.text, name.size * fits, 38, 26 + (high - 26) / 2 + (up - down) / 2, look.onStub);
    ctx.restore();
  }

  // The right side is torn off along its perforations.
  const paper = new Path2D(), teeth = 9, tooth = h / teeth;
  paper.moveTo(0, 0); paper.lineTo(w, 0);
  for (let i = 0; i < teeth; i++) { paper.lineTo(w, tooth * (i + 0.22)); paper.arc(w, tooth * (i + 0.5), tooth * 0.28, -Math.PI / 2, Math.PI / 2, true); }
  paper.lineTo(w, h); paper.lineTo(0, h); paper.closePath();
  paper.moveTo(hole + 23, h / 2);
  paper.arc(hole, h / 2, 23, 0, Math.PI * 2, true);
  ctx.save(); shadow(); ctx.fillStyle = look.paper; ctx.fill(paper, "evenodd"); ctx.restore();

  write(ctx, bold, card.caption, 40, left, 70, look.onPaper);
  // Whoever sees the card can find the way to their own.
  write(ctx, bold, SITE, 30, left + room - (sizeOf(ctx, bold, SITE).wide * 30) / 100, 70, look.onPaper);

  // Wide letters for a short word, narrower ones as it gets longer, so every word is as big as it can be.
  const text = loud(card.word), high = 156, options = (["expanded", "normal", "condensed", "extra-condensed"] as Width[]).map((width) => {
    const face: Face = { family: kit.display, weight: 900, width, spacing: -0.015 };
    return { face, ...fitText(text, room, 230, 48, measurer(ctx, face)) };
  });
  const best = options.find((o) => o.size >= 205) ?? options.at(-1)!, m = sizeOf(ctx, best.face, best.text), size = Math.min(best.size, (high / (m.up + m.down)) * 100);
  write(ctx, best.face, best.text, size, left - size * 0.03, 104 + high / 2 + ((m.up - m.down) * size) / 200, look.onPaper);
  ctx.restore();
}

/** What shows for a blink while the card turns over. */
export function drawBack(ctx: Ctx, card: Card, tall: number) {
  const H = heightAt(tall), look = LOOK[card.color];
  ctx.fillStyle = look.paper; ctx.fillRect(0, 0, WIDTH, H);
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, WIDTH, H); ctx.clip();
  ctx.strokeStyle = look.page; ctx.lineWidth = 54;
  for (const arm of [0, Math.PI]) {
    ctx.beginPath();
    for (let i = 0; i < 90; i++) { const a = arm + i * 0.14, d = 30 + i * 13; ctx.lineTo(WIDTH / 2 + Math.cos(a) * d, H / 2 + Math.sin(a) * d); }
    ctx.stroke();
  }
  ctx.restore();
}

let kit: Promise<Kit> | undefined;
/** How long the card waits for its fonts and its storm. After that it shows with what is there. */
const PATIENCE = 4000;
/** The real font of a list. Behind it next/font puts a stand-in made from Arial, which Android does not have, and asking for that one fails the whole list. */
const real = (family: string) => family.split(",")[0]!.trim();
/** Fonts and the storm picture, once. next/font renames its families, so the real names are read off two elements. It never fails: a card in the wrong font is better than none. */
export function loadKit(displayOn: Element, sansOn: Element, stormUrl: string): Promise<Kit> {
  return (kit ??= (async () => {
    const display = getComputedStyle(displayOn).fontFamily, sans = getComputedStyle(sansOn).fontFamily;
    const picture = new Image();
    const made: Kit = { display, sans, storm: null };
    picture.src = stormUrl;
    const all = Promise.allSettled([
      picture.decode().then(() => { made.storm = picture; }),
      document.fonts.load(`900 100px ${real(display)}`), document.fonts.load(`700 40px ${real(sans)}`),
    ]).then(() => document.fonts.ready);
    // What was measured in a stand-in font would be the wrong size in the real one.
    made.late = all.then(() => { sizes.clear(); });
    await Promise.race([made.late, new Promise((late) => setTimeout(late, PATIENCE))]);
    return made;
  })());
}

export async function cardFile(card: Card, kit: Kit, name: string): Promise<File> {
  const canvas = document.createElement("canvas");
  Object.assign(canvas, SIZE[card.shape]);
  drawCard(canvas.getContext("2d")!, card, kit);
  const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/png"));
  if (!blob) throw new Error("The browser could not make the image.");
  return new File([blob], name, { type: "image/png" });
}
