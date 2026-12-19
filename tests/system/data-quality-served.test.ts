// F-031 T110 (TS-37; FR-010, FR-021): what the started system serves for this feature. Each of the 9 operations answers through `startSystem()`:
// never 501 not_built, never 503 with no fault set. The not-built list is empty. The three pages (/data-quality, /digest, /profile) are served by the
// web app. The `weekly-digest-notices` trigger and the job control parts of the task are BLOCKED by DEC-F031-01 option A and are not built or tested here;
// a test below proves the trigger is NOT served, so the decision cannot be undone by accident.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { SERVED_CONTRACTS } from "../../scripts/local-system/served-contracts";
import { sendRequest } from "../helpers/identity-mock-harness";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { callDeclared, DATA_QUALITY_CONTRACT, DATA_QUALITY_DOORS_NOT_BUILT, declaredOperations, tokenForRole } from "../support/data-quality-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

describe("TS-37 the data quality doors are served when the system is started (FR-010)", () => {
  it("fr_010 no door is on the not-built list any more, and the contract is served by the backend", () => {
    expect(DATA_QUALITY_DOORS_NOT_BUILT).toEqual([]);
    expect(SERVED_CONTRACTS).toEqual(expect.arrayContaining([expect.objectContaining({ path: DATA_QUALITY_CONTRACT, servedBy: "backend", feature: "F-031" })]));
  });

  it("fr_010 each of the 9 operations answers a data steward with a status the contract declares, never 501 or 503", async () => {
    const token = await tokenForRole(system, "data_steward");
    const operations = declaredOperations();
    expect(operations).toHaveLength(9);
    const findings: string[] = [];
    for (const operation of operations) {
      const reply = await callDeclared(system, token, operation);
      if ([501, 503].includes(reply.status) || !operation.declared.includes(String(reply.status))) findings.push(`${operation.name} → ${reply.status}`);
    }
    expect(findings).toEqual([]);
  }, 120_000);

  it.each(["/data-quality", "/digest", "/profile"])("fr_021 the web app serves %s", async (path) => {
    const reply = await sendRequest(system.certificate, `${system.addresses["web-app"]}${path}`, { method: "GET", headers: {} });
    expect(reply.status).toBe(200);
    expect(reply.text).toContain('<div id="root">');
  });

  it("fr_021 the weekly-digest-notices trigger is not served (DEC-F031-01 option A)", () => {
    const served = JSON.stringify(SERVED_CONTRACTS);
    expect(served).not.toContain("weekly-digest-notices");
  });
});
