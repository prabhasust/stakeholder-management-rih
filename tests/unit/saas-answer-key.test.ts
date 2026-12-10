// F-041 T014, T-KEY-01 (FR-023; SYN-KEY-04, SYN-KEY-06): every item of the SaaS seed has an answer-key entry that
// names SYS-017 and gives each test's expected result (data-model §9).
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { saasSeed, seedEvents, seedFaults, seedPlants, seedRecords } from "../helpers/saas-seed-file";

interface Entry {
  itemId: string;
  seededInto?: string[];
  /** Not `connectorTests`: commitments already carry that list for the records seed. */
  saasTests?: Record<string, unknown>;
}

const entries = new Map(
  (JSON.parse(readFileSync("data/synthetic/answer-key/answer-key.json", "utf8")) as Entry[]).map((entry) => [entry.itemId, entry]),
);
const testsOf = (itemId: string): Record<string, unknown> | undefined => entries.get(itemId)?.saasTests;

describe("T-KEY-01 the SaaS answer key", () => {
  it("has an entry naming SYS-017 for every seed item", () => {
    for (const item of saasSeed().records) expect(entries.get(item.itemId)?.seededInto, item.itemId).toEqual(["SYS-017"]);
  });

  it("says what each record does: refused today, filtered under the test list, read back once", () => {
    for (const record of seedRecords()) {
      expect(testsOf(record.itemId), record.itemId).toEqual({
        "T-SEND-01": "refused no_class_approved",
        "T-DCF-01": { arrives: ["title", "date"], dropped: ["linkedStakeholderRef"] },
        "T-READ-01": "returned_once",
      });
    }
  });

  it("says no filter plant ever arrives", () => {
    for (const plant of seedPlants()) expect(testsOf(plant.itemId), plant.itemId).toEqual({ "T-DCF-02": "never_arrives" });
  });

  it("says what each event does, and which change of an out-of-order pair wins", () => {
    for (const event of seedEvents()) {
      const newerId = String(event.mockSeedForm.outOfOrderPairOf ?? event.itemId);
      const isOlder = event.itemId !== newerId;
      const isPaired = isOlder || seedEvents().some((other) => other.mockSeedForm.outOfOrderPairOf === event.itemId);

      expect(testsOf(event.itemId), event.itemId).toEqual({
        "T-WH-01": "processed",
        "T-WH-02": "401, no outcome",
        "T-WH-03": "401, no outcome",
        "T-WH-05": "one outcome",
        ...(isPaired ? { "T-WH-06": { winner: newerId, result: isOlder ? "superseded" : "processed" } } : {}),
      });
    }
  });

  it("says what the two fault fixtures give", () => {
    expect(seedFaults().map((fault) => testsOf(fault.itemId))).toEqual([{ "T-FLT-05": "returned_once" }, { "T-FLT-04": "bad_data" }]);
  });
});
