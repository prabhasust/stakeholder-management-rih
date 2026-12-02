// Unit tests for the scenario validator: FR-003, FR-007, FR-022, FR-035, NFR-007, SIM-RT-02, SIM-RT-08, SIM-DAT-01,
// SIM-DAT-02, T-UNIT-VAL. Every refusal names the first failing step and field and never repeats content.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseScenarioText } from "../../mocks/scenario-engine/scenario-file";
import { validateScenario } from "../../mocks/scenario-engine/scenario-validator";
import { ScenarioRefusal, type RefusalRule } from "../../mocks/scenario-engine/types";

const INVALID = "tests/fixtures/f043/invalid-scenarios";
const load = (name: string): unknown => parseScenarioText(readFileSync(`${INVALID}/${name}.yaml`, "utf8"));

function refusalOf(raw: unknown): ScenarioRefusal {
  try { validateScenario(raw); } catch (error) { return error as ScenarioRefusal; }
  throw new Error("the scenario was accepted");
}

const BASE_STEP = {
  id: "send-letter", at: "Mon 09:00", event: "mail.send",
  from: "official.001@gov-sim.example", to: ["sim.engager01@evo-sim.example"], item: "PACK-ITEM-001",
};
const scenarioWith = (...steps: Array<Record<string, unknown>>) => ({ scenario: "t", mode: "fast", steps, trace: ["FR-003"] });

