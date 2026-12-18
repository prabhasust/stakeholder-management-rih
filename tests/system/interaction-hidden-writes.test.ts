// F-016 PR gate findings 1 and 4 (FR-016, FR-019, FR-021; F-006 FR-003): a write never reaches what its sender cannot
// see.
// - A text field hidden from the user is refused on create and on change, `null` included, and nothing is changed.
// - A confirm or a date change of an interaction with a link the editor may not read is refused with one sentence that
//   names and counts nobody, and nothing is changed.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { RecordStoreConnector } from "../../connectors/record-store/record-store-connector";
import { DEFAULT_CONNECTOR_SETTINGS } from "../../connectors/record-store/settings";
import { WebApiClient } from "../../connectors/record-store/web-api-client";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { decideAction } from "../../packages/access-model";
import { factsOf } from "../../services/bff/src/access/record-facts";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import {
  activeRole, creators, interactionScopeOf, interactionWrites, internalPersonOf, newInteractionBody, storedInteraction,
  storedLinksOf, versionSeenBy,
} from "../support/interaction-writes";
import { isArchived, seedTable, sweepProfilePath, userMayOpen } from "../support/register-doors";
import { accessOfSeeded } from "../support/register-writes";

const HIDDEN_PEOPLE = "This interaction includes people you cannot see. Ask the record owner to make this change.";

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const staff = (user: string) => ({ person: internalPersonOf(user).id, role: activeRole("client").id });
const outsider = (person: string) => ({ person, role: activeRole("stakeholder").id });

/** Whether F-006 lets the user change a confirmed interaction of this scope and level that someone else owns. */
const mayChange = (user: string, facts: { scope: string; sensitivity: string }, ownedBy: string) =>
  decideAction(accessOfSeeded(user), "edit", factsOf("interaction", { ...facts, status: "confirmed", responsiblePerson: ownedBy })).allowed;

async function createdBy(user: string, extra: Record<string, unknown> = {}): Promise<{ id: string; version: string }> {
  const reply = await interactionWrites.create(system, await system.tokenFor(user), newInteractionBody(user, extra));
  expect(reply.status, reply.text).toBe(201);
  return { id: String(reply.body.id), version: String(reply.body.version) };
}

async function confirmedBy(user: string, extra: Record<string, unknown> = {}): Promise<string> {
  const { id, version } = await createdBy(user, extra);
  const reply = await interactionWrites.confirm(system, await system.tokenFor(user), id, { version });
  expect(reply.status, reply.text).toBe(200);
  return id;
}

const nonHolders = () => seededUsers().filter((user) => !user.holdsColumnProfile).map((user) => user.hubUserId);

/** A creator, and an editor of their confirmed interaction whose page hides at least one text field from them. */
async function editorWithHiddenField() {
  for (const creator of creators()) {
    const id = await confirmedBy(creator);
    for (const editor of nonHolders()) {
      const page = await interactionWrites.get(system, await system.tokenFor(editor), id);
      const actions = page.body.interactionActions as { mayEdit: boolean } | undefined;
      const hidden = (page.body.maskedFields ?? []) as string[];
      if (page.status === 200 && actions?.mayEdit === true && hidden.length > 0) return { creator, editor, hidden };
    }
  }
  throw new Error("No seeded user may change an interaction while a text field is hidden from them.");
}

describe("FR-016 a text field hidden from the user cannot be written", () => {
  it("fr_016 a change naming a hidden field, null included, is 403 and the stored text is kept", async () => {
    const { creator, editor, hidden } = await editorWithHiddenField();
    for (const field of hidden) {
      const id = await confirmedBy(creator, { fields: { [field]: "Kept synthetic text" } });
      const version = await versionSeenBy(system, editor, id);
      for (const value of [null, "Replaced synthetic text"]) {
        const reply = await interactionWrites.update(system, await system.tokenFor(editor), id, { fields: { [field]: value } }, { version });
        expect(reply.status, `${field} ${String(value)}: ${reply.text}`).toBe(403);
        expect(storedInteraction(system, id)![field]).toBe("Kept synthetic text");
      }
    }
  }, 120_000);

  it("fr_016 a create naming a hidden field is 403 and creates nothing", async () => {
    const hiddenFrom = nonHolders().filter((user) => creators().includes(user));
    expect(hiddenFrom.length).toBeGreaterThan(0);
    const subject = `Hidden create ${randomUUID()}`;
    const reply = await interactionWrites.create(system, await system.tokenFor(hiddenFrom[0]), newInteractionBody(hiddenFrom[0], { subject, fields: { stakeholderViews: "x" } }));
    expect(reply.status, reply.text).toBe(403);
    expect(system.records.readRows("srih_interactions").some((row) => row.srih_subject === subject)).toBe(false);
  }, 60_000);
});

/** A restricted or sensitive external person, a creator who may open them, and an editor in the same scope who may not. */
function personAboveAnEditor() {
  for (const person of seedTable("contacts").filter((row) => !isArchived(row) && row.row.srih_persontype !== "internal")) {
    for (const creator of creators().filter((user) => userMayOpen(user, person))) {
      const facts = interactionScopeOf(creator);
      const editor = seededUsers().map((user) => user.hubUserId).find((user) => !userMayOpen(user, person) && mayChange(user, facts, creator));
      if (editor !== undefined) return { person: person.id, creator, editor };
    }
  }
  throw new Error("The seed holds no person above a user who may change an interaction they are on.");
}

