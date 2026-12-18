// @vitest-environment jsdom
// T051 (F-010 FR-002, FR-009, NFR-ARC-10, BI-02, threat T-03): the header shows the profile's values and nothing hard-coded.
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Header } from "../../../../apps/web/src/features/shell/components/Header";
import { SidebarBrand } from "../../../../apps/web/src/features/shell/components/SidebarBrand";
import { webSettingsFixture } from "../../../helpers/web-settings-fixture";

afterEach(cleanup);

const view = { displayName: "Synthetic Person", roles: ["engager" as const] };

// F-051 (CR-F051-02): the logo and app name moved from the header to the top of the sidebar (SidebarBrand), and the
// logo file became the product mark with the same accessible name. The profile rules checked here are unchanged.
describe("Header", () => {
  it("shows the logo alt text and the app name from the profile", () => {
    const settings = webSettingsFixture("simulated");
    render(<SidebarBrand shell={settings.shell} />);
    expect(screen.getByTestId("shell-logo").getAttribute("aria-label")).toBe(settings.shell.logo.altText.value);
    expect(screen.getByTestId("shell-app-name").textContent).toBe(settings.shell.appName.value);
  });

  it("shows another profile's own values with no code change", () => {
    const first = webSettingsFixture("simulated");
    const second = webSettingsFixture("second-brand");
    expect(second.shell.appName.value).not.toBe(first.shell.appName.value);
    render(<SidebarBrand shell={second.shell} />);
    expect(screen.getByTestId("shell-app-name").textContent).toBe(second.shell.appName.value);
    expect(screen.getByTestId("shell-logo").getAttribute("aria-label")).toBe(second.shell.logo.altText.value);
  });

  // The search box (F-051 FR-036) is its own button, outside the reserved places.
  it("reserves empty, hidden places for search, Ask, capture inbox count and notifications, and renders no control for them", () => {
    render(<Header shell={webSettingsFixture("simulated").shell} view={view} onSignOut={() => {}} />);
    for (const name of ["search", "ask", "capture-inbox", "notifications"]) {
      const place = screen.getByTestId(`header-place-${name}`);
      expect(place.getAttribute("aria-hidden")).toBe("true");
      expect(place.textContent).toBe("");
      expect(place.querySelector("button, a, input")).toBeNull();
    }
  });

  it("holds the user menu and the slot for the status strip", () => {
    render(<Header shell={webSettingsFixture("simulated").shell} view={view} onSignOut={() => {}} status={<span data-testid="status-slot">strip</span>} />);
    expect(screen.getByTestId("user-menu-button")).toBeTruthy();
    expect(screen.getByTestId("status-slot")).toBeTruthy();
  });

  it("shows an app name that holds markup as text", () => {
    const settings = webSettingsFixture("simulated");
    const shell = { ...settings.shell, appName: { value: "<b>Hub</b>", status: "client_value" as const } };
    render(<SidebarBrand shell={shell} />);
    expect(screen.getByTestId("shell-app-name").textContent).toBe("<b>Hub</b>");
    expect(document.querySelector("b")).toBeNull();
  });
});
