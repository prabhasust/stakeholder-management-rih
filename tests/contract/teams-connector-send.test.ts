// F-032 T049 (T-CON-01 to T-CON-03; FR-018, FR-019, FR-043): the Teams connector sends one content-free notification to one hub
// user as the notification service identity; it offers exactly send, health and capabilities; a recipient who is not a hub user
// gets `not_allowed` and the mock receives nothing. Run against the Teams mock, in simulated mode.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { TEAMS_PORT_CAPABILITIES } from "../../connectors/teams/port";
import { KIND_WORDS } from "../../packages/notification-rules/words";
import type { NotificationKind } from "../../packages/notification-rules/kinds";
import { LIST_LINK, startTeamsHarness, type TeamsHarness } from "../support/teams-connector-harness";

let harness: TeamsHarness;
beforeAll(async () => { harness = await startTeamsHarness(); });
afterAll(async () => { await harness.close(); });

const context = (requestId: string) => ({ requestId });

describe("T-CON-01 one message, kind words and the list link only", () => {
  it("sends one message to that user, as the service identity, and the mock log shows nothing else", async () => {
    const [recipient] = harness.hubUsers;
    const result = await harness.connector.sendNotification(context("f032-send-001"), { recipient, kind: "commitment-reminder" });
    expect(result.status).toBe("success");
    if (result.status === "success") expect(Number.isNaN(Date.parse(result.value.sentAt))).toBe(false);
    const log = harness.mock.requestLog(harness.runId);
    expect(log).toHaveLength(1);
    expect(log[0]).toMatchObject({ recipientId: recipient, outcome: "204", requestId: "f032-send-001", path: `/v1.0/users/${recipient}/teamwork/sendActivityNotification` });
    expect(log[0].body).toEqual({
      topic: { source: "text", value: "SRIH notifications", webUrl: LIST_LINK },
      activityType: "srihNotification",
      previewText: { content: KIND_WORDS["commitment-reminder"] },
      templateParameters: [{ name: "kind", value: KIND_WORDS["commitment-reminder"] }],
    });
  });

  it("maps each of the six kinds to its fixed words, and sends nothing a person typed", async () => {
    const [recipient] = harness.hubUsers;
    const kinds = Object.keys(KIND_WORDS) as NotificationKind[];
    for (const kind of kinds) expect((await harness.connector.sendNotification(context(`f032-kind-${kind}`), { recipient, kind })).status).toBe("success");
    const sent = harness.mock.requestLog(harness.runId).filter((entry) => entry.requestId.startsWith("f032-kind-"));
    expect(sent.map((entry) => entry.body?.previewText.content)).toEqual(kinds.map((kind) => KIND_WORDS[kind]));
  });

  it("refuses an input outside limits as bad_data naming the field, before any request", async () => {
    const before = harness.mock.requestLog(harness.runId).length;
    const badRecipient = await harness.connector.sendNotification(context("f032-bad-1"), { recipient: "not-a-uuid", kind: "commitment-reminder" });
    expect(badRecipient).toMatchObject({ status: "failure", error: { category: "bad_data", fieldName: "recipient" } });
    const badKind = await harness.connector.sendNotification(context("f032-bad-2"), { recipient: harness.hubUsers[0], kind: "free text" as NotificationKind });
    expect(badKind).toMatchObject({ status: "failure", error: { category: "bad_data", fieldName: "kind" } });
    expect(harness.mock.requestLog(harness.runId)).toHaveLength(before);
  });
});

describe("T-CON-02 the connector offers exactly send, health and capabilities", () => {
  it("lists three capabilities, and has no read, post or search method", () => {
    expect(harness.connector.capabilities()).toEqual(["sendNotification", "health", "capabilities"]);
    expect([...TEAMS_PORT_CAPABILITIES]).toEqual(["sendNotification", "health", "capabilities"]);
    const methods = Object.getOwnPropertyNames(Object.getPrototypeOf(harness.connector)).filter((name) => name !== "constructor" && !name.startsWith("_"));
    expect(methods.sort()).toEqual(["capabilities", "health", "sendNotification", "stateReport"]);
    for (const name of methods) expect(name).not.toMatch(/read|list|search|post|chat|channel|meeting|transcript/i);
  });
});

describe("T-CON-03 a recipient who is not a hub user gets not_allowed and the mock receives nothing", () => {
  it("refuses a stranger, a guest and a user the list cannot answer for", async () => {
    const before = harness.mock.requestLog(harness.runId).length;
    for (const recipient of ["00000000-0000-4000-8000-0000000f0032", "11111111-1111-4111-8111-111111111111"]) {
      const result = await harness.connector.sendNotification(context("f032-notallowed"), { recipient, kind: "risk-escalated" });
      expect(result).toMatchObject({ status: "failure", error: { category: "not_allowed" } });
    }
    expect(harness.mock.requestLog(harness.runId)).toHaveLength(before);
  });

  it("fails closed when the hub-user list itself throws", async () => {
    const closed = await startTeamsHarness({ connector: { isHubUser: () => { throw new Error("list unreadable"); } } });
    try {
      const result = await closed.connector.sendNotification(context("f032-closed"), { recipient: closed.hubUsers[0], kind: "risk-escalated" });
      expect(result).toMatchObject({ status: "failure", error: { category: "not_allowed" } });
      expect(closed.mock.requestLog(closed.runId)).toEqual([]);
    } finally {
      await closed.close();
    }
  });
});
