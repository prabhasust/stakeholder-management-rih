// T094 (FR-033, FR-035; T-ROLE-02, DEC-F006-09): one list of role identifiers everywhere, and the background
// service's door. Every role name the pack, the access answer key, the seeded settings rows and the seeded users carry
// must be one of the nine ids of contracts/role-identifiers.json; F-008's old placeholder `ust_support_admin` and any
// other placeholder must not appear. F-043's door list gains `background-service` for access.denied events only: the
// seven doors the probe attacks are unchanged.
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { DOORS, EVENT_ONLY_DOORS } from "../../mocks/ring-fence-probe/door-registry";

const ROLE_IDENTIFIERS = JSON.parse(readFileSync("specs/006-access-model/contracts/role-identifiers.json", "utf8")) as {
  roles: Array<{ id: string }>;
};
const KNOWN_ROLES = new Set(ROLE_IDENTIFIERS.roles.map((role) => role.id));

/** The files whose role names are checked, and why each is read. */
const SOURCES = {
  pack: ["data/synthetic/generated/pack.json", "data/synthetic/generated/pack-additions.json"],
  answerKey: ["data/synthetic/answer-key/access-answer-key.json"],
  seededUsers: ["data/synthetic/generated/seeded-hub-users.json"],
  settingsRows: ["data/synthetic/seeds/sys-006.json"],
};

const readJson = (path: string): unknown => JSON.parse(readFileSync(path, "utf8"));

/** Every string held under a property named `roles` (an array) or `role` anywhere in the value. */
function roleNamesIn(value: unknown, found: string[] = []): string[] {
  if (Array.isArray(value)) {
    for (const item of value) roleNamesIn(item, found);
  } else if (value !== null && typeof value === "object") {
    for (const [key, field] of Object.entries(value)) {
      if (key === "roles" && Array.isArray(field)) found.push(...field.filter((role): role is string => typeof role === "string"));
      else if (key === "role" && typeof field === "string") found.push(field);
      else roleNamesIn(field, found);
    }
  }
  return found;
}

/** The role names the two role-carrying settings rows hold: the group-to-role mapping and the column profile roles. */
function settingsRowRoleNames(): string[] {
  const rows: Array<{ srih_key: string; srih_value: string }> = [];
  const collect = (value: unknown): void => {
    if (Array.isArray(value)) value.forEach(collect);
    else if (value !== null && typeof value === "object") {
      const row = value as Record<string, unknown>;
      if (typeof row.srih_key === "string" && typeof row.srih_value === "string") rows.push(row as { srih_key: string; srih_value: string });
      else Object.values(row).forEach(collect);
    }
  };
  collect(readJson(SOURCES.settingsRows[0]));
  const mapping = rows.find((row) => row.srih_key === "identity.hubGroupRoles");
  const columnProfile = rows.find((row) => row.srih_key === "access.columnProfileRoles");
  expect(mapping, "the seed holds identity.hubGroupRoles").toBeDefined();
  expect(columnProfile, "the seed holds access.columnProfileRoles").toBeDefined();
  return [...roleNamesIn(JSON.parse(mapping!.srih_value)), ...(JSON.parse(columnProfile!.srih_value) as string[])];
}

/**
 * The security roles the pack holds: F-008's eight staff accounts name theirs in `persona`. The pack's `role` fields
 * are a stakeholder's role on an interaction link (decision D2), a different vocabulary, so they are not read here.
 */
function packSecurityRoleNames(): string[] {
  const found: string[] = [];
  const collect = (value: unknown): void => {
    if (Array.isArray(value)) value.forEach(collect);
    else if (value !== null && typeof value === "object") {
      for (const [key, field] of Object.entries(value)) {
        if (key === "persona" && typeof field === "string") found.push(field);
        else collect(field);
      }
    }
  };
  collect(readJson("data/synthetic/generated/pack-additions.json"));
  return found;
}

describe("T-ROLE-02 every role name is on role-identifiers.json (FR-033)", () => {
  it("the pack's staff accounts use only the nine role ids", () => {
    const names = packSecurityRoleNames();
    expect(names).toHaveLength(8);
    expect([...new Set(names.filter((role) => !KNOWN_ROLES.has(role)))]).toEqual([]);
  });

  it.each([["answer key", SOURCES.answerKey], ["seeded users", SOURCES.seededUsers]])("the %s uses only the nine role ids", (_name, paths) => {
    const names = paths.flatMap((path) => roleNamesIn(readJson(path)));
    const unknown = [...new Set(names.filter((role) => !KNOWN_ROLES.has(role)))];
    expect(unknown).toEqual([]);
  });

  it("the seeded users and the answer key name roles at all (a refusal of an empty check)", () => {
    expect(roleNamesIn(readJson(SOURCES.seededUsers[0])).length).toBeGreaterThan(0);
    expect(roleNamesIn(readJson(SOURCES.answerKey[0])).length).toBeGreaterThan(0);
  });

  it("the seeded settings rows map groups only to the nine role ids", () => {
    const names = settingsRowRoleNames();
    expect(names.length).toBeGreaterThan(0);
    expect(names.filter((role) => !KNOWN_ROLES.has(role))).toEqual([]);
  });

  it("the check refuses a role outside the list (fixture)", () => {
    const fixture = { seededHubUsers: [{ roles: ["engager", "ust_support_admin"] }] };
    expect(roleNamesIn(fixture).filter((role) => !KNOWN_ROLES.has(role))).toEqual(["ust_support_admin"]);
  });

  it("no file names ust_support_admin or a placeholder role", () => {
    for (const path of Object.values(SOURCES).flat()) {
      const text = readFileSync(path, "utf8");
      expect(text, path).not.toMatch(/ust_support_admin|PLACEHOLDER_ROLE|<role>|TODO-ROLE/);
    }
  });
});

describe("DEC-F006-09 the background service's door (FR-035)", () => {
  it("background-service is a door id an access.denied event may name", () => {
    expect(EVENT_ONLY_DOORS).toContain("background-service");
  });

  it("the probe's seven doors are unchanged, and background-service is not probed", () => {
    expect([...DOORS].sort()).toEqual([
      "assistant", "backend-for-frontend", "connector-endpoints", "document-links",
      "records-interface", "reports", "webhook-entry-point",
    ]);
    expect(DOORS).not.toContain("background-service");
  });
});
