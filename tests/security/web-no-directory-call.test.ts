// T017 (TS-F009-CON-05; FR-012, NFR-INT-06, NFR-ARC-11): the browser never reads the directory. The pick-up runs in the
// backend as the service; the built web app holds no Graph host and no `/groups/` or member-account call.
import { beforeAll, describe, expect, it } from "vitest";
import { buildWebApp, readBuiltFiles } from "../helpers/web-build";

let app: string;
beforeAll(async () => {
  app = readBuiltFiles(await buildWebApp()).filter((file) => file.path.endsWith(".js")).map((file) => file.text).join("\n");
}, 120_000);

describe("TS-F009-CON-05 the built web app makes no directory call (FR-012, NFR-INT-06)", () => {
  it("TS-F009-CON-05 FR-012 was built, so the scan has something to read", () => {
    expect(app.length).toBeGreaterThan(1000);
  });

  it("TS-F009-CON-05 FR-012 holds no Graph host", () => {
    expect(/graph\.microsoft\.com/i.test(app)).toBe(false);
    expect(/\/graph\/v1\.0\//.test(app)).toBe(false);
  });

  it("TS-F009-CON-05 FR-012 holds no group, member or directory-change path", () => {
    for (const marker of ["/groups/", "/members", "$select=id,accountEnabled", "directory-changes", "listGroupMemberAccounts", "getUserAccount"]) {
      expect(app.includes(marker), marker).toBe(false);
    }
  });
});
