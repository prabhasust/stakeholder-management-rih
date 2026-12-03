// @vitest-environment jsdom
// T052 (F-010 FR-003, FR-006, FR-021): the navigation shows the allowed items, in groups, and marks the current one.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { allowedItemKeys, type HubRoleId } from "../../../../packages/navigation-catalogue";
import { Navigation } from "../../../../apps/web/src/features/shell/components/Navigation";
import { webSettingsFixture } from "../../../helpers/web-settings-fixture";

afterEach(() => {
  cleanup();
  window.history.replaceState({}, "", "/");
});

const rows = webSettingsFixture("simulated").shell.navigation;
const keysFor = (...roles: HubRoleId[]) => allowedItemKeys(roles, rows);

describe("Navigation", () => {
  it("is named Main and has one h2 per group in order, for a role that sees every group", () => {
    render(<Navigation allowedKeys={keysFor("engager", "hub_administrator")} currentPath="/" />);
    expect(screen.getByRole("navigation", { name: "Main" })).toBeTruthy();
    const headings = screen.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent);
    expect(headings).toEqual(["My work", "Relationships", "Engagement", "Insight", "Care"]);
  });

  it("leaves out a group that holds no allowed item", () => {
    render(<Navigation allowedKeys={keysFor("support_admin")} currentPath="/" />);
    const headings = screen.getAllByRole("heading", { level: 2 }).map((heading) => heading.textContent);
    expect(headings).toEqual(["My work"]);
    expect(screen.getAllByRole("link").map((link) => link.textContent)).toEqual(["Home"]);
  });

  it("marks the current item with aria-current and a mark that is not colour", () => {
    render(<Navigation allowedKeys={keysFor("engager")} currentPath="/stakeholders" />);
    const current = screen.getByTestId("nav-item-stakeholders");
    expect(current.getAttribute("aria-current")).toBe("page");
    expect(current.querySelector('[data-testid="nav-current-mark"]')).toBeTruthy();
    expect(screen.getByTestId("nav-item-home").hasAttribute("aria-current")).toBe(false);
  });

  it("marks Home as current at the address /", () => {
    render(<Navigation allowedKeys={keysFor("engager")} currentPath="/" />);
    expect(screen.getByTestId("nav-item-home").getAttribute("aria-current")).toBe("page");
  });

  it("changes the address, without a page load, when an item is chosen", () => {
    render(<Navigation allowedKeys={keysFor("engager")} currentPath="/" />);
    fireEvent.click(screen.getByTestId("nav-item-stakeholders"));
    expect(window.location.pathname).toBe("/stakeholders");
  });
});
