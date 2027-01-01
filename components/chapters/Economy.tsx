import { Columns } from "@/components/charts/Columns";
import { ColumnLabels } from "@/components/charts/Labels";
import { Scene, Screen } from "@/components/stage/Beat";
import type { Report } from "@/lib/schema";
import type { StageData } from "@/lib/stage-data";

export function Economy({ report, data }: { report: Report; data: StageData }) {
  return (
    <Scene name="economy" label="prices-title" first="prices">
      {(["prices", "growth", "markets"] as const).map((id) => (
        <Screen key={id} id={id} report={report} labels={<ColumnLabels data={data} chart={id} />} plain={<Columns data={data} chart={id} />} />
      ))}
    </Scene>
  );
}
