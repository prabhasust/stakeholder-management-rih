// T093 (T-PAR-01; R-16, FR-026, SIM-MCK-16): the hub's access decision (packages/access-model, from the token groups
// and the seeded settings as the BFF reads them) and the records mock's own copy (access-rules.ts with the persona's
// groups and its copy of the settings) both equal the answer key, so neither copy drifts from the other unseen.
// - recordVisibility: every row, the visible flag and the empty fields.
// - actionOutcomes: the hub on every row. The mock's copy judges `view` only (role-rights-copy.ts), so it is compared
//   on the `view` rows of the tables it classifies; the rows it has no copy for are counted, never silently passed.
// The mock is early warning only (NFR-INT-11). Synthetic data only.
import { readFileSync } from "node:fs";
import { beforeAll, describe, expect, it } from "vitest";
import { tableOfEntitySet } from "../../connectors/record-store/mapping";
import type { SeededHubUserEntry } from "../../data/synthetic/seeded-users";
import { canSeeRecord, isColumnHiddenFrom, withSettingsAccess } from "../../mocks/record-store/access-rules";
import { isAnotherUsersRow } from "../../mocks/record-store/capture-owner-rule";
import { canonicalFieldOf, columnNamesOf, partyColumnsOfEntitySet } from "../../mocks/record-store/columns";
import { isNotAPartyTo } from "../../mocks/record-store/party-only-rule";
import { isHiddenByAudience } from "../../mocks/record-store/position-audience";
import type { RecordStore, StoredRow } from "../../mocks/record-store/store";
import { hidesDraftInteraction } from "../../mocks/record-store/role-rights-copy";
import { findSeededUser } from "../../mocks/shared/persona";
import {
  accessOf, decideAction, kindClassOf, type Action, type KindClass, type RecordFacts, type Scope, type Sensitivity, type UserAccess,
} from "../../packages/access-model";
import type { SettingsRead } from "../../packages/access-model/settings";
import { createAccessSettingsReader } from "../../services/bff/src/access/access-settings-reader";
import { storeTableOf } from "../../services/bff/src/access/access-controlled-records";
import { seededSettingsStore } from "../support/seeded-access-settings";

interface Visibility { hubUserId: string; recordId: string; visible: boolean; emptyFields: string[] }
interface Outcome { hubUserId: string; action: string; kind: string; kindClass: string; qualifier?: string; expected: "allowed" | "refused" }
const key = JSON.parse(readFileSync("data/synthetic/answer-key/access-answer-key.json", "utf8")) as {
  seededHubUsers: SeededHubUserEntry[];
  accessExpectations: { recordVisibility: Visibility[]; actionOutcomes: Outcome[] };
};
interface SeedRecord { itemId: string; scope: Scope; sensitivity: Sensitivity; mockSeedForm: Record<string, unknown> }
const seed = JSON.parse(readFileSync("data/synthetic/seeds/sys-006.json", "utf8")) as { records: SeedRecord[] };
const OTHER_USER = "0e5a1000-0000-5000-8000-0000000000aa";
/** The tables the mock's role copy classifies (role-rights-copy.ts); other kinds have no mock copy. */
const MOCK_JUDGED_KINDS = new Set(["accounts", "contacts", "srih_interactions", "srih_links", "srih_issues", "srih_positions", "srih_positionversions",
  "srih_commitments", "srih_risks", "srih_documents", "srih_assessments", "srih_stakeholdergroups", "srih_roles", "srih_settings"]);

/** Each seed record by its id, with its table. */
const recordsById = new Map(seed.records.filter((record) => !record.itemId.startsWith("FAULT-")).map((record) => {
  const entitySet = String(record.mockSeedForm["@srih.entitySet"]);
  return [String(record.mockSeedForm[`${storeTableOf(tableOfEntitySet(entitySet))}id`]), { ...record, entitySet }] as const;
}));

let settings: SettingsRead;
beforeAll(async () => {
  const read = await createAccessSettingsReader().read(seededSettingsStore());
  if (read.kind !== "complete") throw new Error(`The seeded settings should be complete, got ${read.kind}`);
  settings = read;
});

const hubUserOf = (hubUserId: string): UserAccess => accessOf(key.seededHubUsers.find((user) => user.hubUserId === hubUserId)!.groupIds, settings, hubUserId);
const mockUserOf = (hubUserId: string) => withSettingsAccess(findSeededUser(hubUserId)!);

/**
 * F-016 CR-F016-02 A: the draft interaction a seed record is, or points at (a link): its status and owner, if it is one.
 */
