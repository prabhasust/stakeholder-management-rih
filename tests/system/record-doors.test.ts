// T016 (TS-10, TS-11, TS-13 door part, TS-15; FR-008 to FR-013, FR-019, FR-020, FR-032, FS-ACC-01, -03, -04, -05,
// -08): F-013's three read doors on the started system, called as each seeded user, compared with the framework answer
// key. The key is compared, never computed here: page by page in the default order, each sortable field's order, the
// planned search terms, and the records a user may not open. Also: only the fields asked for come back, a masked
// field is null and named, a restricted read writes exactly one access-log entry and fails closed when the log cannot
// be written, and a role-step refusal is 403 and logged.
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { RecordStoreConnector } from "../../connectors/record-store/record-store-connector";
import { DEFAULT_CONNECTOR_SETTINGS } from "../../connectors/record-store/settings";
import { seededUsers } from "../../data/synthetic/seeded-users";
import { frameworkKey, pageIds, provingList, userWithMaskedFields } from "../helpers/framework-key";
import {
  allListPages, contractErrors, listDoor, recordDoor, searchDoor, userWithoutColumnProfile, type RecordView,
} from "../helpers/record-doors";
import { startSystem, type StartedSystem } from "../helpers/started-system";
import { sweepProfilePath } from "../support/register-doors";

/** The columns each proving list shows: the fields the door is asked for (FR-008). */
const LIST_COLUMNS: Record<string, string[]> = { issue: ["title", "status"], commitment: ["title", "dueDate"] };

let system: StartedSystem;
// This file reads every page for every seeded user, so it sat a few requests under the default limit of 120 a minute;
// F-050's pack growth (19 to 23 page calls) tipped it over. It tests access, not the rate limit (the register tests
// do that), so it runs under the raised test-only profile the register sweeps already use. The limiter is unchanged.
beforeAll(async () => { system = await startSystem({ profilePath: sweepProfilePath(), write: () => undefined }); }, 120_000);
afterAll(async () => { await system?.stop(); }, 60_000);

const ids = (records: readonly RecordView[]) => records.map((record) => record.id);
const tokens = new Map<string, string>();
async function tokenOf(user: string): Promise<string> {
  if (!tokens.has(user)) tokens.set(user, await system.tokenFor(user));
  return tokens.get(user) as string;
}

/** The connector as one seeded user, straight to the records mock: for test set-up only, never for an assertion. */
function storeAs(hubUserId: string) {
  const connector = new RecordStoreConnector({
    ...DEFAULT_CONNECTOR_SETTINGS, baseUrl: system.recordsMock.baseUrl, caCertificatePem: system.recordsMock.certificatePem,
  });
  const context = {
    identity: { kind: "signed-in" as const, reference: hubUserId },
    userToken: system.recordsMock.run.tokens[hubUserId], requestContext: { requestIdentifier: crypto.randomUUID() },
  };
  return { connector, context };
}

describe("TS-10 the list door gives each user the answer key's pages", () => {
  it("fr_009 every page's ids and order equal the answer key at 25 a page, for every seeded user and proving list", async () => {
    for (const list of frameworkKey().lists) {
      for (const entry of list.users) {
        const pages = await allListPages(system, await tokenOf(entry.user), list.table, { fields: LIST_COLUMNS[list.table] });
        const expectedPages = Math.max(1, Math.ceil(entry.visible.length / frameworkKey().pageSize));
        expect(pages.length, `${list.table} ${entry.user}`).toBe(expectedPages);
        pages.forEach((page, index) => expect(ids(page), `${list.table} ${entry.user} page ${index + 1}`).toEqual(pageIds(entry, index + 1)));
      }
    }
  }, 300_000);

  it("fr_008 the keys of every returned record's fields are exactly the fields asked for, and the page matches the contract", async () => {
    const entry = frameworkKey().lists[0].users[0];
    const reply = await listDoor(system, await tokenOf(entry.user), "issue", { fields: ["title", "status"] });
    expect(reply.status).toBe(200);
    expect(contractErrors("RecordPage", reply.body)).toEqual([]);
    for (const record of reply.body.records as RecordView[]) expect(Object.keys(record.fields).sort()).toEqual(["status", "title"]);
    expect(reply.text).not.toMatch(/"scope"/);
  });

  it("fr_009 with the records.listPageSize setting row at 10, a list request without pageSize returns 10 records", async () => {
    const administrator = seededUsers().find((user) => user.roles.includes("hub_administrator"))!;
    const { connector, context } = storeAs(administrator.hubUserId);
    const rows = await connector.listRecords(context, "setting", { where: { key: "records.listPageSize" }, fields: ["key", "value"] });
    if (rows.status !== "success") throw new Error(`could not read the setting row: ${JSON.stringify(rows)}`);
    const row = rows.value.records[0];
    const changed = await connector.updateRecord(context, "setting", row.id, row.version, { value: "10" });
    expect(changed.status).toBe("success");
    try {
      const busiest = [...frameworkKey().lists[0].users].sort((a, b) => b.visible.length - a.visible.length)[0];
      const reply = await listDoor(system, await tokenOf(busiest.user), "issue", { fields: ["title"] });
      expect(reply.status).toBe(200);
      expect(reply.body.pageSize).toBe(10);
      expect(ids(reply.body.records)).toEqual(busiest.visible.slice(0, 10).map((row) => row.id));
    } finally {
      system.records.reset();
    }
  });
});

