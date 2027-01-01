/** Checks the published package. Errors stop a release, warnings need a person to look. */
import { readFile } from "node:fs/promises";
import { gzipSync } from "node:zlib";
import { Report } from "../lib/schema.ts";
import { REPORT } from "./store.ts";

export type Issue = { level: "error" | "warning"; message: string };

const MAX_KB = 30;
const MAX_WORDS = 25;
const HEDGE = /project|forecast|estimate|provisional|not in yet|within a margin/i;

export function check(report: Report, release = false): Issue[] {
  const issues: Issue[] = [];
  const error = (message: string) => issues.push({ level: "error", message });
  const warn = (message: string) => issues.push({ level: "warning", message });

  const sources = new Map(report.sources.map((s) => [s.id, s]));
  const series = new Map(report.series.map((s) => [s.id, s]));
  const observations = new Map(report.observations.map((o) => [o.id, o]));

  const points = Map.groupBy(report.observations, (o) => `${o.series_id} | ${o.geography} | ${o.period}`);
  for (const [key, list] of points) if (list.length > 1) error(`Duplicate value: ${key}`);

  for (const o of report.observations) {
    const info = series.get(o.series_id);
    if (!sources.has(o.source_id)) error(`${o.id}: unknown source`);
    if (!info) { error(`${o.id}: unknown series`); continue; }
    if (o.value === null) warn(`Missing value kept as missing: ${o.id}`);
    else if (o.value < info.range[0] || o.value > info.range[1]) error(`${o.id}: ${o.value} is outside the plausible range`);
    const year = Number(o.period.slice(0, 4));
    if (year > 2026 && o.status !== "forecast") error(`${o.id}: a future value must be a forecast`);
    if (year === 2026 && (o.status === "observed" || o.status === "forecast")) error(`${o.id}: 2026 is not final, so it cannot be ${o.status}`);
  }

  for (const [key, line] of Map.groupBy(report.observations, (o) => `${o.series_id} | ${o.geography}`)) {
    const producers = new Set(line.map((o) => sources.get(o.source_id)?.producer));
    if (producers.size > 1) error(`${key}: mixes producers (${[...producers].join(", ")})`);
    const years = line.filter((o) => /^\d{4}$/.test(o.period)).map((o) => Number(o.period)).sort((a, b) => a - b);
    years.forEach((year, i) => { if (i > 0 && year - years[i - 1]! > 1) error(`${key}: gap before ${year}`); });
  }

  for (const m of report.metrics) {
    for (const id of m.cites ?? []) if (!sources.has(id)) error(`${m.id}: cited source ${id} does not exist`);
    for (const id of m.observation_ids) {
      const o = observations.get(id);
      if (!o) error(`${m.id}: evidence ${id} does not exist`);
      else if (o.value === null) error(`${m.id}: evidence ${id} has no value`);
    }
    const words = m.sentence.split(/\s+/).length;
    if (words > MAX_WORDS) error(`${m.id}: sentence has ${words} words, the limit is ${MAX_WORDS}`);
    if (m.sentence.includes("\u2014")) error(`${m.id}: sentence contains an em dash`);
    if (m.status !== "observed" && !HEDGE.test(m.sentence)) error(`${m.id}: a ${m.status} value is written as settled fact`);
    if (!m.approved_by) (release ? error : warn)(`Not approved yet: ${m.id}`);
  }

  const kb = gzipSync(JSON.stringify(report)).length / 1024;
  if (kb > MAX_KB) error(`Data file is ${kb.toFixed(1)}KB compressed, the limit is ${MAX_KB}KB`);
  return issues;
}

if (import.meta.main) {
  const release = process.argv.includes("--release");
  const text = await readFile(REPORT, "utf8");
  const report = Report.parse(JSON.parse(text));
  const issues = check(report, release);
  for (const issue of issues) console.log(`${issue.level.padEnd(8)}${issue.message}`);
  const errors = issues.filter((i) => i.level === "error").length;
  console.log(`${errors} errors, ${issues.length - errors} warnings. ${(gzipSync(text).length / 1024).toFixed(1)}KB compressed.`);
  if (errors > 0) process.exitCode = 1;
}
