// T006 surface part (TS-03 surface part; FR-005, FR-030; CR-F033-02 F): every surface F-033 adds is in the ring-fencing
// surface list, built by F-033, and each read door has a probe door id, so the ring-fence probe asks it too.
import { describe, expect, it } from "vitest";
import { RECORD_DOORS } from "../../mocks/ring-fence-probe/door-registry";
import { MIGRATION_SURFACES } from "./ring-fencing-surfaces";

/** The nine surfaces of plan.md "Ring-fencing" and migration-screens-ui.md. */
const SURFACES = [
  "migration-review", "migration-rows", "migration-conflict-report", "migration-reconciliation", "knowledge-sessions",
  "session-proposals", "excel-export", "workbook-refresh", "onenote-import",
];

describe("TS-03 F-033's surfaces are in the ring-fencing list", () => {
  it("fr_005 the nine surfaces are listed, once each, built by F-033", () => {
    const ids = MIGRATION_SURFACES.map((surface) => surface.id);
    expect([...ids].sort()).toEqual([...SURFACES].sort());
    expect(MIGRATION_SURFACES.every((surface) => surface.builtBy === "F-033")).toBe(true);
  });

  it("fr_005 each surface states its role rule and the test that runs it", () => {
    for (const surface of MIGRATION_SURFACES) {
      expect(surface.roleRule.length, surface.id).toBeGreaterThan(20);
      expect(surface.checkedBy, surface.id).toMatch(/^tests\//);
    }
  });

  // T096 added the probe door ids with each door's call (mocks/ring-fence-probe/door-registry.ts); tests/security/migration-probe.test.ts runs them.
  it("fr_005 each read door has a probe door id (T096)", () => {
    expect(RECORD_DOORS).toEqual(expect.arrayContaining([
      "migration-batches", "migration-rows", "migration-conflicts", "migration-reconciliation", "knowledge-sessions", "session-proposals", "onenote-notebooks",
    ]));
  });
});
