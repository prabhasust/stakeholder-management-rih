// T062 (TS-ELEV-03, 12, 14; fail-closed): the rules a request must meet when it is submitted.
// Each test says what the caller observes: the answer, and what was or was not recorded.
import { describe, expect, it } from "vitest";
import { submitElevationRequest } from "../../packages/security-domain/src/elevation/submit-request";
import {
  createFakePort,
  createHarness,
  detailsOf,
  LISTED_ROLE,
  MAXIMUM_MINUTES,
  queuedEvents,
  REQUESTER,
  settingsFixture,
} from "../support/elevation-fixtures";

const validBody = { role: LISTED_ROLE, reason: "Fix a failed overnight job", minutes: 60 };

async function submit(body: unknown, settings = settingsFixture, port = createFakePort()) {
  const harness = createHarness();
  const outcome = await submitElevationRequest(harness.deps, settings, port, REQUESTER, body);
  return { ...harness, outcome, port };
}

async function nothingRecorded(harness: Awaited<ReturnType<typeof submit>>): Promise<void> {
  expect(await harness.deps.store.listRequests()).toEqual([]);
  expect(await queuedEvents(harness.outbox)).toEqual([]);
  expect(harness.port.created).toEqual([]);
}

describe("a request missing an item is refused and records nothing (US1-3)", () => {
  it.each([
    ["role", { reason: "x", minutes: 60 }],
    ["reason", { role: LISTED_ROLE, minutes: 60 }],
    ["minutes", { role: LISTED_ROLE, reason: "x" }],
  ])("names the missing %s", async (field, body) => {
    const result = await submit(body);
    expect(result.outcome).toEqual({ kind: "invalid", field });
    await nothingRecorded(result);
  });

  it("treats a reason of only spaces as missing", async () => {
    const result = await submit({ ...validBody, reason: "    " });
    expect(result.outcome).toEqual({ kind: "invalid", field: "reason" });
    await nothingRecorded(result);
  });

  it.each([0, -5, 1.5, "60", null, Number.NaN])("refuses minutes of %s", async (minutes) => {
    const result = await submit({ ...validBody, minutes });
    expect(result.outcome).toEqual({ kind: "invalid", field: "minutes" });
    await nothingRecorded(result);
  });
});

describe("the reason limit is 500 characters after trimming (D-RSN)", () => {
  it("accepts exactly 500 characters, even with spaces round it", async () => {
    const result = await submit({ ...validBody, reason: `  ${"r".repeat(500)}  ` });
    expect(result.outcome.kind).toBe("accepted");
    const [stored] = await result.deps.store.listRequests();
    expect(stored.reason).toBe("r".repeat(500));
  });

  it("refuses 501 characters, naming the reason, and records nothing", async () => {
    const result = await submit({ ...validBody, reason: "r".repeat(501) });
    expect(result.outcome).toEqual({ kind: "invalid", field: "reason" });
    await nothingRecorded(result);
  });
});

describe("the role list and the maximum are checked at submission (US1-12, US1-14)", () => {
  it("a role not on the list is refused with its code, recorded as sent, and the tool is never asked", async () => {
    const result = await submit({ ...validBody, role: "placeholder-role-not-listed" });
    expect(result.outcome).toMatchObject({ kind: "refused", refusalCode: "role_not_on_list" });
    expect(result.port.created).toEqual([]);

    const [request] = await result.deps.store.listRequests();
    expect(request.role).toBe("placeholder-role-not-listed");
    expect(request.scopesOpened).toEqual([]);
    expect(request.levelsOpened).toEqual([]);
    const steps = await result.deps.store.readSteps(request.requestId);
    expect(steps.map((step) => [step.step, step.detailCode])).toEqual([["refused_at_submission", "role_not_on_list"]]);
    expect(detailsOf(await queuedEvents(result.outbox))).toEqual(["step=refused_at_submission;refusal=role_not_on_list"]);
  });

  it("M + 1 minutes is over the maximum, and the answer states the maximum", async () => {
    const result = await submit({ ...validBody, minutes: MAXIMUM_MINUTES + 1 });
    expect(result.outcome).toMatchObject({ kind: "refused", refusalCode: "over_maximum", maximumMinutes: MAXIMUM_MINUTES });
    const [request] = await result.deps.store.listRequests();
    expect(request.requestedMinutes).toBe(MAXIMUM_MINUTES + 1);
    expect(result.port.created).toEqual([]);
  });

  it("exactly M minutes is accepted", async () => {
    const result = await submit({ ...validBody, minutes: MAXIMUM_MINUTES });
    expect(result.outcome.kind).toBe("accepted");
  });

  it("fails closed: no role list accepts nothing, and no maximum accepts nothing", async () => {
    const noRoles = await submit(validBody, { ...settingsFixture, supportRoles: [] });
    expect(noRoles.outcome).toMatchObject({ kind: "refused", refusalCode: "role_not_on_list" });

    const noMaximum = await submit(validBody, { ...settingsFixture, maxElevationMinutes: undefined });
    expect(noMaximum.outcome).toMatchObject({ kind: "refused", refusalCode: "over_maximum" });
    expect(noMaximum.port.created).toEqual([]);
  });
});

describe("an accepted request awaits approval and gives no access (US1-2)", () => {
  it("records the request, the steps requested and tool_accepted, and queues one requested event", async () => {
    const result = await submit(validBody);
    expect(result.outcome.kind).toBe("accepted");

    const [request] = await result.deps.store.listRequests();
    expect(request).toMatchObject({
      requesterId: REQUESTER,
      role: LISTED_ROLE,
      scopesOpened: ["placeholder-scope-a"],
      levelsOpened: ["general", "sensitive"],
      requestedMinutes: 60,
      submittedAt: "2026-12-01T09:00:00.000Z",
    });
    const steps = await result.deps.store.readSteps(request.requestId);
    expect(steps.map((step) => step.step)).toEqual(["requested", "tool_accepted"]);
    expect(steps[1].toolRequestId).toBe("tool-1");
    expect(result.port.created).toEqual([{ user: REQUESTER, role: LISTED_ROLE, reason: "Fix a failed overnight job", minutes: 60 }]);

    const events = await queuedEvents(result.outbox);
    expect(events).toHaveLength(1);
    expect(events[0].event).toMatchObject({ type: "privilege.elevated", user: REQUESTER, source: "srih-hub", detail: "step=requested" });
    expect(events[0].event.record).toEqual({ table: "srih_elevationrequest", id: request.requestId });
  });

  it("never puts the reason in an event", async () => {
    const result = await submit(validBody);
    expect(JSON.stringify(await queuedEvents(result.outbox))).not.toContain("overnight");
  });
});

describe("the tool cannot be reached (S-1 failure path)", () => {
  it("records refused_at_submission with tool_unavailable, queues the event and starts nothing", async () => {
    const port = createFakePort({
      async createRequest() {
        throw { category: "unavailable" };
      },
    });
    const result = await submit(validBody, settingsFixture, port);
    expect(result.outcome).toMatchObject({ kind: "tool_unavailable" });

    const [request] = await result.deps.store.listRequests();
    const steps = await result.deps.store.readSteps(request.requestId);
    expect(steps.map((step) => [step.step, step.detailCode])).toEqual([
      ["requested", null],
      ["refused_at_submission", "tool_unavailable"],
    ]);
    expect(detailsOf(await queuedEvents(result.outbox))).toEqual(["step=requested", "step=refused_at_submission;refusal=tool_unavailable"]);
  });
});