function draftOf(record: { entitySet: string; mockSeedForm: Record<string, unknown> }): { status: unknown; owner: unknown } | undefined {
  const interaction = record.entitySet === "srih_interactions" ? record
    : record.entitySet === "srih_links" ? recordsById.get(String(record.mockSeedForm._srih_artefact_value ?? ""))
    // F-015 RS-31: a role suggestion follows the draft it is about (its target is `interaction:<id>`).
    : record.entitySet === "srih_aisuggestions" ? recordsById.get(String(record.mockSeedForm.srih_targetrecord ?? "").replace(/^interaction:/, "")) : undefined;
  return interaction?.entitySet === "srih_interactions"
    ? { status: interaction.mockSeedForm.srih_status, owner: interaction.mockSeedForm._srih_responsibleperson_value } : undefined;
}

/**
 * F-035 DEC-F035-COORD-05: the hub users a party-only row (follow, mention, noted mark) names, as the BFF reads them from
 * the party columns. The access answer key models these rows as visible to those users only, so the decision is given
 * the same facts; without them the hub refuses the row for everyone (fail closed), which the key does not say.
 * The columns are the store names the record-store contract lists in `x-party-columns` (`srih_follower`, `srih_itemauthor`).
 */
function partiesOf(record: { entitySet: string; mockSeedForm: Record<string, unknown> }): string[] {
  return partyColumnsOfEntitySet(record.entitySet).flatMap((column) => {
    const value = record.mockSeedForm[column];
    return typeof value === "string" ? [value.toLowerCase()] : [];
  });
}

/**
 * F-022 (RS-38, CR-F022-01 D): the status, authors and audience of a position or version row, which the audience step reads,
 * given as the row holds them. A version with neither (an earlier feature's placeholder) is not judged. A missing audience is
 * never turned into "the user is in it": a never-approved position with none is seen by nobody (pr feedback 5, ruling 6).
 */
function audienceFactsOf(record: { entitySet: string; mockSeedForm: Record<string, unknown> }): Partial<RecordFacts> {
  if (record.entitySet !== "srih_positions" && record.entitySet !== "srih_positionversions") return {};
  const idsOf = (value: unknown): string[] | undefined => (Array.isArray(value) ? value.map((id) => String(id).toLowerCase()) : undefined);
  return { status: String(record.mockSeedForm.srih_status), audience: idsOf(record.mockSeedForm.srih_audience), authors: idsOf(record.mockSeedForm.srih_authors) };
}

/** A seed record as the mock's rows hold it; the audience rule reads only the columns and looks other rows up by id. */
function storedRowOf(record: { entitySet: string; mockSeedForm: Record<string, unknown> }): StoredRow {
  return { entitySet: record.entitySet, id: "seed-row", columns: record.mockSeedForm as StoredRow["columns"], version: 1 };
}
const seedStore = {
  find: (entitySet: string, id: string): StoredRow | undefined => {
    const found = recordsById.get(id);
    return found !== undefined && found.entitySet === entitySet ? { ...storedRowOf(found), id } : undefined;
  },
  rowsOf: (entitySet: string): StoredRow[] => [...recordsById.entries()].filter(([, row]) => row.entitySet === entitySet).map(([id, row]) => ({ ...storedRowOf(row), id })),
} as unknown as RecordStore;

/** The facts of one seed record, as the BFF gives them to the decision. */
function factsOf(record: { entitySet: string; scope: Scope; sensitivity: Sensitivity; mockSeedForm: Record<string, unknown> }): RecordFacts {
  const table = storeTableOf(tableOfEntitySet(record.entitySet));
  const draft = draftOf(record);
  // A role suggestion is judged by the hub as a link to its draft is: another user's draft hides it.
  const isLink = record.entitySet === "srih_links" || record.entitySet === "srih_aisuggestions";
  return {
    table, kindClass: kindClassOf(table)!, scope: record.scope, sensitivity: record.sensitivity, hasParent: false, isLink,
    ...(record.entitySet === "srih_interactions" ? { status: String(draft?.status), responsiblePerson: String(draft?.owner) } : {}),
    ...(isLink && draft?.status === "draft" ? { linkedDraftOwner: String(draft.owner) } : {}),
    // F-018 CR-F018-02 A: the owner of a capture row.
    ...(record.mockSeedForm._srih_user_value ? { owner: String(record.mockSeedForm._srih_user_value) } : {}),
    // F-035 CR-F035-02 A: the users a party-only row names.
    ...(partyColumnsOfEntitySet(record.entitySet).length > 0 ? { parties: partiesOf(record) } : {}),
    ...audienceFactsOf(record),
  };
}

