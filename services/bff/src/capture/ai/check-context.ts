// F-020 T044 (FR-005, FR-011, FR-025; data-model section 6): what a stored proposal's values are checked with, as the signed-in
// user. The proposal door uses it to show the values again, and confirm uses it to learn which values are shown now, so both
// ask the same question of the same data and cannot disagree about what a person was shown.
import type { StoredRecord } from "../../../../../connectors/record-store/port";
import type { ConnectorFailureResult } from "../../../../../connectors/shared/result";
import type { RegisterReader } from "../../register/register-reads";
import type { ReadResult } from "../../register/visible-organisation";
import type { ListedPeople, ProposedFields } from "../fit-to-column";
import { proposePeople } from "../people-matching";
import type { CheckContext } from "./proposal-checks";
import { chooseFields } from "./proposal-request";

/** The people F-018 matched by work email, as hub ids: all of them, and those who are internal. */
export async function sourcePeopleOf(
  reader: RegisterReader, userAddress: string, item: StoredRecord,
): Promise<ReadResult<{ matched: Set<string>; internal: Set<string> }>> {
  const fields = JSON.parse(String(item.proposedSummaryAndFields)) as ProposedFields;
  const listed = JSON.parse(String(item.proposedMatches || '{"people":[],"notListed":0}')) as ListedPeople;
  const people = await proposePeople(reader, listed.people, Date.parse(fields.occurredAt), userAddress);
  if (!people.ok) return people;
  const found = people.value.flatMap((person) => (person.personId === undefined ? [] : [{ id: person.personId.toLowerCase(), internal: person.personType === "internal" }]));
  return { ok: true, value: { matched: new Set(found.map((person) => person.id)), internal: new Set(found.filter((person) => person.internal).map((person) => person.id)) } };
}

export type CheckContextResult =
  | { kind: "ready"; check: CheckContext }
  /** The AI switch is off, or every capture field is Off: no value is shown (PC-08). */
  | { kind: "switched_off" }
  | { kind: "unavailable" }
  | { kind: "failed"; failure: ConnectorFailureResult };

/** The item must hold `proposedSummaryAndFields` and `proposedMatches`: they say who the source's people are. */
export async function checkContextOf(reader: RegisterReader, userAddress: string, item: StoredRecord): Promise<CheckContextResult> {
  const user = await reader.user();
  const choice = await chooseFields(reader.request.store, user);
  if (choice.kind === "unavailable") return { kind: "unavailable" };
  if (choice.kind === "switched_off") return { kind: "switched_off" };
  const people = await sourcePeopleOf(reader, userAddress, item);
  if (!people.ok) return { kind: "failed", failure: people.failure };
  return { kind: "ready", check: { reader, user, internalSourcePeople: people.value.internal, fieldsOn: choice.suggest } };
}
