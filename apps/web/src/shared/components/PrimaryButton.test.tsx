// @vitest-environment jsdom
// F-050 T017 part A (FR-009, FR-013; UI-C2): the primary and secondary buttons. A view has one primary button; its letter
// case comes from the token `button.primary.case`; the secondary button is outlined in sentence case.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { PrimaryButton } from "./PrimaryButton";
import { SecondaryButton } from "./SecondaryButton";
import { primaryButtonsIn } from "./single-primary";

afterEach(() => {
  cleanup();
  document.documentElement.style.removeProperty("--component-button-primary-case");
});

describe("PrimaryButton", () => {
  it("fr_013 shows its label in capitals when the token says uppercase (the default), and runs its action", () => {
    const save = vi.fn();
    render(<PrimaryButton label="Save changes" onClick={save} />);
    fireEvent.click(screen.getByRole("button", { name: "SAVE CHANGES" }));
    expect(save).toHaveBeenCalledOnce();
  });

  it("fr_009 shows its label as given when the token says none (a brand that wants sentence case)", () => {
    document.documentElement.style.setProperty("--component-button-primary-case", "none");
    render(<PrimaryButton label="Save changes" onClick={() => undefined} />);
    expect(screen.getByRole("button", { name: "Save changes" })).toBeTruthy();
  });

  it("fr_013 is marked as the primary button so one view can be checked for a single one", () => {
    render(<PrimaryButton label="Save" onClick={() => undefined} />);
    expect(screen.getByRole("button").getAttribute("data-button")).toBe("primary");
  });
});

describe("SinglePrimary (the helper every view test uses)", () => {
  it("fr_013 counts one primary button in a view that has one, and two in a view that breaks the rule", () => {
    const { container } = render(<div><PrimaryButton label="One" onClick={() => undefined} /><SecondaryButton label="Other" onClick={() => undefined} /></div>);
    expect(primaryButtonsIn(container)).toHaveLength(1);
    cleanup();
    const broken = render(<div><PrimaryButton label="One" onClick={() => undefined} /><PrimaryButton label="Two" onClick={() => undefined} /></div>);
    expect(primaryButtonsIn(broken.container)).toHaveLength(2);
  });
});

describe("SecondaryButton", () => {
  it("fr_013 is outlined, in sentence case, and not the primary button", () => {
    render(<SecondaryButton label="Clear filters" onClick={() => undefined} />);
    const button = screen.getByRole("button", { name: "Clear filters" });
    expect(button.getAttribute("data-button")).toBe("secondary");
    expect(button.className).toContain("button-secondary");
  });
});
