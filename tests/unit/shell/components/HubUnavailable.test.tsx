// @vitest-environment jsdom
// T077 (F-010 FR-012, FR-010, threat T-16): when the hub does not answer, the whole shell is replaced by one sentence and
// Try again. The status strip and its marker stay; no name, role or navigation item is shown.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { HubUnavailable } from "../../../../apps/web/src/features/shell/components/HubUnavailable";

afterEach(cleanup);

describe("HubUnavailable", () => {
  it("shows the message and Try again inside main", () => {
    render(<HubUnavailable webMode="simulated" backendMode={undefined} onTryAgain={() => {}} />);
    const page = screen.getByTestId("hub-unavailable");
    expect(page.querySelector("main")).not.toBeNull();
    expect(screen.getByTestId("page-message").textContent).toBe(
      "The hub is not available right now. Nothing you saved has been lost. Try again in a few minutes.",
    );
    expect(screen.getByRole("button", { name: "Try again" })).toBeTruthy();
  });

  it("shows the status strip with the SIMULATED DATA marker", () => {
    render(<HubUnavailable webMode="simulated" backendMode={undefined} onTryAgain={() => {}} />);
    expect(screen.getByTestId("status-strip")).toBeTruthy();
    expect(screen.getByTestId("simulated-data-marker").textContent).toContain("SIMULATED DATA");
  });

  // T064/T107, convergence feedback 2: in these web modes the e2e run cannot sign in against the mocks (it fails
  // closed), so it cannot reach this page. The marker here must still show in each of them.
  for (const webMode of ["sandbox", null, "Live"]) {
    it(`shows the SIMULATED DATA marker when the web mode is ${JSON.stringify(webMode)}`, () => {
      render(<HubUnavailable webMode={webMode} backendMode={undefined} onTryAgain={() => {}} />);
      expect(screen.getByTestId("simulated-data-marker").textContent).toContain("SIMULATED DATA");
    });
  }

  it("shows no name, role, navigation, header or footer", () => {
    render(<HubUnavailable webMode="simulated" backendMode={undefined} onTryAgain={() => {}} />);
    for (const testId of ["shell-navigation", "user-menu-button", "user-menu-role", "shell-header", "shell-footer", "hub-content"]) {
      expect(screen.queryByTestId(testId)).toBeNull();
    }
    expect(screen.queryByRole("navigation")).toBeNull();
  });

  it("Try again asks for another attempt", () => {
    const onTryAgain = vi.fn();
    render(<HubUnavailable webMode="simulated" backendMode={undefined} onTryAgain={onTryAgain} />);
    fireEvent.click(screen.getByRole("button", { name: "Try again" }));
    expect(onTryAgain).toHaveBeenCalledTimes(1);
  });
});
