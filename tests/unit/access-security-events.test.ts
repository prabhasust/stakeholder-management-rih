// T013 (T-EVT-02 unit part, T-EVT-03, threat S-36; FR-034, FR-035, NFR-SEC-L02): the security events F-006 sends,
// in F-008's merged format unchanged (convergence feedback 1, data-model section 9). Every event goes through F-008's
// enqueueSecurityEvent, so F-008's builder checks it; an event the builder refuses is a defect, never a diagnostic.
import { describe, expect, it } from "vitest";
import { buildSecurityEvent, SecurityEventRefused } from "../../packages/security-domain/src/events/security-event";
import type { SecurityEvent, SecurityEventOutbox } from "../../packages/security-domain/src/ports";
import {
  buildAccessEvents, sendAccessEvents, type AccessEventFacts, type EventTarget,
} from "../../services/bff/src/access/security-events";
import { createOutboxSecurityEventSender } from "../../services/bff/src/access/security-event-outbox-sender";
import { createFakeClock } from "../support/fake-clock";
import { createInMemorySecurityEventOutbox } from "../support/in-memory-elevation-store";

const NOW = new Date("2026-12-03T01:00:00.000Z");
const ACTING_USER = "6f1c1c2e-8f43-4d57-9a1e-0a6a6a2f9b12";
const RECORD_A = "00000000-0000-4000-8000-0000000000a1";
const RECORD_B = "00000000-0000-4000-8000-0000000000a2";
const RECORD_C = "00000000-0000-4000-8000-0000000000a3";
const SETTING_ROW = "00000000-0000-4000-8000-0000000000e1";
const NINE_FIELDS = ["time", "source", "type", "user", "scope", "sensitivity", "record", "result", "detail"];

function facts(changes: Partial<AccessEventFacts> = {}): AccessEventFacts {
  return {
    logEntryId: "10000000-0000-4000-8000-000000000001", partNumber: 1, actingUser: ACTING_USER,
    action: "read", outcome: "refused", receipt: "scope", recordCount: 0,
    door: "backend-for-frontend", requestId: "r1",
    target: { kind: "refused", table: "srih_interaction", id: RECORD_A },
    ...changes,
  };
}

function onlyEvent(input: AccessEventFacts): SecurityEvent {
  const built = buildAccessEvents(input, NOW.toISOString());
  expect(built).toHaveLength(1);
  return built[0].event;
}

const readOf = (records: Extract<EventTarget, { kind: "records" }>["records"]): EventTarget => ({ kind: "records", records });

describe("T-EVT-02 an event has exactly the SIM 5.2 fields (FR-034)", () => {
  it("fr_034 the nine fields, the hub as source and the time given", () => {
    const event = onlyEvent(facts());
    expect(Object.keys(event).sort()).toEqual([...NINE_FIELDS].sort());
    expect(event).toMatchObject({ source: "srih-hub", time: NOW.toISOString() });
  });

  it("fr_034 user is the directory object id the entry names", () => {
    expect(onlyEvent(facts()).user).toBe(ACTING_USER);
    expect(onlyEvent(facts({ actingUser: "unknown" })).user).toBe("unknown");
  });
});

describe("T-EVT-02 the type and result of each event (data-model section 9, rule 1)", () => {
  it.each([
    ["read", "refused", "access.denied", "denied"],
    ["settings-change", "refused", "access.denied", "denied"],
    ["scope-change", "refused", "access.denied", "denied"],
    ["read", "allowed", "record.read", "allowed"],
    ["export", "allowed", "record.export", "allowed"],
    ["read", "failed", "record.read", "failed"],
  ] as const)("fr_034 %s %s is %s with result %s", (action, outcome, type, result) => {
    const target: EventTarget = outcome === "refused" ? facts().target : readOf([{ table: "srih_interaction", id: RECORD_A, scope: "network", sensitivity: "general" }]);
    expect(onlyEvent(facts({ action, outcome, target, recordCount: 1 }))).toMatchObject({ type, result });
  });

  it.each(["settings-change", "scope-change"] as const)("fr_034 an applied %s is permission.change", (action) => {
    const target: EventTarget = action === "settings-change" ? { kind: "setting", settingRowId: SETTING_ROW } : readOf([{ table: "srih_interaction", id: RECORD_A, scope: "retail-facing", sensitivity: "sensitive" }]);
    expect(onlyEvent(facts({ action, outcome: "allowed", target }))).toMatchObject({ type: "permission.change", result: "allowed" });
  });

  it.each(["repair_restore", "repair_map_group"] as const)("fr_034 a repair is admin.action with action=%s in detail", (repairAction) => {
    const event = onlyEvent(facts({ action: "repair", outcome: "allowed", repairAction, adminRole: "hub_administrator", target: { kind: "setting", settingRowId: SETTING_ROW } }));
    expect(event.type).toBe("admin.action");
    expect(event.detail.split(";")).toContain(`action=${repairAction}`);
  });

  it.each(["create", "edit", "archive", "approve"] as const)("fr_034 an allowed %s sends no event (not one of SC-016's four)", (action) => {
    expect(buildAccessEvents(facts({ action, outcome: "allowed" }), NOW.toISOString())).toEqual([]);
  });
});