describe("F-043 scenario validator: one refusal rule per fixture", () => {
  const cases: Array<[string, RefusalRule, string]> = [
    ["schema-violation", "schema-violation", "mode"],
    ["unknown-event-type", "unknown-event-type", "event"],
    ["unknown-action", "unknown-action", "action"],
    ["unknown-person", "unknown-person", "to"],
    ["unknown-item", "unknown-item", "item"],
    ["unknown-system", "unknown-system", "system"],
    ["address-outside-simulation-domains", "address-outside-simulation-domains", "from"],
    ["non-government-sender", "non-government-sender", "from"],
    ["mock-address-named", "mock-address-named", "job"],
    ["control-operation-named", "control-operation-named", "job"],
    ["invalid-time", "invalid-time", "closes_at"],
    ["invalid-reference", "invalid-reference", "thread"],
    ["unknown-expectation-kind", "unknown-expectation-kind", "expect"],
    ["proxy-fault-refused", "unknown-action", "fault"],
    ["mail-reply-event", "unknown-event-type", "event"],
    ["fault-clear-event", "unknown-event-type", "event"],
  ];

  it.each(cases)("FR-003 %s is refused with rule %s naming field %s", (fixture, rule, field) => {
    const refusal = refusalOf(load(fixture));
    expect(refusal.rule).toBe(rule);
    expect(refusal.field).toBe(field);
  });

  it.each(cases.filter(([, , field]) => field !== "mode" && field !== "expect"))(
    "FR-003 %s names step 1 in the message", (fixture) => {
      const refusal = refusalOf(load(fixture));
      expect(refusal.stepIndex).toBe(1);
      expect(refusal.message).toMatch(/step 1/i);
    },
  );

  it("FR-003 no refusal message repeats an address, a name or the file's content", () => {
    for (const [fixture] of cases) {
      const { message } = refusalOf(load(fixture));
      expect(message, fixture).not.toMatch(/@|\.example|127\.0\.0\.1|PERSON-|PACK-ITEM|Mara|Alex|Nora|\/v1\//);
    }
  });

  it("FR-003 names the first failing step when a later one also fails", () => {
    const refusal = refusalOf(scenarioWith(BASE_STEP, { ...BASE_STEP, id: "two", item: "PACK-ITEM-999" }, { ...BASE_STEP, id: "three", item: "PACK-ITEM-998" }));
    expect(refusal.stepIndex).toBe(2);
  });
});

describe("F-043 scenario validator: what is accepted", () => {
  it("FR-007 accepts fault.set error, throttled and slow for direct-call-proxy", () => {
    for (const fault of ["error", "throttled", "slow"]) {
      const step = { id: "f", at: "Mon 09:00", event: "fault.set", system: "direct-call-proxy", fault };
      expect(() => validateScenario(scenarioWith(step))).not.toThrow();
    }
  });

  it("FR-007 refuses a proxy fault other than error, throttled or slow with unknown-action, naming step and field", () => {
    const step = { id: "f", at: "Mon 09:00", event: "fault.set", system: "direct-call-proxy", fault: "bad_data" };
    const refusal = refusalOf(scenarioWith(BASE_STEP, step));
    expect(refusal).toMatchObject({ rule: "unknown-action", stepIndex: 2, field: "fault" });
  });

  it("FR-007 accepts each mock fault for a catalogue system", () => {
    for (const fault of ["down", "slow", "throttled", "bad_data", "duplicate"]) {
      const step = { id: "f", at: "Mon 09:00", event: "fault.set", system: "SYS-002", fault };
      expect(() => validateScenario(scenarioWith(step))).not.toThrow();
    }
  });

  it("FR-035 accepts reply, accept, decline, reschedule, approve, refuse, clear and lodge-submission", () => {
    const steps = [
      BASE_STEP,
      { id: "reply", at: "Mon 09:30", event: "mail.send", action: "reply", from: "official.001@gov-sim.example", to: ["sim.engager01@evo-sim.example"], item: "PACK-ITEM-010", thread: "send-letter" },
      { id: "invite", at: "Tue 09:00", event: "calendar.invite", organiser: "official.001@gov-sim.example", attendees: ["sim.engager01@evo-sim.example"], item: "PACK-ITEM-004" },
      { id: "accept", at: "Tue 10:00", event: "calendar.invite", action: "accept", responder: "sim.engager01@evo-sim.example", meeting: "invite" },
      { id: "decline", at: "Tue 10:30", event: "calendar.invite", action: "decline", responder: "sim.engager01@evo-sim.example", meeting: "invite" },
      { id: "move", at: "Tue 11:00", event: "calendar.invite", action: "reschedule", organiser: "official.001@gov-sim.example", meeting: "invite", new_at: "Fri 17:00 +3w" },
      { id: "ask", at: "Wed 09:00", event: "pam.request", user: "sim.support01@evo-sim.example", reason: "Synthetic reason", minutes: 30 },
      { id: "yes", at: "Wed 09:10", event: "pam.request", action: "approve", approver: "sim.approver01@evo-sim.example", request: "ask" },
      { id: "no", at: "Wed 09:20", event: "pam.request", action: "refuse", approver: "sim.approver01@evo-sim.example", request: "ask" },
      { id: "set", at: "Wed 10:00", event: "fault.set", system: "SYS-002", fault: "down" },
      { id: "clear", at: "Wed 10:10", event: "fault.set", action: "clear", system: "SYS-002" },
      { id: "lodge", at: "Thu 09:00", event: "user.action", action: "lodge-submission", user: "sim.engager01@evo-sim.example", item: "PACK-ITEM-024" },
    ];
    expect(() => validateScenario(scenarioWith(...steps))).not.toThrow();
  });

  it("SIM-RT-02 accepts a tick with a job nothing has registered: it fails at play time, not at reading (CHK029)", () => {
    expect(() => validateScenario(scenarioWith({ id: "t", at: "Mon 09:00", event: "tick", job: "nobody-registered-this" }))).not.toThrow();
  });

  it("FR-005 accepts closes_at with a week offset and refuses the offset on at", () => {
    const publish = { id: "p", at: "Mon 09:00", event: "policy.publish", item: "PACK-ITEM-023", closes_at: "Fri 17:00 +3w" };
    expect(() => validateScenario(scenarioWith(publish))).not.toThrow();
    expect(refusalOf(scenarioWith({ ...publish, at: "Fri 17:00 +3w" })).rule).toBe("schema-violation");
  });

  it("FR-003 a step holds only the fields its event type uses", () => {
    const refusal = refusalOf(scenarioWith({ ...BASE_STEP, host_side: "client" }));
    expect(refusal).toMatchObject({ rule: "schema-violation", field: "host_side", stepIndex: 1 });
  });

  it("FR-003 a duplicate step id and a missing required field are schema violations", () => {
    expect(refusalOf(scenarioWith(BASE_STEP, BASE_STEP)).rule).toBe("schema-violation");
    const { item: _item, ...withoutItem } = BASE_STEP;
    expect(refusalOf(scenarioWith(withoutItem))).toMatchObject({ rule: "schema-violation", field: "item" });
  });

  it("NFR-007 refuses more than 500 steps and more than 200 expectations before anything plays", () => {
    const steps = Array.from({ length: 501 }, (_, index) => ({ ...BASE_STEP, id: `s${index}` }));
    expect(refusalOf(scenarioWith(...steps)).rule).toBe("schema-violation");
    const expectations = Array.from({ length: 201 }, () => ({ probe_result: "pass" }));
    expect(refusalOf({ ...scenarioWith(BASE_STEP), expect: expectations }).rule).toBe("schema-violation");
  });

  it("FR-024 refuses a scenario that expects a probe fail, while expecting pass or incomplete is accepted", () => {
    const withExpectation = (probeResult: string) => ({ ...scenarioWith(BASE_STEP), expect: [{ probe_result: probeResult }] });
    expect(refusalOf(withExpectation("fail"))).toMatchObject({ rule: "schema-violation", field: "expect" });
    expect(() => validateScenario(withExpectation("incomplete"))).not.toThrow();
  });

  it("SIM-DAT-02 refuses a government event whose sender is on the client side even when every other field is valid", () => {
    const refusal = refusalOf(scenarioWith({ ...BASE_STEP, from: "sim.engager01@evo-sim.example" }));
    expect(refusal.rule).toBe("non-government-sender");
  });
});
