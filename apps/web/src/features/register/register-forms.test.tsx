// @vitest-environment jsdom
// F-051 T024 (TS-12; FR-056, FR-043; design-system.md 12.4): each create form is a page of a themed card built from
// the shared form parts, with the secondary action first. Its words, checks and writes are F-014's and are tested there.
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { OrganisationForm } from "./OrganisationForm";
import { PersonForm } from "./PersonForm";
import type { RegisterClient } from "./register-client";
import { RegisterSessionProvider } from "./register-session";

// jsdom has no matchMedia; these forms are drawn as on a wide screen.
beforeEach(() => {
  vi.stubGlobal("matchMedia", () => ({ matches: false, addEventListener: () => {}, removeEventListener: () => {} }));
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const never = () => new Promise<never>(() => {});
const client = { listStakeholders: never, listReferenceValues: never } as unknown as RegisterClient;

describe.each<[string, ReactElement, string]>([
  ["new person", <PersonForm />, "Enter family name. It is required."],
  ["new organisation", <OrganisationForm />, "Enter name. It is required."],
])("the %s form", (_name, element, firstError) => {
  const show = () => render(
    <RegisterSessionProvider client={client} user={{ id: "u", displayName: "Yumi Example" }}>{element}</RegisterSessionProvider>,
  );

  it("sits in a themed card on a page, with Cancel then Save", () => {
    const { container } = show();
    const card = container.querySelector(".theme-page .theme-card") as HTMLElement;
    const form = within(card).getByTestId("record-form");
    expect(within(form).getAllByRole("button").map((button) => button.textContent)).toEqual(["Cancel", "Save"]);
  });

  it("shows each missing field's words under it with an icon", () => {
    show();
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    const error = screen.getByText(firstError).closest("[data-testid='field-error']")!;
    expect(error.querySelector("[data-icon]")).not.toBeNull();
  });
});
