// F-031 T107 (P21; FR-013, FR-028; contracts/data-quality-screens-ui.md UI-12): the review pictures, taken from the started system in
// simulated mode. The Data quality page and the digest page in light, dark and contrast at 1440 x 900, 1024 x 768 and 390 x 844, and the
// other named states in light at 1440 and 390. Run with `npm run test:e2e:shots-data-quality` (DATA_QUALITY_SHOTS=1); without it every
// test here is skipped, so a normal run writes nothing. Synthetic data only. A state that needs a reply the pack does not produce (an empty
// list, a setting that cannot be read, a busy store) is shown by answering the one door with the body the contract declares.
import { existsSync, mkdirSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { applyTokens } from "../../apps/web/src/shared/theme/apply-tokens";
import { singleRoleUser } from "../helpers/shell-users";
import { waitUntilLoaded } from "./design-screens";
import { openSignedIn, signInToShell } from "./support";

const folder = "specs/031-data-quality-stewardship-and/evidence/screens";
const SIZES = [[1440, 900], [1024, 768], [390, 844]] as const;
const STATE_SIZES = [[1440, 900], [390, 844]] as const;
const SETS = ["light", "dark", "contrast"] as const;

test.skip(process.env.DATA_QUALITY_SHOTS !== "1", "Set DATA_QUALITY_SHOTS=1 to take the review pictures.");
test.describe.configure({ mode: "serial" });

const STEWARD = () => singleRoleUser("data_steward", 0);
const LEAD = () => singleRoleUser("se_lead", 0);
const ENGAGER = () => singleRoleUser("engager", 0);

const PERSON = { recordType: "person", id: "5eed0002-0000-4000-8000-000000009101", name: "Synthetic Person" };
const DIGEST = {
  digestTime: "2026-12-14T20:00:00.000Z", digestDate: "2026-12-15", windowStart: "2026-12-07T20:00:00.000Z", empty: false,
  whatChanged: [
    { kind: "changed", date: "2026-12-12T01:00:00.000Z", record: { ...PERSON, sensitivity: "sensitive" } },
    { kind: "recertified", date: "2026-12-10T01:00:00.000Z", record: { recordType: "organisation", id: "5eed0001-0000-4000-8000-000000009102", name: "Synthetic Agency", sensitivity: "general" } },
  ],
  whatIsOverdue: [{ record: { ...PERSON, sensitivity: "general" }, nextReviewDate: "2026-12-01", reviewState: "overdue" }],
  whatIsNext: [],
};
const ROLE_GROUPS = [{ role: { id: "5eed000b-0000-4000-8000-000000009201", name: "Synthetic role", retired: false, side: "stakeholder" }, interactions: [DIGEST.whatChanged[0]] }];

const json = (body: unknown, status = 200) => ({ status, contentType: "application/json", body: JSON.stringify(body) });
const pictureOf = (id: string, set: string, width: number) => `${folder}/${id}-${set}-${width}.png`;

/** The app draws dark and contrast only inside a Teams tab (F-010 FR-028), so the picture applies the same values. */
async function wearValueSet(page: Page, set: "dark" | "contrast"): Promise<void> {
  const values: Record<string, string> = {};
  const collector = { style: { setProperty: (name: string, value: string) => { values[name] = value; } } };
  applyTokens(set, {}, collector as unknown as HTMLElement);
  await page.evaluate((properties) => { for (const [name, value] of Object.entries(properties)) document.documentElement.style.setProperty(name, value); }, values);
}

async function shoot(page: Page, path: string): Promise<void> {
  await waitUntilLoaded(page);
  // The page and its list show the plain word "Loading" (not a skeleton) until their reads answer; a picture is taken only after it is gone.
  await expect(page.getByText("Loading", { exact: true })).toHaveCount(0, { timeout: 20_000 });
  await page.waitForTimeout(600);
  await page.mouse.move(0, 0);
  await page.screenshot({ path, animations: "disabled", fullPage: page.viewportSize()!.width < 768 });
}

interface Screen { id: string; user: () => ReturnType<typeof singleRoleUser>; path: string; prepare?: (page: Page) => Promise<void>; ready: (page: Page) => ReturnType<Page["getByTestId"]> }

const stubDigest = (groups?: unknown) => async (page: Page) => { await page.route("**/api/v1/digest", (route) => route.fulfill(json({ ...DIGEST, ...(groups === undefined ? {} : { newInteractionsByRole: groups }) }))); };

const SCREENS: Screen[] = [
  { id: "data-quality-mine-reviews-due", user: STEWARD, path: "/data-quality", ready: (page) => page.getByTestId("data-quality-page") },
  { id: "digest-engager", user: ENGAGER, path: "/digest", prepare: stubDigest(), ready: (page) => page.getByTestId("digest-page") },
];

const STATES: Screen[] = [
  { id: "data-quality-lead-all-no-steward", user: LEAD, path: "/data-quality", ready: (page) => page.getByTestId("data-quality-page") },
  { id: "digest-lead-by-role", user: LEAD, path: "/digest", prepare: stubDigest(ROLE_GROUPS), ready: (page) => page.getByTestId("digest-page") },
  {
    id: "digest-empty", user: ENGAGER, path: "/digest", ready: (page) => page.getByTestId("digest-page"),
    prepare: async (page) => { await page.route("**/api/v1/digest", (route) => route.fulfill(json({ ...DIGEST, empty: true, whatChanged: [], whatIsOverdue: [] }))); },
  },
  {
    id: "data-quality-settings-unavailable", user: STEWARD, path: "/data-quality", ready: (page) => page.getByTestId("data-quality-page"),
    prepare: async (page) => {
      await page.route(/\/api\/v1\/data-quality(\?.*)?$/, async (route) => {
        const reply = await route.fetch();
        const body = await reply.json();
        await route.fulfill(json({ ...body, settingsState: "unavailable", measures: { ...body.measures, currency: { count: 0, total: 0, percent: null } } }));
      });
    },
  },
  {
    id: "data-quality-store-busy", user: STEWARD, path: "/data-quality", ready: (page) => page.getByTestId("data-quality-page"),
    prepare: async (page) => { await page.route(/\/api\/v1\/data-quality(\?.*)?$/, (route) => route.fulfill({ status: 429, headers: { "retry-after": "10", "content-type": "application/problem+json" }, body: JSON.stringify({ type: "urn:srih:problem:throttled", title: "Busy", status: 429, requestId: "00000000-0000-4000-8000-000000000000" }) })); },
  },
  {
    id: "profile-card-default", user: ENGAGER, path: "/profile", ready: (page) => page.getByTestId("hub-content"),
    prepare: async (page) => { await page.route("**/api/v1/me/digest-choice", (route) => (route.request().method() === "GET" ? route.fulfill(json({ channel: "teams", day: "monday", time: "07:00", chosen: false })) : route.continue())); },
  },
];

async function open(page: Page, screen: Screen): Promise<void> {
  await screen.prepare?.(page);
  await signInToShell(page, screen.user());
  await openSignedIn(page, screen.path);
  await expect(screen.ready(page)).toBeVisible();
  await waitUntilLoaded(page);
}

test.beforeAll(() => mkdirSync(folder, { recursive: true }));

for (const [width, height] of SIZES) {
  for (const screen of SCREENS) {
    for (const set of SETS) {
      test(`${screen.id} in ${set} at ${width}`, async ({ page }) => {
        await page.setViewportSize({ width, height });
        await open(page, screen);
        if (screen.id.startsWith("data-quality")) await page.getByTestId("dq-tab-reviews-due").click();
        if (set !== "light") await wearValueSet(page, set);
        await shoot(page, pictureOf(screen.id, set, width));
      });
    }
  }
}

for (const [width, height] of STATE_SIZES) {
  for (const state of STATES) {
    test(`${state.id} at ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height });
      await open(page, state);
      if (state.id === "data-quality-lead-all-no-steward") await page.getByTestId("dq-tab-no-steward").click();
      await shoot(page, pictureOf(state.id, "light", width));
      // A reply still on its way when the test ends would fail the next test.
      await page.unrouteAll({ behavior: "ignoreErrors" });
    });
  }
}

test("every screen and state has its pictures", () => {
  const wanted = [
    ...SIZES.flatMap(([width]) => SCREENS.flatMap((screen) => SETS.map((set) => pictureOf(screen.id, set, width)))),
    ...STATE_SIZES.flatMap(([width]) => STATES.map((state) => pictureOf(state.id, "light", width))),
  ];
  expect(wanted.filter((path) => !existsSync(path))).toEqual([]);
});