describe("TS-11 sort follows the answer key's sortedBy, compared and never computed", () => {
  it("fr_010 each sortable field and direction gives the answer key's order for every seeded user", async () => {
    for (const list of frameworkKey().lists) {
      for (const entry of list.users) {
        for (const sorted of entry.sortedBy) {
          const pages = await allListPages(system, await tokenOf(entry.user), list.table, {
            fields: LIST_COLUMNS[list.table], sort: sorted.field, order: sorted.order, pageSize: 100,
          });
          expect(ids(pages.flat()), `${list.table} ${entry.user} ${sorted.field} ${sorted.order}`).toEqual(sorted.ids);
        }
      }
    }
  }, 300_000);

  it("fr_010 a sort or a filter on a field hidden from the caller is refused 400 naming the field", async () => {
    const noProfile = userWithoutColumnProfile();
    const token = await tokenOf(noProfile.hubUserId);
    const sorted = await listDoor(system, token, "interaction", { fields: ["subject"], sort: "sentiment" });
    expect(sorted.status).toBe(400);
    expect(sorted.body).toMatchObject({ type: "urn:srih:problem:bad_request", field: "sentiment" });
    const filtered = await listDoor(system, token, "interaction", { fields: ["subject"], filter: { sentiment: "positive" } });
    expect(filtered.status).toBe(400);
    expect(filtered.body).toMatchObject({ type: "urn:srih:problem:bad_request", field: "sentiment" });
  });
});

