// F-031 T049 (FR-004, FR-006, NFR-005): recertifying a record is one update made as the signed-in user with the version the form read
// (If-Match): `nextReviewDate` becomes today (the Canberra day) plus the review period for the record's type, and `lastRecertifiedOn`
// becomes now, in the same write (the records mock refuses one without the other, RS-46). The change is logged before the store is called
// (F-006 `withChangeLogged`), so a log that cannot be written stops it; the store's own change history keeps who and when (NFR-DAT-01).
// The period is read now from the setting as the user and never defaulted: an unreadable one stops the recertify (data-quality-settings.ts).
import type { ConnectorResult } from "../../../../connectors/shared/result";
import { canberraDateOf } from "../../../../packages/commitment-rules/canberra-date";
import { nextReviewDateFrom } from "../../../../packages/data-quality-rules";
import { withChangeLogged } from "../access/access-logging-steps";
import { storeTableOf } from "../access/record-facts";
import type { RegisterReader } from "../register/register-reads";
import type { SettingAnswer } from "./data-quality-settings";
import { STEWARDED_TABLES, type StewardedType } from "./record-flags";

/** The two fields of a recertification: the new review date and the moment of it. */
export function recertifiedFields(months: number, now: Date): { nextReviewDate: string; lastRecertifiedOn: string } {
  return { nextReviewDate: nextReviewDateFrom(canberraDateOf(now), months), lastRecertifiedOn: now.toISOString() };
}

/** The one write of a recertification. `period` is the answer of the setting read, which the caller has checked is `ok`. */
export function writeRecertification(
  reader: RegisterReader, type: StewardedType, id: string, version: string, period: Extract<SettingAnswer<number>, { ok: true }>, now: Date,
): Promise<ConnectorResult<unknown>> {
  const table = STEWARDED_TABLES[type];
  return withChangeLogged<unknown>(reader.request, {
    operation: "recertifyRecord", action: "edit", storeTable: storeTableOf(table), id,
    call: () => reader.request.store.updateRecord(table, id, version, recertifiedFields(period.value, now)),
  });
}
