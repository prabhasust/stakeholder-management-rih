// @vitest-environment jsdom
// F-026 T040 (FR-005, FR-006, FR-013, NFR-UX-05; contracts/accountability-screens-ui.md UI-03): the filter bar.
// - It offers the owner choices, a stakeholder search (people and organisations the user may open, as the search door
//   answers), every role with retired ones said so, and the status words.
// - The applied filters are stated in words, each with a way to clear it; the default status has nothing to clear.
// - A dropped filter shows "One filter could not be applied, so it was left out." and names nothing.
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { AccountabilityListPage } from "./accountability-client";
import type { AccountabilityAddress } from "./accountability-paths";
import { AccountabilityFilterBar, type FoundStakeholder } from "./AccountabilityFilterBar";

afterEach(cleanup);

const OWNER = { id: "0e5a1000-0000-5000-8000-000000000a01", displayName: "Ari Lane" };
const OTHER_OWNER = { id: "0e5a1000-0000-5000-8000-000000000a02", displayName: "Bo Tran" };
const ROLES = [{ value: "r-1", label: "Regulator" }, { value: "r-2", label: "Former Liaison (no longer in use)" }];
const FOUND: FoundStakeholder[] = [{ id: "5eed0001-0000-4000-8000-000000000001", name: "Synthetic Person One", kind: "person" },
  { id: "5eed0002-0000-4000-8000-000000000002", name: "Synthetic Agency", kind: "organisation" }];

type Applied = AccountabilityListPage["appliedFilters"];

function showBar(address: AccountabilityAddress, applied: Applied = { status: "all-open" }, droppedFilters = 0) {
  const onChange = vi.fn<(address: AccountabilityAddress) => void>();
  const search = vi.fn(async () => FOUND);
  render(<AccountabilityFilterBar address={address} applied={applied} droppedFilters={droppedFilters}
    owners={[OWNER, OTHER_OWNER]} roles={ROLES} searchStakeholders={search} onChange={onChange} />);
  return { onChange, search };
}

const optionsOf = (label: string) => within(screen.getByLabelText(label)).getAllByRole("option").map((option) => option.textContent);

describe("the pickers (FR-005)", () => {
  it("fr_005 the owner picker offers the owner choices and sets the owner", () => {
    const { onChange } = showBar({ view: "list" });
    expect(optionsOf("Owner")).toEqual(["Any", "Ari Lane", "Bo Tran"]);
    fireEvent.change(screen.getByLabelText("Owner"), { target: { value: OTHER_OWNER.id } });
    expect(onChange).toHaveBeenCalledWith({ view: "list", owner: OTHER_OWNER.id });
  });

  it("fr_005 the role picker offers every role, a retired one said so", () => {
    const { onChange } = showBar({ view: "list" });
    expect(optionsOf("Role")).toEqual(["Any", "Regulator", "Former Liaison (no longer in use)"]);
    fireEvent.change(screen.getByLabelText("Role"), { target: { value: "r-2" } });
    expect(onChange).toHaveBeenCalledWith({ view: "list", role: "r-2" });
  });

  it("fr_005 the status picker offers the status words", () => {
    const { onChange } = showBar({ view: "board" });
    expect(optionsOf("Status")).toEqual(["All open items", "Open column", "In progress", "Overdue", "Due soon", "Closed items", "Open and closed items"]);
    fireEvent.change(screen.getByLabelText("Status"), { target: { value: "closed" } });
    expect(onChange).toHaveBeenCalledWith({ view: "board", status: "closed" });
  });

  it("fr_005 the stakeholder search sets the stakeholder and its kind", async () => {
    const { onChange, search } = showBar({ view: "list" });
    fireEvent.change(screen.getByLabelText("Stakeholder"), { target: { value: "agency" } });
    fireEvent.click(screen.getByRole("button", { name: "Search" }));
    fireEvent.click(await screen.findByRole("option", { name: /Synthetic Agency/ }));
    expect(search).toHaveBeenCalledWith("agency");
    expect(onChange).toHaveBeenCalledWith({ view: "list", stakeholder: FOUND[1].id, stakeholderKind: "organisation" });
  });
});

describe("the applied filters in words (FR-006, FR-013)", () => {
  it("fr_006 each applied filter is a chip with a way to clear it; the default status has none", () => {
    const address: AccountabilityAddress = { view: "list", owner: OWNER.id, role: "r-1", status: "overdue" };
    const { onChange } = showBar(address, { status: "overdue", owner: OWNER, role: { id: "r-1", name: "Regulator", retired: false, side: "stakeholder" } });
    const applied = screen.getByTestId("applied-filters");
    for (const words of ["Owner: Ari Lane", "Role: Regulator", "Overdue"]) expect(within(applied).getByText(words)).toBeTruthy();
    fireEvent.click(within(applied).getByRole("button", { name: "Remove filter: Owner: Ari Lane" }));
    expect(onChange).toHaveBeenCalledWith({ view: "list", role: "r-1", status: "overdue" });
    cleanup();
    showBar({ view: "list" });
    const plain = screen.getByTestId("applied-filters");
    expect(within(plain).getByText("All open items")).toBeTruthy();
    expect(within(plain).queryAllByRole("button")).toEqual([]);
  });

  it("fr_006 a dropped filter says so and names nothing", () => {
    const hidden = "0e5a1000-0000-5000-8000-00000000dead";
    showBar({ view: "list", owner: hidden }, { status: "all-open" }, 1);
    expect(screen.getByText("One filter could not be applied, so it was left out.")).toBeTruthy();
    expect(screen.getByTestId("applied-filters").textContent).not.toContain(hidden);
    expect(screen.queryByText(/Owner:/)).toBeNull();
  });
});
