import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { gzipSync } from "node:zlib";
import { beforeAll, describe, expect, it } from "vitest";
import type { Report } from "../lib/schema.ts";
import { buildReport } from "../pipeline/build.ts";
import { check } from "../pipeline/check.ts";
import { RAW, REPORT } from "../pipeline/store.ts";
import { stageData } from "../lib/stage-data.ts";

let report: Report;
beforeAll(async () => { report = await buildReport(); });

const metric = (id: string) => report.metrics.find((m) => m.id === id)!;
const value = (series: string, period: string, geography = "World") =>
  report.observations.find((o) => o.series_id === series && o.period === period && o.geography === geography)?.value;
const errorsAfter = (change: (copy: Report) => void, release = false) => {
  const copy = structuredClone(report);
  change(copy);
  return check(copy, release).filter((i) => i.level === "error").map((i) => i.message).join("\n");
};

describe("published package", () => {
  it("matches the file the site reads, and rebuilds identically", async () => {
    expect(JSON.stringify(report) + "\n").toBe(await readFile(REPORT, "utf8"));
    expect(await buildReport()).toEqual(report);
  });

  it("has no errors", () => expect(errorsAfter(() => {})).toBe(""));

  // Typed from the publishers' own pages, not from the files the pipeline downloads.
  it("matches the figures printed by the publishers", () => {
    expect(["growth-2026", "growth-2027", "inflation-2026", "inflation-2027"].map((id) => metric(id).display)).toEqual(["3.1", "3.4", "4.7", "4.1"]);
    expect(["cuts-2026", "ai-cuts-2026", "tech-cuts-2026", "tech-layoffs-2026"].map((id) => metric(id).display)).toEqual(["692,510", "142,393", "178,450", "165,464"]);
  });

  it("has the owner's approval on every sentence", () => {
    for (const m of report.metrics) expect(m.approved_by, m.id).toBe("Site owner, 2026-12-31");
  });
});

describe("oil figures, worked out again from the raw file", () => {
  let prices: { date: string; price: number; percent: number }[];
  beforeAll(async () => {
    const rows = (await readFile(join(RAW, "eia-brent.csv"), "utf8")).trim().split(/\r?\n/).slice(1)
      .map((line) => line.split(",")).filter(([, price]) => price);
    prices = rows.map(([date, price], i) => ({ date: date!, price: Number(price), percent: i ? (Number(price) / Number(rows[i - 1]![1]) - 1) * 100 : 0 }));
  });
  const year = (y: string) => prices.filter((p) => p.date.startsWith(y));
  const mean = (y: string) => year(y).reduce((sum, p) => sum + p.price, 0) / year(y).length;

  it("counts the days that moved more than 5%", () => {
    const count = (y: string) => year(y).filter((p) => Math.abs(p.percent) > 5).length;
    expect(count("2026")).toBe(metric("oil-swing-days-2026").value);
    expect(count("2025")).toBe(metric("oil-swing-days-2026").previous!.value);
    expect(stageData(report).days.filter((d) => Math.abs(d.move) > 50)).toHaveLength(count("2026"));
  });

  it("finds the same high, low and average", () => {
    expect(metric("oil-peak-2026").value).toBe(Math.max(...year("2026").map((p) => p.price)));
    expect(metric("oil-low-2026").value).toBe(Math.min(...year("2026").map((p) => p.price)));
    expect(metric("oil-average-2026").value).toBeCloseTo(mean("2026"), 2);
    expect(metric("oil-average-2026").previous!.value).toBeCloseTo(mean("2025"), 2);
  });
});

describe("job cut figures, worked out again from the hand-read extract", () => {
  let values: { series_id: string; geography: string; period: string; value: number }[];
  beforeAll(async () => { values = JSON.parse(await readFile(join(RAW, "manual/challenger-2026-11.json"), "utf8")).values; });
  const pair = (series: string) => values.filter((v) => v.series_id === series).sort((a, b) => a.period.localeCompare(b.period)).map((v) => v.value) as [number, number];

  it("gets the same percent changes", () => {
    const percent = (series: string) => { const [before, now] = pair(series); return Math.round((now / before - 1) * 100); };
    expect(percent("job-cuts")).toBe(metric("cuts-change-2026").value);
    expect(percent("ai-job-cuts")).toBe(metric("ai-cuts-change-2026").value);
    expect(percent("job-cuts")).toBe(-41);
    expect(percent("tech-job-cuts")).toBe(16);
  });

  it("adds the reasons up to the total, before and after folding the tail", () => {
    const total = pair("job-cuts")[1];
    const sum = (list: { value: number }[]) => list.reduce((s, v) => s + v.value, 0);
    expect(sum(values.filter((v) => v.series_id === "job-cut-reasons"))).toBe(total);
    expect(sum(stageData(report).reasons)).toBe(total);
  });
});

