// F-015 pictures for the code gate (constitution P21; contracts/role-lens-ui.md section 6): the screens and states the lens adds,
// as a person sees them on the started system, at 1440 x 900 and 390 x 844. Run with `npm run test:e2e:shots-role-lens`; without
// it every test here is skipped, so a normal run writes nothing. Synthetic data only.
// NOT YET HERE: the interaction form with suggestions and "Confirm refused" (T035 to T037 build them and add their pictures).
import { mkdirSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import type { KeyEntry } from "../../data/synthetic/role-lens-answer-key";
import { hubIdOfItem, organisationOfPersonItem } from "../support/role-lens-ids";
import { userOfProfile } from "../support/role-lens-doors";
import { waitUntilLoaded, type ValueSet } from "./design-screens";
import { moveTo, signInAsSeeded } from "./framework-support";
import { acceptPrivacyNoticeIfShown } from "./support";

const folder = "specs/015-role-lens/evidence";
const SIZES = [{ name: "1440", width: 1440, height: 900 }, { name: "390", width: 390, height: 844 }] as const;

test.skip(process.env.ROLE_LENS_SHOTS !== "1", "Set ROLE_LENS_SHOTS=1 to take the F-015 pictures.");
test.use({ viewport: { width: 1440, height: 900 }, colorScheme: "light" });
test.beforeAll(() => mkdirSync(folder, { recursive: true }));

const entry = (): KeyEntry => {
  const entries = (JSON.parse(readFileSync("data/synthetic/answer-key/role-lens-answer-key.json", "utf8")) as { entries: KeyEntry[] }).entries;
  return entries.find((one) => one.caseKey === "RL-TWO-ROLES-MEETING")!;
};
const personItem = () => entry().surfaces![0].subject!;
const user = () => userOfProfile(entry().user);

async function signIn(page: Page, set: ValueSet = "light", profile?: string): Promise<void> {
  await page.goto(set === "light" ? "/" : `/?host=teams&theme=${set}`);
  await signInAsSeeded(page, profile === undefined ? user() : userOfProfile(profile));
  await acceptPrivacyNoticeIfShown(page);
}

/** What is shown now, at both sizes: the whole page, once the loading bars have gone (`keepLoading` leaves them for the loading picture). */
async function shoot(page: Page, name: string, keepLoading = false): Promise<void> {
  for (const size of SIZES) {
    await page.setViewportSize({ width: size.width, height: size.height });
    if (!keepLoading) await waitUntilLoaded(page);
    await page.waitForTimeout(500);
    await page.mouse.move(0, 0);
    await page.evaluate(() => window.scrollTo(0, 0));
    const height = await page.evaluate(() => document.documentElement.scrollHeight);
    await page.setViewportSize({ width: size.width, height: Math.max(height, size.height) });
    await page.screenshot({ path: `${folder}/${name}-${size.name}.png`, animations: "disabled" });
  }
  await page.setViewportSize({ width: SIZES[0].width, height: SIZES[0].height });
}

const external = (page: Page) => page.getByRole("radiogroup", { name: "External role" }).getByRole("radio");
const internal = (page: Page) => page.getByRole("radiogroup", { name: "Internal role" }).getByRole("radio");
const personPath = () => `/stakeholders/people/${hubIdOfItem(personItem())}`;
const organisationPath = () => `/stakeholders/organisations/${organisationOfPersonItem(personItem())}`;

async function openWithLens(page: Page, path: string, set: ValueSet = "light"): Promise<void> {
  await signIn(page, set);
  await moveTo(page, path);
  await expect(page.getByTestId("role-lens").first()).toBeVisible();
  await expect(external(page).nth(1)).toBeVisible();
}

for (const [name, path] of [["person", personPath], ["organisation", organisationPath]] as const) {
  test(`${name} page: All contexts, one role, a pair`, async ({ page }) => {
    await openWithLens(page, path());
    await shoot(page, `${name}-all-contexts`);
    await external(page).nth(1).click();
    await expect(page.getByTestId("role-lens-summary")).toContainText("Showing records where someone was");
    await shoot(page, `${name}-one-role`);
    if (name === "person") {
      await internal(page).nth(1).click();
      await shoot(page, `${name}-pair`);
    }
  });
}

for (const set of ["dark", "contrast"] as const) {
  test(`person page: one role chosen, ${set}`, async ({ page }) => {
    await openWithLens(page, personPath(), set);
    await external(page).nth(1).click();
    await expect(page.getByTestId("role-lens-summary")).toContainText("Showing records where someone was");
    await shoot(page, `person-one-role-${set}`);
  });
}

test("person page: the hub is busy (W-10) and the page is loading", async ({ page }) => {
  await openWithLens(page, personPath());
  // The lensed read is held, so the loading state can be taken, then refused as busy.
  let release: () => void = () => undefined;
  const held = new Promise<void>((resolve) => { release = resolve; });
  await page.route("**/api/v1/**/linked-records**", async (route) => { await held; await route.fulfill({ status: 503, contentType: "application/problem+json", body: JSON.stringify({ title: "Busy", status: 503 }) }); });
  await external(page).nth(1).click();
  await shoot(page, "person-loading", true);
  release();
  await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
  await shoot(page, "person-busy");
});

test("person page: a role no record has (W-08)", async ({ page }) => {
  await openWithLens(page, personPath());
  await internal(page).nth(1).click();
  const count = await external(page).count();
  const empty = page.getByTestId("empty-state").filter({ hasText: "None of the records you can see had someone in the chosen role." });
  for (let index = 1; index < count; index += 1) {
    await external(page).nth(index).click();
    if (await empty.first().waitFor({ state: "visible", timeout: 2500 }).then(() => true, () => false)) break;
  }
  test.skip(!(await empty.first().isVisible().catch(() => false)), "every role of this subject has a record in the seeded pack");
  await shoot(page, "person-empty");
});

test("removed list: one role chosen", async ({ page }) => {
  await signInAsSeeded(page, userOfProfile("se-lead"));
  await acceptPrivacyNoticeIfShown(page);
  await moveTo(page, "/interactions/removed?removal=soft-deleted");
  await expect(page.getByTestId("role-lens").first()).toBeVisible();
  await shoot(page, "removed-all-contexts");
  await external(page).nth(1).click();
  await shoot(page, "removed-one-role");
});

test("keyboard focus on a pill", async ({ page }) => {
  await openWithLens(page, personPath());
  await external(page).nth(1).focus();
  await page.screenshot({ path: `${folder}/focus-pill-1440.png`, animations: "disabled" });
});

// ----- the interaction form with suggestions, and the confirm refusal (T035 to T037) -----

/** The hub id of a draft the role lens plan names, by its key (its own interactions, or one of F-016's drafts it reuses). */
function draftIdOf(caseKey: string): string {
  const plan = JSON.parse(readFileSync("data/synthetic/config/role-lens-plan.json", "utf8")) as {
    interactions: Array<{ key: string; subject: string }>; reusedDrafts: Array<{ caseKey: string; interactionPlanKey: string }>;
  };
  const reused = plan.reusedDrafts.find((one) => one.caseKey === caseKey);
  const subject = reused === undefined
    ? plan.interactions.find((one) => one.key === caseKey)!.subject
    : (JSON.parse(readFileSync("data/synthetic/config/interaction-plan.json", "utf8")) as { interactions: Array<{ key: string; subject: string }> })
      .interactions.find((one) => one.key === reused.interactionPlanKey)!.subject;
  const rows = (JSON.parse(readFileSync("data/synthetic/seeds/sys-006.json", "utf8")) as { records: Array<{ mockSeedForm?: Record<string, unknown> }> }).records;
  return String(rows.find((row) => row.mockSeedForm?.srih_subject === subject)!.mockSeedForm!.srih_interactionid);
}

for (const set of ["light", "dark"] as const) {
  test(`draft form: pre-filled row with the mark, a row with no role, ${set}`, async ({ page }) => {
    await signIn(page, set, "network-cleared-2");
    await moveTo(page, `/interactions/${draftIdOf("RL-CAPTURE-ACTIONS")}/edit`);
    await expect(page.getByTestId("ai-suggested-mark").first()).toBeVisible();
    await shoot(page, `form-suggestions-${set}`);
  });
}

test("draft form: a row with no role (W-21 is shown only when more are waiting)", async ({ page }) => {
  await signIn(page, "light", "network-cleared-2");
  await moveTo(page, `/interactions/${draftIdOf("RL-CAPTURE-NOT-ALLOWED")}/edit`);
  await expect(page.getByRole("button", { name: "Save" })).toBeVisible();
  await expect(page.getByTestId("ai-suggested-mark")).toHaveCount(0);
  await shoot(page, "form-role-null");
});

test("draft form: save stopped with an undecided suggestion (W-19)", async ({ page }) => {
  await signIn(page, "light", "network-cleared-2");
  await moveTo(page, `/interactions/${draftIdOf("RL-CAPTURE-ACTIONS")}/edit`);
  await expect(page.getByTestId("ai-suggested-mark").first()).toBeVisible();
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText(/^Every person needs a role\. Choose a role or remove:/)).toBeVisible();
  await shoot(page, "form-save-stopped");
});

