// F-020 T048/T052 (FR-020, AC-07): an engager may create a commitment only for themself (F-006). A draft whose owner is a
// colleague, whom F-021's owner rule lets own it, is refused `commitments_not_allowed` (403, field `ai`, "Your role cannot create
// commitments."), and the refusal is logged. This is a unit test because no seeded user of the AI cases holds only the engager
// role (U1 may create for a colleague in scope), so the refusal cannot be reached through the door with the pack's users.
import { describe, expect, it, vi } from "vitest";
import type { UserAccess } from "../../packages/access-model";
import type { RegisterReader } from "../../services/bff/src/register/register-reads";

const refused = vi.fn();
// The refusal is logged through F-006; what is checked here is that it is asked for, once, and the answer it gives.
vi.mock("../../services/bff/src/access/access-logging-steps", async (original) => ({
  ...(await original<typeof import("../../services/bff/src/access/access-logging-steps")>()),
  refuse: async (_request: unknown, operation: string) => {
    refused(operation);
    return { status: "failure", operation, error: { category: "not_allowed", retryable: false }, durationMilliseconds: 0, retryCount: 0 };
  },
}));
// The colleague is a user who may own the commitment.
vi.mock("../../services/bff/src/register/owners", async (original) => ({
  ...(await original<typeof import("../../services/bff/src/register/owners")>()),
  accessOfNamedUser: () => ({
    hubUserId: "00000000-0000-4000-8000-00000000f072", roles: ["se_lead"], scopes: ["network"], clearance: { network: "restricted" },
    holdsColumnProfile: true, hubWideClearance: "restricted", hiddenFields: [],
  }),
}));

import { commitmentProblem } from "../../services/bff/src/capture/ai/commitment-checks";

const ME = "00000000-0000-4000-8000-00000000f071";
const COLLEAGUE = "00000000-0000-4000-8000-00000000f072";

const engager: UserAccess = {
  hubUserId: ME, roles: ["engager"], scopes: ["network"], clearance: { network: "restricted" },
  holdsColumnProfile: true, hubWideClearance: "restricted", hiddenFields: [],
};
const reader = { user: async () => engager, request: { settings: undefined } } as unknown as RegisterReader;

const entry = (owner: string) => ({
  valueId: "00000000-0000-4000-8000-00000000f073", title: "Review the staging plan", madeBy: "client" as const, owner,
  dueDate: "2027-01-29", status: "open" as const,
});
const context = { reader, groupsOfNamedUser: () => ["group"], operation: "confirmCaptureItem" };
const access = { scope: "network", sensitivity: "general" };

describe("AC-07 commitments_not_allowed", () => {
  it("fr_020 a draft given to a colleague by an engager is 403 `commitments_not_allowed`, and the refusal is logged", async () => {
    const outcome = await commitmentProblem(context, [entry(COLLEAGUE)], access);
    expect(outcome).toMatchObject({ kind: "problem", problem: { kind: "not_allowed", field: "ai", detail: "Your role cannot create commitments." } });
    expect(refused).toHaveBeenCalledTimes(1);
  });

  it("fr_020 the same draft owned by the engager is allowed", async () => {
    refused.mockClear();
    expect(await commitmentProblem(context, [entry(ME)], access)).toBeUndefined();
    expect(refused).not.toHaveBeenCalled();
  });
});