describe("what the 3D is given", () => {
  it("has one entry for each trading day, with its place in the calendar", () => {
    const { days } = stageData(report);
    expect(days).toHaveLength(251);
    expect(days[0]).toMatchObject({ date: "2026-01-02", week: 0, weekday: 4 });
    expect(days.at(-1)).toMatchObject({ date: "2026-12-29", week: 52, weekday: 1 });
    expect(new Set(days.map((d) => `${d.week}:${d.weekday}`)).size).toBe(251);
    expect(days.every((d) => d.weekday >= 0 && d.weekday <= 4)).toBe(true);
  });

  it("keeps the story order, the largest reason first and Other last", () => {
    const data = stageData(report);
    expect(data.gulf.map((g) => g.name)).toEqual(["Kuwait", "Iraq", "Qatar", "Bahrain", "Iran", "UAE", "Saudi Arabia"]);
    expect(data.gulf.map((g) => g.value)).toEqual([-16.7, -16, -15.6, -11.3, -7.6, -3.9, -3.3]);
    const named = data.reasons.slice(0, -1).map((r) => r.value);
    expect(named).toEqual([...named].sort((a, b) => b - a));
    expect(named).toHaveLength(10);
    expect(data.reasons.at(-1)!.id).toBe("other");
    expect(data.aiCuts).toEqual([54694, 142393]);
    expect(data.pairs).toEqual([[3.1, 3.4], [4.7, 4.1], [value("unemployment", "2026"), value("unemployment", "2027")]]);
  });

  it("ends every yearly chart at 2026", () => {
    const { prices, growth, markets, tech } = stageData(report);
    for (const chart of [prices, growth, markets, tech]) {
      expect(chart.values).toHaveLength(chart.years.length);
      expect(chart.years.at(-1)).toBe(2026);
    }
    expect([prices.years.length, growth.years.length, markets.years.length, tech.years.length]).toEqual([11, 11, 9, 11]);
    expect(prices.values).toEqual([2.7, 3.3, 3.6, 3.6, 3.3, 4.7, 8.7, 6.7, 5.8, 4.1, 4.7]);
    expect(growth.values[4]).toBeLessThan(0);
    expect(markets.values).toEqual([-6.2, 28.9, 16.3, 26.9, -19.4, 24.2, 23.3, 16.4, 7.1]);
    expect(tech.values).toEqual([31.6, 40.6, 66.7, 69.1, 95.2, 127.6, 151.1, 147.2, 228.3, 376.1, 496.7]);
  });

  it("pins each event to the first trading day on or after its date", () => {
    const { days, events } = stageData(report);
    expect(events.map((e) => [e.id, e.date, days[e.day]!.date])).toEqual([["war", "2026-02-28", "2026-03-02"], ["ceasefire", "2026-04-08", "2026-04-08"]]);
  });

  it("splits the 435 House seats with none left open", () => {
    expect(stageData(report).politics).toEqual({ dem: 260, rep: 175, open: 0 });
  });

  it("lists the 2027 votes in order", () => {
    const { elections, more } = stageData(report);
    expect(elections.map((e) => e.date)).toEqual(["2027-01-16", "2027-04-11", "2027-06-06", "2027-08-10", "2027-10-24"]);
    expect(more).toEqual([[96, 85], [2.746, 4.05]]);
  });

  it("stays under 6KB compressed", () => {
    expect(gzipSync(JSON.stringify(stageData(report))).length).toBeLessThan(6 * 1024);
  });
});

