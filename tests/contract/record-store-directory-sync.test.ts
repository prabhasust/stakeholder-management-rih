// T003 part C (TS-32 store part; FR-023, NFR-SEC-A11, SIM-CON-06; CR-F014-01 C, RS-18, ADR-F014-03, T-09): the
// directory sync writes internal people and nothing else. Its one operation is an upsert of a contact by `hubUser`:
// the first write creates the person with the fixed values of data-model §2, later writes change directory fields
// only, and a write that changes nothing adds no history entry. Everything else it might try is refused with nothing
// changed, and a user's token cannot present it.
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import {
  createServiceCallContext, type DirectorySyncCallContext, type InternalPersonFields, type ServiceCallContext,
} from "../../connectors/record-store/port";
import { listSeededUsers } from "../../mocks/shared/persona";
import { API } from "../support/records-mock-client";
import {
  LEAD, newId, requestContextWith, seededExternalPerson, seededOrganisation, startRegisterStoreHarness,
  type RegisterStoreHarness,
} from "../support/register-store-harness";

let harness: RegisterStoreHarness;
beforeAll(async () => { harness = await startRegisterStoreHarness(); });
afterAll(async () => { await harness.close(); });
beforeEach(() => { harness.running.mock.resetRun(harness.running.run.runId); });

/** A seeded hub user with no internal person yet: the sync's first write for them is a create. */
function hubUserWithoutPerson(): string {
  const paired = new Set(harness.running.mock.readRows(harness.running.run.runId, "contacts").map((row) => row._srih_hubuser_value));
  const user = listSeededUsers().find((candidate) => !paired.has(candidate.personaId));
  if (!user) throw new Error("Every seeded hub user already has an internal person.");
  return user.personaId;
}

/** The directory fields of a hub user's internal person, taken from a seeded person's own values. */
function directoryFieldsFor(hubUser: string): InternalPersonFields {
  const seeded = seededExternalPerson().mockSeedForm;
  return {
    hubUser, givenName: String(seeded.firstname), familyName: String(seeded.lastname),
    positionTitle: String(seeded.jobtitle ?? "Synthetic position"), branch: "Synthetic Branch",
  };
}

function internalPersonOf(hubUser: string): Record<string, unknown> | undefined {
  return harness.running.mock.readRows(harness.running.run.runId, "contacts").find((row) => row._srih_hubuser_value === hubUser);
}

describe("TS-32 the directory sync upserts internal people by hubUser", () => {
  it("fr_023 creates once with the fixed values, then changes directory fields only", async () => {
    const hubUser = hubUserWithoutPerson();
    const first = await harness.connector.writeInternalPerson(harness.directorySync(), directoryFieldsFor(hubUser));
    expect(first.status).toBe("success");
    const created = internalPersonOf(hubUser);
    expect(created).toMatchObject({
      srih_persontype: "internal", srih_source: "directory", srih_verified: true, _srih_responsibleperson_value: hubUser, lastname: directoryFieldsFor(hubUser).familyName,
    });
    const historyAfterCreate = harness.running.mock.auditActions(harness.running.run.runId, String(created?.contactid));

    const retitled = await harness.connector.writeInternalPerson(harness.directorySync(), { ...directoryFieldsFor(hubUser), positionTitle: "Synthetic Director" });
    expect(retitled.status).toBe("success");
    const people = harness.running.mock.readRows(harness.running.run.runId, "contacts").filter((row) => row._srih_hubuser_value === hubUser);
    expect(people).toHaveLength(1);
    expect(people[0]).toMatchObject({ jobtitle: "Synthetic Director", srih_scope: created?.srih_scope, srih_sensitivity: created?.srih_sensitivity });
    expect(harness.running.mock.auditActions(harness.running.run.runId, String(created?.contactid))).toEqual([...historyAfterCreate, "change"]);
  });

  it("fr_023 a write that changes nothing adds no history entry and keeps the version", async () => {
    const hubUser = hubUserWithoutPerson();
    const fields = directoryFieldsFor(hubUser);
    expect((await harness.connector.writeInternalPerson(harness.directorySync(), fields)).status).toBe("success");
    const id = String(internalPersonOf(hubUser)?.contactid);
    const before = harness.running.mock.auditActions(harness.running.run.runId, id);
    const first = await harness.connector.writeInternalPerson(harness.directorySync(), fields);
    const second = await harness.connector.writeInternalPerson(harness.directorySync(), fields);
    expect(first.status === "success" && second.status === "success" && first.value.version === second.value.version).toBe(true);
    expect(harness.running.mock.auditActions(harness.running.run.runId, id)).toEqual(before);
  });
});

