// @vitest-environment jsdom
// T070 (F-010 FR-020, NFR-UX-05): what a person notices when the page changes. The browser tab names the page and the
// app, and focus moves to the new page's heading, so a screen reader announces it. Back does the same.
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { allowedItemKeys, type HubRoleId } from "../../../../packages/navigation-catalogue";
import { Shell } from "../../../../apps/web/src/features/shell/components/Shell";
import type { ShellSession } from "../../../../apps/web/src/features/shell/hooks/useShellSession";
import { navigate } from "../../../../apps/web/src/shared/shell/routing";
import { webSettingsFixture } from "../../../helpers/web-settings-fixture";

const settings = webSettingsFixture("simulated");
const appName = settings.shell.appName.value;

function sessionFor(roles: HubRoleId[]): ShellSession {
  return {
    view: { displayName: "Synthetic Person", roles },
    allowedItemKeys: allowedItemKeys(roles, settings.shell.navigation),
    environmentMode: "simulated",
  };
}

function renderShell(roles: HubRoleId[] = ["engager"]) {
  render(<Shell settings={settings} session={sessionFor(roles)} onSignOut={() => {}} />);
}

beforeEach(() => {
  window.history.replaceState({}, "", "/");
  window.localStorage.setItem("srih.privacyNoticeSeen", "yes"); // the notice was read before; not under test here
});
afterEach(() => {
  cleanup();
  window.localStorage.clear();
});

describe("a page change names the page in the tab title and moves focus to its heading", () => {
  it("names Home and the app on arrival", () => {
    renderShell();
    expect(document.title).toBe(`Home – ${appName}`);
  });

  it("after a move to another item the title is '{page} – {app}' and focus is on the new h1", () => {
    renderShell();
    act(() => navigate("/stakeholders"));
    expect(document.title).toBe(`Stakeholders – ${appName}`);
    expect(document.activeElement).toBe(screen.getByTestId("page-title"));
    expect(screen.getByTestId("page-title").textContent).toBe("Stakeholders");
  });

  it("Back (popstate) does the same for the page it returns to", () => {
    renderShell();
    act(() => navigate("/stakeholders"));
    act(() => {
      window.history.replaceState({}, "", "/");
      window.dispatchEvent(new PopStateEvent("popstate"));
    });
    expect(document.title).toBe(`Home – ${appName}`);
    expect(document.activeElement).toBe(screen.getByTestId("page-title"));
  });

  it.each([
    ["/admin", "Admin", "refused"],
    ["/no-such-page", "Page not found", "not found"],
    ["/organisations", "Organisations", "not ready yet"],
  ])("the title for %s names that page (%s, the %s page)", (path, title) => {
    renderShell(["engager"]);
    act(() => navigate(path));
    expect(document.title).toBe(`${title} – ${appName}`);
    expect(screen.getByTestId("page-title").textContent).toBe(title);
    expect(document.activeElement).toBe(screen.getByTestId("page-title"));
  });

  it("has exactly one h1 on every page", () => {
    renderShell();
    for (const path of ["/", "/stakeholders", "/admin", "/no-such-page"]) {
      act(() => navigate(path));
      expect(document.querySelectorAll("h1")).toHaveLength(1);
    }
  });
});
