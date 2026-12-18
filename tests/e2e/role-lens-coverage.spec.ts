// F-015 T026 (TS-14, screen part; FR-005, SC-005; contracts/role-lens-ui.md section 8, point 2): every route of scripts/list-routes.ts is
// opened on the started system as a user who may see it, and a page that calls a door marked `required` shows the lens
// (`data-testid="role-lens"`). The calls are recorded from the browser and matched to the served contracts by method and path, so
// the check follows what the page really asks, not a list written here. A route that needs an id the pack cannot give (a risk, a
// capture item, a document) is opened with an id that names nothing: its page calls no `required` door and passes only because
// it shows no list; the spec says how many routes it could really open, and fails if that number is not what it should be.
// The doors listed as pending in tests/system/role-lens-coverage.test.ts (LENS_PENDING_DOORS) are not `required`, so their pages
// are not asked to show the lens here: they are the open decision named there.
import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { SERVED_CONTRACTS } from "../../scripts/local-system/served-contracts";
import { appRoutes } from "../../scripts/list-routes";
import type { KeyEntry } from "../../data/synthetic/role-lens-answer-key";
import { readDoorsOf } from "../helpers/role-lens-coverage";
import { hubIdOfItem, organisationOfPersonItem } from "../support/role-lens-ids";
import { userOfProfile } from "../support/role-lens-doors";
import { moveTo, signInAsSeeded } from "./framework-support";

const keyEntries = () => (JSON.parse(readFileSync("data/synthetic/answer-key/role-lens-answer-key.json", "utf8")) as { entries: KeyEntry[] }).entries;
const personItem = () => keyEntries().find((one) => one.caseKey === "RL-TWO-ROLES-MEETING")!.surfaces![0].subject!;
const NOTHING = "5eed0000-0000-4000-8000-00000000dead";

/** A route's address with its {id} parts filled: a person or organisation of the key, a table's proving record, else an id that names nothing. */
function addressOf(route: string): string {
  const withIds = route
    .replace("/stakeholders/people/{id}", `/stakeholders/people/${hubIdOfItem(personItem())}`)
    .replace("/stakeholders/organisations/{id}", `/stakeholders/organisations/${organisationOfPersonItem(personItem())}`)
    .replaceAll("{driveId}", NOTHING).replaceAll("{itemId}", NOTHING).replaceAll("{id}", NOTHING);
  // The restore list is the page that holds the kind in its query.
  return withIds === "/interactions/removed" ? "/interactions/removed?removal=soft-deleted" : withIds;
}

/** The operation id of a request, by method and path against the served contracts' own templates. */
function operationMatcher(): (method: string, path: string) => { operationId: string; marker: string | undefined } | undefined {
  const doors = readDoorsOf(SERVED_CONTRACTS.map((contract) => contract.path));
  const patterns = doors.map((door) => ({ door, pattern: new RegExp(`^${door.path.replace(/\{[^}]+\}/g, "[^/]+")}$`) }));
  return (method, path) => patterns.find((entry) => entry.door.method === method && entry.pattern.test(path))?.door;
}

async function openRoute(page: Page, route: string, user: string): Promise<{ called: Array<{ operationId: string; marker: string | undefined }> }> {
  const matcher = operationMatcher();
  const called: Array<{ operationId: string; marker: string | undefined }> = [];
  page.on("request", (request) => {
    const url = new URL(request.url());
    const door = matcher(request.method(), url.pathname);
    if (door !== undefined) called.push(door);
  });
  await signInAsSeeded(page, user);
  await moveTo(page, addressOf(route));
  // Let the page ask what it asks: the shell's own page area, then the network quiet.
  await expect(page.getByTestId("hub-content")).toBeVisible();
  await page.waitForLoadState("networkidle");
  return { called };
}

/** Routes left out by name; the reason is the same as the "Home and its cards" entry of LENS_EXCLUDED_SURFACES (OI-F015-02, for a person to confirm). */
const EXEMPT_ROUTES = new Map([["/", "Home's cards are a glance at the newest 25 interactions, not a list to filter"]]);
const ROUTES = appRoutes().map((route) => route.path).filter((route) => !EXEMPT_ROUTES.has(route));

for (const route of ROUTES) {
  test(`fr_005 ${route}: a page that calls a door marked required shows the lens`, async ({ page }) => {
    const user = userOfProfile(route === "/interactions/removed" ? "se-lead" : "network-cleared");
    const { called } = await openRoute(page, route, user);
    const required = [...new Set(called.filter((door) => door.marker === "required").map((door) => door.operationId))];
    if (required.length > 0) {
      await expect(page.getByTestId("role-lens").first(), `${route} calls ${required.join(", ")}`).toBeVisible();
    } else {
      // Nothing to prove for this page; the spec below counts the pages that did call one.
      expect(called.every((door) => door.marker !== "required")).toBe(true);
    }
  });
}

// The check is not empty: these routes really call the door named, so the loop above proves something for them.
const MUST_CALL = [
  { route: "/stakeholders/people/{id}", door: "listLinkedRecords", needsRole: true },
  { route: "/framework/records/issue", door: "listRecords", needsRole: false },
  { route: "/framework/timeline", door: "getTimeline", needsRole: false },
];
for (const entry of MUST_CALL) {
  test(`fr_005 ${entry.route} really calls ${entry.door}, with the lens shown`, async ({ page }) => {
    const user = userOfProfile("network-cleared");
    const names: string[] = [];
    const matcher = operationMatcher();
    page.on("request", (request) => { const door = matcher(request.method(), new URL(request.url()).pathname); if (door) names.push(door.operationId); });
    await signInAsSeeded(page, user);
    await moveTo(page, addressOf(entry.route));
    await expect(page.getByTestId("role-lens").first()).toBeVisible();
    if (entry.needsRole) await page.getByRole("radiogroup", { name: "External role" }).getByRole("radio").nth(1).click();
    await expect.poll(() => names, entry.route).toContain(entry.door);
  });
}