describe("TS-13 search inside one table gives the answer key's hits", () => {
  it("fr_012 each planned term returns the user's searchHits; a hidden-only term gives count 0 and no nextCursor", async () => {
    const key = frameworkKey();
    for (const term of key.searchTerms) {
      const list = key.lists.find((candidate) => candidate.table === term.table)!;
      for (const entry of list.users) {
        const reply = await searchDoor(system, await tokenOf(entry.user), term.table, { keyword: term.term, fields: ["title"], pageSize: 100 });
        expect(reply.status, `${term.termId} ${entry.user}`).toBe(200);
        expect(contractErrors("SearchPage", reply.body)).toEqual([]);
        expect(ids(reply.body.records), `${term.termId} ${entry.user}`).toEqual(entry.searchHits[term.termId]);
        expect(reply.body.count).toBe(entry.searchHits[term.termId].length);
        if (term.matchesOnlyHiddenFor.includes(entry.user)) {
          expect(reply.body.count).toBe(0);
          expect(reply.body.nextCursor).toBeUndefined();
        }
      }
    }
  }, 300_000);

  it("fr_012 quotes and wildcards are matched as plain text", async () => {
    const key = frameworkKey();
    const quoted = key.searchTerms.find((term) => term.term.includes("\""))!;
    const wildcard = key.searchTerms.find((term) => term.term.includes("*"))!;
    for (const term of [quoted, wildcard]) {
      const entry = key.lists.find((list) => list.table === term.table)!.users[0];
      const reply = await searchDoor(system, await tokenOf(entry.user), term.table, { keyword: term.term, fields: ["title"], pageSize: 100 });
      expect(ids(reply.body.records)).toEqual(entry.searchHits[term.termId]);
    }
  });

  it("fr_032 an opinion field asked through search is refused 400 naming fields, even for a user who may see it, and nothing is returned", async () => {
    // PR feedback 1 B4, CR-F013-05: F-006's search logs no opinion-field read, so the search door never returns one.
    const withProfile = seededUsers().find((user) => user.holdsColumnProfile && user.roles.some((role) => role !== "hub_administrator"))!;
    const token = await tokenOf(withProfile.hubUserId);
    const subject = await listDoor(system, token, "interaction", { fields: ["subject", "notes"], pageSize: 1 });
    expect(subject.status).toBe(200);
    const record = (subject.body.records as RecordView[])[0];
    expect(record.maskedFields, "the user may see the opinion field on a list or record page").not.toContain("notes");
    for (const opinionField of ["notes", "stakeholderViews", "sentiment"]) {
      const reply = await searchDoor(system, token, "interaction", { keyword: String(record.displayName).slice(0, 40), fields: ["subject", opinionField] });
      expect(reply.status, opinionField).toBe(400);
      expect(reply.body, opinionField).toMatchObject({ type: "urn:srih:problem:bad_request", field: "fields" });
      expect(reply.body.records, opinionField).toBeUndefined();
      const storeCalls = system.records.requestLog().filter((entry) => entry.requestIdentifier === reply.requestId);
      expect(storeCalls, opinionField).toEqual([]);
    }
  });

  it("fr_032 each hit's fields are exactly the fields asked for", async () => {
    const term = frameworkKey().searchTerms[1];
    const entry = frameworkKey().lists.find((list) => list.table === term.table)!.users[0];
    const reply = await searchDoor(system, await tokenOf(entry.user), term.table, { keyword: term.term, fields: ["status"] });
    for (const record of reply.body.records as RecordView[]) expect(Object.keys(record.fields)).toEqual(["status"]);
  });
});

describe("TS-19, TS-20 one record by id: masked fields, refused equals missing", () => {
  it("fr_019 for the key's user without the column profile, each masked field asked for is null and named, as the key says", async () => {
    // B7: compared with the framework answer key, never with hand-typed field names.
    const entry = userWithMaskedFields("issue");
    const token = await tokenOf(entry.user);
    const asked = ["title", ...entry.maskedFields];
    const listed = await listDoor(system, token, "issue", { fields: asked, pageSize: 25 });
    expect(listed.status, JSON.stringify(listed.body)).toBe(200);
    for (const record of listed.body.records as RecordView[]) {
      expect([...record.maskedFields].sort(), record.id).toEqual(entry.maskedFields);
      for (const field of entry.maskedFields) expect(record.fields[field], `${record.id} ${field}`).toBeNull();
    }
    const reply = await recordDoor(system, token, "issue", entry.visible[0].id, asked);
    expect(reply.status).toBe(200);
    expect(contractErrors("RecordView", reply.body)).toEqual([]);
    expect([...reply.body.maskedFields].sort()).toEqual(entry.maskedFields);
    for (const field of entry.maskedFields) expect(reply.body.fields[field]).toBeNull();
    // Every other user of the key has no masked field, so the same request names none for them.
    const holder = provingList("issue").users.find((candidate) => candidate.maskedFields.length === 0)!;
    const shown = await recordDoor(system, await tokenOf(holder.user), "issue", holder.visible[0].id, asked);
    expect(shown.body.maskedFields).toEqual([]);
  });

  it("fr_019 for a user without the column profile, the opinion fields of an interaction are null and named", async () => {
    const noProfile = userWithoutColumnProfile();
    const token = await tokenOf(noProfile.hubUserId);
    const page = await listDoor(system, token, "interaction", { fields: ["subject"], pageSize: 1 });
    expect(page.status).toBe(200);
    const id = (page.body.records as RecordView[])[0].id;
    const reply = await recordDoor(system, token, "interaction", id, ["subject", "notes", "sentiment"]);
    expect(reply.status).toBe(200);
    expect(reply.body.fields).toEqual({ subject: expect.any(String), notes: null, sentiment: null });
    expect([...reply.body.maskedFields].sort()).toEqual(["notes", "sentiment"]);
  });

  it("fr_032 one record returns exactly the fields asked for, with allowedActions from F-006", async () => {
    const entry = frameworkKey().lists[0].users[0];
    const reply = await recordDoor(system, await tokenOf(entry.user), "issue", entry.visible[0].id, ["title"]);
    expect(reply.status).toBe(200);
    expect(Object.keys(reply.body.fields)).toEqual(["title"]);
    expect(reply.body.allowedActions).toContain("view");
  });

  it("fs_acc_04 a record the user may not open and a record that does not exist get the same 404 body except requestId", async () => {
    const entry = frameworkKey().lists[0].users.find((candidate) => candidate.mayNotOpen.length > 0)!;
    const token = await tokenOf(entry.user);
    const refused = await recordDoor(system, token, "issue", entry.mayNotOpen[0], ["title"]);
    const missing = await recordDoor(system, token, "issue", crypto.randomUUID(), ["title"]);
    expect(refused.status).toBe(404);
    expect(missing.status).toBe(404);
    const { requestId: _a, ...refusedBody } = refused.body;
    const { requestId: _b, ...missingBody } = missing.body;
    expect(refusedBody).toEqual(missingBody);
    expect(refusedBody.type).toBe("urn:srih:problem:not_found");
  });
});

