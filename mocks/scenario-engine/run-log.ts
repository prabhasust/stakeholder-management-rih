// The run log (FR-012, FR-034): one JSON line per step, pack identifiers only, written to the git-ignored output folder.
import { appendFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import type { ContentGuard } from "./content-guard";
import type { RunLogEntry } from "./types";

export function runFolder(outputFolder: string, runId: string): string {
  return join(outputFolder, runId);
}

export class RunLogWriter {
  private readonly path: string;

  public constructor(outputFolder: string, runId: string, private readonly guard: ContentGuard) {
    mkdirSync(runFolder(outputFolder, runId), { recursive: true });
    this.path = join(runFolder(outputFolder, runId), "run-log.jsonl");
  }

  public append(entry: RunLogEntry): void {
    const line = JSON.stringify(entry);
    this.guard.assertClean(line);
    appendFileSync(this.path, `${line}\n`, "utf8");
  }
}
