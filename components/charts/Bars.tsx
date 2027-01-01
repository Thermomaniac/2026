import type { CSSProperties, ReactNode } from "react";
import { Signed } from "@/components/stat/Signed";
import s from "./charts.module.css";

export type Tone = "ink" | "mark" | "pale" | "gaps";
export type Row = { id: string; name: ReactNode; parts: { size: number; tone: Tone }[]; value: string; hot?: boolean };

/** Lengths side by side: one row per thing, its name before the bar and its value after it. */
export function Bars({ rows, label, down = false, mark }: { rows: Row[]; label: string; /** Bars run left from zero, for falls. */ down?: boolean; mark?: { at: number; text: string } }) {
  const most = Math.max(...rows.map((row) => row.parts.reduce((sum, p) => sum + p.size, 0)));
  return (
    <figure className={s.bars} data-down={down}>
      <figcaption className={s.axis}>{label}</figcaption>
      <ul>
        {rows.map(({ id, name, parts, value, hot }) => (
          <li key={id} data-hot={hot}>
            <span className={s.name}>{name}</span>
            <span className={s.bar} aria-hidden="true">
              {parts.map((p, i) => <i key={i} data-tone={p.tone} style={{ width: `${(p.size / most) * 100}%` }} />)}
              {mark && <u style={{ "--at": mark.at / most } as CSSProperties}><span>{mark.text}</span></u>}
            </span>
            <b><Signed>{value}</Signed></b>
          </li>
        ))}
      </ul>
    </figure>
  );
}
