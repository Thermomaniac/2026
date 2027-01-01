import { z } from "zod";

const id = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export const Status = z.enum(["observed", "estimated", "provisional", "projected", "forecast"]);
export type Status = z.infer<typeof Status>;

/** "2026" is a year, "2026-11" a month, "2026-04-07" a day. Two of them with a slash make a range. */
export const Period = z.string().regex(/^\d{4}(-\d{2}(-\d{2})?)?(\/\d{4}(-\d{2}(-\d{2})?)?)?$/);

export const Source = z.object({
  id,
  publisher: z.string().min(1),
  producer: z.string().min(1),
  title: z.string().min(1),
  url: z.url(),
  edition: z.string().min(1),
  published_at: date.nullable(),
  retrieved_at: z.string().min(10),
  checksum: z.string().regex(/^[a-f0-9]{64}$/),
  access_method: z.enum(["api", "file", "manual"]),
  licence: z.string().min(1),
  licence_url: z.url(),
  licence_checked: date,
  notes: z.string().optional(),
});
export type Source = z.infer<typeof Source>;

export const Observation = z.object({
  id: z.string().min(1),
  series_id: id,
  geography: z.string().min(1),
  period: Period,
  value: z.number().nullable(),
  status: Status,
  source_id: id,
});
export type Observation = z.infer<typeof Observation>;

export const Series = z.object({
  id,
  title: z.string().min(1),
  definition: z.string().min(1),
  unit: z.string().min(1),
  baseline: z.string().nullable(),
  /** Plausible limits. A value outside them stops the build for review. */
  range: z.tuple([z.number(), z.number()]),
});
export type Series = z.infer<typeof Series>;

export const Metric = z.object({
  id,
  chapter: z.enum(["energy", "world", "economy", "tech", "jobs", "disasters", "outlook"]),
  title: z.string().min(1),
  value: z.number(),
  display: z.string().min(1),
  unit: z.string().min(1),
  period: Period,
  status: Status,
  previous: z.object({ value: z.number(), display: z.string(), period: Period }).nullable(),
  calculation: z.string().min(1),
  observation_ids: z.array(z.string()).min(1),
  sentence: z.string().min(1),
  approved_by: z.string().nullable(),
  /** Sources that give context for the number without supplying any of its values. */
  cites: z.array(id).optional(),
});
export type Metric = z.infer<typeof Metric>;

export const Report = z.object({
  edition: z.string(),
  data_cutoff: date,
  sources: z.array(Source),
  series: z.array(Series),
  observations: z.array(Observation),
  metrics: z.array(Metric),
});
export type Report = z.infer<typeof Report>;

/** Hand-copied figures. The quote is the exact text each value was read from. */
export const ManualExtract = z.object({
  source_id: id,
  url: z.url(),
  read_at: date,
  /** Statements quoted from a source. A PDF also gives the page. */
  facts: z.array(z.object({ quote: z.string().min(1), page: z.number().int().positive().optional() })).optional(),
  values: z.array(
    z.object({
      series_id: id,
      geography: z.string().min(1),
      period: Period,
      value: z.number(),
      status: Status,
      quote: z.string().min(1),
    }),
  ),
});
export type ManualExtract = z.infer<typeof ManualExtract>;
