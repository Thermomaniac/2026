import { Bars } from "@/components/charts/Bars";
import { Scrub } from "@/components/readout/Scrub";
import { share } from "@/components/readout/say";
import { Callout, Mark, Scene, Screen } from "@/components/stage/Beat";
import { CONTROLS, COPY } from "@/content/copy";
import type { Report } from "@/lib/schema";
import type { StageData } from "@/lib/stage-data";
import s from "./chapters.module.css";

/** The largest slices carry their own name. The others stand close together at the back, so their names fan out from them, and phones list them instead. */
const ON_SLICE = 4;
const OUTSIDE: [side: "start" | "end", dx: number, dy: number][] = [["end", -58, 10], ["end", -44, 2], ["end", -44, -37], ["end", -16, -80], ["start", 13, -80], ["start", 40, -36], ["start", 62, 8]];

const count = (v: number) => v.toLocaleString("en-US");

export function Jobs({ report, data }: { report: Report; data: StageData }) {
  const ai = data.reasons.findIndex((r) => r.id === "ai"), [then, now] = data.aiCuts;
  return (
    <Scene name="jobs" label="jobs-title" first="jobs" className={s.jobs}>
      <Screen
        id="jobs" report={report} beside={1} className={s.tight}
        labels={data.reasons.map(({ id, name }, i) => {
          const out = OUTSIDE[i - ON_SLICE], text = <><b>{share(data, i)}</b> {name}</>;
          return out
            ? <Callout key={id} at={`reason:${i}`} tone="paper" side={out[0]} dx={[out[1], 0]} dy={[out[2], 0]} className={s.outside}>{text}</Callout>
            : <Mark key={id} at={`reason:${i}`} className={s.reason}>{text}</Mark>;
        })}
        under={<ul className={s.rest}>{data.reasons.map(({ id, name }, i) => i >= ON_SLICE && <li key={id}><b>{share(data, i)}</b> {name}</li>)}</ul>}
        plain={<Bars label={COPY.jobs.more.find((m) => m.metric === "cuts-2026")!.label} rows={data.reasons.map(({ id, name, value }, i) => ({ id, name, parts: [{ size: value, tone: id === "ai" ? "mark" : "ink" }], value: share(data, i), hot: id === "ai" }))} />}
        tool={<Scrub data={data} start={ai} {...CONTROLS.reason} />}
      />
      <Screen
        id="ai-jobs" report={report}
        labels={
          <>
            <Mark at="ai:0" className={s.slice}><b>{count(then)}</b><span>2025</span></Mark>
            <Mark at="ai:1" className={`${s.slice} ${s.hot}`}><b>{count(now)}</b><span>2026</span></Mark>
          </>
        }
        plain={<Bars label={COPY["ai-jobs"].main.label} rows={[{ id: "then", name: "2025", parts: [{ size: then, tone: "ink" }], value: count(then) }, { id: "now", name: "2026", parts: [{ size: now, tone: "mark" }], value: count(now), hot: true }]} />}
      />
    </Scene>
  );
}
