// F-022 T046 (CR-F022-07; FR-027, SC-008, T-STEP7-01): the same three steps by hand in the browser (quickstart.md), as the pack's users.
// Not run here: a started system stops at "seed GEN-034 has no review record", which a person writes. A person runs it in the sandbox.
import { expect, test } from "@playwright/test";
import { actionEntries, messageLayout } from "../support/issue-doors";
import { laidPosition } from "../support/position-doors";

const PRICING = "ML-201";

test.describe("step 7: the pricing position's approval", () => {
  test("the named approver returns v4 with a comment, the owner submits again, the approver approves", async ({ browser }) => {
    const position = laidPosition(PRICING);
    const open = position.versions.find((version) => version.status === "in-review")!;
    const owner = messageLayout().userIds.owner;
    const keyed = actionEntries("returnPositionVersion").concat(actionEntries("approvePositionVersion")).filter((entry) => entry.caseId === PRICING && entry.action!.expected.status === 200);
    expect(keyed.length, "the key's cases for step 7").toBeGreaterThanOrEqual(2);

    const approver = await (await browser.newContext({ extraHTTPHeaders: { "x-sim-user": position.approverId! } })).newPage();
    await approver.goto(`/positions/${position.id}`);
    await approver.getByRole("button", { name: /return/i }).click();
    await approver.getByLabel(/comment/i).fill("Please say what the price range applies to.");
    await approver.getByRole("button", { name: /^return$/i }).click();
    await expect(approver.getByTestId("return-comment")).toHaveCount(0);

    const ownerPage = await (await browser.newContext({ extraHTTPHeaders: { "x-sim-user": owner } })).newPage();
    await ownerPage.goto(`/positions/${position.id}`);
    await expect(ownerPage.getByTestId("return-comment")).toContainText("price range");
    await ownerPage.getByRole("button", { name: /submit/i }).click();

    await approver.goto(`/positions/${position.id}`);
    await approver.getByRole("button", { name: /approve/i }).click();
    await approver.getByRole("button", { name: /^approve$/i }).click();
    await expect(approver.getByTestId("approved-section")).toContainText(`Version ${open.number}`);
    await expect(approver.getByTestId("open-version-section")).toHaveCount(0);
  });
});