test("draft form: suggestions could not be loaded (W-18) and more are waiting (W-21)", async ({ page }) => {
  await signIn(page, "light", "network-cleared-2");
  await page.route("**/role-suggestions", (route) => route.fulfill({ status: 503, contentType: "application/problem+json", body: JSON.stringify({ type: "urn:srih:problem:unavailable", title: "Busy", status: 503 }) }));
  await moveTo(page, `/interactions/${draftIdOf("RL-CAPTURE-ACTIONS")}/edit`);
  await expect(page.getByText(/^Suggested people could not be loaded/)).toBeVisible();
  await shoot(page, "form-suggestions-failed");
  await page.unroute("**/role-suggestions");
  // More waiting: the real reply with `more` set, so the rows and the sentence are drawn together.
  await page.route("**/role-suggestions", async (route) => {
    const real = await route.fetch();
    await route.fulfill({ response: real, body: JSON.stringify({ ...(await real.json()), more: true }) });
  });
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByTestId("more-suggested")).toBeVisible();
  await shoot(page, "form-more-waiting");
});

test("confirm refused for a missing role (W-20) and focus on Confirm", async ({ page }) => {
  await signIn(page, "light", "network-cleared-2");
  await moveTo(page, `/interactions/${draftIdOf("RL-CAPTURE-ACTIONS")}/edit`);
  const confirm = page.getByRole("button", { name: /^Confirm the suggested role for/ }).first();
  await confirm.focus();
  await page.screenshot({ path: `${folder}/focus-confirm-1440.png`, animations: "disabled" });
  await moveTo(page, `/interactions/${draftIdOf("RL-CAPTURE-ACTIONS")}`);
  await page.getByRole("button", { name: "Confirm", exact: true }).click();
  await expect(page.getByText("Each person needs a role before you can confirm. Add the missing roles.")).toBeVisible();
  await shoot(page, "confirm-refused");
});
