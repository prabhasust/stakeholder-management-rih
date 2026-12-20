// T030 (FR-009, FR-010, FS-ACC-10, NFR-RF-01; CR-F015-04 A to C): F-015's surfaces are in the ring-fencing surface list, its
// read doors are in the access probe's `RECORD_DOORS`, and the probe's lens door ids are each asked with a lens (door-registry.ts).
// A row may name a test a later task writes ("(T0nn, not yet built)"); the task that writes it changes the row, and T047 checks none is left.
import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { RECORD_DOORS } from "../../mocks/ring-fence-probe/door-registry";
import { REGISTER_SURFACES, RING_FENCING_SURFACES, ROLE_LENS_SURFACES } from "./ring-fencing-surfaces";

const EXPECTED_IDS = [
  "lens-linked-records", "lens-timeline", "lens-removed-list", "lens-record-lists", "lens-choices", "lens-answer-key-sweep",
  "role-suggestions", "confirm-refusal",
];
const PROBE_DOORS = ["lens-choices", "lens-linked-person", "lens-linked-organisation", "lens-timeline", "lens-removed", "lens-record-list", "lens-record-search"];

describe("FR-010 F-015's surfaces are in the ring-fencing surface list", () => {
  it("fs_acc_10 one row for each surface of ring-fencing-residency.md, each built by F-015 with a role rule", () => {
    expect(ROLE_LENS_SURFACES.map((surface) => surface.id)).toEqual(EXPECTED_IDS);
    for (const surface of ROLE_LENS_SURFACES) {
      expect(surface.builtBy, surface.id).toBe("F-015");
      expect(surface.roleRule.length, `${surface.id} role rule`).toBeGreaterThan(20);
    }
  });

  it("fs_acc_10 each checkedBy file exists, or says which task has yet to build it", () => {
    for (const surface of ROLE_LENS_SURFACES) {
      const [path, note] = surface.checkedBy.split(" (");
      expect(existsSync(path) || /^T\d{3}, not yet built\)$/.test(note ?? ""), `${surface.id}: ${surface.checkedBy}`).toBe(true);
    }
  });

  it("fs_acc_10 the ids are unique across every surface list", () => {
    const every = [...RING_FENCING_SURFACES, ...REGISTER_SURFACES, ...ROLE_LENS_SURFACES].map((surface) => surface.id);
    expect(new Set(every).size).toBe(every.length);
  });

  it("nfr_rf_01 the probe asks every lens door, once each", () => {
    for (const door of PROBE_DOORS) expect(RECORD_DOORS.filter((listed) => listed === door), door).toHaveLength(1);
  });
});
