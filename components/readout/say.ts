import { LABELS } from "@/content/copy";
import type { StageData } from "@/lib/stage-data";
import { monthName } from "@/lib/text";

export type Piece = { kind: string; index: number; x: number; y: number };
/** What one piece of a chart says when you point at it. hot is the magenta case. */
export type Said = { value: string; name: string; note?: string; hot: boolean };

const WEEKDAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
/** A day at this price or above is magenta. */
export const HOT = 100;

export const signed = (v: number, digits = 1) => `${v < 0 ? "−" : ""}${Math.abs(v).toFixed(digits)}`;
export const dayName = (date: string) => `${Number(date.slice(8))} ${monthName(Number(date.slice(5, 7)) - 1)}`;

const COLUMNS = ["prices", "growth", "markets", "tech"] as const;
export type ColumnChart = (typeof COLUMNS)[number];
/** A column's value the way its axis counts it. */
export const columnValue = (chart: ColumnChart, value: number) => (chart === "tech" ? `$${Math.round(value)}` : `${signed(value)}%`);

const PAIRS = ["growth", "inflation", "unemployment"] as const, MORE = ["oil", "ai"] as const;
export const pairValue = (name: (typeof PAIRS)[number] | (typeof MORE)[number], value: number) =>
  name === "oil" ? `$${Math.round(value)}` : name === "ai" ? `$${value.toFixed(2)}tn` : `${signed(value)}%`;

/** AI spending has a forecast for both years, so its 2026 is not an estimate. */
export const nowLabel = (name: string) => (name === "ai" ? LABELS.aiNow : LABELS.estimate);

/** `chart` is the screen on stage, because every coin in a column is just a "coin" to the scene. */
export function say(data: StageData, kind: string, index: number, chart?: string): Said | null {
  if (kind === "day") {
    const day = data.days[index];
    return day ? { value: `$${day.price.toFixed(2)}`, name: `${WEEKDAYS[day.weekday]} ${dayName(day.date)}`, hot: day.price >= HOT } : null;
  }
  if (kind === "gulf") {
    const place = data.gulf[index];
    return place ? { value: `${signed(place.value)}%`, name: place.name, note: LABELS.axes.gulf, hot: index === 0 } : null;
  }
  if (kind === "reason") {
    const reason = data.reasons[index];
    return reason ? { value: reason.value.toLocaleString("en-US"), name: reason.name, note: share(data, index), hot: reason.id === "ai" } : null;
  }
  const columns = COLUMNS.find((name) => name === chart);
  if (columns) {
    const { years, values } = data[columns], value = values[index], last = index === values.length - 1;
    return value === undefined ? null : { value: columnValue(columns, value), name: last && columns === "tech" ? LABELS.partYear : String(years[index]), note: LABELS.axes[columns], hot: last };
  }
  if (chart === "forecast" || chart === "forecast-more") {
    const at = Math.floor(index / 2), next = index % 2, name = chart === "forecast" ? PAIRS[at] : MORE[at];
    const pair = (chart === "forecast" ? data.pairs : data.more)[at];
    return name && pair ? { value: pairValue(name, pair[next]!), name: next ? LABELS.forecast : nowLabel(name), note: LABELS.pairs[name], hot: !next } : null;
  }
  return null;
}

/** A reason's part of all announced cuts. Under 1% keeps a decimal, so it never reads as zero. */
export function share(data: StageData, index: number) {
  const part = (data.reasons[index]!.value / data.reasons.reduce((sum, r) => sum + r.value, 0)) * 100;
  return `${part < 1 ? part.toFixed(1) : Math.round(part)}%`;
}

export const point = (detail: Piece | null) => document.dispatchEvent(new CustomEvent("piece", { detail }));
/** Tells the scene which piece the reader has picked. */
export const read = (detail: { kind: string; index: number } | null) => document.dispatchEvent(new CustomEvent("read", { detail }));