/** The hidden fields of one record's table that the mock returns as null to this user, by canonical name. */
function mockEmptyFields(user: ReturnType<typeof mockUserOf>, entitySet: string): string[] {
  return columnNamesOf(entitySet).filter((column) => isColumnHiddenFrom(user, entitySet, column)).flatMap((column) => canonicalFieldOf(entitySet, column) ?? []);
}

describe("T-PAR-01 the hub decision and the mock's copy on every recordVisibility row (R-16)", () => {
  it("both equal the answer key's visible flag and empty fields", () => {
    const rows = key.accessExpectations.recordVisibility;
    expect(rows.length).toBeGreaterThan(10_000);
    const differences: string[] = [];
    for (const row of rows) {
      const record = recordsById.get(row.recordId)!;
      const hub = hubUserOf(row.hubUserId);
      const mock = mockUserOf(row.hubUserId);
      // F-022 RS-38: a link to a position is seen only by a user who may see the position (the hub reads the parent first).
      const linkedPosition = record.entitySet === "srih_links" ? recordsById.get(String(record.mockSeedForm._srih_artefact_value ?? "").toLowerCase()) : undefined;
      const parentVisible = linkedPosition?.entitySet !== "srih_positions" || decideAction(hub, "view", factsOf(linkedPosition)).allowed;
      const hubVisible = parentVisible && decideAction(hub, "view", factsOf(record)).allowed;
      const draft = draftOf(record);
      const mockVisible = canSeeRecord(mock, record.entitySet, record.scope, record.sensitivity)
        // F-022 RS-38: the mock's copy of the audience rule (an open version, a never-approved position, a link to one).
        && !isHiddenByAudience(seedStore, mock, storedRowOf(record))
        && !(draft !== undefined && hidesDraftInteraction(draft.status, draft.owner, row.hubUserId))
        && !isAnotherUsersRow(mock, { entitySet: record.entitySet, columns: record.mockSeedForm } as unknown as Parameters<typeof isAnotherUsersRow>[1])
        // F-035 RS-37: the mock's copy of the party-only rule (a follow, a mention, a noted mark).
        && !isNotAPartyTo(mock, { entitySet: record.entitySet, columns: record.mockSeedForm } as unknown as Parameters<typeof isNotAPartyTo>[1]);
      // The hub's empty fields for this record: its hidden fields that belong to the record's table.
      // A field is written with its table in camel case (`captureItem.noteText`, F-018), the table name with hyphens.
      const fieldPrefix = tableOfEntitySet(record.entitySet).replace(/-([a-z])/g, (_, letter: string) => letter.toUpperCase());
      const hubEmpty = hub.hiddenFields.filter((field) => field.startsWith(`${fieldPrefix}.`));
      const expectedEmpty = [...row.emptyFields].sort().join();
      if (hubVisible !== row.visible) differences.push(`hub ${row.hubUserId} ${record.itemId} (key ${row.visible}, hub ${hubVisible})`);
      if (mockVisible !== row.visible) differences.push(`mock ${row.hubUserId} ${record.itemId}`);
      if (row.visible && [...hubEmpty].sort().join() !== expectedEmpty) differences.push(`hub fields ${row.hubUserId} ${record.itemId}`);
      // F-021 (OI-F021-06): the mock also hides a history row's closure note from a user without the column profile, the most
      // restrictive reading, because the seeded `access.hiddenFields` does not name it. This one difference is known and wanted.
      const mockAlsoHides = record.entitySet === "srih_commitmenthistories" && !hub.holdsColumnProfile ? ["commitmentHistory.closureNote"] : [];
      const expectedMockEmpty = [...new Set([...row.emptyFields, ...mockAlsoHides])].sort().join();
      if (row.visible && [...mockEmptyFields(mock, record.entitySet)].sort().join() !== expectedMockEmpty) differences.push(`mock fields ${row.hubUserId} ${record.itemId}`);
    }
    expect(differences.length, differences.slice(0, 10).join("\n")).toBe(0);
  }, 120_000);
});

