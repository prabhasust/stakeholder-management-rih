// F-020 T006 (TS T-CON-*; FR-015, FR-002, FR-023, NFR-PRV-04, SIM-CON-08, SIM-MCK-05; CR-F020-01): CON-08 and the
// records mock for AI capture. Written first: it fails until T007 (model and connector) and T008 (mock rule RS-24).
//   - `capture-item` holds `aiProposal`, 8,000 characters at most;
//   - `ai-field-mode` holds the three sign-off columns (200, a date, 200);
//   - an `ai-suggestion` row is a child of a capture item, an interaction, a link or a commitment, and while its
//     target is a capture item only that item's owner reads it (RS-24d);
//   - the class of `suggestedValue` is fixed for each target field (data-model.md 3.1), and `sentiment` stays `opinion`;
//   - the request identifier the caller sends is the one in the mock's request log;
//   - each new shape under the five fault modes.
import { randomUUID } from "node:crypto";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { CallContext } from "../../connectors/record-store/port";
import { suggestedValueClassOf } from "../../connectors/record-store/mapping";
import type { FaultMode } from "../../mocks/shared/fault-modes";
import { resolveSeededUserId } from "../../data/synthetic/seeded-users";
import { API } from "../support/records-mock-client";
import { ok, refusalOf } from "../support/records-model-fixtures";
import { captureSample } from "../support/capture-samples";
import { requestLogOf } from "../support/records-connector-harness";
import { LEAD, requestContextWith, startRegisterStoreHarness, type RegisterStoreHarness } from "../support/register-store-harness";
import type { TableName } from "../../packages/canonical-model/types";

const OWNER = resolveSeededUserId(LEAD) as string;
const asTable = (name: string) => name as TableName;

let harness: RegisterStoreHarness;
beforeAll(async () => { harness = await startRegisterStoreHarness(); });
afterAll(async () => { await harness.close(); });
beforeEach(() => {
  harness.running.mock.resetRun(harness.running.run.runId);
  harness.running.setFault("none");
});

const lead = () => harness.as(LEAD);
const makeItem = async (fields: Record<string, unknown> = {}) =>
  ok(await harness.connector.createRecord(lead(), "capture-item", { ...captureSample["capture-item"](OWNER), ...fields }));

describe("capture-item `aiProposal` (data-model 2)", () => {
  it("accepts 8,000 characters and reads them back", async () => {
    const text = "a".repeat(8000);
    const { id } = await makeItem({ aiProposal: text });
    expect(ok(await harness.connector.readRecord(lead(), "capture-item", id, ["aiProposal"]))).toMatchObject({ aiProposal: text });
  });

  it("refuses 8,001 as bad_data naming the field, and saves nothing", async () => {
    const before = harness.running.mock.rowCount(harness.running.run.runId, "srih_captureitems");
    const result = await harness.connector.createRecord(lead(), "capture-item", { ...captureSample["capture-item"](OWNER), aiProposal: "a".repeat(8001) });
    expect(refusalOf(result)).toMatchObject({ category: "bad_data", fieldName: "aiProposal" });
    expect(harness.running.mock.rowCount(harness.running.run.runId, "srih_captureitems")).toBe(before);
  });

  it("is empty with null, and an item with none reads null", async () => {
    const { id, version } = await makeItem({ aiProposal: "{}" });
    ok(await harness.connector.updateRecord(lead(), "capture-item", id, version, { aiProposal: null }));
    expect(ok(await harness.connector.readRecord(lead(), "capture-item", id, ["aiProposal"]))).toMatchObject({ aiProposal: null });
    const plain = await makeItem();
    expect(ok(await harness.connector.readRecord(lead(), "capture-item", plain.id, ["aiProposal"])).aiProposal ?? null).toBeNull();
  });
});

