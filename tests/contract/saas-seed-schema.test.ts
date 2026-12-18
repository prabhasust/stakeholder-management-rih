// F-041 T006, T-SEED-01 (FR-021, FR-022, FR-024; SYN-SEED-01, SYN-SEED-02, SYN-CHK-16, SIM-DAT-04, SIM-DAT-09): the
// committed SaaS seed matches the SaaS profile of F-003's mock-seed schema, and carries the simulated marker.
// Out of scope here: SYN-SEED-06 (the assistant mock only) and SYN-EXT-05 (applies when a product is named).
import { readFileSync } from "node:fs";
import Ajv2020 from "ajv/dist/2020";
import { describe, expect, it } from "vitest";
import { packVersion, saasSeed, isFault } from "../helpers/saas-seed-file";

const profile = JSON.parse(readFileSync("specs/041-saas-product-connector/contracts/sys-017-seed.schema.json", "utf8")) as Record<string, unknown>;

describe("T-SEED-01 the SaaS seed profile", () => {
  it("accepts sys-017.json", () => {
    const validate = new Ajv2020({ strict: false, allErrors: true }).compile(profile);

    expect(validate(saasSeed()), JSON.stringify(validate.errors?.slice(0, 5))).toBe(true);
  });

  it("names the pack version in pack.json and carries the marker", () => {
    expect(saasSeed()).toMatchObject({ marker: "SIMULATED DATA", packVersion: packVersion(), targetSysId: "SYS-017" });
  });

  it("gives every item a scope, a sensitivity, a responsible person and permitted viewers", () => {
    for (const item of saasSeed().records) {
      expect(item.scope, item.itemId).toBeTruthy();
      expect(item.sensitivity, item.itemId).toBeTruthy();
      expect(item.responsiblePersonId, item.itemId).toBeTruthy();
      expect(item.permittedViewers.length, item.itemId).toBeGreaterThan(0);
    }
  });

  it("marks both forms of every record, event and plant", () => {
    for (const item of saasSeed().records.filter((record) => !isFault(record))) {
      expect(item.mockSeedForm.simulatedMarking, item.itemId).toBe("SIMULATED DATA");
      expect(item.realInterfaceForm.simulatedMarking, item.itemId).toBe("SIMULATED DATA");
    }
  });
});
