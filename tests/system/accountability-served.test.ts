// F-026 T016 (TS-02; FR-017, FR-011, NFR-INT-09, SIM-MCK-15): the accountability view is served when the system is started.
// - Through `startSystem()` the three doors answer 200 for `engagerGeneral`: never 501 `not_built`, nor 503 with no fault set.
// - The doors built are exactly the contract's three operations, and every path is under `/api/v1/accountability`.
// - `/accountability` is served by the started web app.
// - The served-contract check lists the F-026 contract.
// Red until T048 (the board door); the list door from T032 and the owners door from T042.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { SERVED_CONTRACTS } from "../../scripts/local-system/served-contracts";
import { BUILT_ACCOUNTABILITY_DOORS } from "../../services/bff/src/api/accountability-door-registry";
import { sendRequest } from "../helpers/identity-mock-harness";
import { loadContractFile, operationsOf } from "../helpers/openapi-refs";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { ACCOUNTABILITY_BASE, ACCOUNTABILITY_DOORS, callDoor, testerId } from "../support/accountability-doors";
import { sweepProfilePath } from "../support/register-doors";

const CONTRACT = "specs/026-accountability-view/contracts/accountability-bff.openapi.yaml";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const declared = () => operationsOf(loadContractFile(CONTRACT));

describe("TS-02 the accountability doors are served (FR-017)", () => {
  it("fr_017 the doors built are exactly the contract's three operations", () => {
    const names = declared().map(({ operation }) => String(operation.operationId)).sort();
    expect(names).toEqual([...ACCOUNTABILITY_DOORS].sort());
    expect(Object.keys(BUILT_ACCOUNTABILITY_DOORS).sort()).toEqual(names);
  });

  it("fr_017 every path of the contract is under /api/v1/accountability", () => {
    for (const { path } of declared()) expect(path.startsWith(ACCOUNTABILITY_BASE), path).toBe(true);
  });

  it("fr_017 each door answers engagerGeneral with 200, never 501 or 503", async () => {
    const token = await system.tokenFor(testerId("engagerGeneral"));
    let asked = 0;
    for (const door of ACCOUNTABILITY_DOORS) {
      const reply = await callDoor(system, token, door);
      expect(reply.status, `${door}: ${reply.text}`).toBe(200);
      asked += 1;
    }
    expect(asked).toBe(3);
  });

  it("fr_011 nfr_int_09 /accountability is served by the started web app", async () => {
    const reply = await sendRequest(system.certificate, `${system.addresses["web-app"]}/accountability`, { method: "GET", headers: {} });
    expect(reply.status).toBe(200);
    expect(reply.text).toContain('<div id="root">');
  });

  it("sim_mck_15 the served-contract check lists the F-026 contract, served by the backend", () => {
    expect(SERVED_CONTRACTS).toEqual(expect.arrayContaining([expect.objectContaining({ path: CONTRACT, servedBy: "backend", feature: "F-026" })]));
  });
});
