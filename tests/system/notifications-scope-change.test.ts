// F-032 T023 (T-HOOK-01; FR-046, FR-010, RS-50): a scope change made through the started backend's
// `AccessControlledRecords.changeScopeAndSensitivity` (the port F-049's door will call) reaches the notifications of the
// record in the same step. Every row of the record that is pending, held-aside or outcome-unknown becomes `teamsAllowed` `no`
// with the record's new scope and sensitivity; a sent row is left as it was; and nothing turns a `no` back into `yes`.
// The HTTP route is F-049's (T-HOOK-02), so this test calls the port the way the route will.
import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { CallContext } from "../../connectors/record-store/port";
import { createRequestContext } from "../../connectors/shared/request-context";
import { notificationRowId } from "../../packages/notification-rules/event-keys";
import { sendRequest } from "../helpers/identity-mock-harness";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { sweepProfilePath } from "../support/register-doors";
import { hubUser, seedTable, userMayOpen, type SeedRow } from "../support/seed-rows";

vi.setConfig({ testTimeout: 120_000 });

let system: StartedSystem;
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);
beforeEach(() => { system.records.reset(); });

const NOTIFICATIONS = "srih_notifications";
const hubUserIds = (): string[] => Object.keys(system.recordsMock.run.tokens).filter((id) => /^[0-9a-f-]{36}$/.test(id));

function callMock(token: string, path: string, method: string, body: unknown, headers: Record<string, string> = {}) {
  return sendRequest(Buffer.from(system.recordsMock.certificatePem), `${system.recordsMock.baseUrl}/api/data/v9.2${path}`, {
    method, headers: { authorization: `Bearer ${token}`, "content-type": "application/json", ...headers }, body: JSON.stringify(body),
  });
}

interface Setup { record: SeedRow; recipient: string; author: string; lead: string }

/** A general network commitment with an owner who is a seeded hub user, an author who may open it, and a lead who may change it. */
function aGeneralNetworkCommitment(): Setup {
  const users = hubUserIds();
  const lead = users.find((user) => {
    const entry = hubUser(user);
    return entry.groupIds.length > 0 && entry.scopes.includes("network") && entry.clearance.network === "restricted" && entry.roles.includes("se_lead" as never);
  });
  if (lead === undefined) throw new Error("No seeded S&E lead is cleared to restricted in Network.");
  for (const record of seedTable("srih_commitments")) {
    if (record.record.scope !== "network" || record.record.sensitivity !== "general") continue;
    const recipient = String(record.row._srih_responsibleperson_value);
    const author = users.find((user) => user !== recipient && userMayOpen(user, record));
    if (users.includes(recipient) && author !== undefined && userMayOpen(lead, record)) return { record, recipient, author, lead };
  }
  throw new Error("The seed holds no general Network commitment this test can use.");
}

/** Creates one pending row for the record as the author, through the mock's own door, and returns its id. */
async function raise(setup: Setup, eventKey: string): Promise<string> {
  const id = notificationRowId(eventKey, setup.recipient);
  const reply = await callMock(system.recordsMock.run.tokens[setup.author], `/${NOTIFICATIONS}(${id})`, "PATCH", {
    srih_eventkey: eventKey, srih_kind: "position-submitted", srih_recordtable: "commitment", srih_record: setup.record.id,
    srih_recipient: setup.recipient, srih_raisedby: setup.author, srih_raisedon: new Date().toISOString(), srih_teamsstate: "pending",
  }, { "if-none-match": "*" });
  expect(reply.status, reply.text).toBe(204);
  return id;
}

/** One scope change through the backend's port, as the lead. */
async function changeLevel(setup: Setup, sensitivity: "general" | "sensitive" | "restricted") {
  const { access } = system.backendParts();
  const lead = hubUser(setup.lead);
  const token = access.storeTokenFor({ oid: lead.hubUserId, groups: lead.groupIds } as never);
  if (token === undefined || access.scopeChanges === undefined) throw new Error("The started system has no store token or scope-change port.");
  const version = system.records.readVersion("srih_commitments", setup.record.id);
  if (version === undefined) throw new Error("The records mock has no such commitment.");
  const context: CallContext = { identity: { kind: "signed-in", reference: lead.hubUserId }, userToken: token, requestContext: createRequestContext() };
  return access.scopeChanges.changeScopeAndSensitivity(context, "commitment", setup.record.id, version, { scope: "network", sensitivity }, { requestId: randomUUID() });
}

