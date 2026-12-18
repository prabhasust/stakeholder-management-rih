// F-021 T070 (FR-025; contracts/commitment-bff.openapi.yaml): adding and ending a commitment's person links. Each is decided
// by F-006 `edit` on the commitment alone, then written inside the logged change step as a change to the commitment. Ending
// archives the link; nothing is deleted. A link is stored under its person's access, so the person is checked here as the user.
import { canberraDateOf } from "../../../../packages/commitment-rules";
import { withChangeLogged } from "../access/access-logging-steps";
import { storeTableOf } from "../access/record-facts";
import { checkPersonLink, linkFieldsOf } from "../commitments/commitment-links";
import { COMMITMENT_FIELDS, isRemovedRow } from "../commitments/commitment-page";
import { personLinkOf } from "../commitments/commitment-write-input";
import type { RegisterReader } from "../register/register-reads";
import { decideOnStored, clock, keyOf, once, problem, problemOfWrite, readyReader, versionOf } from "./register-write-doors";
import { refused, refusedFor, unavailable, UUID, type CommitmentDoorCall, type CommitmentDoorOutcome, type CommitmentDoorServices } from "./commitment-door-call";
import { checkedTarget, pageAfter } from "./commitment-write-call";

/** The most active links one commitment holds (contract: 40). */
const MOST_LINKS = 40;

/** The steps both doors share: the commitment, the key, the user's right to edit it, and that it is not removed. */
async function onCommitment(
  services: CommitmentDoorServices, call: CommitmentDoorCall, change: (reader: RegisterReader, commitmentId: string) => Promise<CommitmentDoorOutcome>,
): Promise<CommitmentDoorOutcome> {
  const target = checkedTarget(call);
  if (target) return target;
  const idempotency = keyOf(call);
  if ("refusal" in idempotency) return idempotency.refusal;
  const reader = await readyReader(services, call);
  if (!reader) return unavailable;
  const id = call.route.id as string;
  const commitment = await decideOnStored(reader, call.route.operation, "edit", "commitment", id, COMMITMENT_FIELDS);
  if ("refusal" in commitment) return commitment.refusal;
  return once(services, call, idempotency.key, async () => (isRemovedRow(commitment.row) ? refusedFor("commitment_removed", "state") : change(reader, id)));
}

/** POST /api/v1/commitments/{id}/people */
export async function addCommitmentPersonLinkDoor(services: CommitmentDoorServices, call: CommitmentDoorCall): Promise<CommitmentDoorOutcome> {
  const input = personLinkOf(call.body);
  if (!input.ok) return refused(input.field);
  const { person, role } = input.value;
  return onCommitment(services, call, async (reader, id) => {
    const held = await reader.listAll("link", { where: { artefact: id }, fields: ["artefact"] });
    if (!held.ok) return problemOfWrite(reader, held.failure);
    if (held.value.rows.length >= MOST_LINKS) return refused("people");
    const checked = await checkPersonLink(reader, person, role);
    if ("failure" in checked) return problemOfWrite(reader, checked.failure);
    if ("refusal" in checked) return refusedFor(checked.refusal, "people");
    const fields = linkFieldsOf(id, person, role, canberraDateOf(clock(services)));
    const written = await withChangeLogged(reader.request, {
      operation: call.route.operation, action: "edit", storeTable: storeTableOf("commitment"), id,
      call: () => reader.request.store.createRecord("link", fields),
    });
    return written.status === "success" ? pageAfter(services, call, id, 201) : problemOfWrite(reader, written);
  });
}

/**
 * POST /api/v1/commitments/{id}/people/{linkId}/end. The link must be this commitment's, still active and visible to the user;
 * anything else is the one 404, so nothing is learned about another record. The version sent is the link's own.
 */
export async function endCommitmentPersonLinkDoor(services: CommitmentDoorServices, call: CommitmentDoorCall): Promise<CommitmentDoorOutcome> {
  const linkId = call.route.linkId;
  if (linkId === undefined || !UUID.test(linkId)) return refused("linkId");
  const version = versionOf(call);
  if (version === undefined) return refused("If-Match");
  return onCommitment(services, call, async (reader, id) => {
    const found = await reader.listAll("link", { where: { artefact: id }, fields: ["artefact"] });
    if (!found.ok) return problemOfWrite(reader, found.failure);
    const link = found.value.rows.find((row) => row.id === linkId);
    if (link === undefined) return refusedFor("not_on_this_commitment");
    // Checked before the version, so a wrong version says nothing about a link the user cannot see.
    if (String(link.version) !== version) return problem("conflict");
    const written = await withChangeLogged(reader.request, {
      operation: call.route.operation, action: "edit", storeTable: storeTableOf("commitment"), id,
      call: () => reader.request.store.archiveRecord("link", linkId, version),
    });
    return written.status === "success" ? pageAfter(services, call, id) : problemOfWrite(reader, written);
  });
}
