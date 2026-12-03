// @vitest-environment jsdom
// T051 (F-010 FR-002, FR-009, NFR-ARC-10, BI-02, threat T-03): the header shows the profile's values and nothing hard-coded.
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Header } from "../../../../apps/web/src/features/shell/components/Header";
import { webSettingsFixture } from "../../../helpers/web-settings-fixture";

afterEach(cleanup);

const view = { displayName: "Synthetic Person", roles: ["engager" as const] };

describe("Header", () => {
  it("shows the logo alt text and the app name from the profile", () => {
    const settings = webSettingsFixture("simulated");
    render(<Header shell={settings.shell} view={view} onSignOut={() => {}} />);
    expect(screen.getByTestId("shell-logo").getAttribute("alt")).toBe(settings.shell.logo.altText.value);
    expect(screen.getByTestId("shell-app-name").textContent).toBe(settings.shell.appName.value);
  });

  it("shows another profile's own values with no code change", () => {
    const first = webSettingsFixture("simulated");
    const second = webSettingsFixture("second-brand");
    expect(second.shell.appName.value).not.toBe(first.shell.appName.value);
    render(<Header shell={second.shell} view={view} onSignOut={() => {}} />);
    expect(screen.getByTestId("shell-app-name").textContent).toBe(second.shell.appName.value);
    expect(screen.getByTestId("shell-logo").getAttribute("alt")).toBe(second.shell.logo.altText.value);
  });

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
    render(<Header shell={shell} view={view} onSignOut={() => {}} />);
    expect(screen.getByTestId("shell-app-name").textContent).toBe("<b>Hub</b>");
    expect(document.querySelector("header b")).toBeNull();
  });
});
