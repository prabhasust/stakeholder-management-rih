// The access model package (FR-001 to FR-012; port section 1, DEC-F006-03): the pure rules of who may do what,
// shared by the BFF and the background service. It imports only packages/canonical-model (DEC-F006-18).
export * from "./vocabulary";
export { kindClassOf } from "./kind-classes";
export {
  ACCESS_SETTING_KEYS, checkSettings, opinionFieldsOfCanonicalModel,
  type AccessSettingKey, type AccessSettings, type HubGroupClearance, type HubGroupRole, type HubGroupScope,
  type SettingsProblem, type SettingsRead,
} from "./settings";
export { accessOf, rolesOfGroups, type UserAccess } from "./user-access";
export { canSee, isAnotherUsersRow, isNoMoreRestricted, linkScopeOf, ownerFieldOf, partyColumnsOf } from "./visibility";
export { decideAction, decideChildWrite, decideReturn, isAnotherUsersDraft, refusal, type Decision, type RecordFacts } from "./decide-action";
export {
  checkInteractionTypes, INTERACTION_TYPES_KEY, MAX_INTERACTION_TYPES, type InteractionTypesCheck, type InteractionTypesProblem,
} from "./interaction-types";
export { checkCommitmentReminders, COMMITMENT_REMINDERS_KEY, type SettingValueCheck } from "./setting-validators";
export {
  COUNT_READ_LIMIT_KEY, LIST_RETENTION_DAYS_KEY, REMINDER_TIMES_KEY, RING_FENCED_SCOPES_KEY,
  readCountReadLimit, readListRetentionDays, readReminderTimes, readRingFencedScopes, readWording,
  type ReminderTimes, type StoredSettingText,
} from "./setting-validators";
export { JOB_ACTION_TARGET } from "./job-action-target";
export {
  grantCoversTable, grantHeld, PERSONAL_VIEW_TABLE, ROLE_RIGHTS, setRelationshipOwnerInteractionRule, type Grant, type GrantCondition, type RelationshipOwnerInteractionRule,
} from "./role-rights";
export { areasFor, BUSINESS_AREAS, type AllowedAreas } from "./areas";
export { loggedReadOf, type LoggedRead, type ReturnedRow } from "./logged-read";
export { previewSettingsImpact, type ImpactTotals, type RecordCountCell } from "./impact-preview";
export { decideSettingsChange, type SettingsChangeDecision } from "./settings-change";
export { decideScopeChange, type ScopeChangeDecision, type ScopeChangeTarget } from "./scope-change";
