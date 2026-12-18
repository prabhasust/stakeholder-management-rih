// A usage mark's checks and its id (F-034 CR-04, data-model 5.2). The id is made from the week, the user and the mark
// kind by hashing, so the same mark always has the same id. That is what makes a create-only write safe to repeat:
// the second create finds the first and the store answers 412, which the connector counts as success.
import { createHash } from "node:crypto";
import { FieldError, isRecordId } from "./mapping";
import type { UsageMark } from "./port";

const MARK_KINDS: readonly string[] = ["held-business-role", "opened"];
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const MONDAY = 1;

/** Throws FieldError, naming the field, for a mark that is not a Monday, a user id and one of the two mark kinds. */
export function checkUsageMark(mark: UsageMark): void {
  if (typeof mark !== "object" || mark === null) throw new FieldError("mark", "a usage mark is an object");
  const isMonday = typeof mark.weekStart === "string" && DATE.test(mark.weekStart)
    && new Date(`${mark.weekStart}T00:00:00Z`).getUTCDay() === MONDAY;
  if (!isMonday) throw new FieldError("weekStart", "weekStart is not a Monday date");
  if (!isRecordId(mark.user)) throw new FieldError("user", "user is not an id");
  if (!MARK_KINDS.includes(mark.mark)) throw new FieldError("mark", "mark is not a known mark kind");
}

/** The mark's id: a uuid taken from a SHA-256 of the three values, so no two different marks share one in practice. */
export function usageMarkIdOf(mark: UsageMark): string {
  const hex = createHash("sha256").update(`${mark.weekStart}|${mark.user.toLowerCase()}|${mark.mark}`).digest("hex");
  // Version 5 and the RFC 4122 variant bits, so the text is a well-formed uuid.
  const variant = ((Number.parseInt(hex.slice(16, 18), 16) & 0x3f) | 0x80).toString(16);
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-5${hex.slice(13, 16)}-${variant}${hex.slice(18, 20)}-${hex.slice(20, 32)}`;
}
