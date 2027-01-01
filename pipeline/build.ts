/** Rebuilds the published package from saved snapshots. Works offline and gives the same result every time. */
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { ManualExtract, Report, type Observation, type Source } from "../lib/schema.ts";
import { numbersTable } from "./numbers.ts";
import { buildMetrics } from "./metrics.ts";
import { obs, parseBrent, parseIlo, parseImf, parseImfGulf } from "./parse.ts";
import { SERIES } from "./series.ts";
import { SOURCES } from "./sources.ts";
import { DATA_CUTOFF, RAW, REPORT, ROOT, readManifest, sha256 } from "./store.ts";

export function parseSource(id: string, body: string): Observation[] {
  switch (id) {
    case "eia-brent": return parseBrent(body);
    case "imf-growth": return [...parseImf(body, "NGDP_RPCH", "gdp-growth", id), ...parseImfGulf(body)];
    case "imf-inflation": return parseImf(body, "PCPIPCH", "inflation", id);
    case "ilo-unemployment": return parseIlo(body);
  }
  const extract = ManualExtract.parse(JSON.parse(body));
  if (extract.source_id !== id) throw new Error(`${id}: extract belongs to ${extract.source_id}`);
  return extract.values.map((v) => obs(v.series_id, v.geography, v.period, v.value, v.status, id));
}

export async function buildReport(): Promise<Report> {
  const manifest = await readManifest();
  const loaded = await Promise.all(
    SOURCES.map(async ({ download, file, ...info }) => {
      const body = await readFile(join(RAW, file), "utf8");
      const checksum = sha256(body);
      const snapshot = manifest[info.id];
      if (download && !snapshot) throw new Error(`${info.id}: no snapshot. Run data:fetch.`);
      if (snapshot && snapshot.checksum !== checksum) throw new Error(`${info.id}: the raw file was edited after download`);
      const retrieved_at = snapshot?.retrieved_at ?? ManualExtract.parse(JSON.parse(body)).read_at;
      const facts = file.startsWith("manual/") ? ManualExtract.parse(JSON.parse(body)).facts : undefined;
      const quoted = facts?.map((f) => `In the report's words: "${f.quote}"${f.page ? ` (PDF page ${f.page})` : ""}.`).join(" ");
      const notes = [info.notes, quoted].filter(Boolean).join(" ") || undefined;
      const source: Source = { ...info, notes, retrieved_at, checksum };
      return { source, observations: parseSource(info.id, body) };
    }),
  );
  const observations = loaded.flatMap((l) => l.observations);
  return Report.parse({
    edition: "First edition",
    data_cutoff: DATA_CUTOFF,
    sources: loaded.map((l) => l.source),
    series: SERIES,
    observations,
    metrics: buildMetrics(observations),
  });
}

if (import.meta.main) {
  const report = await buildReport();
  await writeFile(REPORT, JSON.stringify(report) + "\n");
  await writeFile(join(ROOT, "docs/numbers.md"), numbersTable(report));
  console.log(`Built ${report.metrics.length} metrics from ${report.observations.length} observations and ${report.sources.length} sources.`);
}
