// The class of each record kind, as data (data-model section 2; FR-004, decision D5). A role's rights are given per
// class, so this table decides which rights apply to a table. Keyed by the store's table name, the name a request
// carries. A table not listed has no class, so no right applies to it (fail closed).
import type { KindClass } from "./vocabulary";

const KIND_CLASS_OF_TABLE: Readonly<Record<string, KindClass>> = {
  // business: the records about stakeholders and the work with them
  account: "business",
  contact: "business",
  srih_interaction: "business",
  srih_link: "business",
  srih_issue: "business",
  srih_position: "business",
  srih_positionversion: "business",
  // F-022 CR-F022-11: the relation of an issue to an interaction. srih_positionreturn has no class on purpose: a table
  // without a class grants nothing (fail closed), so no signed-in user reads a return comment.
  srih_issueinteraction: "business",
  // F-045 CR-F045-02: the five watch tables. Without a class a table grants nothing (fail closed).
  srih_watchitem: "business",
  srih_watchitemissue: "business",
  srih_watchdecision: "business",
  srih_watchreceipt: "business",
  srih_watchreadposition: "business",
  srih_commitment: "business",
  // F-021 CR-F021-02 part B: without a class a table grants nothing (P7), so the history could not be read.
  srih_commitmenthistory: "business",
  // F-035 CR-F035-02 B: without a class a table grants nothing (P7), so none of the four could be written or read.
  srih_activity: "business",
  srih_follow: "business",
  srih_mention: "business",
  srih_notedmark: "business",
  // F-032 CR-F032-01 (T022): both tables are record kind `business`. `KindClass` is the access model's record kind (business, report,
  // configuration, technical, totals); it is not the privacy data class. Without a kind a table grants nothing (P7). Both tables are
  // party-only (`recipient`, `user`), so the kind gives a user no more than their own rows, and no role, an administrator included,
  // reads another user's. The privacy data class (general-personal) is in F-032's data model and privacy assessment only.
  srih_notification: "business",
  srih_notificationchoice: "business",
  srih_risk: "business",
  srih_riskescalation: "business",
  srih_escalationevent: "business",
  srih_riskrelation: "business",
  srih_document: "business",
  // F-024 CR-F024-02 part B: without a class no right applies (fail closed).
  srih_documentlink: "business",
  srih_documenthistory: "business",
  srih_relationshipassignment: "business",
  srih_assessment: "business",
  srih_captureitem: "business",
  // F-018: the other capture tables. The owner-only rule (visibility.ts) narrows all five to one user.
  srih_calendaroptin: "business",
  srih_calendarreadpoint: "business",
  srih_capturerate: "business",
  srih_waitingattachment: "business",
  // F-027 CR-F027-02: a user's saved list filters, narrowed to the owner by visibility.ts.
  srih_personalview: "business",
  // F-031 CR-F031-02: one user's weekly digest choice, narrowed to its user by visibility.ts (the schema names the owner column).
  srih_digestchoice: "business",
  srih_briefingpack: "business",
  srih_briefingsource: "business",
  srih_aisuggestion: "business",
  srih_knowledgesession: "business",
  // F-033 CR-F033-02 F: a proposal made in a knowledge session; without a class a table grants nothing (P7).
  srih_sessionproposal: "business",
  srih_migrationbatch: "business",
  srih_migrationrow: "business",
  // A held move is hidden exactly where its Document is hidden (data-model section 13).
  srih_incompletemove: "business",
  // configuration: reference values and settings
  srih_stakeholdergroup: "configuration",
  srih_role: "configuration",
  srih_topic: "configuration",
  srih_category: "configuration",
  // F-034 CR-03 (D-01 item 2): the two reference tables for interaction types and rating values.
  srih_interactiontype: "configuration",
  srih_ratingvalue: "configuration",
  srih_setting: "configuration",
  srih_aifieldmode: "configuration",
  // totals (F-034 CR-01): the success measure results and the virtual kind of the whole-hub usage figures. The usage
  // marks (srih_weeklyactivity) are left out on purpose, so no user token holds any right on them (P7, fail closed).
  srih_measureresult: "totals",
  "hub-totals": "totals",
  // report: the access log and the reports built on it
  srih_accesslogentry: "report",
};

/** The class of a store table, or undefined for a table the access model does not know. */
export function kindClassOf(table: string): KindClass | undefined {
  return Object.hasOwn(KIND_CLASS_OF_TABLE, table) ? KIND_CLASS_OF_TABLE[table] : undefined;
}
