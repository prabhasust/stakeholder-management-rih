// F-035 T010 (TS-17; FR-004, FR-010, NFR-002, NFR-UX-09; contracts/activity-screens-ui.md UI-04): `feed-words.ts` is the one
// place a sentence about a feed item is made, from the item's kind of change and a few ids' names, and never from the
// words of the record itself. This file checks the UI-04 sentence of every change and of a mention, that the field table
// holds no opinion field and gives only a name for a sensitive one, and that a name it does not know is dropped (fail closed).
// Written first: it fails until T011 builds `apps/web/src/shared/feed/feed-words.ts`.
import { describe, expect, it } from "vitest";
import { ALL_TABLE_NAMES } from "../../packages/canonical-model/types";
import { loadTableSchema } from "../../packages/canonical-model/schemas";
import { FIELD_WORDS, feedSentence, fieldWordsOf, type FeedSentenceFacts } from "../../apps/web/src/shared/feed/feed-words";

const base = { actor: "Sam Example", record: "Pat Sample", recordKind: "person" } as const;
const facts = (more: Partial<FeedSentenceFacts>): FeedSentenceFacts => ({ ...base, change: "created", ...more } as FeedSentenceFacts);

describe("TS-17 the UI-04 sentence of every change", () => {
  const CASES: Array<[string, Partial<FeedSentenceFacts>, string]> = [
    ["created", {}, "Sam Example added Pat Sample (person)"],
    ["owner-added primary", { change: "owner-added", person: "Lee Owner", ownerRole: "primary" }, "Sam Example made Lee Owner the primary owner of Pat Sample (person)"],
    ["owner-added secondary", { change: "owner-added", person: "Lee Owner", ownerRole: "secondary" }, "Sam Example made Lee Owner a secondary owner of Pat Sample (person)"],
    ["owner-removed primary", { change: "owner-removed", person: "Lee Owner", ownerRole: "primary" }, "Sam Example removed Lee Owner as primary owner of Pat Sample (person)"],
    ["owner-removed secondary", { change: "owner-removed", person: "Lee Owner", ownerRole: "secondary" }, "Sam Example removed Lee Owner as a secondary owner of Pat Sample (person)"],
    ["moved-organisation", { change: "moved-organisation", organisation: "Example Authority" }, "Sam Example moved Pat Sample (person) to Example Authority"],
    ["interaction-confirmed", { change: "interaction-confirmed", interactionType: "meeting", subject: "Quarterly check-in" }, "Sam Example recorded a meeting with Pat Sample (person): Quarterly check-in"],
    ["details-updated", { change: "details-updated", fieldNames: ["positionTitle", "workPhone"] }, "Sam Example updated position title and work phone on Pat Sample (person)"],
    ["status-changed issue", { change: "status-changed", recordKind: "issue", newStatus: "Under review" }, "Sam Example changed the status of Pat Sample (issue) to Under review"],
    ["status-changed commitment", { change: "status-changed", recordKind: "commitment", newStatus: "in-progress" }, "Sam Example changed the status of Pat Sample (commitment) to In progress"],
    ["owner-changed", { change: "owner-changed", recordKind: "commitment", person: "Lee Owner" }, "Sam Example made Lee Owner responsible for Pat Sample (commitment)"],
    ["due-date-changed", { change: "due-date-changed", recordKind: "commitment", newDueDate: "2026-11-27" }, "Sam Example changed the due date of Pat Sample (commitment) to 27 Nov 2026"],
    ["text-updated state of play", { change: "text-updated", recordKind: "issue", fieldNames: ["stateOfPlay"] }, "Sam Example updated the state of play on Pat Sample (issue)"],
    ["text-updated description", { change: "text-updated", recordKind: "issue", fieldNames: ["description"] }, "Sam Example updated the description on Pat Sample (issue)"],
    ["stakeholder-linked", { change: "stakeholder-linked", recordKind: "issue", stakeholder: "Example Authority" }, "Sam Example linked Pat Sample (issue) to Example Authority"],
    ["overdue", { change: "overdue", actor: "System", recordKind: "commitment" }, "System: Pat Sample (commitment) is overdue"],
    ["archived", { change: "archived" }, "Sam Example archived Pat Sample (person)"],
    ["a mention to the caller", { change: null, mention: { author: "Kim Author" } }, "Kim Author mentioned you on Pat Sample (person)"],
    ["the caller's own mention", { change: null, actor: "You", mention: { recipients: ["Lee Owner", "Kim Author"] } }, "You mentioned Lee Owner and Kim Author on Pat Sample (person)"],
  ];

  it.each(CASES)("fr_004 %s", (_name, more, sentence) => {
    expect(feedSentence(facts(more))).toBe(sentence);
  });

  it("fr_004 'You' and 'System' are used as the actor word as given", () => {
    expect(feedSentence(facts({ actor: "You" }))).toBe("You added Pat Sample (person)");
  });

  it("fr_010 a sentence is made only from the facts it is given: a field the record holds is never added", () => {
    const sentence = feedSentence(facts({ change: "text-updated", recordKind: "issue", fieldNames: ["stateOfPlay"], ...({ stateOfPlay: "SECRET WORDS" } as object) }));
    expect(sentence).not.toContain("SECRET");
  });
});

describe("TS-17 the field table", () => {
  const opinionFields = new Set(ALL_TABLE_NAMES.flatMap((table) => Object.entries(loadTableSchema(table).properties)
    .filter(([, property]) => property["x-data-class"] === "opinion").map(([field]) => field)));

  it("fr_010 the schemas hold opinion fields at all, so the check below is not empty", () => {
    expect(opinionFields.size).toBeGreaterThan(0);
  });

  it("fr_010 FIELD_WORDS holds no field whose x-data-class is opinion in any canonical schema", () => {
    for (const field of Object.keys(FIELD_WORDS)) expect(opinionFields.has(field), field).toBe(false);
  });

  it("fr_010 every field in FIELD_WORDS exists in the schema of a person, organisation or issue", () => {
    const known = new Set(["person", "organisation", "issue"].flatMap((table) => Object.keys(loadTableSchema(table as "person").properties)));
    for (const field of Object.keys(FIELD_WORDS)) expect(known.has(field), field).toBe(true);
  });

  it("fr_010 a sensitive field gives its name only", () => {
    expect(fieldWordsOf(["stateOfPlay"])).toEqual(["state of play"]);
    expect(fieldWordsOf(["description"])).toEqual(["description"]);
  });

  it("fr_010 a name that is not in the table is dropped, and an opinion field is never shown", () => {
    expect(fieldWordsOf(["positionTitle", "stakeholderViews", "sentiment", "notAField", "comment"])).toEqual(["position title"]);
    expect(fieldWordsOf(["sentiment"])).toEqual([]);
  });

  it("fr_004 a details sentence with no known field says only that the record was updated", () => {
    expect(feedSentence(facts({ change: "details-updated", fieldNames: ["sentiment"] }))).toBe("Sam Example updated Pat Sample (person)");
  });
});
