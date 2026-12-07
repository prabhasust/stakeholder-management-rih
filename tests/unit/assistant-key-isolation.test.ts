// T-AKEY-02 (F-028 T005; FR-025): the assistant answer key is read only by tests and reviewers, never by the hub, the
// web app, a connector or a mock. This extends F-019's T-KEY-03 (tests/security/assistant-answer-key-isolation.test.ts,
// which scans the assistant's own folders) to every source folder, `apps/web` included. The scan reads source text only.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const SOURCE_FOLDERS = ["apps", "services", "connectors", "mocks"];
// What a file would have to name to read the key: the folder, the key file, or the module that builds it.
const KEY_REFERENCE = /answer-key\/|assistant-answer-key|buildAssistantAnswerKey|ASSISTANT_TEST_USERS|question-set\.json/;

function sourceFilesIn(folder: string): string[] {
  return readdirSync(folder, { withFileTypes: true }).flatMap((entry) => {
    const path = join(folder, entry.name);
    if (entry.isDirectory()) return entry.name === "node_modules" || entry.name === "dist" ? [] : sourceFilesIn(path);
    return /\.(ts|tsx|js|mjs|cjs|json|yaml|yml)$/.test(entry.name) ? [path] : [];
  });
}

/** The files among `files` whose text names the answer key. */
const filesNamingTheKey = (files: readonly string[], textOf: (file: string) => string): string[] =>
  files.filter((file) => KEY_REFERENCE.test(textOf(file)));

describe("T-AKEY-02 no source file under apps/, services/, connectors/ or mocks/ reads the assistant answer key (FR-025)", () => {
  it.each(SOURCE_FOLDERS)("%s names no answer-key file, folder or builder", (folder) => {
    const files = sourceFilesIn(folder);
    expect(files.length, `${folder} holds no source file to scan`).toBeGreaterThan(0);
    expect(filesNamingTheKey(files, (file) => readFileSync(file, "utf8"))).toEqual([]);
  });

  it("scans the web app, which F-019's check does not", () => {
    expect(sourceFilesIn("apps/web").some((file) => file.endsWith(".tsx"))).toBe(true);
  });

  it("would name a file that reads the key, so the scan can fail", () => {
    const planted = new Map([
      ["apps/web/src/planted-a.ts", "import { readFileSync } from 'node:fs'; readFileSync('data/synthetic/answer-key/assistant-answer-key.json');"],
      ["mocks/assistant/planted-b.ts", "import { buildAssistantAnswerKey } from '../../data/synthetic/assistant-answer-key';"],
      ["services/bff/src/planted-c.ts", "export const harmless = 1;"],
    ]);
    expect(filesNamingTheKey([...planted.keys()], (file) => planted.get(file) as string)).toEqual(["apps/web/src/planted-a.ts", "mocks/assistant/planted-b.ts"]);
  });
});
