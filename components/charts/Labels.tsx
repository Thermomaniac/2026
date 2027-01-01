import { columnValue, type ColumnChart } from "@/components/readout/say";
import { Mark } from "@/components/stage/Beat";
import { Signed } from "@/components/stat/Signed";
import { LABELS } from "@/content/copy";
import type { StageData } from "@/lib/stage-data";
import { ticksOf, tickText } from "./axes";
import s from "./labels.module.css";

/** Every year, every value and the axis of a row of coin columns, pinned to the 3D ones. */
export function ColumnLabels({ data, chart }: { data: StageData; chart: ColumnChart }) {
  const { years, values } = data[chart], ticks = ticksOf(chart), last = values.length - 1, top = Math.max(...values), highFirst = values[1] === top;
  return (
    <>
      {ticks.map((t) => <Mark key={t} at={`${chart}:tick:${t}`} side="left" className={s.tick}>{tickText(chart, t)}</Mark>)}
      <Mark at={highFirst ? `${chart}:1` : `${chart}:tick:${ticks.at(-1)}`} className={`${s.axis} ${highFirst ? s.aboveTop : chart === "growth" ? s.fold : ""}`}>{LABELS.axes[chart]}</Mark>
      {values.map((value, i) => {
        const now = i === last, down = value < 0, year = String(years[i]);
        const name = <><span className={s.wide}>{year}</span><span className={s.narrow}><span className={s.cut}>&apos;</span>{year.slice(2)}</span></>;
        const full = columnValue(chart, value), unit = full.endsWith("%") ? "%" : "", text = full.replace(now && !unit ? "" : /[$%]/, "");
        return (
          <span key={year}>
            <Mark at={`${chart}:${i}${down ? ":foot" : ""}`} side={down ? "under" : "over"} className={`${s.value} ${now ? s.now : value === top ? s.top : ""}`}><Signed>{text}</Signed>{now && unit && <span className={s.wide}>{unit}</span>}</Mark>
            <Mark at={`${chart}:${i}:base`} side="under" className={`${s.year} ${now ? s.nowYear : ""}`}>{!i && <em className={s.across} data-axis>{LABELS.axes.year}</em>}{name}{now && chart === "tech" && <small>{LABELS.partYear.split(", ")[1]}</small>}</Mark>
          </span>
        );
      })}
    </>
  );
}
