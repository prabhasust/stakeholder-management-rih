// T-KEY-01 (F-040 FR-028, SC-007, SYN-KEY-06): every SYS-020 seed item has an answer-key entry saying what each test
// must see. The expected rows are written out here from data-model section 7, not read from the generator.
import "../support/offline-setup";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { compileMessagingSchema } from "../helpers/con-22-contract-fields";

interface Entry {
  itemId: string;
  seededBackends: string[];
  entityRole: "queue" | "topic";
  expectedConnectorResults: Array<{ test: string; expected: string }>;
}

const readJson = <T>(path: string): T => JSON.parse(readFileSync(path, "utf8")) as T;
const seed = readJson<{ records: Array<{ itemId: string; mockSeedForm: { entityRole?: string } }> }>("data/synthetic/seeds/sys-020.json");
const answerKey = readJson<Entry[]>("data/synthetic/answer-key/answer-key.json");
const entries = new Map(answerKey.filter((entry) => /^(MSG-|FAULT-SYS-020-)/.test(entry.itemId)).map((entry) => [entry.itemId, entry]));

const results = (itemId: string): string[] => (entries.get(itemId)?.expectedConnectorResults ?? []).map((result) => `${result.test} ${result.expected}`);
const ON_THE_QUEUE = ["T-PUB-01 received_once", "T-REC-01 received_once", "T-REC-02 not_received_again_after_done"];
const ON_THE_TOPIC = ["T-PUB-02 received_once", "T-REC-01 received_once"];

describe("t_key_01 the messaging answer key", () => {
  it("has one entry for each of the 20 seed items, valid against the entry schema", () => {
    const validate = compileMessagingSchema("messaging-answer-key.schema.json");
    expect(seed.records).toHaveLength(20);
    expect([...entries.keys()].sort()).toEqual(seed.records.map((record) => record.itemId).sort());
    expect(answerKey.filter((entry) => entry.itemId.startsWith("MSG-") || entry.itemId.startsWith("FAULT-SYS-020-"))).toHaveLength(20);
    for (const entry of entries.values()) {
      expect(validate(entry), `${entry.itemId} ${JSON.stringify(validate.errors)}`).toBe(true);
      expect(entry.seededBackends).toEqual(["SYS-020"]);
    }
  });

  it("names each message's entity and the results its tests must see", () => {
    for (const record of seed.records.filter((candidate) => candidate.itemId.startsWith("MSG-"))) {
      const entityRole = record.mockSeedForm.entityRole as "queue" | "topic";
      expect(entries.get(record.itemId)?.entityRole, record.itemId).toBe(entityRole);
      const ordinary = entityRole === "queue" ? ON_THE_QUEUE : ON_THE_TOPIC;
      const expected = record.itemId === "MSG-0003" ? [...ordinary, "T-HELD-01 held_aside_too_many_deliveries"] : ordinary;
      expect(results(record.itemId), record.itemId).toEqual(expected);
    }
  });

  it("says what the duplicate and the malformed fixture must give", () => {
    expect(results("FAULT-SYS-020-DUPLICATE")).toEqual(["T-DUP-01 given_once_second_reported_duplicate", "T-SBX-01 received_once"]);
    expect(results("FAULT-SYS-020-MALFORMED")).toEqual([
      "T-MAL-01 rejected_bad_data_held_aside_malformed_connector_continues",
      "T-MAL-02 rejected_bad_data_given_back_not_moved",
    ]);
    for (const fixtureId of ["FAULT-SYS-020-DUPLICATE", "FAULT-SYS-020-MALFORMED"]) expect(entries.get(fixtureId)?.entityRole).toBe("queue");
  });

  it("has no entry for a record a message is about, and lists the two fixtures with the other fault fixtures", () => {
    expect(answerKey.some((entry) => entry.itemId.startsWith("EVT-"))).toBe(false);
    const fixtures = readJson<Array<{ fixtureId: string; mock: string; kind: string }>>("data/synthetic/answer-key/faults.json")
      .filter((fixture) => fixture.mock === "sys-020");
    expect(fixtures.map((fixture) => `${fixture.fixtureId} ${fixture.kind}`)).toEqual([
      "FAULT-SYS-020-DUPLICATE duplicate", "FAULT-SYS-020-MALFORMED malformed",
    ]);
  });
});