describe("new series", () => {
  const figures = (id: string) => [metric(id).display, metric(id).previous?.display ?? null, metric(id).status];

  it.each<[string, string, string | null, string]>([
    ["house-dem-2027", "260", "215", "provisional"],
    ["house-rep-2027", "175", "220", "provisional"],
    ["senate-dem-2027", "54", "45", "provisional"],
    ["conflicts-2025", "65", null, "estimated"],
    ["refugees-2025", "28.5", "31.0", "estimated"],
    ["petrol-2026", "$3.83", "$3.10", "provisional"],
    ["sp500-2026", "+7.1", "+16.4", "provisional"],
    ["msci-world-2026", "+7.8", "+21.6", "provisional"],
    ["fed-rate-2026", "4.25", "3.75", "provisional"],
    ["tech-spend-2026", "$496.7", "$257.4", "provisional"],
    ["internet-2025", "74.1", "72.3", "estimated"],
    ["data-centre-power-2025", "485", null, "estimated"],
    ["us-jobs-2026", "777,000", "133,000", "provisional"],
    ["gov-cuts-2026", "23,794", "308,091", "provisional"],
    ["us-unemployment-2026", "4.0", "4.5", "provisional"],
    ["disaster-losses-2026", "$210", "$228", "provisional"],
    ["disaster-insured-2026", "$90", "$112", "provisional"],
    ["renewables-2025", "33.8", null, "estimated"],
    ["oil-2027", "$85", "$96", "forecast"],
    ["ai-spend-2027", "$4.05", "$2.75", "forecast"],
  ])("%s", (id, now, before, status) => expect(figures(id)).toEqual([now, before, status]));

  it("fills both chambers", () => {
    const total = (series: string, when: string) => report.observations.filter((o) => o.series_id === series && o.geography.endsWith(when)).reduce((sum, o) => sum + o.value!, 0);
    expect([total("house-seats", "elected 2026"), total("senate-seats", "after 2026"), total("senate-seats", "after 2024")]).toEqual([435, 100, 100]);
  });

  it("counts the $100 days from the raw file", async () => {
    const rows = (await readFile(join(RAW, "eia-brent.csv"), "utf8")).trim().split(/\r?\n/).slice(1).map((line) => line.split(","));
    const count = (y: string) => rows.filter(([date, price]) => date!.startsWith(y) && price && Number(price) >= 100).length;
    expect([metric("oil-over-100-2026").value, metric("oil-over-100-2026").previous!.value]).toEqual([count("2026"), count("2025")]);
    expect(count("2026")).toBe(98);
  });

  it("works out the S&P change again from the year-end closes", () => {
    expect(Math.round((7331.44 / 6845.5 - 1) * 1000) / 10).toBe(value("sp500-return", "2026", "United States"));
  });

  it("compares matching months", () => {
    for (const id of ["us-jobs-2026", "gov-cuts-2026", "tech-spend-2026"]) {
      const m = metric(id);
      expect(m.previous!.period).toBe(m.period.replaceAll("2026", "2025"));
    }
  });

  it("never mixes the December disaster release with another series", () => {
    const sourcesOf = (series: string) => [...new Set(report.observations.filter((o) => o.series_id === series).map((o) => o.source_id))];
    expect(sourcesOf("disaster-losses")).toEqual(["swissre-2026-12"]);
    expect(sourcesOf("disaster-insured")).toEqual(["swissre-2026-12"]);
    expect(stageData(report).disasters).toEqual([
      { label: "Ten-year average", total: 287, insured: 122 },
      { label: "2025", total: 228, insured: 112 },
      { label: "2026", total: 210, insured: 90 },
    ]);
  });
});

describe("sentences say what the data says", () => {
  it("inflation cooled for three years, then rose, then returns to its 2025 level", () => {
    const [y22, y23, y24, y25, y26, y27] = ["2022", "2023", "2024", "2025", "2026", "2027"].map((y) => value("inflation", y)!) as [number, number, number, number, number, number];
    expect(y22 > y23 && y23 > y24 && y24 > y25 && y26 > y25).toBe(true);
    expect(y27).toBe(y25);
  });
  it("emerging inflation is almost twice the advanced rate", () => {
    const ratio = metric("inflation-emerging-2026").value / metric("inflation-advanced-2026").value;
    expect(ratio).toBeGreaterThan(1.75);
    expect(ratio).toBeLessThan(2);
  });
  it("growth slows in 2026 and only partly recovers in 2027", () => {
    expect(value("gdp-growth", "2026")!).toBeLessThan(value("gdp-growth", "2027")!);
    expect(value("gdp-growth", "2027")!).toBeLessThan(value("gdp-growth", "2025")!);
  });
  it("unemployment barely moves", () => {
    expect(Math.abs(value("unemployment", "2027")! - value("unemployment", "2025")!)).toBeLessThan(0.05);
  });
});

describe("checks catch bad data", () => {
  const first = (r: Report, series: string) => r.observations.find((o) => o.series_id === series)!;
  it.each<[string, (r: Report) => void, string]>([
    ["duplicates", (r) => r.observations.push(first(r, "inflation")), "Duplicate"],
    ["impossible values", (r) => { first(r, "inflation").value = 140; }, "plausible range"],
    ["mixed producers", (r) => { first(r, "gdp-growth").source_id = "eia-brent"; }, "mixes producers"],
    ["a missing year", (r) => { r.observations = r.observations.filter((o) => !(o.series_id === "inflation" && o.period === "2020")); }, "gap before 2021"],
    ["2026 shown as final", (r) => { r.observations.find((o) => o.period.startsWith("2026"))!.status = "observed"; }, "2026 is not final"],
    ["a number with no evidence", (r) => { r.metrics[0]!.observation_ids = ["nothing"]; }, "does not exist"],
    ["a projection stated as fact", (r) => { r.metrics.find((m) => m.id === "growth-2026")!.sentence = "The economy grew more slowly online in 2026."; }, "settled fact"],
    ["long sentences", (r) => { r.metrics[0]!.sentence = "estimated ".repeat(26).trim(); }, "limit is 25"],
  ])("%s", (_name, change, message) => expect(errorsAfter(change)).toContain(message));

  it("blocks a release while a sentence is unapproved", () => {
    expect(errorsAfter(() => {}, true)).toBe("");
    expect(errorsAfter((r) => { r.metrics[0]!.approved_by = null; }, true)).toContain("Not approved yet");
  });
});