describe("TS-32 RS-18 refuses everything else the directory sync might try, with nothing changed", () => {
  const syncToken = (): string => harness.running.run.directorySyncToken;
  const person = seededExternalPerson().mockSeedForm;
  const organisation = seededOrganisation().mockSeedForm;

  const forbidden: Array<[string, string, string, () => object | undefined, Record<string, string>?]> = [
    ["a read of a person", "GET", `${API}/contacts(${String(person.contactid)})?$select=contactid`, () => undefined],
    ["a list", "GET", `${API}/contacts?$select=contactid`, () => undefined],
    ["a search", "POST", "/api/search/v2.0/query", () => ({ search: "a", entities: JSON.stringify(["contact"]) })],
    ["a history read", "GET", `${API}/audits?$filter=_objectid_value eq ${String(person.contactid)}&$select=auditid`, () => undefined],
    ["a change to an external person", "PATCH", `${API}/contacts(${String(person.contactid)})`, () => ({ jobtitle: "Never saved" }), { "If-Match": "*" }],
    ["an organisation create", "PATCH", `${API}/accounts(${newId()})`, () => ({ name: "Never saved", srih_scope: organisation.srih_scope, srih_sensitivity: organisation.srih_sensitivity }), { "If-None-Match": "*" }],
    ["an assignment create", "PATCH", `${API}/srih_relationshipassignments(${newId()})`, () => ({ srih_assignmenttype: "secondary" }), { "If-None-Match": "*" }],
    ["a link create", "PATCH", `${API}/srih_links(${newId()})`, () => ({ srih_linktype: "attended" }), { "If-None-Match": "*" }],
    ["an archive", "PATCH", `${API}/contacts(${String(person.contactid)})`, () => ({ statecode: 1 }), { "If-Match": "*" }],
    ["a delete", "DELETE", `${API}/contacts(${String(person.contactid)})`, () => undefined],
    ["a change set", "POST", `${API}/$batch`, () => ({ requests: [] })],
  ];

  it.each(forbidden)("t_09 %s is 403", async (_name, method, path, body, headers) => {
    const before = harness.running.mock.readRows(harness.running.run.runId, "contacts").length;
    const reply = await harness.running.call(undefined, method, path, { credential: syncToken(), body: body(), headers });
    expect(reply.status).toBe(403);
    expect(harness.running.mock.readRows(harness.running.run.runId, "contacts")).toHaveLength(before);
  });

  it("t_09 an upsert creating an external person, or with another scope, level or responsible person, is 403", async () => {
    const hubUser = hubUserWithoutPerson();
    const upsert = `${API}/contacts(srih_hubuser=${hubUser})`;
    const fixed = { lastname: "Synthetic", srih_persontype: "internal", srih_source: "directory", srih_verified: true, "srih_responsibleperson@odata.bind": `/systemusers(${hubUser})`, "srih_hubuser@odata.bind": `/systemusers(${hubUser})`, srih_scope: 100000003, srih_sensitivity: 100000000 };
    const wrong = [
      { ...fixed, srih_persontype: "external" }, { ...fixed, srih_scope: 100000000 }, { ...fixed, srih_sensitivity: 100000002 },
      { ...fixed, "srih_responsibleperson@odata.bind": `/systemusers(${newId()})` }, { ...fixed, "parentcustomerid_account@odata.bind": `/accounts(${String(organisation.accountid)})` },
    ];
    for (const body of wrong) {
      const reply = await harness.running.call(undefined, "PATCH", upsert, { credential: syncToken(), body, headers: { "If-None-Match": "*" } });
      expect(reply.status, JSON.stringify(body)).toBe(403);
    }
    expect(internalPersonOf(hubUser)).toBeUndefined();
  });

  it("t_09 a later write naming scope, level, type, pair or responsible person is 403 and changes nothing", async () => {
    const hubUser = hubUserWithoutPerson();
    expect((await harness.connector.writeInternalPerson(harness.directorySync(), directoryFieldsFor(hubUser))).status).toBe("success");
    const before = { ...internalPersonOf(hubUser) };
    const upsert = `${API}/contacts(srih_hubuser=${hubUser})`;
    const changes = [
      { srih_scope: 100000000 }, { srih_sensitivity: 100000002 }, { srih_persontype: "external" },
      { "srih_hubuser@odata.bind": `/systemusers(${newId()})` }, { "srih_responsibleperson@odata.bind": `/systemusers(${newId()})` },
    ];
    for (const body of changes) {
      const reply = await harness.running.call(undefined, "PATCH", upsert, { credential: syncToken(), body, headers: { "If-Match": "*" } });
      expect(reply.status, JSON.stringify(body)).toBe(403);
    }
    expect(internalPersonOf(hubUser)).toEqual(before);
  });

  it("t_09 a user token on the upsert route is 403, and the sync's token on a user route is 403", async () => {
    const hubUser = hubUserWithoutPerson();
    const asUser = await harness.running.call(LEAD, "PATCH", `${API}/contacts(srih_hubuser=${hubUser})`, { body: { lastname: "Synthetic" }, headers: { "If-None-Match": "*" } });
    expect(asUser.status).toBe(403);
    expect(internalPersonOf(hubUser)).toBeUndefined();
  });

  it("t_09 a static mock token that the run did not issue cannot present records-directory-sync", async () => {
    const hubUser = hubUserWithoutPerson();
    const reply = await harness.running.call(undefined, "PATCH", `${API}/contacts(srih_hubuser=${hubUser})`, {
      credential: "MOCK-TOKEN-records-directory-sync", body: { lastname: "Synthetic" }, headers: { "If-None-Match": "*" },
    });
    expect(reply.status).toBe(401);
  });
});

