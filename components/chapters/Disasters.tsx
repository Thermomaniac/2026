import { Bars } from "@/components/charts/Bars";
import { Key, Legend, Parts } from "@/components/charts/Legend";
import { Mark, Scene, Screen } from "@/components/stage/Beat";
import { LABELS } from "@/content/copy";
import type { Report } from "@/lib/schema";
import type { StageData } from "@/lib/stage-data";
import s from "./chapters.module.css";

const TOWERS = [LABELS.towers.average, LABELS.towers.last, LABELS.towers.now];
const INSURED = { tone: "solid", name: LABELS.insured.toLowerCase() } as const, UNINSURED = { tone: "hatched", name: LABELS.uninsured.toLowerCase() } as const;

/** What was insured and what was not, in billions like the axis of the chart. */
const split = ({ total, insured }: { total: number; insured: number }) => [{ ...INSURED, value: `$${insured}` }, { ...UNINSURED, value: `$${total - insured}` }];

export function Disasters({ report, data }: { report: Report; data: StageData }) {
  return (
    <Scene name="disasters" label="disasters-title" first="disasters">
      <Screen
        id="disasters" report={report}
        labels={<>
          <Mark at="disaster:0" className={s.disasterAxis}>{LABELS.axes.disasters}</Mark>
          {data.disasters.map(({ label, total }, i) => <Mark key={label} at={`disaster:${i}`} className={`${s.total} ${i === 2 ? s.thisYear : ""}`}>${total}</Mark>)}
        </>}
        legend={
          <Legend
            data={data} screen="disasters" from="disaster:0:base" to="disaster:2:base" lead={0.29}
            groups={data.disasters.map((tower, i) => ({ id: tower.label, name: TOWERS[i]!, hot: i === 2, body: <Parts rows={split(tower)} hot={i === 2} /> }))}
          ><Key rows={[INSURED, UNINSURED]} /></Legend>
        }
        plain={
          <Bars
            label={LABELS.axes.disasters}
            rows={data.disasters.map((tower, i) => ({ id: tower.label, name: <span className={s.towerName}><strong>{TOWERS[i]}</strong><Parts rows={split(tower)} hot={i === 2} /></span>, parts: [{ size: tower.insured, tone: i === 2 ? "mark" : "ink" }, { size: tower.total - tower.insured, tone: "pale" }], value: `$${tower.total}`, hot: i === 2 }))}
          />
        }
      />
    </Scene>
  );
}
