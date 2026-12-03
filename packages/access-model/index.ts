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
