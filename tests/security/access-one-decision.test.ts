// T091 (FR-011, BI-16, BI-17; T-ONE-01): one access decision serves every surface. For every answer-key case that both
// the backend-for-frontend and the background service can be asked (a job action, which the background service asks as
// `edit` on the configuration class, A-09), the two decisions are identical and equal the answer key. The BFF is asked
// through AccessControlledRecords as the seeded user; the background service through its AccessDecisionSource.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import type { SeededHubUserEntry } from "../../data/synthetic/seeded-users";
import { createAccessDecisionSource } from "../../services/background/src/adapters/access-decision-source";
import { accessCallerFor, AccessWorld } from "../support/access-world";
import { seededSettingsStore } from "../support/seeded-access-settings";

interface Row { hubUserId: string; action: string; kind: string; kindClass: string; expected: "allowed" | "refused" }

const key = JSON.parse(readFileSync("data/synthetic/answer-key/access-answer-key.json", "utf8")) as {
  seededHubUsers: SeededHubUserEntry[];
  accessExpectations: { actionOutcomes: Row[] };
};
const userOf = new Map(key.seededHubUsers.map((user) => [user.hubUserId, user]));

describe("T-ONE-01 the BFF and the background service give one decision (FR-011)", () => {
  it("agree with each other and with the answer key on every job-action case both are asked", async () => {
    const cases = key.accessExpectations.actionOutcomes.filter((row) => row.kind === "job-action" && row.action === "edit");
    expect(cases).toHaveLength(key.seededHubUsers.length);
    const world = new AccessWorld();
    // The BFF's world reads its settings from its own store; both read the same seeded rows.
    const background = createAccessDecisionSource({ settingsStore: seededSettingsStore() });
    const outcomes = new Set<string>();

    for (const row of cases) {
      const user = userOf.get(row.hubUserId)!;
      const bff = await world.recordsFor(accessCallerFor(user)).decideWithoutRecord("edit", "configuration");
      const job = await background.mayTakeJobAction(user.groupIds, user.hubUserId, "manual-trigger");
      // The BFF's surface gives the decision only (its receipt goes to the log), so the decision is what is compared.
      expect(job.allowed, row.hubUserId).toBe(bff.allowed);
      expect(bff.allowed ? "allowed" : "refused", row.hubUserId).toBe(row.expected);
      outcomes.add(row.expected);
    }
    // Both a grant and a refusal were compared.
    expect([...outcomes].sort()).toEqual(["allowed", "refused"]);
  });
});
