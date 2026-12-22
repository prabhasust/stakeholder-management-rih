// F-032 T017 (T-RULE-06 to T-RULE-09; FR-008, FR-009, FR-010, FR-042, FR-043, NFR-RF-01, NFR-RF-03; RS-47, RS-48): what the
// records mock lets a signed-in user do with a notification row. Every call goes to the mock with a user's own token, and
// every outcome is read back from the store itself. Expected values are the data model's (section 2), not the code's.
// The kind of a row is not judged by the store, so these tests use `position-submitted` on commitments: they are about
// who may create a row for whom, not about what the event was.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { scopeOptionOf, sensitivityOptionOf } from "../../mocks/record-store/columns";
import { notificationRowId } from "../../packages/notification-rules/event-keys";
import { sendRequest } from "../helpers/identity-mock-harness";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { sweepProfilePath } from "../support/register-doors";
import { hubUser, seedTable, userMayOpen, type SeedRow } from "../support/seed-rows";

vi.setConfig({ testTimeout: 60_000 });

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(() => { system.records.reset(); });

const NOTIFICATIONS = "srih_notifications";
const DAY_MS = 24 * 60 * 60 * 1000;

/** One call to the records mock with a token, as a user or the job would make it. */
function callMock(token: string, path: string, method = "GET", body?: unknown, headers: Record<string, string> = {}) {
  return sendRequest(Buffer.from(system.recordsMock.certificatePem), `${system.recordsMock.baseUrl}/api/data/v9.2${path}`, {
    method, headers: { authorization: `Bearer ${token}`, "content-type": "application/json", ...headers },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}
const tokenOf = (hubUserId: string): string => system.recordsMock.run.tokens[hubUserId];
/** The seeded hub users by their own ids; the run also holds a token for each alias (SEED-USER-00n), which is the same user. */
const hubUserIds = (): string[] => Object.keys(system.recordsMock.run.tokens).filter((id) => /^[0-9a-f-]{36}$/.test(id));
const rowsOfReply = <T>(reply: { json(): unknown }): T[] => (reply.json() as { value: T[] }).value;
const storedRows = (): Array<Record<string, unknown>> => system.records.readRows(NOTIFICATIONS);

interface Chosen { record: SeedRow; recipient: string; author: string; outsider: string }

/** A seeded commitment of the given scope and level, a recipient who owns it, an author who may open it, and a user who may not. */
function aCommitment(scope: string, sensitivity: string): Chosen {
  const users = hubUserIds();
  for (const record of seedTable("srih_commitments")) {
    if (record.record.scope !== scope || record.record.sensitivity !== sensitivity) continue;
    const recipient = String(record.row._srih_responsibleperson_value);
    if (!users.includes(recipient)) continue;
    const author = users.find((user) => user !== recipient && userMayOpen(user, record));
    const outsider = users.find((user) => user !== recipient && !userMayOpen(user, record));
    if (author !== undefined && outsider !== undefined) return { record, recipient, author, outsider };
  }
  throw new Error(`The seed holds no ${sensitivity} ${scope} commitment with an owner, an author and an outsider among the seeded users.`);
}

interface RowOptions { raisedBy?: string | null; recipient: string; record: SeedRow; eventKey?: string; extra?: Record<string, unknown> }

/** The body a creating user sends: references only, no `teamsAllowed`. */
function bodyOf(options: RowOptions): Record<string, unknown> {
  return {
    srih_eventkey: options.eventKey ?? `test:${options.record.id}:1`, srih_kind: "position-submitted", srih_recordtable: "commitment",
    srih_record: options.record.id, srih_recipient: options.recipient, srih_raisedby: options.raisedBy ?? null,
    srih_raisedon: new Date().toISOString(), srih_teamsstate: "pending", ...options.extra,
  };
}

function create(token: string, options: RowOptions) {
  const body = bodyOf(options);
  const id = notificationRowId(String(body.srih_eventkey), options.recipient);
  return callMock(token, `/${NOTIFICATIONS}(${id})`, "PATCH", body, { "if-none-match": "*" });
}

describe("T-RULE-06 RS-47 a user creates a row only for a record they may open and a recipient the record names", () => {
  it("fr_009 a record the caller may not open is refused and nothing is stored", async () => {
    const { record, recipient, outsider } = aCommitment("network", "general");
    const reply = await create(tokenOf(outsider), { record, recipient, raisedBy: outsider });
    expect(reply.status, reply.text).toBeGreaterThanOrEqual(400);
    expect(storedRows()).toHaveLength(0);
  });

  it("fr_009 a recipient the record does not name is refused and nothing is stored", async () => {
    const { record, author } = aCommitment("network", "general");
    const unnamed = hubUserIds().find((user) => user !== author && user !== record.row._srih_responsibleperson_value)!;
    const reply = await create(tokenOf(author), { record, recipient: unnamed, raisedBy: author });
    expect(reply.status, reply.text).toBe(400);
    expect(reply.text).toContain("RS-47");
    expect(storedRows()).toHaveLength(0);
  });

  it("fr_009 a recipient who is not a hub user is refused and nothing is stored", async () => {
    const { record, author } = aCommitment("network", "general");
    const reply = await create(tokenOf(author), { record, recipient: "00000000-0000-4000-8000-00000000dead", raisedBy: author });
    expect(reply.status, reply.text).toBe(400);
    expect(storedRows()).toHaveLength(0);
  });

  it("fr_008 a valid row is stored, and a second create of the same event and recipient is refused", async () => {
    const { record, recipient, author } = aCommitment("network", "general");
    const first = await create(tokenOf(author), { record, recipient, raisedBy: author });
    expect(first.status, first.text).toBe(204);
    expect(storedRows()).toHaveLength(1);
    const second = await create(tokenOf(author), { record, recipient, raisedBy: author });
    expect(second.status, second.text).toBe(412);
    expect(storedRows()).toHaveLength(1);
  });
});

describe("T-RULE-07 the store, not the caller, says whether Teams may be told", () => {
  it("fr_010 a caller who sends teamsAllowed is refused and nothing is stored", async () => {
    const { record, recipient, author } = aCommitment("network", "general");
    const reply = await create(tokenOf(author), { record, recipient, raisedBy: author, extra: { srih_teamsallowed: "yes" } });
    expect(reply.status, reply.text).toBe(400);
    expect(storedRows()).toHaveLength(0);
  });

  it("fr_010 a general record stores yes", async () => {
    const { record, recipient, author } = aCommitment("network", "general");
    expect((await create(tokenOf(author), { record, recipient, raisedBy: author })).status).toBe(204);
    expect(storedRows()[0]).toMatchObject({ srih_teamsallowed: "yes", srih_teamsstate: "pending" });
  });

  it("nfr_rf_01 a restricted record stores no", async () => {
    const { record, recipient, author } = aCommitment("network", "restricted");
    const reply = await create(tokenOf(author), { record, recipient, raisedBy: author });
    expect(reply.status, reply.text).toBe(204);
    expect(storedRows()[0]).toMatchObject({ srih_teamsallowed: "no" });
  });

  it("nfr_rf_01 a record in a ring-fenced scope (retail-facing, the default) stores no", async () => {
    const { record, recipient, author } = aCommitment("retail-facing", "general");
    const reply = await create(tokenOf(author), { record, recipient, raisedBy: author });
    expect(reply.status, reply.text).toBe(204);
    expect(storedRows()[0]).toMatchObject({ srih_teamsallowed: "no" });
  });

  it("fr_043 the row takes its record's scope and sensitivity, and holds references only", async () => {
    const { record, recipient, author } = aCommitment("network", "restricted");
    await create(tokenOf(author), { record, recipient, raisedBy: author });
    const stored = storedRows()[0];
    expect(stored.srih_scope).toBe(record.row.srih_scope);
    expect(stored.srih_sensitivity).toBe(record.row.srih_sensitivity);
    expect(Object.keys(stored).filter((column) => /title|name|comment|description|duedate/i.test(column))).toEqual([]);
  });
});

describe("T-RULE-08 a user raises a row in their own name only", () => {
  it("fr_042 raisedBy of someone else is refused and nothing is stored", async () => {
    const { record, recipient, author } = aCommitment("network", "general");
    const reply = await create(tokenOf(author), { record, recipient, raisedBy: recipient });
    expect(reply.status, reply.text).toBe(400);
    expect(storedRows()).toHaveLength(0);
  });

  it("fr_042 a row with no raisedBy is refused for a user (only the job raises a reminder)", async () => {
    const { record, recipient, author } = aCommitment("network", "general");
    const reply = await create(tokenOf(author), { record, recipient, raisedBy: null });
    expect(reply.status, reply.text).toBe(400);
    expect(storedRows()).toHaveLength(0);
  });
});

describe("T-RULE-09 nothing is deleted; an old row is hidden from the list, not removed; only the recipient reads and marks", () => {
  async function aStoredRow(): Promise<{ chosen: Chosen; id: string }> {
    const chosen = aCommitment("network", "general");
    const options = { record: chosen.record, recipient: chosen.recipient, raisedBy: chosen.author };
    expect((await create(tokenOf(chosen.author), options)).status).toBe(204);
    return { chosen, id: notificationRowId(String(bodyOf(options).srih_eventkey), chosen.recipient) };
  }

  it("fr_008 a user, an administrator and the job identity cannot delete a row", async () => {
    const { chosen, id } = await aStoredRow();
    const administrator = hubUserIds().find((user) => hubUser(user).roles.includes("administrator" as never));
    const callers = [tokenOf(chosen.recipient), ...(administrator === undefined ? [] : [tokenOf(administrator)]), system.recordsMock.run.notificationJobToken];
    for (const token of callers) {
      const reply = await callMock(token, `/${NOTIFICATIONS}(${id})`, "DELETE");
      expect(reply.status, reply.text).toBeGreaterThanOrEqual(400);
    }
    expect(storedRows()).toHaveLength(1);
  });

  it("fr_014 a row older than 30 days is not in the recipient's list but stays in the store", async () => {
    const chosen = aCommitment("network", "general");
    const old = { record: chosen.record, recipient: chosen.recipient, raisedBy: chosen.author, eventKey: "test:old:1", extra: { srih_raisedon: new Date(Date.now() - 31 * DAY_MS).toISOString() } };
    const fresh = { record: chosen.record, recipient: chosen.recipient, raisedBy: chosen.author, eventKey: "test:fresh:1" };
    expect((await create(tokenOf(chosen.author), old)).status).toBe(204);
    expect((await create(tokenOf(chosen.author), fresh)).status).toBe(204);
    const listed = await callMock(tokenOf(chosen.recipient), `/${NOTIFICATIONS}?$select=srih_eventkey`);
    expect(listed.status, listed.text).toBe(200);
    expect(rowsOfReply<{ srih_eventkey: string }>(listed).map((row) => row.srih_eventkey)).toEqual(["test:fresh:1"]);
    expect(storedRows()).toHaveLength(2);
  });

  it("nfr_rf_03 a user other than the recipient reads nothing, and the author does not see the row either", async () => {
    const { chosen, id } = await aStoredRow();
    for (const user of [chosen.author, chosen.outsider]) {
      expect((await callMock(tokenOf(user), `/${NOTIFICATIONS}(${id})?$select=srih_eventkey`)).status).toBe(404);
      expect(rowsOfReply(await callMock(tokenOf(user), `/${NOTIFICATIONS}?$select=srih_eventkey`))).toEqual([]);
    }
  });

  it("fr_042 the recipient changes only the read mark, once; any other column is refused", async () => {
    const { chosen, id } = await aStoredRow();
    const mark = (body: Record<string, unknown>) => callMock(tokenOf(chosen.recipient), `/${NOTIFICATIONS}(${id})`, "PATCH", body);
    const refused = await mark({ srih_teamsstate: "sent" });
    expect(refused.status, refused.text).toBe(403);
    expect(storedRows()[0].srih_teamsstate).toBe("pending");
    const first = "2026-12-18T01:00:00.000Z";
    expect((await mark({ srih_readon: first })).status).toBe(204);
    expect((await mark({ srih_readon: "2026-12-18T02:00:00.000Z" })).status).toBe(204);
    expect(storedRows()[0].srih_readon).toBe(first);
  });
});

describe("T-RULE-09 the job identity reads only the columns RS-48 lists", () => {
  it("nfr_rf_03 a list of listed columns works; any other column, or another table, is refused", async () => {
    const chosen = aCommitment("network", "general");
    await create(tokenOf(chosen.author), { record: chosen.record, recipient: chosen.recipient, raisedBy: chosen.author });
    const job = system.recordsMock.run.notificationJobToken;
    const listed = await callMock(job, `/${NOTIFICATIONS}?$select=srih_eventkey,srih_kind,srih_recordtable,srih_record,srih_recipient,srih_raisedon,srih_teamsallowed,srih_teamsstate,srih_scope,srih_sensitivity`);
    expect(listed.status, listed.text).toBe(200);
    expect(rowsOfReply(listed)).toHaveLength(1);
    for (const column of ["srih_raisedby", "srih_readon", "srih_notsentreason"]) {
      expect((await callMock(job, `/${NOTIFICATIONS}?$select=${column}`)).status, column).toBe(403);
    }
    expect((await callMock(job, `/srih_commitments?$select=srih_title`)).status).toBe(403);
  });
});

/** The job's list of its working rows, with each row's version as the store sent it. */
async function jobsRows(): Promise<Array<{ srih_notificationid: string; "@odata.etag": string; srih_teamsstate: string }>> {
  const listed = await callMock(system.recordsMock.run.notificationJobToken, `/${NOTIFICATIONS}?$select=srih_teamsstate`);
  expect(listed.status, listed.text).toBe(200);
  return rowsOfReply(listed);
}

/** Raises one pending row on a record of the given class and returns the chosen people and the row's id. */
async function aPendingRow(scope = "network", sensitivity = "general"): Promise<{ chosen: Chosen; id: string }> {
  const chosen = aCommitment(scope, sensitivity);
  const options = { record: chosen.record, recipient: chosen.recipient, raisedBy: chosen.author };
  expect((await create(tokenOf(chosen.author), options)).status).toBe(204);
  return { chosen, id: notificationRowId(String(bodyOf(options).srih_eventkey), chosen.recipient) };
}

describe("T-RULE-09 RS-49 the job changes the delivery state only by a conditional claim with the row's version", () => {
  const job = (): string => system.recordsMock.run.notificationJobToken;
  const claim = (id: string, version: string | undefined, body: Record<string, unknown>) =>
    callMock(job(), `/${NOTIFICATIONS}(${id})`, "PATCH", body, version === undefined ? {} : { "if-match": version });

  it("fr_043 pending to sending to sent works once; the same version used again is refused 412 and changes nothing", async () => {
    const { id } = await aPendingRow();
    const [row] = await jobsRows();
    expect((await claim(id, row["@odata.etag"], { srih_teamsstate: "sending" })).status).toBe(204);
    const again = await claim(id, row["@odata.etag"], { srih_teamsstate: "sending" });
    expect(again.status, again.text).toBe(412);
    const [claimed] = await jobsRows();
    expect(claimed.srih_teamsstate).toBe("sending");
    const sent = await claim(id, claimed["@odata.etag"], { srih_teamsstate: "sent", srih_teamssenton: new Date().toISOString() });
    expect(sent.status, sent.text).toBe(204);
    expect(storedRows()[0]).toMatchObject({ srih_teamsstate: "sent" });
    expect(await jobsRows()).toEqual([]);
  });

  it("fr_043 a claim with no version, a move that is not listed, or a column that is not a delivery column is refused", async () => {
    const { id } = await aPendingRow();
    const [row] = await jobsRows();
    expect((await claim(id, undefined, { srih_teamsstate: "sending" })).status).toBe(400);
    expect((await claim(id, row["@odata.etag"], { srih_teamsstate: "sent" })).status).toBe(409);
    expect((await claim(id, row["@odata.etag"], { srih_readon: new Date().toISOString() })).status).toBe(403);
    expect((await claim(id, row["@odata.etag"], { srih_teamsallowed: "yes" })).status).toBe(403);
    expect(storedRows()[0]).toMatchObject({ srih_teamsstate: "pending", srih_teamsallowed: "yes" });
  });

  it("nfr_rf_01 a row that Teams may not be told about cannot be claimed as sending", async () => {
    const { id } = await aPendingRow("network", "restricted");
    const [row] = await jobsRows();
    const reply = await claim(id, row["@odata.etag"], { srih_teamsstate: "sending" });
    expect(reply.status, reply.text).toBe(409);
    expect((await claim(id, row["@odata.etag"], { srih_teamsstate: "not-sent", srih_notsentreason: "teams-not-allowed" })).status).toBe(204);
  });
});

describe("T-RULE-06 RS-47 the job raises commitment reminders only, with no raising user", () => {
  const job = (): string => system.recordsMock.run.notificationJobToken;
  const raise = (chosen: Chosen, extra: Record<string, unknown>, eventKey = "reminder:test:2026-12-18") => {
    const id = notificationRowId(eventKey, chosen.recipient);
    return callMock(job(), `/${NOTIFICATIONS}(${id})`, "PATCH", {
      srih_eventkey: eventKey, srih_kind: "commitment-reminder", srih_recordtable: "commitment", srih_record: chosen.record.id,
      srih_recipient: chosen.recipient, srih_raisedby: null, srih_raisedon: new Date().toISOString(), srih_teamsstate: "pending", ...extra,
    }, { "if-none-match": "*" });
  };

  it("fr_008 a reminder for a named recipient is stored once, with the teamsAllowed the store works out", async () => {
    const chosen = aCommitment("network", "general");
    expect((await raise(chosen, {})).status).toBe(204);
    expect((await raise(chosen, {})).status).toBe(412);
    expect(storedRows()).toHaveLength(1);
    expect(storedRows()[0]).toMatchObject({ srih_kind: "commitment-reminder", srih_raisedby: null, srih_teamsallowed: "yes" });
  });

  it("fr_043 another kind, a raising user, a supplied teamsAllowed or an unnamed recipient is refused and nothing is stored", async () => {
    const chosen = aCommitment("network", "general");
    expect((await raise(chosen, { srih_kind: "position-submitted" })).status).toBe(403);
    expect((await raise(chosen, { srih_raisedby: chosen.author }, "reminder:test:2")).status).toBe(403);
    expect((await raise(chosen, { srih_teamsallowed: "yes" }, "reminder:test:3")).status).toBe(400);
    expect((await raise({ ...chosen, recipient: chosen.outsider }, {}, "reminder:test:4")).status).toBe(400);
    expect(storedRows()).toHaveLength(0);
  });
});

describe("T-RULE-09 RS-51 a user's Teams choices are their own; the job reads three columns of the recipients it works on", () => {
  const hubWide = (): Record<string, number> => ({ srih_scope: scopeOptionOf("hub-wide") as number, srih_sensitivity: sensitivityOptionOf("general") as number });
  const choice = (user: string, kind: string, id = randomUUID()) => callMock(tokenOf(user), `/srih_notificationchoices(${id})`, "PATCH",
    { srih_user: user, srih_kind: kind, srih_teams: false, srih_changedon: new Date().toISOString(), ...hubWide() }, { "if-none-match": "*" });

  it("fr_016 a user saves their own choice, and reads it back; another user sees nothing", async () => {
    const [first, second] = hubUserIds();
    expect((await choice(first, "commitment-reminder")).status).toBe(204);
    const own = rowsOfReply<{ srih_kind: string }>(await callMock(tokenOf(first), "/srih_notificationchoices?$select=srih_kind"));
    expect(own.map((row) => row.srih_kind)).toEqual(["commitment-reminder"]);
    expect(rowsOfReply(await callMock(tokenOf(second), "/srih_notificationchoices?$select=srih_kind"))).toEqual([]);
  });

  it("fr_016 a choice in another user's name is refused, and risk-escalated is not a kind a user can choose", async () => {
    const [first, second] = hubUserIds();
    const inAnotherName = await callMock(tokenOf(first), `/srih_notificationchoices(${randomUUID()})`, "PATCH",
      { srih_user: second, srih_kind: "owner-changed", srih_teams: true, srih_changedon: new Date().toISOString(), ...hubWide() }, { "if-none-match": "*" });
    expect(inAnotherName.status, inAnotherName.text).toBe(404);
    expect((await choice(first, "risk-escalated")).status).toBe(400);
    expect(system.records.readRows("srih_notificationchoices")).toHaveLength(0);
  });

  it("nfr_rf_03 the job reads user, kind and teams of a recipient it is working on, and nothing else", async () => {
    const { chosen } = await aPendingRow();
    expect((await choice(chosen.recipient, "position-submitted")).status).toBe(204);
    const elsewhere = hubUserIds().find((user) => user !== chosen.recipient)!;
    expect((await choice(elsewhere, "position-submitted")).status).toBe(204);
    const job = system.recordsMock.run.notificationJobToken;
    const seen = rowsOfReply<{ srih_user: string; srih_teams: boolean }>(await callMock(job, "/srih_notificationchoices?$select=srih_user,srih_kind,srih_teams"));
    expect(seen.map((row) => row.srih_user)).toEqual([chosen.recipient]);
    expect((await callMock(job, "/srih_notificationchoices?$select=srih_changedon")).status).toBe(403);
    expect((await callMock(job, "/srih_notificationchoices?$select=srih_user&$filter=srih_changedon ne null")).status).toBe(403);
  });
});
