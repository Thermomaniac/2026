import { RIP } from "../scene/journey.ts";

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (v: number) => v * v * (3 - 2 * v);

/** The slit opens in the middle first, and only then do the halves leave. */
const LATE = 0.05, POWER = 1.45;
/** How far each half has gone, 0 to 1. `p` is how far the reader has scrolled through the opening. */
export const parted = (p: number) => clamp((p - LATE) / (1 - LATE)) ** POWER;
/** The other way round: when a half has gone that far. */
export const when = (share: number) => LATE + (1 - LATE) * clamp(share) ** (1 / POWER);
/** How far the slit is open at `x`, 0 to 1 across the page, before the halves have moved at all. It is a lens: widest in the middle, shut at both ends. */
export const slit = (p: number, x: number) => smooth(clamp(p / 0.32)) * Math.sin(Math.PI * clamp(x)) ** 1.3;

/** Room past the window for the ragged edge and the white of the paper, in pixels. */
const ROOM = 30;
/** How far a half has to go to be out of sight. The tear is at the middle of the small window, and the large window is a little taller. */
export const reachOf = (middle: number, height: number) => Math.max(middle, height - middle) + ROOM;

/** The same small numbers on every visit, -1 to 1. */
const noise = (i: number) => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return (v - Math.floor(v)) * 2 - 1; };
/** Noise that runs smoothly from one number to the next. */
const wander = (v: number) => { const i = Math.floor(v); return noise(i) + (noise(i + 1) - noise(i)) * smooth(v - i); };
/** The line of the tear around the middle, in pixels: long soft waves with short fibres on them. */
export const line = (x: number, wide: number) => wander((x * wide) / 210) * 7 + wander((x * wide) / 38 + 400) * 2.4 + wander((x * wide) / 9 + 900) * 1.3;
/** How much white paper shows past the print, in pixels. Never the same on both halves. */
const paper = (x: number, wide: number, half: number) => 3.5 + 3 * wander((x * wide) / 90 + half * 70) + 1.6 * wander((x * wide) / 12 + half * 300);

type Half = { box: HTMLElement; rim: HTMLElement; face: HTMLElement; copy: HTMLCanvasElement; page: CanvasRenderingContext2D };

/**
 * Tears the closing screen in two along its middle and pulls the halves off the card studio, which waits right behind them.
 * The scene is still drawn once: each half gets a copy of its part of that picture. Everything follows from the scroll position.
 */
