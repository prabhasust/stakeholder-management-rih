// Waiting attachments (TS-33; FR-024, FR-021; IT-122, IT-77): what happens when a kept file cannot be stored at once.
// The documents, mail and labels mocks are made to fail; retries are sent at times the test chooses.
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { playScenarioById } from "../../mocks/scenario-engine/run-controller";
import { registerHubBackend } from "../../mocks/scenario-engine/user-actions";
import { callBackend } from "../helpers/record-doors";
import { TODAY } from "../helpers/simulation-harness";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import {
  alertReasonsFor, alertsFor, belowHttp, confirmKeepingLetter, confirmLetterBelowHttp, documentRowsNamed, letterMessageId,
  letterName, retry, waitingRowsOf, type Row,
} from "../support/capture-attachments";
import { captureUserOn, firstOf } from "../support/capture-calls";

const DAY = 24 * 60;
// A mock that is down is tried again by the connector, with waits, before the call gives up.
vi.setConfig({ testTimeout: 120_000 });

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
// A confirm needs a person of our organisation, so the internal people are put back after each reset.
beforeEach(async () => {
  system.records.reset();
  await system.runInternalPeopleSync();
  system.setMockFault(system.documents.runId, "none");
  system.setMockFault(system.labels.runId, "none");
});

const uploads = () => system.documents.requestLog().filter((entry) => entry.operation === "uploadSmallFile").length;
const documentsDown = () => system.setMockFault(system.documents.runId, "down");
const documentsUp = () => system.setMockFault(system.documents.runId, "none");
const stateOf = (row: Row) => [row.attachmentState, row.attempts, row.countedFailures];
const minutesBetween = (from: unknown, to: unknown) => Math.round((Date.parse(String(to)) - Date.parse(String(from))) / 60_000);

const statusOf = async (token: string, interactionId: string) =>
  callBackend(system, token, "GET", `/api/v1/capture/interactions/${interactionId}/attachment-status`, {});

describe("TS-33 the documents store is down at confirm", () => {
  it("fr_024 the interaction is saved and the file waits, as a reference only", async () => {
    documentsDown();
    const confirmed = await confirmLetterBelowHttp(system);

    expect(confirmed.attachments).toEqual([{ name: letterName(), state: "waiting" }]);
    expect(stateOf(confirmed.waiting())).toEqual(["waiting", 1, 0]);
    expect(Object.keys(confirmed.waiting())).not.toContain("content");
    expect(documentRowsNamed(system, letterName())).toEqual([]);
  });

  it("fr_024 the next retry after recovery stores it once, and a later one does nothing", async () => {
    documentsDown();
    const confirmed = await confirmLetterBelowHttp(system);
    documentsUp();
    const uploadsBefore = uploads();

    await expect(confirmed.retryAt(11)).resolves.toEqual({ state: "ran", stored: 1, stillWaiting: 0, failed: 0 });
    await expect(confirmed.retryAt(30)).resolves.toEqual({ state: "ran", stored: 0, stillWaiting: 0, failed: 0 });
    expect(uploads()).toBe(uploadsBefore + 1);
    expect(documentRowsNamed(system, letterName())).toHaveLength(1);
    expect(stateOf(confirmed.waiting())).toEqual(["stored", 2, 0]);
  });

  it("fr_024 nothing is tried again before 10 minutes have passed", async () => {
    documentsDown();
    const confirmed = await confirmLetterBelowHttp(system);
    documentsUp();

    await expect(confirmed.retryAt(9)).resolves.toEqual({ state: "ran", stored: 0, stillWaiting: 0, failed: 0 });
    expect(stateOf(confirmed.waiting())).toEqual(["waiting", 1, 0]);
  });

  it("fr_024 the file goes where the interaction's team and level say when it is stored", async () => {
    documentsDown();
    const confirmed = await confirmLetterBelowHttp(system);
    documentsUp();
    await confirmed.retryAt(11);

    expect(documentRowsNamed(system, letterName())[0]).toMatchObject({ scope: confirmed.scope, sensitivity: "general" });
  });

  it("fr_024 a long outage never ends the retries: one alert at the 8th attempt, then hourly", async () => {
    documentsDown();
    const confirmed = await confirmLetterBelowHttp(system);
    for (let attempt = 2; attempt <= 7; attempt += 1) await confirmed.retryAt(attempt * 11);
    await expect(alertReasonsFor(system, confirmed.waiting().id)).resolves.toEqual([]);

    await confirmed.retryAt(8 * 11);
    expect(stateOf(confirmed.waiting())).toEqual(["waiting", 8, 0]);
    await expect(alertReasonsFor(system, confirmed.waiting().id)).resolves.toEqual(["still_waiting"]);
    expect(minutesBetween(new Date(Date.now() + 8 * 11 * 60_000), confirmed.waiting().nextAttemptAt)).toBeGreaterThanOrEqual(59);

    await confirmed.retryAt(DAY);
    system.setMockFault(system.documents.runId, "throttled");
    await confirmed.retryAt(2 * DAY);
    await confirmed.retryAt(3 * DAY);
    expect(stateOf(confirmed.waiting())).toEqual(["waiting", 11, 0]);
    await expect(alertReasonsFor(system, confirmed.waiting().id)).resolves.toEqual(["still_waiting"]);

    documentsUp();
    await expect(confirmed.retryAt(4 * DAY)).resolves.toMatchObject({ stored: 1 });
    expect(documentRowsNamed(system, letterName())).toHaveLength(1);
  });

  it("fr_024 a file the store refuses 8 times is given up, with one alert that carries no name", async () => {
    system.setMockFault(system.documents.runId, "bad_data");
    const confirmed = await confirmLetterBelowHttp(system);
    for (let attempt = 2; attempt <= 10; attempt += 1) await confirmed.retryAt(attempt * 11);

    expect(stateOf(confirmed.waiting())).toEqual(["retries_used_up", 8, 8]);
    const alerts = await alertsFor(system, confirmed.waiting().id);
    expect(alerts.map((alert) => alert.detail)).toEqual(["step=retries_used_up;flowId=capture-attachment"]);
    expect(JSON.stringify(alerts)).not.toContain(letterName());
  });
});

