// F-021 T076 (FR-031; contracts/commitment-bff.openapi.yaml getMyCommitmentsSummary): what Home says about the signed-in
// user's own commitments. Only the user's own open commitments that F-006 lets them open are counted, so a hidden commitment
// changes no number. A user whose roles hold no view right on commitments gets `mayOpenList: false` and zeros, so Home draws
// nothing about commitments, and that is not a refusal.
import type { StoredRecord } from "../../../../connectors/record-store/port";
import { decideAction, type UserAccess } from "../../../../packages/access-model";
import { dueState, dueThisWeek } from "../../../../packages/commitment-rules";
import { factsOf } from "../access/record-facts";
import type { RegisterReader } from "../register/register-reads";
import type { ReadResult } from "../register/visible-organisation";
import { dueFactsOf, commitmentRowsOf, type CommitmentRow } from "./commitment-page";
import { inListOrder, matchingCommitments } from "./commitment-lists";

export interface MyCommitmentsSummary { mayOpenList: boolean; dueThisWeek: number; dueSoon: CommitmentRow[]; dueSoonTotal: number }

/** The card shows this many rows (the contract's maxItems). */
const CARD_ROWS = 5;
const NOTHING: MyCommitmentsSummary = { mayOpenList: false, dueThisWeek: 0, dueSoon: [], dueSoonTotal: 0 };

/** Whether the user's role may view a commitment in any scope they hold: F-006's decision on the lowest level of each. */
export function mayViewCommitments(user: UserAccess): boolean {
  return user.scopes.some((scope) => decideAction(user, "view", factsOf("commitment", { scope, sensitivity: "general", status: "open", responsiblePerson: user.hubUserId })).allowed);
}

export async function summaryOf(reader: RegisterReader, today: string): Promise<ReadResult<MyCommitmentsSummary>> {
  const user = await reader.user();
  // A store that failed to give the settings gives a user with no role: that is an outage, not "nothing to show".
  const settingsFailure = reader.settingsStoreFailure();
  if (settingsFailure !== undefined) return { ok: false, failure: settingsFailure };
  if (!mayViewCommitments(user)) return { ok: true, value: NOTHING };
  const own = await matchingCommitments(reader, { status: "open", owner: user.hubUserId }, today);
  if (!own.ok) return own;
  const rows: StoredRecord[] = own.value.rows;
  const slipping = inListOrder(rows.filter((row) => dueState(dueFactsOf(row), today) !== "none"), today, "due-date");
  const card = await commitmentRowsOf(reader, slipping.slice(0, CARD_ROWS), today);
  if (!card.ok) return card;
  return {
    ok: true,
    value: { mayOpenList: true, dueThisWeek: rows.filter((row) => dueThisWeek(dueFactsOf(row), today)).length, dueSoon: card.value, dueSoonTotal: slipping.length },
  };
}
