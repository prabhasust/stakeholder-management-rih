// F-031 T111 (TS-45, the fault clause): fault runs for the two reads no other task's fault run reaches, the summary (`getDataQualitySummary`) and the
// steward candidates (`listStewardCandidates`). Under each store fault the read gives a refusal in plain problem form and never a partial reply.
// The label of each run is the operation id, so the coverage check in data-quality-faults.test.ts can find it.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { callBackend } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { expectReadFaults } from "../support/data-quality-faults";
import { keyCase, keyUser } from "../support/data-quality-key";
import { candidatesOf, NO_STEWARD_BY_TYPE } from "../support/data-quality-steward";
import { sweepProfilePath } from "../support/register-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

describe("TS-45 the fault clause for the summary and the steward candidates", () => {
  it("nfr_001 getDataQualitySummary gives a refusal under each fault and never a partial summary", async () => {
    const call = async (on: StartedSystem) => callBackend(on, await on.tokenFor(keyUser("networkSteward")), "GET", "/api/v1/data-quality?view=mine");
    await expectReadFaults(call, system, "getDataQualitySummary", (reply) => expect(reply.status, reply.text).toBe(200));
  }, 300_000);

  it("nfr_001 listStewardCandidates gives a refusal under each fault and never a partial list", async () => {
    const record = keyCase(NO_STEWARD_BY_TYPE.organisation);
    const call = async (on: StartedSystem) => candidatesOf(on, await on.tokenFor(keyUser("leadA")), "organisation", record.recordId);
    await expectReadFaults(call, system, "listStewardCandidates", (reply) => expect(reply.status, reply.text).toBe(200));
  }, 300_000);
});