describe("T-EVT-02 the detail uses only F-008's keys (rule 2)", () => {
  it("fr_035 an access.denied detail is door and requestId, then rows and the receipt as refusal", () => {
    expect(onlyEvent(facts()).detail).toBe("door=backend-for-frontend;requestId=r1;rows=0;refusal=scope");
  });

  it("fr_035 rows carries the request's total recordCount", () => {
    const event = onlyEvent(facts({ outcome: "allowed", recordCount: 101, target: readOf([{ table: "srih_interaction", id: RECORD_A, scope: "network", sensitivity: "general" }]) }));
    expect(event.detail.split(";")).toContain("rows=101");
  });

  it("fr_035 adminRole is carried when the entry has one", () => {
    const event = onlyEvent(facts({ action: "settings-change", adminRole: "hub_administrator", target: { kind: "setting", settingRowId: SETTING_ROW } }));
    expect(event.detail.split(";")).toContain("adminRole=hub_administrator");
  });

  it("fr_035 a request id outside F-008's value pattern is sent as invalid", () => {
    expect(onlyEvent(facts({ requestId: "r 1;x=y" })).detail.split(";")).toContain("requestId=invalid");
  });
});

describe("T-EVT-02 record, scope and sensitivity (rules 4 and 5)", () => {
  it("fr_034 a refusal names the refused table and id, in scope hub-wide and sensitivity restricted (fail closed)", () => {
    expect(onlyEvent(facts())).toMatchObject({ record: { table: "srih_interaction", id: RECORD_A }, scope: "hub-wide", sensitivity: "restricted" });
  });

  it("fr_034 a malformed refused target names the log entry itself and says refusal=invalid_target", () => {
    const event = onlyEvent(facts({ target: { kind: "refused", table: "invalid:17", id: "invalid:8" } }));
    expect(event.record).toEqual({ table: "srih_accesslogentry", id: "10000000-0000-4000-8000-000000000001" });
    expect(event.detail.split(";")).toContain("refusal=invalid_target");
  });

  it("fr_034 an event about no record names the log entry and keeps the receipt", () => {
    const event = onlyEvent(facts({ receipt: "role", target: { kind: "none" } }));
    expect(event.record).toEqual({ table: "srih_accesslogentry", id: "10000000-0000-4000-8000-000000000001" });
    expect(event.detail.split(";")).toContain("refusal=role");
  });

  it("fr_034 a settings change names srih_setting and the row id, never the key text", () => {
    const event = onlyEvent(facts({ action: "settings-change", outcome: "allowed", target: { kind: "setting", settingRowId: SETTING_ROW } }));
    expect(event.record).toEqual({ table: "srih_setting", id: SETTING_ROW });
    expect(JSON.stringify(event)).not.toContain("identity.hubGroupRoles");
  });

  it("fr_034 one event per scope, each with the most restrictive sensitivity of its records and its first record", () => {
    const target = readOf([
      { table: "srih_interaction", id: RECORD_A, scope: "retail-facing", sensitivity: "general" },
      { table: "srih_interaction", id: RECORD_B, scope: "network", sensitivity: "general" },
      { table: "srih_issue", id: RECORD_C, scope: "network", sensitivity: "restricted" },
    ]);
    const built = buildAccessEvents(facts({ outcome: "allowed", recordCount: 3, target }), NOW.toISOString());
    expect(built.map(({ eventKey, event }) => [eventKey, event.scope, event.sensitivity, event.record.id])).toEqual([
      ["access:10000000-0000-4000-8000-000000000001:1:network", "network", "restricted", RECORD_B],
      ["access:10000000-0000-4000-8000-000000000001:1:retail-facing", "retail-facing", "general", RECORD_A],
    ]);
  });

  it("fr_034 a record with no scope or level counts as hub-wide and restricted", () => {
    const event = onlyEvent(facts({ outcome: "allowed", target: readOf([{ table: "srih_interaction", id: RECORD_A }]) }));
    expect(event).toMatchObject({ scope: "hub-wide", sensitivity: "restricted" });
  });
});

