import { line } from "./evidence.ts";
import type { Report } from "./schema.ts";

export type Columns = { years: number[]; values: number[] };

export type StageData = {
  days: { date: string; week: number; weekday: number; price: number; move: number }[];
  /** Dated facts to pin on the oil chart. day is an index into days: the first trading day on or after the date. */
  events: { id: "war" | "ceasefire"; date: string; day: number }[];
  gulf: { id: string; name: string; value: number }[];
  politics: { dem: number; rep: number; open: number };
  prices: Columns; growth: Columns; markets: Columns; tech: Columns;
  reasons: { id: string; name: string; value: number }[];
  aiCuts: [number, number];
  /** US$ billion, from one release so they compare. */
  disasters: { label: string; total: number; insured: number }[];
  /** growth, inflation, unemployment: [2026, 2027], percent. */
  pairs: [number, number][];
  /** oil in dollars, AI spending in trillions of dollars: [2026, 2027]. */
  more: [number, number][];
  elections: { date: string; place: string }[];
};

const GULF = [
  ["kuwait", "Kuwait", "Kuwait"],
  ["iraq", "Iraq", "Iraq"],
  ["qatar", "Qatar", "Qatar"],
  ["bahrain", "Bahrain", "Bahrain"],
  ["iran", "Iran", "Iran"],
  ["uae", "UAE", "United Arab Emirates"],
  ["saudi-arabia", "Saudi Arabia", "Saudi Arabia"],
] as const;

const REASONS: Record<string, [string, string]> = {
  "Market/Economic Conditions": ["market", "Market and economy"],
  "Artificial Intelligence": ["ai", "AI"],
  Closing: ["closing", "Closing"],
  Restructuring: ["restructuring", "Restructuring"],
  "Contract Loss": ["contract-loss", "Contract loss"],
  "Cost-Cutting": ["cost-cutting", "Cost cutting"],
  "Demand Downturn": ["demand", "Demand downturn"],
  "Voluntary Severance/Buyouts": ["voluntary", "Buyouts"],
  "Acquisition/Merger": ["merger", "Mergers"],
  Bankruptcy: ["bankruptcy", "Bankruptcy"],
};

/** Sources: commons-library-iran and un-news-iran. */
const EVENTS = [["war", "2026-02-28"], ["ceasefire", "2026-04-08"]] as const;

/** Each date has its own source: inec-nigeria, france-presidential (first round), ine-mexico, iebc-kenya, argentina-electoral-code. */
const ELECTIONS = [
  { date: "2027-01-16", place: "Nigeria" },
  { date: "2027-04-11", place: "France" },
  { date: "2027-06-06", place: "Mexico" },
  { date: "2027-08-10", place: "Kenya" },
  { date: "2027-10-24", place: "Argentina" },
];

const DAY = 86_400_000;
const FIRST_MONDAY = Date.parse("2025-12-29");

export function stageData(report: Report): StageData {
  const oil = line(report, "oil-price");
  const days = oil.flatMap((point, i) => {
    if (!point.period.startsWith("2026")) return [];
    const since = (Date.parse(point.period) - FIRST_MONDAY) / DAY;
    // Two decimals of a percent, so a 5.01% day still reads as more than 50 tenths.
    const move = Math.round((point.value / oil[i - 1]!.value - 1) * 10_000) / 10;
    return [{ date: point.period, week: Math.floor(since / 7), weekday: since % 7, price: point.value, move }];
  });

  const at = (series: string, period: string, geography = "World") => {
    const found = line(report, series, geography).find((p) => p.period === period);
    if (!found) throw new Error(`No value for ${series}, ${geography}, ${period}`);
    return found.value;
  };
  const columns = (series: string, from: number, geography = "World"): Columns => {
    const years = Array.from({ length: 2026 - from + 1 }, (_, i) => from + i);
    return { years, values: years.map((year) => at(series, String(year), geography)) };
  };

  // The last column of the tech chart is January to September only.
  const companies = ["Alphabet", "Amazon", "Meta", "Microsoft"];
  const techYears = Array.from({ length: 11 }, (_, i) => 2016 + i);
  const tech: Columns = {
    years: techYears,
    values: techYears.map((year) => {
      const period = year === 2026 ? "2026-01/2026-09" : String(year);
      return Math.round(companies.reduce((sum, c) => sum + at("tech-capex", period, c), 0) * 10) / 10;
    }),
  };

  const seats = (party: string) => at("house-seats", "2026-11-03", `${party}, elected 2026`);
  const politics = { dem: seats("Democrats"), rep: seats("Republicans"), open: 435 - seats("Democrats") - seats("Republicans") };

  const disasters = [["Ten-year average", "2016/2025", "World, ten-year average"], ["2025", "2025", "World"], ["2026", "2026", "World"]].map(
    ([label, period, geography]) => ({ label: label!, total: at("disaster-losses", period!, geography!), insured: at("disaster-insured", period!, geography!) }),
  );

  const stated = report.observations.filter((o) => o.series_id === "job-cut-reasons");
  const named = stated
    .filter((o) => o.geography in REASONS)
    .map((o) => ({ id: REASONS[o.geography]![0], name: REASONS[o.geography]![1], value: o.value! }))
    .sort((a, b) => b.value - a.value);
  const other = stated.filter((o) => !(o.geography in REASONS)).reduce((sum, o) => sum + o.value!, 0);
  const [aiBefore, aiNow] = line(report, "ai-job-cuts", "US employers").map((v) => v.value) as [number, number];

  return {
    days,
    events: EVENTS.map(([id, date]) => ({ id, date, day: days.findIndex((d) => d.date >= date) })),
    gulf: GULF.map(([id, name, country]) => ({ id, name, value: at("gdp-growth", "2026", country) })),
    politics,
    prices: columns("inflation", 2016),
    growth: columns("gdp-growth", 2016),
    markets: columns("sp500-return", 2018, "United States"),
    tech,
    reasons: [...named, { id: "other", name: "Other", value: other }],
    aiCuts: [aiBefore, aiNow],
    disasters,
    pairs: ["gdp-growth", "inflation", "unemployment"].map((series) => [at(series, "2026"), at(series, "2027")]),
    more: [[at("oil-forecast", "2026"), at("oil-forecast", "2027")], [at("ai-spend", "2026"), at("ai-spend", "2027")]],
    elections: ELECTIONS,
  };
}
