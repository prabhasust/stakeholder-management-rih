// @vitest-environment jsdom
// F-051 T024 (TS-12; FR-056; design-system.md 12.4, 12.5): the shared form parts that every form is made of. A label
// sits above its field, an error sits under it with an icon and is read before the hint, and the actions end the form
// with the secondary one first.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ActionBar } from "./ActionBar";
import { Callout } from "./Callout";
import { DateField, SelectField, TextArea, TextInput } from "./form-fields";
import { FormSection } from "./FormSection";
import { RemovableChip } from "./RemovableChip";

afterEach(cleanup);

describe("a form field", () => {
  it.each([
    ["TextInput", <TextInput label="Name" required value="" onChange={() => {}} error="Enter name. It is required." hint="As shown on the door" />, "textbox"],
    ["SelectField", <SelectField label="Name" required value="" onChange={() => {}} error="Enter name. It is required." hint="As shown on the door" choices={[]} placeholder="Choose" />, "combobox"],
    ["TextArea", <TextArea label="Name" required value="" onChange={() => {}} error="Enter name. It is required." hint="As shown on the door" />, "textbox"],
  ] as const)("%s names its control, marks it invalid and describes it with the error then the hint", (_name, element, role) => {
    render(element);
    // jsdom joins the label's two parts without the space a browser keeps.
    const control = screen.getByRole(role, { name: /^Name ?\(Required\)$/ });
    expect(control.getAttribute("aria-invalid")).toBe("true");
    const described = control.getAttribute("aria-describedby")!.split(" ").map((id) => document.getElementById(id)!.textContent);
    expect(described).toEqual(["Enter name. It is required.", "As shown on the door"]);
    expect(screen.getByTestId("field-error").querySelector("[data-icon]")).not.toBeNull();
  });

  it("DateField is a date input that gives back the typed day", () => {
    const onChange = vi.fn();
    render(<DateField label="Due" value="" onChange={onChange} />);
    const control = screen.getByLabelText("Due") as HTMLInputElement;
    expect(control.type).toBe("date");
    fireEvent.change(control, { target: { value: "2026-12-07" } });
    expect(onChange).toHaveBeenCalledWith("2026-12-07");
  });
});

describe("the other form parts", () => {
  it("FormSection is a region named by its title", () => {
    render(<FormSection title="Contact"><p>Inside</p></FormSection>);
    expect(screen.getByRole("group", { name: "Contact" }).textContent).toContain("Inside");
  });

  it("RemovableChip removes by a button that names what it removes", () => {
    const onRemove = vi.fn();
    render(<RemovableChip label="Planning" onRemove={onRemove} />);
    fireEvent.click(screen.getByRole("button", { name: "Remove Planning" }));
    expect(onRemove).toHaveBeenCalledTimes(1);
  });

  it("Callout shows its words with an icon, so the tone is not colour alone", () => {
    render(<Callout tone="amber">Check this before you save.</Callout>);
    const callout = screen.getByRole("note");
    expect(callout.textContent).toContain("Check this before you save.");
    expect(callout.querySelector("[data-icon]")).not.toBeNull();
  });

  it("ActionBar puts the secondary action before the primary one", () => {
    render(<ActionBar secondary={<button type="button">Cancel</button>} primary={<button type="submit">Save</button>} />);
    expect(screen.getAllByRole("button").map((button) => button.textContent)).toEqual(["Cancel", "Save"]);
  });
});
