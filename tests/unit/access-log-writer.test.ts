// T012 (T-RCP-03 and T-LOG-14 writer parts; AM-13, AM-15, R-04; FR-015, FR-017, FR-018, FR-035, FR-038):
// AccessLog.write writes every entry with the backend service identity, names the acting user from the verified
// token only, records a malformed table or id as invalid:<length>, splits more than 100 ids into linked parts,
// gives each part a server-generated logEntryId, and reports a store failure as `written: false`.
import { describe, expect, it } from "vitest";
import { createServiceCallContext, type AccessLogEntryRow, type ServiceCallContext } from "../../connectors/record-store/port";
import { createRequestContext } from "../../connectors/shared/request-context";
import { createFailureResult, createSuccessResult, type ConnectorResult } from "../../connectors/shared/result";
import { createAccessLog, type AccessLogEntryInput } from "../../services/bff/src/access/access-log";

const VERIFIED_USER = "6f1c1c2e-8f43-4d57-9a1e-0a6a6a2f9b12";
const OTHER_USER = "6f1c1c2e-8f43-4d57-9a1e-0a6a6a2f9b99";
const SECTION_8_FIELDS = [
  "id", "actingUser", "requestId", "action", "outcome", "receipt", "recordTable", "recordIds", "recordCount",
  "partNumber", "partCount", "fieldNames", "settingKey", "oldValue", "newValue", "oldValueHash", "newValueHash", "oldScope", "newScope",
  "oldSensitivity", "newSensitivity", "childrenReset", "linksReset", "documentsHeld", "queryRecord", "queryFrom", "queryTo",
  "entriesReturned", "detail", "page",
];

/** Synthetic uuids 0001 to N, so a test can count them. */
function uuids(count: number): string[] {
  return Array.from({ length: count }, (_, index) => `00000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}`);
}

interface Harness {
  received: Array<{ context: ServiceCallContext; entry: AccessLogEntryRow }>;
  write: ReturnType<typeof createAccessLog>["write"];
}

function harness(answer: () => ConnectorResult<{ id: string }> | "throws" = () => createSuccessResult({ operation: "appendAccessLogEntry", value: { id: "" } })): Harness {
  const received: Harness["received"] = [];
  let counter = 0;
  const serviceContext = createServiceCallContext("BFF-SERVICE-IDENTITY", "MOCK-TOKEN-service", createRequestContext());
  const accessLog = createAccessLog({
    store: {
      async appendAccessLogEntry(context, entry) {
        received.push({ context, entry });
        const reply = answer();
        if (reply === "throws") throw new Error("store went away");
        return reply.status === "success" ? createSuccessResult({ operation: "appendAccessLogEntry", value: { id: entry.id } }) : reply;
      },
    },
    serviceContext: () => serviceContext,
    newId: () => {
      counter += 1;
      return `10000000-0000-4000-8000-${String(counter).padStart(12, "0")}`;
    },
  });
  return { received, write: accessLog.write };
}

function refusedRead(extra: Partial<AccessLogEntryInput> = {}): AccessLogEntryInput {
  return {
    caller: { objectId: VERIFIED_USER }, requestId: "r1", action: "read", outcome: "refused", receipt: "scope",
    recordTable: "srih_interaction", recordIds: [uuids(1)[0]], recordCount: 0, detail: "door=backend-for-frontend;requestId=r1",
    ...extra,
  };
}

describe("AM-13 every entry is written with the backend service identity (FR-015)", () => {
  it("fr_015 calls appendAccessLogEntry with the service context", async () => {
    const { received, write } = harness();
    await write(refusedRead());
    expect(received).toHaveLength(1);
    expect(received[0].context.identity.kind).toBe("service");
  });

  it("fr_015 actingUser is the verified token's object id even when the input carries another value", async () => {
    const { received, write } = harness();
    await write({ ...refusedRead(), actingUser: OTHER_USER } as AccessLogEntryInput);
    expect(received[0].entry.actingUser).toBe(VERIFIED_USER);
  });

  it("fr_015 a token that failed verification is written as unknown", async () => {
    const { received, write } = harness();
    await write(refusedRead({ caller: "unverified" }));
    expect(received[0].entry.actingUser).toBe("unknown");
  });
});

