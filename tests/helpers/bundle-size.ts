// Measures the first-load JavaScript of a built web app (F-010 NFR-PERF-02, FE-33, DG-08).
// "First load" is every script the entry page loads before anything is clicked: the scripts named by
// `<script src>` and `<link rel="modulepreload">` in index.html. Size is the gzip size, as a browser downloads it.
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

/** The script files (paths relative to the build folder) that index.html loads at start. */
export function firstLoadScripts(buildFolder: string): string[] {
  const html = readFileSync(join(buildFolder, "index.html"), "utf8");
  const found = new Set<string>();
  for (const match of html.matchAll(/<script[^>]*\ssrc="([^"]+)"/g)) found.add(match[1]);
  for (const match of html.matchAll(/<link[^>]*rel="modulepreload"[^>]*\shref="([^"]+)"/g)) found.add(match[1]);
  return [...found].map((path) => path.replace(/^\//, ""));
}

/** The total gzip size, in bytes, of the first-load scripts. */
export function firstLoadGzipBytes(buildFolder: string): number {
  return firstLoadScripts(buildFolder).reduce((total, path) => total + gzipSync(readFileSync(join(buildFolder, path))).length, 0);
}
