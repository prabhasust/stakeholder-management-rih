// T028 (TS-21; FR-023, NFR-002, NFR-23, SC-007, FS-INT-05, FS-ACC-03, FS-ACC-04, NFR-PRV-03; G3 items 1 and 2): "View source".
// The email or document an interaction was made from is read as the signed-in user, through the mail and documents
// gateways over the two mocks, and the answer carries the header only. Every expected outcome is read from the answer
// key (FR-032); no outcome is typed here.
//
// Written first: it fails until T029 builds the source door, the source check on save and the gateway wiring.
//
// ASSUMPTION: after a few failed calls the mail connector's circuit breaker opens and answers `unavailable` without a
// request. The fault cases therefore run last; a case that is answered by the open breaker gives the same outcome
// the fault would have, so the test cannot tell the two apart. The one-call-per-fault evidence is the first case.
import { existsSync, readFileSync } from "node:fs";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { openUrlOf } from "../../services/bff/src/interactions/source-view";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { callBackend, type DoorReply } from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { interactionContractErrors, timelinePages } from "../support/interaction-doors";
import { creators, interactionWrites, newInteractionBody, openedSourceCase, storedInteraction } from "../support/interaction-writes";

const KEY_PATH = "data/synthetic/answer-key/interaction-answer-key.json";

interface SourceCase { caseId: string; seededUser: string; interaction: string; outcome: string }
interface KeyFile {
  entries: Array<{ caseId: string; seededUser: string; sources?: Array<{ interaction: string; outcome: string }> }>;
  sources: Array<{ interactionId: string; sourceType: string }>;
}

function keyFile(): KeyFile {
  if (!existsSync(KEY_PATH)) throw new Error(`${KEY_PATH} is missing: run npm run generate.`);
  return JSON.parse(readFileSync(KEY_PATH, "utf8")) as KeyFile;
}
const sourceCases = (): SourceCase[] =>
  keyFile().entries.flatMap((entry) => (entry.sources ?? []).map((source) => ({ caseId: entry.caseId, seededUser: entry.seededUser, ...source })));
const sourceTypeOf = (interaction: string): string => keyFile().sources.find((source) => source.interactionId === interaction)!.sourceType;
const casesOfType = (sourceType: string): SourceCase[] => sourceCases().filter((entry) => sourceTypeOf(entry.interaction) === sourceType);

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
afterEach(() => {
  system.setMockFault(system.outlook.mail.runId, "none");
  system.setMockFault(system.documents.runId, "none");
});

const sourceOf = async (hubUserId: string, interaction: string): Promise<DoorReply> =>
  callBackend(system, await system.tokenFor(hubUserId), "GET", `/api/v1/interactions/${interaction}/source`);
const mailLog = () => system.outlook.mail.mock.requestLog(system.outlook.mail.runId);
const documentsLog = () => system.documents.requestLog();
const storedInteractionCount = () => system.records.readRows("srih_interactions").length;

/** The user the key's first source case (the email's owner) is worked out for; they own what the cases below try to save. */
const author = (): string => sourceCases().find((entry) => entry.outcome === "opened")!.seededUser;
const saveWith = async (source: unknown): Promise<DoorReply> =>
  interactionWrites.create(system, await system.tokenFor(author()), newInteractionBody(author(), { source }));

