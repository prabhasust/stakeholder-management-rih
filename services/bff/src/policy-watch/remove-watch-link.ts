// F-045 T062 (FR-008, US2-6, FS-POS-02; contracts/policy-watch-bff.openapi.yaml `removeWatchLink`): a Q4 user removes a watch link. Removal
// archives the row and never deletes it; the watch item stays. The version in `If-Match` is the link's (412 `conflict` when it moved).
//   - A link that is not of this item, or that the caller may not see, or that does not exist, is the same 404.
//   - A link already removed is 200 with no change and no entry; an issue link also needs F-006's `edit` on the issue.
import type { StoredRecord } from "../../../../connectors/record-store/port";
import type { TableName } from "../../../../packages/canonical-model/types";
import type { RegisterDoorOutcome } from "../api/register-door-call";
import { decideOnStored, keyOf, problem, problemOfWrite, readyReader, refused, unavailable, versionOf } from "../api/register-write-doors";
import type { RegisterReader } from "../register/register-reads";
import { decideWatchChange } from "./access";
import { writeWatchChange } from "./audit";
import { watchItemPage } from "./get-watch-item";
import { decideAgainAfterFirst, servedOnce } from "./idempotency";
import type { PolicyWatchDoorCall, PolicyWatchDoorServices } from "./routes";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ITEM_FIELDS = ["kind", "title", "organisationName", "sensitivity"];

interface FoundLink { table: Extract<TableName, "link" | "watch-item-issue">; row: StoredRecord; issue?: string }

/** The link row of this item with this id, archived or not: a person link first, then an issue link. */
async function findLink(reader: RegisterReader, itemId: string, linkId: string) {
  const people = await reader.listIn("link", "id", [linkId], { fields: ["artefact", "person", "state"], includeArchived: true }, { artefactsAreCommitmentIds: true });
  if (!people.ok) return people;
  const person = people.value.find((row) => row.artefact === itemId);
  if (person !== undefined) return { ok: true as const, found: { table: "link", row: person } satisfies FoundLink };
  const issues = await reader.listIn("watch-item-issue", "id", [linkId], { fields: ["watchItem", "issue", "state"], includeArchived: true });
  if (!issues.ok) return issues;
  const issue = issues.value.find((row) => row.watchItem === itemId);
  return { ok: true as const, found: issue === undefined ? undefined : ({ table: "watch-item-issue", row: issue, issue: String(issue.issue) } satisfies FoundLink) };
}

export async function removeWatchLinkDoor(services: PolicyWatchDoorServices, call: PolicyWatchDoorCall): Promise<RegisterDoorOutcome> {
  const itemId = (call.route.id ?? "").toLowerCase();
  const linkId = (call.route.linkId ?? "").toLowerCase();
  if (!UUID.test(itemId)) return refused("id");
  if (!UUID.test(linkId)) return refused("linkId");
  for (const parameter of call.query.keys()) return refused(parameter.slice(0, 60));
  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  // The entry of a removal is the change itself, so the reads are not logged one by one (data-model section 7).
  reader.request.gathered = [];

  const decideNow = async (): Promise<RegisterDoorOutcome | undefined> => {
    const decided = await decideWatchChange(reader, "removeWatchLink", itemId, [...ITEM_FIELDS]);
    return "refusal" in decided ? decided.refusal : undefined;
  };
  const refusal = await decideNow();
  if (refusal) return refusal;
  const idempotency = keyOf(call);
  if ("refusal" in idempotency) return idempotency.refusal;
  const version = versionOf(call);
  if (version === undefined) return refused("If-Match");

  return servedOnce(services, call, idempotency.key, decideAgainAfterFirst(decideNow), async () => {
    const located = await findLink(reader, itemId, linkId);
    if (!located.ok) return problemOfWrite(reader, located.failure);
    if (located.found === undefined) return problem("not_found");
    const { table, row, issue } = located.found;
    const page = async () => {
      const after = await watchItemPage(services, reader, itemId);
      return after.kind === "ok" ? after : problem("outcome_unknown");
    };
    if (row.state === "archived") return page();
    if (String(row.version) !== version) return problem("conflict");
    if (issue !== undefined) {
      const decided = await decideOnStored(reader, "removeWatchLink", "edit", "issue", issue, ["title"]);
      if ("refusal" in decided) return decided.refusal;
    }
    const removed = await writeWatchChange(reader.request, "watchLinkRemoved", linkId, () => reader.request.store.updateRecord(table, linkId, version, { state: "archived" }));
    if (removed.status === "failure") return problemOfWrite(reader, removed);
    return page();
  });
}
