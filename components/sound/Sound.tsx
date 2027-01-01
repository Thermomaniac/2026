"use client";

import { useSyncExternalStore } from "react";
import { CONTROLS } from "@/content/copy";
import { sound } from "@/motion/sound";
import s from "./sound.module.css";

/** Turns the storm's sound on and off. Every copy of it on the page shows the same state. Without the moving page there is no storm to hear, so it hides. */
export function Sound({ className = "" }: { className?: string }) {
  const on = useSyncExternalStore(sound.watch, () => sound.on, () => false);
  return (
    <button type="button" className={`${s.sound} ${className}`} data-sound aria-pressed={on} aria-label={CONTROLS.sound.label} title={on ? CONTROLS.sound.off : CONTROLS.sound.on} onClick={() => sound.toggle()}>
      <svg viewBox="0 0 26 24" aria-hidden="true">
        <path className={s.horn} d="M1 8h5.5L13 2.5v19L6.5 16H1z" />
        <path className={s.near} d="M16.5 8.2a5.4 5.4 0 0 1 0 7.6" />
        <path className={s.far} d="M19.8 4.4a10.7 10.7 0 0 1 0 15.2" />
        <path className={s.cross} d="M17 8.5l7 7M24 8.5l-7 7" />
      </svg>
    </button>
  );
}
