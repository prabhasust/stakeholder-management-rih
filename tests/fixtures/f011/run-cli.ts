// Runs one of the F-011 commands as a person would, in a child process, and returns what it printed.
import { spawnSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

export interface CliRun {
  status: number | null;
  stdout: string;
  stderr: string;
}

/** `node --import tsx` finds tsx whether node_modules sits here or in a parent folder. */
export function runScript(script: string, args: string[], env: { [name: string]: string } = {}): CliRun {
  const run = spawnSync(process.execPath, ["--import", "tsx", script, ...args], { encoding: "utf8", env: { ...process.env, ...env } });
  return { status: run.status, stdout: run.stdout, stderr: run.stderr };
}

/** A new empty folder under the operating system's temporary folder. */
export function newTempFolder(prefix: string): string {
  return mkdtempSync(join(tmpdir(), prefix));
}

/** Writes a JSON value to a new temporary file and returns its path. */
export function writeTempJson(value: unknown, prefix = "f011-json-"): string {
  const file = join(newTempFolder(prefix), "input.json");
  writeFileSync(file, JSON.stringify(value));
  return file;
}
