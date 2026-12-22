// The assistant client mock's run record (data-model section 11): one JSON line for each call, in
// `.sim-output/assistant-client/<runId>.jsonl`. The folder is git-ignored. The record of the earlier run is deleted when
// the next run starts, so what the mock received is kept only for the run (Decision SF1 Q5).
import { appendFileSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";

export const DEFAULT_RECORD_FOLDER = ".sim-output/assistant-client";

/** One call and what came back. No token is ever written. */
export interface RunRecordLine {
  requestId: string;
  askedBy: string;
  clientId: string | null;
  questionId: string | null;
  sent: { method: string; path: string; body: unknown };
  received: { status: number; body: unknown };
  contractValid: boolean;
  /** Each received field with its label from the contract (`general`, `restricted`, ...), `undeclared` when the contract has none. */
  receivedFieldClasses: Record<string, string>;
}

export interface RunRecord {
  /** Starts a run: deletes every earlier record and makes an empty one. Returns the new file's path. */
  startRun(runId: string): string;
  append(line: RunRecordLine): void;
  read(): RunRecordLine[];
  path(): string | undefined;
}

export function createRunRecord(folder: string = DEFAULT_RECORD_FOLDER): RunRecord {
  let current: string | undefined;
  return {
    startRun(runId) {
      if (!/^[A-Za-z0-9._-]{1,100}$/.test(runId)) throw new Error("The run id may hold only letters, digits, dots, dashes and underscores.");
      mkdirSync(folder, { recursive: true });
      for (const earlier of readdirSync(folder).filter((name) => name.endsWith(".jsonl"))) rmSync(join(folder, earlier));
      current = join(folder, `${runId}.jsonl`);
      writeFileSync(current, "");
      return current;
    },
    append(line) {
      if (current === undefined) throw new Error("No run has been started, so there is no record to write.");
      appendFileSync(current, `${JSON.stringify(line)}\n`);
    },
    read() {
      if (current === undefined) return [];
      return readFileSync(current, "utf8").split("\n").filter((text) => text !== "").map((text) => JSON.parse(text) as RunRecordLine);
    },
    path: () => current,
  };
}
