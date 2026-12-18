// The mock decides which seeded user may read each seed row (T-ACC-04; FR-029, DEC-F005-16 decision 5), rewritten on
// purpose for F-006 (T027; tasks feedback 1 item 1; pr feedback 1 item 7): each row's owner is a seeded hub user, and
// the mock's decision equals the access answer key's record visibility for every seed item and every seeded user.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { rowIdOf } from "../../data/synthetic/hub-records";
import { canSeeRecord } from "../../mocks/record-store/access-rules";
import { isAnotherUsersRow } from "../../mocks/record-store/capture-owner-rule";
import { isNotAPartyTo } from "../../mocks/record-store/party-only-rule";
import { hidesDraftInteraction } from "../../mocks/record-store/role-rights-copy";
import { listSeededUsers } from "../../mocks/shared/persona";
import { loadRecordsSeed, type SeedRecord } from "../support/records-fixtures";
import { roleLensSuggestionItemIds } from "../support/f015-role-lens-rows";

interface Visibility { hubUserId: string; recordId: string; visible: boolean }
const visibility = (JSON.parse(readFileSync("data/synthetic/answer-key/access-answer-key.json", "utf8")) as { accessExpectations: { recordVisibility: Visibility[] } }).accessExpectations.recordVisibility;
const seededIds = new Set(visibility.map((row) => row.hubUserId));

/** Whether every row a seed holds names a seeded hub user as its responsible person. */
const ownersAreSeeded = (records: readonly Pick<SeedRecord, "itemId" | "responsiblePersonId">[]) =>
  records.every((record) => seededIds.has(record.responsiblePersonId));

