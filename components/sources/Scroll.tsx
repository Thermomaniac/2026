"use client";

import { useEffect, useRef, type PointerEvent, type ReactNode } from "react";
import s from "./scroll.module.css";

/**
 * A box that scrolls, with a coin on a ruler in place of the browser's bar. The scrolling itself stays the browser's own, so
 * wheel, touch and keys work as anywhere. The coin only follows, and can be taken by hand.
 */
export function Scroll({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null), rail = useRef<HTMLDivElement>(null), coin = useRef<HTMLSpanElement>(null);
  /** Where on the coin it was taken. */
  const grip = useRef<number | null>(null);

  useEffect(() => {
    const view = box.current!, bar = rail.current!, disc = coin.current!;
    let frame = 0;
    const draw = () => {
      frame = 0;
      const tall = view.clientHeight, long = view.scrollHeight - tall, way = bar.clientHeight - disc.offsetHeight;
      view.toggleAttribute("data-short", long < 2);
      // Safari scrolls past both ends and springs back. The coin stays on its ruler.
      const at = long > 1 ? Math.min(1, Math.max(0, view.scrollTop / long)) : 0;
      view.style.setProperty("--view", `${tall}px`);
      bar.style.setProperty("--y", `${(at * way).toFixed(1)}px`);
      // It rolls down the ruler without slipping.
      bar.style.setProperty("--roll", `${((at * way) / (disc.offsetHeight / 2)).toFixed(3)}rad`);
      view.toggleAttribute("data-end", view.scrollTop > long - 8);
    };
    const ask = () => { frame ||= requestAnimationFrame(draw); };
    // The words grow when the data notes open.
    const watch = new ResizeObserver(ask);
    watch.observe(view); for (const child of view.children) watch.observe(child);
    view.addEventListener("scroll", ask, { passive: true });
    draw();
    return () => { cancelAnimationFrame(frame); watch.disconnect(); view.removeEventListener("scroll", ask); };
  }, []);

  const drag = (event: PointerEvent) => {
    if (grip.current === null) return;
    const view = box.current!, area = rail.current!.getBoundingClientRect(), way = area.height - coin.current!.offsetHeight;
    view.scrollTop = ((event.clientY - area.top - grip.current) / way) * (view.scrollHeight - view.clientHeight);
  };
  const take = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button || !event.isPrimary) return;
    event.preventDefault();
    const disc = coin.current!.getBoundingClientRect(), on = event.clientY >= disc.top && event.clientY <= disc.bottom;
    // A press beside the coin brings it there.
    grip.current = on ? event.clientY - disc.top : disc.height / 2;
    event.currentTarget.setPointerCapture(event.pointerId); event.currentTarget.dataset.held = "";
    if (!on) drag(event);
  };
  const drop = (event: PointerEvent<HTMLDivElement>) => { grip.current = null; delete event.currentTarget.dataset.held; };

  return (
    <div ref={box} className={s.box} tabIndex={-1}>
      <div className={s.hold} aria-hidden="true">
        <div className={s.fade} />
        <div ref={rail} className={s.rail} onPointerDown={take} onPointerMove={drag} onPointerUp={drop} onPointerCancel={drop} onLostPointerCapture={drop}>
          <span ref={coin} className={s.coin}>
            <svg viewBox="0 0 28 28"><circle cx="14" cy="14" r="10.6" /><path d="M14 14c1.2-1.6 3.6-.4 3.2 1.8-.5 2.800-4.600 3.400-6.300.800-2-3.200.500-7.400 4.400-7.200" /></svg>
          </span>
        </div>
      </div>
      {children}
    </div>
  );
}
