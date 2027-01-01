import type { Outline } from "./digits";
import type { Landing, Sky, Wind, wind as Blow } from "./wind";

/** What is known about this visit before anything is painted. */
export type Visit = { motion: boolean; path: string; hash: string; type: string; inside: boolean; scrolled: number };

/** Only a fresh look at the top of the front page gets the opening. Sent to the browser as text. */
export function opens({ motion, path, hash, type, inside, scrolled }: Visit) {
  if (!motion || path !== "/" || hash) return false;
  // A reload may open again at the top. Otherwise it is for people who arrive, not for those who come back.
  return type === "reload" ? scrolled < 0.3 : type !== "back_forward" && !inside;
}

/** Runs in the head, before anything is painted, so the page never flashes up before the dark. Sent to the browser as text. */
export function decide(may: typeof opens) {
  const root = document.documentElement.dataset;
  let scrolled = 0;
  // A reload keeps its place on the page, and that is not known yet at this point. No storage, no memory.
  try { scrolled = Number(sessionStorage.getItem("y")); } catch { /* As above. */ }
  addEventListener("pagehide", () => { try { sessionStorage.setItem("y", String(scrollY / innerHeight)); } catch { /* As above. */ } });
  const entry = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
  if (!may({ motion: !matchMedia("(prefers-reduced-motion: reduce)").matches, path: location.pathname, hash: location.hash, type: entry?.type ?? "navigate", inside: document.referrer.startsWith(location.origin + "/"), scrolled })) return;
  root.intro = "on";
  // It stays for the whole visit: the hero does not land a second time.
  root.opened = "";
}

/**
 * Runs while the page is still being read, right behind the canvas. It plays the wind, waits until the page under it is
 * really there, hands the year over and goes. `html[data-intro]` is "on" while it waits and "leave" while it lands.
 * Sent to the browser as text, so it can only use its arguments.
 */
export function open(wind: typeof Blow, digits: Record<"tall" | "wide", Outline[]>) {
  const root = document.documentElement, FIRST = 620, LIMIT = 6000;
  if (root.dataset.intro !== "on") return;
  const canvas = document.getElementById("intro") as HTMLCanvasElement, began = performance.now();
  let leaving = false, worker: Worker | undefined, ears: AbortController | undefined, tell: (to: Landing | null) => void = () => {}, poll = 0, late = 0;

  const finish = () => {
    clearInterval(poll); clearTimeout(late); ears?.abort(); worker?.terminate(); tell = () => {};
    delete root.dataset.intro;
  };
  /** The page's own year: its left edge, its baseline and its size, on the same pixels as the browser sets it. */
  const landing = (rate: number): Landing | null => {
    const year = [...document.querySelectorAll<HTMLElement>("#top [aria-hidden]")].find((node) => node.textContent === "2026" && node.getClientRects().length), first = year?.firstElementChild;
    if (!year || !first) return null;
    const z = devicePixelRatio, box = year.getBoundingClientRect(), em = parseFloat(getComputedStyle(year).fontSize), line = parseFloat(getComputedStyle(first).height), up = Math.round(0.795 * em * z), down = Math.round(0.24 * em * z);
    return { x: Math.round(box.left * z) / z, y: Math.round(box.top * z + Math.floor((line * z - up - down) / 2) + up) / z, em, eye: [box.left + box.width * 0.84, box.top + em * 0.2], rate };
  };
  const leave = (rate: number) => {
    if (leaving) return;
    leaving = true; clearInterval(poll);
    // Nobody is looking, or the page was moved after all.
    if (document.hidden || scrollY > 1) return finish();
    try { const to = landing(rate); root.dataset.intro = "leave"; tell(to); clearTimeout(late); late = window.setTimeout(finish, 2400 / rate); } catch { finish(); }
  };
  const ready = () => {
    if (document.readyState === "loading" || document.fonts.status !== "loaded") return false;
    return root.dataset.stage === "off" || (!!root.dataset.cut && !!document.querySelector("[data-ready] canvas[data-formed]"));
  };

  late = window.setTimeout(() => leave(2), LIMIT);
  try {
    ears = new AbortController();
    const on = { signal: ears.signal, capture: true, passive: false };
    const flat = matchMedia("(min-width: 721px) and (min-aspect-ratio: 1/1)").matches, sky: Sky = { w: canvas.clientWidth, h: canvas.clientHeight, z: Math.min(devicePixelRatio, 2), digits: digits[flat ? "wide" : "tall"], gap: flat ? -0.03 : -0.02 };
    const run = (made: Wind, done: () => void) => { const next = (ms: number) => { if (made.play(ms)) requestAnimationFrame(next); else done(); }; requestAnimationFrame(next); return made; };
    if (typeof Worker === "function" && "transferControlToOffscreen" in canvas) {
      // In a worker it keeps moving while the page is being put together.
      const url = URL.createObjectURL(new Blob([`self.requestAnimationFrame??=(f)=>setTimeout(()=>f(performance.now()),16);const run=${run},wind=${wind};let made;onmessage=(e)=>{made?made.leave(e.data):made=run(wind(...e.data),()=>postMessage(0))}`], { type: "text/javascript" })), sheet = canvas.transferControlToOffscreen();
      const hired = worker = new Worker(url);
      hired.onmessage = hired.onerror = finish;
      hired.postMessage([sheet, sky], [sheet]); tell = (to) => hired.postMessage(to);
    } else tell = run(wind(canvas, sky), finish).leave;

    // Anything the reader does ends it at once. The press itself only does that.
    const skip = (event: Event) => {
      const key = event as KeyboardEvent;
      if (event.type === "keydown" && (key.metaKey || key.ctrlKey || key.altKey || ["Shift", "Meta", "Control", "Alt"].includes(key.key))) return;
      if (event.cancelable) event.preventDefault();
      event.stopPropagation(); if (event.type !== "touchmove") leave(2.2);
    };
    for (const type of ["pointerdown", "click", "keydown", "wheel", "touchmove"]) addEventListener(type, skip, on);
    addEventListener("resize", () => { if (canvas.clientWidth !== sky.w) finish(); }, on);
    addEventListener("pagehide", finish, on);
    poll = window.setInterval(() => { if (performance.now() - began >= FIRST && ready()) leave(1); }, 40);
  } catch { finish(); }
}
