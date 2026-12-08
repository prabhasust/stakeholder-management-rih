// Saving an email makes one capture item and no more (TS-04; FR-001, FR-003, FS-CAP-01), whatever is sent twice, and
// a kept reply never outlives the right to capture (P7, FR-040). `already_confirmed` goes green at T045.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { ROLE_RIGHTS } from "../../packages/access-model/role-rights";
import { saveEmail } from "../../services/bff/src/capture/save-to-inbox";
import type { SavedMessage } from "../../connectors/outlook-mail/port";
import { createSuccessResult } from "../../connectors/shared/result";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { captureUserOn, firstOf, storedItemsOf } from "../support/capture-calls";
import { engagerOf, readerAs } from "../support/capture-reader";
import { caseOf, messagesOf } from "../support/capture-pack-seeds";
import { startRegisterStoreHarness } from "../support/register-store-harness";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(() => { system.records.reset(); });

/** The stored items made for a reference, as the store holds them. */
const itemsFor = (userId: string, reference: string) => storedItemsOf(system, userId).filter((row) => row.srih_sourcereference === reference);

describe("TS-04 save an email", () => {
  it("fr_001 CAP-C01 makes one new item with the reference and no body or content", async () => {
    const { userId, reference } = firstOf("CAP-C01");
    const saved = await (await captureUserOn(system, userId)).save(reference);
    expect(saved.status, saved.text).toBe(201);
    expect(saved.body).toEqual({ outcome: "created", itemId: expect.any(String) });
    const stored = itemsFor(userId, reference);
    expect(stored).toHaveLength(1);
    expect(stored[0]).toMatchObject({ srih_captureitemid: saved.body.itemId, srih_sourcetype: "email", srih_status: "new" });
    expect(JSON.stringify(stored)).not.toContain(messagesOf("CAP-C01")[0].message.body.content.slice(0, 40));
  });

  it("fr_003 a second save answers already_saved with the same item", async () => {
    const { userId, reference } = firstOf("CAP-C01");
    const user = await captureUserOn(system, userId);
    const first = await user.save(reference);
    const second = await user.save(reference);
    expect(second.status, second.text).toBe(200);
    expect(second.body).toEqual({ outcome: "already_saved", itemId: first.body.itemId });
    expect(itemsFor(userId, reference)).toHaveLength(1);
  });

  it("fr_003 CAP-C04 the same message under another reference is the same item", async () => {
    const [reference, again] = caseOf("CAP-C04").sourceRefs!;
    const user = await captureUserOn(system, firstOf("CAP-C04").userId);
    const first = await user.save(reference);
    const second = await user.save(again);
    expect(second.body).toEqual({ outcome: "already_saved", itemId: first.body.itemId });
  });

  it("fr_003 a mail service that answers twice over gives one item, kept under the reference asked for", async () => {
    const { userId, reference } = firstOf("CAP-C01");
    const user = await captureUserOn(system, userId);
    system.setMockFault(system.outlook.mail.runId, "duplicate");
    const first = await user.save(reference);
    const second = await user.save(reference);
    system.setMockFault(system.outlook.mail.runId, "none");
    expect([first.status, second.status]).toEqual([201, 200]);
    expect(itemsFor(userId, reference)).toHaveLength(1);
  });

  it("fr_003 two saves sent at once give one item, one 201 and one already_saved", async () => {
    const { userId, reference } = firstOf("CAP-C01");
    const user = await captureUserOn(system, userId);
    const replies = await Promise.all([user.save(reference), user.save(reference)]);
    expect(replies.map((reply) => reply.status).sort()).toEqual([200, 201]);
    expect(replies[0].body.itemId).toBe(replies[1].body.itemId);
    expect(itemsFor(userId, reference)).toHaveLength(1);
  });

  it("fr_003 CAP-C32 an item the user can no longer read gives one new item that never mentions it", async () => {
    const { userId, reference } = firstOf("CAP-C32");
    const old = String(itemsFor(userId, reference)[0].srih_captureitemid);
    const saved = await (await captureUserOn(system, userId)).save(reference);
    expect(saved.status, saved.text).toBe(201);
    expect(saved.text).not.toContain(old);
    expect(itemsFor(userId, reference)).toHaveLength(2);
  });

  it("fr_003 after a confirm, save answers already_confirmed with the interaction (green at T045)", async () => {
    const { userId, reference } = firstOf("CAP-C01");
    // A confirm needs a colleague on the email, matched once the hub's internal people are in the register.
    await system.runInternalPeopleSync();
    const user = await captureUserOn(system, userId);
    const confirmed = await user.confirm(await user.saveAndOpen(reference));
    expect(confirmed.status, confirmed.text).toBe(201);
    const saved = await user.save(reference);
    expect(saved.body).toEqual({ outcome: "already_confirmed", interactionId: confirmed.body.interactionId });
  });
});

