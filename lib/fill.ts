import type { Report } from "./schema.ts";

/** A figure as the page shows it: a true minus sign, and a percent sign when that is the unit. */
export function shown(report: Report, id: string, before = false): string {
  const metric = report.metrics.find((m) => m.id === id);
  if (!metric) throw new Error(`Unknown number {${id}}`);
  const display = before ? metric.previous?.display : metric.display;
  if (display === undefined) throw new Error(`{${id}.before} has nothing to compare with`);
  return display.replace(/^-/, "−") + (metric.unit === "%" ? "%" : "");
}

/** Puts published figures into a sentence, so the words can never drift from the data. {id} is the figure, {id.before} the one it is compared with, {id.size} drops the sign for "fell 41%". */
export function fill(report: Report, text: string): string {
  return text.replace(/\{([a-z0-9-]+)(\.before|\.size)?\}/g, (_, id: string, form?: string) => {
    const value = shown(report, id, form === ".before");
    return form === ".size" ? value.replace(/^[−+]/, "") : value;
  });
}
