import { Bars } from "@/components/charts/Bars";
import { Flag } from "@/components/flags/Flag";
import { signed } from "@/components/readout/say";
import { Mark, Scene, Screen } from "@/components/stage/Beat";
import { Signed } from "@/components/stat/Signed";
import { LABELS } from "@/content/copy";
import type { Report } from "@/lib/schema";
import type { StageData } from "@/lib/stage-data";
import s from "./chapters.module.css";

const PARTIES = ["dem", "rep"] as const;

export function World({ report, data }: { report: Report; data: StageData }) {
  const { dem, rep } = data.politics;
  return (
    <Scene name="world" label="gulf-title" first="gulf">
      <Screen
        id="gulf" report={report}
        labels={<>
          <Mark at="gulf:5:foot" side="under" className={s.gulfAxis}>{LABELS.axes.gulf}</Mark>
          {data.gulf.map(({ id, name, value }, i) => (
          <span key={id}>
            <Mark at={`gulf:${i}`} className={`${s.place} ${i % 2 ? s.raised : ""}`}><Flag id={id} coin /><span>{name}</span></Mark>
            <Mark at={`gulf:${i}:foot`} side="under" className={`${s.fall} ${i ? "" : s.worst}`}><Signed>{signed(value)}</Signed><i>%</i></Mark>
          </span>
        ))}</>}
        plain={
          <Bars
            down label={LABELS.axes.gulf}
            rows={data.gulf.map(({ id, name, value }, i) => ({ id, name: <><Flag id={id} />{name}</>, parts: [{ size: -value, tone: i ? "ink" : "mark" }], value: `${signed(value)}%`, hot: !i }))}
          />
        }
      />
      <Screen
        id="politics" report={report}
        labels={
          <>
            {PARTIES.map((id) => <Mark key={id} at={`seats:${id}`} side="under" className={`${s.party} ${s[id]}`}><b>{data.politics[id]}</b><span>{LABELS.parties[id]}</span></Mark>)}
            <Mark at="seats:majority" className={s.majority}>{LABELS.majority}</Mark>
          </>
        }
        plain={
          <div className={s.house}>
            <p><b>{dem}</b> {LABELS.parties.dem}</p><p><b>{rep}</b> {LABELS.parties.rep}</p>
            <Bars label="" rows={[{ id: "house", name: null, parts: [{ size: dem, tone: "mark" }, { size: rep, tone: "ink" }], value: "" }]} mark={{ at: (dem + rep) / 2, text: LABELS.majority }} />
          </div>
        }
      />
    </Scene>
  );
}
