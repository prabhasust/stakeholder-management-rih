// T013 (SC-008, FR-003): the timeline building block stays neutral. A later feature adds its own kind by
// registering it; the block's files never name a kind of a later feature. This is a static check: no file under
// the block's two folders names `commitment` (F-021's kind, used by the block's tests as the second kind).
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const BLOCK_FOLDERS = ["apps/web/src/shared/timeline", "services/bff/src/timeline"];

function filesUnder(folder: string): string[] {
  return readdirSync(folder).flatMap((name) => {
    const path = join(folder, name);
    return statSync(path).isDirectory() ? filesUnder(path) : [path];
  });
}

describe("the timeline building block names no later feature's kind (SC-008)", () => {
  it.each(BLOCK_FOLDERS)("sc_008 %s exists and holds files", (folder) => {
    expect(filesUnder(folder).length).toBeGreaterThan(0);
  });

  it.each(BLOCK_FOLDERS)("sc_008 no file under %s names commitment, in code or in a comment", (folder) => {
    const naming = filesUnder(folder).filter((file) => /commitment/i.test(readFileSync(file, "utf8")));
    expect(naming).toEqual([]);
  });
});
