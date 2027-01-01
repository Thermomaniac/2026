/** Downloads new snapshots. A failed or unreadable download never replaces a good one. */
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import { parseSource } from "./build.ts";
import { SOURCES } from "./sources.ts";
import { RAW, readManifest, sha256, writeManifest } from "./store.ts";

const only = process.argv.slice(2);
const wanted = SOURCES.filter((s) => s.download && (only.length === 0 || only.includes(s.id)));
const manifest = await readManifest();

const results = await Promise.allSettled(
  wanted.map(async (source) => {
    const response = await fetch(source.download!, {
      headers: { "User-Agent": "after-2026-data-pipeline" },
      signal: AbortSignal.timeout(30_000),
    });
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const body = await response.text();
    const count = parseSource(source.id, body).length;
    if (count === 0) throw new Error("no usable rows");
    const checksum = sha256(body);
    const changed = manifest[source.id]?.checksum !== checksum;
    await writeFile(join(RAW, source.file), body);
    manifest[source.id] = { file: source.file, retrieved_at: new Date().toISOString(), checksum };
    return `${count} values${changed ? ", new content" : ", unchanged"}`;
  }),
);

await writeManifest(manifest);

results.forEach((result, i) => {
  const source = wanted[i]!;
  if (result.status === "fulfilled") return console.log(`ok      ${source.id}: ${result.value}`);
  const kept = manifest[source.id] ? "kept the previous snapshot" : "NO SNAPSHOT AVAILABLE";
  console.log(`failed  ${source.id}: ${result.reason?.cause?.code ?? result.reason?.message}, ${kept}`);
  process.exitCode = 1;
});
