import type { CSSProperties } from "react";
import { columnValue, type ColumnChart } from "@/components/readout/say";
import { Signed } from "@/components/stat/Signed";
import { LABELS } from "@/content/copy";
import type { StageData } from "@/lib/stage-data";
import { ticksOf, tickText } from "./axes";
import s from "./charts.module.css";

/** One column per year, with every year and every value written out. The latest year is the magenta one. */
export function Columns({ data, chart }: { data: StageData; chart: ColumnChart }) {
  const { years, values } = data[chart], ticks = ticksOf(chart), last = values.length - 1;
  const top = Math.max(...values, ticks.at(-1)!), bottom = Math.min(...values, 0), part = (v: number) => (v - bottom) / (top - bottom);
  return (
    <figure className={s.columns} style={{ "--n": values.length, "--zero": part(0) } as CSSProperties}>
      <figcaption className={s.axis}>{LABELS.axes[chart]}</figcaption>
      <div className={s.plot}>
        {ticks.filter((t) => t >= bottom).map((t) => <p key={t} className={s.rule} style={{ "--at": part(t) } as CSSProperties} aria-hidden="true"><span>{tickText(chart, t)}</span></p>)}
        <ol>
          {values.map((value, i) => (
            <li key={years[i]} data-now={i === last} data-down={value < 0} style={{ "--size": Math.abs(value) / (top - bottom) } as CSSProperties}>
              <b><Signed>{columnValue(chart, value).replace(/[$%]/g, "")}</Signed>{chart !== "tech" && <span className={s.roomy}>%</span>}</b><i aria-hidden="true" />
              <span><span className={s.roomy}>{String(years[i]).slice(0, 2)}</span><span className={s.short} aria-hidden="true">&apos;</span>{String(years[i]).slice(2)}</span>
            </li>
          ))}
        </ol>
      </div>
      <p className={s.axis} data-under>{chart === "tech" ? `${LABELS.axes.year}. ${LABELS.partYear}` : LABELS.axes.year}</p>
    </figure>
  );
}
