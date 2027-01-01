"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { HOLD_CLICKS } from "@/components/sources/early";
import type { StageData } from "@/lib/stage-data";
import s from "./stage.module.css";

const CHAPTERS = "#top, #energy, #world, #economy, #tech, #jobs, #disasters, #outlook, #closing, #card";

/** Remembers the chapter being read and how far into it, and returns the way back there. The top of the page needs none. */
function mark(chapters: HTMLElement[]): (() => void) | null {
  const line = () => innerHeight * 0.45;
  const node = chapters.findLast((n) => n.getBoundingClientRect().top <= line());
  if (!node || scrollY <= 1) return null;
  const box = node.getBoundingClientRect(), part = (line() - box.top) / box.height;
  return () => {
    const top = node.getBoundingClientRect().top + scrollY;
    // On stage a chapter opens with a camera move, and its words are lit only after it.
    const land = document.documentElement.dataset.stage === "on" ? (parseFloat(getComputedStyle(node).getPropertyValue("--land")) || 0) * innerHeight : 0;
    scrollTo({ top: Math.max(top + land, top + part * node.offsetHeight - line()), behavior: "instant" });
  };
}
const chapters = () => [...document.querySelectorAll<HTMLElement>(CHAPTERS)];
const isTouch = () => matchMedia("(pointer: coarse)").matches;

/**
 * A turned phone or tablet stays in the chapter it was reading. The two pages, and the two ways up, have different
 * heights, so the same scroll position would be somewhere else. Only a change of width counts: toolbars change the height.
 */
function keepPlace() {
  if (!isTouch()) return;
  const all = chapters();
  let width = innerWidth, back: (() => void) | null = null, turning = 0;
  // Between the turn and the return, the page is not where the reader left it.
  const note = () => { if (!turning && innerWidth === width) back = mark(all); };
  const turn = () => {
    if (innerWidth === width && !turning) return;
    width = innerWidth;
    clearTimeout(turning);
    // After the page has been swapped and laid out.
    turning = window.setTimeout(() => { turning = 0; back?.(); }, 250);
  };
  note();
  addEventListener("scroll", note, { passive: true });
  addEventListener("resize", turn);
  return () => { clearTimeout(turning); removeEventListener("scroll", note); removeEventListener("resize", turn); };
}

/**
 * Runs when the reader allows motion and the browser can draw 3D. Otherwise the plain page is the page.
 * `behind` sits between the page colour and the storm, so the storm really stands in front of it.
 */
export function Stage({ data, behind }: { data: StageData; behind?: ReactNode }) {
  const host = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    // A sideways phone or a page at 400% zoom has no room for a scene, so it gets the plain page.
    const roomy = matchMedia("(min-height: 480px)"), still = matchMedia("(prefers-reduced-motion: reduce)");
    let stop: (() => void) | null = null, turn = 0, again = 0, tried = false;

    const off = () => { stop?.(); stop = null; host.current?.replaceChildren(); delete host.current?.dataset.ready; root.dataset.stage = "off"; };
    // Phones take the graphics chip away from a page in the background. Once, when the reader is back, the scene gets another try.
    const retry = () => {
      if (document.hidden || tried) return;
      tried = true;
      document.removeEventListener("visibilitychange", retry);
      again = window.setTimeout(() => { const back = mark(chapters()); run(); back?.(); }, 400);
    };
    const lost = () => { off(); if (!tried && isTouch()) { document.addEventListener("visibilitychange", retry); retry(); } };
    const run = async () => {
      const mine = ++turn;
      off();
      if (still.matches || !roomy.matches) return;
      // The layout is chosen now, so the page does not jump when the storm arrives.
      root.dataset.stage = "on";
      try {
        const { GRAINS, isSmall, startStage } = await import("@/motion/stage");
        const coins = data.days.length, grains = isSmall() ? GRAINS.small : GRAINS.large;
        // A file that never answers raises no error, and the chapters have no words until the scene starts.
        const late = new Promise<never>((_, reject) => setTimeout(() => reject(new Error("No answer.")), 5000));
        const vortex = await Promise.race([late, import("@/scene/vortex-blood").then(({ bloodVortex }) => bloodVortex("/vortex.wasm", coins, grains))])
          .catch(async (error) => {
            console.warn("The Blood wind did not load, using the TypeScript one.", error);
            return (await import("@/scene/vortex")).typescriptVortex(coins, grains);
          });
        if (mine !== turn || !host.current) return;
        const canvas = document.createElement("canvas");
        host.current.replaceChildren(canvas);
        stop = startStage(canvas, vortex, data, lost);
        if (!stop) off();
        else host.current.dataset.ready = "true";
      } catch (error) {
        console.warn("The 3D stage did not start, showing the plain page.", error);
        off();
      }
    };

    run();
    still.addEventListener("change", run);
    roomy.addEventListener("change", run);
    return () => { turn++; clearTimeout(again); document.removeEventListener("visibilitychange", retry); still.removeEventListener("change", run); roomy.removeEventListener("change", run); stop?.(); };
  }, [data]);

  useEffect(keepPlace, []);

  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: HOLD_CLICKS }} />
      {behind && <div className={s.stage} data-behind>{behind}</div>}
      <div ref={host} className={s.stage} aria-hidden="true" />
    </>
  );
}
