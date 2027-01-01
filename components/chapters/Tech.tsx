import { Columns } from "@/components/charts/Columns";
import { ColumnLabels } from "@/components/charts/Labels";
import { Scene, Screen } from "@/components/stage/Beat";
import type { Report } from "@/lib/schema";
import type { StageData } from "@/lib/stage-data";

export function Tech({ report, data }: { report: Report; data: StageData }) {
  return (
    <Scene name="tech" label="tech-title" first="tech">
      <Screen id="tech" report={report} labels={<ColumnLabels data={data} chart="tech" />} plain={<Columns data={data} chart="tech" />} />
    </Scene>
  );
}
