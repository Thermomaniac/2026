import { Fragment } from "react";
import { Bars } from "@/components/charts/Bars";
import { Legend } from "@/components/charts/Legend";
import { nowLabel, pairValue } from "@/components/readout/say";
import { Mark, Opening, Scene, Screen } from "@/components/stage/Beat";
import { ELECTIONS, FORECAST_LINES, LABELS } from "@/content/copy";
import type { Report } from "@/lib/schema";
import type { StageData } from "@/lib/stage-data";
import { monthName } from "@/lib/text";
import s from "./outlook.module.css";

const NAMES = { forecast: ["growth", "inflation", "unemployment"], "forecast-more": ["oil", "ai"] } as const;
type Name = (typeof NAMES)[keyof typeof NAMES][number];

/** Which way the forecast goes and how far, worked out from the figures as they are printed. */
function Change({ name, now, next }: { name: Name; now: number; next: number }) {
  const words = LABELS.change, digits = name === "oil" ? 0 : name === "ai" ? 2 : 1, by = Number(next.toFixed(digits)) - Number(now.toFixed(digits)), size = Math.abs(by).toFixed(digits);
  const way = Number(size) === 0 ? "same" : by > 0 ? "up" : "down";
  return (
    <span className={s.change}>
      <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true"><path d={way === "same" ? "M1 5.5h14M1 10.5h14" : way === "up" ? "M8 15V2M2 8l6-6 6 6" : "M8 1v13M2 8l6 6 6-6"} fill="none" stroke="currentColor" strokeWidth="2.6" /></svg>
      {way === "same" ? words.same : `${words[way]} ${name === "oil" ? `$${size}` : name === "ai" ? `$${size}tn` : `${size} ${words.points}`}`}
    </span>
  );
}

/** "2026" over "estimate". */
function TwoLines({ children }: { children: string }) {
  const [year, kind] = children.split(" ");
  return <span>{year}<i><br />{kind}</i></span>;
}

function Pairs({ id, report, data }: { id: keyof typeof NAMES; report: Report; data: StageData }) {
  const names = NAMES[id], pairs = id === "forecast" ? data.pairs : data.more, [pin, place] = id === "forecast" ? ["pair", "place"] : ["more", "more-place"];
  return (
    <Screen
      id={id} report={report} className={s[id === "forecast" ? "three" : "two"]}
      labels={names.map((name, i) => {
        const [now, next] = pairs[i]!;
        return (
          <Fragment key={name}>
            {[now, next].map((value, j) => (
              <Mark key={j} at={`${pin}:${i * 2 + j}`} className={`${s.value} ${j ? "" : s.now} ${name === "ai" && !j ? s.ai : ""}`}><b>{pairValue(name, value)}</b><TwoLines>{j ? LABELS.forecast : nowLabel(name)}</TwoLines></Mark>
            ))}
          </Fragment>
        );
      })}
      legend={
        <Legend
          data={data} screen={id} from={`${place}:0`} to={`${place}:${names.length - 1}`} lead={id === "forecast" ? 0.42 : 0.29}
          groups={names.map((name, i) => ({ id: name, name: LABELS.pairs[name], body: <div className={s.told}><Change name={name} now={pairs[i]![0]} next={pairs[i]![1]} /><p>{FORECAST_LINES[name]}</p></div> }))}
        />
      }
      plain={
        <div className={s.pairs}>
          {names.map((name, i) => {
            const [now, next] = pairs[i]!;
            return (
              <section key={name}>
                <h4>{LABELS.pairs[name]}</h4>
                <Change name={name} now={now} next={next} />
                <p>{FORECAST_LINES[name]}</p>
                <Bars label="" rows={[{ id: "now", name: nowLabel(name), parts: [{ size: now, tone: "mark" }], value: pairValue(name, now) }, { id: "next", name: LABELS.forecast, parts: [{ size: next, tone: "gaps" }], value: pairValue(name, next), hot: true }]} />
              </section>
            );
          })}
        </div>
      }
      under={id === "forecast" && <ul className={s.lines}>{names.map((name) => <li key={name}><b>{LABELS.pairs[name]}:</b> {FORECAST_LINES[name]}</li>)}</ul>}
      list={id === "forecast-more" && (
        <div className={s.votes}>
          <h4>{ELECTIONS.heading}</h4>
          <ol>{data.elections.map(({ date, place: where }) => <li key={date}><time dateTime={date}><b>{Number(date.slice(8))}</b> {monthName(Number(date.slice(5, 7)) - 1)}</time> {where}</li>)}</ol>
        </div>
      )}
    />
  );
}

export function Outlook({ report, data }: { report: Report; data: StageData }) {
  return (
    <Scene name="outlook" label="forecast-title" first="forecast" className={s.outlook}>
      <Opening part="two" time="-0.02 0.24 0.5 0.7" />
      <Pairs id="forecast" report={report} data={data} />
      <Pairs id="forecast-more" report={report} data={data} />
    </Scene>
  );
}
