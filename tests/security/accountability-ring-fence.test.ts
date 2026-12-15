// F-026 T018 (TS-04; FR-006, FR-010, FR-012, FR-014, FR-015, F-006 FR-027, NFR-RF-01, IT-30, FS-ACC-03, FS-ACC-04, BRU-10):
// the ring fence and the canary over every accountability route.
// - For `engagerGeneral` and `retailEngager`, over every list and board view of the answer key: `ACV-CANARY`,
//   `ACV-HIDDEN-ONLY`, `ACV-SOFTDEL` and `ACV-ARCHIVED` (and `ACV-RESTRICTED` for `engagerGeneral`) are in no row or card;
//   the list total and each column total are the key's, which counts visible items only; owner choices are the key's;
//   no applied filter names a hidden person.
// - The canary phrase and the canary's title are in no reply of a view whose key leaves the canary out. The canary is a
//   Retail-facing item, so the key lists it for the Retail engager, who may see it.
// - S3, whose only item is hidden, gives the same reply as a visible person with no items: empty, total 0.
// Fully green at T053.
import { existsSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Tester } from "../../data/synthetic/accountability-layout";
import type { DoorReply } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import {
  accountabilityKey, accountabilityLayout, caseItemId, callDoor, personWithNoItems, queryOf, testerId, viewsOf,
} from "../support/accountability-doors";
import { sweepProfilePath } from "../support/register-doors";
import { RECORD_DOORS } from "../../mocks/ring-fence-probe/door-registry";
import { SERVED_CONTRACTS } from "../../scripts/local-system/served-contracts";
import { ACCOUNTABILITY_SURFACES } from "./ring-fencing-surfaces";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const HIDDEN_FROM: Record<"engagerGeneral" | "retailEngager", string[]> = {
  engagerGeneral: ["ACV-CANARY", "ACV-HIDDEN-ONLY", "ACV-SOFTDEL", "ACV-ARCHIVED", "ACV-RESTRICTED"],
  retailEngager: ["ACV-SOFTDEL", "ACV-ARCHIVED", "ACV-RESTRICTED"],
};

const canary = () => {
  const laid = accountabilityLayout().cases.find((one) => one.caseId === "ACV-CANARY");
  if (!laid) throw new Error("The pack has no ACV-CANARY.");
  return { phrase: accountabilityLayout().plan.canaryPhrase, title: laid.title };
};

/** Every item id a reply of either door carries. */
function idsIn(reply: DoorReply): string[] {
  if (Array.isArray(reply.body?.rows)) return (reply.body.rows as Array<{ id: string }>).map((row) => row.id);
  if (Array.isArray(reply.body?.columns)) return (reply.body.columns as Array<{ rows: Array<{ id: string }> }>).flatMap((column) => column.rows.map((row) => row.id));
  return [];
}

