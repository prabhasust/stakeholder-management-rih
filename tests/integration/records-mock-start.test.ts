// One command starts every mock, the records mock holds its seed (T-STR-01; SC-008).
// FR-033, NFR-004, SIM-MCK-14. Outbound network is not used: every call is to 127.0.0.1.
import { describe, expect, it } from "vitest";
import { startLocalMocks } from "../../scripts/start-local";
import { configuredPackVersion } from "../support/records-fixtures";

describe("T-STR-01 start:local readies the records mock within 5 minutes", () => {
  it("starts all mocks, including the records mock, from a cold process", async () => {
    const startedAt = Date.now();
    const suite = await startLocalMocks();
    try {
      expect(suite.ready).toBe(true);
      expect(Date.now() - startedAt).toBeLessThan(5 * 60 * 1000);
      expect(suite.mocks).toContain("record-store");
      expect(suite.recordStore?.seedItemCount).toBeGreaterThanOrEqual(56);
    } finally {
      await suite.close();
    }
  });

  it("starts the records mock from the seed of the current pack version", async () => {
    const suite = await startLocalMocks();
    try {
      expect(suite.recordStore?.packVersion).toBe(configuredPackVersion());
    } finally {
      await suite.close();
    }
  });
});