describe("TS-21 each source case equals the answer key", () => {
  it("the key holds an email, an event, a document, a hidden document and a gone email", () => {
    expect(new Set(keyFile().sources.map((source) => source.sourceType))).toEqual(new Set(["email", "calendar-event", "document"]));
    expect(sourceCases().map((entry) => entry.outcome)).toEqual(expect.arrayContaining(["opened", "source_not_yours", "source_gone", "source_unavailable"]));
  });

  it("fr_023 every case answers the outcome the key gives, with header fields only", async () => {
    for (const entry of sourceCases()) {
      const reply = await sourceOf(entry.seededUser, entry.interaction);
      const label = `${entry.caseId} ${entry.seededUser} ${entry.interaction}`;
      if (entry.outcome === "not_found") { expect(reply.status, label).toBe(404); continue; }
      expect(reply.status, label).toBe(200);
      expect(reply.body.outcome, label).toBe(entry.outcome);
      expect(interactionContractErrors("SourceView", reply.body), label).toEqual([]);
      // The answer is a header: no body, no content, no attachment of any name.
      for (const property of ["body", "content", "bodyPreview", "attachments", "sourceLink"]) expect(reply.body, label).not.toHaveProperty(property);
      if (entry.outcome === "opened") expect(typeof reply.body.title, label).toBe("string");
      else expect(reply.body, label).not.toHaveProperty("title");
      if (entry.outcome === "source_not_yours") expect(String(reply.body.ownerName ?? ""), label).not.toBe("");
      else expect(reply.body, label).not.toHaveProperty("ownerName");
    }
  }, 120_000);

  it("no opened event case is built: every event source is source_unavailable (DEC-F016-09)", () => {
    const events = casesOfType("calendar-event");
    expect(events.length).toBeGreaterThan(0);
    expect(events.every((entry) => entry.outcome === "source_unavailable")).toBe(true);
  });

  it("fr_023 a source that is not yours says the same whether or not the message exists (DEC-F016-10)", async () => {
    const exists = sourceCases().find((entry) => entry.outcome === "source_not_yours" && sourceTypeOf(entry.interaction) === "email")!;
    const gone = sourceCases().find((entry) => entry.outcome === "source_not_yours" && entry.seededUser === exists.seededUser
      && sourceTypeOf(entry.interaction) === "email" && entry.interaction !== exists.interaction)!;
    expect(gone, "the key holds a gone email for a user who is not the owner").toBeDefined();
    const [first, second] = [await sourceOf(exists.seededUser, exists.interaction), await sourceOf(gone.seededUser, gone.interaction)];
    expect(first.status).toBe(200);
    expect(second.body).toEqual(first.body);
  });

  it("fr_023 a user who is not the owner but holds the same message in their own mailbox gets it opened (DEC-F016-10)", async () => {
    const owner = author();
    // The viewer is a user the key says cannot open the owner's email, and who may open a confirmed interaction of the same scope.
    const viewer = sourceCases().find((entry) => entry.outcome === "source_not_yours" && sourceTypeOf(entry.interaction) === "email")!.seededUser;
    const keyedMessage = String(storedInteraction(system, sourceCases().find((entry) => entry.seededUser === owner && entry.outcome === "opened" && sourceTypeOf(entry.interaction) === "email")!.interaction)?.sourceLink);
    // Another message of the owner's mailbox than the key's, so the key's own cases stay as the key says.
    const message = system.outlook.mail.mock.mailbox(system.outlook.mail.runId, owner).find((candidate) => candidate.id !== keyedMessage)!;

    const created = await interactionWrites.create(system, await system.tokenFor(owner), newInteractionBody(owner, { source: { sourceType: "email", reference: message.id } }));
    expect(created.status).toBe(201);
    expect((await interactionWrites.confirm(system, await system.tokenFor(owner), created.body.id, { version: created.body.version })).status).toBe(200);

    // The viewer's mailbox does not hold it: not theirs to open.
    const before = await sourceOf(viewer, created.body.id);
    expect(before.status).toBe(200);
    expect(before.body.outcome).toBe("source_not_yours");
    // The viewer now holds the same message in their own mailbox: it is theirs to open.
    system.copyMailMessage(owner, viewer, message.id);
    const after = await sourceOf(viewer, created.body.id);
    expect(after.body.outcome).toBe("opened");
    expect((await sourceOf(owner, created.body.id)).body.outcome).toBe("opened");
  }, 120_000);

  it("fr_023 the interaction carries its source type for the icon, on its page and on a timeline", async () => {
    const entry = sourceCases().find((candidate) => candidate.outcome === "opened" && sourceTypeOf(candidate.interaction) === "email")!;
    const page = await interactionWrites.get(system, await system.tokenFor(entry.seededUser), entry.interaction);
    expect(page.body.source).toEqual({ sourceType: "email" });
    // The timeline of the first stakeholder the interaction names carries it, with the same type for the icon.
    const person = page.body.people.find((candidate: { id: string }) => candidate.id !== undefined);
    const pages = await timelinePages(system, await system.tokenFor(entry.seededUser), { recordType: "person", recordId: person.id });
    expect(pages.flat().find((row) => row.id === entry.interaction)?.source).toEqual({ sourceType: "email" });
  });
});

