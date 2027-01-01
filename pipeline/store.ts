import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

export const ROOT = join(import.meta.dirname, "..");
export const RAW = join(ROOT, "data/raw");
export const REPORT = join(ROOT, "data/published/report.json");
export const DATA_CUTOFF = "2026-12-31";

export type Snapshot = { file: string; retrieved_at: string; checksum: string };
export type Manifest = Record<string, Snapshot>;

export const sha256 = (data: string) => createHash("sha256").update(data).digest("hex");

const MANIFEST = join(RAW, "manifest.json");

export async function readManifest(): Promise<Manifest> {
  try {
    return JSON.parse(await readFile(MANIFEST, "utf8"));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return {};
    throw error;
  }
}

export const writeManifest = (manifest: Manifest) =>
  writeFile(MANIFEST, JSON.stringify(manifest, null, 2) + "\n");