describe("TS-15 access log: one entry per restricted read, fail closed, role-step refusal logged", () => {
  /** A seeded user cleared to restricted records, and one restricted issue they may see. */
  function restrictedReader() {
    const list = frameworkKey().lists[0];
    for (const entry of list.users) {
      for (const row of entry.visible) {
        const stored = system.records.readRow("srih_issues", row.id);
        if (stored && stored.srih_sensitivity === 100000002) return { entry, id: row.id };
      }
    }
    throw new Error("No seeded user sees a restricted issue.");
  }
  const entriesFor = (requestId: string) => system.records.accessLogRows().filter((row) => Object.values(row).includes(requestId));

  it("fs_acc_08 a restricted record read, listed or found writes exactly one access-log entry for the request", async () => {
    const { entry, id } = restrictedReader();
    const token = await tokenOf(entry.user);
    const read = await recordDoor(system, token, "issue", id, ["title"]);
    expect(read.status).toBe(200);
    expect(entriesFor(read.requestId)).toHaveLength(1);
    const listed = await listDoor(system, token, "issue", { fields: ["title"], pageSize: 100 });
    expect(listed.status).toBe(200);
    expect(entriesFor(listed.requestId)).toHaveLength(1);
    // W14: the search finds the restricted record by its own title, so the log assertion always runs.
    const title = String(read.body.displayName);
    const found = await searchDoor(system, token, "issue", { keyword: title.slice(0, 40), fields: ["title"], pageSize: 100 });
    expect(found.status).toBe(200);
    expect(ids(found.body.records)).toContain(id);
    expect(entriesFor(found.requestId)).toHaveLength(1);
  });

  it("fs_acc_08 with the log unwritable the same restricted read is 503 log_unavailable with no value", async () => {
    const { entry, id } = restrictedReader();
    const token = await tokenOf(entry.user);
    const title = String((await recordDoor(system, token, "issue", id, ["title"])).body.displayName);
    expect(title.length).toBeGreaterThan(0);
    system.records.setAccessLogWritable(false);
    try {
      const reply = await recordDoor(system, token, "issue", id, ["title"]);
      expect(reply.status).toBe(503);
      expect(reply.body.type).toBe("urn:srih:problem:log_unavailable");
      // W14: neither the record's id nor its value is in the refusal.
      expect(reply.text).not.toContain(id);
      expect(reply.text).not.toContain(title);
    } finally {
      system.records.setAccessLogWritable(true);
    }
  });

  it("fs_acc_01 a user whose roles give no view on business records is refused 403 on list and search, and logged", async () => {
    const administrator = seededUsers().find((user) => user.roles.includes("hub_administrator"))!;
    const token = await tokenOf(administrator.hubUserId);
    const listed = await listDoor(system, token, "issue", { fields: ["title"] });
    expect(listed.status).toBe(403);
    expect(listed.body.type).toBe("urn:srih:problem:not_allowed");
    expect(entriesFor(listed.requestId)).toHaveLength(1);
    const found = await searchDoor(system, token, "issue", { keyword: "issue", fields: ["title"] });
    expect(found.status).toBe(403);
    expect(entriesFor(found.requestId)).toHaveLength(1);
  });
});
