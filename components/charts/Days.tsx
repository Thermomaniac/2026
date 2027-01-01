import type { CSSProperties } from "react";
import { HOT } from "@/components/readout/say";
import { Lines, Plate } from "@/components/stage/Plate";
import { LABELS } from "@/content/copy";
import type { StageData } from "@/lib/stage-data";
import { monthName } from "@/lib/text";
import s from "./charts.module.css";

const TOP = 150;

/** A year of oil, one bar per trading day, all measured from zero. */
export function Days({ data, ticks }: { data: StageData; ticks: number[] }) {
  const { days, events } = data;
  const peak = days.reduce((best, day, i) => (day.price > days[best]!.price ? i : best), 0);
  const bars = (hot: boolean) => days.map((d, i) => (d.price >= HOT === hot ? `M${i + 0.08} ${TOP}v${-d.price}h.84v${d.price}z` : "")).join("");
  const at = (i: number) => ({ left: `${((i + 0.5) / days.length) * 100}%`, bottom: `${(days[i]!.price / TOP) * 100}%` });
  const firsts = Array.from({ length: 12 }, (_, m) => days.findIndex((d) => Number(d.date.slice(5, 7)) === m + 1));
  return (
    <figure className={s.days}>
      <figcaption className={s.axis}>{LABELS.axes.oil}</figcaption>
      <div className={s.plot}>
        {ticks.map((t) => <p key={t} className={s.rule} style={{ "--at": t / TOP } as CSSProperties} aria-hidden="true"><span>{`$${t}`}</span></p>)}
        <div className={s.field}>
          <svg viewBox={`0 0 ${days.length} ${TOP}`} preserveAspectRatio="none" aria-hidden="true">
            <path d={bars(false)} /><path d={bars(true)} data-hot />
          </svg>
          {events.map(({ id, day }) => <span key={id} data-event={id} className={s.point} style={at(day)}><Plate tone="ink" dx={id === "war" ? [0, 20] : [84, 72]} dy={id === "war" ? [-70, -60] : [-20, -12]} side={id === "war" ? "end" : "start"}><Lines>{LABELS.events[id]}</Lines></Plate></span>)}
          <span className={s.point} style={at(peak)}><Plate dx={[0, -30]} dy={[-40, -34]} side="start"><Lines>{LABELS.oilPeak}</Lines></Plate></span>
        </div>
        <div className={s.months} aria-hidden="true">{firsts.map((first, m) => <span key={m} style={{ left: `${(first / days.length) * 100}%` }}>{monthName(m)}</span>)}</div>
      </div>
      <p className={s.axis} data-under>{LABELS.axes.month}</p>
    </figure>
  );
}
