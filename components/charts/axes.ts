import type { ColumnChart } from "@/components/readout/say";
import { TICKS } from "@/scene/journey";

/** The rule lines of the 3D charts, and zero. The plain charts draw the same ones. */
export const ticksOf = (chart: ColumnChart) => [...TICKS[chart], 0].sort((a, b) => a - b);
export const OIL_TICKS = TICKS.oil;

export const tickText = (chart: ColumnChart | "oil", value: number) =>
  chart === "tech" || chart === "oil" ? `$${value}` : `${value < 0 ? "−" : ""}${Math.abs(value)}%`;