/** The record an actionOutcomes row is about, as T-ACT-02 builds it: in the user's scope, owned and drafted as its qualifier says. */
function factsForOutcome(row: Outcome, user: SeededHubUserEntry): RecordFacts {
  let table = row.kind;
  try { table = storeTableOf(tableOfEntitySet(row.kind)); } catch { /* a kind no store table holds (job-action, run-history, the log) */ }
  return {
    table, kindClass: row.kindClass as KindClass, scope: user.scopes[0] ?? "hub-wide", sensitivity: "general", hasParent: false, isLink: row.kind === "srih_links",
    responsiblePerson: row.qualifier === "own" || row.qualifier === "owned-stakeholder" ? user.hubUserId : OTHER_USER,
    // F-016 CR-F016-02 A: shaped as T-ACT-02 shapes it, a confirmed interaction, so the row is about the role's right.
    status: row.qualifier === "in-review" ? "in-review" : (row.kind === "srih_interactions" ? "confirmed" : "draft"),
    submittedBy: row.qualifier === "own-draft" ? user.hubUserId : OTHER_USER,
    // F-022 CR-F022-01 A and B: the approve right is the named approver's, and every author is barred. The key's allowed row is the
    // one where the user is named; its own-draft row is the one where the user is also an author.
    ...(row.kind === "srih_positionversions" && row.action === "approve"
      ? { namedApprover: user.hubUserId, authors: row.qualifier === "own-draft" ? [user.hubUserId] : [OTHER_USER] } : {}),
    // An open version is seen by its audience (CR-F022-01 D); the key's rows are about the role's right, so the user is in it.
    ...(row.kind === "srih_positionversions" ? { audience: [user.hubUserId] } : {}),
    // F-014 CR-F014-06: the data steward's confirm right is about an unverified stakeholder.
    ...(row.qualifier === "unverified-stakeholder" ? { verified: false } : {}),
    // F-016 CR-F016-02 B: the hub's `delete` of an interaction is its archive kind (access-changes `archiveRecord`).
    // F-021 CR-F021-02 A: the same for a commitment.
    ...(row.action === "delete" && (row.kind === "srih_interactions" || row.kind === "srih_commitments") ? { removalKind: "archive" as const } : {}),
  };
}

describe("T-PAR-01 the hub decision and the mock's copy on actionOutcomes (R-16)", () => {
  const rows = key.accessExpectations.actionOutcomes;
  const userOf = (hubUserId: string) => key.seededHubUsers.find((user) => user.hubUserId === hubUserId)!;

  it("the hub decision equals the answer key on every row", () => {
    const differences = rows.filter((row) => decideAction(hubUserOf(row.hubUserId), row.action as Action, factsForOutcome(row, userOf(row.hubUserId))).allowed !== (row.expected === "allowed"))
      .map((row) => `${row.hubUserId} ${row.action} ${row.kind} ${row.qualifier ?? ""}`);
    expect(differences.length, differences.slice(0, 10).join("\n")).toBe(0);
  });

  it("the mock's copy equals the answer key on every view row of the tables it classifies, and the rest are counted", () => {
    const viewRows = rows.filter((row) => row.action === "view" && MOCK_JUDGED_KINDS.has(row.kind));
    const differences = viewRows.filter((row) => {
      const facts = factsForOutcome(row, userOf(row.hubUserId));
      return canSeeRecord(mockUserOf(row.hubUserId), row.kind, facts.scope!, facts.sensitivity!) !== (row.expected === "allowed");
    }).map((row) => `${row.hubUserId} view ${row.kind}`);
    expect(differences.length, differences.slice(0, 10).join("\n")).toBe(0);
    // The mock has no copy of the other actions or of the kinds no store table holds: counted, so a change is seen.
    expect(viewRows.length).toBeGreaterThan(0);
    expect(rows.length - viewRows.length).toBeGreaterThan(0);
  });
});

describe("T-PAR-02 an F-022 position row with no audience is refused (pr feedback 5, ruling 6)", () => {
  // A never-approved position is F-022's own status. The store sets its audience, so a row with none is not everyone's.
  const noAudience = { entitySet: "srih_positions", scope: "network" as Scope, sensitivity: "general" as Sensitivity, mockSeedForm: { srih_status: "never-approved" } };

  it("the hub and the mock's copy both refuse every seeded user; neither reads the missing audience as 'in it'", () => {
    const facts = factsOf(noAudience);
    expect(facts.audience).toBeUndefined();
    for (const user of key.seededHubUsers) {
      expect(decideAction(hubUserOf(user.hubUserId), "view", facts).allowed, `hub ${user.hubUserId}`).toBe(false);
      expect(isHiddenByAudience(seedStore, mockUserOf(user.hubUserId), storedRowOf(noAudience)), `mock ${user.hubUserId}`).toBe(true);
    }
  });
});
