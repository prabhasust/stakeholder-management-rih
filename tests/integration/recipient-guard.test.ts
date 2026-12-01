// T078 (tag stand-in:F-004): a job tells hub users only, and never records who it refused
// (FR-007, D-B1, NFR-INT-13, FS-AIG-05, BRU-12, T-05, TM P-01, TS-16). The addresses are made up.
import { afterEach, describe, expect, it } from "vitest";
import { startServiceHarness, type ServiceHarness } from "../support/background-harness";
import { runNow, runsOf } from "../support/background-helpers";

const HUB_USERS = ["first.person@example.test", "second.person@example.test"];
const OUTSIDER = "someone.outside@example.test";

let harness: ServiceHarness | undefined;
afterEach(async () => {
  await harness?.stop();
  harness = undefined;
});

const oneItemToThree = () => [{ itemKey: "item-1", recipients: [HUB_USERS[0], OUTSIDER, HUB_USERS[1]] }];

describe("recipient guard", () => {
  it("tells the two hub users, refuses the third and records only the count and the reason category", async () => {
    harness = await startServiceHarness({ items: oneItemToThree, hubUsers: HUB_USERS });
    const run = await runNow(harness);

    expect(harness.notifications.delivered).toHaveLength(1);
    expect(harness.notifications.delivered[0].recipients).toEqual(HUB_USERS);
    expect(run).toMatchObject({ refusedRecipientCount: 1, recipientRefusalReason: "not-a-hub-user", outcome: "succeeded" });

    const valuesThatMustNotAppear = [OUTSIDER, ...HUB_USERS];
    const mockLog = harness.flows?.mock.manager.status(harness.flows.runId)?.requestLog ?? [];
    const searched = JSON.stringify([await runsOf(harness), mockLog, harness.logLines]);
    for (const value of valuesThatMustNotAppear) expect(searched, value).not.toContain(value);
  });

  it("refuses every recipient when the hub-user list is unavailable", async () => {
    harness = await startServiceHarness({ items: oneItemToThree, hubUsers: HUB_USERS });
    harness.hubUsers.setUnavailable(true);
    const run = await runNow(harness);
    expect(harness.notifications.delivered).toHaveLength(0);
    expect(run).toMatchObject({ refusedRecipientCount: 3, recipientRefusalReason: "not-a-hub-user" });
  });

  it("sends nothing and records no refusal when a job has no recipients", async () => {
    harness = await startServiceHarness({ items: () => [{ itemKey: "item-1" }], hubUsers: HUB_USERS });
    const run = await runNow(harness);
    expect(harness.notifications.delivered).toHaveLength(0);
    expect(run.refusedRecipientCount).toBe(0);
    expect(run.recipientRefusalReason).toBeUndefined();
  });
});
