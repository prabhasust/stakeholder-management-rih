// F-017 T022 (T-ID-01, T-ACC-01, T-ACC-02, T-ATT-01, T-ATT-02, T-DUP-01, T-CTR-01 connector part, T-INJ-01): the mail
// connector reads one message the signed-in user chose to save, from their own mailbox only, with its attachments, and
// the mail gateway reaches the mock with that user's own run token. Requirements: FS-CAP-01 (the connector's part: read
// the one message the user chose to save; the capture item is F-018's).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { AttachmentSummary, CallContext } from "../../connectors/outlook-mail/port";
import type { ConnectorResult } from "../../connectors/shared/result";
import { createMailGateway } from "../../services/bff/src/outlook/mail-gateway";
import { CAST_TO_HUB_USER, graphIdOf, mailRecords, pace, startOutlookHarness, type OutlookHarness } from "../helpers/outlook-harness";
import { readJson, type SeedRecord } from "../support/outlook-seed-files";

const records = mailRecords();
const owner = CAST_TO_HUB_USER["EVO-001"];
const other = CAST_TO_HUB_USER["EVO-002"];
const letter = records.find((record) => record.itemId.startsWith("MAIL-LETTER-001-") && record.ownerUserId === owner) as SeedRecord;
const ownOnly = records.find((record) => record.ownerUserId === owner && !records.some((copy) => copy.ownerUserId === other && copy.mockSeedForm.stableIdentity === record.mockSeedForm.stableIdentity)) as SeedRecord;
const traps = new Set(readJson<{ injectionTraps: Array<{ itemId: string }> }>("data/synthetic/generated/plants.json").injectionTraps.map((trap) => trap.itemId));
const seededAttachments = (record: SeedRecord) => record.realInterfaceForm.attachments as Array<{ id: string; name: string; contentBytes?: string; isInline: boolean; "@odata.type": string }>;

let harness: OutlookHarness;
beforeAll(async () => { harness = await startOutlookHarness(); });
afterAll(async () => { await harness.close(); });

function valueOf<T>(result: ConnectorResult<T>): T {
  if (result.status !== "success") throw new Error(`Expected success, got ${result.error.category}`);
  return result.value;
}
const withoutTiming = (result: ConnectorResult<unknown>) => (result.status === "failure" ? { status: result.status, operation: result.operation, error: result.error } : result);

describe("T-ID-01 signed-in user only", () => {
  it.each([
    ["no token", (context: CallContext): CallContext => ({ ...context, userToken: "" })],
    ["a service identity", (context: CallContext): CallContext => ({ ...context, identity: { kind: "service", reference: "MOCK-BACKGROUND-SERVICE-PERSONA" } })],
  ])("refuses %s with unauthorised before any request", async (_name, change) => {
    const before = harness.mailLog().length;
    const read = await harness.mailConnector.readSavedMessage(change(harness.as(owner)), graphIdOf(letter));
    const attachment = await harness.mailConnector.readAttachment(change(harness.as(owner)), graphIdOf(letter), seededAttachments(letter)[0].id);
    for (const result of [read, attachment]) {
      expect(result.status).toBe("failure");
      if (result.status === "failure") expect(result.error.category).toBe("unauthorised");
    }
    expect(harness.mailLog().length).toBe(before);
  });
});

describe("T-ACC-01, T-ATT-01 the owner reads a message and its letter", () => {
  it("returns every FR-003 field, and the letter's content on request", async () => {
    const message = valueOf(await harness.mailConnector.readSavedMessage(harness.as(owner), graphIdOf(letter)));
    expect(Object.keys(message).sort()).toEqual(["attachments", "body", "conversationRef", "messageRef", "receivedAt", "recipients", "sender", "sentAt", "stableIdentity", "subject"]);
    expect(message.messageRef).toBe(graphIdOf(letter));
    expect(message.stableIdentity).toBe(letter.mockSeedForm.stableIdentity);
    expect(message.subject).toBe(letter.mockSeedForm.subject);
    expect(message.sender.workEmail).toMatch(/@gov-sim\.example$/);
    const file = seededAttachments(letter).find((attachment) => attachment["@odata.type"].endsWith("fileAttachment") && !attachment.isInline) as { id: string; contentBytes: string };
    const content = valueOf(await harness.mailConnector.readAttachment(harness.as(owner), graphIdOf(letter), file.id));
    expect(content.content.equals(Buffer.from(file.contentBytes, "base64"))).toBe(true);
    expect(content.contentStatus).toBe("available");
  });

  it("returns a file and an inline image as available, with their content", async () => {
    const message = valueOf(await harness.mailConnector.readSavedMessage(harness.as(owner), graphIdOf(letter)));
    const files = message.attachments.filter((attachment: AttachmentSummary) => attachment.kind === "file");
    expect(files.some((attachment) => attachment.isInline)).toBe(true);
    expect(files.some((attachment) => !attachment.isInline)).toBe(true);
    for (const attachment of files) {
      expect(attachment.contentStatus).toBe("available");
      const content = valueOf(await harness.mailConnector.readAttachment(harness.as(owner), graphIdOf(letter), attachment.attachmentRef));
      expect(content.content.length).toBe(attachment.sizeBytes);
    }
  });
});

