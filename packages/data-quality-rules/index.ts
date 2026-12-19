// The data quality rules package (F-031 plan): the pure rules for review dates, stale records and the digest time. No
// I/O, so the backend, the background service and the web app share one answer. It imports nothing from a service, a
// connector or a mock; its only import is the Canberra date helper of the commitment rules.
export { nextReviewDateFrom, reviewState, type ReviewState } from "./review-dates";
export { staleReasons, type Contact, type PersonStatus, type StaleFacts, type StaleReason } from "./stale";
export { digestTimeOf, digestWeekOf, digestWindowOf, type DayAndTime, type DigestDay, type DigestWindow } from "./digest-time";
