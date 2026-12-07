// @vitest-environment jsdom
// F-050 T025 part A (FR-023, FR-028, FR-053; UI-21, UI-41, UI-42): the profile band of a person page and an organisation page.
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { samplePerson, styleGuideSample } from "../../../../../../tests/support/style-guide-sample";
import type { TrustFacts } from "../../records/records-client";
import { ProfileBand } from "./ProfileBand";

afterEach(cleanup);

const trust: TrustFacts = { whoCanSee: "People in the first team area can see this.", source: "hub", sourceLink: null, checked: "entered", unverified: false, aiSuggestedFields: [] };
const person = samplePerson(1);
const organisation = styleGuideSample.organisations[0];
const status = { tone: "good", word: "Active" } as const;
const facts = ["Given name", "Family name", "Work email", "Work phone", "Branch", "Person type"].map((label) => ({ label, content: `${label} value` }));

describe("ProfileBand", () => {
  it("fr_023 a person's band has an avatar, the name, the position title and the trust strip", () => {
    render(<ProfileBand kind="person" name={person.name} positionTitle={person.positionTitle} status={status} sensitivity="general" trust={trust} facts={[]} />);
    expect(screen.getByTestId("avatar")).toBeTruthy();
    expect(screen.getByText(person.name)).toBeTruthy();
    expect(screen.getByText(person.positionTitle)).toBeTruthy();
    expect(screen.getByRole("region", { name: "About this record" })).toBeTruthy();
  });

  it("fr_053 shows at most 4 header facts", () => {
    render(<ProfileBand kind="person" name={person.name} status={status} sensitivity="general" trust={trust} facts={facts} />);
    expect(screen.getAllByTestId("record-fact")).toHaveLength(4);
  });

  it("fr_028 an organisation's band has a type icon in place of an avatar", () => {
    const { container } = render(<ProfileBand kind="organisation" name={organisation.name} status={status} sensitivity="general" trust={trust} facts={[]} />);
    expect(screen.queryByTestId("avatar")).toBeNull();
    expect(container.querySelector('[data-icon="directory"]')).not.toBeNull();
    expect(screen.getByText(organisation.name)).toBeTruthy();
  });
});
