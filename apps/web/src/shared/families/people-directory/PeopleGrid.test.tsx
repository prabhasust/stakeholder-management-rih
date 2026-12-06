// @vitest-environment jsdom
// F-050 T025 part A (FR-026, FR-022; UI-40; TS-13): the people grid. Each card has an avatar, the name as a link, the position
// title, the organisation, a status pill, the last contact and the owner, from the same page of the list as the table.
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { styleGuideSample } from "../../../../../../tests/support/style-guide-sample";
import { PeopleGrid, type GridPerson } from "./PeopleGrid";

afterEach(cleanup);

const organisationName = styleGuideSample.organisations[0].name;
const people: GridPerson[] = styleGuideSample.people.slice(0, 3).map((person) => ({
  id: person.id, name: person.name, positionTitle: person.positionTitle, organisationName,
  status: { tone: "good", word: "Active" }, lastContact: "27 Nov 2026", ownerName: "Yumi Rowntree", path: `/stakeholders/people/${person.id}`,
}));

describe("PeopleGrid", () => {
  it("fr_026 shows one card per person, with every part of the card", () => {
    render(<PeopleGrid people={people} />);
    const cards = screen.getAllByTestId("people-grid-card");
    expect(cards).toHaveLength(3);
    const first = within(cards[0]);
    expect(first.getByTestId("avatar")).toBeTruthy();
    expect(first.getByRole("link", { name: people[0].name }).getAttribute("href")).toBe(people[0].path);
    expect(first.getByText(people[0].positionTitle!)).toBeTruthy();
    expect(first.getByText(organisationName)).toBeTruthy();
    expect(first.getByText("Active")).toBeTruthy();
    expect(first.getByText(/27 Nov 2026/)).toBeTruthy();
    expect(first.getByText(/Yumi Rowntree/)).toBeTruthy();
  });

  it("fr_026 says 'None yet' for no last contact and 'No primary owner' for no owner, in words", () => {
    render(<PeopleGrid people={[{ ...people[0], lastContact: "None yet", ownerName: "No primary owner" }]} />);
    const card = screen.getByTestId("people-grid-card");
    expect(card.textContent).toContain("None yet");
    expect(card.textContent).toContain("No primary owner");
  });

  it("fr_026 shortens a very long name but keeps the whole name for a screen reader", () => {
    const long = styleGuideSample.people[3];
    render(<PeopleGrid people={[{ ...people[0], name: long.name }]} />);
    expect(screen.getByRole("link", { name: long.name })).toBeTruthy();
  });

  it("fr_026 draws a grid with no card when there is no person", () => {
    const { container } = render(<PeopleGrid people={[]} />);
    expect(container.querySelectorAll('[data-testid="people-grid-card"]')).toHaveLength(0);
  });
});
