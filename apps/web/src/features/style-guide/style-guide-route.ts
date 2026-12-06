// Where the style guide lives (F-050 FR-045, UI-80; threat T-07): `/design-system`. It exists only when the web settings'
// mode is exactly "simulated" or "sandbox". In any other mode (live, missing, misspelt) the address is not a page and the
// shell shows its own not-found page; nothing here is asked for, so the style guide's code is never downloaded.
// It follows the proving pages' rule (`framework-proving/proving-routes.ts`): a plain decision on the path and the mode.
// It is not a navigation item, so the route decision already calls the address not found and needed no change; the shell
// asks this module only then.
export const STYLE_GUIDE_PATH = "/design-system";

/** The modes that may show the style guide. Anything else, including a value of the wrong type, may not. */
const MODES_THAT_SHOW_IT: readonly unknown[] = ["simulated", "sandbox"];

export type StyleGuideRoute = { kind: "style-guide" };

/** True for the style guide's own address, with or without a closing slash or a query. */
export function isStyleGuidePath(path: string): boolean {
  const withoutQuery = path.split("?")[0];
  return withoutQuery.replace(/\/+$/, "") === STYLE_GUIDE_PATH;
}

/** The style guide an address names, or undefined when it names none or the mode may not show it. */
export function styleGuideRouteOf(path: string, environmentMode: unknown): StyleGuideRoute | undefined {
  if (!MODES_THAT_SHOW_IT.includes(environmentMode)) return undefined;
  return isStyleGuidePath(path) ? { kind: "style-guide" } : undefined;
}