describe("ai-field-mode sign-off columns (data-model 8)", () => {
  const modeFields = (extra: Record<string, unknown>) => ({ table: "capture-item", column: "sentiment", mode: "off", scope: "hub-wide", sensitivity: "general", ...extra });

  it("holds the signer, the date and the reference, and reads them back", async () => {
    const sign = { privacySignOffSigner: "Synthetic Signer", privacySignOffDate: "2026-12-01", privacySignOffReference: "SYN-REF-1" };
    const { id } = ok(await harness.connector.createRecord(lead(), asTable("ai-field-mode"), modeFields(sign)));
    expect(ok(await harness.connector.readRecord(lead(), asTable("ai-field-mode"), id, Object.keys(sign)))).toMatchObject(sign);
  });

  it.each([
    ["privacySignOffSigner", "s".repeat(201)],
    ["privacySignOffReference", "r".repeat(201)],
    ["privacySignOffDate", "not-a-date"],
  ])("refuses %s of %#: too long or not a date", async (field, value) => {
    const result = await harness.connector.createRecord(lead(), asTable("ai-field-mode"), modeFields({ [field]: value }));
    expect(refusalOf(result)).toMatchObject({ category: "bad_data", fieldName: field });
  });

  it("accepts 200 characters in the signer and the reference", async () => {
    const result = await harness.connector.createRecord(lead(), asTable("ai-field-mode"),
      modeFields({ privacySignOffSigner: "s".repeat(200), privacySignOffReference: "r".repeat(200) }));
    ok(result);
  });
});

describe("the class of an AI suggestion's value is fixed for each target field (data-model 3.1)", () => {
  it.each([
    ["capture-item", "sentiment", "opinion"], ["interaction", "sentiment", "opinion"],
    ["capture-item", "summary", "restricted"], ["capture-item", "people", "restricted"], ["capture-item", "deadlines", "restricted"],
    ["interaction", "summary", "sensitive"],
    ["interaction", "topics", "general-personal"], ["interaction", "organisations", "general-personal"],
    ["link", "people", "general-personal"], ["link", "roles", "general-personal"],
    ["commitment", "deadlines", "general"],
  ])("%s · %s is %s", (target, field, expected) => {
    expect(suggestedValueClassOf(target, field)).toBe(expected);
  });

  it("is nothing for a pair the table does not list, so no caller guesses a class", () => {
    expect(suggestedValueClassOf("interaction", "nonsense")).toBeUndefined();
    expect(suggestedValueClassOf("risk", "summary")).toBeUndefined();
  });
});

describe("ai-suggestion rows are children of the four targets (RS-24d)", () => {
  const TABLE = "srih_aisuggestions";
  const writerToken = () => (harness.running.run as unknown as { aiLogWriterToken: string }).aiLogWriterToken;

  async function writeRow(itemId: string): Promise<string> {
    const id = randomUUID();
    const reply = await harness.running.call(undefined, "PATCH", `${API}/${TABLE}(${id})`, {
      credential: writerToken(), headers: { "If-None-Match": "*" },
      body: {
        srih_targetrecord: `capture-item:${itemId}`, srih_field: "summary", srih_suggestedvalue: "Synthetic", srih_sources: "{}",
        srih_time: "2026-12-01T01:00:00.000Z", "srih_user@odata.bind": `/systemusers(${OWNER})`,
      },
    });
    expect(reply.status, JSON.stringify(reply.body)).toBe(204);
    return id;
  }

  it("the item's owner lists them; another user, even one who holds the scope and level, sees none", async () => {
    const { id: itemId } = await makeItem();
    const rowId = await writeRow(itemId);
    const other = "SEED-USER-001";
    const mine = ok(await harness.connector.listRecords(lead(), asTable("ai-suggestion"), { where: { targetRecord: `capture-item:${itemId}` }, pageSize: 10 }));
    const theirs = ok(await harness.connector.listRecords(harness.as(other), asTable("ai-suggestion"), { where: { targetRecord: `capture-item:${itemId}` }, pageSize: 10 }));
    expect(mine.records.map((record) => record.id)).toEqual([rowId]);
    expect(theirs.records).toEqual([]);
  });

  it("a read of a row by id is the missing-row answer for another user", async () => {
    const { id: itemId } = await makeItem();
    const rowId = await writeRow(itemId);
    const result = await harness.connector.readRecord(harness.as("SEED-USER-001"), asTable("ai-suggestion"), rowId, ["field"]);
    expect(refusalOf(result).category).toBe("not_found");
  });

});

