// T054: the mock goes down at each step of each move kind in turn (T-MOV-05; NFR-INT-03). After every step, every
// route (list, details, download, direct link) is tried for both folders: the file is never reachable in both, it is
// reachable in neither only in the held state, and the caller gets unavailable or timeout unless the file is in the
// new folder. Fake timers carry each failing move to the end of its 840,000 ms budget.
import { afterEach, describe, expect, it } from "vitest";
import { detailsOf, type MoveOutcome, type SensitivityLevel } from "../../connectors/document-store/port";
import type { ConnectorResult } from "../../connectors/shared/result";
import { hubStatusOfMove } from "../../services/bff/src/documents/documents-gateway";
import { filesOf, letBreakerClose, moveRequestFor, reachablePlaces, storeForMove, type StoredForMove } from "../helpers/document-move-checks";
import { startConnectorHarness, type ConnectorHarness, type HarnessOptions } from "../helpers/document-store-harness";
import { settle, useFakeTime, useRealTime } from "../helpers/fake-time";

type Folder = { scope: string; sensitivity: SensitivityLevel };
const NETWORK_GENERAL: Folder = { scope: "network", sensitivity: "general" };
const NETWORK_RESTRICTED: Folder = { scope: "network", sensitivity: "restricted" };
const NETWORK_SENSITIVE: Folder = { scope: "network", sensitivity: "sensitive" };
const RETAIL_SENSITIVE: Folder = { scope: "retail-facing", sensitivity: "sensitive" };
const key = (folder: Folder): string => `${folder.scope}/${folder.sensitivity}`;

describe("T054 a move that fails at each step", () => {
  let harness: ConnectorHarness;
  afterEach(async () => {
    useRealTime();
    await harness?.close();
  });

  /** Stores a file, sets the failure, moves it under fake time, and returns the answer. */
  async function moveWithFailure(options: HarnessOptions, from: Folder, to: Folder, fail: () => void): Promise<{ stored: StoredForMove; result: ConnectorResult<MoveOutcome> }> {
    harness = await startConnectorHarness(options);
    const stored = await storeForMove(harness, "SEED-USER-004", from.scope, from.sensitivity);
    fail();
    useFakeTime();
    const { value: result } = await settle(() => harness.connector.moveDocument(harness.as("SEED-USER-004"), moveRequestFor(stored, to.scope, to.sensitivity)), harness.busy);
    await letBreakerClose(harness);
    useRealTime();
    // Back up, so the probe's own reads are not refused by the fault.
    harness.running.manager.setFault(harness.run.runId, "none");
    harness.running.mock.changeRunSettings(harness.run.runId, { failStep: undefined, moveDelayMinutes: 0 });
    harness.labels.failApplyWith = undefined;
    return { stored, result };
  }

  /** The three rules of T-MOV-05 for one result. */
  async function expectNeverInTwoPlaces(stored: StoredForMove, from: Folder, to: Folder, result: ConnectorResult<MoveOutcome>): Promise<string[]> {
    const places = await reachablePlaces(harness, stored.hubDocumentId, [from, to]);
    expect(places.length).toBeLessThanOrEqual(1);
    const held = detailsOf(result)?.incompleteMove?.holdState === "held_unreachable";
    if (places.length === 0) {
      expect(held).toBe(true);
      expect(filesOf(harness, stored.hubDocumentId).map((file) => file.place)).toEqual([`staged:${key(to)}`]);
      expect(hubStatusOfMove(result)).toBe("moving");
    } else {
      expect(held).toBe(false);
      expect(hubStatusOfMove(result)).toBeUndefined();
    }
    if (places[0] !== key(to)) expect(result.status === "failure" && ["unavailable", "timeout"].includes(result.error.category)).toBe(true);
    return places;
  }

  describe("within one library", () => {
    it("the mock is down from the start: the file stays in the old folder", async () => {
      const { stored, result } = await moveWithFailure({}, NETWORK_GENERAL, NETWORK_RESTRICTED, () => harness.running.manager.setFault(harness.run.runId, "down"));
      expect(await expectNeverInTwoPlaces(stored, NETWORK_GENERAL, NETWORK_RESTRICTED, result)).toEqual(["network/general"]);
    });

    it("the move itself never finishes: the file stays in the old folder", async () => {
      const { stored, result } = await moveWithFailure({ runSettings: { moveDelayMinutes: 30 } }, NETWORK_GENERAL, NETWORK_RESTRICTED, () => undefined);
      expect(await expectNeverInTwoPlaces(stored, NETWORK_GENERAL, NETWORK_RESTRICTED, result)).toEqual(["network/general"]);
    });

    it("the label call fails after the move: the file is in the new folder only", async () => {
      const { stored, result } = await moveWithFailure({}, NETWORK_GENERAL, NETWORK_RESTRICTED, () => { harness.labels.failApplyWith = "unavailable"; });
      expect(result.status === "success" && result.value.outcome).toBe("moved_label_not_applied");
      expect(await expectNeverInTwoPlaces(stored, NETWORK_GENERAL, NETWORK_RESTRICTED, result)).toEqual(["network/restricted"]);
    });
  });

  describe("across scopes", () => {
    it("copy fails: the file stays in the old folder", async () => {
      const { stored, result } = await moveWithFailure({ runSettings: { failStep: { step: "copy" } } }, NETWORK_SENSITIVE, RETAIL_SENSITIVE, () => undefined);
      expect(detailsOf(result)?.incompleteMove).toMatchObject({ failedStep: "copy", holdState: "old_item_reachable" });
      expect(await expectNeverInTwoPlaces(stored, NETWORK_SENSITIVE, RETAIL_SENSITIVE, result)).toEqual(["network/sensitive"]);
    });

    it("the label of the copy fails: the file stays in the old folder, the staged copy is reached by no route", async () => {
      const { stored, result } = await moveWithFailure({}, NETWORK_SENSITIVE, RETAIL_SENSITIVE, () => { harness.labels.failApplyWith = "unavailable"; });
      expect(detailsOf(result)?.incompleteMove).toMatchObject({ failedStep: "apply_label", holdState: "old_item_reachable" });
      expect(await expectNeverInTwoPlaces(stored, NETWORK_SENSITIVE, RETAIL_SENSITIVE, result)).toEqual(["network/sensitive"]);
    });

    it("the removal fails: the file stays in the old folder", async () => {
      const { stored, result } = await moveWithFailure({ runSettings: { failStep: { step: "remove_old_item" } } }, NETWORK_SENSITIVE, RETAIL_SENSITIVE, () => undefined);
      expect(detailsOf(result)?.incompleteMove).toMatchObject({ failedStep: "remove_old_item", holdState: "old_item_reachable" });
      expect(await expectNeverInTwoPlaces(stored, NETWORK_SENSITIVE, RETAIL_SENSITIVE, result)).toEqual(["network/sensitive"]);
    });

    it("promote fails: the file is held, reachable in neither folder, and the hub shows it as moving", async () => {
      const { stored, result } = await moveWithFailure({ runSettings: { failStep: { step: "promote" } } }, NETWORK_SENSITIVE, RETAIL_SENSITIVE, () => undefined);
      expect(detailsOf(result)?.incompleteMove).toMatchObject({ failedStep: "promote", holdState: "held_unreachable" });
      expect(await expectNeverInTwoPlaces(stored, NETWORK_SENSITIVE, RETAIL_SENSITIVE, result)).toEqual([]);
    });
  });
});
