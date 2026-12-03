// @vitest-environment jsdom
// T074 (F-010 FR-023, FR-020): More opens a panel that lists exactly the items the user's roles allow. Escape closes it
// and focus goes back to More.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useRef, useState } from "react";
import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { MorePanel } from "../../../../apps/web/src/features/shell/components/MorePanel";
import { allowedItemKeys } from "../../../../packages/navigation-catalogue";
import { installDialogStandIn, pressEscapeOn } from "../../../helpers/dialog-stand-in";
import { webSettingsFixture } from "../../../helpers/web-settings-fixture";

const rows = webSettingsFixture("simulated").shell.navigation;

// A small stand-in for the bottom bar: a More button that opens the panel, as the shell wires it.
function Harness({ allowed }: { allowed: ReturnType<typeof allowedItemKeys> }) {
  const [open, setOpen] = useState(false);
  const more = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button ref={more} type="button" data-testid="bottom-bar-more" onClick={() => setOpen(true)}>More</button>
      <MorePanel open={open} allowedKeys={allowed} currentPath="/" onClose={() => setOpen(false)} returnFocusTo={more} />
    </>
  );
}

beforeAll(installDialogStandIn);
beforeEach(() => window.history.replaceState({}, "", "/"));
afterEach(cleanup);

describe("MorePanel", () => {
  it("is a dialog named 'Menu' that is closed until More is chosen", () => {
    render(<Harness allowed={allowedItemKeys(["engager"], rows)} />);
    const panel = screen.getByTestId("more-panel");
    expect(panel.tagName).toBe("DIALOG");
    expect(panel.getAttribute("aria-label")).toBe("Menu");
    expect(panel.hasAttribute("open")).toBe(false);
    fireEvent.click(screen.getByTestId("bottom-bar-more"));
    expect(panel.hasAttribute("open")).toBe(true);
  });

  it.each([
    [["engager"] as const],
    [["hub_administrator"] as const],
    [["support_admin"] as const],
    [["data_steward", "hub_administrator"] as const],
  ])("lists exactly the allowed items for %j", (roles) => {
    const allowed = allowedItemKeys([...roles], rows);
    render(<Harness allowed={allowed} />);
    fireEvent.click(screen.getByTestId("bottom-bar-more"));
    const listed = [...screen.getByTestId("more-panel").querySelectorAll("[data-testid^='nav-item-']")].map((link) =>
      link.getAttribute("data-testid")!.replace("nav-item-", ""),
    );
    expect(listed).toEqual(allowed);
  });

  it("Escape closes it and focus returns to More", () => {
    render(<Harness allowed={allowedItemKeys(["engager"], rows)} />);
    const more = screen.getByTestId("bottom-bar-more");
    more.focus();
    fireEvent.click(more);
    const panel = screen.getByTestId("more-panel");
    pressEscapeOn(panel);
    expect(panel.hasAttribute("open")).toBe(false);
    expect(document.activeElement).toBe(more);
  });

  it("choosing an item moves to it and closes the panel", () => {
    render(<Harness allowed={allowedItemKeys(["engager"], rows)} />);
    fireEvent.click(screen.getByTestId("bottom-bar-more"));
    const panel = screen.getByTestId("more-panel");
    fireEvent.click(panel.querySelector("[data-testid='nav-item-stakeholders']")!);
    expect(window.location.pathname).toBe("/stakeholders");
    expect(panel.hasAttribute("open")).toBe(false);
  });
});
