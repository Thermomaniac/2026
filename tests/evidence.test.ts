import { readdirSync, readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { evidence } from "../lib/evidence.ts";
import { Report } from "../lib/schema.ts";
import { periodLabel } from "../lib/text.ts";

const report = Report.parse(JSON.parse(readFileSync("data/published/report.json", "utf8")));

test("every number can show its source, definition and period", () => {
  for (const metric of report.metrics) {
    const item = evidence(report, metric);
    expect(item.sources.length, metric.id).toBeGreaterThan(0);
    expect(item.definition, metric.id).not.toBe("");
    expect(item.figure).toContain(metric.display);
  }
});

test("every number the page asks for exists, and every number is used", () => {
  const code = ["components", "content", "app"].flatMap((dir) => readdirSync(dir, { recursive: true, encoding: "utf8" })
    .filter((f) => /\.tsx?$/.test(f)).map((f) => readFileSync(`${dir}/${f}`, "utf8"))).join("\n");
  for (const { id } of report.metrics) expect(code, `${id} is not shown anywhere`).toContain(`"${id}"`);
});

test("the Gulf and oil numbers quote the IMF on the Strait of Hormuz", () => {
  for (const metric of report.metrics.filter((m) => (m.chapter === "energy" && m.id.startsWith("oil-") && m.id !== "oil-2027") || ["kuwait-2026", "iran-2026"].includes(m.id))) {
    const notes = evidence(report, metric).sources.map((s) => s.note).join(" ");
    expect(notes, metric.id).toContain("effectively closed the Strait of Hormuz");
  }
});

test("periods read as dates", () => {
  expect(periodLabel("2026")).toBe("2026");
  expect(periodLabel("2026-11")).toBe("November 2026");
  expect(periodLabel("2026-01/2026-09")).toBe("January to September 2026");
  expect(periodLabel("2026-04-07")).toBe("7 April 2026");
  expect(periodLabel("2026-01-02/2026-12-29")).toBe("2 January to 29 December 2026");
});
