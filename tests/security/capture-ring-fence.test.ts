// What a user may not open never reaches them through capture (TS-03; FR-028, NFR-RF-01, NFR-RF-04). Three checks:
// - the access probe asks every capture door, as every seeded user, for other users' planted items (CAP-C36, CAP-C31);
// - the access plant reaches its owner, so a sweep that finds nothing for everyone else means something;
// - every capture surface of ring-fencing-residency.md is in the ring-fencing list with a test that exists.
// The seeded-case checks pass from T020; the whole file passes at T078.
import { existsSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { CAPTURE_DOORS, probeCaptureDoors, RECORD_DOORS, type CaptureDoorTarget } from "../../mocks/ring-fence-probe/door-registry";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { callBackend } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { captureCase } from "../support/capture-answer-key";
import * as surfaces from "./ring-fencing-surfaces";

const PLANT_CASES = ["CAP-C36-access-plant", "CAP-C31-restricted-or-ring-fenced-items"];

/** The surfaces of ring-fencing-residency.md "Surfaces added", in its order. */
const EXPECTED_SURFACE_IDS = [
  "capture-inbox", "capture-review", "capture-source", "capture-count", "capture-header-control", "capture-home-card",
  "capture-timeline-save-place", "capture-already-recorded", "capture-attachment-status", "interaction-documents",
  "capture-rate", "capture-opt-in", "capture-tick-settings", "capture-matching-run", "capture-outlook-add-in-pane",
  "capture-teams-tab", "capture-scenario-user-actions", "capture-support-alerts", "capture-logs-and-diagnostics",
];

/** The title the capture proposal gave a stored item, if any. */
function titleOf(row: Record<string, unknown>): string | undefined {
  return (JSON.parse(String(row.srih_proposedsummaryandfields ?? "{}")) as { title?: string }).title;
}

describe("TS-03 other users' capture records reach nobody", () => {
  let system: StartedSystem;
  beforeAll(async () => { system = await startSystem({ write: () => undefined, calendarMatchingTestSwitch: true }); }, 120_000);
  afterAll(async () => { await system?.stop(); }, 60_000);

  /** The seeded owner of a case, with their stored items and the values that would show one of them came back. */
  function plantOf(caseId: string) {
    const owner = captureCase(caseId).users.find((user) => user.itemExpected)!.userId;
    const items = system.records.readRows("srih_captureitems").filter((row) => row._srih_user_value === owner);
    expect(items.length, `${caseId} seeds no capture item`).toBeGreaterThan(0);
    // A title that another user's own item also carries is no sign of a leak: pack 2.17.0 gave many users items with the same
    // generic subjects, so a user sees such a title on their own item. Ids and source references are always unique to one item.
    const titlesOfOthers = new Set(system.records.readRows("srih_captureitems")
      .filter((row) => row._srih_user_value !== owner).map((row) => titleOf(row)));
    const phrases = items.flatMap((row) => {
      const title = titleOf(row);
      const ownTitle = title !== undefined && !titlesOfOthers.has(title) ? title : undefined;
      return [String(row.srih_captureitemid), row.srih_sourcereference, ownTitle].filter(Boolean).map(String);
    });
    const interactionId = items.find((row) => row._srih_interaction_value)?._srih_interaction_value;
    const target: CaptureDoorTarget = {
      itemId: String(items[0].srih_captureitemid), interactionId: String(interactionId ?? items[0].srih_captureitemid), phrases,
    };
    return { owner, target };
  }

  it("fr_028 the access plant reaches its owner", async () => {
    const { owner, target } = plantOf(PLANT_CASES[0]);
    const reply = await callBackend(system, await system.tokenFor(owner), "GET", "/api/v1/capture/items");
    expect(reply.status, reply.text).toBe(200);
    expect(reply.text).toContain(target.itemId);
  });

  // The backend allows 120 requests a minute, so the probe waits between windows: this takes some minutes.
  it("nfr_rf_01 the probe reaches nothing of another user's through any capture door", async () => {
    const plants = PLANT_CASES.map(plantOf);
    const report = await probeCaptureDoors({
      send: (method, path, token) => callBackend(system, token, method, path),
      users: seededUsers().map((user) => user.hubUserId),
      tokenFor: (user) => system.tokenFor(user),
      targetsFor: (user) => plants.filter((plant) => plant.owner !== user).map((plant) => plant.target),
    });
    expect(report.attempts.filter((attempt) => attempt.result !== "refused")).toEqual([]);
    expect(report.result).toBe("pass");
  }, 900_000);
});

describe("TS-03 the capture surfaces are in the ring-fencing list and the probe", () => {
  it("nfr_rf_04 the probe knows the eight capture door ids and the interaction document list", () => {
    expect(CAPTURE_DOORS).toEqual([
      "capture-items", "capture-item", "capture-count", "capture-source", "calendar-matching", "attachment-status",
      "capture-rate", "capture-settings",
    ]);
    expect(RECORD_DOORS).toContain("interaction-documents");
  });

  it("nfr_rf_01 one row per surface, each built by F-018 with its role rule", () => {
    expect(surfaces.CAPTURE_SURFACES.map((surface) => surface.id)).toEqual(EXPECTED_SURFACE_IDS);
    for (const surface of surfaces.CAPTURE_SURFACES) {
      expect(surface.builtBy, surface.id).toBe("F-018");
      expect(surface.roleRule.length, `${surface.id} role rule`).toBeGreaterThan(20);
    }
  });

  it("nfr_rf_01 every row names a test that exists", () => {
    expect(surfaces.CAPTURE_SURFACES).toHaveLength(EXPECTED_SURFACE_IDS.length);
    expect(surfaces.CAPTURE_SURFACES.filter((surface) => !existsSync(surface.checkedBy))).toEqual([]);
  });

  it("nfr_rf_01 no surface id is used twice across the lists", () => {
    const every = [
      ...surfaces.RING_FENCING_SURFACES, ...surfaces.REGISTER_SURFACES, ...surfaces.DESIGN_SYSTEM_SURFACES,
      ...surfaces.RISK_SURFACES, ...surfaces.INTERACTION_SURFACES, ...surfaces.CAPTURE_SURFACES,
    ].map((surface) => surface.id);
    expect(new Set(every).size).toBe(every.length);
  });
});