describe("TS-21 an interaction the user may not open, and one with no source", () => {
  it("fr_023 a malformed id and an unknown interaction answer as the page does", async () => {
    const token = await system.tokenFor(author());
    expect((await callBackend(system, token, "GET", "/api/v1/interactions/not-a-uuid/source")).status).toBe(400);
    expect((await callBackend(system, token, "GET", "/api/v1/interactions/5eed0003-0000-4000-8000-0000000fffff/source")).status).toBe(404);
  });

  it("fr_023 an interaction saved with no source answers no_source", async () => {
    const created = await interactionWrites.create(system, await system.tokenFor(author()), newInteractionBody(author()));
    expect(created.status).toBe(201);
    const reply = await sourceOf(author(), created.body.id);
    expect(reply.status).toBe(200);
    expect(reply.body).toEqual({ outcome: "no_source" });
  });
});

describe("TS-21 crafted references (G3 item 1)", () => {
  const OTHER_MAILBOX = `users/${seededUsers()[1].hubUserId}/messages/AAMkAD-SRC-017-U004`;
  const crafted: Array<[string, { sourceType: string; reference: string }]> = [
    ["another user's mailbox", { sourceType: "email", reference: OTHER_MAILBOX }],
    ["a path with a slash", { sourceType: "email", reference: "AAMkAD-SRC-017-U004/attachments/1" }],
    ["a path with ..", { sourceType: "email", reference: "../users/someone/messages/AAMkAD" }],
    ["an id with a dot", { sourceType: "email", reference: "AAMkAD..SRC" }],
    ["another host", { sourceType: "email", reference: "https://graph.microsoft.com/v1.0/me/messages/AAMkAD-SRC-017-U004" }],
    ["a look-alike host", { sourceType: "email", reference: "https://outlook.office.com.evil.example/mail/id/AAMkAD-SRC-017-U004" }],
    ["a plain http link", { sourceType: "email", reference: "http://outlook.office.com/mail/id/AAMkAD-SRC-017-U004" }],
    ["a calendar link for an email", { sourceType: "email", reference: "https://outlook.office.com/calendar/item/AAMkAD-SRC-064-U004" }],
    ["a link with a path in the id", { sourceType: "email", reference: "https://outlook.office.com/mail/id/AAMkAD%2F..%2Fusers" }],
    ["an empty reference", { sourceType: "email", reference: "" }],
    ["an unknown kind", { sourceType: "text-message", reference: "AAMkAD-SRC-017-U004" }],
    ["a document reference with a path", { sourceType: "document", reference: "drive-network/../drive-retail-facing/sim-SRC-003" }],
    ["a document given as a link", { sourceType: "document", reference: "https://outlook.office.com/mail/id/AAMkAD" }],
  ];

  it.each(crafted)("fr_024 %s is refused 400 naming source, with no call and nothing saved", async (_name, source) => {
    const before = { mail: mailLog().length, documents: documentsLog().length, stored: storedInteractionCount() };
    const reply = await saveWith(source);
    expect(reply.status).toBe(400);
    expect(reply.body.field).toBe("source");
    expect(mailLog().length).toBe(before.mail);
    expect(documentsLog().length).toBe(before.documents);
    expect(storedInteractionCount()).toBe(before.stored);
  });

  it("fr_024 a document outside the user's folders is refused 400 naming source, and nothing is saved", async () => {
    // The user may log interactions, so the refusal is about the source and not about their role.
    // Another user opens the same document, so it exists and is only hidden from this one.
    const openedBySomeone = new Set(sourceCases().filter((entry) => entry.outcome === "opened").map((entry) => entry.interaction));
    const hidden = sourceCases().find((entry) => entry.outcome !== "opened" && sourceTypeOf(entry.interaction) === "document"
      && openedBySomeone.has(entry.interaction) && creators().includes(entry.seededUser))!;
    expect(hidden, "a user who may create and may not open a seeded document").toBeDefined();
    const reference = String(storedInteraction(system, hidden.interaction)?.sourceLink);
    const before = storedInteractionCount();
    const reply = await interactionWrites.create(system, await system.tokenFor(hidden.seededUser),
      newInteractionBody(hidden.seededUser, { source: { sourceType: "document", reference } }));
    expect(reply.status).toBe(400);
    expect(reply.body.field).toBe("source");
    expect(storedInteractionCount()).toBe(before);
  });

  it("fr_024 an accepted Outlook web link makes exactly one call, under the user's own mailbox, from the parsed id", async () => {
    const own = sourceCases().find((entry) => entry.outcome === "opened" && sourceTypeOf(entry.interaction) === "email")!;
    const messageId = String(storedInteraction(system, own.interaction)?.sourceLink);
    const before = mailLog().length;
    const reply = await interactionWrites.create(system, await system.tokenFor(own.seededUser),
      newInteractionBody(own.seededUser, { source: { sourceType: "email", reference: `https://outlook.office.com/mail/inbox/id/${encodeURIComponent(messageId)}` } }));
    expect(reply.status).toBe(201);
    const calls = mailLog().slice(before);
    expect(calls).toHaveLength(1);
    // The mock serves only /v1.0/me/messages/{id}, so a call it logged as getMessage was made under /me.
    expect(calls[0]).toMatchObject({ operation: "getMessage", userId: own.seededUser, messageId, outcome: expect.stringMatching(/^2/) });
    // What was kept is the id, never the pasted link.
    expect(storedInteraction(system, reply.body.id)).toMatchObject({ sourceType: "email", sourceLink: messageId });
  });

  it("fr_024 a message id that is not in the user's own mailbox is refused 400 naming source", async () => {
    const stranger = sourceCases().find((entry) => entry.outcome === "source_not_yours" && sourceTypeOf(entry.interaction) === "email")!;
    const messageId = String(storedInteraction(system, stranger.interaction)?.sourceLink);
    const reply = await interactionWrites.create(system, await system.tokenFor(stranger.seededUser),
      newInteractionBody(stranger.seededUser, { source: { sourceType: "email", reference: messageId } }));
    expect(reply.status).toBe(400);
    expect(reply.body.field).toBe("source");
  });

  it("fr_024 an event cannot be chosen as a source until DEC-F016-09 is approved, and no event is read", async () => {
    const before = system.outlook.calendar.mock.requestLog(system.outlook.calendar.runId).length;
    const reply = await saveWith({ sourceType: "calendar-event", reference: "AAMkAD-SRC-064-U004" });
    expect(reply.status).toBe(400);
    expect(reply.body.field).toBe("source");
    expect(system.outlook.calendar.mock.requestLog(system.outlook.calendar.runId)).toHaveLength(before);
  });
});

