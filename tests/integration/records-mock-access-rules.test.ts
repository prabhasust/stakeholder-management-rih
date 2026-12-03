// T056 (T-MCK-02 RS-09 and RS-10 parts; FR-026, SIM-MCK-16): the records mock's RS-09 and RS-10 as changed by F-006
// (data-model section 10). RS-09 works out each user's scopes and per-scope clearance from the persona's groups and the
// seeded settings `identity.hubGroupScopes` and `identity.hubGroupClearances`, and tests clearance on `hub-wide` records
// too. RS-10 hides the fields `access.hiddenFields` names from a user whose roles hold none of
// `access.columnProfileRoles`, not by a per-persona flag. Over HTTP, the mock's replies equal the answer key's
// recordVisibility for every seeded user. The mock is a copy of the rule: early warning only (NFR-INT-11).
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { SeededHubUserEntry } from "../../data/synthetic/seeded-users";
import { canUserSee, isColumnHiddenFrom, withSettingsAccess } from "../../mocks/record-store/access-rules";
import { columnNamesOf, columnOfCanonical, entitySetOfTable } from "../../mocks/record-store/columns";
import { listSeededUsers, type SeededHubUser } from "../../mocks/shared/persona";
import { API, startRecordsMock, type RunningRecordsMock } from "../support/records-mock-client";

interface Visibility { hubUserId: string; recordId: string; visible: boolean; emptyFields: string[] }
const key = JSON.parse(readFileSync("data/synthetic/answer-key/access-answer-key.json", "utf8")) as {
  seededHubUsers: SeededHubUserEntry[];
  accessExpectations: { recordVisibility: Visibility[] };
};
interface SeedRow { mockSeedForm: Record<string, unknown> }
const seed = JSON.parse(readFileSync("data/synthetic/seeds/sys-006.json", "utf8")) as { records: SeedRow[] };

/** One seeded setting's value, read from the records seed the mock serves. */
function seededSetting<T>(settingKey: string): T {
  const row = seed.records.find((record) => record.mockSeedForm["@srih.entitySet"] === "srih_settings" && record.mockSeedForm.srih_key === settingKey);
  return JSON.parse(String(row?.mockSeedForm.srih_value)) as T;
}

const HIDDEN_FIELDS = seededSetting<string[]>("access.hiddenFields");
const keyUser = (match: (user: SeededHubUserEntry) => boolean) => key.seededHubUsers.find(match)!;
const mockUser = (hubUserId: string): SeededHubUser => listSeededUsers().find((user) => user.personaId === hubUserId)!;

/** The column of each hidden field of one table, for example `interaction.notes` is `srih_notes` of `srih_interactions`. */
function hiddenColumnsOf(entitySet: string): string[] {
  return HIDDEN_FIELDS.flatMap((field) => {
    const [table, canonical] = field.split(".");
    return entitySetOfTable(table) === entitySet ? [columnOfCanonical(entitySet, canonical)!] : [];
  });
}

describe("T-MCK-02 RS-09 (changed): per-scope clearance from the persona's groups and the seeded settings", () => {
  const networkGeneralEngager = keyUser((user) => user.roles.join() === "engager,relationship_owner" && user.clearance.network === "general" && user.scopes.join() === "network");

  it("works out scopes, per-scope clearance and hub-wide clearance from the groups, not from the per-persona fields", () => {
    // Arrange: the persona's own fields say the opposite of what its groups give.
    const misleading: SeededHubUser = {
      ...mockUser(networkGeneralEngager.hubUserId),
      scopes: ["network", "retail-facing"], clearance: { network: "restricted", "retail-facing": "restricted" }, hubWideClearance: "restricted",
    };
    const judged = withSettingsAccess(misleading);
    expect(judged.scopes).toEqual(["network"]);
    expect(judged.clearance).toEqual({ network: "general" });
    expect(judged.hubWideClearance).toBe("general");
    expect(canUserSee(judged, "network", "sensitive")).toBe(false);
    expect(canUserSee(judged, "retail-facing", "general")).toBe(false);
  });

  it("tests clearance on hub-wide records: a role holder with no team scope reads general only", () => {
    const supportAdministrator = keyUser((user) => user.roles.join() === "support_admin");
    const judged = withSettingsAccess(mockUser(supportAdministrator.hubUserId));
    expect(judged.scopes).toEqual([]);
    expect(canUserSee(judged, "hub-wide", "general")).toBe(true);
    expect(canUserSee(judged, "hub-wide", "sensitive")).toBe(false);
  });

  it("tests clearance on hub-wide records: a user cleared to restricted in one team reads a restricted hub-wide record", () => {
    const restrictedNetworkUser = keyUser((user) => user.roles.length > 0 && user.clearance.network === "restricted" && user.scopes.join() === "network");
    const judged = withSettingsAccess(mockUser(restrictedNetworkUser.hubUserId));
    expect(judged.hubWideClearance).toBe("restricted");
    expect(canUserSee(judged, "hub-wide", "restricted")).toBe(true);
    expect(canUserSee(judged, "retail-facing", "general")).toBe(false);
  });
});

