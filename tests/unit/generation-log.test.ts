// T109 (FR-033, SYN-GEN-06): every generation and regeneration is logged; the log holds the review record's path and hash, never a name.
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { canonicalJson } from "../../data/synthetic/canonical-json";
import { DIRECTORY_CONFIG, buildWithLog, identitySeedOf, temporaryFolder } from "../helpers/directory-build";

const REVIEWER = "Reviewer Name Not For The Log";

function workspace() {
  const folder = temporaryFolder();
  const reviewFolder = join(folder, "approvals");
  mkdirSync(reviewFolder);
  const logPath = join(folder, "generation-log.json");
  /** What the generator writes after a build: the log as the next build will read it. */
  const keep = (built: ReturnType<typeof buildWithLog>) => writeFileSync(logPath, `${canonicalJson(built.directory.log)}\n`);
  return { folder, reviewFolder, logPath, options: { logPath, reviewFolder }, keep };
}

const sha256 = (text: string | Buffer) => createHash("sha256").update(text).digest("hex");

describe("generation log", () => {
  it("adds an entry for the first generation, pending, with no record hash and no name", () => {
    const { options } = workspace();
    const built = buildWithLog(options);
    expect(built.directory.log.entries).toHaveLength(1);
    const [entry] = built.directory.log.entries;
    expect(entry.generationId).toBe("GEN-001");
    expect(entry.regenerationOf).toBeNull();
    expect(entry.checksFailed).toEqual([]);
    expect(entry.review).toEqual({ recordPath: join(options.reviewFolder, "directory-review-GEN-001.yaml"), recordSha256: null, outcome: "pending" });
    expect(identitySeedOf(built).generationId).toBe("GEN-001");
  });

  it("holds the fields the data model names", () => {
    const [entry] = buildWithLog(workspace().options).directory.log.entries;
    expect(Object.keys(entry).sort()).toEqual([
      "baselineHashes", "checksFailed", "configHash", "generatedOn", "generationId", "nameListHash", "packVersion",
      "recordCount", "regenerationOf", "review", "seedSha256",
    ]);
  });

  it("adds no entry when the same inputs are built again", () => {
    const space = workspace();
    space.keep(buildWithLog(space.options));
    const again = buildWithLog(space.options);
    expect(again.directory.log.entries.map((entry) => entry.generationId)).toEqual(["GEN-001"]);
  });

  it("adds an entry that names the one before when the inputs change", () => {
    const space = workspace();
    space.keep(buildWithLog(space.options));
    // A change that passes every check but makes a different seed: the new starter joins one day earlier.
    const changed = JSON.parse(readFileSync(DIRECTORY_CONFIG, "utf8")) as { storylineAccounts: Array<{ roleKey: string; joinedOffsetDays: number | null }> };
    changed.storylineAccounts.find((account) => account.roleKey === "new-starter")!.joinedOffsetDays = -31;
    const configPath = join(space.folder, "directory.json");
    writeFileSync(configPath, JSON.stringify(changed));
    const regenerated = buildWithLog({ ...space.options, configPath });
    const ids = regenerated.directory.log.entries.map((entry) => entry.generationId);
    expect(ids).toEqual(["GEN-001", "GEN-002"]);
    expect(regenerated.directory.log.entries[1].regenerationOf).toBe("GEN-001");
    expect(identitySeedOf(regenerated).generationId).toBe("GEN-002");
  });

  it("reads an approved review record for its path, hash and outcome only", () => {
    const space = workspace();
    const first = buildWithLog(space.options);
    space.keep(first);
    const seedSha256 = first.directory.log.entries[0].seedSha256;
    const record = `generationId: GEN-001\noutcome: approved\nseedSha256: ${seedSha256}\nreviewer: ${REVIEWER}\nreviewedOn: 2026-12-01\n`;
    const recordPath = join(space.reviewFolder, "directory-review-GEN-001.yaml");
    writeFileSync(recordPath, record);

    const reviewed = buildWithLog(space.options);
    const [entry] = reviewed.directory.log.entries;
    expect(entry.review).toEqual({ recordPath, recordSha256: sha256(record), outcome: "approved" });
    expect(JSON.stringify(reviewed.directory.log)).not.toContain(REVIEWER);
    // The seed does not change when the record arrives.
    expect(canonicalJson(identitySeedOf(reviewed))).toBe(canonicalJson(identitySeedOf(first)));
  });

  it("writes the hash of a rejected record and its outcome", () => {
    const space = workspace();
    space.keep(buildWithLog(space.options));
    const record = "generationId: GEN-001\noutcome: rejected\n";
    writeFileSync(join(space.reviewFolder, "directory-review-GEN-001.yaml"), record);
    expect(buildWithLog(space.options).directory.log.entries[0].review).toMatchObject({ recordSha256: sha256(record), outcome: "rejected" });
  });

  it("stops without adding an entry when a check fails, and leaves the log file alone", () => {
    const space = workspace();
    space.keep(buildWithLog(space.options));
    const before = readFileSync(space.logPath, "utf8");
    const broken = JSON.parse(readFileSync(DIRECTORY_CONFIG, "utf8")) as { govSimMailboxAccounts: number };
    broken.govSimMailboxAccounts = 24;
    const configPath = join(space.folder, "directory.json");
    writeFileSync(configPath, JSON.stringify(broken));
    expect(() => buildWithLog({ ...space.options, configPath })).toThrow(/DIR-CHK-01/);
    expect(readFileSync(space.logPath, "utf8")).toBe(before);
  });
});