describe("TS-21 openUrl is https only (G3 item 2)", () => {
  it.each(["http://example.invalid/file", "javascript:alert(1)", "data:text/html,x", "file:///etc/hosts", "ftp://example.invalid/x", "HTTPS://example.invalid", "//example.invalid/x", "", null, 42])(
    "never passes on %s", (candidate) => { expect(openUrlOf(candidate)).toBeNull(); });

  it("passes on an https address, and nothing longer than the contract allows", () => {
    expect(openUrlOf("https://sharepoint.invalid/network/general")).toBe("https://sharepoint.invalid/network/general");
    expect(openUrlOf(`https://example.invalid/${"a".repeat(2000)}`)).toBeNull();
  });

  // F-024 CR-F024-06: a document source's address is the hub's own document page; any other address is https.
  it("every openUrl the door returns is null, https, or for a document its hub page", async () => {
    let addresses = 0;
    for (const entry of sourceCases()) {
      const reply = await sourceOf(entry.seededUser, entry.interaction);
      const openUrl = reply.status === 200 ? reply.body.openUrl : undefined;
      if (openUrl === undefined || openUrl === null) continue;
      const allowedStart = sourceTypeOf(entry.interaction) === "document" ? "/documents/" : "https://";
      expect(String(openUrl).startsWith(allowedStart), `${entry.caseId} ${entry.seededUser}`).toBe(true);
      addresses += 1;
    }
    expect(addresses, "the door returned at least one address to check").toBeGreaterThan(0);
  }, 60_000);
});

