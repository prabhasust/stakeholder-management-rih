// F-022 T018 (T-AUDIT-01 schema part, T-CTR-01; CR-F022-01 G, I, J; FR-016, FR-017, FR-024, FR-037): the `Problem` type `refused` with
// its optional `reason` and `discardPossible`; the access log's `detail` key `positionEvent` in the three places that close the key
// list, with a `LogDetail` that carries it refused; no `action` or `outcome` value added; and the logging step for the three store
// actions, which writes no `allowed` entry of its own (the store writes it) and a `failed` entry when the backend fails.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { refusalReasons } from "../../connectors/record-store/contract";
import { loadOpenApiContract } from "../../connectors/shared/openapi-contract";
import { logPositionActionFailure, positionActionDetailOf, refusesStoreSetKey } from "../../services/bff/src/access/access-logging-steps";
import type { AccessRequest } from "../../services/bff/src/access/access-request";

const CONTRACT = "specs/006-access-model/contracts/access-bff.openapi.yaml";
const SCHEMA = "packages/canonical-model/schemas/access-log-entry.schema.json";
const DATA_MODEL = "specs/006-access-model/data-model.md";
const F045_REASONS = ["already_decided", "not_suggested", "receipt_not_found", "receipt_other_consultation", "not_a_consultation"];
const EVENTS =["submitted", "approved", "returned", "returned_to_draft", "discarded", "retired", "approver_changed"];

interface Node { [key: string]: unknown }
const document = loadOpenApiContract(CONTRACT).document as unknown as { components: { schemas: Record<string, Node> } };
const problem = document.components.schemas.Problem as { properties: Record<string, Node> };
const logEntry = document.components.schemas.AccessLogEntry as { properties: Record<string, Node> };
const patternOfYaml = new RegExp(String(logEntry.properties.detail.pattern));
const patternOfSchema = new RegExp(String((JSON.parse(readFileSync(SCHEMA, "utf8")) as { properties: { detail: { pattern: string } } }).properties.detail.pattern));

describe("T-CTR-01 the Problem type refused (CR-F022-01 G)", () => {
  it("fr_016 the type enum holds urn:srih:problem:refused and keeps every earlier type", () => {
    const types = problem.properties.type.enum as string[];
    expect(types).toContain("urn:srih:problem:refused");
    for (const earlier of ["bad_request", "not_signed_in", "not_allowed", "not_found", "conflict", "log_unavailable", "outcome_unknown", "timeout"]) {
      expect(types).toContain(`urn:srih:problem:${earlier}`);
    }
  });

  it("fr_016 `reason` is the enum of the store's refusal reasons, one source, and is general", () => {
    // F-045 (CR-F045-03) appends its five reasons, which the hub itself decides; the store's list is still the first part, exactly.
    expect(problem.properties.reason.enum).toEqual([...refusalReasons(), ...F045_REASONS]);
    expect(problem.properties.reason["x-data-class"]).toBe("general");
  });

  it("fr_033 `discardPossible` is only ever true, and is general", () => {
    expect(problem.properties.discardPossible).toMatchObject({ const: true, "x-data-class": "general" });
  });
});

describe("T-AUDIT-01 the detail key positionEvent (CR-F022-01 J)", () => {
  it.each(EVENTS)("fr_024 `positionEvent=%s` is accepted by the contract pattern and by the canonical schema pattern", (event) => {
    for (const pattern of [patternOfYaml, patternOfSchema]) {
      expect(pattern.test(`positionEvent=${event}`)).toBe(true);
      expect(pattern.test(`door=positions-approve;requestId=abc-123;positionEvent=${event}`)).toBe(true);
    }
  });

  it("fr_024 an unlisted key is still refused, so the list stays closed", () => {
    for (const pattern of [patternOfYaml, patternOfSchema]) {
      expect(pattern.test("positionVerdict=approved")).toBe(false);
      expect(pattern.test("door=a;count=3")).toBe(false);
    }
  });

  it("fr_024 F-006's data model names the key in its `Keys allowed` row", () => {
    expect(readFileSync(DATA_MODEL, "utf8")).toContain("`positionEvent`");
  });

  it("fr_037 no `action` or `outcome` value is added", () => {
    expect(logEntry.properties.action.enum).toEqual(["read", "export", "create", "edit", "archive", "approve", "scope-change", "settings-change", "log-read", "job-action", "repair", "ai-query"]);
    expect(logEntry.properties.outcome.enum).toEqual(["allowed", "refused", "failed", "gap"]);
  });

  it("fr_037 a LogDetail the hub sends never carries positionEvent: the store sets it", () => {
    expect(refusesStoreSetKey("door=positions-approve;requestId=abc")).toBe(false);
    expect(refusesStoreSetKey("positionEvent=approved")).toBe(true);
    expect(refusesStoreSetKey("door=x;positionEvent=retired")).toBe(true);
  });

  it("fr_024 the detail the hub builds for an action names its door and request and no store-set key", () => {
    const detail = positionActionDetailOf("positions-approve", "req-1", undefined);
    expect(detail).toBe("door=positions-approve;requestId=req-1");
    expect(patternOfYaml.test(detail)).toBe(true);
    expect(refusesStoreSetKey(detail)).toBe(false);
  });
});

/** A request with only what the logging step reads, and a log that keeps what it is given. */
function requestWithLog(written: Array<Record<string, unknown>>): AccessRequest {
  return {
    caller: { objectId: "00000000-0000-4000-8000-000000000001", requestId: "req-1" },
    dependencies: { accessLog: { write: async (entry: Record<string, unknown>) => { written.push(entry); return { written: true, parts: [] }; } } },
  } as unknown as AccessRequest;
}

describe("T-AUDIT-01 the logging step of the three store actions (CR-F022-01 I)", () => {
  it("fr_024 a backend failure writes one failed entry that names the table, the record and the detail", async () => {
    const written: Array<Record<string, unknown>> = [];
    await logPositionActionFailure(requestWithLog(written), "approve", "unavailable", "srih_position", "p-1", "door=positions-approve;requestId=req-1");
    expect(written).toEqual([expect.objectContaining({
      action: "approve", outcome: "failed", recordTable: "srih_position", recordIds: ["p-1"], recordCount: 1, detail: "door=positions-approve;requestId=req-1",
    })]);
    expect(written[0].detail).not.toContain("positionEvent");
  });

  it.each(["log_unavailable", "timeout", "throttled", "refused"])("fr_024 no entry of the hub's own when the category is %s (the store wrote it, or the outcome is unknown)", async (category) => {
    const written: Array<Record<string, unknown>> = [];
    await logPositionActionFailure(requestWithLog(written), "edit", category as never, "srih_position", "p-1", "door=positions-retire;requestId=req-1");
    expect(written).toEqual([]);
  });

  it("fr_024 the hub never writes an `allowed` entry for an action: only the store does", async () => {
    const written: Array<Record<string, unknown>> = [];
    await logPositionActionFailure(requestWithLog(written), "approve", "bad_data", "srih_position", "p-1", "door=positions-approve;requestId=req-1");
    expect(written.every((entry) => entry.outcome !== "allowed")).toBe(true);
  });
});
