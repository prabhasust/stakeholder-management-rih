// Builds the web app into a temporary folder for the tests that read the built output (T062, T063).
import { mkdtempSync, readdirSync, readFileSync, statSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { build } from "vite";

/** Builds apps/web with the fixture profile and returns the folder holding the built files. */
export async function buildWebApp(): Promise<string> {
  const outDir = mkdtempSync(join(tmpdir(), "srih-web-build-"));
  process.env.SRIH_PROFILE = "tests/fixtures/environment-profiles/simulated.json";
  // Vitest sets NODE_ENV to "test", which would make React's development build; the scan must read what ships.
  const savedNodeEnv = process.env.NODE_ENV;
  process.env.NODE_ENV = "production";
  try {
    await build({ configFile: "apps/web/vite.config.ts", mode: "production", build: { outDir, emptyOutDir: true }, logLevel: "silent" });
  } finally {
    process.env.NODE_ENV = savedNodeEnv;
  }
  return outDir;
}

/** Every built file, as text. */
export function readBuiltFiles(folder: string): Array<{ path: string; text: string }> {
  const files: Array<{ path: string; text: string }> = [];
  for (const name of readdirSync(folder)) {
    const path = join(folder, name);
    if (statSync(path).isDirectory()) files.push(...readBuiltFiles(path));
    else files.push({ path, text: readFileSync(path, "utf8") });
  }
  return files;
}