describe("TS-21 nothing of the source is written to a log", () => {
  it("nrf_prv_03 no title, name or message text reaches the backend's output while a source is opened", async () => {
    const own = sourceCases().find((entry) => entry.outcome === "opened" && sourceTypeOf(entry.interaction) === "email")!;
    // Read as plain fields: only the text is needed, to look for it in the output.
    const message = system.outlook.mail.mock.mailbox(system.outlook.mail.runId, own.seededUser)
      .find((candidate) => candidate.id === String(storedInteraction(system, own.interaction)?.sourceLink)) as unknown as
        { subject: string; body?: { content?: string }; from?: { emailAddress?: { name?: string } } };
    const written: string[] = [];
    const out = vi.spyOn(process.stdout, "write").mockImplementation((chunk: unknown) => { written.push(String(chunk)); return true; });
    const err = vi.spyOn(process.stderr, "write").mockImplementation((chunk: unknown) => { written.push(String(chunk)); return true; });
    try {
      const reply = await sourceOf(own.seededUser, own.interaction);
      expect(reply.body.outcome).toBe("opened");
    } finally {
      out.mockRestore();
      err.mockRestore();
    }
    const everything = written.join("");
    expect(everything.length, "the backend wrote its usual lines").toBeGreaterThan(0);
    // The subject is always long enough to search for; the body and the sender's name are searched when the message has them.
    expect(message.subject.length).toBeGreaterThanOrEqual(6);
    const secrets = [message.subject, message.body?.content, message.from?.emailAddress?.name]
      .filter((secret): secret is string => typeof secret === "string" && secret.length >= 6);
    for (const secret of secrets) expect(everything).not.toContain(secret.slice(0, 40));
    // The mock's own log holds names and counts, never a value.
    expect(JSON.stringify(mailLog())).not.toContain(message.subject);
  });
});

describe("TS-21 a source that cannot be read just now is source_unavailable, and nothing else changes", () => {
  const faults = ["down", "throttled", "bad_data", "slow"] as const;
  const mailCase = () => sourceCases().find((entry) => entry.outcome === "opened" && sourceTypeOf(entry.interaction) === "email")!;
  const documentCase = () => sourceCases().find((entry) => entry.outcome === "opened" && sourceTypeOf(entry.interaction) === "document")!;

  it.each(faults)("fr_023 the mail mock %s gives source_unavailable, and the page still opens", async (fault) => {
    const entry = mailCase();
    system.setMockFault(system.outlook.mail.runId, fault);
    const reply = await sourceOf(entry.seededUser, entry.interaction);
    expect(reply.status).toBe(200);
    expect(reply.body).toEqual({ outcome: "source_unavailable", sourceType: "email" });
    expect((await interactionWrites.get(system, await system.tokenFor(entry.seededUser), entry.interaction)).status).toBe(200);
  }, 90_000);

  it("fr_023 the documents mock down gives source_unavailable", async () => {
    const entry = documentCase();
    system.setMockFault(system.documents.runId, "down");
    const reply = await sourceOf(entry.seededUser, entry.interaction);
    expect(reply.status).toBe(200);
    expect(reply.body).toEqual({ outcome: "source_unavailable", sourceType: "document" });
  }, 90_000);

  it("fr_024 saving with a source that could not be read is the retryable 503, and nothing is saved", async () => {
    const entry = documentCase();
    system.setMockFault(system.documents.runId, "down");
    const before = storedInteractionCount();
    const reply = await interactionWrites.create(system, await system.tokenFor(entry.seededUser), newInteractionBody(entry.seededUser, {
      source: { sourceType: "document", reference: String(storedInteraction(system, entry.interaction)?.sourceLink) },
    }));
    expect(reply.status).toBe(503);
    expect(storedInteractionCount()).toBe(before);
  }, 90_000);
});

