// @vitest-environment jsdom
// F-050 T019 (FR-007, FR-008, SC-006; TS-09): the density choice. Compact is chosen in the user menu, held in
// sessionStorage as the one key `srih.density` with the one value `compact`, set on the document at once, and gone at
// sign-out. Comfortable is the default and is held as nothing at all.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { UserMenu } from "../../../apps/web/src/features/shell/components/UserMenu";
import { clearSessionMarks, DENSITY_KEY, readDensity } from "../../../apps/web/src/shared/shell/browser-marks";
import type { ShellUserView } from "../../../apps/web/src/shared/shell/shell-user-view";

const view: ShellUserView = { displayName: "Synthetic Person", roles: ["engager"] };

beforeEach(() => { window.sessionStorage.clear(); document.documentElement.removeAttribute("data-density"); });
afterEach(cleanup);

function openMenu() {
  render(<UserMenu view={view} onSignOut={vi.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: "User menu, Synthetic Person" }));
}

describe("the density choice in the user menu", () => {
  it("fr_007 offers Comfortable and Compact as radio menu items, Comfortable checked by default", () => {
    openMenu();
    expect(screen.getByRole("menuitemradio", { name: "Comfortable" }).getAttribute("aria-checked")).toBe("true");
    expect(screen.getByRole("menuitemradio", { name: "Compact" }).getAttribute("aria-checked")).toBe("false");
  });

  it("fr_007 choosing Compact sets data-density on the document at once and holds only srih.density = compact", () => {
    openMenu();
    fireEvent.click(screen.getByRole("menuitemradio", { name: "Compact" }));
    expect(document.documentElement.getAttribute("data-density")).toBe("compact");
    expect(Object.keys(window.sessionStorage)).toEqual([DENSITY_KEY]);
    expect(window.sessionStorage.getItem(DENSITY_KEY)).toBe("compact");
    expect(DENSITY_KEY).toBe("srih.density");
  });

  it("fr_007 choosing Comfortable again leaves nothing in storage", () => {
    openMenu();
    fireEvent.click(screen.getByRole("menuitemradio", { name: "Compact" }));
    // A choice closes the menu (the page changes behind it), so it is opened again for the second choice.
    expect(screen.queryByRole("menu")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "User menu, Synthetic Person" }));
    fireEvent.click(screen.getByRole("menuitemradio", { name: "Comfortable" }));
    expect(window.sessionStorage.length).toBe(0);
    expect(document.documentElement.getAttribute("data-density")).toBe("comfortable");
  });

  it("fr_007 a stored compact choice is applied when the menu is shown on a new page", () => {
    window.sessionStorage.setItem(DENSITY_KEY, "compact");
    openMenu();
    expect(document.documentElement.getAttribute("data-density")).toBe("compact");
    expect(screen.getByRole("menuitemradio", { name: "Compact" }).getAttribute("aria-checked")).toBe("true");
  });

  it("fr_007 every menu item can be reached with the arrow keys", () => {
    openMenu();
    const radio = screen.getByRole("menuitemradio", { name: "Comfortable" });
    radio.focus();
    fireEvent.keyDown(radio, { key: "ArrowDown" });
    expect(document.activeElement).toBe(screen.getByRole("menuitemradio", { name: "Compact" }));
    fireEvent.keyDown(document.activeElement as Element, { key: "ArrowDown" });
    expect(document.activeElement).toBe(screen.getByRole("menuitem", { name: "Sign out" }));
  });
});

describe("readDensity and sign-out", () => {
  it("sc_006 any stored value other than compact means comfortable", () => {
    window.sessionStorage.setItem(DENSITY_KEY, "tight");
    expect(readDensity()).toBe("comfortable");
    window.sessionStorage.setItem(DENSITY_KEY, "compact");
    expect(readDensity()).toBe("compact");
  });

  it("sc_006 clearing the session marks removes the choice and the document attribute", () => {
    window.sessionStorage.setItem(DENSITY_KEY, "compact");
    document.documentElement.setAttribute("data-density", "compact");
    clearSessionMarks();
    expect(window.sessionStorage.getItem(DENSITY_KEY)).toBeNull();
    expect(document.documentElement.getAttribute("data-density")).toBeNull();
  });
});