describe("a column the caller's data classes do not allow is left out, and reads as null (CF-09)", () => {
  it("`aiProposal` is restricted: a connector not approved for that class does not send it", async () => {
    const narrow = await startRegisterStoreHarness({}, { approvedDataClasses: ["general", "general-personal", "sensitive"] });
    try {
      const created = ok(await narrow.connector.createRecord(narrow.as(LEAD), "capture-item", { ...captureSample["capture-item"](OWNER), aiProposal: "{}" }));
      const read = ok(await narrow.connector.readRecord(narrow.as(LEAD), "capture-item", created.id, ["aiProposal"]));
      expect(read.aiProposal ?? null).toBeNull();
    } finally {
      await narrow.close();
    }
  });

  it("a sign-off signer is general-personal: the same connector still sends it", async () => {
    const narrow = await startRegisterStoreHarness({}, { approvedDataClasses: ["general", "general-personal"] });
    try {
      const fields = { table: "capture-item", column: "sentiment", mode: "off", scope: "hub-wide", sensitivity: "general", privacySignOffSigner: "Synthetic Signer" };
      const created = ok(await narrow.connector.createRecord(narrow.as(LEAD), asTable("ai-field-mode"), fields));
      expect(ok(await narrow.connector.readRecord(narrow.as(LEAD), asTable("ai-field-mode"), created.id, ["privacySignOffSigner"]))).toMatchObject({ privacySignOffSigner: "Synthetic Signer" });
    } finally {
      await narrow.close();
    }
  });
});

describe("the request identifier the caller sends is the one in the mock's request log", () => {
  const asLead = (requestIdentifier: string): CallContext => ({ ...harness.as(LEAD), requestContext: requestContextWith(requestIdentifier) });

  it.each([
    ["a create with `aiProposal`", (context: CallContext) => harness.connector.createRecord(context, "capture-item", { ...captureSample["capture-item"](OWNER), aiProposal: "{}" })],
    ["a read of the log", (context: CallContext) => harness.connector.listRecords(context, asTable("ai-suggestion"), { where: { targetRecord: `capture-item:${randomUUID()}` }, pageSize: 5 })],
  ])("%s", async (_name, call) => {
    const requestIdentifier = randomUUID();
    await call(asLead(requestIdentifier));
    expect(requestLogOf(harness).filter((entry) => entry.requestIdentifier === requestIdentifier).length).toBeGreaterThan(0);
  });
});

// ----- each new shape under the five fault modes (the pattern of F-021 TS-33) -----

interface Shape {
  name: string;
  kind: "read" | "single-write";
  call(s: RegisterStoreHarness): Promise<{ status: string; error?: { category: string } }>;
}

const SHAPES: Shape[] = [
  { name: "create a capture item with aiProposal", kind: "single-write",
    call: (s) => s.connector.createRecord(s.as(LEAD), "capture-item", { ...captureSample["capture-item"](OWNER), aiProposal: "{}" }) },
  { name: "create a field mode with the sign-off", kind: "single-write",
    call: (s) => s.connector.createRecord(s.as(LEAD), asTable("ai-field-mode"), {
      table: "capture-item", column: "sentiment", mode: "off", scope: "hub-wide", sensitivity: "general",
      privacySignOffSigner: "Synthetic Signer", privacySignOffDate: "2026-12-01", privacySignOffReference: "SYN-REF-1",
    }) },
  { name: "list the log of an item", kind: "read",
    call: (s) => s.connector.listRecords(s.as(LEAD), asTable("ai-suggestion"), { where: { targetRecord: `capture-item:${randomUUID()}` }, pageSize: 5 }) },
];

describe.each(SHAPES)("five fault modes: $name", (shape) => {
  let faulted: RegisterStoreHarness | undefined;
  afterEach(async () => { await faulted?.close(); faulted = undefined; });

  async function runUnder(mode: FaultMode) {
    faulted = await startRegisterStoreHarness(
      { slowDelayMilliseconds: 400, retryAfterSeconds: 1 },
      { backOffMilliseconds: 1, attemptTimeoutMilliseconds: 100, callBudgetMilliseconds: 900 },
    );
    faulted.running.setFault(mode);
    return shape.call(faulted);
  }

  it.each([["down", "unavailable"], ["slow", "timeout"], ["throttled", "throttled"]] as const)("sim_mck_05 %s gives %s", async (mode, category) => {
    const result = await runUnder(mode);
    expect(result.status === "failure" && result.error?.category).toBe(category);
  });

  it("sim_mck_05 bad_data gives bad_data for a read, and a single write is applied", async () => {
    const result = await runUnder("bad_data");
    if (shape.kind === "single-write") expect(result.status).toBe("success");
    else expect(result.status === "failure" && result.error?.category).toBe("bad_data");
  });

  it("sim_mck_05 duplicate succeeds", async () => {
    expect((await runUnder("duplicate")).status).toBe("success");
  });
});