export function createRip(source: HTMLCanvasElement) {
  const root = document.documentElement, boxes = [...document.querySelectorAll<HTMLElement>("[data-half]")], under = document.querySelector<HTMLElement>("[data-studio]");
  if (boxes.length !== 2 || !under) return null;
  const halves = boxes.map((box): Half => {
    const [rim, face] = [...box.children] as [HTMLElement, HTMLElement], copy = face.firstElementChild as HTMLCanvasElement;
    return { box, rim, face, copy, page: copy.getContext("2d")! };
  });
  const mist = halves[0]!.face.lastElementChild as HTMLElement, stop = new AbortController();
  let from = Infinity, to = Infinity, screen = 1, middle = 0, wide = 0, high = 0, reach = 1, p = -1, state = "", cut = -1;
  /** Where each copy starts and how tall it is, in pixels of the scene's canvas. */
  let parts: [number, number][] = [];

  /** The page was laid out again. `top` is the top of the closing section and `small` is the height of the small window. */
  const measure = (top: number, small: number) => {
    screen = small; from = top + RIP.from * small; to = top + RIP.to * small;
    middle = small / 2; wide = source.clientWidth; high = halves[0]!.box.offsetHeight; reach = reachOf(middle, high);
    p = cut = -1;
  };

  /** Copies are only as large as they have to be, and only there while they are near. */
  const fit = () => {
    const scale = source.height / source.clientHeight, shift = source.getBoundingClientRect().top;
    parts = halves.map(({ copy }, i) => {
      const top = i ? middle - ROOM : 0, bottom = i ? high : middle + ROOM, y = Math.round((top - shift) * scale), h = Math.round((bottom - top) * scale);
      if (copy.width !== source.width || copy.height !== h) { copy.width = source.width; copy.height = h; }
      copy.style.top = `${top}px`; copy.style.height = `${h / scale}px`;
      return [y, h];
    });
  };
  const drop = () => { if (parts.length) { parts = []; for (const { copy } of halves) copy.width = copy.height = 0; } };

  const shape = () => {
    const open = Math.min(1, p / 0.32);
    if (open === cut) return;
    cut = open;
    const steps = Math.ceil(wide / 9), most = Math.min(high * 0.075, wide * 0.07), show = Math.min(1, p * 14);
    halves.forEach(({ rim, face }, i) => {
      const way = i ? 1 : -1, print: string[] = [], torn: string[] = [];
      for (let n = 0; n <= steps; n++) {
        const x = n / steps, y = middle + line(x, wide) + way * most * slit(p, x), at = `${(x * wide).toFixed(1)}px`;
        print.push(`${at} ${y.toFixed(1)}px`);
        torn.push(`${at} ${(y - way * Math.max(0.6, paper(x, wide, i)) * show).toFixed(1)}px`);
      }
      const ends = i ? `100% 100%,0% 100%` : `100% 0%,0% 0%`;
      face.style.clipPath = `polygon(${print.join(",")},${ends})`;
      rim.style.clipPath = `polygon(${torn.join(",")},${ends})`;
    });
  };

  const say = (next: string) => { if (state !== next) root.dataset.rip = state = next; };

  /** Puts both halves where this scroll position has them. */
  const place = (y: number) => {
    const next = clamp((y - from) / (to - from));
    if (next === 0 || next === 1) {
      say(next ? "done" : "shut");
      if (y < from - screen * 0.6 || y > to + screen * 0.6) drop(); else if (!parts.length) fit();
      p = next;
      return;
    }
    if (!parts.length) fit();
    if (next !== p) {
      p = next;
      shape();
      const gone = (parted(p) * reach).toFixed(1);
      mist.style.transform = `translate3d(0,${gone}px,0)`;
      mist.style.opacity = Math.min(1, +gone / 40).toFixed(2);
      halves[0]!.box.style.transform = `translate3d(0,-${gone}px,0)`;
      halves[1]!.box.style.transform = `translate3d(0,${gone}px,0)`;
    }
    say("open");
  };
  /** Right after the scene was drawn, in the same frame, while its picture is still there to be read. */
  const copy = () => {
    if (state !== "open") return;
    halves.forEach(({ page, copy }, i) => {
      const [y, h] = parts[i]!;
      page.globalCompositeOperation = "copy";
      page.drawImage(source, 0, y, copy.width, h, 0, 0, copy.width, h);
    });
  };

  // Tab goes from the last words straight into the studio, so the studio opens for it.
  under.addEventListener("focusin", (event) => {
    if ((event.target as HTMLElement).tabIndex >= 0 && scrollY < to - 1) requestAnimationFrame(() => { if (scrollY < to) scrollTo({ top: to, behavior: "instant" }); });
  }, { signal: stop.signal });

  return {
    measure, place, copy,
    dispose() {
      stop.abort(); drop();
      delete root.dataset.rip;
      for (const { box, rim, face } of halves) for (const node of [box, rim, face, mist]) node.removeAttribute("style");
    },
  };
}

/** The scroll positions at which the upper edge passes the lower and the upper side of the navbar. */
export function ripMeets(bar: { top: number; bottom: number }, top: number, small: number, large: number): [start: number, end: number] {
  const middle = small / 2, reach = reachOf(middle, large);
  return [bar.bottom, bar.top].map((y) => top + (RIP.from + (RIP.to - RIP.from) * when((middle - y) / reach)) * small) as [number, number];
}
