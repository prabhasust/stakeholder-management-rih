// "Already recorded" (FR-020; data-model §7; ADR-F018-06). A colleague who attended the same meeting, or got the same
// email, may have confirmed it first. The interaction they made keeps the source's shared identity, so it is found by
// that. It is read as this user: an interaction they may not open is not returned, and nothing here can say it exists.
import type { StoredRecord } from "../../../../connectors/record-store/port";
import type { ConnectorResult } from "../../../../connectors/shared/result";
import { isRemoved } from "../interactions/interaction-view";
import { hubUserNamesOf } from "../register/register-facts";
import type { RegisterReader } from "../register/register-reads";
import type { HubUserRef } from "../register/register-views";
import type { ReadResult } from "../register/visible-organisation";
import type { CaptureAccess } from "./capture-access";
import { withCaptureChangeRecorded, type CaptureRecording } from "./capture-logging";
import { ownRateRecords } from "./capture-records";
import { EMPTIED_VALUES } from "./inbox-items";

const INTERACTION_FIELDS = ["status", "state", "removal", "responsiblePerson", "subject", "occurredAt"];

/** The confirmed interactions of this email or meeting that the user may open. */
export async function recordedInteractions(reader: RegisterReader, sharedIdentity: string): Promise<ReadResult<StoredRecord[]>> {
  const found = await reader.listAll("interaction", { where: { sharedIdentity }, fields: INTERACTION_FIELDS });
  if (!found.ok) return found;
  return { ok: true, value: found.value.rows.filter((row) => row.status === "confirmed" && !isRemoved(row)) };
}

/** The contract's AlreadyRecorded, with the interaction's row for the caller that shows it. */
export interface Recorded {
  /** `closed`: it already links everyone in the item. `needs_owner`: only its owner can add who is missing. */
  kind: "closed" | "needs_owner";
  interaction: StoredRecord;
  owner: HubUserRef;
}

/** The first of the interactions that links every one of these people, if any does. */
async function linkingEveryone(
  reader: RegisterReader, interactions: readonly StoredRecord[], personIds: readonly string[],
): Promise<ReadResult<StoredRecord | undefined>> {
  const links = await reader.listIn("link", "artefact", interactions.map((row) => row.id), { fields: ["artefact", "person"] });
  if (!links.ok) return links;
  const linksEveryone = (interaction: StoredRecord) => {
    const linked = new Set(links.value.filter((link) => link.artefact === interaction.id).map((link) => link.person));
    return personIds.every((personId) => linked.has(personId));
  };
  return { ok: true, value: interactions.find(linksEveryone) };
}

/**
 * Closes an item whose source is already recorded with everyone on it: it points to that interaction, keeps none of its
 * values, and its meeting counts as confirmed in the capture rate (FR-020, FR-027, FR-043). The interaction itself is
 * not touched.
 */
export async function closeAsRecorded(
  recording: CaptureRecording, item: StoredRecord, interactionId: string,
): Promise<ConnectorResult<unknown>> {
  const { reader } = recording;
  const rates = await ownRateRecords(reader.request, { where: { captureItem: item.id }, fields: ["confirmed"], pageSize: 1 });
  if (rates.status === "failure") return rates;
  const [rate] = rates.value.records;
  const changes = { status: "confirmed", interaction: interactionId, ...EMPTIED_VALUES };

  return withCaptureChangeRecorded<unknown>(recording, {
    step: "closed", action: "edit", itemId: item.id, scope: String(item.scope),
    sensitivity: item.sensitivity as CaptureAccess["sensitivity"],
    call: () => {
      if (!rate) return reader.request.store.updateRecord("capture-item", item.id, item.version, changes);
      return reader.applyChangeSet([
        { action: "update", table: "capture-item", id: item.id, version: item.version, changes },
        { action: "update", table: "capture-rate", id: rate.id, version: rate.version, changes: { confirmed: true } },
      ]);
    },
  });
}

/**
 * Whether the item's source is already recorded, as far as this user may know.
 * @param matchedPeople the register ids of the people the item's review matched
 */
export async function findRecorded(
  reader: RegisterReader, sharedIdentity: string, matchedPeople: readonly string[],
): Promise<ReadResult<Recorded | undefined>> {
  const found = await recordedInteractions(reader, sharedIdentity);
  if (!found.ok) return found;
  if (found.value.length === 0) return { ok: true, value: undefined };
  const complete = await linkingEveryone(reader, found.value, matchedPeople);
  if (!complete.ok) return complete;

  const interaction = complete.value ?? found.value[0];
  const ownerId = String(interaction.responsiblePerson);
  const names = await hubUserNamesOf(reader, [ownerId]);
  if (!names.ok) return names;
  return { ok: true, value: { kind: complete.value ? "closed" : "needs_owner", interaction, owner: names.value(ownerId) } };
}
