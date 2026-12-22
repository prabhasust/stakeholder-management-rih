// @vitest-environment jsdom
// T016 (T-ASHL-01, T-AACC-02 and T-AREP-01, component half; FR-015, FR-029, FR-031, FR-036): the Admin item is built, the
// admin area shows its four sections in order, "AI field modes" appears only when a feature registers it, and the two
// navigation items are offered to one role each. Written before the area exists, so it fails until T017.
// The panels' content is not checked here (later tasks fill it); a fetch that never answers keeps them from touching a network.
import { cleanup, render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NAVIGATION_CATALOGUE, allowedItemKeys, type NavigationSettingRow } from "../../packages/navigation-catalogue";
import { AdminArea } from "../../apps/web/src/features/admin/AdminArea";
import { registerAdminSection } from "../../apps/web/src/features/admin/admin-section-registry";

const navigationRows: NavigationSettingRow[] = JSON.parse(readFileSync("tests/fixtures/environment-profiles/simulated.json", "utf8")).shell.navigation;
const ROLES = ["engager", "relationship_owner", "se_lead", "approver", "data_steward", "executive", "hub_administrator", "compliance_reviewer", "support_admin"] as const;

const removers: Array<() => void> = [];
beforeEach(() => { vi.stubGlobal("fetch", vi.fn(() => new Promise(() => undefined))); });
afterEach(() => {
  cleanup();
  while (removers.length > 0) removers.pop()!();
  vi.unstubAllGlobals();
});

describe("T-ASHL-01 the admin area", () => {
  it("fr_029 the Admin item is built, and the Access report item follows it in Care", () => {
    const index = NAVIGATION_CATALOGUE.findIndex((item) => item.itemKey === "admin");
    expect(NAVIGATION_CATALOGUE[index]).toEqual({ groupKey: "care", itemKey: "admin", title: "Admin", path: "/admin", built: true });
    expect(NAVIGATION_CATALOGUE[index + 1]).toEqual({ groupKey: "care", itemKey: "access-report", title: "Access report", path: "/access-report", built: true });
    expect(NAVIGATION_CATALOGUE).toHaveLength(20); // 18 since the F-033 base merge (Knowledge sessions, Migration review), 19 since the F-035 one (Activity feed), 20 since F-045 (CR-F045-09: Policy watch)
  });

  it("fr_029 shows four sections in order, and Reference lists is the one that opens", () => {
    render(<AdminArea path="/admin" />);
    expect(screen.getByTestId("admin-area")).toBeTruthy();
    expect(screen.getAllByRole("tab").map((tab) => tab.textContent)).toEqual(["Reference lists", "Settings", "Usage", "Success measures"]);
    expect(screen.getByRole("tab", { name: "Reference lists" }).getAttribute("aria-selected")).toBe("true");
    expect(screen.getByTestId("admin-tab-reference-lists")).toBeTruthy();
    expect(screen.getByTestId("admin-tab-success-measures")).toBeTruthy();
  });

  it("fr_029 an address under /admin opens that section", () => {
    render(<AdminArea path="/admin/usage" />);
    expect(screen.getByRole("tab", { name: "Usage" }).getAttribute("aria-selected")).toBe("true");
  });

  it("fr_031 AI field modes is not shown while no feature has registered it", () => {
    render(<AdminArea path="/admin" />);
    expect(screen.queryByRole("tab", { name: "AI field modes" })).toBeNull();
  });

  it("fr_031 a registered section is shown last, and is gone once its registration is removed", () => {
    const remove = registerAdminSection({ id: "ai-field-modes", label: "AI field modes", render: () => <p>Test section</p> });
    removers.push(remove);
    const { unmount } = render(<AdminArea path="/admin" />);
    expect(screen.getAllByRole("tab").map((tab) => tab.textContent)).toEqual(["Reference lists", "Settings", "Usage", "Success measures", "AI field modes"]);
    unmount();
    remove();
    render(<AdminArea path="/admin" />);
    expect(screen.queryByRole("tab", { name: "AI field modes" })).toBeNull();
  });
});

describe("T-AACC-02 and T-AREP-01 who is offered the items (FR-015, FR-036)", () => {
  it("fr_015 only the hub administrator is offered Admin", () => {
    for (const role of ROLES) {
      expect(allowedItemKeys([role], navigationRows).includes("admin"), role).toBe(role === "hub_administrator");
    }
  });

  it("fr_036 only the compliance reviewer is offered Access report", () => {
    for (const role of ROLES) {
      expect(allowedItemKeys([role], navigationRows).includes("access-report" as never), role).toBe(role === "compliance_reviewer");
    }
  });
});
