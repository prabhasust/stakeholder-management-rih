// @vitest-environment jsdom
// F-051 T008 (TS-05; FR-016, FR-034 to FR-036, FR-038): the themed frame. Sidebar brand and collapsible groups, the
// top bar's breadcrumb and search, header controls only when a feature registered them, and the user block.
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { allowedItemKeys } from "../../../../packages/navigation-catalogue";
import { Header } from "../../../../apps/web/src/features/shell/components/Header";
import { Navigation } from "../../../../apps/web/src/features/shell/components/Navigation";
import { SidebarBrand } from "../../../../apps/web/src/features/shell/components/SidebarBrand";
import { UserMenu } from "../../../../apps/web/src/features/shell/components/UserMenu";
import { clearSessionMarks, NAVIGATION_GROUPS_KEY } from "../../../../apps/web/src/shared/shell/browser-marks";
import { registerHeaderControl } from "../../../../apps/web/src/shared/shell/header-controls";
import { OPEN_PALETTE_EVENT } from "../../../../apps/web/src/shared/shell/open-palette";
import { webSettingsFixture } from "../../../helpers/web-settings-fixture";

afterEach(() => {
  cleanup();
  window.sessionStorage.clear();
});

const settings = webSettingsFixture("simulated");
const view = { displayName: "Synthetic Person", roles: ["engager" as const] };
const keys = allowedItemKeys(["engager"], settings.shell.navigation);

describe("sidebar", () => {
  it("shows the profile's mark and app name with the tagline", () => {
    render(<SidebarBrand shell={settings.shell} />);
    expect(screen.getByTestId("shell-logo").getAttribute("aria-label")).toBe(settings.shell.logo.altText.value);
    expect(screen.getByTestId("shell-app-name").textContent).toBe(settings.shell.appName.value);
    expect(screen.getByText("Relationship intelligence")).toBeTruthy();
  });

  it("draws an icon for every item", () => {
    render(<Navigation allowedKeys={keys} currentPath="/" />);
    for (const key of keys) expect(screen.getByTestId(`nav-item-${key}`).querySelector(".nav-icon svg"), key).not.toBeNull();
  });

  it("collapses and expands a group, says so with aria-expanded, and keeps the choice as catalogue keys only", () => {
    window.sessionStorage.setItem(NAVIGATION_GROUPS_KEY, JSON.stringify(["not-a-group"]));
    render(<Navigation allowedKeys={keys} currentPath="/" />);
    const toggle = screen.getByRole("button", { name: "Relationships" });
    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    fireEvent.click(toggle);
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(screen.getByTestId("nav-group-relationships").getAttribute("data-collapsed")).toBe("true");
    expect(JSON.parse(window.sessionStorage.getItem(NAVIGATION_GROUPS_KEY)!)).toEqual(["relationships"]);
    clearSessionMarks();
    expect(window.sessionStorage.getItem(NAVIGATION_GROUPS_KEY)).toBeNull();
  });
});

describe("top bar", () => {
  const header = () => render(<Header shell={settings.shell} view={view} onSignOut={() => {}} pageTitle="Stakeholders" />);

  it("says where you are and opens the existing palette from the search box", () => {
    const opened = vi.fn();
    window.addEventListener(OPEN_PALETTE_EVENT, opened);
    header();
    expect(screen.getByTestId("header-breadcrumb").textContent).toBe("Workspace / Stakeholders");
    const search = screen.getByTestId("header-search");
    expect(search.textContent).toContain("Search people, records and topics");
    expect(search.textContent).toContain("Ctrl K");
    fireEvent.click(search);
    expect(opened).toHaveBeenCalledOnce();
    window.removeEventListener(OPEN_PALETTE_EVENT, opened);
  });

  it("shows Ask and the capture inbox count only while a feature has registered them", () => {
    header();
    expect(screen.queryByRole("button", { name: "Ask" })).toBeNull();
    let remove!: () => void;
    act(() => {
      const removeAsk = registerHeaderControl({ place: "ask", render: () => <button type="button">Ask</button> });
      const removeCount = registerHeaderControl({ place: "capture-inbox", render: () => <a href="/capture-inbox">2 to confirm</a> });
      remove = () => { removeAsk(); removeCount(); };
    });
    expect(screen.getByRole("button", { name: "Ask" })).toBeTruthy();
    expect(screen.getByRole("link", { name: "2 to confirm" })).toBeTruthy();
    expect(screen.getByTestId("header-place-ask").hasAttribute("aria-hidden")).toBe(false);
    act(() => remove());
    expect(screen.queryByRole("button", { name: "Ask" })).toBeNull();
    expect(screen.getByTestId("header-place-ask").getAttribute("aria-hidden")).toBe("true");
  });
});

describe("user menu", () => {
  it("is an initials avatar that opens the name, roles, Spacing and Sign out", () => {
    render(<UserMenu view={view} onSignOut={() => {}} />);
    const button = screen.getByTestId("user-menu-button");
    // The initials are generated content, so the button's words are all in its accessible name.
    expect(button.querySelector("[data-testid='avatar']")!.getAttribute("data-initials")).toBe("SP");
    expect(button.querySelector("img")).toBeNull();
    fireEvent.click(button);
    expect(screen.getByRole("menu").textContent).toBe("Synthetic PersonSRIH EngagerComfortableCompactSign out");
  });

  it("in the sidebar shows the avatar, name and first role", () => {
    render(<UserMenu view={view} onSignOut={() => {}} variant="sidebar" />);
    const button = screen.getByTestId("sidebar-user-button");
    expect(button.textContent).toBe("Synthetic Person SRIH Engager");
    expect(button.getAttribute("aria-label")).toBe("Your account, Synthetic Person, SRIH Engager");
  });
});
