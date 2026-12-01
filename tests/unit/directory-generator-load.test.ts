// T122 (FR-033): the generator's own test is the one caller that loads the identity seed with the review check off,
// because no person has reviewed a seed that was only just generated. It shows the seed passes every other check.
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { seedFileText } from "../../data/synthetic/directory/generate-directory";
import { loadMockSeed } from "../../mocks/shared/seed-loader";
import { builtDirectoryPack, identitySeedOf, temporaryFolder } from "../helpers/directory-build";

describe("loading the seed the generator just made", () => {
  const seedsFolder = join(temporaryFolder(), "seeds");
  mkdirSync(seedsFolder);
  writeFileSync(join(seedsFolder, "sys-001.json"), seedFileText(identitySeedOf(builtDirectoryPack())));

  it("loads with the review check off", () => {
    const seed = loadMockSeed("sys-001", { seedsFolder, reviewCheck: "off" });
    expect(seed.generationId).toBe("GEN-001");
    expect(seed.records?.length).toBeGreaterThan(70);
  });

  it("is refused with the review check on, because nobody has reviewed it", () => {
    expect(() => loadMockSeed("sys-001", { seedsFolder })).toThrow(/generation log|review/);
  });
});
