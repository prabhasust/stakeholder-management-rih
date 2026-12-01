// The user actions a `user.action` step can name (FR-009, FR-035). Every action is performed with the named user's own
// persona credential, never the engine's or the control token (TM-05). Later features add their actions here.
export type UserActionRoute = "intake" | "proxy";

export interface UserActionDefinition {
  name: string;
  /** `intake`: sent to a target's engine intake as that user. `proxy`: a direct call through the fault proxy. */
  route: UserActionRoute;
}

const REGISTERED: readonly UserActionDefinition[] = [
  { name: "lodge-submission", route: "intake" },
  { name: "direct-call", route: "proxy" },
  { name: "test-action", route: "intake" },
];

export function findUserAction(name: string | undefined): UserActionDefinition | undefined {
  return REGISTERED.find((action) => action.name === name);
}