describe("T-MCK-02 RS-10 (changed): hidden fields from access.hiddenFields and access.columnProfileRoles", () => {
  const holder = keyUser((user) => user.holdsColumnProfile && user.scopes.join() === "network");
  const nonHolder = keyUser((user) => !user.holdsColumnProfile && user.roles.length > 0 && user.scopes.join() === "network");

  it("hides exactly the columns access.hiddenFields names from a user whose roles hold no column-profile role", () => {
    const judged = withSettingsAccess(mockUser(nonHolder.hubUserId));
    for (const entitySet of ["srih_interactions", "srih_assessments"]) {
      const hidden = columnNamesOf(entitySet).filter((column) => isColumnHiddenFrom(judged, entitySet, column));
      expect(hidden.sort(), entitySet).toEqual(hiddenColumnsOf(entitySet).sort());
    }
  });

  it("gives the hidden fields to a user whose roles hold a column-profile role, whatever the persona's own flag says", () => {
    const misleading: SeededHubUser = { ...mockUser(holder.hubUserId), holdsColumnProfile: false };
    const judged = withSettingsAccess(misleading);
    expect(judged.holdsColumnProfile).toBe(true);
    expect(isColumnHiddenFrom(judged, "srih_interactions", "srih_notes")).toBe(false);
  });

  it("refuses the hidden fields to a user whose roles hold none, whatever the persona's own flag says", () => {
    const misleading: SeededHubUser = { ...mockUser(nonHolder.hubUserId), holdsColumnProfile: true };
    const judged = withSettingsAccess(misleading);
    expect(judged.holdsColumnProfile).toBe(false);
    expect(isColumnHiddenFrom(judged, "srih_interactions", "srih_notes")).toBe(true);
  });

  it("hides an AI suggestion's value when the field it targets is a hidden field", () => {
    const judged = withSettingsAccess(mockUser(nonHolder.hubUserId));
    const aboutNotes = { srih_targetrecord: "interaction:5eed0003-0000-4000-8000-000000000101", srih_field: "notes" };
    const aboutSubject = { srih_targetrecord: "interaction:5eed0003-0000-4000-8000-000000000101", srih_field: "subject" };
    expect(isColumnHiddenFrom(judged, "srih_aisuggestions", "srih_suggestedvalue", aboutNotes)).toBe(true);
    expect(isColumnHiddenFrom(judged, "srih_aisuggestions", "srih_suggestedvalue", aboutSubject)).toBe(false);
  });
});

// ----- the replies of the running mock, for every seeded user -----

const ID_COLUMN_SUFFIX = "id";
const entitySets = [...new Set(seed.records.map((record) => record.mockSeedForm["@srih.entitySet"]))].filter((set): set is string => typeof set === "string");

/** Every row a user is given by the list route of every seeded table, following each next link. */
async function rowsSeenBy(running: RunningRecordsMock, hubUserId: string): Promise<Map<string, Record<string, unknown>>> {
  const seen = new Map<string, Record<string, unknown>>();
  for (const entitySet of entitySets) {
    // A table's id column is its singular name plus `id` (`srih_interactions` holds `srih_interactionid`).
    const idColumn = `${entitySet.slice(0, -1)}${ID_COLUMN_SUFFIX}`;
    let path: string | undefined = `${API}/${entitySet}?$select=${[idColumn, ...hiddenColumnsOf(entitySet)].join(",")}`;
    while (path) {
      const reply = await running.call(hubUserId, "GET", path, { headers: { Prefer: "odata.maxpagesize=100" } });
      const rows = (reply.body.value ?? []) as Array<Record<string, unknown>>;
      for (const row of rows) seen.set(String(row[idColumn]), row);
      const next = reply.body["@odata.nextLink"] as string | undefined;
      path = next ? next.slice(new URL(next).origin.length) : undefined;
    }
  }
  return seen;
}

/** The column of a canonical hidden-field name, for example `interaction.notes` is `srih_notes`. */
function columnOfField(field: string): string {
  const [table, canonical] = field.split(".");
  return columnOfCanonical(entitySetOfTable(table)!, canonical)!;
}

describe("T-MCK-02 the mock's replies equal recordVisibility for every seeded user", () => {
  let running: RunningRecordsMock;
  beforeAll(async () => { running = await startRecordsMock(); });
  afterAll(async () => { await running.close(); });

  it("lists exactly the visible records, and returns every emptyFields field as null", async () => {
    const wrong: string[] = [];
    for (const user of key.seededHubUsers) {
      const seen = await rowsSeenBy(running, user.hubUserId);
      for (const row of key.accessExpectations.recordVisibility.filter((candidate) => candidate.hubUserId === user.hubUserId)) {
        const reply = seen.get(row.recordId);
        if ((reply !== undefined) !== row.visible) wrong.push(`${user.hubUserId} ${row.recordId} visible=${row.visible}`);
        const shown = row.emptyFields.filter((field) => reply !== undefined && reply[columnOfField(field)] !== null);
        if (shown.length > 0) wrong.push(`${user.hubUserId} ${row.recordId} shows ${shown.join(",")}`);
      }
    }
    expect(wrong.length, wrong.slice(0, 10).join("\n")).toBe(0);
  }, 300_000);
});
