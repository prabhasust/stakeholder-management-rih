// @vitest-environment jsdom
// T077 (F-010 FR-014, threat T-14): a fault while a page draws is held inside the page area. The person sees one
// sentence with Try again and a link to Home, and the header, navigation, footer and marker stay and still work.
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Shell } from "../../../../apps/web/src/features/shell/components/Shell";
import type { ShellSession } from "../../../../apps/web/src/features/shell/hooks/useShellSession";
import { allowedItemKeys } from "../../../../packages/navigation-catalogue";
import { NOT_READY_TEST_KEY, rowsWithNotReadyItem } from "../../../helpers/not-ready-catalogue";
import { webSettingsFixture } from "../../../helpers/web-settings-fixture";

// Home is the page that faults: it throws while `homeFaults.on` is true.
const homeFaults = vi.hoisted(() => ({ on: false }));
vi.mock("../../../../apps/web/src/features/shell/components/pages/HomePage", () => ({
  HomePage: () => {
    if (homeFaults.on) throw new Error("synthetic fault in DIR-USER-001 at render");
    return <p data-testid="empty-state">Home content</p>;
  },
}));

// No real item is left without a screen, so the Shell is given a test-only copy of the catalogue that adds one item that
// is not built (tests/helpers/not-ready-catalogue.ts). The real catalogue and the product settings are not changed.
vi.mock("../../../../packages/navigation-catalogue", async (importOriginal) => {
  const real = await importOriginal<typeof import("../../../../packages/navigation-catalogue")>();
  const helper = await import("../../../helpers/not-ready-catalogue");
  const catalogue = helper.catalogueWithNotReadyItem(real.NAVIGATION_CATALOGUE);
  // The two functions of the package that read the catalogue are given the same test copy.
  const allowedItemKeys = (roles: readonly string[], rows: ReadonlyArray<{ itemKey: string; roles: string[] }>) => {
    const allowed = new Set(rows.filter((row) => row.roles.some((role) => roles.includes(role))).map((row) => row.itemKey));
    return catalogue.filter((item) => allowed.has(item.itemKey)).map((item) => item.itemKey);
  };
  const allowedGroups = (keys: readonly string[]) => real.NAVIGATION_GROUPS
    .map((group) => ({ ...group, items: catalogue.filter((item) => item.groupKey === group.groupKey && keys.includes(item.itemKey)) }))
    .filter((group) => group.items.length > 0);
  return { ...real, NAVIGATION_CATALOGUE: catalogue, allowedItemKeys, allowedGroups };
});

const baseSettings = webSettingsFixture("simulated");
const settings = {
  ...baseSettings,
  shell: { ...baseSettings.shell, navigation: rowsWithNotReadyItem(baseSettings.shell.navigation) },
};
const sessionFor = (roles: ShellSession["view"]["roles"]): ShellSession => ({
  view: { displayName: "Synthetic Person", roles },
  allowedItemKeys: allowedItemKeys(roles, settings.shell.navigation),
  environmentMode: "simulated",
});

function renderShell(roles: ShellSession["view"]["roles"] = ["engager"]) {
  const onSignOut = vi.fn();
  const status = <div data-testid="status-strip"><span data-testid="simulated-data-marker">SIMULATED DATA</span></div>;
  render(<Shell settings={settings} session={sessionFor(roles)} onSignOut={onSignOut} status={status} />);
  return { onSignOut };
}

beforeEach(() => {
  window.history.replaceState({}, "", "/");
  window.localStorage.setItem("srih.privacyNoticeSeen", "yes"); // the notice was read before; not under test here
  homeFaults.on = true;
  // React reports a caught render error to the console; keep the test output readable.
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  window.localStorage.clear();
  vi.restoreAllMocks();
});

describe("PageErrorBoundary around the page area", () => {
  it("shows the page-fault sentence, Try again and a link to Home, and no code or identifier", () => {
    renderShell();
    const message = screen.getByTestId("page-message");
    expect(message.textContent).toBe("Something went wrong on this page. Try again, or go to Home.");
    expect(screen.getByRole("button", { name: "Try again" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "Go to Home" }).getAttribute("href")).toBe("/");
    expect(screen.getByTestId("page-area").textContent).not.toMatch(/DIR-USER|Error|at render/);
  });

  it("keeps the header, navigation, footer and marker on screen and working", () => {
    const { onSignOut } = renderShell();
    expect(screen.getByTestId("shell-header")).toBeTruthy();
    expect(screen.getByTestId("shell-footer")).toBeTruthy();
    expect(screen.getByTestId("simulated-data-marker").textContent).toBe("SIMULATED DATA");
    // The navigation still moves to another page.
    act(() => fireEvent.click(screen.getByTestId("nav-item-stakeholders")));
    expect(screen.getByTestId("page-title").textContent).toBe("Stakeholders");
    // The user menu still signs out.
    fireEvent.click(screen.getByTestId("user-menu-button"));
    fireEvent.click(screen.getByTestId("sign-out"));
    expect(onSignOut).toHaveBeenCalledTimes(1);
  });

  it("Try again draws the page again", () => {
    renderShell();
    homeFaults.on = false;
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(screen.getByTestId("empty-state").textContent).toBe("Home content");
    expect(screen.queryByTestId("page-message")).toBeNull();
  });

  it("moving to another page clears the fault", () => {
    // The not-ready-yet page is opened at the test-only item that is not built. What the test checks is unchanged.
    renderShell(["se_lead"]);
    act(() => fireEvent.click(screen.getByTestId(`nav-item-${NOT_READY_TEST_KEY}`)));
    expect(screen.getByTestId("page-message").textContent).toBe("This part of the hub is not ready yet. Go to Home.");
  });
});
