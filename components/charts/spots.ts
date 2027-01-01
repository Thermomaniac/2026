"use client";

import { useEffect, useState } from "react";
import type { ScreenId } from "@/content/types";
import type { StageData } from "@/lib/stage-data";
import { camera, look, pieces, poseAt, SETTLED, START, unitOf } from "@/scene/journey";

/** The same condition as the stage and its layout. */
const WIDE = "(min-width: 721px) and (min-aspect-ratio: 1/1)";
let cast: { data: StageData; anchor: ReturnType<typeof pieces>["anchor"]; track: ReturnType<typeof camera> } | null = null;

/**
 * How far from the left, in pixels, named points of a 3D chart stand halfway through its stay, with the pointer at rest.
 * Things in the page can line up with the chart this way without swaying along with it. Null wherever the page is laid out by
 * itself: on tall windows and on the plain page.
 */
export function useSpots(data: StageData, screen: ScreenId, names: string): number[] | null {
  const [spots, setSpots] = useState<number[] | null>(null);
  useEffect(() => {
    const root = document.documentElement, wide = matchMedia(WIDE);
    let last = "";
    const measure = () => {
      const width = root.clientWidth, height = innerHeight, on = wide.matches && root.dataset.stage === "on", now = on ? `${width} ${height}` : "";
      if (now === last) return;
      last = now;
      if (!on) { setSpots(null); return; }
      if (cast?.data !== data) cast = { data, anchor: pieces(data, true).anchor, track: camera(true) };
      const { scene, from, to } = SETTLED[screen], t = START[scene] + (from + to) / 2, pose = poseAt(cast.track, t);
      const { anchor } = cast, scale = (2 / pose.span) * (unitOf(width, height) / width);
      setSpots(names.split(" ").map((name) => {
        const [x, y, z] = anchor(name, t, 0, pose);
        return ((look(pose, x, y, z).x * scale + pose.ox + 1) / 2) * width;
      }));
    };
    const watch = new MutationObserver(measure);
    watch.observe(root, { attributes: true, attributeFilter: ["data-stage"] });
    addEventListener("resize", measure);
    measure();
    return () => { watch.disconnect(); removeEventListener("resize", measure); };
  }, [data, screen, names]);
  return spots;
}
