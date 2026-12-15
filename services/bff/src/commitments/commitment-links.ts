// F-021 T030, T070 (FR-025; data-model.md section 5): the rules for a person linked to a commitment. The door has already
// decided that the user may change the commitment; nothing here asks for a right on the link itself. Everything is read as
// the user, so a hidden person and a missing one are the same (one body, `record_not_found`).
import type { RecordFields } from "../../../../connectors/record-store/port";
import type { ConnectorFailureResult } from "../../../../connectors/shared/result";
import type { CommitmentRefusal } from "../api/commitment-problems";
import type { RegisterReader } from "../register/register-reads";
import { rolesOf } from "../risks/risk-reference";

/** What may be written, or why not: a refusal of the rules, or a store read that failed. */
export type LinkCheck = { ok: true } | { refusal: CommitmentRefusal } | { failure: ConnectorFailureResult };

const refusal = (reason: CommitmentRefusal): LinkCheck => ({ refusal: reason });

/**
 * A link made from the commitment's page, or in the new commitment's body: the person must be one the user may open,
 * and the role an active one of the person's side (stakeholder for an external person, client for an internal one).
 */
export async function checkPersonLink(reader: RegisterReader, person: string, role: string): Promise<LinkCheck> {
  const stored = await reader.readOne("person", person, ["personType"]);
  if (!stored.ok) return { failure: stored.failure };
  if (stored.value === undefined) return refusal("record_not_found");
  const roles = await rolesOf(reader);
  if (!roles.ok) return { failure: roles.failure };
  const chosen = roles.value.find((candidate) => candidate.id === role);
  if (chosen === undefined) return refusal("record_not_found");
  if (chosen.retired) return refusal("retired_value");
  if (chosen.side !== (stored.value.personType === "internal" ? "client" : "stakeholder")) return refusal("wrong_side_role");
  return { ok: true };
}

/** The fields of a new link to a commitment. No scope or level is sent: the store takes them from both ends (RS-03). */
export function linkFieldsOf(commitmentId: string, person: string, role: string, linkDate: string): RecordFields {
  // A link may point at several tables, so a write says which one.
  return { person, artefact: `commitment:${commitmentId}`, role, linkType: "mentioned", roleSource: "user", linkDate };
}
