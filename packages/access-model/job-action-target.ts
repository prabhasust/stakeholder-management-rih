// What a job action is, for the decision (F-006 A-09; F-009 T033). Moved here from F-006's background adapter, unchanged
// in value, so the background service and F-009's job-control relay ask the same question (F-006 extended, not forked).
import type { RecordFacts } from "./decide-action";

/**
 * A change to the hub's configuration: hub-wide and general, so the only question left is the role's right; no
 * record's scope or level is involved.
 */
export const JOB_ACTION_TARGET: RecordFacts = {
  table: "srih_settings", kindClass: "configuration", scope: "hub-wide", sensitivity: "general", hasParent: false, isLink: false,
};
