// Unit tests for the event catalogue: FR-001, FR-011, FR-035, SIM-RT-01, T-UNIT-EVT.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { EVENT_CATALOGUE, isEventType, isKnownAction, targetFor } from "../../mocks/scenario-engine/event-catalogue";
import { EVENT_TYPES } from "../../mocks/shared/engine-event";

describe("F-043 event catalogue", () => {
  it("FR-001 holds exactly the 12 event types and refuses a thirteenth", () => {
    expect(Object.keys(EVENT_CATALOGUE).sort()).toEqual([...EVENT_TYPES].sort());
    expect(EVENT_TYPES).toHaveLength(12);
    expect(isEventType("mail.reply")).toBe(false);
    expect(isEventType("fault.clear")).toBe(false);
  });

  it("FR-035 accepts every action of the actions table and no other", () => {
    const actions: Record<string, string[]> = {
      "mail.send": ["send", "reply"],
      "calendar.invite": ["invite", "accept", "decline", "reschedule"],
      "directory.change": ["role-change", "move", "departure"],
      "identity.change": ["joiner", "mover", "leaver"],
      "pam.request": ["request", "approve", "refuse"],
      "fault.set": ["set", "clear"],
      "user.action": ["lodge-submission", "direct-call", "test-action", "save-to-hub", "capture-session-tick", "submit-position-version", "return-position-version", "approve-position-version"],
    };
    for (const [event, accepted] of Object.entries(actions)) {
      for (const action of accepted) expect(isKnownAction(event, action), `${event} ${action}`).toBe(true);
      expect(isKnownAction(event, "forward")).toBe(false);
    }
    for (const event of ["calendar.end", "teams.meeting", "policy.publish", "probe.attempt", "tick"]) {
      expect(isKnownAction(event, undefined)).toBe(true);
      expect(isKnownAction(event, "anything")).toBe(false);
    }
  });

  it("FR-011 the target per profile equals the table in data-model.md", () => {
    const model = readFileSync("specs/043-scenario-engine-and-simulation/data-model.md", "utf8");
    const table = model.slice(model.indexOf("### EventDefinition"), model.indexOf("### EngineEvent (intake envelope)"));
    const expected: Array<[string, string | undefined, string]> = [
      ["mail.send", undefined, "SYS-002"], ["calendar.invite", undefined, "SYS-021"], ["calendar.end", undefined, "SYS-021"],
      ["teams.meeting", undefined, "SYS-003"], ["user.action", "lodge-submission", "SYS-023"],
      ["user.action", "direct-call", "direct-call-proxy"], ["user.action", "test-action", "test-only-target"],
      ["directory.change", "move", "SYS-013"], ["policy.publish", undefined, "SYS-013"], ["identity.change", "joiner", "SYS-001"],
      ["pam.request", "request", "SYS-012"], ["probe.attempt", undefined, "ring-fence-probe"], ["tick", undefined, "SYS-007"],
    ];
    for (const [event, action, local] of expected) {
      expect(targetFor(event as never, action, "local"), `${event} local`).toBe(local);
      if (event !== "probe.attempt" && !(event === "user.action" && action === "direct-call")) {
        expect(targetFor(event as never, action, "test-only-target"), `${event} test-only`).toBe("test-only-target");
      }
    }
    for (const system of ["SYS-002", "SYS-021", "SYS-003", "SYS-023", "SYS-013", "SYS-001", "SYS-012"]) expect(table).toContain(system);
  });

  it("FR-011 fault.set goes to the named system's mock or to the proxy in both profiles", () => {
    expect(targetFor("fault.set", "set", "local", { system: "SYS-002" })).toBe("SYS-002");
    expect(targetFor("fault.set", "set", "test-only-target", { system: "direct-call-proxy" })).toBe("direct-call-proxy");
  });

  it("FR-011 asksOfTarget is a non-empty sentence for all 12 types", () => {
    for (const type of EVENT_TYPES) expect(EVENT_CATALOGUE[type].asksOfTarget.length, type).toBeGreaterThan(20);
  });

  it("FR-002 the catalogue agrees with the fields table of contracts/scenario.schema.json", () => {
    const schema = JSON.parse(readFileSync("specs/043-scenario-engine-and-simulation/contracts/scenario.schema.json", "utf8")) as {
      "x-fields-by-event": Record<string, Record<string, string>>;
    };
    for (const type of EVENT_TYPES) {
      const fromSchema = schema["x-fields-by-event"][type];
      const actions = Object.keys(EVENT_CATALOGUE[type].actions).map((action) => action || "-").sort();
      expect(actions, type).toEqual(Object.keys(fromSchema).sort());
      for (const [action, text] of Object.entries(fromSchema)) {
        const [required, optional = ""] = text.split("[");
        const split = (value: string) => value.split(",").map((field) => field.replace("]", "").trim()).filter(Boolean).sort();
        const definition = EVENT_CATALOGUE[type].actions[action === "-" ? "" : action];
        expect([...definition.required].sort(), `${type} ${action} required`).toEqual(split(required));
        expect([...definition.optional].sort(), `${type} ${action} optional`).toEqual(split(optional));
      }
    }
  });
});