describe("T-EVT-03 every event F-006 can build passes F-008's builder unchanged and reaches the outbox (rule 6)", () => {
  const targets: EventTarget[] = [
    { kind: "refused", table: "srih_interaction", id: RECORD_A },
    { kind: "refused", table: "invalid:17", id: RECORD_A },
    { kind: "refused", table: "srih_interaction" },
    { kind: "none" },
    { kind: "setting", settingRowId: SETTING_ROW },
    readOf([
      { table: "srih_interaction", id: RECORD_A, scope: "network", sensitivity: "sensitive" },
      { table: "srih_interaction", id: RECORD_B, scope: "network-and-retail-facing", sensitivity: "restricted" },
      { table: "srih_issue", id: RECORD_C, scope: "hub-wide", sensitivity: "general" },
    ]),
  ];
  const actions = ["read", "export", "log-read", "settings-change", "scope-change", "repair"] as const;
  const outcomes = ["allowed", "refused", "failed"] as const;
  const everyCase = actions.flatMap((action) => outcomes.flatMap((outcome) => targets.map((target) => facts({
    action, outcome, target, recordCount: 101, partNumber: 2, adminRole: "support_admin",
    ...(action === "repair" ? { repairAction: "repair_map_group" as const } : {}),
  }))));

  it("nfr_sec_l02 each built event equals what buildSecurityEvent returns for it", () => {
    const events = everyCase.flatMap((input) => buildAccessEvents(input, NOW.toISOString()).map((built) => built.event));
    expect(events.length).toBeGreaterThan(everyCase.length);
    for (const event of events) expect(buildSecurityEvent(event)).toEqual(event);
  });

  it("nfr_sec_l02 sending them puts each one in the in-memory outbox", async () => {
    const outbox = createInMemorySecurityEventOutbox();
    const clock = createFakeClock(NOW);
    const sender = createOutboxSecurityEventSender(outbox, clock);
    const lines: string[] = [];
    let expected = 0;
    for (const [index, input] of everyCase.entries()) {
      const withOwnEntry = { ...input, logEntryId: `10000000-0000-4000-8000-${String(index + 1).padStart(12, "0")}` };
      expected += buildAccessEvents(withOwnEntry, NOW.toISOString()).length;
      await sendAccessEvents({ sender, clock, writeDiagnostic: (line) => lines.push(line) }, withOwnEntry);
    }
    expect((await outbox.listDue(NOW)).length).toBe(expected);
    expect(lines).toEqual([]);
  });

  it("nfr_sec_l02 an event F-008's builder refuses is a defect: the send rejects and the outbox gets nothing", async () => {
    const outbox = createInMemorySecurityEventOutbox();
    const sender = createOutboxSecurityEventSender(outbox, createFakeClock(NOW));
    const attempt = { ...onlyEvent(facts()), type: "access.repair" } as unknown as SecurityEvent;
    await expect(sender.send(attempt, "access:x:1:hub-wide")).rejects.toBeInstanceOf(SecurityEventRefused);
    expect(await outbox.listDue(NOW)).toEqual([]);
  });

  it("nfr_sec_l02 sendAccessEvents lets a builder refusal surface, never only a diagnostic", async () => {
    const lines: string[] = [];
    const refusingSender = { send: async () => { throw new SecurityEventRefused("detail", "uses a key that is not on the list"); } };
    await expect(sendAccessEvents({ sender: refusingSender, clock: createFakeClock(NOW), writeDiagnostic: (line) => lines.push(line) }, facts()))
      .rejects.toBeInstanceOf(SecurityEventRefused);
    expect(lines).toEqual([]);
  });
});

describe("the outbox key and duplicates (tasks feedback 2 item 1, threat S-36)", () => {
  it("fr_035 a second send of the same event is a duplicate and adds nothing", async () => {
    const outbox = createInMemorySecurityEventOutbox();
    const sender = createOutboxSecurityEventSender(outbox, createFakeClock(NOW));
    const [{ eventKey, event }] = buildAccessEvents(facts(), NOW.toISOString());
    expect(await sender.send(event, eventKey)).toBe("inserted");
    expect(await sender.send(event, eventKey)).toBe("duplicate");
    expect(await outbox.listDue(NOW)).toHaveLength(1);
  });

  it("fr_035 two refused reads that send the same x-request-id give two outbox entries, each detail still naming it", async () => {
    const outbox = createInMemorySecurityEventOutbox();
    const clock = createFakeClock(NOW);
    const deps = { sender: createOutboxSecurityEventSender(outbox, clock), clock, writeDiagnostic: () => undefined };
    await sendAccessEvents(deps, facts({ logEntryId: "10000000-0000-4000-8000-000000000001", requestId: "same-id" }));
    await sendAccessEvents(deps, facts({ logEntryId: "10000000-0000-4000-8000-000000000002", requestId: "same-id" }));
    const entries = await outbox.listDue(NOW);
    expect(entries.map((entry) => entry.eventKey)).toEqual([
      "access:10000000-0000-4000-8000-000000000001:1:hub-wide",
      "access:10000000-0000-4000-8000-000000000002:1:hub-wide",
    ]);
    expect(entries.every((entry) => entry.event.detail.split(";").includes("requestId=same-id"))).toBe(true);
    expect(entries.some((entry) => entry.eventKey.includes("same-id"))).toBe(false);
  });
});

describe("an outbox that cannot be reached (FR-035)", () => {
  it("fr_035 the call resolves and one payload-free event_send_failed diagnostic is written", async () => {
    const unreachable: SecurityEventOutbox = {
      insert: async () => { throw new Error("store unavailable: interaction subject Synthetic"); },
      listDue: async () => [],
      recordDelivery: async () => undefined,
    };
    const lines: string[] = [];
    const clock = createFakeClock(NOW);
    await expect(sendAccessEvents({ sender: createOutboxSecurityEventSender(unreachable, clock), clock, writeDiagnostic: (line) => lines.push(line) }, facts()))
      .resolves.toBeUndefined();
    expect(lines).toHaveLength(1);
    expect(JSON.parse(lines[0])).toEqual({ diagnostic: "event_send_failed", requestId: "r1" });
  });
});
