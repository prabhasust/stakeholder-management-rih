// F-045 T062 (FR-005, FR-008, BRU-10; contracts/policy-watch-bff.openapi.yaml `linkWatchItem`): a Q4 user links a person (with one Stakeholder-side
// role) or an Open or Closed issue to a watch item by hand.
//   1 sight and the Q4 right first (404, then 403 logged), then the headers and body (400 naming the field);
//   2 the target is read as the caller and must be in the item's scope: a hidden, missing or other-scope target is the same 400 naming
//     `person` or `issue` (FS-ACC-04, US2-4), and an issue also needs F-006's `edit` on it;
//   3 a pair that is already linked changes nothing and is 200; otherwise one create with one `watchLinkMade` entry;
//   4 the page after the change is the answer. A hand link is allowed even after the same pair was rejected as a suggestion.
import type { RecordFields } from "../../../../connectors/record-store/port";
import { canberraDateOf } from "../../../../packages/commitment-rules";
import type { RegisterDoorOutcome } from "../api/register-door-call";
import { idFromKey, type Send } from "../api/interaction-retries";
import { decideOnStored, keyOf, problem, problemOfWrite, readyReader, refused, unavailable } from "../api/register-write-doors";
import { checkPersonLink } from "../commitments/commitment-links";
import type { RegisterReader } from "../register/register-reads";
import { decideWatchChange } from "./access";
import { writeWatchChange } from "./audit";
import { watchItemPage } from "./get-watch-item";
import { decideAgainAfterFirst, servedOnce } from "./idempotency";
import type { PolicyWatchDoorCall, PolicyWatchDoorServices } from "./routes";
import { watchLinkOf, type WatchLinkInput } from "./watch-input";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ITEM_FIELDS = ["kind", "title", "organisationName", "sensitivity"];
/** A link's artefact is only ever compared with the id of this watch item, so F-006's draft-interaction read of it is not needed. */
const ARTEFACT_IS_AN_ID = { artefactsAreCommitmentIds: true };

/** The refusal for a target that cannot be linked: one body for hidden, missing and other-scope (so a caller learns nothing). */
const targetNotFound = (input: WatchLinkInput): RegisterDoorOutcome => refused(input.kind === "person" ? "person" : "issue");

/** The link of this item and target that is active now, if any. */
async function activeLinkOf(reader: RegisterReader, itemId: string, input: WatchLinkInput) {
  if (input.kind === "person") {
    const read = await reader.listAll("link", { where: { artefact: itemId, person: input.person }, fields: ["person", "role"] }, undefined, ARTEFACT_IS_AN_ID);
    return read.ok ? { ok: true as const, found: read.value.rows.some((row) => row.role === input.role) } : read;
  }
  const read = await reader.listAll("watch-item-issue", { where: { watchItem: itemId, issue: input.issue }, fields: ["issue"] });
  return read.ok ? { ok: true as const, found: read.value.rows.length > 0 } : read;
}

/** The target's own checks; the refusal to answer with, or undefined when the item may be linked to it. */
async function targetProblem(reader: RegisterReader, input: WatchLinkInput, itemScope: string): Promise<RegisterDoorOutcome | undefined> {
  if (input.kind === "issue") {
    const read = await reader.readOne("issue", input.issue, ["title"]);
    if (!read.ok) return problemOfWrite(reader, read.failure);
    if (read.value === undefined || read.value.scope !== itemScope) return targetNotFound(input);
    const decided = await decideOnStored(reader, "linkWatchItem", "edit", "issue", input.issue, ["title"]);
    return "refusal" in decided ? decided.refusal : undefined;
  }
  const read = await reader.readOne("person", input.person, ["personType"]);
  if (!read.ok) return problemOfWrite(reader, read.failure);
  if (read.value === undefined || read.value.scope !== itemScope) return targetNotFound(input);
  const checked = await checkPersonLink(reader, input.person, input.role);
  if ("failure" in checked) return problemOfWrite(reader, checked.failure);
  if (!("refusal" in checked)) return undefined;
  if (checked.refusal === "wrong_side_role") return { kind: "problem", problem: { kind: "refused", reason: "role_side_mismatch" } };
  return checked.refusal === "retired_value" ? refused("role") : refused("role");
}

export async function linkWatchItemDoor(services: PolicyWatchDoorServices, call: PolicyWatchDoorCall): Promise<RegisterDoorOutcome> {
  const itemId = (call.route.id ?? "").toLowerCase();
  if (!UUID.test(itemId)) return refused("id");
  for (const parameter of call.query.keys()) return refused(parameter.slice(0, 60));
  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  // The entry of a hand link is the change itself, so the reads are not logged one by one (data-model section 7).
  reader.request.gathered = [];

  const decideNow = async (): Promise<RegisterDoorOutcome | undefined> => {
    const decided = await decideWatchChange(reader, "linkWatchItem", itemId, [...ITEM_FIELDS]);
    return "refusal" in decided ? decided.refusal : undefined;
  };
  const decided = await decideWatchChange(reader, "linkWatchItem", itemId, [...ITEM_FIELDS]);
  if ("refusal" in decided) return decided.refusal;
  const idempotency = keyOf(call);
  if ("refusal" in idempotency) return idempotency.refusal;
  const input = watchLinkOf(call.body);
  if (!input.ok) return refused(input.field);

  const send: Send = { claims: call.claims, operation: call.route.operation, id: itemId, key: idempotency.key };
  const itemScope = String(decided.row.scope ?? "");
  return servedOnce(services, call, idempotency.key, decideAgainAfterFirst(decideNow), async () => {
    const refusedTarget = await targetProblem(reader, input.value, itemScope);
    if (refusedTarget) return refusedTarget;
    const existing = await activeLinkOf(reader, itemId, input.value);
    if (!existing.ok) return problemOfWrite(reader, existing.failure);
    if (!existing.found) {
      const today = canberraDateOf((services.now ?? (() => new Date()))());
      const table = input.value.kind === "person" ? "link" : "watch-item-issue";
      const fields: RecordFields = input.value.kind === "person"
        ? { person: input.value.person, artefact: `watch-item:${itemId}`, role: input.value.role, linkType: "mentioned", roleSource: "user", linkDate: today }
        : { watchItem: itemId, issue: input.value.issue, linkSource: "by_hand" };
      const part = input.value.kind === "person" ? `link person ${input.value.person} ${input.value.role}` : `link issue ${input.value.issue}`;
      const made = await writeWatchChange(reader.request, "watchLinkMade", undefined, () => reader.request.store.createRecord(table, fields, idFromKey(send, part)));
      if (made.status === "failure") return problemOfWrite(reader, made);
    }
    const page = await watchItemPage(services, reader, itemId);
    return page.kind === "ok" ? page : problem("outcome_unknown");
  });
}
