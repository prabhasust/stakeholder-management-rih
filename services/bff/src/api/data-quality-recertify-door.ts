// F-031 T049 (FR-006, NFR-005, BRU-010, FR-029; contract `recertifyRecord`): POST /api/v1/data-quality/records/{recordType}/{id}/recertify.
// For a data steward (the grant to recertify, with `edit` on the record). The steps run in this order, as the steward door's do:
//   1 the path and headers are checked against the contract's limits (400 naming the first at fault); an issue is not a recertifiable
//     type (404, as a missing record);
//   2 the role step before any record is read (403 for anyone without `edit` with condition `any` and the grant to recertify);
//   3 F-006's decision on the record read as the user (404 when it may not be opened; 403 when it may not be edited; 403 for an archived
//     record with its fixed sentence); an internal person is refused 403 (the directory owns it, FR-029);
//   4 a repeated Idempotency-Key is given the kept reply, only now that steps 2 and 3 decided again against current rights (P7);
//   5 the review period is read now as the user; an unreadable one is 503 with the settings words and no date is guessed (A-10);
//   6 the change is logged, then written with If-Match; a second recertification at the same moment finds the version moved on and gets 412;
//     the record is read back as the user and answered.
import { readReviewMonths } from "../data-quality/data-quality-settings";
import { isInternalPerson, RECERTIFIABLE_TYPES } from "../data-quality/record-flags";
import { writeRecertification } from "../data-quality/recertify";
import { badRequest, notFound, problemOf, readFailure, type DataQualityDoor } from "./data-quality-door-call";
import { readRecordDataQuality } from "./data-quality-record-doors";
import { decidedRecord, isDecided } from "./data-quality-steward-doors";
import { clock, keyOf, once, problem, problemOfWrite, versionOf } from "./register-write-doors";

export const recertifyRecordDoor: DataQualityDoor = async (services, call) => {
  const { recordType } = call.route;
  // An issue has no review date (Q6): it is not a recertifiable type, and not a record either as far as this door says.
  if (recordType === undefined || !(RECERTIFIABLE_TYPES as readonly string[]).includes(recordType)) return notFound;
  const key = keyOf(call);
  if ("refusal" in key) return key.refusal;
  const version = versionOf(call);
  if (version === undefined) return badRequest("If-Match");
  const decided = await decidedRecord(services, call, "recertifyRecord");
  if (!isDecided(decided)) return decided;
  const { type, id, reader, row } = decided;
  if (isInternalPerson(type, row)) return problemOf("recertify_not_allowed");
  return once(services, call, key.key, async () => {
    const period = await readReviewMonths(reader, type);
    if (!period.ok) return period.failure ? readFailure(reader, period.failure) : problemOf("settings_unavailable");
    const now = clock(services);
    const written = await writeRecertification(reader, type, id, version, period, now);
    if (written.status !== "success") return problemOfWrite(reader, written);
    const read = await readRecordDataQuality(services, reader, type, id);
    return "outcome" in read ? problem("outcome_unknown") : { kind: "ok", body: read.body };
  });
};
