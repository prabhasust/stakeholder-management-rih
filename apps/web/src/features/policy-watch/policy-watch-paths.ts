// The addresses of the Policy watch screens (F-045 contracts/policy-watch-ui.md section 1). Kept apart from the screens so the
// shell can read them without loading the screens.
export const POLICY_WATCH_PATH = "/policy-watch";

const ITEM_ADDRESS = new RegExp(`^${POLICY_WATCH_PATH}/([0-9a-fA-F-]{36})$`);

export type PolicyWatchAddress = { page: "list" } | { page: "item"; itemId: string };

export const watchItemPath = (itemId: string) => `${POLICY_WATCH_PATH}/${itemId}`;

/** What an address under Policy watch names, or undefined when there is no screen at it. */
export function policyWatchPageOf(path: string): PolicyWatchAddress | undefined {
  if (path === POLICY_WATCH_PATH) return { page: "list" };
  const item = ITEM_ADDRESS.exec(path);
  return item === null ? undefined : { page: "item", itemId: item[1] };
}
