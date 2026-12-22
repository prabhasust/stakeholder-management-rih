// T028 (T-FENCE-05; CR-F030-08, FR-014, FR-015, FR-017, NFR-RF-01, NFR-RF-04, NFR-INT-06): F-030's surfaces are in the ring-fencing surface
// list, its three doors are in the access probe's record doors, and the web app makes no direct call to a service.
// A row may name a test a later task writes ("(T0nn, not yet built)"); the task that writes it changes the row.
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { RECORD_DOORS } from "../../mocks/ring-fence-probe/door-registry";
import { BRIEFING_SURFACES, RING_FENCING_SURFACES, REGISTER_SURFACES, ROLE_LENS_SURFACES } from "./ring-fencing-surfaces";

const EXPECTED_IDS = ["briefing-page", "briefing-export", "briefing-meetings"];
const PROBE_DOORS = ["briefing-generate", "briefing-export", "briefing-issues"];

describe("T-FENCE-05 F-030's surfaces are in the ring-fencing surface list", () => {
  it("one row for each surface, each built by F-030 with a role rule", () => {
    expect(BRIEFING_SURFACES.map((surface) => surface.id)).toEqual(EXPECTED_IDS);
    for (const surface of BRIEFING_SURFACES) {
      expect(surface.builtBy, surface.id).toBe("F-030");
      expect(surface.roleRule.length, `${surface.id} role rule`).toBeGreaterThan(20);
    }
  });

  it("each checkedBy file exists, or says which task has yet to build it", () => {
    for (const surface of BRIEFING_SURFACES) {
      const [path, note] = surface.checkedBy.split(" (");
      expect(existsSync(path) || /^T\d{3}, not yet built\)$/.test(note ?? ""), `${surface.id}: ${surface.checkedBy}`).toBe(true);
    }
  });

  it("the ids are unique across every surface list", () => {
    const every = [...RING_FENCING_SURFACES, ...REGISTER_SURFACES, ...ROLE_LENS_SURFACES, ...BRIEFING_SURFACES].map((surface) => surface.id);
    expect(new Set(every).size).toBe(every.length);
  });

  it("the probe asks each of the three doors once", () => {
    for (const door of PROBE_DOORS) expect(RECORD_DOORS.filter((listed) => listed === door), door).toHaveLength(1);
  });
});

/** Every `.ts` and `.tsx` file under a folder. */
function filesUnder(folder: string): string[] {
  if (!existsSync(folder)) return [];
  return readdirSync(folder).flatMap((name) => {
    const path = join(folder, name);
    return statSync(path).isDirectory() ? filesUnder(path) : /\.tsx?$/.test(name) ? [path] : [];
  });
}

describe("NFR-INT-06 the web app makes no direct call to a service", () => {
  it("the briefing feature's files use no fetch, XMLHttpRequest or service address of their own", () => {
    for (const path of filesUnder("apps/web/src/features/briefings")) {
      const text = readFileSync(path, "utf8");
      expect(text, path).not.toMatch(/\bfetch\(|XMLHttpRequest|https?:\/\//);
    }
  });
});
