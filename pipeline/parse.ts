import type { Observation, Status } from "../lib/schema.ts";

export const obs = (
  series_id: string,
  geography: string,
  period: string,
  value: number | null,
  status: Status,
  source_id: string,
): Observation => ({
  id: `${source_id}:${series_id}:${geography}:${period}`,
  series_id,
  geography,
  period,
  value,
  status,
  source_id,
});

function number(text: string | undefined, where: string): number {
  const value = Number(text);
  if (text === undefined || text.trim() === "" || !Number.isFinite(value)) {
    throw new Error(`Expected a number at ${where}, got "${text}"`);
  }
  return value;
}

const rows = (csv: string) => csv.trim().split(/\r?\n/).map((line) => line.split(","));

/** Years before the edition year are estimates, the edition year is projected, later years are forecasts. */
export function statusForYear(year: number, editionYear: number): Status {
  if (year < editionYear) return "estimated";
  return year === editionYear ? "projected" : "forecast";
}

/** Holidays are blank rows. They are skipped, so a move is always against the previous trading day. */
export function parseBrent(csv: string): Observation[] {
  const [header, ...body] = rows(csv);
  if (header?.[0] !== "observation_date" || header[1] !== "DCOILBRENTEU") throw new Error("Brent: unexpected columns");
  return body
    .filter((row) => row[1]?.trim())
    .map((row) => {
      const date = row[0] ?? "";
      const status = date.startsWith("2026") ? "provisional" : "observed";
      return obs("oil-price", "World", date, number(row[1], date), status, "eia-brent");
    });
}

const IMF_GROUPS = {
  WEOWORLD: "World",
  ADVEC: "Advanced economies",
  OEMDC: "Emerging and developing economies",
} as const;

/** Only the two years the site compares. */
const GULF = {
  KWT: "Kuwait",
  IRQ: "Iraq",
  QAT: "Qatar",
  BHR: "Bahrain",
  IRN: "Iran",
  ARE: "United Arab Emirates",
  SAU: "Saudi Arabia",
  /** Grew, so it is named beside the chart and not in it. */
  OMN: "Oman",
} as const;

export function parseImfGulf(json: string): Observation[] {
  const values = JSON.parse(json)?.values?.NGDP_RPCH;
  return Object.entries(GULF).flatMap(([code, country]) =>
    [2025, 2026].map((year) =>
      obs("gdp-growth", country, String(year), number(String(values?.[code]?.[year]), `${code} ${year}`), statusForYear(year, 2026), "imf-growth"),
    ),
  );
}

export function parseImf(json: string, code: string, series: string, source: string): Observation[] {
  const values = JSON.parse(json)?.values?.[code];
  return Object.entries(IMF_GROUPS).flatMap(([key, geography]) => {
    const years: Record<string, unknown> | undefined = values?.[key];
    if (!years) throw new Error(`IMF ${code}: group ${key} is missing`);
    return Object.entries(years)
      .filter(([year]) => Number(year) >= 2016 && Number(year) <= 2027)
      .map(([year, value]) =>
        obs(series, geography, year, number(String(value), `${key} ${year}`), statusForYear(Number(year), 2026), source),
      );
  });
}

export function parseIlo(csv: string): Observation[] {
  const [header, ...body] = rows(csv);
  const time = header?.indexOf("time") ?? -1;
  const value = header?.indexOf("obs_value") ?? -1;
  if (time < 0 || value < 0) throw new Error("ILO: unexpected columns");
  return body
    .filter((row) => Number(row[time]) >= 2016 && Number(row[time]) <= 2027)
    .map((row) => {
      const year = row[time] ?? "";
      return obs("unemployment", "World", year, number(row[value], year), statusForYear(Number(year), 2026), "ilo-unemployment");
    })
    .sort((a, b) => a.period.localeCompare(b.period));
}
