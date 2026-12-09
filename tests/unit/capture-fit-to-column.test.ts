// The two JSON columns of a capture item always fit their 4,000 characters, whatever a source holds (TS-24; FR-019;
// data-model §2.1 and §2.2). The worst cases are every text at its limit and made of characters JSON must escape.
import { describe, expect, it } from "vitest";
import {
  attachmentKeyOf, fitProposedFields, fitSourcePeople, type ProposedFieldsInput,
} from "../../services/bff/src/capture/fit-to-column";
import { sourcePeopleOfEvent, sourcePeopleOfMessage, type SourcePerson } from "../../services/bff/src/capture/source-people";

const USER = "synthetic.user@evo-sim.example";
const COLUMN_LIMIT = 4_000;

const person = (index: number, more: Partial<SourcePerson> = {}): SourcePerson =>
  ({ name: `Person ${index}`, workEmail: `person.${index}@gov-sim.example`, part: "recipient", declined: false, ...more });

const file = (index: number, name = `file-${index}.pdf`) =>
  ({ attachmentRef: `synthetic-attachment-${index}`, name, kind: "file" as const, mediaType: null, sizeBytes: 10, isInline: false, contentStatus: "available" as const });

const fields = (more: Partial<ProposedFieldsInput> = {}): ProposedFieldsInput => ({
  origin: "saved", title: "Synthetic title", interactionType: "email", occurredAt: "2026-12-01T00:00:00.000Z", endsAt: null,
  attachments: [], ...more,
});

describe("TS-24 who is listed (data-model §2.1)", () => {
  it("fr_019 500 people with every text at its limit fit, with the user listed and the rest counted", () => {
    const others = Array.from({ length: 499 }, (_unused, index) =>
      person(index, { name: "\"".repeat(200), workEmail: `${"\"".repeat(230)}${index}@gov-sim.example` }));
    const everyone = [...others, person(500, { name: "\u0001".repeat(200), workEmail: USER })];
    const written = fitSourcePeople(everyone, USER);
    const column = JSON.parse(written) as { people: SourcePerson[]; notListed: number };
    expect(written.length).toBeLessThanOrEqual(COLUMN_LIMIT);
    expect(column.people[0].workEmail).toBe(USER);
    expect(column.people.length + column.notListed).toBe(500);
  });

  it("fr_019 25 ordinary people are all listed, and a 26th is counted", () => {
    const everyone = Array.from({ length: 25 }, (_unused, index) => person(index));
    expect(JSON.parse(fitSourcePeople(everyone, USER))).toMatchObject({ notListed: 0 });
    expect((JSON.parse(fitSourcePeople([...everyone, person(25)], USER)) as { notListed: number }).notListed).toBe(1);
  });

  it("fr_019 the order is the user, the sender, outsiders who did not decline, then everyone else", () => {
    const everyone = [
      person(1, { workEmail: "colleague@evo-sim.example" }),
      person(2, { declined: true }),
      person(3),
      person(4, { workEmail: USER }),
      person(5, { workEmail: "sender@evo-sim.example", part: "sender" }),
    ];
    const column = JSON.parse(fitSourcePeople(everyone, USER)) as { people: SourcePerson[] };
    expect(column.people.map((entry) => entry.name)).toEqual(["Person 4", "Person 5", "Person 3", "Person 1", "Person 2"]);
  });

  it("fr_019 an address longer than 254 is counted, not cut, and a name is cut at 80", () => {
    const column = JSON.parse(fitSourcePeople([person(1, { workEmail: `${"a".repeat(250)}@x.example` }), person(2, { name: "n".repeat(100) })], USER)) as
      { people: SourcePerson[]; notListed: number };
    expect(column.notListed).toBe(1);
    expect(column.people[0].name).toBe("n".repeat(80));
  });
});

describe("TS-24 the proposed fields (data-model §2.2)", () => {
  const worstNames = (character: string) => Array.from({ length: 100 }, (_unused, index) => file(index, `${character.repeat(200)}.pdf`));

  it.each([["quote marks", "\""], ["control characters", "\u0001"]])(
    "fr_019 a title and 100 file names made of %s fit, parse and cut no escape", (_name, character) => {
      const written = fitProposedFields(fields({ title: character.repeat(200), attachments: worstNames(character) }));
      const column = JSON.parse(written) as { title: string; attachments: Array<{ name: string }>; filesNotListed: number };
      expect(written.length).toBeLessThanOrEqual(COLUMN_LIMIT);
      expect(column.attachments.length + column.filesNotListed).toBe(100);
      // Measured as written: a cut title holds whole characters only.
      expect(JSON.stringify(column.title).length - 2).toBeLessThanOrEqual(200);
      expect(column.title).toBe(character.repeat(column.title.length));
      expect(column.attachments[0].name.endsWith(".pdf")).toBe(true);
    });

  it("fr_019 at most 20 files are listed: files first, then those never saved, then inline images", () => {
    const inline = { ...file(1, "map.svg"), isInline: true };
    const link = { ...file(2, "shared link"), kind: "link" as const };
    const large = { ...file(3, "scan.pdf"), sizeBytes: 4_194_305 };
    const written = fitProposedFields(fields({ attachments: [inline, link, large, file(4)] }));
    const column = JSON.parse(written) as { attachments: Array<{ name: string; not: string | null }> };
    expect(column.attachments.map((entry) => [entry.name, entry.not])).toEqual([
      ["file-4.pdf", null], ["shared link", "link"], ["scan.pdf", "too_large"], ["map.svg", null],
    ]);
    const many = JSON.parse(fitProposedFields(fields({ attachments: Array.from({ length: 21 }, (_unused, index) => file(index)) }))) as
      { attachments: unknown[]; filesNotListed: number };
    expect([many.attachments.length, many.filesNotListed]).toEqual([20, 1]);
  });

  it("fr_019 an attachment is named by 16 hex characters, never by its reference", () => {
    expect(attachmentKeyOf("synthetic-attachment-1")).toMatch(/^[0-9a-f]{16}$/);
    expect(fitProposedFields(fields({ attachments: [file(1)] }))).not.toContain("synthetic-attachment-1");
  });
});

describe("the people of a source (FR-004, FR-011)", () => {
  const address = (name: string) => ({ name, workEmail: `${name}@gov-sim.example` });

  it("fr_004 an email gives its sender and recipients, each address once", () => {
    const people = sourcePeopleOfMessage({ sender: address("ann"), recipients: [{ ...address("bo"), kind: "to" }, { ...address("ann"), kind: "cc" }] });
    expect(people.map((entry) => [entry.name, entry.part])).toEqual([["ann", "sender"], ["bo", "recipient"]]);
  });

  it("fr_011 a meeting gives its organiser and attendees, marking who declined", () => {
    const people = sourcePeopleOfEvent({
      organiser: address("ann"),
      attendees: [{ ...address("ANN"), response: "organiser" }, { ...address("bo"), response: "declined" }],
    });
    expect(people.map((entry) => [entry.name, entry.part, entry.declined])).toEqual([["ann", "organiser", false], ["bo", "attendee", true]]);
  });
});
