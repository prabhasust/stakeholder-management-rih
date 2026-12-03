// T-SEED-02: the documents mock refuses to start from a seed made for another pack version (FR-027, Story 4 s4,
// SYN-SEED-04, SIM-MCK-14).
import { copyFileSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { createDocumentsMock } from "../../mocks/document-store/server";
import { MockRunManager } from "../../mocks/shared/run-manager";

function seedsFolderWith(packVersion: string): string {
  const folder = mkdtempSync(join(tmpdir(), "srih-documents-seed-"));
  const seed = JSON.parse(readFileSync("data/synthetic/seeds/sys-004.json", "utf8")) as Record<string, unknown>;
  writeFileSync(join(folder, "sys-004.json"), JSON.stringify({ ...seed, packVersion }));
  return folder;
}

describe("T-SEED-02 a seed of another pack version is refused", () => {
  it("refuses a run whose seed records another pack version, naming the versions", () => {
    const mock = createDocumentsMock({ manager: new MockRunManager(), seedsFolder: seedsFolderWith("0.0.1") });
    expect(() => mock.createRun("SEED-USER-001")).toThrow(/pack version/);
  });

  it("starts a run from a seed of the current pack version", () => {
    const folder = mkdtempSync(join(tmpdir(), "srih-documents-seed-"));
    copyFileSync("data/synthetic/seeds/sys-004.json", join(folder, "sys-004.json"));
    const mock = createDocumentsMock({ manager: new MockRunManager(), seedsFolder: folder });
    expect(mock.createRun("SEED-USER-001").runId).toMatch(/^[0-9a-f]{32}$/);
  });
});
