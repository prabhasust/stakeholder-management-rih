// The ends of the date range a timeline reads, as UTC date-times (NFR-DAT-06). A write outside them is refused, so
// nothing can be saved that no timeline would ever show.
export const TIMELINE_EARLIEST = "1970-01-01T00:00:00.000Z";
export const TIMELINE_LATEST = "2999-12-31T23:59:59.999Z";
