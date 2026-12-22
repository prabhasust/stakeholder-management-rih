// T004 (FR-011, FS-ACC-10, NFR-RF-01; CR-F016-02 part F; ring-fencing-residency.md "Surfaces added"). Written first:
// it fails until T008 adds F-016's surfaces to `tests/security/ring-fencing-surfaces.ts` and its six read door ids to
// the access probe's `RECORD_DOORS`. One row per surface F-016 adds, each with an id, `builtBy: "F-016"`, a role rule,
// and a `checkedBy` naming an F-016 security test.
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { RECORD_DOORS } from "../../mocks/ring-fence-probe/door-registry";
import * as surfaces from "./ring-fencing-surfaces";

// ASSUMPTION (T004): F-016's rows are a list of their own, `INTERACTION_SURFACES`, as F-014's are
// `REGISTER_SURFACES`, so F-006's pack (which names its own surfaces exactly) is left as F-006 built it.
const INTERACTION_SURFACES = (surfaces as unknown as { INTERACTION_SURFACES?: readonly surfaces.RingFencingSurface[] }).INTERACTION_SURFACES ?? [];

/** The surfaces `ring-fencing-residency.md` lists, by the id this suite expects (one row each). */
const EXPECTED_SURFACE_IDS = [
  "interaction-timeline", "interaction-filter-choices", "interaction-page", "interaction-people-search",
  "interaction-view-source", "interaction-source-documents", "interaction-restore-list",
  // CR-F016-07 (T043).
  "interaction-type-list",
];

/** The six read doors F-016 adds to the probe, by operation id (tasks.md T008). */
const SIX_READ_DOORS = ["getTimeline", "getTimelineFilterChoices", "getInteraction", "listRemovedInteractions", "listSourceDocuments", "getInteractionSource"];

describe("FR-011 F-016's surfaces are in the ring-fencing surface list", () => {
  it("fs_acc_10 INTERACTION_SURFACES exists and holds one row per surface listed in ring-fencing-residency.md", () => {
    expect(INTERACTION_SURFACES.map((surface) => surface.id)).toEqual(EXPECTED_SURFACE_IDS);
  });

  it("fs_acc_10 every row says builtBy F-016, names a role rule, and is checked by an F-016 security test", () => {
    expect(INTERACTION_SURFACES).toHaveLength(EXPECTED_SURFACE_IDS.length);
    for (const surface of INTERACTION_SURFACES) {
      expect(surface.builtBy, surface.id).toBe("F-016");
      expect(surface.roleRule.length, `${surface.id} role rule`).toBeGreaterThan(20);
      expect(surface.checkedBy, `${surface.id} checkedBy`).toMatch(/^tests\/(security|system)\/interaction-[a-z-]+\.test\.ts/);
    }
  });

  it("fs_acc_10 each checkedBy file exists, or says in brackets which task has yet to build it (as F-014's rows did)", () => {
    // The tests that check these surfaces are written by later tasks (T016, T024, T028, T034), so a row added by T008
    // may name a file "(T0nn, not yet built)". T040's last run shows none left.
    expect(INTERACTION_SURFACES).toHaveLength(EXPECTED_SURFACE_IDS.length);
    for (const surface of INTERACTION_SURFACES) {
      const [path, note] = surface.checkedBy.split(" (");
      expect(existsSync(path) || /^T\d{3}, not yet built\)$/.test(note ?? ""), `${surface.id}: ${surface.checkedBy}`).toBe(true);
    }
  });

  it("fs_acc_10 every surface is built, so no row still says a test is to come (T059)", () => {
    expect(INTERACTION_SURFACES.filter((surface) => surface.checkedBy.includes("not yet built")).map((surface) => surface.id)).toEqual([]);
    for (const surface of INTERACTION_SURFACES) expect(existsSync(surface.checkedBy), surface.checkedBy).toBe(true);
  });

  it("fs_acc_10 the ids are unique across every surface list, so no surface is counted twice", () => {
    const every = [...surfaces.RING_FENCING_SURFACES, ...surfaces.REGISTER_SURFACES, ...INTERACTION_SURFACES].map((surface) => surface.id);
    expect(new Set(every).size).toBe(every.length);
  });
});

describe("FR-011 the access probe knows F-016's six read doors", () => {
  it("nfr_rf_01 RECORD_DOORS accepts getTimeline, getTimelineFilterChoices, getInteraction, listRemovedInteractions, listSourceDocuments and getInteractionSource", () => {
    expect(RECORD_DOORS).toEqual(expect.arrayContaining(SIX_READ_DOORS));
  });

  it("nfr_rf_01 RECORD_DOORS accepts listInteractionTypes (CR-F016-07)", () => {
    expect(RECORD_DOORS).toContain("listInteractionTypes");
  });

  it("nfr_rf_01 the earlier doors are all still there", () => {
    expect(RECORD_DOORS).toEqual(expect.arrayContaining(["record-list", "record-one", "record-search", "register-list", "register-organisation-tree"]));
  });
});

// F-029 T025 (FR-008, NFR-RF-01, NFR-RF-04; T-FENCE-01; CR-F029-06): the assistant interface is a door into the hub, so it is on
// the pack's surface list, built by F-029, with a check that exists and runs.
describe("T-FENCE-01 the assistant interface is in the ring-fencing surface list (F-029)", () => {
  const surface = () => surfaces.RING_FENCING_SURFACES.find((candidate) => candidate.id === "assistant-interface");

  it("lists assistant-interface, built by F-029, with a role rule", () => {
    expect(surface()?.builtBy).toBe("F-029");
    expect(surface()?.roleRule.length).toBeGreaterThan(20);
  });

  it("names a check file that exists and that asks the interface's probe door", () => {
    expect(surface()?.checkedBy).toBe("tests/security/assistant-interface-fence.test.ts");
    expect(existsSync(surface()?.checkedBy as string)).toBe(true);
    expect(readFileSync(surface()?.checkedBy as string, "utf8")).toContain("probeAssistantDoor");
  });

  it("keeps the ids of every surface list unique with the new one", () => {
    const every = [...surfaces.RING_FENCING_SURFACES, ...surfaces.REGISTER_SURFACES, ...INTERACTION_SURFACES].map((candidate) => candidate.id);
    expect(new Set(every).size).toBe(every.length);
  });
});
