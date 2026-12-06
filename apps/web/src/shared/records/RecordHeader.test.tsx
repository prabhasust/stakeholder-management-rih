// @vitest-environment jsdom
// F-050 T022 (FR-053, FR-054 context, FR-023; UI-20, UI-21; TS-08): the record page's title row and header band.
// Data is from the style-guide sample, so a test and the style guide show the same people.
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { samplePerson, styleGuideSample } from "../../../../../tests/support/style-guide-sample";
import { HeaderBand, TitleRow } from "./RecordHeader";
import type { TrustFacts } from "./records-client";

afterEach(cleanup);

const person = samplePerson(1);
const organisation = styleGuideSample.organisations[0];
const trust: TrustFacts = { whoCanSee: "People in the first team area can see this.", source: "hub", sourceLink: null, checked: "entered", unverified: false, aiSuggestedFields: [] };

function titleRow(overrides: Partial<Parameters<typeof TitleRow>[0]> = {}) {
  return render(<TitleRow listName="Stakeholders" listPath="/stakeholders" name={person.name} typeLabel="Person" {...overrides} />);
}

describe("TitleRow (UI-20)", () => {
  it("fr_053 shows 'Back to <list name>' as a link to the list, the name, and the record type in words", () => {
    titleRow();
    expect(screen.getByRole("link", { name: "Back to Stakeholders" }).getAttribute("href")).toBe("/stakeholders");
    expect(screen.getByRole("heading", { name: person.name })).toBeTruthy();
    expect(screen.getByTestId("record-type").textContent).toBe("Person");
  });

  it("fr_053 shows one primary action and runs it", () => {
    const run = vi.fn();
    titleRow({ primaryAction: { label: "Log an interaction", run } });
    // The primary button shows its label in capitals (the case token), so the name is matched without regard to case.
    fireEvent.click(screen.getByRole("button", { name: /^log an interaction$/i }));
    expect(run).toHaveBeenCalledOnce();
    expect(document.querySelectorAll(".button-primary")).toHaveLength(1);
  });

  it("fr_053 leaves the primary action out (not disabled) when the role allows none", () => {
    titleRow({ primaryAction: undefined });
    expect(document.querySelectorAll(".button-primary")).toHaveLength(0);
    expect(document.querySelectorAll("button:disabled")).toHaveLength(0);
  });

  it("fr_053 offers a 'More actions' menu that lists the actions and runs the one chosen", () => {
    const run = vi.fn();
    titleRow({ moreActions: [{ label: "Archive", run }] });
    const button = screen.getByRole("button", { name: "More actions" });
    expect(button.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(button);
    expect(button.getAttribute("aria-expanded")).toBe("true");
    fireEvent.click(screen.getByRole("menuitem", { name: "Archive" }));
    expect(run).toHaveBeenCalledOnce();
  });

  it("fr_053 shows no lock icon in the row", () => {
    const { container } = titleRow({ primaryAction: { label: "Edit", run: () => undefined }, moreActions: [{ label: "Archive", run: () => undefined }] });
    expect(container.querySelector('[data-icon="lock"]')).toBeNull();
  });
});

function band(overrides: Partial<Parameters<typeof HeaderBand>[0]> = {}) {
  return render(
    <HeaderBand
      name={person.name}
      positionTitle={person.positionTitle}
      organisation={{ name: organisation.name, path: "/stakeholders/organisations/org-1" }}
      status={{ tone: "good", word: "Active" }}
      owners={["Yumi Rowntree"]}
      sensitivity="general"
      trust={trust}
      facts={[]}
      {...overrides}
    />,
  );
}

describe("HeaderBand (UI-21)", () => {
  it("fr_023 shows an avatar, the name, the position title, the organisation link, the status word and the owners", () => {
    band();
    const region = screen.getByTestId("header-band");
    expect(within(region).getByTestId("avatar")).toBeTruthy();
    expect(within(region).getByText(person.positionTitle)).toBeTruthy();
    expect(within(region).getByRole("link", { name: organisation.name }).getAttribute("href")).toBe("/stakeholders/organisations/org-1");
    expect(within(region).getByText("Active")).toBeTruthy();
    expect(within(region).getByText(/Yumi Rowntree/)).toBeTruthy();
  });

  it("fr_023 shows the trust strip where the header's sensitivity badge used to be", () => {
    band();
    expect(screen.getByRole("region", { name: "About this record" })).toBeTruthy();
  });

  it("fr_023 shows an organisation with a type icon instead of an avatar", () => {
    band({ typeIcon: "directory", positionTitle: undefined, organisation: undefined });
    expect(screen.queryByTestId("avatar")).toBeNull();
    expect(document.querySelector('[data-icon="directory"]')).not.toBeNull();
  });

  it("fr_053 shows at most 4 highlight facts and none that repeats what the band shows", () => {
    const facts = ["Position", "Organisation", "Status", "Owner", "Type", "Next review", "Last contact", "Priority", "Region"].map((label) => ({ label, content: `${label} value` }));
    band({ facts });
    const shown = screen.getAllByTestId("record-fact").map((fact) => fact.querySelector("dt")?.textContent);
    expect(shown).toEqual(["Type:", "Next review:", "Last contact:", "Priority:"]);
  });

  it("fr_053 shows a fact the user may not see as 'Hidden' with a lock icon", () => {
    band({ facts: [{ label: "Next review", masked: true }] });
    const fact = screen.getByTestId("record-fact");
    expect(within(fact).getByText("Hidden")).toBeTruthy();
    expect(fact.querySelector('[data-icon="lock"]')).not.toBeNull();
  });
});
