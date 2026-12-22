// The changes a position action can make (RS-40). Kept on its own because both the action's call (position-action-call.ts) and the
// notification rows it carries (position-notifications.ts) need it, and the first imports the second.
export const CHANGES = ["submit", "approve", "return", "return-to-draft", "discard", "retire", "name-approver"] as const;
export type Change = (typeof CHANGES)[number];
