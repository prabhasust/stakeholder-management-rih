// T111 (FR-028, SYN-SEED-04): the identity mock refuses a seed built from another pack version and does not report ready.
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { IdentitySeedError } from "../../mocks/identity/identity-seed";
import { startIdentityMockForTest } from "../helpers/identity-mock-harness";
import { buildMiniIdentitySeed } from "../helpers/mini-identity-seed";
import { temporaryFolder } from "../helpers/directory-build";

function seedWithVersion(packVersion: string): string {
  const path = join(temporaryFolder(), "sys-001.json");
  writeFileSync(path, JSON.stringify({ ...buildMiniIdentitySeed(), packVersion }));
  return path;
}

describe("identity seed pack version", () => {
  it("refuses a seed of another pack version, in plain words, and never starts", async () => {
    const packVersion = (JSON.parse(readFileSync("data/synthetic/config/pack.json", "utf8")) as { packVersion: string }).packVersion;
    const other = packVersion === "9.9.9" ? "9.9.8" : "9.9.9";
    await expect(startIdentityMockForTest({ seedPath: seedWithVersion(other) })).rejects.toThrow(IdentitySeedError);
    await expect(startIdentityMockForTest({ seedPath: seedWithVersion(other) })).rejects.toThrow(/pack version/);
  });

  it("starts with a seed of the pack's version", async () => {
    const mock = await startIdentityMockForTest();
    expect((await mock.request(`/runs/default/status`, { headers: { authorization: `Bearer ${mock.controlCredential}` } })).status).toBe(200);
    await mock.close();
  });
});
