// @vitest-environment jsdom
// T087 (F-010 FR-029, FS-ACC-01, NFR-UX-05): Ctrl+K opens a quick jump to the pages the user's roles allow, the same set
// as the navigation. Typing filters by page name, the arrow keys move, Enter opens. Escape closes it and focus goes back.
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useRef } from "react";
import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { CommandPalette } from "../../../../apps/web/src/features/shell/components/CommandPalette";
import { allowedItemKeys, HUB_ROLE_IDS, NAVIGATION_CATALOGUE, type HubRoleId } from "../../../../packages/navigation-catalogue";
import { installDialogStandIn, pressEscapeOn } from "../../../helpers/dialog-stand-in";
import { webSettingsFixture } from "../../../helpers/web-settings-fixture";

const rows = webSettingsFixture("simulated").shell.navigation;

function Harness({ roles }: { roles: HubRoleId[] }) {
  const elsewhere = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button ref={elsewhere} type="button" data-testid="elsewhere">Somewhere on the page</button>
      <CommandPalette allowedKeys={allowedItemKeys(roles, rows)} />
    </>
  );
}

const pressCtrlK = () => fireEvent.keyDown(window, { key: "k", ctrlKey: true });
const optionNames = () => screen.queryAllByTestId("command-palette-option").map((option) => option.textContent);
const titlesOf = (roles: HubRoleId[]) => {
  const allowed = allowedItemKeys(roles, rows);
  return NAVIGATION_CATALOGUE.filter((item) => allowed.includes(item.itemKey)).map((item) => item.title);
};

beforeAll(installDialogStandIn);
beforeEach(() => window.history.replaceState({}, "", "/"));
afterEach(cleanup);

describe("CommandPalette", () => {
  it("Ctrl+K opens it and stops the browser's own Ctrl+K", () => {
    render(<Harness roles={["engager"]} />);
    expect(screen.getByTestId("command-palette").hasAttribute("open")).toBe(false);
    const event = new KeyboardEvent("keydown", { key: "k", ctrlKey: true, cancelable: true, bubbles: true });
    act(() => { window.dispatchEvent(event); });
    expect(event.defaultPrevented).toBe(true);
    expect(screen.getByTestId("command-palette").hasAttribute("open")).toBe(true);
  });

  it("K without Ctrl does nothing", () => {
    render(<Harness roles={["engager"]} />);
    fireEvent.keyDown(window, { key: "k" });
    expect(screen.getByTestId("command-palette").hasAttribute("open")).toBe(false);
  });

  it.each(HUB_ROLE_IDS.map((role) => [role]))("lists exactly the pages the navigation shows for %s", (role) => {
    render(<Harness roles={[role]} />);
    pressCtrlK();
    expect(optionNames()).toEqual(titlesOf([role]));
  });

  it("has a combobox and a listbox named 'Go to a page'", () => {
    render(<Harness roles={["engager"]} />);
    pressCtrlK();
    const box = screen.getByRole("combobox", { name: "Go to a page" });
    expect(box.getAttribute("aria-controls")).toBe(screen.getByRole("listbox").id);
    expect(screen.getByRole("listbox").getAttribute("aria-label")).toBe("Go to a page");
  });

  it("filters by page name only, ignoring case", () => {
    render(<Harness roles={["engager"]} />);
    pressCtrlK();
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "ri" } });
    expect(optionNames()).toEqual(["Priority map", "Risks", "Briefings"]);
    // A path or an item key is not a page name.
    fireEvent.change(screen.getByRole("combobox"), { target: { value: "/stake" } });
    expect(optionNames()).toEqual([]);
  });

  it("arrow keys move the active option and Enter opens it", () => {
    render(<Harness roles={["engager"]} />);
    pressCtrlK();
    const box = screen.getByRole("combobox");
    expect(box.getAttribute("aria-activedescendant")).toBe(screen.getAllByRole("option")[0].id);
    fireEvent.keyDown(box, { key: "ArrowDown" });
    fireEvent.keyDown(box, { key: "ArrowDown" });
    fireEvent.keyDown(box, { key: "ArrowUp" });
    const active = screen.getAllByRole("option")[1];
    expect(box.getAttribute("aria-activedescendant")).toBe(active.id);
    expect(active.getAttribute("aria-selected")).toBe("true");
    fireEvent.keyDown(box, { key: "Enter" });
    expect(window.location.pathname).toBe("/capture-inbox");
    expect(screen.getByTestId("command-palette").hasAttribute("open")).toBe(false);
  });

  it("choosing an option with the mouse opens that page", () => {
    render(<Harness roles={["engager"]} />);
    pressCtrlK();
    fireEvent.click(screen.getAllByRole("option").find((option) => option.textContent === "Stakeholders")!);
    expect(window.location.pathname).toBe("/stakeholders");
  });

  it("Escape closes it and focus returns to the element that had it", () => {
    render(<Harness roles={["engager"]} />);
    const elsewhere = screen.getByTestId("elsewhere");
    elsewhere.focus();
    pressCtrlK();
    pressEscapeOn(screen.getByTestId("command-palette"));
    expect(screen.getByTestId("command-palette").hasAttribute("open")).toBe(false);
    expect(document.activeElement).toBe(elsewhere);
  });
});