describe("TS-04 a kept reply (P7)", () => {
  it("fr_040 a repeat after the user loses the capture role is 403, logged, with no item id", async () => {
    const { userId, reference } = firstOf("CAP-C01");
    const user = await captureUserOn(system, userId);
    const key = randomUUID();
    expect((await user.save(reference, "email", { key })).status).toBe(201);
    // The right is taken from each of the user's roles, the way a changed rule would take it.
    const roles = seededUsers().find((seeded) => seeded.hubUserId === userId)!.roles;
    const rights = roles.map((role) => ROLE_RIGHTS[role as keyof typeof ROLE_RIGHTS] as { create: unknown });
    const held = rights.map((right) => right.create);
    rights.forEach((right) => { right.create = []; });
    try {
      const repeat = await user.save(reference, "email", { key });
      expect(repeat.status).toBe(403);
      expect(repeat.body.itemId).toBeUndefined();
      expect(system.records.accessLogRows().some((row) => row.srih_requestid === repeat.requestId)).toBe(true);
    } finally {
      rights.forEach((right, index) => { right.create = held[index]; });
    }
  });

  it("fr_002 the same key and reference from another user is their own not found, never the kept reply", async () => {
    const { userId, reference } = firstOf("CAP-C01");
    const key = randomUUID();
    expect((await (await captureUserOn(system, userId)).save(reference, "email", { key })).status).toBe(201);
    const other = await captureUserOn(system, firstOf("CAP-C36").userId);
    const reply = await other.save(reference, "email", { key });
    expect(reply.status).toBe(404);
    expect(reply.body).toMatchObject({ field: "source_not_found" });
  });
});

describe("TS-04 an email with more attachments than a message may have", () => {
  it("fr_003 251 attachments give source_unavailable and no item", async () => {
    const harness = await startRegisterStoreHarness();
    try {
      const user = engagerOf("network", "sensitive");
      const seeded = messagesOf("CAP-C01")[0].message;
      // A test mail port that repeats one attachment of the pack's message past the limit.
      const attachments = Array.from({ length: 251 }, (_unused, index) => ({
        attachmentRef: `synthetic-${index}`, name: seeded.attachments[0].name, kind: "file" as const, mediaType: null,
        sizeBytes: 10, isInline: false, contentStatus: "available" as const,
      }));
      const message: SavedMessage = {
        messageRef: seeded.id, stableIdentity: seeded.internetMessageId, conversationRef: "synthetic", subject: seeded.subject,
        sentAt: "2026-11-28T00:00:00Z", receivedAt: "2026-11-28T00:00:00Z", sender: { name: "Synthetic", workEmail: "synthetic@gov-sim.example" },
        recipients: [], body: { format: "text", content: "" }, attachments,
      };
      const outcome = await saveEmail({
        reader: readerAs(harness, user), now: new Date(), userAddress: "synthetic.user@evo-sim.example", matchingSwitchedOn: false,
        mail: { readSavedMessage: async () => createSuccessResult({ operation: "readSavedMessage", value: message }), readAttachment: async () => { throw new Error("not read"); } },
      }, seeded.id);
      expect(outcome).toEqual({ kind: "refused", reason: "source_unavailable" });
    } finally {
      await harness.close();
    }
  });
});