const stored = (id: string) => system.records.readRow(NOTIFICATIONS, id) as Record<string, unknown>;

describe("T-HOOK-01 RS-50 a scope change reaches the record's open notifications in the same step", () => {
  it("fr_046 pending, held-aside and outcome-unknown rows become no with the new scope and level; a sent row is unchanged", async () => {
    const setup = aGeneralNetworkCommitment();
    const ids = { pending: await raise(setup, "hook:1"), held: await raise(setup, "hook:2"), unknown: await raise(setup, "hook:3"), sent: await raise(setup, "hook:4") };
    system.records.changeRow(NOTIFICATIONS, ids.held, { srih_teamsstate: "held-aside" });
    system.records.changeRow(NOTIFICATIONS, ids.unknown, { srih_teamsstate: "outcome-unknown" });
    system.records.changeRow(NOTIFICATIONS, ids.sent, { srih_teamsstate: "sent", srih_teamssenton: new Date().toISOString() });
    for (const id of Object.values(ids)) expect(stored(id).srih_teamsallowed).toBe("yes");
    const before = { ...stored(ids.sent) };

    const result = await changeLevel(setup, "sensitive");
    expect(result.status, JSON.stringify(result)).toBe("success");

    const recordNow = system.records.readRow("srih_commitments", setup.record.id) as Record<string, unknown>;
    for (const id of [ids.pending, ids.held, ids.unknown]) {
      expect(stored(id), id).toMatchObject({ srih_teamsallowed: "no", srih_scope: recordNow.srih_scope, srih_sensitivity: recordNow.srih_sensitivity });
    }
    expect(stored(ids.sent)).toEqual(before);
    expect(stored(ids.sent).srih_teamsallowed).toBe("yes");
  });

  it("t_01 a no never returns to yes: a second change to general leaves the rows no, and the job's claim of one is refused", async () => {
    const setup = aGeneralNetworkCommitment();
    const id = await raise(setup, "hook:5");
    expect((await changeLevel(setup, "sensitive")).status).toBe("success");
    expect((await changeLevel(setup, "general")).status).toBe("success");
    expect(stored(id).srih_teamsallowed).toBe("no");
    const version = system.records.readVersion(NOTIFICATIONS, id) as string;
    const claim = await callMock(system.recordsMock.run.notificationJobToken, `/${NOTIFICATIONS}(${id})`, "PATCH", { srih_teamsstate: "sending" }, { "if-match": version });
    expect(claim.status, claim.text).toBe(409);
    expect(stored(id).srih_teamsstate).toBe("pending");
  });

  it("fr_046 a change of another record leaves this record's notifications as they were", async () => {
    const setup = aGeneralNetworkCommitment();
    const id = await raise(setup, "hook:6");
    const other = seedTable("srih_commitments").find((candidate) => candidate.id !== setup.record.id && candidate.record.scope === "network" && candidate.record.sensitivity === "general" && userMayOpen(setup.lead, candidate));
    expect(other, "the seed holds a second general Network commitment").toBeDefined();
    const version = system.records.readVersion("srih_commitments", other!.id) as string;
    const { access } = system.backendParts();
    const lead = hubUser(setup.lead);
    const token = access.storeTokenFor({ oid: lead.hubUserId, groups: lead.groupIds } as never) as string;
    const context: CallContext = { identity: { kind: "signed-in", reference: lead.hubUserId }, userToken: token, requestContext: createRequestContext() };
    const result = await access.scopeChanges!.changeScopeAndSensitivity(context, "commitment", other!.id, version, { scope: "network", sensitivity: "sensitive" }, { requestId: randomUUID() });
    expect(result.status).toBe("success");
    expect(stored(id)).toMatchObject({ srih_teamsallowed: "yes", srih_teamsstate: "pending" });
  });
});
