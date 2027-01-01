import type { Metric, Report } from "./schema.ts";
import { dateLabel, periodLabel, STATUS, withUnit } from "./text.ts";

/** Everything the drawer and the sources page say about one number, ready to print. */
export type Evidence = {
  id: string;
  title: string;
  figure: string;
  period: string;
  status: string;
  sentence: string;
  previous: string | null;
  definition: string;
  calculation: string;
  sources: { id: string; name: string; title: string; url: string; edition: string; licence: string; licenceUrl: string; note: string | null }[];
};

export function evidence(report: Report, metric: Metric): Evidence {
  const used = metric.observation_ids.map((id) => {
    const found = report.observations.find((o) => o.id === id);
    if (!found) throw new Error(`${metric.id} points to a missing value: ${id}`);
    return found;
  });
  const series = [...new Set(used.map((o) => o.series_id))].map((id) => report.series.find((s) => s.id === id)!);
  const sources = [...new Set([...used.map((o) => o.source_id), ...(metric.cites ?? [])])].map((id) => report.sources.find((s) => s.id === id)!);
  return {
    id: metric.id,
    title: metric.title,
    figure: withUnit(metric.display, metric.unit),
    period: periodLabel(metric.period),
    status: STATUS[metric.status],
    sentence: metric.sentence,
    previous: metric.previous && `${withUnit(metric.previous.display, metric.unit)}, ${periodLabel(metric.previous.period)}`,
    definition: series.map((s) => (s.baseline && !s.definition.includes(s.baseline) ? `${s.definition} Baseline: ${s.baseline}.` : s.definition)).join(" "),
    calculation: metric.calculation,
    sources: sources.map((s) => ({
      id: s.id,
      name: s.producer === s.publisher ? s.publisher : `${s.producer}, published by ${s.publisher}`,
      title: s.title,
      url: s.url,
      edition: s.published_at ? `${s.edition}. Released ${dateLabel(s.published_at)}.` : `${s.edition}.`,
      licence: s.licence,
      licenceUrl: s.licence_url,
      note: s.notes ?? null,
    })),
  };
}

export const metricOf = (report: Report, id: string): Metric => {
  const found = report.metrics.find((m) => m.id === id);
  if (!found) throw new Error(`There is no number called ${id}.`);
  return found;
};

/** One line of a chart, oldest first. A gap in the published values stops the build. */
export function line(report: Report, seriesId: string, geography = "World") {
  return report.observations
    .filter((o) => o.series_id === seriesId && o.geography === geography)
    .map((o) => {
      if (o.value === null) throw new Error(`${o.id} has no value.`);
      return { period: o.period, value: o.value, status: o.status };
    })
    .sort((a, b) => a.period.localeCompare(b.period));
}