describe("TS-33 the label cannot be applied", () => {
  it("fr_023 the file is shown as label not applied, with no document row and one alert at the first result", async () => {
    system.setMockFault(system.labels.runId, "down");
    const confirmed = await confirmLetterBelowHttp(system);

    expect(confirmed.attachments).toEqual([{ name: letterName(), state: "label_not_applied" }]);
    expect(documentRowsNamed(system, letterName())).toEqual([]);
    await confirmed.retryAt(11);
    await expect(alertReasonsFor(system, confirmed.waiting().id)).resolves.toEqual(["label_not_applied"]);
    expect(stateOf(confirmed.waiting())).toEqual(["label_not_applied", 2, 0]);
  });

  it("fr_023 repeating the store applies the label to the same file", async () => {
    system.setMockFault(system.labels.runId, "down");
    const confirmed = await confirmLetterBelowHttp(system);
    system.setMockFault(system.labels.runId, "none");

    await expect(confirmed.retryAt(11)).resolves.toMatchObject({ stored: 1 });
    const [row] = documentRowsNamed(system, letterName());
    await expect(system.labels.labelsOf(String(row.driveId), String(row.driveItemId))).resolves.toHaveLength(1);
  });
});

describe("TS-33 what ends the retries", () => {
  it("fr_024 an email that has left the mailbox ends as email_gone", async () => {
    documentsDown();
    const confirmed = await confirmLetterBelowHttp(system);
    documentsUp();
    const putBack = system.removeMailMessage(confirmed.userId, letterMessageId());
    try {
      await expect(confirmed.retryAt(11)).resolves.toEqual({ state: "ran", stored: 0, stillWaiting: 0, failed: 1 });
      expect(confirmed.waiting().attachmentState).toBe("email_gone");
    } finally {
      putBack();
    }
  });

  it("fr_024 an interaction the user can no longer open ends as interaction_closed, with one alert", async () => {
    documentsDown();
    const confirmed = await confirmLetterBelowHttp(system);
    documentsUp();
    system.records.removeRow("srih_interactions", confirmed.interactionId);
    const uploadsBefore = uploads();

    for (const minutes of [11, 30, 60]) await confirmed.retryAt(minutes);
    expect(confirmed.waiting().attachmentState).toBe("interaction_closed");
    expect(uploads()).toBe(uploadsBefore);
    await expect(alertReasonsFor(system, confirmed.waiting().id)).resolves.toEqual(["interaction_closed"]);
  });

  it("fr_041 a reference its owner can no longer read is never tried", async () => {
    documentsDown();
    const confirmed = await confirmLetterBelowHttp(system);
    documentsUp();
    system.records.changeUserAccess(confirmed.userId, { scopes: [] });
    const uploadsBefore = uploads();

    await expect(confirmed.retryAt(11)).resolves.toEqual({ state: "ran", stored: 0, stillWaiting: 0, failed: 0 });
    expect(uploads()).toBe(uploadsBefore);
    expect(stateOf(confirmed.waiting())).toEqual(["waiting", 1, 0]);
  });
});