describe("T-RCP-03 AM-15: a malformed table or id is written as invalid:<length> (FR-017, FR-038)", () => {
  it("fr_017 a table name that does not match its pattern", async () => {
    const { received, write } = harness();
    await write(refusedRead({ recordTable: "srih interaction'" }));
    expect(received[0].entry.recordTable).toBe("invalid:17");
  });

  it("fr_017 an id that is not a uuid, beside one that is", async () => {
    const { received, write } = harness();
    const good = uuids(1)[0];
    await write(refusedRead({ recordIds: [good, "1 OR 1=1"] }));
    expect(received[0].entry.recordIds).toBe(`${good}\ninvalid:8`);
  });
});

describe("T-LOG-14 R-04: more than 100 ids are split into linked entries (FR-018)", () => {
  it.each([[101, [100, 1]], [250, [100, 100, 50]]])("fr_018 %i ids give parts of %j", async (count, sizes) => {
    const { received, write } = harness();
    const ids = uuids(count);
    await write(refusedRead({ outcome: "allowed", recordIds: ids, recordCount: count }));
    const entries = received.map((call) => call.entry);
    expect(entries.map((entry) => (entry.recordIds ?? "").split("\n").length)).toEqual(sizes);
    expect(entries.map((entry) => [entry.partNumber, entry.partCount])).toEqual(sizes.map((_, index) => [index + 1, sizes.length]));
    expect(new Set(entries.map((entry) => entry.recordCount))).toEqual(new Set([count]));
    expect(new Set(entries.map((entry) => `${entry.requestId}|${entry.action}|${entry.outcome}|${entry.receipt}`))).toEqual(new Set(["r1|read|allowed|scope"]));
    expect(entries.flatMap((entry) => (entry.recordIds ?? "").split("\n"))).toEqual(ids);
  });

  it("fr_018 up to 100 ids are one entry, part 1 of 1", async () => {
    const { received, write } = harness();
    await write(refusedRead({ recordIds: uuids(100), recordCount: 100 }));
    expect(received.map((call) => [call.entry.partNumber, call.entry.partCount])).toEqual([[1, 1]]);
  });
});

describe("each part gets a server-generated logEntryId, sent as the entry's id (tasks feedback 2 item 1, feedback 4 item 4)", () => {
  it("fr_035 the result returns each part's logEntryId, and each sent entry carries that id", async () => {
    const { received, write } = harness();
    const result = await write(refusedRead({ recordIds: uuids(101), recordCount: 101 }));
    expect(result.written).toBe(true);
    const parts = result.written ? result.parts : [];
    expect(parts.map((part) => part.partNumber)).toEqual([1, 2]);
    expect(received.map((call) => call.entry.id)).toEqual(parts.map((part) => part.logEntryId));
  });

  it("fr_035 two writes with the same requestId get two different logEntryIds", async () => {
    const { write } = harness();
    const first = await write(refusedRead());
    const second = await write(refusedRead());
    const idOf = (result: typeof first) => (result.written ? result.parts[0].logEntryId : undefined);
    expect(idOf(first)).toBeDefined();
    expect(idOf(first)).not.toBe(idOf(second));
  });

  it("fr_035 an id the caller sends is never used", async () => {
    const { received, write } = harness();
    await write({ ...refusedRead(), id: "caller-chosen", logEntryId: "caller-chosen" } as AccessLogEntryInput);
    expect(received[0].entry.id).not.toBe("caller-chosen");
  });
});

describe("a store failure is reported, never thrown (FR-017, AM-14)", () => {
  it("fr_017 a failure result gives written: false", async () => {
    const { write } = harness(() => createFailureResult({ operation: "appendAccessLogEntry", category: "unavailable", durationMilliseconds: 0, retryCount: 0 }));
    await expect(write(refusedRead())).resolves.toEqual({ written: false });
  });

  it("fr_017 a thrown error gives written: false", async () => {
    const { write } = harness(() => "throws");
    await expect(write(refusedRead())).resolves.toEqual({ written: false });
  });
});

describe("only the data-model section 8 fields are ever sent (FR-017, BE-20)", () => {
  it("fr_017 an extra input field is not sent", async () => {
    const { received, write } = harness();
    await write({ ...refusedRead({ fieldNames: ["notes"] }), note: "free text", value: "secret" } as AccessLogEntryInput);
    const sent = Object.keys(received[0].entry);
    expect(sent.filter((field) => !SECTION_8_FIELDS.includes(field))).toEqual([]);
    expect(received[0].entry.fieldNames).toBe("notes");
  });
});
