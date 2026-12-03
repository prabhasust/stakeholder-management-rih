// Re-bases seed dates for FR-033, SYN-TIM-01 and SYN-SEED-03.
// A seed holds each date as whole minutes from T (the run's start), so the same seed gives sensible dates on any day.

export interface SeedRecordWithOffset {
  dateOffset?: number;
  [key: string]: unknown;
}

const MILLISECONDS_PER_MINUTE = 60 * 1000;

/** Returns copies of the records with a `date` worked out from `dateOffset`. Records with no offset are unchanged. */
export function rebaseSeedDates<T extends SeedRecordWithOffset>(
  records: readonly T[],
  runStart: Date,
): Array<T & { date?: string }> {
  return records.map((record) => {
    if (record.dateOffset === undefined) return { ...record };
    if (!Number.isInteger(record.dateOffset)) {
      throw new Error("A seed dateOffset is a whole number of minutes from T");
    }
    const date = new Date(runStart.getTime() + record.dateOffset * MILLISECONDS_PER_MINUTE);
    return { ...record, date: date.toISOString() };
  });
}
