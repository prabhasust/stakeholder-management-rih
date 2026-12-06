// @vitest-environment jsdom
// F-050 T022 (FR-056; UI-24; TS-08; G3 condition 6a): the profile card. Initials avatar, name, position title, organisation, and
// round icon buttons that come from a registry (empty in this build, so none show). Choosing Email opens a draft for review
// and sends nothing: a network spy sees 0 requests. No <img>.
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { samplePerson, styleGuideSample } from "../../../../../tests/support/style-guide-sample";
import { ProfileCard } from "./ProfileCard";
import { clearQuickActions, registerQuickAction } from "./quick-actions";

afterEach(() => {
  cleanup();
  clearQuickActions();
  vi.unstubAllGlobals();
});

const person = samplePerson(1);
const organisationName = styleGuideSample.organisations[0].name;

describe("ProfileCard", () => {
  it("fr_056 shows the initials avatar, name, position title and organisation, and no picture", () => {
    const { container } = render(<ProfileCard name={person.name} positionTitle={person.positionTitle} organisationName={organisationName} />);
    expect(screen.getByTestId("avatar").textContent).toBe("TA");
    expect(screen.getByText(person.name)).toBeTruthy();
    expect(screen.getByText(person.positionTitle)).toBeTruthy();
    expect(screen.getByText(organisationName)).toBeTruthy();
    expect(container.querySelector("img")).toBeNull();
  });

  it("fr_056 shows no round action button while no carrier is registered", () => {
    render(<ProfileCard name={person.name} positionTitle={person.positionTitle} organisationName={organisationName} />);
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });

  it("fr_056 shows a registered action as a round icon button with its accessible name", () => {
    registerQuickAction({ id: "log", label: "Log an interaction", icon: "calendar", run: () => undefined });
    registerQuickAction({ id: "follow", label: "Follow", icon: "hub", run: () => undefined });
    render(<ProfileCard name={person.name} positionTitle={person.positionTitle} organisationName={organisationName} />);
    expect(screen.getByRole("button", { name: "Log an interaction" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Follow" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Email" })).toBeNull();
  });

  it("fr_056 a supplied Email action opens a draft for review and issues no send request", () => {
    const spy = vi.fn();
    vi.stubGlobal("fetch", spy);
    const openDraft = vi.fn();
    render(
      <ProfileCard
        name={person.name}
        positionTitle={person.positionTitle}
        organisationName={organisationName}
        actions={[{ id: "email", label: "Email", icon: "email", run: openDraft }]}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Email" }));
    expect(openDraft).toHaveBeenCalledOnce();
    expect(spy).not.toHaveBeenCalled();
  });
});
