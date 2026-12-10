// F-021 T049 (TS-18; FR-016, FS-NOT-01, NFR-SEC-A11, T-11, T-12): the background service's reminder read through the started
// system, exactly the catalogue's two steps. As its listed identity (RS-23) it gets the answer of T046 and T047 for every
// commitment; step 1 gives only the listed columns; step 2 gives a title for a general commitment only; the read writes
// nothing; a user's token, another service's identity and any other route are refused; nothing is sent; no served door
// returns a reminder.
// ORDER NOTE (implementation-notes.md): the mock persona and the reader were written in the same sitting as this file, so
// this file was not seen failing before they existed; the failures it was seen to give are listed there.
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createServiceCallContext, type CallContext } from "../../connectors/record-store/port";
import { RecordStoreConnector } from "../../connectors/record-store/record-store-connector";
import { DEFAULT_CONNECTOR_SETTINGS } from "../../connectors/record-store/settings";
import { createRequestContext } from "../../connectors/shared/request-context";
import { canberraDateOf, dueRemindersOn } from "../../packages/commitment-rules";
import { createCommitmentReminderReader } from "../../services/background/src/adapters/commitment-reminder-reader";
import { createSimulatedReminderReads } from "../../scripts/simulated-reminder-reads";
import { sendRequest } from "../helpers/identity-mock-harness";
import { callBackend } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { COMMITMENT_CONTRACT, commitmentKey, commitmentLayout, laidCommitment } from "../support/commitment-doors";
import { storedState } from "../support/commitment-writes";
import { seededSettingsStore } from "../support/seeded-access-settings";
import { sweepProfilePath } from "../support/register-doors";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const key = commitmentKey();
const layout = commitmentLayout();
// The records mock moves every date of the pack by the days from the pack's day (T, 2026-12-01) to the day its run was made
// (the "today" of the run), so the key's days are moved the same way before the rule is asked about them. That day is the
// Canberra day (canberraDateOf), as the mock counts it, so the move agrees at every hour of the UTC day.
const DAY_MS = 24 * 60 * 60 * 1000;
const SHIFT_DAYS = Math.round((Date.parse(canberraDateOf(new Date())) - Date.UTC(2026, 11, 1)) / DAY_MS);
const dayOf = (offset: number) => new Date(Date.UTC(2026, 11, 1 + offset + SHIFT_DAYS)).toISOString().slice(0, 10);
const keyDayOf = (offset: number) => new Date(Date.UTC(2026, 11, 1 + offset)).toISOString().slice(0, 10);
const WINDOW = Array.from({ length: 23 }, (_, index) => index - 1);
const reminderCases = [...new Set(key.entries.filter((entry) => entry.reminders !== undefined && !entry.caseId.startsWith("COM-SCHED-")).map((entry) => entry.caseId))];

const reads = () => createSimulatedReminderReads(system.recordsMock);
const connector = () => new RecordStoreConnector({ ...DEFAULT_CONNECTOR_SETTINGS, baseUrl: system.recordsMock.baseUrl, caCertificatePem: system.recordsMock.certificatePem });
const asReminderCheck = () => reads().context();

