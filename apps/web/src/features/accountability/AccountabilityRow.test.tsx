// @vitest-environment jsdom
// F-026 T029 (TS-13; FR-001, FR-003, FR-008, FR-013, F-021 FR-023, NFR-UX-04): one row of the view.
// - A row shows the type's icon and word, the title, the owner, the due date as "27 Nov 2026" or the words "No due date",
//   and the status pill.
// - An overdue commitment shows the overdue icon and the word "Overdue".
// - A commitment row opens /my-commitments/{id} and a risk row /risks/{id}. An issue row is not a link while no `issues`
//   page is registered, and becomes one when a test registers it (F-022 will).
// - The word "scope" is never shown.
// Rows come from the pack's cases (tests/support/accountability-rows.ts).
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { registerFeaturePage } from "../../shared/shell/feature-pages";
import { rowOfCase } from "../../../../../tests/support/accountability-rows";
import { AccountabilityRow } from "./AccountabilityRow";

afterEach(cleanup);

const renderRow = (caseId: string) => {
  const row = rowOfCase(caseId);
  render(<table><tbody><AccountabilityRow row={row} /></tbody></table>);
  return { row, shown: screen.getByTestId("accountability-row") };
};

describe("AccountabilityRow (FR-001, FR-013)", () => {
  it("fr_001 shows the type icon and word, title, owner, due date and status pill", () => {
    const { row, shown } = renderRow("ACV-COM-OPEN");
    expect(within(shown).getByText("Commitment")).toBeTruthy();
    expect(shown.querySelector("svg")).not.toBeNull();
    expect(within(shown).getByText(row.title)).toBeTruthy();
    expect(within(shown).getByText(row.owner!.displayName)).toBeTruthy();
    expect(within(shown).getByText(/^\d{1,2} [A-Z][a-z]{2} \d{4}$/)).toBeTruthy();
    expect(within(shown).getAllByTestId("status-pill").map((pill) => pill.textContent)).toContain("Open");
  });

  it("fr_001 an issue and a risk say No due date", () => {
    expect(renderRow("ACV-ISS-OPEN").shown.textContent).toContain("No due date");
    cleanup();
    expect(renderRow("ACV-RSK-OPEN").shown.textContent).toContain("No due date");
  });

  it("fr_003 an overdue commitment shows the overdue icon and the word Overdue", () => {
    const { shown } = renderRow("ACV-COM-OVD");
    const overdue = within(shown).getAllByTestId("status-pill").find((pill) => pill.textContent === "Overdue");
    expect(overdue).toBeDefined();
    expect(overdue!.querySelector("svg")).not.toBeNull();
  });

  it("nfr_ux_04 the word scope is never shown", () => {
    for (const caseId of ["ACV-COM-OPEN", "ACV-ISS-OPEN", "ACV-RSK-OPEN"]) {
      cleanup();
      expect(renderRow(caseId).shown.textContent?.toLowerCase()).not.toContain("scope");
    }
  });
});

describe("AccountabilityRow links (FR-008, F-021 FR-023)", () => {
  it("fr_008 a commitment opens its page and a risk opens its page", () => {
    const commitment = renderRow("ACV-COM-OPEN");
    expect(within(commitment.shown).getByRole("link", { name: commitment.row.title }).getAttribute("href")).toBe(`/my-commitments/${commitment.row.id}`);
    cleanup();
    const risk = renderRow("ACV-RSK-OPEN");
    expect(within(risk.shown).getByRole("link", { name: risk.row.title }).getAttribute("href")).toBe(`/risks/${risk.row.id}`);
  });

  it("fr_008 an issue is not a link until an issues page is registered, then it is", () => {
    const plain = renderRow("ACV-ISS-OPEN");
    expect(within(plain.shown).queryByRole("link")).toBeNull();
    cleanup();
    const unregister = registerFeaturePage("issues", { ownsSubPaths: true, render: () => null });
    try {
      const linked = renderRow("ACV-ISS-OPEN");
      expect(within(linked.shown).getByRole("link", { name: linked.row.title }).getAttribute("href")).toBe(`/issues/${linked.row.id}`);
    } finally {
      unregister();
    }
  });
});

describe("the sensitivity badge (FR-012, FR-013)", () => {
  it("fr_012 a restricted row shows the badge with its icon and word; a general row shows none", () => {
    const { shown } = renderRow("ACV-RESTRICTED");
    expect(within(shown).getByText("Ministerial – restricted")).toBeTruthy();
    expect(within(shown).getByText("Ministerial – restricted").parentElement?.querySelector("svg")).not.toBeNull();
    cleanup();
    const general = renderRow("ACV-COM-OPEN").shown;
    expect(within(general).queryByText(/restricted|Sensitive/)).toBeNull();
  });
});
