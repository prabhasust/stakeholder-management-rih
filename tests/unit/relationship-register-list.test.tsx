// @vitest-environment jsdom
// F-025 T050 and T055 (FR-017, FR-018, FR-007; CR-F025-03 part B; TS-20 list part): the stakeholder list shows each card's
// relationship status as a chip in icon and word, "Not assessed" for none, "Hidden" with a lock for a caller without the
// profile; the status filter is offered to a holder and not to anyone else, and sends `relationshipStatus` to the list door.
// The browser checks against the answer key are tests/e2e/relationship-register.spec.ts.
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clearListViewStates } from "../../apps/web/src/shared/records/list-view-state";
import { RecordsSessionProvider } from "../../apps/web/src/shared/records/records-context";
import type { RecordsClient } from "../../apps/web/src/shared/records/records-client";
import type { RegisterClient, StakeholderCard } from "../../apps/web/src/features/register/register-client";
import { RegisterSessionProvider } from "../../apps/web/src/features/register/register-session";
import { StakeholderListPage } from "../../apps/web/src/features/register/StakeholderListPage";

beforeEach(clearListViewStates);
afterEach(cleanup);

const trust = { whoCanSee: "Only people with access to these records can see this.", source: "hub", sourceLink: null, checked: "entered", unverified: false, aiSuggestedFields: [] };
const card = (id: string, name: string, relationshipStatus: string | null): StakeholderCard => ({
  id, kind: "person", displayName: name, positionTitle: "Director", organisation: { id: "o1", name: "Test Office" },
  personStatus: "active", personType: "external", lastContact: null, primaryOwner: null, sensitivity: "general",
  archived: false, unverified: false, maskedFields: relationshipStatus === null ? ["relationshipStatus"] : [], trust, relationshipStatus,
} as unknown as StakeholderCard);

function show(cards: StakeholderCard[]) {
  const register = {
    listStakeholders: vi.fn(async () => ({ cards, pageSize: 25 })),
    searchStakeholders: vi.fn(async () => ({ cards: [], pageSize: 25 })),
    listReferenceValues: vi.fn(async () => ({ values: [] })),
  } as unknown as RegisterClient;
  const records = { getMyAccess: async () => ({ actions: { business: ["read"] } }) } as unknown as RecordsClient;
  render(
    <RecordsSessionProvider session={{ client: records, userId: "u1" }}>
      <RegisterSessionProvider client={register} user={{ id: "u1", displayName: "Test User" }}>
        <StakeholderListPage />
      </RegisterSessionProvider>
    </RecordsSessionProvider>,
  );
  fireEvent.click(screen.getByRole("button", { name: "Table" }));
  return register;
}

const chipOf = async (name: string) => within((await screen.findByRole("link", { name })).closest("tr")!).getByTestId("relationship-status-chip");

describe("TS-20 the list's relationship status chip", () => {
  it("fr_017 shows each card's status as icon and word, in place of the record's own status", async () => {
    show([card("p1", "Alice Puri", "cooling"), card("p2", "Angus Kandasamy", "not-assessed")]);
    expect((await chipOf("Alice Puri")).textContent).toBe("Cooling");
    expect((await chipOf("Angus Kandasamy")).textContent).toBe("Not assessed");
    expect(screen.queryByTestId("stakeholder-status")).toBeNull();
  });

  it("fr_007 shows Hidden for a caller without the profile", async () => {
    show([card("p1", "Alice Puri", null)]);
    expect((await chipOf("Alice Puri")).textContent).toBe("Hidden");
  });
});

describe("TS-20 the list's status filter", () => {
  it("fr_018 is offered to a holder with the five words, and sends the choice to the list door", async () => {
    const register = show([card("p1", "Alice Puri", "steady")]);
    await chipOf("Alice Puri");
    const filter = screen.getByRole("combobox", { name: /relationship status/i });
    expect(within(filter).getAllByRole("option").map((option) => option.textContent)).toEqual(["Any", "Strong", "Steady", "Cooling", "At risk", "Not assessed"]);
    fireEvent.change(filter, { target: { value: "cooling" } });
    await screen.findByTestId("result-count");
    expect(vi.mocked(register.listStakeholders).mock.lastCall?.[0]).toMatchObject({ relationshipStatus: "cooling" });
  });

  it("fr_007 is not offered to a caller without the profile", async () => {
    show([card("p1", "Alice Puri", null), card("p2", "Angus Kandasamy", null)]);
    await chipOf("Alice Puri");
    expect(screen.queryByRole("combobox", { name: /relationship status/i })).toBeNull();
    expect(screen.queryByRole("combobox", { name: /^status/i })).toBeNull();
  });
});
