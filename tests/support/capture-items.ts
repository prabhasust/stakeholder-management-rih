// An item a test needs that the pack does not seed: written to the records mock as its owner, general level, in their
// first team. Test code only.
import { randomUUID } from "node:crypto";
import type { SeededUser } from "../../data/synthetic/seeded-users";
import type { TableName } from "../../packages/canonical-model/types";
import type { StartedSystem } from "../helpers/started-system";
import { readerAs } from "./capture-reader";
import { captureSample } from "./capture-samples";
import type { RegisterStoreHarness } from "./register-store-harness";

export async function newItemFor(system: StartedSystem, user: SeededUser, fields: Record<string, unknown>): Promise<string> {
  const reader = readerAs({ running: system.recordsMock } as unknown as RegisterStoreHarness, user);
  const itemId = randomUUID();
  const kept = {
    origin: "saved", title: "Synthetic item", interactionType: null, occurredAt: "2026-12-01T00:00:00.000Z", endsAt: null,
    attachments: [], filesNotListed: 0, storedMarks: [],
  };
  const item = {
    ...captureSample["capture-item"](user.hubUserId), scope: user.scopes[0], proposedSummaryAndFields: JSON.stringify(kept), ...fields,
  };
  const created = await reader.request.store.createRecord("capture-item" as TableName, item, itemId);
  if (created.status !== "success") throw new Error(`The item was not made: ${created.error.category}`);
  return itemId;
}
