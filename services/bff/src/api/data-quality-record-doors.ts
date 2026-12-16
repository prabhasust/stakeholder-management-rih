// F-031 T041 (FR-001; contract `getRecordDataQuality`): GET /api/v1/data-quality/records/{recordType}/{id}. Anyone who may open the
// record sees its steward, review date and flags; for anyone else the record does not exist. A record the user may not open, an id
// nobody has and a record type outside the four give the same 404 body (RDC-04), with no store call for the last.
import type { StoredRecord } from "../../../../connectors/record-store/port";
import { canberraDateOf } from "../../../../packages/commitment-rules/canberra-date";
import type { RegisterReader } from "../register/register-reads";
import { QUALITY_FIELDS, isStewardedType, recordDataQualityOf, STEWARDED_TABLES, type RecordDataQualityBody, type StewardedType } from "../data-quality/record-flags";
import { readStaleReadings } from "../data-quality/stale-readings";
import { stewardNames } from "../data-quality/steward-eligibility";
import { badRequest, isUuid, notFound, readerOf, readFailure, unavailable, type DataQualityDoor, type DataQualityDoorOutcome, type DataQualityDoorServices } from "./data-quality-door-call";
import { clock } from "./register-write-doors";

/**
 * The record's data quality as the user sees it now, or the reply to give instead. `row` may be given when the caller has just
 * read it (a write reads the record to decide, and reads it again after the change).
 */
export async function readRecordDataQuality(
  services: DataQualityDoorServices, reader: RegisterReader, type: StewardedType, id: string, row?: StoredRecord,
): Promise<{ body: RecordDataQualityBody } | { outcome: DataQualityDoorOutcome }> {
  const user = await reader.user();
  const storeFailure = reader.settingsStoreFailure();
  if (storeFailure !== undefined) return { outcome: readFailure(reader, storeFailure) };
  let found = row;
  if (found === undefined) {
    const read = await reader.readOne(STEWARDED_TABLES[type], id, QUALITY_FIELDS[type]);
    if (!read.ok) return { outcome: readFailure(reader, read.failure) };
    found = read.value;
  }
  if (found === undefined) return { outcome: notFound };
  if (services.groupsOfNamedUser === undefined) return { outcome: unavailable };
  const stewardId = typeof found.steward === "string" ? found.steward : "";
  const names = await stewardNames(reader, [stewardId]);
  if (!names.ok) return { outcome: readFailure(reader, names.failure) };
  const today = canberraDateOf(clock(services));
  // Whether the record is stale depends on the contact this user may open and on the setting `stale.days` (FR-007, FR-008).
  const stale = await readStaleReadings(reader, [{ type, row: found }], today);
  if (!stale.ok) return { outcome: readFailure(reader, stale.failure) };
  return {
    body: recordDataQualityOf({
      type, row: found, user, groupsOf: services.groupsOfNamedUser, settings: reader.request.settings, names: names.value, today,
      stale: { reasons: stale.value.reasonsOf(found.id), settingsState: stale.value.settingsState },
    }),
  };
}

export const getRecordDataQualityDoor: DataQualityDoor = async (services, call) => {
  const { recordType, id } = call.route;
  // A record type outside the four is "not a stewarded record": the same 404 as a missing one, and nothing is read.
  if (!isStewardedType(recordType)) return notFound;
  if (!isUuid(id)) return badRequest("id");
  const reader = readerOf(services, call);
  if (reader === undefined) return unavailable;
  const read = await readRecordDataQuality(services, reader, recordType, id);
  return "outcome" in read ? read.outcome : { kind: "ok", body: read.body };
};