describe("T-ACC-04 mock decision for every seed item", () => {
  const users = listSeededUsers();

  // pr feedback 1 item 7: a row keeps its pack item's viewer list, as F-005's seed tests require (T-SEED-05), and the
  // seeded user who may read it is decided by RS-09 alone. So the owner is a seeded hub user, and the viewer list
  // neither grants nor refuses a seeded user anything.
  it("names a seeded hub user as each row's owner, and the viewer list decides nothing for a seeded user", () => {
    const records = loadRecordsSeed().records.filter((candidate) => !candidate.itemId.startsWith("FAULT-"));
    expect(ownersAreSeeded(records)).toBe(true);
    // Refusal: a fixture naming a mock persona as owner fails.
    expect(ownersAreSeeded([{ itemId: "FIXTURE", responsiblePersonId: "MOCK-TEST-PERSONA" }])).toBe(false);
    const listedSeededUsers = records.flatMap((record) => record.permittedViewers).filter((viewer) => seededIds.has(viewer));
    const seenWithoutBeingListed = visibility.some((row) => row.visible && !listedSeededUsers.includes(row.hubUserId));
    expect(seenWithoutBeingListed).toBe(true);
  });

  it("agrees with the answer key's record visibility for every seed item and every seeded user", () => {
    // F-015 (RS-20, RS-31): a role suggestion follows its draft, a rule this model does not hold. F-015 tests check who sees each
    // one (rs21-suggestion-access, role-suggestions-read), so they are left out here by id; every other row is checked as before.
    const roleSuggestions = roleLensSuggestionItemIds();
    // F-022 (RS-20): a position and its versions follow the audience rule, a rule `canSeeRecord` does not hold. They are checked against the key by
    // tests/integration/f022-mock-parity.test.ts, so they are left out here by table; every other row is checked as before.
    const audienceRuled = new Set(["srih_positions", "srih_positionversions"]);
    const allRecords = loadRecordsSeed().records;
    const positionIds = new Set(allRecords.filter((candidate) => candidate.mockSeedForm["@srih.entitySet"] === "srih_positions").map((candidate) => String(rowIdOf(candidate.mockSeedForm)).toLowerCase()));
    // A link to a position follows the position's audience too.
    const linksToPosition = (form: Record<string, unknown>) => form["@srih.entitySet"] === "srih_links" && positionIds.has(String(form._srih_artefact_value ?? "").toLowerCase());
    const records = allRecords.filter((candidate) => !candidate.itemId.startsWith("FAULT-") && !roleSuggestions.has(candidate.itemId)
      && !audienceRuled.has(String(candidate.mockSeedForm["@srih.entitySet"])) && !linksToPosition(candidate.mockSeedForm));
    const interactionsById = new Map(records
      .filter((candidate) => candidate.mockSeedForm["@srih.entitySet"] === "srih_interactions")
      .map((candidate) => [String(rowIdOf(candidate.mockSeedForm)).toLowerCase(), candidate.mockSeedForm]));
    // F-016 CR-F016-02 A: a draft interaction, and a link to one, is its owner's alone. `canSeeRecord` is scope and
    // sensitivity only, so the draft rule is added here, as `access-mock-parity.test.ts` adds it.
    const draftOf = (form: Record<string, unknown>) => {
      const interaction = form["@srih.entitySet"] === "srih_interactions" ? form
        : form["@srih.entitySet"] === "srih_links" ? interactionsById.get(String(form._srih_artefact_value ?? "").toLowerCase()) : undefined;
      return interaction === undefined ? undefined : { status: interaction.srih_status, owner: interaction._srih_responsibleperson_value };
    };
    // F-024: looked up by key, not by scanning every row for every pair, which F-024's 700 more rows made too slow.
    const visibleBy = new Map(visibility.map((row) => [`${row.hubUserId}|${row.recordId}`, row.visible]));
    for (const record of records) {
      const recordId = rowIdOf(record.mockSeedForm);
      const draft = draftOf(record.mockSeedForm);
      for (const user of users) {
        const expected = visibleBy.get(`${user.personaId}|${recordId}`);
        const entitySet = String(record.mockSeedForm["@srih.entitySet"]);
        // F-018 (RS-21): a capture record is its owner's alone, a rule `canSeeRecord` does not hold either.
        const decided = canSeeRecord(user, entitySet, record.scope, record.sensitivity)
          && !(draft !== undefined && hidesDraftInteraction(draft.status, draft.owner, user.personaId))
          && !isAnotherUsersRow(user, { entitySet, columns: record.mockSeedForm } as unknown as Parameters<typeof isAnotherUsersRow>[1])
          // F-035 RS-37: a follow, mention or noted mark is seen only by the users it names.
          && !isNotAPartyTo(user, { entitySet, columns: record.mockSeedForm } as unknown as Parameters<typeof isNotAPartyTo>[1]);
        expect(decided, `${record.itemId} ${user.personaId}`).toBe(expected);
      }
    }
    // F-016 (pack 2.8.0) adds some 900 rows to this loop, so the default five seconds is not enough. F-025 (pack 2.17.0)
    // adds some 700 more; the check is unchanged, only the time it is given.
  }, 240_000);

  // One grant and one refusal per (scope, sensitivity), each read from the answer key, never written here.
  const cells = [
    ["network", "general"], ["network", "sensitive"], ["network", "restricted"],
    ["retail-facing", "general"], ["retail-facing", "sensitive"], ["retail-facing", "restricted"],
    ["network-and-retail-facing", "general"], ["hub-wide", "general"],
  ] as const;
  it.each(cells)("%s / %s has a grant and a refusal the mock agrees with", (scope, sensitivity) => {
    const record = loadRecordsSeed().records.find((candidate) => candidate.scope === scope && candidate.sensitivity === sensitivity && !candidate.itemId.startsWith("FAULT-"))!;
    const recordId = rowIdOf(record.mockSeedForm);
    const rows = visibility.filter((row) => row.recordId === recordId);
    const grant = rows.find((row) => row.visible)!;
    const refusal = rows.find((row) => !row.visible)!;
    const userOf = (hubUserId: string) => users.find((user) => user.personaId === hubUserId)!;
    const entitySet = String(record.mockSeedForm["@srih.entitySet"]);
    expect(canSeeRecord(userOf(grant.hubUserId), entitySet, scope, sensitivity), "grant").toBe(true);
    expect(canSeeRecord(userOf(refusal.hubUserId), entitySet, scope, sensitivity), "refusal").toBe(false);
  });
});