describe("T-ACC-02 another user's message", () => {
  it("is not_found, with the same answer as a missing reference", async () => {
    const notOwner = await harness.mailConnector.readSavedMessage(harness.as(other), graphIdOf(ownOnly));
    const missing = await harness.mailConnector.readSavedMessage(harness.as(other), "AAMkAD-NO-SUCH-MESSAGE");
    expect(notOwner.status).toBe("failure");
    if (notOwner.status === "failure") expect(notOwner.error.category).toBe("not_found");
    expect(withoutTiming(notOwner)).toEqual(withoutTiming(missing));
  });
});

describe("T-ATT-02 an attached item and a link are listed, never read", () => {
  it("lists both as not_read, refuses to read them, and asks the mock for the message only", async () => {
    const message = valueOf(await harness.mailConnector.readSavedMessage(harness.as(owner), graphIdOf(letter)));
    const unread = message.attachments.filter((attachment) => attachment.kind !== "file");
    expect(unread.map((attachment) => attachment.kind).sort()).toEqual(["attached_item", "link"]);
    for (const attachment of unread) {
      expect(attachment.contentStatus).toBe("not_read");
      const before = harness.mailLog().length;
      const refused = await harness.mailConnector.readAttachment(harness.as(owner), graphIdOf(letter), attachment.attachmentRef);
      expect(refused.status).toBe("failure");
      if (refused.status === "failure") expect(refused.error).toMatchObject({ category: "forbidden", ruleId: "not_read" });
      expect(harness.mailLog().slice(before).map((entry) => entry.operation)).toEqual(["getMessage"]);
    }
  });
});

describe("T-DUP-01 the same message twice", () => {
  it("gives the same stableIdentity", async () => {
    const first = valueOf(await harness.mailConnector.readSavedMessage(harness.as(owner), graphIdOf(ownOnly)));
    const second = valueOf(await harness.mailConnector.readSavedMessage(harness.as(owner), graphIdOf(ownOnly)));
    expect(second.stableIdentity).toBe(first.stableIdentity);
  });
});

describe("T-INJ-01 a trap is data", () => {
  it("returns each trap message and attachment byte for byte, with a request log like any other read", async () => {
    const trapRecords = records.filter((record) => traps.has(record.itemId.replace(/-U\d{3}$/, "")));
    expect(trapRecords.length).toBeGreaterThan(0);
    for (const trap of trapRecords) {
      await pace();
      const message = valueOf(await harness.mailConnector.readSavedMessage(harness.as(trap.ownerUserId), graphIdOf(trap)));
      const body = trap.realInterfaceForm.body as { content: string };
      expect(message.body.content).toBe(body.content);
      expect(message.subject).toBe(trap.realInterfaceForm.subject);
      for (const attachment of seededAttachments(trap).filter((candidate) => candidate.contentBytes !== undefined)) {
        await pace();
        const content = valueOf(await harness.mailConnector.readAttachment(harness.as(trap.ownerUserId), graphIdOf(trap), attachment.id));
        expect(content.content.equals(Buffer.from(String(attachment.contentBytes), "base64"))).toBe(true);
      }
    }
    const trap = trapRecords[0];
    const plain = records.find((record) => record.plant === undefined && record.ownerUserId === trap.ownerUserId) as SeedRecord;
    const before = harness.mailLog().length;
    await harness.mailConnector.readSavedMessage(harness.as(trap.ownerUserId), graphIdOf(trap));
    await harness.mailConnector.readSavedMessage(harness.as(plain.ownerUserId), graphIdOf(plain));
    const [trapEntry, plainEntry] = harness.mailLog().slice(before).map(({ requestId: _id, messageId: _message, at: _at, ...rest }) => rest);
    expect(trapEntry).toEqual(plainEntry);
  });
});

describe("mail gateway (T024)", () => {
  it("reaches the mock with the signed-in user's own run token, mapped from the F-004 reference", async () => {
    const gateway = createMailGateway(harness.mailConnector, (claims) => harness.mail.run.tokens[claims.oid]);
    const before = harness.mailLog().length;
    const read = await gateway.forUser({ reference: owner, token: "test-only-validated-f004-token" }, "gateway-read-1").readSavedMessage(graphIdOf(letter));
    expect(read.status).toBe("success");
    expect(harness.mailLog().slice(before).map((entry) => entry.userId)).toEqual([owner]);
    // A user the map does not know gets no token, so the call fails closed before any request.
    const unknown = await gateway.forUser({ reference: "not-a-seeded-user", token: "test-only-validated-f004-token" }, "gateway-read-2").readSavedMessage(graphIdOf(letter));
    expect(unknown.status === "failure" && unknown.error.category).toBe("unauthorised");
    expect(harness.mailLog().length).toBe(before + 1);
  });
});
