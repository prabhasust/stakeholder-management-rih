// F-024 T007 (FR-020, FS-ACC-07; CR-F024-02 A; the mock level of TS-24): the records mock's scope change holds a move for
// the documents whose `parentRecord` is the record that changes, and for no other document. A linked person's or a
// further record's change holds nothing; a document written before F-024 (no `parentRecord`) keeps today's selection by
// person link. The mock is called directly (a copy of the store's rule: early warning only, NFR-INT-11). Synthetic data.
import { randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { SeededHubUserEntry } from "../../data/synthetic/seeded-users";
import { RecordStoreConnector, type CallContext } from "../../connectors/record-store/record-store-connector";
import { DEFAULT_CONNECTOR_SETTINGS } from "../../connectors/record-store/settings";
import { createRequestContext } from "../../connectors/shared/request-context";
import { API, startRecordsMock, type RunningRecordsMock } from "../support/records-mock-client";
import { ok, seedRoleId } from "../support/records-model-fixtures";
import { sample } from "../support/records-samples";

const ACTION = "Microsoft.Dynamics.CRM.srih_ChangeScopeAndSensitivity";
const HELD_MOVES = "srih_incompletemoves";
const MAKER = "SEED-USER-004";

const key = JSON.parse(readFileSync("data/synthetic/answer-key/access-answer-key.json", "utf8")) as { seededHubUsers: SeededHubUserEntry[] };
/** The S&E lead who holds both scopes, cleared to restricted in each. */
const lead = key.seededHubUsers.find((user) => user.roles.includes("se_lead") && user.clearance.network === "restricted")!;

let records: RunningRecordsMock;
let connector: RecordStoreConnector;
beforeAll(async () => {
  records = await startRecordsMock();
  connector = new RecordStoreConnector({ ...DEFAULT_CONNECTOR_SETTINGS, baseUrl: records.baseUrl, caCertificatePem: records.certificatePem });
});
afterAll(async () => { await records.close(); });
beforeEach(() => { records.mock.resetRun(records.run.runId); });

const context = (): CallContext => ({ identity: { kind: "signed-in", reference: MAKER }, userToken: records.run.tokens[MAKER], requestContext: createRequestContext() });
const heldMoves = () => records.mock.readRows(records.run.runId, HELD_MOVES);

const documentFields = (extra: Record<string, unknown>) => ({
  title: "Synthetic cascade note", url: "https://evo-sim.example/docs/cascade-note", scope: "network", sensitivity: "general",
  responsiblePerson: sample.person().responsiblePerson, ...extra,
});

async function changeSensitivity(entitySet: string, id: string, version: string) {
  return records.call(lead.hubUserId, "POST", `${API}/${entitySet}(${id})/${ACTION}`, {
    body: { Scope: "network", Sensitivity: "sensitive", LogRequestId: `r-${randomUUID()}` }, headers: { "if-match": version },
  });
}

describe("CR-F024-02 A the documents that move with a record are those whose parent is the record", () => {
  it("fr_020 a change to the parent record's level holds one move, for the document stored with it", async () => {
    const parent = ok(await connector.createRecord(context(), "interaction", sample.interaction()));
    const document = ok(await connector.createRecord(context(), "document", documentFields({ parentTable: "srih_interaction", parentRecord: parent.id })));
    const reply = await changeSensitivity("srih_interactions", parent.id, parent.version);
    expect(reply.status).toBe(200);
    expect(reply.body).toMatchObject({ DocumentsHeld: 1 });
    expect(heldMoves()).toEqual([expect.objectContaining({ srih_documentid: document.id, srih_toscope: "network", srih_tosensitivity: "sensitive", srih_state: "held" })]);
  });

  it("fs_acc_07 a change to a linked person holds no move for a document stored with another record", async () => {
    const parent = ok(await connector.createRecord(context(), "interaction", sample.interaction()));
    const person = ok(await connector.createRecord(context(), "person", sample.person()));
    const document = ok(await connector.createRecord(context(), "document", documentFields({ parentTable: "srih_interaction", parentRecord: parent.id })));
    ok(await connector.createRecord(context(), "link", { person: person.id, artefact: `document:${document.id}`, role: seedRoleId("stakeholder"), roleSource: "user" }));
    const reply = await changeSensitivity("contacts", person.id, person.version);
    expect(reply.status).toBe(200);
    expect(reply.body).toMatchObject({ DocumentsHeld: 0 });
    expect(heldMoves()).toEqual([]);
  });

  it("fs_acc_07 a change to a further record the document is linked to holds no move", async () => {
    const parent = ok(await connector.createRecord(context(), "interaction", sample.interaction()));
    const further = ok(await connector.createRecord(context(), "issue", sample.issue()));
    const document = ok(await connector.createRecord(context(), "document", documentFields({ parentTable: "srih_interaction", parentRecord: parent.id })));
    ok(await connector.createRecord(context(), "document-link", { document: document.id, linkedTable: "srih_issue", linkedRecord: further.id }));
    const reply = await changeSensitivity("srih_issues", further.id, further.version);
    expect(reply.status).toBe(200);
    expect(reply.body).toMatchObject({ DocumentsHeld: 0 });
    expect(heldMoves()).toEqual([]);
  });

  it("fr_020 a document with no parentRecord keeps today's selection: it is held when its linked person changes", async () => {
    const person = ok(await connector.createRecord(context(), "person", sample.person()));
    const document = ok(await connector.createRecord(context(), "document", documentFields({})));
    ok(await connector.createRecord(context(), "link", { person: person.id, artefact: `document:${document.id}`, role: seedRoleId("stakeholder"), roleSource: "user" }));
    const reply = await changeSensitivity("contacts", person.id, person.version);
    expect(reply.body).toMatchObject({ DocumentsHeld: 1 });
    expect(heldMoves()).toEqual([expect.objectContaining({ srih_documentid: document.id })]);
  });
});
