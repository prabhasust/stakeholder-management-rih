// Reads F-018's answer key (SYN-KEY-01; contracts/capture-answer-key.schema.json). The pack generator writes it at
// T020. Until then a test that needs a seeded case fails here with a plain reason; it is never skipped.
import { existsSync, readFileSync } from "node:fs";

const KEY_PATH = "data/synthetic/answer-key/capture-answer-key.json";

export interface CaptureCaseUser {
  userId: string;
  itemExpected: boolean;
  itemScope?: string;
  itemSensitivity?: string;
}

export interface CaptureCase {
  caseId: string;
  sourceRefs?: string[];
  users: CaptureCaseUser[];
}

export function captureCase(caseId: string): CaptureCase {
  if (!existsSync(KEY_PATH)) throw new Error(`${caseId}: ${KEY_PATH} does not exist yet; the pack generator writes it (T020).`);
  const key = JSON.parse(readFileSync(KEY_PATH, "utf8")) as { cases: CaptureCase[] };
  const found = key.cases.find((candidate) => candidate.caseId === caseId);
  if (!found) throw new Error(`The capture answer key holds no case ${caseId}.`);
  return found;
}
