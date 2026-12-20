// FS-ASK-01 and F-019's spec: the agreed answer to the six-week question holds EVERY confirmed ACT Government meeting
// in the 42 days before T with an approved attendee (pr feedback 4, B2; CR-F016-10). The meetings are counted here
// from the records seed on their own, not with the question set's code, so a filter slipped into the generator shows.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { CITATION_MAX_COUNT } from "../../connectors/assistant/port";
import type { AssistantQuestion } from "../../data/synthetic/assistant-question-set";
import type { MockSeed, MockSeedItem } from "../../data/synthetic/seed-access";
import { isF031Item } from "../support/f031-pack-items";

const readJson = <T>(path: string): T => JSON.parse(readFileSync(path, "utf8")) as T;
// F-031's own rows (PACK-DQ-nnnn, a named list) are set aside: the question leaves them out by id, so no earlier answer changes.
const records = readJson<MockSeed>("data/synthetic/seeds/sys-006.json").records.filter((record) => typeof record.mockSeedForm.faultFixtureId !== "string" && !isF031Item(record.itemId));
const sixWeek = readJson<{ questionSet: AssistantQuestion[] }>("data/synthetic/seeds/sys-009.json").questionSet
  .find((question) => question.questionKind === "six-week")!;

const ofSet = (entitySet: string) => records.filter((record) => record.mockSeedForm["@srih.entitySet"] === entitySet);
const valuesOf = (rows: readonly MockSeedItem[], field: string) => new Set(rows.map((row) => row.mockSeedForm[field]));

/** The confirmed, active meetings of the last 42 days that an active, verified ACT Government person attended. */
function meetingsInTheSeed(): MockSeedItem[] {
  const actGroups = valuesOf(ofSet("srih_stakeholdergroups").filter((group) => group.mockSeedForm.srih_name === "ACT Government"), "srih_stakeholdergroupid");
  const actOrganisations = valuesOf(ofSet("accounts").filter((account) => actGroups.has(account.mockSeedForm._srih_group_value)), "accountid");
  const approvedPeople = valuesOf(ofSet("contacts").filter((person) => actOrganisations.has(person.mockSeedForm._parentcustomerid_value)
    && (person.mockSeedForm.statecode ?? 0) === 0 && person.mockSeedForm.srih_verified !== false), "contactid");
  const attended = valuesOf(ofSet("srih_links").filter((link) => link.mockSeedForm.statecode === 0
    && approvedPeople.has(link.mockSeedForm._srih_person_value)), "_srih_artefact_value");
  return ofSet("srih_interactions").filter((meeting) => meeting.mockSeedForm.srih_interactiontype === "meeting"
    && meeting.mockSeedForm.srih_status === "confirmed" && meeting.mockSeedForm.statecode === 0
    && meeting.dateOffset !== undefined && meeting.dateOffset >= -42 && meeting.dateOffset <= 0
    && attended.has(meeting.mockSeedForm.srih_interactionid));
}

const meetingsInTheAnswer = () => sixWeek.answerParts.flatMap((part) => part.sources.filter((source) => source.table === "interaction").map((source) => source.itemId));

describe("fs_ask_01 the six-week reference answer is complete", () => {
  it("names every meeting the records seed holds, one part each, and no other", () => {
    const expected = meetingsInTheSeed().map((meeting) => meeting.itemId).sort();
    expect(expected.length).toBeGreaterThan(0);
    expect(meetingsInTheAnswer().sort()).toEqual(expected);
    expect(sixWeek.answerParts).toHaveLength(expected.length);
  });

  it("holds the six pack meetings the narrowed answer had lost", () => {
    const packIds = ["INT-139", "INT-140", "INT-142", "INT-144", "INT-146", "INT-148"];
    const seedIds = packIds.map((packId) => meetingsInTheSeed().find((meeting) => meeting.itemId.endsWith(packId))?.itemId);
    expect(seedIds.every(Boolean), String(seedIds)).toBe(true);
    expect(meetingsInTheAnswer()).toEqual(expect.arrayContaining(seedIds as string[]));
  });

  it("fits the source limit with a margin of exactly 10, so the limit is no higher than it needs to be", () => {
    expect(CITATION_MAX_COUNT - sixWeek.sourceReferences.length).toBe(10);
  });
});
