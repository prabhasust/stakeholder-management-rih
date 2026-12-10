// F-021 T029 (TS-07; FR-003, FS-INT-03): starting a commitment from an interaction's page and from a timeline. The form opens with
// the source set and each person linked with the role they held there; a person removed before saving is not linked. "New
// commitment" shows only to a role that may create. Written first and seen to fail: it passes once T031 and T032 are built.
import { expect, test } from "@playwright/test";
import { commitmentForm, commitmentLayout, fillNewCommitment, openAs } from "./commitment-support";
import { openInteractionsTab } from "./timeline-support";

test.use({ viewport: { width: 1280, height: 900 } });

/** The interaction the pack's "storyline C" commitment names as its source: it has people with roles. */
const sourceInteractionId = () => commitmentLayout().commitments.find((laid) => typeof laid.sourceInteractionId === "string")!.sourceInteractionId as string;

test("fr_003 Add commitment on an interaction opens the form with the source set and each person linked with their role", async ({ page }) => {
  await openAs(page, "lead", `/interactions/${sourceInteractionId()}`);
  await page.getByTestId("follow-up-places").getByRole("button", { name: "Add commitment" }).click();
  const form = commitmentForm(page);
  await expect(form).toBeVisible();
  await expect(form.getByTestId("commitment-source")).toBeVisible();
  const links = form.getByTestId("commitment-linked-person");
  const count = await links.count();
  expect(count).toBeGreaterThan(0);
  // Each person is listed with a role they held, and can be taken off before saving.
  for (let index = 0; index < count; index += 1) {
    await expect(links.nth(index).getByTestId("commitment-linked-role")).not.toHaveText("");
    await expect(links.nth(index).getByRole("button", { name: /^Remove / })).toBeVisible();
  }

  // What is sent: the source, and every person except the one taken off.
  let body: { sourceInteraction?: string; people?: unknown[] } | undefined;
  await page.route("**/api/v1/commitments", async (route) => {
    if (route.request().method() === "POST") body = route.request().postDataJSON();
    await route.continue();
  });
  await links.first().getByRole("button", { name: /^Remove / }).click();
  await expect(links).toHaveCount(count - 1);
  await form.getByLabel(/^Title/).fill("Follow up from the meeting");
  await form.getByLabel(/^Made by/).selectOption("client");
  await form.getByLabel(/^Due date/).fill("2027-03-15");
  await form.getByLabel(/^Team/).selectOption("network");
  await form.getByRole("button", { name: /^(Choose|Change) owner$/ }).click();
  const picker = page.getByTestId("owner-picker");
  await picker.getByRole("option").first().waitFor();
  await picker.getByRole("option", { name: /Synth InternalNET/ }).click();
  await picker.getByRole("button", { name: "Save", exact: true }).click();
  await form.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page).toHaveURL(/\/my-commitments\/[0-9a-f-]{36}$/);
  expect(body?.sourceInteraction).toBe(sourceInteractionId());
  expect(body?.people).toHaveLength(count - 1);
});

test("fr_003 a role that may not create commitments is not offered Add commitment", async ({ page }) => {
  await openAs(page, "execFull", `/interactions/${sourceInteractionId()}`);
  await expect(page.getByTestId("record-page")).toBeVisible();
  await expect(page.getByRole("button", { name: "Add commitment" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "New commitment" })).toHaveCount(0);
});

test("fr_003 the timeline of a person offers New commitment and opens the form with that person to link", async ({ page }) => {
  // A person the pack links to a commitment: their page is open to the S&E lead, and the action sits on the timeline block.
  const personId = commitmentLayout().commitments.find((laid) => laid.links.length > 0)!.links[0].personId;
  await openAs(page, "lead", `/stakeholders/people/${personId}`);
  await openInteractionsTab(page);
  await page.getByRole("button", { name: "New commitment" }).first().click();
  await expect(commitmentForm(page)).toBeVisible();
  await expect(commitmentForm(page).getByTestId("commitment-linked-person")).toHaveCount(1);
});

test("fr_001 a person is added to Linked people on the form by searching, with a role, and is sent with the commitment", async ({ page }) => {
  await openAs(page, "lead", "/my-commitments/new");
  const form = commitmentForm(page);
  await expect(form).toBeVisible();
  await expect(form.getByTestId("commitment-linked-person")).toHaveCount(0);

  // Adding needs a person and a role: the form says which is missing, and adds no one.
  await form.getByLabel("Search people").fill("Synth");
  await form.getByRole("button", { name: "Search", exact: true }).click();
  // The matches only: the form's selects also hold options.
  await form.getByRole("listbox", { name: "Matches" }).getByRole("option").first().click();
  await form.getByRole("button", { name: "Add person" }).click();
  await expect(form.getByTestId("commitment-add-linked-problem")).toHaveText("Choose a role for the person.");
  await expect(form.getByTestId("commitment-linked-person")).toHaveCount(0);

  await form.getByLabel("Role on this commitment").selectOption({ index: 1 });
  await form.getByRole("button", { name: "Add person" }).click();
  const added = form.getByTestId("commitment-linked-person");
  await expect(added).toHaveCount(1);
  await expect(added.getByTestId("commitment-linked-role")).not.toHaveText("");

  // What is sent: the person and the role, once.
  let body: { people?: Array<{ person: string; role: string }> } | undefined;
  await page.route("**/api/v1/commitments", async (route) => {
    if (route.request().method() === "POST") body = route.request().postDataJSON();
    await route.continue();
  });
  await fillNewCommitment(page, "Commitment with a person found by search");
  await form.getByRole("button", { name: "Save" }).click();
  await expect(page).toHaveURL(/\/my-commitments\/[0-9a-f-]{36}$/);
  expect(body?.people).toHaveLength(1);
  expect(body?.people?.[0].person).toMatch(/^[0-9a-f-]{36}$/);
  expect(body?.people?.[0].role).toMatch(/^[0-9a-f-]{36}$/);
});
