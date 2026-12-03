// T-STR-01 (F-007 part): one command starts the documents mock with every other mock, offline, within 5 minutes, with
// its seeded folders and files present (FR-023, Story 4 s1, SIM-MCK-14, SC-008). Every call is to 127.0.0.1.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { startLocalMocks } from "../../scripts/start-local";

const seed = JSON.parse(readFileSync("data/synthetic/seeds/sys-004.json", "utf8")) as { packVersion: string; records: Array<{ itemId: string }> };
const seededFiles = seed.records.filter((record) => !record.itemId.startsWith("FAULT-")).length;

describe("T-STR-01 start:local readies the documents mock within 5 minutes", () => {
  it("starts every mock, the documents mock among them, from a cold process", async () => {
    const startedAt = Date.now();
    const suite = await startLocalMocks();
    try {
      expect(suite.ready).toBe(true);
      expect(Date.now() - startedAt).toBeLessThan(5 * 60 * 1000);
      expect(suite.mocks).toContain("record-store");
      expect(suite.mocks).toContain("document-store");
      expect(suite.documentStore?.url).toMatch(/^https:\/\/127\.0\.0\.1:\d+$/);
    } finally {
      await suite.close();
    }
  });

  it("holds the seed's files in their folders, from the seed of the current pack version", async () => {
    const suite = await startLocalMocks();
    try {
      expect(suite.documentStore?.packVersion).toBe(seed.packVersion);
      expect(suite.documentStore?.fileCount).toBe(seededFiles);
      // One drive per scope, three sensitivity folders in each, each with its staging sub-folder.
      expect(suite.documentStore?.folderCount).toBe(2 * 3 * 2);
    } finally {
      await suite.close();
    }
  });
});
