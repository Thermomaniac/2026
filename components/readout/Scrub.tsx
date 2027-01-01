"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent } from "react";
import type { StageData } from "@/lib/stage-data";
import { read, say } from "./say";
import s from "./readout.module.css";

type Props = { data: StageData; start: number; label: string; unit: string };

const longest = (texts: string[]) => texts.reduce((a, b) => (b.length > a.length ? b : a), "");

/**
 * Reads the pie slice by slice, on a hairline printed straight on the page. A range input holds the value for keys and screen
 * readers. The pointer is handled here, so the whole height of the track can be grabbed.
 */
export function Scrub({ data, start, label, unit }: Props) {
  const [index, setIndex] = useState(start), [held, setHeld] = useState(false);
  const rule = useRef<HTMLSpanElement>(null);
  const at = useRef(start), touched = useRef(false);
  const all = useMemo(() => data.reasons.map((_, i) => say(data, "reason", i)!), [data]);
  const last = all.length - 1, said = all[index]!;

  const show = (to: number) => {
    at.current = to;
    touched.current = true;
    setIndex(to);
    read({ kind: "reason", index: to });
  };

  // The picked slice stays lit for as long as the pie is up.
  useEffect(() => {
    const beat = rule.current!.closest<HTMLElement>("[data-beat]")!;
    const turn = () => { if (touched.current && document.documentElement.dataset.stage === "on") read(beat.hasAttribute("data-live") ? { kind: "reason", index: at.current } : null); };
    const watch = new MutationObserver(turn);
    watch.observe(beat, { attributes: true, attributeFilter: ["data-live"] });
    return () => { watch.disconnect(); if (touched.current) read(null); };
  }, []);

  const under = (event: PointerEvent) => {
    const box = rule.current!.getBoundingClientRect();
    return Math.min(last, Math.max(0, Math.round(((event.clientX - box.left) / box.width) * last)));
  };

  return (
    <div className={s.scrub} data-scrub data-held={held} style={{ "--p": index / last } as CSSProperties}>
      {/* Every cell keeps the room of its longest text, so nothing moves while dragging. */}
      <p className={s.read} aria-hidden="true">
        <b data-room={longest(all.map((a) => a.value))}>{said.value}</b>
        <span className={s.unit}>{unit}</span>
        <span className={s.name} data-room={longest(all.map((a) => a.name))}>{said.name}</span>
      </p>
      <label
        className={s.track}
        onPointerEnter={(event) => { if (event.pointerType === "mouse" && !held) show(at.current); }}
        onPointerDown={(event) => { if (event.button) return; event.currentTarget.setPointerCapture(event.pointerId); setHeld(true); show(under(event)); }}
        onPointerMove={(event) => { if (held) { const next = under(event); if (next !== at.current) show(next); } }}
        onPointerUp={() => setHeld(false)} onPointerCancel={() => setHeld(false)} onLostPointerCapture={() => setHeld(false)}
      >
        <span ref={rule} className={s.rule}>
          <svg viewBox="0 0 1000 24" preserveAspectRatio="none" aria-hidden="true"><path d={all.map((_, i) => `M${((i / last) * 1000).toFixed(1)} 6v12`).join("")} /></svg>
          <i className={s.done} />
          <span className={s.thumb}><em /><i /></span>
        </span>
        <input
          type="range" min={0} max={last} value={index} aria-label={label} aria-valuetext={`${said.name}: ${said.value} ${unit}`}
          onChange={(event) => show(Number(event.target.value))} onFocus={() => show(at.current)}
        />
      </label>
    </div>
  );
}
