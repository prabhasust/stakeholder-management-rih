// F-032 T127 (b) (CR-F032-03, FS-COM-02; the records mock's rule RS-23 and CON-08's `readReminderConsulted`): the reminder check reads the hub users a
// commitment names as consulted, the same way it reads the informed ones, and nothing else about them. The expected ids are the pack's layout (the
// commitments' `consultedIds`), never the connector's own output. The catalogue lists "the consulted and informed relationships" for step 1.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createSimulatedReminderReads } from "../../scripts/simulated-reminder-reads";
import { sendRequest } from "../helpers/identity-mock-harness";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { commitmentLayout } from "../support/commitment-doors";
import { sweepProfilePath } from "../support/register-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const reads = () => createSimulatedReminderReads(system.recordsMock);
const withConsulted = () => commitmentLayout().commitments.filter((commitment) => commitment.consultedIds.length > 0);

/** One call to the records mock as the reminder check, by hand, so the persona's own refusals are seen. */
function callAsReminderCheck(path: string, method = "GET", body?: unknown) {
  return sendRequest(Buffer.from(system.recordsMock.certificatePem), `${system.recordsMock.baseUrl}/api/data/v9.2${path}`, {
    method, headers: { authorization: `Bearer ${system.recordsMock.run.reminderCheckToken}`, "content-type": "application/json" },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}

describe("T127 (b) readReminderConsulted returns the consulted hub users of a commitment, and only those", () => {
  it("fs_com_02 for every commitment the pack gives consulted users, the ids read are the layout's", async () => {
    expect(withConsulted().length, "the pack has commitments with consulted users").toBeGreaterThan(0);
    for (const commitment of withConsulted()) {
      const read = await reads().port.readReminderConsulted(reads().context(), commitment.id);
      expect(read.status, commitment.caseId).toBe("success");
      if (read.status !== "success") continue;
      expect([...read.value].sort(), commitment.caseId).toEqual([...commitment.consultedIds].sort());
    }
  });

  it("fs_com_02 a commitment with no consulted user gives an empty list", async () => {
    const none = commitmentLayout().commitments.find((commitment) => commitment.consultedIds.length === 0)!;
    const read = await reads().port.readReminderConsulted(reads().context(), none.id);
    expect(read.status === "success" ? read.value : read).toEqual([]);
  });

  it("fs_com_02 the persona is refused any other column of a consulted person, any write, and any other relationship", async () => {
    const commitment = withConsulted()[0];
    const base = `/srih_commitments(${commitment.id})/srih_commitment_consulted`;
    expect((await callAsReminderCheck(`${base}?$select=fullname`)).status, "a name").toBe(403);
    expect((await callAsReminderCheck(`${base}?$select=emailaddress1`)).status, "an email").toBe(403);
    expect((await callAsReminderCheck(`/srih_commitments(${commitment.id})/srih_commitment_other?$select=srih_hubuser`)).status, "another relationship").toBe(403);
    expect((await callAsReminderCheck(`/srih_commitments(${commitment.id})`, "PATCH", { srih_title: "Changed" })).status, "a write").toBe(403);
  });
});
