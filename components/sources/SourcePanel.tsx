import type { Report } from "@/lib/schema";
import { panelItems, type Summaries } from "./items";
import { Panel } from "./Panel";

/** Runs on the server, so the report itself is never sent to the browser. Render once per page. */
export function SourcePanel({ report, summaries }: { report: Report; summaries: Summaries }) {
  return <Panel items={panelItems(report, summaries)} />;
}