describe("TS-33 one attempt at a time", () => {
  it("fr_024 a second retry while one runs answers running, and the file is stored once", async () => {
    documentsDown();
    const confirmed = await confirmLetterBelowHttp(system);
    documentsUp();
    const uploadsBefore = uploads();

    const replies = await Promise.all([confirmed.retryAt(11), confirmed.retryAt(11)]);
    expect(replies.map((reply) => reply.state).sort()).toEqual(["ran", "running"]);
    expect(uploads()).toBe(uploadsBefore + 1);
  });

  it("fr_024 a store whose record write was not heard back leaves one document row", async () => {
    documentsDown();
    const confirmed = await confirmLetterBelowHttp(system);
    documentsUp();
    const at = new Date(Date.now() + 11 * 60_000);
    const lost = belowHttp(system, confirmed.userId, at);
    const write = lost.reader.applyChangeSet.bind(lost.reader);
    // The change set is written, and then the answer is lost on the way back.
    lost.reader.applyChangeSet = async (writes) => {
      await write(writes);
      return { status: "failure", operation: "applyChangeSet", error: { category: "timeout", retryable: true }, durationMilliseconds: 0, retryCount: 0 };
    };
    await lost.retryDue();
    await confirmed.retryAt(30);

    expect(documentRowsNamed(system, letterName())).toHaveLength(1);
    expect(confirmed.waiting().attachmentState).toBe("stored");
  });

  it("fr_024 a retry sent while the confirm is still storing does not try the file a second time", async () => {
    const user = await captureUserOn(system, firstOf("CAP-C01").userId);
    const uploadsBefore = uploads();
    const [confirmed, tick] = await Promise.all([confirmKeepingLetter(system), retry(user)]);

    expect(tick.status, tick.text).toBe(200);
    expect(uploads()).toBe(uploadsBefore + 1);
    expect(waitingRowsOf(system, confirmed.interactionId)).toHaveLength(1);
  });
});

describe("TS-33 who sees a waiting file (green at T058)", () => {
  it("fr_024 the user who confirmed sees it and another user gets an empty list", async () => {
    documentsDown();
    const confirmed = await confirmKeepingLetter(system);

    const own = await statusOf(confirmed.user.token, confirmed.interactionId);
    expect(own.body, own.text).toEqual({ attachments: [{ name: letterName(), state: "waiting" }] });
    const other = await captureUserOn(system, firstOf("CAP-C35").userId);
    const theirs = await statusOf(other.token, confirmed.interactionId);
    expect([theirs.status, theirs.body], theirs.text).toEqual([200, { attachments: [] }]);
  });
});

describe("IT-122 the scenario file", () => {
  // The scenario engine cannot move the backend's clock past the 10 minute wait, so its ticks show that a tick during
  // and after an outage is answered, and the retry that stores the file is sent with a later time.
  it("it_122 ticks during and after the outage are played, and the file is stored once", async () => {
    documentsDown();
    const confirmed = await confirmLetterBelowHttp(system);
    registerHubBackend({
      tokenFor: () => system.tokenFor(confirmed.userId),
      send: async (token, call, requestId) =>
        (await callBackend(system, token, call.method, call.path, { body: call.body, headers: call.headers, requestId })).status,
      sourceOf: () => undefined,
    });
    try {
      const { run } = await playScenarioById(system.simulation.environment, "capture/it-122-documents-down", { timingMode: "step", today: TODAY });
      await run.trigger();
      documentsUp();
      while (run.status().state === "waiting-for-trigger") await run.trigger();
      await run.whenFinished();
      expect(run.report().events.map((event) => event.outcome)).toEqual(["played", "played"]);
    } finally {
      registerHubBackend(undefined);
    }
    await confirmed.retryAt(11);
    expect(documentRowsNamed(system, letterName())).toHaveLength(1);
  });
});