describe("FR-019 a date change with a link the editor may not read", () => {
  it("fr_019 is refused with the one sentence, names nobody and moves nothing", async () => {
    const found = personAboveAnEditor();
    const id = await confirmedBy(found.creator, { people: [staff(found.creator), outsider(found.person)] });
    const before = { row: storedInteraction(system, id), links: storedLinksOf(system, id) };
    const reply = await interactionWrites.update(system, await system.tokenFor(found.editor), id, { occurredAt: "2026-11-02T01:00:00Z" },
      { version: await versionSeenBy(system, found.editor, id) });
    expect([reply.status, reply.body.field, reply.body.detail], reply.text).toEqual([400, "people", HIDDEN_PEOPLE]);
    expect(reply.text).not.toContain(found.person);
    expect(storedInteraction(system, id)).toEqual(before.row);
    expect(storedLinksOf(system, id)).toEqual(before.links);
  }, 90_000);

  it("fr_019 a change that leaves the date alone is saved, even when it sends the same date again", async () => {
    const found = personAboveAnEditor();
    const id = await confirmedBy(found.creator, { people: [staff(found.creator), outsider(found.person)] });
    const reply = await interactionWrites.update(system, await system.tokenFor(found.editor), id,
      { subject: "Same date, new subject", occurredAt: String(storedInteraction(system, id)!.occurredAt) },
      { version: await versionSeenBy(system, found.editor, id) });
    expect(reply.status, reply.text).toBe(200);
  }, 90_000);
});

describe("FR-021 a confirm with a link the owner may not read", () => {
  // An owner cannot link a person they may not open, and the door that would later raise a person's level above the
  // owner refuses everyone until F-049. So the store's yes is given by the test here; the date-change cases above show
  // the store itself finding a hidden link.
  it("fr_021 is refused with the one sentence and the interaction stays a draft", async () => {
    const owner = creators()[0];
    const { id, version } = await createdBy(owner);
    const send = WebApiClient.prototype.send;
    const asked: string[] = [];
    const spy = vi.spyOn(WebApiClient.prototype, "send").mockImplementation(async function (this: WebApiClient, request) {
      const reply = await send.call(this, request);
      if (!request.path.includes("srih_HasHiddenLinks")) return reply;
      asked.push(request.path);
      // F-015 CR-F015-03 B: an interaction's answer has a second value, HasHiddenLinksWithoutRole; it is kept as the store gave it.
      return { ...reply, body: { ...(reply.body as object), HasHiddenLinks: true } };
    });
    try {
      const reply = await interactionWrites.confirm(system, await system.tokenFor(owner), id, { version });
      expect([reply.status, reply.body.field, reply.body.detail], reply.text).toEqual([400, "people", HIDDEN_PEOPLE]);
      expect(asked).toEqual([expect.stringContaining(id)]);
      expect(storedInteraction(system, id)!.status).toBe("draft");
    } finally {
      spy.mockRestore();
    }
  }, 90_000);
});

describe("CR-F016-09 outside simulated mode, until conditions 3 and 4 are met (DEC-F016-CR09)", () => {
  /** The store asks its yes-or-no question as a sandbox connector would; everything else stays simulated. */
  function askAsSandbox() {
    const sandbox = new RecordStoreConnector({
      ...DEFAULT_CONNECTOR_SETTINGS, mode: "sandbox", baseUrl: system.recordsMock.baseUrl, caCertificatePem: system.recordsMock.certificatePem,
    });
    const real = RecordStoreConnector.prototype.hasHiddenLinks;
    return vi.spyOn(RecordStoreConnector.prototype, "hasHiddenLinks").mockImplementation((context, id) => real.call(sandbox, context, id));
  }

  it("fr_021 a confirm and a date change are refused as unavailable, and nothing is changed", async () => {
    const owner = creators()[0];
    const { id, version } = await createdBy(owner);
    const token = await system.tokenFor(owner);
    const before = { row: storedInteraction(system, id), links: storedLinksOf(system, id) };
    const spy = askAsSandbox();
    const sends = vi.spyOn(WebApiClient.prototype, "send");
    try {
      const confirm = await interactionWrites.confirm(system, token, id, { version });
      const moved = await interactionWrites.update(system, token, id, { occurredAt: "2026-11-02T01:00:00Z" }, { version });
      for (const reply of [confirm, moved]) {
        expect([reply.status, reply.body.type], reply.text).toEqual([503, "urn:srih:problem:unavailable"]);
      }
      expect(spy).toHaveBeenCalledTimes(2);
      expect(sends.mock.calls.filter(([request]) => request.path.includes("srih_HasHiddenLinks"))).toEqual([]);
      expect(storedInteraction(system, id)).toEqual(before.row);
      expect(storedLinksOf(system, id)).toEqual(before.links);
    } finally {
      spy.mockRestore();
      sends.mockRestore();
    }
  }, 90_000);
});
