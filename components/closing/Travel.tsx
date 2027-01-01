"use client";

import { useEffect } from "react";

/** The way through the opening, in screens, and how long it takes. */
const RUN = 1.25, TIME = 1700;
const ease = (v: number) => (v < 0.5 ? 4 * v ** 3 : 1 - (2 - 2 * v) ** 3 / 2);

/**
 * Every link to the card plays the whole opening and lands where the studio fills the window. From far away it first jumps
 * to the closing screen. The reader's own scroll takes over at once. Without the moving page the link stays a plain link.
 */
export function Travel() {
  useEffect(() => {
    const root = document.documentElement, off = new AbortController(), on = { signal: off.signal, passive: true };
    let frame = 0;
    const stop = () => { cancelAnimationFrame(frame); frame = 0; };

    document.addEventListener("click", (event) => {
      if (event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = (event.target as Element).closest?.<HTMLAnchorElement>('a[href="#card"]'), closing = document.getElementById("closing"), title = document.getElementById("card-title");
      if (!link || !closing || !title) return;
      stop();
      // After the menu has closed and given its focus back.
      requestAnimationFrame(() => title.focus({ preventScroll: true }));
      if (root.dataset.stage !== "on" || root.dataset.motion === "off") return;
      event.preventDefault();
      if (location.hash !== "#card") history.pushState(null, "", "#card");

      const goal = () => Math.ceil(closing.getBoundingClientRect().bottom + scrollY), to = goal(), run = RUN * innerHeight;
      if (to - scrollY > run) scrollTo({ top: to - run, behavior: "instant" });
      const from = scrollY, time = TIME * Math.min(1, Math.max(0.35, Math.abs(to - from) / run));
      let began = 0;
      const step = (now: number) => {
        began ||= now;
        const k = Math.min(1, (now - began) / time);
        scrollTo({ top: from + (goal() - from) * ease(k), behavior: "instant" });
        frame = k < 1 ? requestAnimationFrame(step) : 0;
      };
      frame = requestAnimationFrame(step);
    }, { signal: off.signal });
    addEventListener("wheel", stop, on);
    addEventListener("touchstart", stop, on);
    addEventListener("keydown", (event) => { if (["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End", " ", "Tab", "Escape"].includes(event.key)) stop(); }, on);
    return () => { stop(); off.abort(); };
  }, []);
  return null;
}
