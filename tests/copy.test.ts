import { describe, expect, it } from "vitest";
import * as copy from "../content/copy.ts";
import { SUMMARIES } from "../content/summaries.ts";
import { SCREEN_IDS } from "../content/types.ts";
import published from "../data/published/report.json" with { type: "json" };
import { fill } from "../lib/fill.ts";
import { Report } from "../lib/schema.ts";

const report = Report.parse(published);
const strings = (value: unknown): string[] =>
  typeof value === "string" ? [value] : value && typeof value === "object" ? Object.values(value).flatMap(strings) : [];

/** Metric and source ids are not words on screen. */
const words = [
  ...strings({ ...copy, COPY: Object.values(copy.COPY).map(({ main, more, ...rest }) => ({ ...rest, main: [main.unit, main.label], more: more.map((m) => [m.unit, m.label]) })) }),
  ...Object.values(SUMMARIES).flatMap((s) => [s.title, ...s.lines]),
];
const count = (text: string) => fill(report, text).replace(/\[\[|\]\]/g, "").split(/[\s–]+/).filter(Boolean).length;

describe("copy", () => {
  it("has every screen", () => {
    expect(Object.keys(copy.COPY).sort()).toEqual([...SCREEN_IDS].sort());
    expect(Object.keys(SUMMARIES).sort()).toEqual([...SCREEN_IDS].sort());
  });

  it("resolves every placeholder and metric id", () => {
    for (const text of words) expect(fill(report, text), text).not.toMatch(/\{|\}/);
    for (const screen of Object.values(copy.COPY))
      for (const { metric } of [screen.main, ...screen.more]) expect(() => fill(report, `{${metric}}`)).not.toThrow();
    const sources = new Set(report.sources.map((s) => s.id));
    const metrics = new Set(report.metrics.map((m) => m.id));
    for (const s of Object.values(SUMMARIES)) {
      for (const id of s.sources) expect(sources, id).toContain(id);
      for (const id of s.metrics) expect(metrics, id).toContain(id);
    }
  });

  it("uses every published number", () => {
    const used = new Set(Object.values(SUMMARIES).flatMap((s) => s.metrics));
    expect(report.metrics.map((m) => m.id).filter((id) => !used.has(id))).toEqual([]);
  });

  it("keeps the word limits", () => {
    for (const [id, c] of Object.entries(copy.COPY)) {
      expect(count(c.headline), `${id} headline`).toBeLessThanOrEqual(8);
      expect(count(c.main.label), `${id} main`).toBeLessThanOrEqual(14);
      for (const m of c.more) expect(count(m.label), `${id} ${m.metric}`).toBeLessThanOrEqual(10);
      expect(count(c.note), `${id} note`).toBeLessThanOrEqual(20);
      expect(c.more.length, id).toBeLessThanOrEqual(id === "jobs" ? 4 : 3);
      expect(c.word, id).toMatch(/^[A-Z]{4,9}$/);
    }
    for (const [key, line] of Object.entries(copy.FORECAST_LINES)) expect(count(line), key).toBeLessThanOrEqual(14);
    for (const [id, s] of Object.entries(SUMMARIES)) {
      expect(s.lines.length, id).toBeGreaterThanOrEqual(3);
      expect(s.lines.length, id).toBeLessThanOrEqual(5);
      for (const line of s.lines) expect(count(line), line).toBeLessThanOrEqual(20);
      const marked = s.lines.join(" ").match(/\[\[[^\]]+\]\]/g)!.length;
      expect(marked, id).toBeGreaterThanOrEqual(2);
      expect(marked, id).toBeLessThanOrEqual(4);
    }
  });

  it("uses plain wording", () => {
    for (const text of words) expect(text).not.toMatch(/—|!|After 2026|unprecedented|soared|plunged|\bamid\b|landscape|seismic/i);
  });

  it("types no statistics by hand", () => {
    /** Years, dates, names, and what one coin or block stands for. */
    const allowed = [
      /\b(19|20)\d\d\b/g,
      /\b\d{1,2} (January|February|March|April|May|June|July|August|September|October|November|December)\b/g,
      /S&P 500/g,
      /more than 5%/g,
      /\b218\b/g,
      /\$100 or more/g,
      /0\.1 points|coin is 1 point/g,
      /\$10 billion|\$5 billion|\$2\.5|\$0\.1 trillion/g,
    ];
    for (const text of words) {
      const rest = allowed.reduce((left, pattern) => left.replace(pattern, ""), text.replace(/\{[^}]*\}/g, ""));
      expect(rest, text).not.toMatch(/\d/);
    }
  });
});
