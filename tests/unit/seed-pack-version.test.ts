// Pack-version check at seed load for FR-033, SYN-SEED-04 and US4-3 (TS-PACK-02).
import { describe, expect, it } from "vitest";
import { loadMockSeed } from "../../mocks/shared/seed-loader";

describe("F-008 seed pack version", () => {
  const seed = loadMockSeed("fixed-synthetic-seed");

  it("US4-3 SYN-SEED-04: refuses a seed built from another pack version", () => {
    expect(() => loadMockSeed("fixed-synthetic-seed", { expectedPackVersion: "no-such-pack-version" }))
      .toThrow(/pack version/i);
  });

  it("US4-3 FR-033: loads a seed whose pack version matches", () => {
    const loaded = loadMockSeed("fixed-synthetic-seed", { expectedPackVersion: seed.packVersion ?? "" });

    expect(loaded.seedName).toBe("fixed-synthetic-seed");
  });

  it("FR-033: without the option it loads as before", () => {
    expect(loadMockSeed("fixed-synthetic-seed").records?.length).toBeGreaterThan(0);
  });
});
