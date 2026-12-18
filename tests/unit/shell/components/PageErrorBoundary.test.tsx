// @vitest-environment jsdom
// T077 (F-010 FR-014, threat T-14): a fault while a page draws is held inside the page area. The person sees one
// sentence with Try again and a link to Home, and the header, navigation, footer and marker stay and still work.
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Shell } from "../../../../apps/web/src/features/shell/components/Shell";
import type { ShellSession } from "../../../../apps/web/src/features/shell/hooks/useShellSession";
import { allowedItemKeys } from "../../../../packages/navigation-catalogue";
import { webSettingsFixture } from "../../../helpers/web-settings-fixture";

// Home is the page that faults: it throws while `homeFaults.on` is true.
const homeFaults = vi.hoisted(() => ({ on: false }));
vi.mock("../../../../apps/web/src/features/shell/components/pages/HomePage", () => ({
  HomePage: () => {
    if (homeFaults.on) throw new Error("synthetic fault in DIR-USER-001 at render");
    return <p data-testid="empty-state">Home content</p>;
  },
}));

const settings = webSettingsFixture("simulated");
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
    // F-030 (CR-F030-05) builds Briefings, so the not-ready-yet page is opened at Data quality, the one item still without a screen, which
    // only a lead or a steward is shown. What the test checks is unchanged.
    renderShell(["se_lead"]);
    act(() => fireEvent.click(screen.getByTestId("nav-item-data-quality")));
    expect(screen.getByTestId("page-message").textContent).toBe("This part of the hub is not ready yet. Go to Home.");
  });
});
