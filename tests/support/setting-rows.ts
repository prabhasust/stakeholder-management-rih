// Test fixture for the replay tests (pr feedback 2 item 1): changes one access setting row straight in the records
// mock, around the BFF, as tests/security/access-fail-closed-and-repair.test.ts does. A route cannot be used: the test
// needs the settings changed between a first request and its repeat, by nobody the backend is asked about.
// Synthetic data only.
import type { SeededHubUserEntry } from "../../data/synthetic/seeded-users";
import type { AccessBackend } from "./access-backend";
import { API } from "./records-mock-client";

/** One stored setting row: its id, its version and its raw text. */
export interface StoredSettingRow {
  id: string;
  etag: string;
  value: string;
}

/** The setting rows as stored, by key, read straight from the mock as the given user (an administrator). */
export async function storedSettingRows(world: AccessBackend, reader: Pick<SeededHubUserEntry, "hubUserId">): Promise<Record<string, StoredSettingRow>> {
  const reply = await world.records.call(reader.hubUserId, "GET", `${API}/srih_settings?$select=srih_settingid,srih_key,srih_value`, {
    headers: { prefer: "odata.maxpagesize=100" },
  });
  if (reply.status !== 200) throw new Error(`The setting rows could not be read: ${reply.status} ${JSON.stringify(reply.body)}`);
  const rows: Record<string, StoredSettingRow> = {};
  for (const row of reply.body.value as Array<Record<string, string>>) {
    rows[row.srih_key] = { id: row.srih_settingid, etag: row["@odata.etag"], value: row.srih_value };
  }
  return rows;
}

/** Writes a setting row's raw text in the mock as the given user. */
export async function writeSettingRow(world: AccessBackend, writer: Pick<SeededHubUserEntry, "hubUserId">, settingKey: string, text: string): Promise<void> {
  const row = (await storedSettingRows(world, writer))[settingKey];
  const reply = await world.records.call(writer.hubUserId, "PATCH", `${API}/srih_settings(${row.id})`, {
    headers: { "If-Match": row.etag }, body: { srih_value: text },
  });
  if (reply.status >= 300) throw new Error(`${settingKey} could not be written: ${reply.status} ${JSON.stringify(reply.body)}`);
}

/** Takes one role off every group mapping in identity.hubGroupRoles, so no group gives it any more. */
export async function removeRoleMapping(world: AccessBackend, writer: Pick<SeededHubUserEntry, "hubUserId">, role: string): Promise<void> {
  const rows = await storedSettingRows(world, writer);
  const mappings = JSON.parse(rows["identity.hubGroupRoles"].value) as Array<{ groupId: string; roles: string[] }>;
  const without = mappings.map((entry) => ({ ...entry, roles: entry.roles.filter((held) => held !== role) }));
  await writeSettingRow(world, writer, "identity.hubGroupRoles", JSON.stringify(without));
}
