// T094 (plan.md "Direct calls", FR-012, FR-004; threat T-21): a guard over every shell page. The only requests are to the
// web app's own origin (which carries /api to the backend), and to the trusted issuer; the only backend call is
// GET /api/me. No direct call to any other service is added by the shell.
// A guard (P10 gap, implementation-notes.md): no direct call exists, so it could not be seen to fail first.
import { expect, test } from "@playwright/test";
import { NAVIGATION_CATALOGUE } from "../../packages/navigation-catalogue";
import { singleRoleUser } from "../helpers/shell-users";
import { waitForStakeholders } from "./register-support";
import { identityOrigin, signInToShell, webOrigin } from "./support";

const engager = singleRoleUser("engager");

test.use({ viewport: { width: 1280, height: 900 } });

test("every shell page, by navigation and by a full load, calls only the web origin, the issuer and GET /api/me", async ({ page }) => {
  const origins = new Set<string>();
  const backendCalls = new Set<string>();
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (url.protocol !== "https:" && url.protocol !== "http:") return;
    origins.add(url.origin);
    if (url.origin === webOrigin && url.pathname.startsWith("/api/")) backendCalls.add(`${request.method()} ${url.pathname}`);
  });

  await signInToShell(page, engager);
  // Every catalogue address (allowed: its page; not allowed: the refused page), a record address and an unknown one.
  const paths = [...NAVIGATION_CATALOGUE.map((item) => item.path), "/stakeholders/ABC", "/no-such-page"];
  for (const path of paths) {
    await page.goto(path);
    await expect(page.getByTestId("page-title"), path).toBeVisible();
    // The list is loaded on demand and reads after the title shows; leave it only once it has, so its calls are seen.
    if (path === "/stakeholders") await waitForStakeholders(page);
    // The same for Home's charts, which load on demand and then ask for the counts.
    if (path === "/") await expect(page.getByRole("region", { name: "Organisations by type" })).toContainText("Total");
    // And for Home's open risks card and the risk register (F-023), which read after they are drawn.
    if (path === "/") await expect(page.getByRole("region", { name: "Open risks" }).getByRole("link", { name: "Open the risk register" })).toBeVisible();
    if (path === "/risks") await expect(page.getByTestId("risk-table")).toBeVisible();
    // And for the capture inbox (F-018), which reads its list after the title shows.
    if (path === "/capture-inbox") await expect(page.getByText("Nothing to confirm.", { exact: false })).toBeVisible();
  }
  // Moving by the navigation, the user menu and the command palette.
  await page.getByTestId("nav-item-interactions").click();
  await page.getByTestId("user-menu-button").click();
  await page.keyboard.press("Escape");
  await page.keyboard.press("Control+k");
  await page.keyboard.press("Escape");
  await page.getByTestId("shell-footer").getByRole("button", { name: "Privacy notice" }).click();

  expect([...origins].filter((origin) => origin !== webOrigin && origin !== identityOrigin)).toEqual([]);
  // Shell pages call GET /api/me only. The Stakeholders page (F-014) also reads the user's access and the register's
  // list and its role list, Home reads the counts by organisation type (F-051 FR-064) and the open risks' matrix
  // (F-023 FR-031), and the risk register its list and settings. For a user with the capture inbox, F-018 reads its
  // settings, count and list, and its session tick posts a matching run and an attachment retry. The stakeholder list
  // also reads the user's saved views of that list (F-027 FR-021). Nothing else may be called, and those two ticks
  // are the only calls that are not reads.
  expect([...backendCalls].sort()).toEqual([
    "GET /api/me", "GET /api/v1/capture/items", "GET /api/v1/capture/items/count", "GET /api/v1/capture/settings","GET /api/v1/me/access", "GET /api/v1/personal-views", "GET /api/v1/register/reference-values/role", "GET /api/v1/register/stakeholders",
    "GET /api/v1/register/summary/by-organisation-type",
    "GET /api/v1/risks", "GET /api/v1/risks/matrix", "GET /api/v1/risks/settings",
    "POST /api/v1/capture/calendar-matching/runs", "POST /api/v1/capture/waiting-attachments/retries",
  ]);
});
