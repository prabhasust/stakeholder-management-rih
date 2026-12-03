// T026 (T-GEN-02; FR-019, FR-033; tasks feedback 5 item 1, feedback 6 item 1): the six F-005 ids SEED-USER-001 to
// -006 stay as alias ids. Each resolves to exactly one seeded hub user that matches its profile, the six to six
// distinct users. The mock finds a user by alias or by hub user id alike, and refuses any other id.
import { readFileSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import {
  AliasNotMatched, resolveSeededUserAliases, type SeededHubUserEntry,
} from "../../data/synthetic/derive-seeded-hub-users";
import { SEEDED_USER_ALIAS_PROFILES, matchesAliasProfile, type AliasProfile } from "../../data/synthetic/seeded-user-aliases";
import { resolveSeededUserId } from "../../data/synthetic/seeded-users";
import { findSeededUser } from "../../mocks/shared/persona";
import { MockRunManager } from "../../mocks/shared/run-manager";
import { loadRecordsSeed } from "../support/records-fixtures";
import { API, startRecordsMock, type RunningRecordsMock } from "../support/records-mock-client";

const users = () => (JSON.parse(readFileSync("data/synthetic/generated/seeded-hub-users.json", "utf8")) as { seededHubUsers: SeededHubUserEntry[] }).seededHubUsers;
const aliasRows = () => JSON.parse(readFileSync("data/synthetic/generated/seeded-user-aliases.json", "utf8")) as Array<{ aliasId: string; hubUserId: string }>;
const ALIAS_IDS = ["SEED-USER-001", "SEED-USER-002", "SEED-USER-003", "SEED-USER-004", "SEED-USER-005", "SEED-USER-006"];

describe("T-GEN-02 the alias table", () => {
  it("has six rows, one per alias, naming six distinct seeded hub users", () => {
    const rows = aliasRows();
    expect(rows.map((row) => row.aliasId)).toEqual(ALIAS_IDS);
    expect(new Set(rows.map((row) => row.hubUserId)).size).toBe(6);
    const ids = new Set(users().map((user) => user.hubUserId));
    for (const row of rows) expect(ids.has(row.hubUserId), row.aliasId).toBe(true);
  });

  it("resolves each alias to a user matching its profile: the profile's role, scopes, per-scope clearance, hub-wide clearance and column profile", () => {
    for (const row of aliasRows()) {
      const profile = SEEDED_USER_ALIAS_PROFILES.find((candidate) => candidate.aliasId === row.aliasId) as AliasProfile;
      const user = users().find((candidate) => candidate.hubUserId === row.hubUserId) as SeededHubUserEntry;
      expect(matchesAliasProfile(user, profile), row.aliasId).toBe(true);
      expect(user.roles, row.aliasId).toContain(profile.role);
    }
  });

  it("is what the generator resolves: the lowest matching hub user id for each profile", () => {
    expect(resolveSeededUserAliases(users())).toEqual(aliasRows());
  });

  // pr feedback 1 item A: 005 is the network approver, a single-role SIM 6.2 account, so no account needs an extra group.
  it("gives SEED-USER-005 (approver) and SEED-USER-006 (support_admin) no column profile", () => {
    const of = (aliasId: string) => SEEDED_USER_ALIAS_PROFILES.find((profile) => profile.aliasId === aliasId)!;
    expect(of("SEED-USER-005")).toMatchObject({ role: "approver", scopes: ["network"], holdsColumnProfile: false });
    expect(of("SEED-USER-006")).toMatchObject({ role: "support_admin", scopes: [], hubWideClearance: "general", holdsColumnProfile: false });
  });

  it("fails naming an alias whose profile no seeded user matches, and does not relax the profile", () => {
    const fixture: AliasProfile = { aliasId: "SEED-USER-777", role: "approver", scopes: ["retail-facing"], clearance: { "retail-facing": "restricted" }, hubWideClearance: "restricted", holdsColumnProfile: true };
    expect(() => resolveSeededUserAliases(users(), [fixture])).toThrow(AliasNotMatched);
    expect(() => resolveSeededUserAliases(users(), [fixture])).toThrow(/SEED-USER-777/);
  });
});

describe("T-GEN-02 the mock finds a user by alias or hub user id", () => {
  it("returns the same user for an alias and for its hub user id", () => {
    for (const row of aliasRows()) {
      expect(resolveSeededUserId(row.aliasId), row.aliasId).toBe(row.hubUserId);
      expect(resolveSeededUserId(row.hubUserId), row.aliasId).toBe(row.hubUserId);
      expect(findSeededUser(row.aliasId), row.aliasId).toEqual(findSeededUser(row.hubUserId));
      expect(findSeededUser(row.aliasId)?.personaId, row.aliasId).toBe(row.hubUserId);
    }
  });

  it("finds nothing for an id that is neither, and a run for it is refused", () => {
    expect(resolveSeededUserId("SEED-USER-999")).toBeUndefined();
    expect(findSeededUser("SEED-USER-999")).toBeUndefined();
    expect(findSeededUser("MOCK-NOT-IN-THE-CAST")).toBeUndefined();
    expect(() => new MockRunManager().create("SEED-USER-999", { seedName: "sys-006", records: [] } as never)).toThrow("Unknown synthetic persona");
  });
});

describe("T-GEN-02 a call by alias reads what a call by hub user id reads", () => {
  let running: RunningRecordsMock;
  beforeAll(async () => { running = await startRecordsMock(); });
  afterAll(async () => { await running.close(); });

  it("gives the same reply for one network and one retail-facing record", async () => {
    const seed = loadRecordsSeed();
    const interactions = seed.records.filter((record) => record.mockSeedForm["@srih.entitySet"] === "srih_interactions");
    const network = interactions.find((record) => record.scope === "network" && record.sensitivity === "general")!;
    const retail = interactions.find((record) => record.scope === "retail-facing" && record.sensitivity === "general")!;
    const alias = "SEED-USER-004";
    const hubUserId = resolveSeededUserId(alias) as string;
    for (const record of [network, retail]) {
      const path = `${API}/srih_interactions(${String(record.mockSeedForm.srih_interactionid)})?$select=srih_interactionid,srih_subject`;
      const byAlias = await running.call(alias, "GET", path);
      const byId = await running.call(hubUserId, "GET", path);
      expect(byAlias.status, record.itemId).toBe(200);
      expect(byId.status, record.itemId).toBe(byAlias.status);
      expect(byId.body, record.itemId).toEqual(byAlias.body);
    }
  });
});
