// @vitest-environment jsdom
// F-034 T025 (T-AREF-12, component part; CR-13, D-13 items 2 and 3, F-014 FR-017): the register's "role seen" filter no longer
// asks for the retired roles (that is for the hub administrator only). It offers the retired roles the listed page reports in
// `retiredRolesSeen`, marked "(no longer in use)", and filtering by one still works. A retired role nobody on the page was seen
// in is not offered. Written before the page changes (T026), so it fails first.
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clearListViewStates } from "../../apps/web/src/shared/records/list-view-state";
import { RecordsSessionProvider } from "../../apps/web/src/shared/records/records-context";
import type { RecordsClient } from "../../apps/web/src/shared/records/records-client";
import type { RegisterClient, StakeholderQuery } from "../../apps/web/src/features/register/register-client";
import { RegisterSessionProvider } from "../../apps/web/src/features/register/register-session";
import { StakeholderListPage } from "../../apps/web/src/features/register/StakeholderListPage";

afterEach(cleanup);
beforeEach(clearListViewStates);

const trust = { whoCanSee: "Only people with access to these records can see this.", source: "manual", sourceLink: null, checked: "person", unverified: false, aiSuggestedFields: [] };
const card = (id: string, name: string) => ({
  id, kind: "person", displayName: name, positionTitle: "Director", organisation: { id: "o1", name: "Test Office" }, personStatus: "active",
  personType: "external", lastContact: null, primaryOwner: null, sensitivity: "general", archived: false, unverified: false, maskedFields: [], trust, relationshipStatus: "steady",
});

const FORMER = { id: "r-former", name: "Former Liaison", retired: true };

function fakeClient(retiredRolesSeen: unknown[] | undefined) {
  return {
    listStakeholders: vi.fn(async (_query: StakeholderQuery) => ({ cards: [card("p1", "Alice Puri")], pageSize: 25, ...(retiredRolesSeen === undefined ? {} : { retiredRolesSeen }) })),
    searchStakeholders: vi.fn(async () => ({ cards: [], pageSize: 25 })),
    listReferenceValues: vi.fn(async () => ({ values: [{ id: "r-sponsor", list: "role", name: "Sponsor", active: true, version: "1" }] })),
  };
}

function show(client: ReturnType<typeof fakeClient>) {
  const records = { getMyAccess: async () => ({ actions: { business: ["read"] } }) } as unknown as RecordsClient;
  render(
    <RecordsSessionProvider session={{ client: records, userId: "u1" }}>
      <RegisterSessionProvider client={client as unknown as RegisterClient} user={{ id: "u1", displayName: "Test User" }}>
        <StakeholderListPage />
      </RegisterSessionProvider>
    </RecordsSessionProvider>,
  );
}

const roleOptions = async () => {
  const select = await screen.findByRole("combobox", { name: /role seen/i });
  await waitFor(() => expect(within(select).getAllByRole("option").length).toBeGreaterThan(1));
  return within(select).getAllByRole("option").map((option) => option.textContent);
};

describe("T-AREF-12 the register filter and retired roles", () => {
  it("asks for the roles without includeRetired", async () => {
    const client = fakeClient([FORMER]);
    show(client);
    await roleOptions();
    expect(client.listReferenceValues).toHaveBeenCalled();
    for (const [, query] of client.listReferenceValues.mock.calls as unknown as Array<[string, { includeRetired?: boolean }]>) expect(query.includeRetired).not.toBe(true);
  });

  it("offers a retired role the page reports, marked no longer in use, and filtering by it sends that role", async () => {
    const client = fakeClient([FORMER]);
    show(client);
    expect(await screen.findByRole("option", { name: "Former Liaison (no longer in use)" })).toBeTruthy();
    expect(await roleOptions()).toContain("Sponsor");
    fireEvent.change(screen.getByRole("combobox", { name: /role seen/i }), { target: { value: "r-former" } });
    await waitFor(() => expect(client.listStakeholders.mock.calls.some(([query]) => query.roleSeen === "r-former")).toBe(true));
  });

  it("does not offer a retired role nobody on the page was seen in", async () => {
    const client = fakeClient(undefined);
    show(client);
    const options = await roleOptions();
    expect(options).toContain("Sponsor");
    expect(options.join("|")).not.toContain("no longer in use");
  });
});
