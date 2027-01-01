import { SCREEN_IDS, type ScreenId, type Summary } from "@/content/types";
import { COPY } from "@/content/copy";
import { evidence, metricOf } from "@/lib/evidence";
import { fill, shown } from "@/lib/fill";
import type { Report } from "@/lib/schema";
import { dateLabel, withUnit } from "@/lib/text";

export type SourceLine = { id: string; publisher: string; title: string; url: string; date: string };
export type Note = {
  id: string;
  name: string;
  figure: string;
  period: string;
  status: string;
  definition: string;
  calculation: string;
  licences: { name: string; url: string }[];
};
export type PanelItem = { title: string; lines: string[]; /** How to read the chart: with coins, and with bars. */ reading?: { coins: string; bars: string }; sources: SourceLine[]; notes: Note[] };
export type PanelItems = Partial<Record<ScreenId, PanelItem>>;
export type Summaries = Partial<Record<ScreenId, Summary>>;

export function sourceLine(report: Report, id: string): SourceLine {
  const found = report.sources.find((s) => s.id === id);
  if (!found) throw new Error(`There is no source called ${id}.`);
  return { id, publisher: found.publisher, title: found.title, url: found.url, date: found.published_at ? dateLabel(found.published_at) : found.edition };
}

export function note(report: Report, id: string): Note {
  const metric = metricOf(report, id);
  const e = evidence(report, metric);
  return {
    id,
    name: e.title,
    // shown() already carries "%" and the true minus sign.
    figure: metric.unit === "%" ? shown(report, id) : withUnit(shown(report, id), metric.unit),
    period: e.period,
    status: e.status,
    definition: e.definition,
    calculation: e.calculation,
    // Two reports from one publisher share a licence, which is named once.
    licences: [...new Map(e.sources.map((s) => {
      const name = `${report.sources.find((r) => r.id === s.id)!.publisher}: ${s.licence}`;
      return [name, { name, url: s.licenceUrl }];
    })).values()],
  };
}

/** Only what the panel prints, worked out on the server. A wrong id stops the build. */
export function panelItems(report: Report, summaries: Summaries): PanelItems {
  const items: PanelItems = {};
  for (const screen of SCREEN_IDS) {
    const summary = summaries[screen];
    if (!summary) continue;
    const { note: coins, plainNote: bars = coins } = COPY[screen];
    try {
      items[screen] = {
        title: fill(report, summary.title),
        lines: summary.lines.map((line) => fill(report, line)),
        reading: { coins: fill(report, coins), bars: fill(report, bars) },
        sources: summary.sources.map((id) => sourceLine(report, id)),
        notes: summary.metrics.map((id) => note(report, id)),
      };
    } catch (error) {
      throw new Error(`Source summary "${screen}": ${(error as Error).message}`);
    }
  }
  return items;
}
