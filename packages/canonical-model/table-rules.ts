// Which scope and sensitivity rule each table follows (FR-014, data-model.md section 2).
// The records mock applies these rules (RS-01 to RS-03); the real store enforces them as ADR-001 decides.
import type { TableName } from "./types";

export type ScopeRule =
  /** scope and sensitivity are required on create (RS-01). */
  | { kind: "no-parent" }
  /** The record takes its parent's scope and sensitivity; a different value is refused (RS-02). */
  | { kind: "child-of"; parentField: string; parentTables: readonly TableName[] }
  /** The link takes the stricter of its artefact and its person (RS-03). */
  | { kind: "link-stricter"; artefactField: string; personField: string }
  /**
   * F-015 RS-31: a role suggestion takes the stricter access of the record it is about and the person it names, as a
   * link does (RS-03). With no person (a suggestion for another field) it follows its target, as `child-of` does.
   */
  | { kind: "suggestion-stricter"; parentField: string; personField: string }
  /**
   * F-022 CR-F022-11: a row that relates two records takes their shared scope and the stricter level of the two; the
   * store sets both, so a caller does not send them (data-model 1.5).
   */
  | { kind: "pair-stricter"; firstField: string; secondField: string }
  /** A reference row is hub-wide and general; only an administrator writes it. */
  | { kind: "reference" }
  /** F-008's four tables: hub-wide and restricted, because only the hub service and the compliance reviewer read them. */
  | { kind: "security" }
  /**
   * F-006's access log (RS-15, AM-13, NFR-DAT-02): hub-wide and general for row access, created only by the backend
   * service identity, never changed and never archived, by anyone.
   */
  | { kind: "append-only-log"; scope: "hub-wide"; sensitivity: "general"; allowsUpdate: false; allowsArchive: false; createdBy: "service-identity" }
  /** F-006's held move: it takes the scope and sensitivity of the Document it holds (data-model section 13). */
  | { kind: "held-move"; documentField: string };

const STAKEHOLDER_TABLES = ["organisation", "person"] as const;
const ACTIVITY_PARENT_TABLES = ["person", "organisation", "issue", "commitment"] as const;

export const TABLE_RULES: Record<TableName, ScopeRule> = {
  "stakeholder-group": { kind: "reference" },
  organisation: { kind: "no-parent" },
  person: { kind: "no-parent" },
  role: { kind: "reference" },
  interaction: { kind: "no-parent" },
  link: { kind: "link-stricter", artefactField: "artefact", personField: "person" },
  issue: { kind: "no-parent" },
  position: { kind: "no-parent" },
  "position-version": { kind: "child-of", parentField: "position", parentTables: ["position"] },
  "issue-interaction": { kind: "pair-stricter", firstField: "issue", secondField: "interaction" },
  "position-return": { kind: "child-of", parentField: "position", parentTables: ["position"] },
  // F-045 CR-F045-02: a watch item and the read position take scope and sensitivity from settings at create (FR-005); the
  // two pair tables take the stricter of their two ends, and a receipt follows its watch item.
  "watch-item": { kind: "no-parent" },
  "watch-read-position": { kind: "no-parent" },
  "watch-item-issue": { kind: "pair-stricter", firstField: "watchItem", secondField: "issue" },
  "watch-decision": { kind: "pair-stricter", firstField: "watchItem", secondField: "target" },
  "watch-receipt": { kind: "child-of", parentField: "watchItem", parentTables: ["watch-item"] },
  commitment: { kind: "no-parent" },
  "commitment-history": { kind: "child-of", parentField: "commitment", parentTables: ["commitment"] },
  // F-035: each row names its record by a table and an id, so the parent is one of four tables (the mock reads both columns).
  activity: { kind: "child-of", parentField: "record", parentTables: ACTIVITY_PARENT_TABLES },
  follow: { kind: "child-of", parentField: "record", parentTables: ["person", "organisation", "issue"] },
  mention: { kind: "child-of", parentField: "record", parentTables: ACTIVITY_PARENT_TABLES },
  "noted-mark": { kind: "child-of", parentField: "record", parentTables: ACTIVITY_PARENT_TABLES },
  // F-032: a notification names its record by a table and an id, as F-035's rows do; a choice has no parent (RS-51).
  notification: { kind: "child-of", parentField: "record", parentTables: ["commitment", "position", "risk", "person", "organisation"] },
  "notification-choice": { kind: "no-parent" },
  risk: { kind: "no-parent" },
  "risk-escalation": { kind: "child-of", parentField: "risk", parentTables: ["risk"] },
  "escalation-event": { kind: "child-of", parentField: "risk", parentTables: ["risk"] },
  "risk-relation": { kind: "child-of", parentField: "risk", parentTables: ["risk"] },
  document: { kind: "no-parent" },
  "document-link": { kind: "child-of", parentField: "document", parentTables: ["document"] },
  "document-history": { kind: "child-of", parentField: "document", parentTables: ["document"] },
  "relationship-assignment": { kind: "child-of", parentField: "stakeholder", parentTables: STAKEHOLDER_TABLES },
  assessment: { kind: "child-of", parentField: "stakeholder", parentTables: STAKEHOLDER_TABLES },
  "capture-item": { kind: "no-parent" },
  "briefing-pack": { kind: "no-parent" },
  "briefing-source": { kind: "child-of", parentField: "briefingPack", parentTables: ["briefing-pack"] },
  // The target of a suggestion can be a record of any table, so the parent field names it.
  // F-020 CR-F020-01: a log row is a child of the record it is about (a capture item, then the interaction, link or
  // commitment it became; data-model 3). F-015: a role suggestion also names a person and takes the stricter of the two.
  "ai-suggestion": { kind: "suggestion-stricter", parentField: "targetRecord", personField: "suggestedPerson" },
  "knowledge-session": { kind: "no-parent" },
  "session-proposal": { kind: "child-of", parentField: "knowledgeSession", parentTables: ["knowledge-session"] },
  "migration-batch": { kind: "no-parent" },
  "migration-row": { kind: "child-of", parentField: "migrationBatch", parentTables: ["migration-batch"] },
  topic: { kind: "reference" },
  category: { kind: "reference" },
  "interaction-type": { kind: "reference" },
  "rating-value": { kind: "reference" },
  // F-034 CR-04: both are hub-wide and general; their write rules (RS-22, RS-23) live in the records mock.
  "measure-result": { kind: "reference" },
  "weekly-activity": { kind: "reference" },
  setting: { kind: "reference" },
  "ai-field-mode": { kind: "reference" },
  "elevation-request": { kind: "security" },
  "elevation-step": { kind: "security" },
  "security-event-outbox": { kind: "security" },
  "read-cursor": { kind: "security" },
  "access-log-entry": {
    kind: "append-only-log", scope: "hub-wide", sensitivity: "general", allowsUpdate: false, allowsArchive: false, createdBy: "service-identity",
  },
  "incomplete-move": { kind: "held-move", documentField: "documentId" },
  // F-018: each capture row is given its own scope and level when it is made (data-model §8).
  "calendar-opt-in": { kind: "no-parent" },
  "calendar-read-point": { kind: "no-parent" },
  "capture-rate": { kind: "no-parent" },
  "waiting-attachment": { kind: "no-parent" },
  // F-027: hub-wide and general; the owner-only rule narrows it to one user.
  "personal-view": { kind: "no-parent" },
  // F-031: hub-wide and general; the owner-only rule narrows it to one user.
  "digest-choice": { kind: "no-parent" },
};
