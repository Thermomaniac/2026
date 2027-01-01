"use client";

import { useEffect, useRef, useState } from "react";
import type { StageData } from "@/lib/stage-data";
import { say, type Piece, type Said } from "./say";
import s from "./readout.module.css";

/** One label for every chart. It follows the piece under the pointer and swings a little as it moves. */
export function Tag({ data }: { data: StageData }) {
  const tag = useRef<HTMLDivElement>(null);
  const [said, setSaid] = useState<Said | null>(null);

  useEffect(() => {
    const node = tag.current!;
    let frame = 0, before = 0, shown = false, last = "";
    let x = 0, y = 0, vx = 0, toX = 0, toY = 0, swing = 0;
    const calm = () => document.documentElement.dataset.motion === "off";

    const play = (time: number) => {
      const dt = Math.min((time - before) / 1000, 0.04);
      before = time;
      const follow = calm() ? 1 : 1 - Math.exp(-dt * 22);
      const step = (toX - x) * follow;
      x += step; y += (toY - y) * follow;
      // The tilt is a damped spring pushed by the sideways speed.
      const push = calm() ? 0 : Math.max(-14, Math.min(14, (step / (dt || 1)) * 0.012));
      vx += ((push - swing) * 190 - vx * 15) * dt;
      swing = calm() ? 0 : swing + vx * dt;
      node.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) rotate(${(swing - 2).toFixed(2)}deg)`;
      const still = Math.abs(toX - x) + Math.abs(toY - y) < 0.2 && Math.abs(swing) + Math.abs(vx) < 0.05;
      frame = still || !shown ? 0 : requestAnimationFrame(play);
    };

    const answer = (event: Event) => {
      const piece = (event as CustomEvent<Piece | null>).detail;
      const next = piece && say(data, piece.kind, piece.index, document.querySelector<HTMLElement>("[data-chart][data-live]")?.dataset.chart);
      if (!piece || !next) { shown = false; last = ""; node.removeAttribute("data-shown"); return; }
      const name = `${piece.kind}:${piece.index}`;
      if (name !== last) { last = name; setSaid(next); pin(); }
      // Kept inside the window, above the piece, or below it near the top.
      const half = node.offsetWidth / 2 + 10, tall = node.offsetHeight + 22;
      toX = Math.max(half, Math.min(innerWidth - half, piece.x));
      toY = piece.y - tall < 56 ? piece.y + tall + 6 : piece.y;
      if (!shown) { x = toX; y = toY; vx = 0; swing = calm() ? 0 : -5; }
      shown = true;
      node.setAttribute("data-shown", "");
      if (!frame) { before = performance.now(); frame = requestAnimationFrame(play); }
    };
    const hide = () => answer(new CustomEvent("piece", { detail: null }));

    // The slider already says it in words, so its piece only gets a pointer that covers nothing.
    let picked = "";
    const pin = () => node.toggleAttribute("data-pin", picked !== "" && picked === last);
    const reading = (event: Event) => { const piece = (event as CustomEvent<{ kind: string; index: number } | null>).detail; picked = piece ? `${piece.kind}:${piece.index}` : ""; pin(); };

    document.addEventListener("piece", answer);
    document.addEventListener("read", reading);
    addEventListener("scroll", hide, { passive: true });
    return () => { document.removeEventListener("piece", answer); document.removeEventListener("read", reading); removeEventListener("scroll", hide); cancelAnimationFrame(frame); };
  }, [data]);

  return (
    <div ref={tag} className={s.follow} aria-hidden="true">
      <p className={s.tag} data-hot={said?.hot}><b>{said?.value}</b><span>{said?.name}</span>{said?.note && <span>{said.note}</span>}</p>
    </div>
  );
}
