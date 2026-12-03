// Test support (F-006): the seeded access settings and seeded users, for tests and the simulated start script that need
// a decision made from the same settings the records mock holds. Read from the generated pack, never written by hand
// (FR-019).
import { readFileSync } from "node:fs";
import { createSuccessResult } from "../../connectors/shared/result";
import type { StoredRecord } from "../../connectors/record-store/port";
import type { RoleId } from "../../packages/access-model";
import type { SettingsListStore } from "../../services/bff/src/access/access-settings-reader";

export interface SeededUserGroups {
  hubUserId: string;
  roles: RoleId[];
  groupIds: string[];
}

interface SeedSettingRow { srih_settingid: string; srih_key: string; srih_value: string }

/** The `srih_setting` rows of the records seed (sys-006), once each: the seed file holds each row in more than one form. */
export function seededSettingRecords(): StoredRecord[] {
  const rows = new Map<string, SeedSettingRow>();
  const collect = (value: unknown): void => {
    if (Array.isArray(value)) value.forEach(collect);
    else if (value !== null && typeof value === "object") {
      const row = value as Record<string, unknown>;
      if (typeof row.srih_key === "string" && typeof row.srih_value === "string") rows.set(String(row.srih_settingid), row as unknown as SeedSettingRow);
      else Object.values(row).forEach(collect);
    }
  };
  collect(JSON.parse(readFileSync("data/synthetic/seeds/sys-006.json", "utf8")));
  return [...rows.values()].map((row) => ({ id: row.srih_settingid, version: "1", key: row.srih_key, value: row.srih_value }));
}

/** A store, standing in for the caller's own read, that lists the seeded settings rows. */
export function seededSettingsStore(): SettingsListStore {
  const records = seededSettingRecords();
  return { listRecords: async () => createSuccessResult({ operation: "listRecords", value: { records } }) };
}

export function seededUsersWithGroups(): SeededUserGroups[] {
  const file = JSON.parse(readFileSync("data/synthetic/generated/seeded-hub-users.json", "utf8")) as { seededHubUsers: SeededUserGroups[] };
  return file.seededHubUsers;
}

/** The token groups of the seeded user with the lowest id who holds `role` (and, with `only`, no other role). */
export function seededGroupsOfRole(role: RoleId, only = false): string[] {
  const user = seededUsersWithGroups()
    .filter((candidate) => candidate.roles.includes(role) && (!only || candidate.roles.length === 1))
    .sort((first, second) => first.hubUserId.localeCompare(second.hubUserId))[0];
  if (!user) throw new Error(`no seeded user holds ${role}`);
  return [...user.groupIds];
}
