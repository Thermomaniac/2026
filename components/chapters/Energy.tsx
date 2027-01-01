import { OIL_TICKS, tickText } from "@/components/charts/axes";
import { Days } from "@/components/charts/Days";
import { Callout, Mark, Opening, Scene, Screen } from "@/components/stage/Beat";
import { Lines } from "@/components/stage/Plate";
import { LABELS } from "@/content/copy";
import type { Report } from "@/lib/schema";
import type { StageData } from "@/lib/stage-data";
import s from "./chapters.module.css";

/** Twelve full names do not fit side by side under the bars, so the long ones are cut. */
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "June", "July", "Aug", "Sept", "Oct", "Nov", "Dec"];

export function Energy({ report, data }: { report: Report; data: StageData }) {
  const peak = data.days.reduce((best, day, i) => (day.price > data.days[best]!.price ? i : best), 0);
  return (
    <Scene name="energy" label="oil-title" first="oil">
      <Opening part="one" time="-0.35 0.05 0.36 0.58" />
      <Screen
        id="oil" report={report}
        labels={
          <>
            {MONTHS.map((name, m) => <Mark key={name} at={`month:${m}`} side="under">{!m && <em className={s.across} data-axis>{LABELS.axes.month}</em>}{name}</Mark>)}
            {OIL_TICKS.flatMap((t) => [["tick", ""], ...(t < 150 ? [["tick2", s.narrow!]] : [])].map(([row, only]) => <Mark key={row! + t} at={`oil:${row}:${t}`} side="left" className={`${s.dollars} ${only}`}>{tickText("oil", t)}</Mark>))}
            <Mark at={`oil:tick:${OIL_TICKS.at(-1)}`} className={s.axis}>{LABELS.axes.oil}</Mark>
            {data.events.map(({ id, day }) => id === "war"
              ? <Callout key={id} at={`day:${day}`} className={s.war} tone="ink" side="end" dx={[0, -3]} dy={[-68, 6]}><Lines>{LABELS.events.war}</Lines></Callout>
              : <Callout key={id} at={`day:${day}`} tone="ink" side="start" dx={[84, 28]} dy={[-14, -10]}><Lines>{LABELS.events.ceasefire}</Lines></Callout>)}
            <Callout at={`day:${peak}`} className={s.peak} dx={[0, -30]} dy={[-64, -8]}><Lines>{LABELS.oilPeak}</Lines></Callout>
          </>
        }
        plain={<Days data={data} ticks={[0, ...OIL_TICKS]} />}
      />
    </Scene>
  );
}
