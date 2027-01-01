import { describe, expect, it } from "vitest";
import { parseBrent, parseIlo, parseImf, parseImfGulf } from "../pipeline/parse.ts";

const HEAD = "observation_date,DCOILBRENTEU\n";

describe("parsers", () => {
  it("skips holidays, which are blank, and never reads them as zero", () => {
    const rows = parseBrent(HEAD + "2025-12-31,60.00\n2026-01-01,\n2026-01-02,61.50\n");
    expect(rows.map((r) => [r.period, r.value, r.status])).toEqual([
      ["2025-12-31", 60, "observed"], ["2026-01-02", 61.5, "provisional"],
    ]);
  });

  it("stops when a source changes its columns", () => {
    expect(() => parseBrent("DATE,VALUE\n2026-01-02,1")).toThrow("unexpected columns");
    expect(() => parseIlo("a,b\n1,2")).toThrow("unexpected columns");
  });

  it("stops on broken numbers", () => {
    expect(() => parseBrent(HEAD + "2026-01-02,.\n")).toThrow("Expected a number");
  });

  it("separates past, current and future years for IMF data", () => {
    const years = { "2015": 1, "2025": 3.5, "2026": 3.1, "2027": 3.4, "2028": 3 };
    const rows = parseImf(JSON.stringify({ values: { X: { WEOWORLD: years, ADVEC: years, OEMDC: years } } }), "X", "gdp-growth", "imf-growth");
    expect(rows.filter((r) => r.geography === "World").map((r) => [r.period, r.status])).toEqual([
      ["2025", "estimated"], ["2026", "projected"], ["2027", "forecast"],
    ]);
  });

  it("stops when an IMF group or Gulf country is missing", () => {
    expect(() => parseImf('{"values":{"X":{}}}', "X", "gdp-growth", "imf-growth")).toThrow("WEOWORLD");
    expect(() => parseImfGulf('{"values":{"NGDP_RPCH":{}}}')).toThrow("Expected a number");
  });
});
