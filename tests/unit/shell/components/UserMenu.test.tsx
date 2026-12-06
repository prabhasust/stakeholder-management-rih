// @vitest-environment jsdom
// T043 (F-010 FR-004, FR-020, NFR-SEC-D08, threats T-03, T-04): what the user menu shows and how it behaves.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, it, vi } from "vitest";
import { UserMenu } from "../../../../apps/web/src/features/shell/components/UserMenu";
import type { ShellUserView } from "../../../../apps/web/src/shared/shell/shell-user-view";
import { longestNameUser } from "../../../helpers/shell-users";

afterEach(cleanup);

const view: ShellUserView = { displayName: "Synthetic Person", roles: ["engager", "se_lead"] };

function open(onSignOut = vi.fn(), shown: ShellUserView = view) {
  const result = render(<UserMenu view={shown} onSignOut={onSignOut} />);
  const button = screen.getByRole("button", { name: `User menu, ${shown.displayName}` });
  fireEvent.click(button);
  return { ...result, button, onSignOut };
}

describe("UserMenu", () => {
  it("names its button 'User menu, {displayName}' and starts closed", () => {
    render(<UserMenu view={view} onSignOut={() => {}} />);
    const button = screen.getByRole("button", { name: "User menu, Synthetic Person" });
    expect(button.getAttribute("aria-haspopup")).toBe("menu");
    expect(button.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByRole("menu")).toBeNull();
  });

  it("shows the display name, each role as its FS §2.2 label and Sign out when open", () => {
    const { button } = open();
    expect(button.getAttribute("aria-expanded")).toBe("true");
    const menu = screen.getByRole("menu");
    expect(menu.textContent).toContain("Synthetic Person");
    const roles = screen.getAllByTestId("user-menu-role").map((node) => node.textContent);
    expect(roles).toEqual(["SRIH Engager", "SRIH S&E Lead"]);
    expect(screen.getByRole("menuitem", { name: "Sign out" })).toBeTruthy();
  });

  it("holds no UPN, object id, tenant id or group id anywhere in the rendered page", () => {
    // The menu is given the view only; a full SignedInUser passed by mistake must not leak a field either.
    const leaky = {
      ...view,
      userPrincipalName: "synthetic.person@example.invalid",
      objectId: "object-id-1",
      tenantId: "tenant-id-1",
      groupIds: ["group-id-1"],
      hubGroupIds: ["hub-group-id-1"],
    } as ShellUserView;
    open(vi.fn(), leaky);
    const html = document.body.innerHTML;
    for (const secret of ["synthetic.person@example.invalid", "object-id-1", "tenant-id-1", "group-id-1", "hub-group-id-1"]) {
      expect(html).not.toContain(secret);
    }
  });

  it("shows a markup display name as text and creates no element from it", () => {
    open(vi.fn(), { displayName: "<img src=x onerror=alert(1)>", roles: ["engager"] });
    expect(document.querySelector("img")).toBeNull();
    expect(screen.getByRole("menu").textContent).toContain("<img src=x onerror=alert(1)>");
  });

  it("moves focus to the first item on open, and Escape closes it and returns focus to the button", () => {
    const { button } = open();
    expect(document.activeElement).toBe(screen.getByRole("menuitem", { name: "Sign out" }));
    fireEvent.keyDown(screen.getByRole("menu"), { key: "Escape" });
    expect(screen.queryByRole("menu")).toBeNull();
    expect(document.activeElement).toBe(button);
  });

  it("keeps focus on a menu item when Arrow Down and Arrow Up are pressed", () => {
    open();
    const item = screen.getByRole("menuitem", { name: "Sign out" });
    fireEvent.keyDown(item, { key: "ArrowDown" });
    // F-050 T019: the menu now also holds the two density choices (role menuitemradio), so a neighbour is either role.
    expect(document.activeElement?.getAttribute("role")).toMatch(/^menuitem/);
    fireEvent.keyDown(document.activeElement as Element, { key: "ArrowUp" });
    expect(document.activeElement?.getAttribute("role")).toMatch(/^menuitem/);
  });

  it("calls the sign-out once when Sign out is chosen", () => {
    const { onSignOut } = open();
    fireEvent.click(screen.getByRole("menuitem", { name: "Sign out" }));
    expect(onSignOut).toHaveBeenCalledTimes(1);
  });

  // T110 (US5 scenario 5, FR-004): a long name is shortened with an ellipsis, but when the button has keyboard focus the
  // whole name shows, and the accessible name always holds it in full.
  describe("the seeded account with the longest display name", () => {
    const longest: ShellUserView = { displayName: longestNameUser().displayName, roles: ["engager"] };
    const stylesheet = readFileSync("apps/web/src/shared/shell/shell.css", "utf8");

    function renderWithShellStyles() {
      const style = document.createElement("style");
      style.textContent = stylesheet;
      document.head.appendChild(style);
      render(<UserMenu view={longest} onSignOut={() => {}} />);
      const button = screen.getByRole("button", { name: `User menu, ${longest.displayName}` });
      const name = button.querySelector(".user-menu-name") as HTMLElement;
      return { button, name, removeStyles: () => style.remove() };
    }

    it("is shortened when the button does not have focus", () => {
      const { name, removeStyles } = renderWithShellStyles();
      expect(getComputedStyle(name).textOverflow).toBe("ellipsis");
      removeStyles();
    });

    it("is shown in full, not cut off, when the button has keyboard focus, and stays in the accessible name", () => {
      const { button, name, removeStyles } = renderWithShellStyles();
      button.focus();
      expect(document.activeElement).toBe(button);
      const shown = getComputedStyle(name);
      expect(shown.textOverflow).not.toBe("ellipsis");
      expect(shown.overflow).toBe("visible");
      expect(shown.whiteSpace).toBe("normal");
      expect(shown.maxWidth).toBe("none");
      expect(name.textContent).toBe(longest.displayName);
      expect(button.getAttribute("aria-label")).toBe(`User menu, ${longest.displayName}`);
      removeStyles();
    });
  });
});
