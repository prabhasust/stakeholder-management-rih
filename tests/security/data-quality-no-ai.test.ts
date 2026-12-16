// F-031 T112 (TS-44; FR-023, BRU-002, BI-018, FS-AIG-05): there is no AI in the data quality and digest feature. No module of the F-031 folders imports
// the assistant (the backend's assistant module, the assistant connector or its mock); no screen word names AI or an assistant; and while every one of the
// 9 operations is called, the assistant mock logs no request at all. The records themselves change only by a person's action, the directory
// pick-up or the review-date rule: that is proved where those are tested (T040 to T046, T053, T056), so this file proves the part that is about AI.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { callDeclared, declaredOperations, tokenForRole } from "../support/data-quality-doors";
import { DATA_QUALITY_MESSAGE_TABLE, DATA_QUALITY_WORDS } from "../../apps/web/src/shared/data-quality/data-quality-words";
import { CHOICE_WORDS, DIGEST_WORDS } from "../../apps/web/src/features/digest/digest-words";

const F031_PATHS = [
  "apps/web/src/features/data-quality", "apps/web/src/features/digest", "apps/web/src/shared/data-quality",
  "services/bff/src/data-quality", "services/bff/src/digest", "services/bff/src/api/data-quality-doors.ts", "services/bff/src/api/digest-doors.ts",
  "packages/data-quality-rules",
];
const IMPORT_OF_ASSISTANT = /\b(?:from|import)\s*\(?\s*["'][^"']*(?:assistant|ai-capture|connectors\/assistant)[^"']*["']/i;

function sourceFilesIn(path: string): string[] {
  if (!existsSync(path)) return [];
  if (!statSync(path).isDirectory()) return [path];
  return readdirSync(path).flatMap((name) => (name === "node_modules" ? [] : sourceFilesIn(join(path, name)))).filter((file) => /\.(tsx?|css)$/.test(file));
}

describe("TS-44 no AI in the data quality and digest code (FS-AIG-05)", () => {
  const files = F031_PATHS.flatMap(sourceFilesIn);

  it("fs_aig_05 the check read the F-031 folders (a check that read none proves nothing)", () => {
    expect(files.length).toBeGreaterThan(20);
  });

  it("fs_aig_05 no F-031 module imports the assistant", () => {
    const found = files.filter((file) => IMPORT_OF_ASSISTANT.test(readFileSync(file, "utf8")));
    expect(found).toEqual([]);
  });

  it("fs_aig_05 the check would find a planted import", () => {
    expect(IMPORT_OF_ASSISTANT.test('import { ask } from "../assistant/ask-door";')).toBe(true);
    expect(IMPORT_OF_ASSISTANT.test('import { digestOf } from "./digest-views";')).toBe(false);
  });

  it("bi_018 no screen word names AI, an assistant or a generated suggestion", () => {
    const words = [
      ...DATA_QUALITY_MESSAGE_TABLE, ...Object.values(DATA_QUALITY_WORDS), ...Object.values(DIGEST_WORDS), ...Object.values(CHOICE_WORDS),
    ].filter((word): word is string => typeof word === "string");
    expect(words.length).toBeGreaterThan(30);
    expect(words.filter((word) => /\bAI\b|assistant|generated|suggested by/i.test(word))).toEqual([]);
  });
});

describe("TS-44 no call to the assistant while the 9 operations run", () => {
  let system: StartedSystem;
  beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
  afterAll(async () => { await system?.stop(); }, 60_000);

  it("fr_023 the assistant mock logs no request after every operation is called as a data steward", async () => {
    const asked = () => system.assistant.mock.statusView(system.assistant.runId).requests.length;
    const before = asked();
    const token = await tokenForRole(system, "data_steward");
    for (const operation of declaredOperations()) {
      const reply = await callDeclared(system, token, operation);
      expect(reply.status, operation.name).toBeLessThan(500);
    }
    expect(asked()).toBe(before);
  }, 120_000);
});
