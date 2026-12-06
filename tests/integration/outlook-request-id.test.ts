// F-017 T033 (T-RID-01; FR-019, US7-s5): one request id from a gateway call is sent as `client-request-id`, appears in
// the connector's diagnostic and in the mock's request log, and is the same for every request of the call. F-017 has no
// HTTP route, so the test starts at the gateway; the web app -> backend-for-frontend hop is F-018's (T038, Partial).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createCalendarGateway } from "../../services/bff/src/outlook/calendar-gateway";
import { createMailGateway } from "../../services/bff/src/outlook/mail-gateway";
import { ANCHOR, CAST_TO_HUB_USER, graphIdOf, mailRecords, newRequestId, startOutlookHarness, type OutlookHarness } from "../helpers/outlook-harness";

const owner = CAST_TO_HUB_USER["EVO-001"];
const DAY = 24 * 60 * 60 * 1000;
const letter = mailRecords().find((record) => record.itemId.startsWith("MAIL-LETTER-001-") && record.ownerUserId === owner);

let harness: OutlookHarness;
beforeAll(async () => { harness = await startOutlookHarness(); });
afterAll(async () => harness.close());

describe("T-RID-01 one request id from gateway to mock", () => {
  it("mail: the gateway's id is in the diagnostic and in every mock log entry of the call", async () => {
    if (!letter) throw new Error("The seed has no letter for the owner.");
    const requestIdentifier = newRequestId("rid-mail");
    const gateway = createMailGateway(harness.mailConnector, (claims) => harness.mail.run.tokens[claims.oid]);
    const message = await gateway.forUser({ reference: owner, token: "test-only-validated-f004-token" }, requestIdentifier).readSavedMessage(graphIdOf(letter));
    expect(message.status).toBe("success");
    const file = message.status === "success" ? message.value.attachments.find((attachment) => attachment.kind === "file") : undefined;
    if (file) await gateway.forUser({ reference: owner, token: "test-only-validated-f004-token" }, requestIdentifier).readAttachment(graphIdOf(letter), file.attachmentRef);

    const logged = harness.mailLog().filter((entry) => entry.requestId === requestIdentifier);
    expect(logged.length).toBeGreaterThanOrEqual(file ? 3 : 1);
    const diagnostics = harness.diagnostics.filter((entry) => entry.requestIdentifier === requestIdentifier);
    expect(diagnostics.map((entry) => entry.operation)).toEqual(file ? ["readSavedMessage", "readAttachment"] : ["readSavedMessage"]);
    expect(diagnostics.every((entry) => entry.target === "CON-02")).toBe(true);
  });

  it("calendar: the gateway's id is in the diagnostic and in the mock log entry", async () => {
    const requestIdentifier = newRequestId("rid-cal");
    const gateway = createCalendarGateway(harness.calendarConnector, (claims) => harness.calendar.run.tokens[claims.oid]);
    const window = { start: new Date(ANCHOR.getTime() - 7 * DAY).toISOString(), end: ANCHOR.toISOString() };
    const page = await gateway.forUser({ reference: owner, token: "test-only-validated-f004-token" }, requestIdentifier).listEvents({ window, optInState: "opted_in" });
    expect(page.status).toBe("success");

    expect(harness.calendarLog().filter((entry) => entry.requestId === requestIdentifier).length).toBeGreaterThanOrEqual(1);
    const diagnostics = harness.diagnostics.filter((entry) => entry.requestIdentifier === requestIdentifier);
    expect(diagnostics).toHaveLength(1);
    expect(diagnostics[0]).toMatchObject({ target: "CON-03", operation: "listEvents", outcome: "success" });
  });

  it("the id is the same on a repeated attempt (throttled, then answered)", async () => {
    if (!letter) throw new Error("The seed has no letter for the owner.");
    const requestIdentifier = newRequestId("rid-retry");
    const seen: string[] = [];
    let first = true;
    harness.onSend = (request) => {
      seen.push(request.requestIdentifier);
      if (!first) return undefined;
      first = false;
      return { status: 429, headers: { "retry-after": "1" }, bytes: Buffer.alloc(0), body: { error: { code: "ApplicationThrottled", message: "Too many requests." } } };
    };
    try {
      const result = await harness.mailConnector.readSavedMessage(harness.as(owner, requestIdentifier), graphIdOf(letter));
      expect(result.status).toBe("success");
    } finally {
      harness.onSend = undefined;
    }
    expect(seen.length).toBeGreaterThanOrEqual(2);
    expect(new Set(seen)).toEqual(new Set([requestIdentifier]));
  });
});