// T052 (TS-28; FR-023, FR-028): the source modes not covered above. Each case starts its own system, so the fault
// reaches the mock and is never answered by a circuit breaker that an earlier case opened.
describe("TS-28 every source read in the fault modes not covered above", () => {
  async function onFreshSystem(run: (fresh: StartedSystem) => Promise<void>): Promise<void> {
    const fresh = await startSystem({ write: () => undefined });
    try { await run(fresh); } finally { await fresh.stop(); }
  }
  const openSource = async (on: StartedSystem, entry: { seededUser: string; interaction: string }): Promise<DoorReply> =>
    callBackend(on, await on.tokenFor(entry.seededUser), "GET", `/api/v1/interactions/${entry.interaction}/source`);
  const listDocuments = async (on: StartedSystem, hubUserId: string): Promise<DoorReply> =>
    callBackend(on, await on.tokenFor(hubUserId), "GET", "/api/v1/interactions/source-documents");

  it.each(["throttled", "bad_data", "slow"] as const)("fr_023 the documents mock %s gives source_unavailable", async (fault) => {
    await onFreshSystem(async (fresh) => {
      fresh.setMockFault(fresh.documents.runId, fault);
      const reply = await openSource(fresh, openedSourceCase("document"));
      expect(reply.status).toBe(200);
      expect(reply.body).toEqual({ outcome: "source_unavailable", sourceType: "document" });
      expect(fresh.documents.requestLog().length, "the store was asked").toBeGreaterThan(0);
    });
  }, 120_000);

  it.each(["email", "document"] as const)("fr_028 a %s source in duplicate mode answers what it answers with no fault", async (sourceType) => {
    await onFreshSystem(async (fresh) => {
      const entry = openedSourceCase(sourceType);
      const normal = await openSource(fresh, entry);
      expect(normal.body.outcome).toBe("opened");
      fresh.setMockFault(sourceType === "email" ? fresh.outlook.mail.runId : fresh.documents.runId, "duplicate");
      const duplicated = await openSource(fresh, entry);
      expect(duplicated.status).toBe(200);
      expect(duplicated.body).toEqual(normal.body);
    });
  }, 120_000);

  it.each(["down", "throttled", "bad_data", "slow"] as const)("fr_024 the document chooser with the documents mock %s is the retryable 503", async (fault) => {
    await onFreshSystem(async (fresh) => {
      fresh.setMockFault(fresh.documents.runId, fault);
      const reply = await listDocuments(fresh, openedSourceCase("document").seededUser);
      expect(reply.status).toBe(503);
      expect(reply.body).not.toHaveProperty("documents");
    });
  }, 120_000);

  it("fr_028 the document chooser in duplicate mode lists each document once, the same ones as with no fault", async () => {
    await onFreshSystem(async (fresh) => {
      const { seededUser } = openedSourceCase("document");
      const normal = await listDocuments(fresh, seededUser);
      expect(normal.body.documents.length).toBeGreaterThan(0);
      fresh.setMockFault(fresh.documents.runId, "duplicate");
      const duplicated = await listDocuments(fresh, seededUser);
      expect(duplicated.status).toBe(200);
      expect(duplicated.body).toEqual(normal.body);
    });
  }, 120_000);
});
