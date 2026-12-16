// F-022 T046 (CR-F022-07; FR-027, SC-008, T-STEP7-01): the same three steps by hand in the browser (quickstart.md), as the pack's users.
// The pricing position (ML-201) is returned, resubmitted and approved here and nowhere else in the e2e set: one started system serves a
// whole run, so f022-approval.spec.ts only opens this position's dialogs and cancels.
import { expect, test, type Browser, type Page } from "@playwright/test";
import { APPROVAL_WORDS } from "../../apps/web/src/features/message-library/library-messages";
import { actionEntries, messageLayout } from "../support/issue-doors";
import { laidPosition } from "../support/position-doors";
import { moveTo, signInAsSeeded } from "./framework-support";

test.use({ viewport: { width: 1280, height: 900 } });

const PRICING = "ML-201";

/** A fresh signed-in page for one user: a signed-in page has no sign-in button, so a second user needs a new page. */
async function pageOf(browser: Browser, user: string): Promise<Page> {
  const page = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
  await signInAsSeeded(page, user);
  return page;
}

test.describe("step 7: the pricing position's approval", () => {
  test("the named approver returns v4 with a comment, the owner submits again, the approver approves", async ({ browser }) => {
    const position = laidPosition(PRICING);
    const open = position.versions.find((version) => version.status === "in-review")!;
    const owner = messageLayout().userIds.owner;
    const keyed = actionEntries("returnPositionVersion").concat(actionEntries("approvePositionVersion")).filter((entry) => entry.caseId === PRICING && entry.action!.expected.status === 200);
    expect(keyed.length, "the key's cases for step 7").toBeGreaterThanOrEqual(2);
    const address = `/positions/${position.id}`;

    // 1. The named approver returns the version with a comment.
    const approver = await pageOf(browser, position.approverId!);
    await moveTo(approver, address);
    await approver.getByRole("button", { name: APPROVAL_WORDS.return, exact: true }).click();
    const returning = approver.getByTestId("decision-dialog");
    await returning.getByLabel("Comment").fill("Please say what the price range applies to.");
    await returning.getByRole("button", { name: APPROVAL_WORDS.returnConfirm }).click();
    await expect(returning).toHaveCount(0);
    // The comment is for the owner and the authors only (FR-017): the approver does not read it.
    await expect(approver.getByTestId("return-comment")).toHaveCount(0);

    // 2. The owner reads the comment and submits again.
    const ownerPage = await pageOf(browser, owner);
    await moveTo(ownerPage, address);
    await expect(ownerPage.getByTestId("return-comment")).toContainText("price range");
    await ownerPage.getByRole("button", { name: APPROVAL_WORDS.submit, exact: true }).click();
    await expect(ownerPage.getByTestId("open-version-section").getByTestId("not-approved-label")).toContainText("In review — not approved");

    // 3. The approver reloads the page and approves; the version is the approved wording and the lock is shown.
    await moveTo(approver, "/positions");
    await moveTo(approver, address);
    await approver.getByRole("button", { name: APPROVAL_WORDS.approve, exact: true }).click();
    await approver.getByTestId("decision-dialog").getByRole("button", { name: APPROVAL_WORDS.approveConfirm }).click();
    await expect(approver.getByTestId("approved-section").getByTestId("approved-mark")).toContainText("Approved");
    await expect(approver.getByTestId("approved-section")).toContainText(`Version ${open.number}`);
    await expect(approver.getByTestId("open-version-section")).toHaveCount(0);
  });
});
