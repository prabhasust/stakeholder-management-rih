// F-045 PR feedback 6, ruling 1: every access log write asks for the opinion fields, and the answer never changes while the
// process runs. The call must read the table schema files once, not once per request (a board pack export was over 5 s).
import { beforeEach, describe, expect, it, vi } from "vitest";

const reads = vi.hoisted(() => ({ count: 0 }));

vi.mock("node:fs", async (importOriginal) => {
  const real = await importOriginal<typeof import("node:fs")>();
  const readFileSync = ((...args: Parameters<typeof real.readFileSync>) => {
    reads.count += 1;
    return real.readFileSync(...args);
  }) as typeof real.readFileSync;
  return { ...real, readFileSync, default: { ...real, readFileSync } };
});

import { opinionFieldsOfCanonicalModel } from "../../packages/access-model/settings";

describe("opinionFieldsOfCanonicalModel", () => {
  beforeEach(() => { reads.count = 0; });

  it("reads no schema file on the second call", () => {
    opinionFieldsOfCanonicalModel();
    const readsByFirstCall = reads.count;
    expect(readsByFirstCall).toBeGreaterThan(0);

    opinionFieldsOfCanonicalModel();

    expect(reads.count).toBe(readsByFirstCall);
  });

  it("gives each caller its own list, so one caller cannot change the answer of the next", () => {
    const first = opinionFieldsOfCanonicalModel();
    const length = first.length;
    first.push("table.invented");

    expect(opinionFieldsOfCanonicalModel()).toHaveLength(length);
  });
});
