// F-031 T048 (FR-004; CR-F031-04 part C): a new external person or organisation gets a review date of today (the Canberra day) plus the
// period the administrator set, unless the request already carries one. A setting that cannot be read is not guessed: the date is left
// empty, the create goes ahead, and the record then says "No review date" (A-10, data-model section 2). An internal person never has
// one (FR-029); an issue has none (Q6). The date is a field of the same create, so a record is never created and then dated.
import { canberraDateOf } from "../../../../packages/commitment-rules/canberra-date";
import { nextReviewDateFrom } from "../../../../packages/data-quality-rules";
import type { RegisterReader } from "../register/register-reads";
import { readReviewMonths } from "./data-quality-settings";
import type { StewardedType } from "./record-flags";

/** The `nextReviewDate` field to add to a create: one field, or nothing when there is no period to add. */
export async function reviewDateFieldFor(reader: RegisterReader, type: Extract<StewardedType, "person" | "organisation">, now: Date): Promise<{ nextReviewDate?: string }> {
  const months = await readReviewMonths(reader, type);
  return months.ok ? { nextReviewDate: nextReviewDateFrom(canberraDateOf(now), months.value) } : {};
}
