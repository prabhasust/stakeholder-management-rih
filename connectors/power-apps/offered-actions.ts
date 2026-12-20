// The closed list of what a Power App may ask the hub for (FR-004): four reads, each the same read the web app uses. There is
// no create, change or delete, and a name not on this list is refused. The list is code, not a setting, so no setting can
// add an action.

export type AppActionId = "list-stakeholders" | "read-person" | "read-organisation" | "list-organisation-people";

export interface AppAction {
  id: AppActionId;
  /** The F-014 register door the action reads through, as the signed-in user. */
  registerOperation: "listStakeholders" | "getPersonRecord" | "getOrganisationRecord" | "listOrganisationPeople";
  /** Whether the call names one record by `id`. */
  takesId: boolean;
}

export const APP_ACTIONS: readonly AppAction[] = [
  { id: "list-stakeholders", registerOperation: "listStakeholders", takesId: false },
  { id: "read-person", registerOperation: "getPersonRecord", takesId: true },
  { id: "read-organisation", registerOperation: "getOrganisationRecord", takesId: true },
  { id: "list-organisation-people", registerOperation: "listOrganisationPeople", takesId: true },
];

/** The action a name stands for. Only an exact match counts. */
export function offeredActionOf(actionId: string): AppAction | undefined {
  return APP_ACTIONS.find((action) => action.id === actionId);
}

export function isOfferedAction(actionId: string): actionId is AppActionId {
  return offeredActionOf(actionId) !== undefined;
}
