// T046 (F-010 FR-007, FR-030, FS-ACC-01, FS-ACC-04; threats T-01, T-02, T-05, T-12): an address a person's roles do not
// allow shows the FR-030 text naming the role(s) needed and a Go to Home link, and nothing else of the page. The text
// depends on the item only, never on the rest of the address. Accounts that may not use the hub never see the shell.
// A verification written after the shell existed (P10 gap, implementation-notes.md); the failing-first tests are T021
// and T044.
import { expect, test, type Page } from "@playwright/test";
import { boardReader, disabledLeaver, noHubGroupUser, singleRoleUser } from "../helpers/shell-users";
import { HOME_GREETING, openSignedIn, signInAs, signInButtonName, signInToShell } from "./support";

const START = "You can't open this page with your current access.";
const END = "Ask your hub administrator.";
const REFUSED_TEXT = {
  admin: `${START} It needs the role SRIH Hub Administrator. ${END}`,
  dataQuality: `${START} It needs one of these roles: SRIH S&E Lead or SRIH Data Steward. ${END}`,
  stakeholders: `${START} It needs one of these roles: SRIH Engager, SRIH Relationship Owner, SRIH S&E Lead, SRIH Approver, SRIH Data Steward or SRIH Executive. ${END}`,
};

/** The page area holds the message and the Go to Home link, and nothing else. */
async function expectOnlyTheRefusedMessage(page: Page, text: string): Promise<void> {
  await expect(page.getByTestId("page-message")).toHaveText(text);
  const area = page.getByTestId("page-area");
  await expect(area.getByRole("link")).toHaveCount(1);
  await expect(area.getByRole("link", { name: "Go to Home" })).toBeVisible();
  await expect(area.getByRole("button")).toHaveCount(0);
  await expect(page.getByTestId("empty-state")).toHaveCount(0);
}

test.use({ viewport: { width: 1280, height: 900 } });

test.describe("a seeded Engager", () => {
  const engager = singleRoleUser("engager");

  test("opening /admin sees the FR-030 text naming SRIH Hub Administrator and a Go to Home link", async ({ page }) => {
    await signInToShell(page, engager);
    await openSignedIn(page, "/admin");
    await expectOnlyTheRefusedMessage(page, REFUSED_TEXT.admin);
    await page.getByTestId("page-area").getByRole("link", { name: "Go to Home" }).click();
    await expect(page.getByTestId("page-title")).toHaveText(HOME_GREETING);
  });

  test("opening /data-quality sees the FR-030 text naming both roles", async ({ page }) => {
    await signInToShell(page, engager);
    await openSignedIn(page, "/data-quality");
    await expectOnlyTheRefusedMessage(page, REFUSED_TEXT.dataQuality);
  });

  test("the text for /admin/A and /admin/B is identical (nothing says whether a record exists)", async ({ page }) => {
    await signInToShell(page, engager);
    await openSignedIn(page, "/admin/A");
    const first = await page.getByTestId("page-area").innerText();
    await openSignedIn(page, "/admin/B");
    const second = await page.getByTestId("page-area").innerText();
    expect(second).toBe(first);
    await expect(page.getByTestId("page-message")).toHaveText(REFUSED_TEXT.admin);
  });
});

// The task names a seeded Engager for /stakeholders/ABC, but an Engager may use Stakeholders, so that address is "not
// found" for them (T053, FR-008). The refusal of a record address is shown with a role that may not use Stakeholders.
test("a Compliance Reviewer opening /stakeholders/ABC sees the FR-030 text and no hint about the record", async ({ page }) => {
  await signInToShell(page, singleRoleUser("compliance_reviewer"));
  await openSignedIn(page, "/stakeholders/ABC");
  await expectOnlyTheRefusedMessage(page, REFUSED_TEXT.stakeholders);
  await expect(page.getByTestId("page-area")).not.toContainText("ABC");
});

// F-034 (CR-07) builds Admin, so the not-ready-yet page is shown for an item that is still not built (Data quality).
test("a data steward opening /data-quality sees the not-ready-yet page", async ({ page }) => {
  await signInToShell(page, singleRoleUser("data_steward"));
  await openSignedIn(page, "/data-quality");
  await expect(page.getByTestId("page-title")).toHaveText("Data quality");
  await expect(page.getByTestId("page-message")).toHaveText("This part of the hub is not ready yet. Go to Home.");
});

const NOT_ALLOWED = "Your account does not have access to the hub. Ask your administrator if you need access.";

for (const [who, user] of [["the board reader", boardReader()], ["an account in no hub group", noHubGroupUser()]] as const) {
  test(`${who} gets F-004's not-allowed page and no shell region`, async ({ page }) => {
    await page.goto("/admin");
    await signInAs(page, user.userPrincipalName);
    await expect(page.getByText(NOT_ALLOWED)).toBeVisible();
    await expect(page.getByTestId("hub-content")).toHaveCount(0);
    await expect(page.getByRole("banner")).toHaveCount(0);
    await expect(page.getByRole("navigation")).toHaveCount(0);
    await expect(page.getByRole("contentinfo")).toHaveCount(0);
  });
}

test("the disabled leaver is not signed in and sees no shell region", async ({ page }) => {
  await page.goto("/admin");
  await signInAs(page, disabledLeaver().userPrincipalName);
  // The identity mock refuses the disabled account (access_denied, 50057) and issues no token, so the app shows F-004's
  // not-signed-in message with the sign-in control, and nothing of the hub.
  await expect(page.getByText(/You are not signed in\./)).toBeVisible();
  await expect(page.getByRole("button", { name: signInButtonName })).toBeVisible();
  await expect(page.getByTestId("hub-content")).toHaveCount(0);
  await expect(page.getByRole("banner")).toHaveCount(0);
  await expect(page.getByRole("navigation")).toHaveCount(0);
  await expect(page.getByRole("contentinfo")).toHaveCount(0);
});
