import type { Status } from "./schema.ts";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export const monthName = (index: number) => MONTHS[index]!;

export function periodLabel(period: string): string {
  const [from, to] = period.split("/") as [string, string?];
  const month = (p: string) => monthName(Number(p.slice(5, 7)) - 1);
  const single = (p: string) => (p.length === 4 ? p : p.length === 7 ? `${month(p)} ${p.slice(0, 4)}` : dateLabel(p));
  if (!to) return single(from);
  if (from.slice(0, 4) !== to.slice(0, 4)) return `${single(from)} to ${single(to)}`;
  if (from.length === 4) return single(from);
  const start = from.length === 7 ? month(from) : `${Number(from.slice(8))} ${month(from)}`;
  return `${start} to ${single(to)}`;
}

export function dateLabel(date: string): string {
  return `${Number(date.slice(8, 10))} ${monthName(Number(date.slice(5, 7)) - 1)} ${date.slice(0, 4)}`;
}

export const STATUS: Record<Status, string> = {
  observed: "Observed: the period is complete and the value is published.",
  estimated: "Estimated: the publisher's own estimate.",
  provisional: "Provisional: covers part of the year, or may still be revised.",
  projected: "Projected: worked out before the year closed.",
  forecast: "Forecast: a future year.",
};

/** "%" sits against the number. Words need a space. */
export const withUnit = (display: string, unit: string) => (unit === "%" ? `${display}${unit}` : `${display} ${unit}`);