describe("TS-32 each context reaches only its own operations", () => {
  it("t_09 a ServiceCallContext cannot call writeInternalPerson, and a DirectorySyncCallContext cannot append an access-log entry", async () => {
    const service: ServiceCallContext = createServiceCallContext("records-service", harness.running.run.serviceToken, requestContextWith());
    const directorySync: DirectorySyncCallContext = harness.directorySync();
    // @ts-expect-error a ServiceCallContext is not a DirectorySyncCallContext
    const asSync = await harness.connector.writeInternalPerson(service, directoryFieldsFor(hubUserWithoutPerson()));
    expect(asSync.status === "failure" && asSync.error.category).toBe("not_allowed");
    // @ts-expect-error a DirectorySyncCallContext is not a ServiceCallContext
    const asService = await harness.connector.appendAccessLogEntry(directorySync, { id: newId(), action: "read", recordTable: "person", recordId: newId(), requestId: newId(), userId: newId() });
    expect(asService.status === "failure" && asService.error.category).toBe("not_allowed");
  });

  it("t_09 a user's CallContext cannot call writeInternalPerson", async () => {
    // @ts-expect-error a user's CallContext is not a DirectorySyncCallContext
    const result = await harness.connector.writeInternalPerson(harness.as(LEAD), directoryFieldsFor(hubUserWithoutPerson()));
    expect(result.status === "failure" && result.error.category).toBe("not_allowed");
  });
});
