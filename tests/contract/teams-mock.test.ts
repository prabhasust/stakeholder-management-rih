// F-032 T032 (T-MCK-02, T-MCK-03, T-MCK-13 to T-MCK-15, T-MCK-17, T-MCK-20; FR-030, FR-031, SIM-MCK-05, SIM-MCK-06,
// SIM-MCK-07, SIM-MCK-15, SIM-MCK-16, SIM-MCK-17, SIM-M365-01, SIM-M365-02, SIM-M365-04, SIM-M365-05): the Teams mock's
// one Graph address, its error format, its own request limit, reset, description, status view and duplicate mode, and
// the rules TM-01 to TM-06 it copies from the access rules. It starts the mock alone, with no other part.
import { cpSync, mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { loadOpenApiContract } from "../../connectors/shared/openapi-contract";
import { SIMULATED_GUEST_USER_ID } from "../../mocks/teams/access-rules";
import { createTeamsMock, type TeamsMock } from "../../mocks/teams/server";
import { MockRunManager } from "../../mocks/shared/run-manager";
import { callTeamsMock, sendPath } from "../support/teams-mock-client";
import { readTeamsSeed, seededHubUserIds } from "../support/teams-seed-files";

const CONTRACT_PATH = "specs/032-notifications/contracts/teams-activity-graph.openapi.yaml";
const contract = loadOpenApiContract(CONTRACT_PATH);
const hubUsers = [...seededHubUserIds()].sort();
const [recipient, otherUser] = hubUsers;
const seeded = readTeamsSeed().records.filter((record) => record.mockSeedForm.itemKind === "activity-notification");
/** A body the contract accepts: the one the seed holds for the first reminder. */
const reminder = seeded[0].realInterfaceForm;
const reminderWords = (reminder as { previewText: { content: string } }).previewText.content;

const manager = new MockRunManager();
let mock: TeamsMock;
let baseUrl = "";
let certificatePem = "";
let close: () => Promise<void>;
let run: { runId: string; token: string };

beforeAll(async () => {
  mock = createTeamsMock({ manager, slowDelayMilliseconds: 60, retryAfterSeconds: 2, requestLimit: { requests: 5, perMilliseconds: 60_000, retryAfterSeconds: 1 } });
  const listening = await mock.listen(0);
  ({ certificatePem, close } = listening);
  baseUrl = `${listening.url}/v1.0`;
});
afterAll(async () => { await close(); });

/** A new run for each test that needs a clean count; the request limit counts per run. */
function freshRun(): { runId: string; token: string } {
  return mock.createRun();
}

const send = (token: string | undefined, userId: string, body: unknown = reminder, extra: { tokenKind?: string | null } = {}) =>
  callTeamsMock(baseUrl, certificatePem, { path: sendPath(userId), token, json: body, ...extra });

describe("T-MCK-02 the Graph address, field names and error format", () => {
  it("answers the one send address with 204 and no body, and holds the message for its recipient", async () => {
    run = freshRun();
    const reply = await send(run.token, recipient);
    expect(reply.status).toBe(204);
    expect(reply.text).toBe("");
    expect(contract.validate("ActivityNotification", reminder)).toEqual([]);
    expect(mock.messagesOf(run.runId, recipient).some((message) => message.body.previewText.content === reminderWords)).toBe(true);
  });

  it("serves no other address: no read, no list of users, no chat or channel route (the contract names only the send)", async () => {
    const { token } = freshRun();
    for (const [method, path] of [["GET", sendPath(recipient)], ["GET", "/users"], ["GET", `/users/${recipient}/chats`], ["POST", `/teams/${randomUUID()}/channels`]] as const) {
      const reply = await callTeamsMock(baseUrl, certificatePem, { method, path, token, json: method === "POST" ? reminder : undefined });
      expect(reply.status, `${method} ${path}`).toBe(404);
      expect(contract.validate("GraphError", reply.json), `${method} ${path}`).toEqual([]);
    }
    expect(Object.keys(contract.document.paths)).toEqual(["/users/{userId}/teamwork/sendActivityNotification"]);
  });

  it("gives Graph's error body for every refusal, and the code the contract names for each status", async () => {
    const { token } = freshRun();
    const cases: Array<[string, Awaited<ReturnType<typeof send>>, number, string]> = [
      ["no token", await send(undefined, recipient), 401, "InvalidAuthenticationToken"],
      ["wrong kind", await send(token, recipient, reminder, { tokenKind: "delegated" }), 403, "Forbidden"],
      ["no such user", await send(token, randomUUID()), 404, "NotFound"],
      ["guest", await send(token, SIMULATED_GUEST_USER_ID), 403, "Forbidden"],
      ["undeclared property", await send(token, recipient, { ...(reminder as object), title: "A record title" }), 400, "BadRequest"],
      ["text outside the six kind words", await send(token, recipient, { ...(reminder as object), previewText: { content: "Free text from a person" } }), 400, "BadRequest"],
    ];
    for (const [name, reply, status, code] of cases) {
      expect(reply.status, name).toBe(status);
      expect(contract.validate("GraphError", reply.json), name).toEqual([]);
      expect((reply.json as { error: { code: string } }).error.code, name).toBe(code);
    }
  });

  it("never repeats what the caller sent in an error message", async () => {
    const { token } = freshRun();
    const reply = await send(token, recipient, { ...(reminder as object), title: "PLANT-VALUE-DO-NOT-ECHO" });
    expect(reply.text).not.toContain("PLANT-VALUE-DO-NOT-ECHO");
  });
});

describe("T-MCK-03 the mock's own request limit (TM-04, Proposal P-03)", () => {
  it("states the default as 30 requests per 1,000 ms with Retry-After 1", () => {
    expect(createTeamsMock({ manager: new MockRunManager() }).describe().requestLimit).toMatchObject({ requests: 30, perMilliseconds: 1000, retryAfterSeconds: 1, label: "Proposal" });
    // The limit is a setting of the mock: this test's mock was given 5, and says so.
    expect(mock.describe().requestLimit).toMatchObject({ requests: 5, label: "Proposal" });
  });

  it("answers the request over the limit with 429 TooManyRequests and a Retry-After the contract allows", async () => {
    const { token, runId } = freshRun();
    for (let sent = 0; sent < 5; sent += 1) expect((await send(token, recipient)).status).toBe(204);
    const over = await send(token, recipient);
    expect(over.status).toBe(429);
    expect(over.headers["retry-after"]).toBe("1");
    expect((over.json as { error: { code: string } }).error.code).toBe("TooManyRequests");
    expect(contract.validate("GraphError", over.json)).toEqual([]);
    // The refused request left no message behind.
    expect(mock.messagesOf(runId, recipient).filter((message) => message.origin === "hub")).toHaveLength(5);
  });
});

describe("T-MCK-13 reset returns to the seed state", () => {
  it("puts the seed back, empties the request log and counts the reset", async () => {
    const { token, runId } = freshRun();
    const before = mock.seedSummary(runId);
    expect((await send(token, recipient)).status).toBe(204);
    expect(mock.seedSummary(runId)?.messageCount).toBe((before?.messageCount ?? 0) + 1);
    expect(mock.requestLog(runId)).toHaveLength(1);
    expect(mock.resetRun(runId)).toBe(true);
    expect(mock.seedSummary(runId)).toEqual(before);
    expect(mock.requestLog(runId)).toEqual([]);
    expect(mock.statusView(runId).resets).toBe(1);
  });
});

describe("T-MCK-14 the description", () => {
  it("states the mock version, the copied interface and its version, every rule TM-01 to TM-07 and every left-out item with its carrier", () => {
    const description = mock.describe();
    expect(description.mockVersion).toBe("1.0.0");
    expect(description.copies).toContain("sendActivityNotification");
    expect(description.contractVersion).toBe(contract.version);
    expect(description.rules.map((rule) => rule.id)).toEqual(["TM-01", "TM-02", "TM-03", "TM-04", "TM-05", "TM-06", "TM-07"]);
    for (const rule of description.rules) expect(rule.summary.length, rule.id).toBeGreaterThan(10);
    expect(description.leftOut.length).toBeGreaterThanOrEqual(8);
    for (const left of description.leftOut) {
      expect(left.item.length, left.item).toBeGreaterThan(3);
      expect(left.carrier.length, left.item).toBeGreaterThan(1);
    }
    const carriers = description.leftOut.map((left) => left.carrier).join(" ");
    expect(carriers).toContain("OI-F032-R2CARRIERS");
    expect(carriers).toContain("F-018");
    expect(carriers).toContain("OI-01");
  });

  it("matches the mock specification: the same seven rule ids and the same left-out items", () => {
    const specification = readFileSync("specs/032-notifications/mock-specifications/teams-mock.md", "utf8");
    for (const rule of mock.describe().rules) expect(specification, rule.id).toContain(`${rule.id} `);
    for (const left of mock.describe().leftOut) expect(specification, left.item).toContain(left.item);
  });
});

describe("T-MCK-15 a real-identity token is refused (TM-01)", () => {
  it("refuses a token the mock did not issue with 401, and a token of another run's kind with 403", async () => {
    freshRun();
    const notIssued = await send("test-token-not-a-secret", recipient);
    expect(notIssued.status).toBe(401);
    expect((notIssued.json as { error: { code: string } }).error.code).toBe("InvalidAuthenticationToken");
    const { token } = freshRun();
    expect((await send(token, recipient, reminder, { tokenKind: "delegated" })).status).toBe(403);
    expect((await send(token, recipient, reminder, { tokenKind: null })).status).toBe(403);
  });

  it("stops accepting a run's token when the run ends", async () => {
    const ended = freshRun();
    expect(mock.endRun(ended.runId)).toBe(true);
    expect((await send(ended.token, recipient)).status).toBe(401);
  });
});

describe("TM-02 and TM-03 a message is seen only by its recipient, who must be a tenant user", () => {
  it("holds a message under its recipient only, and the request log names it for that recipient only", async () => {
    const { token, runId } = freshRun();
    const otherBefore = mock.messagesOf(runId, otherUser).length;
    await send(token, recipient);
    expect(mock.messagesOf(runId, otherUser)).toHaveLength(otherBefore);
    const [entry] = mock.requestLog(runId);
    expect(entry).toMatchObject({ recipientId: recipient, outcome: "204", operation: "sendActivityNotification" });
    expect(mock.requestLog(runId).filter((logged) => logged.recipientId === otherUser)).toEqual([]);
  });

  it("holds nothing for a guest or a stranger, and logs the refusal without a message", async () => {
    const { token, runId } = freshRun();
    await send(token, SIMULATED_GUEST_USER_ID);
    await send(token, randomUUID());
    expect(mock.messagesOf(runId, SIMULATED_GUEST_USER_ID)).toEqual([]);
    expect(mock.requestLog(runId).map((entry) => [entry.outcome, entry.body])).toEqual([["403", undefined], ["404", undefined]]);
  });
});

describe("TM-06 a seed from another pack version is refused at start", () => {
  it("does not make a run from a seed that records another pack version", () => {
    const folder = mkdtempSync(join(tmpdir(), "f032-teams-seed-"));
    cpSync("data/synthetic/seeds", folder, { recursive: true });
    const seed = JSON.parse(readFileSync(join(folder, "sys-003.json"), "utf8")) as Record<string, unknown>;
    writeFileSync(join(folder, "sys-003.json"), JSON.stringify({ ...seed, packVersion: "0.0.0" }));
    const stale = createTeamsMock({ manager: new MockRunManager(), seedsFolder: folder });
    expect(() => stale.createRun()).toThrow(/pack version/);
  });
});

describe("T-MCK-17 the status view shows counts only", () => {
  it("holds numbers, the run id, the fault mode and the marker: no message text and no recipient", async () => {
    const { token, runId } = freshRun();
    await send(token, recipient);
    await send(token, SIMULATED_GUEST_USER_ID);
    const view = mock.statusView(runId);
    expect(view.marker).toBe("SIMULATED DATA");
    expect(view.messagesReceived).toBe(1);
    const text = JSON.stringify(view);
    expect(text).not.toContain(recipient);
    expect(text).not.toContain(reminderWords);
    expect(text).not.toContain(SIMULATED_GUEST_USER_ID);
    for (const [name, value] of Object.entries(view)) {
      if (["runId", "faultMode", "marker"].includes(name)) continue;
      const counts = typeof value === "object" && value !== null ? Object.values(value) : [value];
      for (const count of counts) expect(typeof count, name).toBe("number");
    }
  });
});

describe("T-MCK-20 and the five fault modes (SIM-MCK-05)", () => {
  it("duplicate mode holds two copies of the message, logs both, and removes none; a repeat in any mode is a second message (TM-05)", async () => {
    const { token, runId } = freshRun();
    const before = mock.messagesOf(runId, recipient).length;
    await send(token, recipient);
    await send(token, recipient);
    expect(mock.messagesOf(runId, recipient)).toHaveLength(before + 2);
    manager.setFault(runId, "duplicate");
    expect((await send(token, recipient)).status).toBe(204);
    expect(mock.messagesOf(runId, recipient)).toHaveLength(before + 4);
    expect(mock.requestLog(runId).filter((entry) => entry.outcome === "204")).toHaveLength(4);
    manager.setFault(runId, "none");
    expect(mock.messagesOf(runId, recipient)).toHaveLength(before + 4);
  });

  it("down answers 503 ServiceUnavailable, throttled answers 429 with the retry time, slow waits, bad data answers 200 with a body that fails the contract", async () => {
    const { token, runId } = freshRun();
    manager.setFault(runId, "down");
    const down = await send(token, recipient);
    expect(down.status).toBe(503);
    expect(contract.validate("GraphError", down.json)).toEqual([]);
    manager.setFault(runId, "throttled");
    const throttled = await send(token, recipient);
    expect(throttled.status).toBe(429);
    expect(throttled.headers["retry-after"]).toBe("2");
    manager.setFault(runId, "slow");
    const started = Date.now();
    expect((await send(token, recipient)).status).toBe(204);
    expect(Date.now() - started).toBeGreaterThanOrEqual(55);
    manager.setFault(runId, "bad_data");
    const bad = await send(token, recipient);
    expect(bad.status).toBe(200);
    expect(bad.json === undefined || contract.validate("GraphError", bad.json).length > 0).toBe(true);
    expect(mock.statusView(runId).faultsServed).toBe(4);
  });
});