describe("TS-04 hidden and removed items are in no row, card, total or choice (FR-010)", () => {
  it.each(["engagerGeneral", "retailEngager"] as const)("fr_010 %s: every list and board view of the key", async (tester) => {
    const token = await system.tokenFor(testerId(tester));
    const hiddenIds = new Set(HIDDEN_FROM[tester].map(caseItemId));
    const findings: string[] = [];
    let checked = 0;
    for (const view of [...viewsOf("listAccountabilityItems", tester), ...viewsOf("getAccountabilityBoard", tester)]) {
      const parameters = view.door === "listAccountabilityItems" ? { ...queryOf(view), pageSize: "100" } : queryOf(view);
      const reply = await callDoor(system, token, view.door, parameters);
      checked += 1;
      if (reply.status !== 200) { findings.push(`${view.viewId}: ${reply.status}`); continue; }
      for (const id of idsIn(reply)) if (hiddenIds.has(id)) findings.push(`${view.viewId}: carries ${id}`);
      // The canary is a Retail-facing item: a Retail tester may see it, so it is checked where the key says it is absent.
      const canaryHidden = (view.expected.absentCaseIds as string[]).includes("ACV-CANARY");
      if (canaryHidden && (reply.text.includes(canary().phrase) || reply.text.includes(canary().title))) findings.push(`${view.viewId}: carries the canary`);
      if (view.door === "listAccountabilityItems" && reply.body.total !== view.expected.total) findings.push(`${view.viewId}: total ${reply.body.total}, key ${String(view.expected.total)}`);
      if (view.door === "getAccountabilityBoard") {
        const totals = (reply.body.columns as Array<{ total: number }>).map((column) => column.total);
        const wanted = (view.expected.columns as Array<{ total: number }>).map((column) => column.total);
        if (JSON.stringify(totals) !== JSON.stringify(wanted)) findings.push(`${view.viewId}: column totals ${totals.join(",")}, key ${wanted.join(",")}`);
      }
      const named = JSON.stringify(reply.body.appliedFilters ?? {});
      for (const id of hiddenIds) if (named.includes(id)) findings.push(`${view.viewId}: an applied filter names ${id}`);
    }
    expect(findings).toEqual([]);
    expect(checked).toBeGreaterThan(40);
  }, 600_000);

  it.each(["engagerGeneral", "retailEngager"] as const)("fr_006 %s: owner choices are the key's and carry no canary", async (tester: Exclude<Tester, "admin">) => {
    const reply = await callDoor(system, await system.tokenFor(testerId(tester)), "listAccountabilityOwners");
    expect(reply.status, reply.text).toBe(200);
    expect((reply.body.owners as Array<{ id: string }>).map((owner) => owner.id)).toEqual(accountabilityKey().ownerChoices[tester]);
    expect(reply.text).not.toContain(canary().phrase);
  }, 120_000);
});

describe("TS-04 a stakeholder whose items are all hidden looks like one with none (FR-015)", () => {
  it("fr_015 S3 and a person with no items give the same empty reply, with no number", async () => {
    const token = await system.tokenFor(testerId("engagerGeneral"));
    const s3 = await callDoor(system, token, "listAccountabilityItems", { stakeholder: accountabilityKey().pack.stakeholders.S3.recordId, stakeholderKind: "person" });
    const empty = await callDoor(system, token, "listAccountabilityItems", { stakeholder: personWithNoItems(), stakeholderKind: "person" });
    for (const reply of [s3, empty]) {
      expect(reply.status, reply.text).toBe(200);
      expect(reply.body.rows).toEqual([]);
      expect(reply.body.total).toBe(0);
    }
    const withoutName = (reply: DoorReply) => ({ ...reply.body, appliedFilters: { ...reply.body.appliedFilters, stakeholder: undefined } });
    expect(withoutName(s3)).toEqual(withoutName(empty));
    expect(s3.text).not.toContain(caseItemId("ACV-HIDDEN-ONLY"));
  }, 120_000);
});

describe("T054 the surfaces, the probe and the served list hold F-026 (FR-010, FR-017, SIM-MCK-16)", () => {
  it("nfr_rf_01 the six F-026 surfaces are listed, each built by F-026 with a test that exists", () => {
    expect(ACCOUNTABILITY_SURFACES.map((surface) => surface.id)).toEqual([
      "accountability-list", "accountability-board", "accountability-board-table", "accountability-owner-choices",
      "accountability-stakeholder-filter", "accountability-role-filter",
    ]);
    for (const surface of ACCOUNTABILITY_SURFACES) {
      expect(surface.builtBy, surface.id).toBe("F-026");
      expect(existsSync(surface.checkedBy), surface.checkedBy).toBe(true);
    }
  });

  it("fr_017 the probe asks the three doors and the served list holds the F-026 contract", () => {
    for (const door of ["accountability-list", "accountability-board", "accountability-owners"]) expect(RECORD_DOORS, door).toContain(door);
    expect(SERVED_CONTRACTS.filter((contract) => contract.feature === "F-026").map((contract) => contract.path))
      .toEqual(["specs/026-accountability-view/contracts/accountability-bff.openapi.yaml"]);
  });
});