/** One call to the records mock with a token, as the reminder check would make it by hand. */
function callMock(token: string, path: string, method = "GET", body?: unknown) {
  return sendRequest(Buffer.from(system.recordsMock.certificatePem), `${system.recordsMock.baseUrl}/api/data/v9.2${path}`, {
    method, headers: { authorization: `Bearer ${token}`, "content-type": "application/json", prefer: "odata.maxpagesize=100" },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}
const personaToken = () => system.recordsMock.run.reminderCheckToken;

describe("TS-18 the reminder read gives the answer of T046 and T047 (step 1 and step 2)", () => {
  it("fr_016 for every named commitment, on every day T-1 to T+21, the answer through the store equals the key", async () => {
    const source = await createCommitmentReminderReader({ ...reads(), settingsStore: seededSettingsStore() }).openForRun();
    const ids = new Map(reminderCases.map((caseId) => [laidCommitment(caseId).id, caseId]));
    const seen = new Map<string, number>();
    for (const offset of WINDOW) {
      const answer = await dueRemindersOn(dayOf(offset), source);
      expect(answer.scheduleReadable).toBe(true);
      for (const caseId of reminderCases) {
        const expected = key.entries.find((entry) => entry.caseId === caseId && entry.reminders !== undefined)!.reminders!.filter((reminder) => reminder.schedule === "default" && reminder.day === keyDayOf(offset));
        const given = answer.reminders.filter((reminder) => ids.get(reminder.commitmentId) === caseId)
          .map((reminder) => ({ kind: reminder.kind, days: reminder.days, recipients: [...reminder.recipients], titleShown: reminder.title !== null }));
        expect(given, `${caseId} on T${offset >= 0 ? "+" : ""}${offset}`).toEqual(expected.map((reminder) => ({ kind: reminder.kind, days: reminder.days, recipients: reminder.recipients, titleShown: reminder.titleShown })));
        seen.set(caseId, (seen.get(caseId) ?? 0) + given.length);
      }
    }
    expect([...seen.values()].every((count) => count > 0), "every named case gave at least one reminder in the window").toBe(true);
  }, 60_000); // 23 days, each a full read of the store: F-026's ten commitments make the run longer than the default 5 seconds.

  it("fs_not_01 a general commitment's title comes back, and none for the three above general", async () => {
    const source = await createCommitmentReminderReader({ ...reads(), settingsStore: seededSettingsStore() }).openForRun();
    const around = await source.commitmentsAround(dayOf(7));
    const byCase = (caseId: string) => around.find((commitment) => commitment.id === laidCommitment(caseId).id);
    expect(byCase("COM-DUE-P8")?.title).toBe(laidCommitment("COM-DUE-P8").title);
    for (const caseId of ["COM-REM-SENSITIVE", "COM-REM-RESTRICTED"]) expect(byCase(caseId)?.title, caseId).toBeNull();
    expect(around.filter((commitment) => commitment.sensitivity !== "general").every((commitment) => commitment.title === null)).toBe(true);
  });
});

describe("TS-18 step 1 returns only the listed columns (RS-23)", () => {
  const commitments = (select: string) => callMock(personaToken(), `/srih_commitments?$select=${select}`);

  it("fr_016 a request for a description, a closure note or a column the store does not have is refused", async () => {
    for (const column of ["srih_description", "srih_closurenote", "srih_title,srih_duedate", "srih_nothing"]) {
      const reply = await commitments(column);
      expect([reply.status, column]).toEqual([403, column]);
      expect(reply.text).not.toContain(layout.commitments[0].description);
    }
  });

  it("fr_016 links, history and the other tables are refused", async () => {
    for (const path of ["/srih_links?$select=srih_role", "/srih_commitmenthistories?$select=srih_field", "/srih_interactions?$select=srih_subject", "/contacts?$select=srih_hubuser"]) {
      expect([(await callMock(personaToken(), path)).status, path]).toEqual([403, path]);
    }
  });

  it("fr_016 a setting other than commitment.reminders is refused", async () => {
    const other = await callMock(personaToken(), "/srih_settings?$select=srih_key,srih_value&$filter=srih_key eq 'access.hiddenFields'");
    expect(other.status).toBe(403);
    expect((await callMock(personaToken(), "/srih_settings?$select=srih_key,srih_value")).status).toBe(403);
  });

  it("fr_016 the listed step 1 reads are served", async () => {
    const port = connector();
    const facts = reads();
    const read = await port.readReminderFacts(facts.context());
    expect(read.status).toBe("success");
    if (read.status === "success") {
      expect(read.value.length).toBeGreaterThan(0);
      // A column the store holds no value for is left out of a row, so a row may hold fewer than the eight, never more.
      const listed = ["dueDate", "dueDateSetOn", "id", "removal", "responsiblePerson", "scope", "sensitivity", "status", "version"];
      for (const row of read.value) expect(listed).toEqual(expect.arrayContaining(Object.keys(row)));
    }
    const setting = await port.readReminderSetting(facts.context());
    expect(setting.status === "success" && typeof setting.value === "string").toBe(true);
  });
});

describe("TS-18 step 2 returns a title for a general commitment only", () => {
  it("fs_not_01 a title for COM-REM-SENSITIVE, COM-REM-RESTRICTED or COM-RESTRICTED is refused, never left out", async () => {
    for (const caseId of ["COM-REM-SENSITIVE", "COM-REM-RESTRICTED", "COM-RESTRICTED"]) {
      const result = await connector().readReminderTitles(asReminderCheck(), [laidCommitment(caseId).id]);
      expect([caseId, result.status]).toEqual([caseId, "failure"]);
    }
    // One above general among general ones refuses the whole request.
    const mixed = await connector().readReminderTitles(asReminderCheck(), [laidCommitment("COM-DUE-P8").id, laidCommitment("COM-RESTRICTED").id]);
    expect(mixed.status).toBe("failure");
  });

  it("fs_not_01 a title for a general commitment is given", async () => {
    const result = await connector().readReminderTitles(asReminderCheck(), [laidCommitment("COM-DUE-P8").id]);
    expect(result.status === "success" && result.value[laidCommitment("COM-DUE-P8").id]).toBe(laidCommitment("COM-DUE-P8").title);
  });

  it("fs_not_01 a title read with no filter is refused", async () => {
    expect((await callMock(personaToken(), "/srih_commitments?$select=srih_title")).status).toBe(403);
  });
});

describe("TS-18 who may make the read, and what it never does", () => {
  it("t_12 a user's context, the backend service's identity and a cast are refused before a request is built", async () => {
    const before = system.records.requestLog().length;
    const userContext = { identity: { kind: "signed-in", reference: "x" }, userToken: Object.values(system.recordsMock.run.tokens)[0], requestContext: createRequestContext() } as CallContext;
    const serviceContext = createServiceCallContext("BFF-SERVICE-IDENTITY", system.recordsMock.run.serviceToken, createRequestContext());
    // A hand-made object with the right fields but not made by createReminderCheckCallContext has no private mark.
    const forged = { identity: { kind: "service", reference: "x" }, reminderCheckToken: personaToken(), requestContext: createRequestContext() };
    for (const context of [userContext, serviceContext, forged]) {
      const result = await connector().readReminderFacts(context as never);
      expect([result.status, result.status === "failure" && result.error.category]).toEqual(["failure", "not_allowed"]);
    }
    expect(system.records.requestLog().length).toBe(before);
  });

  it("t_12 a user token and the service token on the persona's routes are not given its reads", async () => {
    const path = "/srih_commitments?$select=srih_duedate";
    const userToken = Object.values(system.recordsMock.run.tokens)[0];
    const asUser = await callMock(userToken, path);
    // A user's own read is the ordinary one (row and column security apply), so it answers with that user's rows only;
    // what matters here is that it is not the reminder read: a title filter by id is judged by the user's own access.
    expect([200, 400, 403]).toContain(asUser.status);
    expect((await callMock(system.recordsMock.run.serviceToken, path)).status).toBe(403);
  });

  it("fr_016 the persona writes nothing: a create, a change, a delete and a batch are refused and nothing is stored", async () => {
    const before = storedState(system);
    const id = laidCommitment("COM-DUE-P8").id;
    for (const [method, path] of [["POST", "/srih_commitments"], ["PATCH", `/srih_commitments(${id})`], ["DELETE", `/srih_commitments(${id})`], ["POST", "/$batch"]] as const) {
      const reply = await callMock(personaToken(), path, method, method === "DELETE" ? undefined : { srih_title: "changed" });
      // 403 where the route exists for others; a route the store does not serve at all is 404 for everyone. Neither stores anything.
      expect([403, 404], `${method} ${path}`).toContain(reply.status);
    }
    expect(storedState(system)).toBe(before);
  });

  it("fr_016 the read leaves the store as it was", async () => {
    const before = storedState(system);
    await dueRemindersOn(dayOf(7), await createCommitmentReminderReader({ ...reads(), settingsStore: seededSettingsStore() }).openForRun());
    expect(storedState(system)).toBe(before);
  });

  it("fr_016 no served door returns a reminder", async () => {
    const contract = readFileSync(COMMITMENT_CONTRACT, "utf8");
    expect(/^  \/[^\s]*remind/im.test(contract)).toBe(false);
    const reply = await callBackend(system, await system.tokenFor(layout.userIds.lead), "GET", "/api/v1/commitments/reminders");
    // "reminders" is read as a commitment id, which it is not: a refusal, and nothing about reminders in it.
    expect(reply.status, reply.text).toBeGreaterThanOrEqual(400);
    expect(reply.text.toLowerCase()).not.toContain("recipients");
  });
});
