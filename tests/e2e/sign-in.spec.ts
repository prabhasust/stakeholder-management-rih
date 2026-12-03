// FR-001, FR-002, FR-004, FR-010, NFR-SEC-A01, NFR-SEC-A02, NFR-SEC-A11, NFR-INT-06, SIM-DIR-01, SC-001, threat T-27.
import { expect, test } from "@playwright/test";
import { boardReader } from "../helpers/shell-users";
import { expectSignedInAs, hubUser, hubUserName, identityOrigin, recordRequestOrigins, secondHubUserName, signInAs, signInButtonName, webOrigin } from "./support";

// F-010 T056 (FR-004, D2): the shell replaces F-004's signed-in page. It shows the user's name and role labels, and
// never the account name, the object id or a group id.
test("a seeded hub user signs in through the mock's sign-in page and sees their own name and role label in the shell", async ({ page }) => {
  const origins = recordRequestOrigins(page);
  await page.goto("/");
  await signInAs(page, hubUser);
  await expectSignedInAs(page, hubUserName);
  await page.getByRole("button", { name: `User menu, ${hubUserName}` }).click();
  await expect(page.getByTestId("user-menu-role")).toHaveText(["SRIH Engager"]);
  const content = page.getByTestId("hub-content");
  await expect(content).not.toContainText(hubUser);
  // No object or group identifier: the seeded identifiers all start with this tenant prefix.
  await expect(content).not.toContainText("0e5a1000-0000-5000-8000-");
  await expect(content).not.toContainText("@evo-sim.example");
  // The identity of any other user is not on the page.
  await expect(page.getByTestId("hub-content")).not.toContainText(secondHubUserName);
  // Every request went to the web app's own origin (/api goes through it) or the trusted issuer, and nowhere else.
  expect([...origins].filter((origin) => origin !== webOrigin && origin !== identityOrigin)).toEqual([]);
});

// T042 (F-010 FR-025, D1; G02 decision): the board reader is an active hub account whose groups grant no sign-in role.
// The backend answers 403 not_allowed, so the person sees F-004's not-allowed message and no part of the hub.
test("the seeded board reader is refused with 403 and sees the not-allowed message, not the shell", async ({ page }) => {
  const replies: number[] = [];
  page.on("response", (response) => { if (new URL(response.url()).pathname === "/api/me") replies.push(response.status()); });
  await page.goto("/");
  await signInAs(page, boardReader().userPrincipalName);
  await expect(page.getByText("Your account does not have access to the hub.", { exact: false })).toBeVisible();
  await expect(page.getByTestId("hub-content")).toHaveCount(0);
  expect(replies).toContain(403);
  expect(replies).not.toContain(200);
});

test("the sign-in page offers one way in: no bypass control, no password, no other route", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("button")).toHaveCount(1);
  await expect(page.getByRole("button", { name: signInButtonName })).toBeVisible();
  await expect(page.locator("input")).toHaveCount(0);
  await expect(page.getByRole("link")).toHaveCount(0);
  await expect(page.getByTestId("hub-content")).toHaveCount(0);
});
