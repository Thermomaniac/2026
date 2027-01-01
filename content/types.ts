/** One chart with its words. The copy, the source panel and the checks all use these names. */
export const SCREEN_IDS = ["oil", "gulf", "politics", "prices", "growth", "markets", "tech", "jobs", "ai-jobs", "disasters", "forecast", "forecast-more"] as const;
export type ScreenId = (typeof SCREEN_IDS)[number];

/**
 * A number and what it means, in plain words. `metric` is an id in the published report.
 * All text may use {metric-id} and {metric-id.before}, see lib/fill.ts.
 */
export type Stat = {
  metric: string;
  unit?: string;
  label: string;
  /** The chart already says what the number is, so the label is only read aloud. */
  silent?: true;
  /** For a number the chart draws in ink. */
  tone?: "ink";
};

export type ScreenCopy = {
  headline: string;
  main: Stat;
  /** How to read the chart. Printed in the source panel, never on the page. */
  note: string;
  /** The same for the page without 3D, which has bars and no coins. Without it, `note` is used. */
  plainNote?: string;
  more: Stat[];
  axis?: { x?: string; y?: string };
  /** The giant word behind the objects. */
  word: string;
};

/** What the source panel says. Text between [[ and ]] is underlined. */
export type Summary = {
  title: string;
  /** Three to five short lines, as you would tell a friend. */
  lines: string[];
  /** Source ids from the published report, in reading order. */
  sources: string[];
  /** Metric ids explained under "Technical data notes". */
  metrics: string[];
};
