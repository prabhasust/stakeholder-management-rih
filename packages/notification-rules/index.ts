// The notification rules package (F-032 plan, ADR-F032-03): the pure rules for what a notification is, who may get it
// on Teams and how its once-only id is made. No I/O, so the backend, the background service and the web app share one
// answer. It imports nothing from a service, a connector or a mock.
// `event-keys` uses node:crypto, so the web app imports kinds, words and wording from their files, not from here.
export { FIXED_ON_KIND, NOTIFICATION_KINDS, type NotificationKind } from "./kinds";
export { KIND_WORDS, kindWordsOf } from "./words";
export { teamsAllowedFor, type RecordClass, type TeamsAllowed } from "./teams-allowed";
export {
  NOTIFICATION_NAMESPACE, escalationEventKey, notificationRowId, ownerChangeEventKey, positionEventKey, reminderEventKey, uuidV5,
  type PositionOutcome,
} from "./event-keys";
export { channelSettingKeyOf, teamsDefaultIsOn, teamsIsOn } from "./channel-defaults";
export {
  BUILT_IN_WORDING, WORDING_MAX_LENGTH, changeWording, checkWording, wordingSettingKey,
  type WordingAuditEntry, type WordingChange, type WordingChangeRequest, type WordingCheck,
} from "./wording";
