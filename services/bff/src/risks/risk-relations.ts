// F-023 T075 (FR-015, FR-016; data-model.md sections 1.2 and 5): the rules for a person link and for a relation to an
// issue or interaction. The door has already decided that the user may change the risk; nothing here asks for a right
// on the link or relation itself. Everything is read as the user, so a hidden record and a missing one are the same.
import type { RecordFields, StoredRecord } from "../../../../connectors/record-store/port";
import type { ConnectorFailureResult } from "../../../../connectors/shared/result";
import type { RiskRefusal } from "../api/risk-problems";
import { isRemoved } from "../interactions/interaction-view";
import type { RegisterReader } from "../register/register-reads";
import type { ReadResult } from "../register/visible-organisation";
import { rolesOf } from "./risk-reference";

/** What may be written, or why not: a refusal of the rules, or a store read that failed. */
export type RelationCheck =
  | { fields: RecordFields }
  | { refusal: RiskRefusal; field: string }
  | { failure: ConnectorFailureResult };

const refusal = (reason: RiskRefusal, field: string): RelationCheck => ({ refusal: reason, field });

/** A link made by a user from the risk's page: the person is mentioned on the risk, in one role. */
export async function newPersonLink(reader: RegisterReader, riskId: string, person: string, role: string, today: string): Promise<RelationCheck> {
  const stored = await reader.readOne("person", person, ["personType"]);
  if (!stored.ok) return { failure: stored.failure };
  if (stored.value === undefined) return refusal("record_not_found", "person");
  const roles = await rolesOf(reader);
  if (!roles.ok) return { failure: roles.failure };
  const chosen = roles.value.find((candidate) => candidate.id === role);
  if (chosen === undefined || chosen.retired) return refusal("retired_value", "role");
  if (chosen.side !== (stored.value.personType === "internal" ? "client" : "stakeholder")) return refusal("wrong_side_role", "role");
  const existing = await reader.listAll("link", { where: { artefact: riskId, person, role }, fields: ["artefact"] });
  if (!existing.ok) return { failure: existing.failure };
  if (existing.value.rows.length > 0) return refusal("already_related", "link");
  // A link may point at several tables, so a write says which one.
  return { fields: { person, artefact: `risk:${riskId}`, role, linkType: "mentioned", roleSource: "user", linkDate: today } };
}

/**
 * The issue or interaction at the other end of a relation, as the user may open it, or undefined. The store still
 * returns a removed interaction by its id, but F-016 FR-035 says nobody opens one, so it counts as not there.
 */
export async function openableRelated(
  reader: RegisterReader, table: "issue" | "interaction", record: string,
): Promise<ReadResult<StoredRecord | undefined>> {
  const stored = await reader.readOne(table, record, ["status", "state"]);
  if (!stored.ok || stored.value === undefined) return stored;
  return table === "interaction" && isRemoved(stored.value) ? { ok: true, value: undefined } : stored;
}

export async function newRelation(reader: RegisterReader, riskId: string, table: "issue" | "interaction", record: string): Promise<RelationCheck> {
  const stored = await openableRelated(reader, table, record);
  if (!stored.ok) return { failure: stored.failure };
  if (stored.value === undefined) return refusal("record_not_found", "record");
  const relatedTable = `srih_${table}`;
  const existing = await reader.listAll("risk-relation", { where: { risk: riskId, relatedRecord: record }, fields: ["risk"] });
  if (!existing.ok) return { failure: existing.failure };
  if (existing.value.rows.length > 0) return refusal("already_related", "relation");
  return { fields: { risk: riskId, relatedTable, relatedRecord: record } };
}
