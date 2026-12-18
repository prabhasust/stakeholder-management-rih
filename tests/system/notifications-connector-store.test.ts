// F-032 T019 (FR-008, FR-042, FR-043; RS-45 to RS-47, RS-49): CON-08's notification job operations against the records mock.
// ORDER NOTE (implementation-notes.md): the connector methods and this file were written in the same sitting, after the
// mock's rules had their own failing-first tests (tests/security/notifications-store-rules.test.ts), so this file was
// not seen failing before the methods existed. T049 to T052 add the job-level tests of the connector.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import {
  createNotificationJobCallContext, createReminderCheckCallContext, type NotificationJobCallContext,
} from "../../connectors/record-store/port";
import { RecordStoreConnector } from "../../connectors/record-store/record-store-connector";
import { DEFAULT_CONNECTOR_SETTINGS } from "../../connectors/record-store/settings";
import { createRequestContext } from "../../connectors/shared/request-context";
import { notificationRowId, reminderEventKey } from "../../packages/notification-rules/event-keys";
import { sendRequest } from "../helpers/identity-mock-harness";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { sweepProfilePath } from "../support/register-doors";
import { seedTable, userMayOpen, type SeedRow } from "../support/seed-rows";

vi.setConfig({ testTimeout: 60_000 });

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(() => { system.records.reset(); });

const connector = () => new RecordStoreConnector({ ...DEFAULT_CONNECTOR_SETTINGS, baseUrl: system.recordsMock.baseUrl, caCertificatePem: system.recordsMock.certificatePem });
const jobContext = (): NotificationJobCallContext =>
  createNotificationJobCallContext("notification-job-test", system.recordsMock.run.notificationJobToken, createRequestContext());

/** A general Network commitment, and the hub user who owns it (the one recipient it names). */
function aCommitment(): { record: SeedRow; owner: string } {
  const users = Object.keys(system.recordsMock.run.tokens).filter((id) => /^[0-9a-f-]{36}$/.test(id));
  const record = seedTable("srih_commitments").find((candidate) =>
    candidate.record.scope === "network" && candidate.record.sensitivity === "general" && users.includes(String(candidate.row._srih_responsibleperson_value)));
  if (!record || !userMayOpen(String(record.row._srih_responsibleperson_value), record)) throw new Error("The seed holds no general Network commitment with a seeded owner.");
  return { record, owner: String(record.row._srih_responsibleperson_value) };
}

describe("T019 CON-08 notification job operations", () => {
  it("fr_008 the job raises a reminder once; a second create of the same id is a conflict", async () => {
    const { record, owner } = aCommitment();
    const row = { id: notificationRowId(reminderEventKey(record.id, "2026-12-18"), owner), eventKey: reminderEventKey(record.id, "2026-12-18"), record: record.id, recipient: owner, raisedOn: new Date().toISOString() };
    const first = await connector().createReminderNotification(jobContext(), row);
    expect(first.status, JSON.stringify(first)).toBe("success");
    const second = await connector().createReminderNotification(jobContext(), row);
    expect(second).toMatchObject({ status: "failure", error: { category: "conflict" } });
    expect(system.records.readRows("srih_notifications")).toHaveLength(1);
  });

  it("fr_042 the job reads its rows with their versions, claims one, and a claim with the old version is a conflict", async () => {
    const { record, owner } = aCommitment();
    const eventKey = reminderEventKey(record.id, "2026-12-18");
    const id = notificationRowId(eventKey, owner);
    await connector().createReminderNotification(jobContext(), { id, eventKey, record: record.id, recipient: owner, raisedOn: new Date().toISOString() });
    const work = await connector().readNotificationWork(jobContext());
    expect(work.status, JSON.stringify(work)).toBe("success");
    if (work.status !== "success") return;
    expect(work.value).toHaveLength(1);
    const [row] = work.value;
    expect(row).toMatchObject({ id, kind: "commitment-reminder", recipient: owner, teamsAllowed: "yes", teamsState: "pending" });
    expect(Object.keys(row).sort()).toEqual(["eventKey", "id", "kind", "raisedOn", "recipient", "record", "recordTable", "scope", "sensitivity", "teamsAllowed", "teamsState", "version"]);
    const claimed = await connector().claimNotification(jobContext(), id, row.version, { teamsState: "sending" });
    expect(claimed.status, JSON.stringify(claimed)).toBe("success");
    const stale = await connector().claimNotification(jobContext(), id, row.version, { teamsState: "sending" });
    expect(stale).toMatchObject({ status: "failure", error: { category: "conflict" } });
    expect(system.records.readRows("srih_notifications")[0].srih_teamsstate).toBe("sending");
  });

  it("fr_043 the job reads the Teams choices of the recipients it works on", async () => {
    const { record, owner } = aCommitment();
    const eventKey = reminderEventKey(record.id, "2026-12-18");
    await connector().createReminderNotification(jobContext(), { id: notificationRowId(eventKey, owner), eventKey, record: record.id, recipient: owner, raisedOn: new Date().toISOString() });
    const reply = await sendRequest(Buffer.from(system.recordsMock.certificatePem), `${system.recordsMock.baseUrl}/api/data/v9.2/srih_notificationchoices(${randomUUID()})`, {
      method: "PATCH", headers: { authorization: `Bearer ${system.recordsMock.run.tokens[owner]}`, "content-type": "application/json", "if-none-match": "*" },
      body: JSON.stringify({ srih_user: owner, srih_kind: "commitment-reminder", srih_teams: false, srih_changedon: new Date().toISOString(), srih_scope: 100000002, srih_sensitivity: 100000000 }),
    });
    expect(reply.status, reply.text).toBe(204);
    const choices = await connector().readTeamsChoices(jobContext());
    expect(choices).toMatchObject({ status: "success", value: [{ user: owner, kind: "commitment-reminder", teams: false }] });
  });

  it("nfr_rf_03 any other context is refused before a request is built: a reminder check's, and a cast", async () => {
    const reminder = createReminderCheckCallContext("reminder", system.recordsMock.run.reminderCheckToken, createRequestContext());
    expect(await connector().readNotificationWork(reminder as never)).toMatchObject({ status: "failure", error: { category: "not_allowed" } });
    const cast = { identity: { kind: "service", reference: "x" }, notificationJobToken: system.recordsMock.run.notificationJobToken, requestContext: createRequestContext() };
    expect(await connector().claimNotification(cast as never, randomUUID(), "W/\"1\"", { teamsState: "sending" })).toMatchObject({ status: "failure", error: { category: "not_allowed" } });
    const requests = system.records.requestLog().filter((entry) => entry.outcome.startsWith("listRecords") || entry.outcome.startsWith("writeRecord"));
    expect(requests).toEqual([]);
  });
});
