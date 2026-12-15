// F-027: takes a fixed viewer's rights away between a first request and its repeat. The role mapping is changed straight
// in the records mock, so no backend request makes the change, and is put back afterwards. Synthetic data only.
import { FIXED_VIEWERS, type ViewerKey } from "../../data/synthetic/reports-answer-key";
import type { AccessBackend } from "../support/access-backend";
import { seededUsersWithGroups } from "../support/seeded-access-settings";
import { storedSettingRows, writeSettingRow } from "../support/setting-rows";
import { sendRequest } from "./identity-mock-harness";
import type { ReportsSystem } from "./reports-system";

const ROLE_MAPPING = "identity.hubGroupRoles";

/** The records mock as `storedSettingRows` and `writeSettingRow` call it. */
function recordsOf({ system }: ReportsSystem): AccessBackend {
  const { baseUrl, run, certificatePem } = system.recordsMock;
  const call = async (userId: string, method: string, path: string, options: { body?: unknown; headers?: Record<string, string> } = {}) => {
    const reply = await sendRequest(Buffer.from(certificatePem), `${baseUrl}${path}`, {
      method,
      headers: { authorization: `Bearer ${run.tokens[userId]}`, "content-type": "application/json", ...options.headers },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    });
    return { status: reply.status, body: reply.status === 204 ? undefined : reply.json() };
  };
  return { records: { call } } as unknown as AccessBackend;
}

/** Runs the steps while no group of the viewer gives any role: the viewer's next request is decided without them. */
export async function withRolesRemoved(hub: ReportsSystem, viewer: ViewerKey, steps: () => Promise<void>): Promise<void> {
  const users = seededUsersWithGroups();
  const administrator = users.find((user) => user.roles.includes("hub_administrator"))!;
  const { groupIds } = users.find((user) => user.hubUserId === FIXED_VIEWERS[viewer])!;
  const world = recordsOf(hub);

  const before = (await storedSettingRows(world, administrator))[ROLE_MAPPING].value;
  const mappings = JSON.parse(before) as Array<{ groupId: string; roles: string[] }>;
  const without = mappings.map((entry) => (groupIds.includes(entry.groupId) ? { ...entry, roles: [] } : entry));
  await writeSettingRow(world, administrator, ROLE_MAPPING, JSON.stringify(without));
  try {
    await steps();
  } finally {
    await writeSettingRow(world, administrator, ROLE_MAPPING, before);
  }
}
