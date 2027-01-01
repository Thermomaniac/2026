"use client";

import { useEffect, useRef, useState, type ComponentType, type ReactNode } from "react";
import s from "./card.module.css";

/**
 * Shows the still version until the reader is about two screens away, then loads the studio. If loading fails, the still
 * version stays.
 */
export function Near({ children }: { children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [found, setFound] = useState<{ Maker: ComponentType }>();
  useEffect(() => {
    // The box itself has no size: its parts sit in the section's grid.
    const section = box.current!.parentElement!;
    const near = new IntersectionObserver(([entry]) => {
      if (!entry?.isIntersecting) return;
      near.disconnect();
      import("./Maker").then(({ Maker }) => setFound({ Maker }), () => {});
    }, { rootMargin: "200% 0px" });
    near.observe(section);
    return () => near.disconnect();
  }, []);
  return found ? <found.Maker /> : <div ref={box} className={s.maker} inert>{children}</div>;
}
